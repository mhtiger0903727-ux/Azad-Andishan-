"""Synthetic bilingual, source-cited integer-reasoning experiment.
Semantic cases are generated independently with a deterministic exact oracle.
"""
import hashlib
import json
from collections import Counter
import random
from azad_evidence import analyze,compact
from instruction_data import format_prompt

VERSION="azad-cited-reasoning-v1"
CONTEXT=512
LANGS=("fa","en")
TASKS=("verify_agree","verify_conflict","verify_missing","sum_combine","sum_conflict","sum_missing")

def split_for(group):
    n=int(hashlib.sha256((VERSION+":"+group).encode()).hexdigest()[:8],16)%20
    return "train" if n<14 else "validation" if n<17 else "test"

def formatted(row,claims=None):
    claims=row["claims"] if claims is None else claims
    lines="\n".join(f"[{i}] {c['key']}={c['value']}" for i,c in enumerate(claims,1))
    instruction=("فقط از ادعاهای زیر. Aعدد=پاسخ، C=تناقض، U=ناکافی؛ پس از | شماره منابع مرتبط." if row["language"]=="fa" else
                 "Use only these claims. Avalue=answer, C=conflict, U=insufficient; after | list relevant source numbers.")
    return format_prompt(row["prompt"],instruction+"\n"+lines)

def build_row(group,task,lang,operation,keys,claims):
    prompt=(("بررسی "+keys[0]+"؟") if operation=="verify" else ("جمع "+keys[0]+" و "+keys[1]+"؟")) if lang=="fa" else (
        ("Verify "+keys[0]+"?") if operation=="verify" else ("Sum "+keys[0]+" and "+keys[1]+"?"))
    result=analyze(operation,keys,claims)
    r={"group":group,"split":split_for(group),"task":task,"language":lang,"prompt":prompt,"operation":operation,"keys":keys,
       "claims":claims,"expected":result,"answer":compact(result),"origin":"deterministic-synthetic"}
    return {**r,"formatted_prompt":formatted(r)}

def dataset():
    rows=[];used=set()
    for task in TASKS:
        for i in range(120):
            group=f"{task}:{i}"
            rng=random.Random(int.from_bytes(hashlib.sha256(group.encode()).digest()[:8],"big"))
            names=[]
            while len(names)<3:
                name="".join(rng.choices("abcdefghjkmnpqrstuvwxyz23456789",k=5))
                if name not in used:used.add(name);names.append(name)
            x,y,z=names;a,b=rng.sample(range(10),2);c=rng.randrange(10)
            operation="verify" if task.startswith("verify") else "sum"
            keys=[x] if operation=="verify" else [x,y]
            if task=="verify_agree":facts=[(x,a),(x,a),(z,c)]
            elif task=="verify_conflict":facts=[(x,a),(x,b),(z,c)]
            elif task=="verify_missing":facts=[(x,a),(y,b),(z,c)] if rng.randrange(2) else [(y,a),(y,b),(z,c)]
            elif task=="sum_combine":facts=[(x,a),(y,b),(z,c)]
            elif task=="sum_conflict":facts=[(x,a),(x,b),(y,c)] if rng.randrange(2) else [(y,a),(y,b),(x,c)]
            else:facts=[(x,a),(x,a),(z,c)] if rng.randrange(2) else [(y,a),(y,a),(z,c)]
            rng.shuffle(facts)
            claims=[{"key":k,"value":v,"source":str(j)} for j,(k,v) in enumerate(facts,1)]
            for lang in LANGS:rows.append(build_row(group,task,lang,operation,keys,claims))
    return rows,validate(rows)

def validate(rows):
    groups={};counts=Counter();seen=set();lengths=[]
    states={"verify_agree":"consistent","verify_conflict":"conflict","verify_missing":"insufficient",
            "sum_combine":"combined","sum_conflict":"conflict","sum_missing":"insufficient"}
    for r in rows:
        key=(r["language"],r["formatted_prompt"])
        assert key not in seen;seen.add(key)
        assert r["split"]==split_for(r["group"]) and r["origin"]=="deterministic-synthetic"
        assert r["expected"]["state"]==states[r["task"]]
        assert r["expected"]==analyze(r["operation"],r["keys"],r["claims"])
        assert r["answer"]==compact(r["expected"]) and r["formatted_prompt"]==formatted(r)
        length=len(r["formatted_prompt"].encode())+1
        assert length+16<=CONTEXT;lengths.append(length)
        groups.setdefault(r["group"],set()).add((r["language"],r["split"]))
        counts[(r["split"],r["language"],r["task"])]+=1
    assert len(counts)==36
    assert all(v=={(l,split_for(g)) for l in LANGS} for g,v in groups.items())
    digest=hashlib.sha256(json.dumps(rows,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()).hexdigest()
    return {"schema":VERSION,"records":len(rows),"semantic_groups":len(groups),"context_bytes":CONTEXT,
            "prompt_byte_range":[min(lengths),max(lengths)],
            "splits":{s:sum(r["split"]==s for r in rows) for s in ("train","validation","test")},
            "task_language_split_counts":{"_".join(k):v for k,v in sorted(counts.items())},
            "dataset_sha256":digest,"teacher_ai_used":False,"private_data_used":False}

def counterfactual(r):
    assert r["split"]=="test"
    claims=[dict(c) for c in r["claims"]]
    keys=r["keys"];state=r["expected"]["state"]
    if state=="consistent":
        c=next(c for c in claims if c["key"]==keys[0]);c["value"]=(c["value"]+1)%10
    elif state=="combined":
        c=next(c for c in claims if c["key"]==keys[0]);c["value"]=(c["value"]+1)%10
    elif state=="conflict":
        for key in keys:
            relevant=[c for c in claims if c["key"]==key]
            if relevant:
                for c in relevant[1:]:c["value"]=relevant[0]["value"]
    else:
        # Keep the query and source ordering; replace irrelevant claims to give
        # enough matching facts on independently numbered sources.
        value=next((c["value"] for c in claims if c["key"]==keys[0]),4)
        if r["operation"]=="verify":
            for c in claims[:2]:c.update(key=keys[0],value=value)
            if claims[2]["key"]==keys[0]:claims[2]["value"]=value
        else:
            c0=next((c["value"] for c in claims if c["key"]==keys[0]),4)
            c1=next((c["value"] for c in claims if c["key"]==keys[1]),5)
            claims[0].update(key=keys[0],value=c0);claims[1].update(key=keys[1],value=c1)
            if claims[2]["key"] in keys:claims[2]["value"]=c0 if claims[2]["key"]==keys[0] else c1
    result=analyze(r["operation"],keys,claims)
    assert compact(result)!=r["answer"]
    altered={**r,"claims":claims,"expected":result,"answer":compact(result)}
    return {**altered,"formatted_prompt":formatted(altered)}

def no_evidence(r):
    result=analyze(r["operation"],r["keys"],[])
    return {**r,"claims":[],"expected":result,"answer":compact(result),"formatted_prompt":formatted(r,[])}

if __name__=="__main__":print(json.dumps(dataset()[1],indent=2))
