"""Owner-authored synthetic bilingual memory-grounding fixtures; no model teacher."""
from collections import Counter
import hashlib
import json
import random
from azad_memory import format_memory_prompt

VERSION="azad-context-v1"
CONTEXT=512
LANGS=("fa","en")
TASKS=("note_recall","turn_recall","absent")
INSTRUCTION="Answer in the user's language. Be accurate and distinguish uncertainty."
CODES="ABCD"

def split_for(group):
    n=int(hashlib.sha256((VERSION+":"+group).encode()).hexdigest()[:8],16)%20
    return "train" if n<14 else "validation" if n<17 else "test"

def render(row, context=CONTEXT, include_records=True):
    return format_memory_prompt(INSTRUCTION,row["prompt"],row["records"] if include_records else [],context-4)

def dataset():
    rows=[];used_keys=set()
    for task in TASKS:
        for i in range(240):
            group=f"{task}:{i}"
            rng=random.Random(int.from_bytes(hashlib.sha256(group.encode()).digest()[:8],"big"))
            keys=[]
            while len(keys)<3:
                key="".join(rng.choices("ABCDEFGHJKLMNPQRSTUVWXYZ23456789",k=5))
                if key not in used_keys:
                    used_keys.add(key);keys.append(key)
            kind="turn" if task=="turn_recall" or (task=="absent" and rng.randrange(2)) else "note"
            values=rng.sample(list(CODES),2)
            permutation=[0,1];rng.shuffle(permutation)
            selected=rng.randrange(2) if task!="absent" else 2
            answer=values[selected] if selected<2 else "?"
            for lang in LANGS:
                query=(f"کد {keys[selected]}؟ فقط کد یا ?." if lang=="fa" else f"Code for {keys[selected]}? Only code or ?.")
                records=[]
                for j in permutation:
                    if kind=="turn":
                        p=f"کد {keys[j]} چیست؟" if lang=="fa" else f"What is code {keys[j]}?"
                        records.append({"kind":"turn","prompt":p,"response":values[j]})
                    else:
                        p=f"کد {keys[j]} = {values[j]}" if lang=="fa" else f"Code {keys[j]} = {values[j]}"
                        records.append({"kind":"note","prompt":p,"response":""})
                r={"group":group,"split":split_for(group),"task":task,"language":lang,"prompt":query,
                   "records":records,"answer":answer,"target_index":permutation.index(selected) if selected<2 else None,
                   "origin":"deterministic-synthetic"}
                full,count=render(r)
                assert count==2 and 96<len(full.encode())+1<=CONTEXT-4
                rows.append({**r,"formatted_prompt":full})
    return rows,validate(rows)

def validate(rows):
    groups={};prompts=set();counts=Counter();lengths=[]
    for r in rows:
        key=(r["language"],r["formatted_prompt"])
        assert key not in prompts;prompts.add(key)
        assert r["split"]==split_for(r["group"])
        assert r["origin"]=="deterministic-synthetic"
        assert r["language"] in LANGS and r["task"] in TASKS
        full,n=render(r)
        lengths.append(len(full.encode())+1)
        assert n==2 and full==r["formatted_prompt"] and 96<lengths[-1]<=CONTEXT-4
        if r["target_index"] is None:assert r["answer"]=="?" and r["task"]=="absent"
        else:
            rec=r["records"][r["target_index"]]
            assert r["answer"] in CODES
            assert (rec["response"] if rec["kind"]=="turn" else rec["prompt"].rsplit(" ",1)[-1])==r["answer"]
        groups.setdefault(r["group"],set()).add((r["language"],r["split"]))
        counts[(r["split"],r["language"],r["task"])]+=1
    assert all(v=={(l,split_for(g)) for l in LANGS} for g,v in groups.items())
    assert len(counts)==18
    encoded=json.dumps(rows,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
    return {"schema":VERSION,"records":len(rows),"semantic_groups":len(groups),"context_bytes":CONTEXT,
            "prompt_byte_range":[min(lengths),max(lengths)],
            "splits":{s:sum(r["split"]==s for r in rows) for s in ("train","validation","test")},
            "task_language_split_counts":{"_".join(k):v for k,v in sorted(counts.items())},
            "dataset_sha256":hashlib.sha256(encoded).hexdigest(),"teacher_ai_used":False,"private_data_used":False}

def counterfactual(row):
    """Same held-out question and distractor; change only the target's supplied value."""
    assert row["split"]=="test" and row["target_index"] is not None
    records=[dict(x) for x in row["records"]];i=row["target_index"]
    distractor=records[1-i]
    other=distractor["response"] if distractor["kind"]=="turn" else distractor["prompt"].rsplit(" ",1)[-1]
    answer=next(c for c in CODES if c not in (row["answer"],other))
    if records[i]["kind"]=="turn":records[i]["response"]=answer
    else:records[i]["prompt"]=records[i]["prompt"].rsplit(" ",1)[0]+" "+answer
    r={**row,"records":records,"answer":answer}
    full,n=render(r);assert n==2
    return {**r,"formatted_prompt":full}

if __name__=="__main__":
    print(json.dumps(dataset()[1],indent=2))
