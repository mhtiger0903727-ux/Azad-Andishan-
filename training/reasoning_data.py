"""Bilingual arithmetic reasoning fixtures, calculated independently of the solver."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import random

from instruction_data import format_prompt, dataset as previous_dataset
from local_reasoning import solve_prompt

VERSION="azad-reasoning-procedural-v1"
TASKS=("wide_add","subtract","multiply","divide","precedence","parentheses","expr_compare")
LANGS=("fa","en")


def split_for(group):
    h=int(hashlib.sha256((VERSION+":"+group).encode()).hexdigest()[:8],16)%20
    return "train" if h<14 else "validation" if h<17 else "test"


def dataset():
    rng=random.Random(137)
    items=[]
    seen=set()
    quotas={"wide_add":260,"subtract":220,"multiply":180,"divide":160,
            "precedence":180,"parentheses":180,"expr_compare":180}
    for task,count in quotas.items():
        made=0
        while made<count:
            if task=="wide_add":
                a,b=sorted((rng.randrange(15,100),rng.randrange(15,100)))
                expr=f"{a}+{b}"; ans=a+b
            elif task=="subtract":
                a,b=rng.randrange(10,100),rng.randrange(10,100)
                expr=f"{a}-{b}"; ans=a-b
            elif task=="multiply":
                a,b=sorted((rng.randrange(2,27),rng.randrange(2,27)))
                expr=f"{a}*{b}"; ans=a*b
            elif task=="divide":
                b,q=rng.randrange(2,24),rng.randrange(2,30)
                a=b*q; expr=f"{a}/{b}"; ans=q
            elif task=="precedence":
                a=rng.randrange(2,19); b,c=sorted((rng.randrange(2,13),rng.randrange(2,13)))
                expr=f"{a}+{b}*{c}"; ans=a+b*c
            elif task=="parentheses":
                a,b=sorted((rng.randrange(2,18),rng.randrange(2,18))); c=rng.randrange(2,13)
                expr=f"({a}+{b})*{c}"; ans=(a+b)*c
            else:
                a,b=sorted((rng.randrange(2,19),rng.randrange(2,19)))
                c,d=sorted((rng.randrange(2,19),rng.randrange(2,19)))
                expr=f"{a}+{b}|{c}*{d}"
                x,y=a+b,c*d
                ans=">" if x>y else "<" if x<y else "="
            group=f"{task}:{expr}"
            if group in seen: continue
            seen.add(group); made+=1
            if task=="expr_compare":
                first,second=expr.split("|")
                fa=f"مقایسه: {first} و {second}"
                en=f"Compare: {first} and {second}"
            else:
                fa=f"محاسبه: {expr}؟"
                en=f"Calculate {expr}?"
            for lang,prompt in (("fa",fa),("en",en)):
                items.append({"task":task,"group":group,"language":lang,"split":split_for(group),
                              "prompt":prompt,"answer":str(ans),"origin":"deterministic-procedural"})
    return items,validate(items)


def validate(items):
    old,_=previous_dataset()
    seen={(r["language"],r["prompt"]) for r in old}
    groups={}
    counts=Counter()
    for r in items:
        if r["task"] not in TASKS or r["language"] not in LANGS or r["split"]!=split_for(r["group"]):
            raise ValueError("Invalid reasoning split or task")
        key=(r["language"],r["prompt"])
        if key in seen: raise ValueError("Repeated prompt within or between datasets")
        seen.add(key)
        groups.setdefault(r["group"],set()).add((r["language"],r["split"]))
        if len(format_prompt(r["prompt"]).encode())+1+max(len(r["answer"].encode())+1,12)>96:
            raise ValueError("Context exceeded")
        if r["origin"]!="deterministic-procedural": raise ValueError("Invalid source")
        counts[(r["split"],r["language"],r["task"])]+=1
    for g,pairs in groups.items():
        if pairs!={(lang,split_for(g)) for lang in LANGS}: raise ValueError("Leaking bilingual semantic group")
    if len(counts)!=3*len(LANGS)*len(TASKS): raise ValueError("Missing task/language split")
    canon=json.dumps(items,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()
    return {"schema":VERSION,"records":len(items),"semantic_groups":len(groups),
            "splits":{s:sum(r["split"]==s for r in items) for s in ("train","validation","test")},
            "task_language_split_counts":{"_".join(k):v for k,v in sorted(counts.items())},
            "dataset_sha256":hashlib.sha256(canon).hexdigest(),"teacher_ai_used":False}


def solver_benchmark(items):
    vals=[r for r in items if r["split"]=="test"]
    out={}
    for category in ("all",*LANGS,*TASKS):
        selected=[r for r in vals if category in ("all",r["language"],r["task"])]
        correct=0
        for r in selected:
            got=solve_prompt(r["prompt"])
            correct+=bool(got and not got.get("calculation_error") and got["text"]==r["answer"])
        out[category]={"correct":correct,"total":len(selected),"exact_match":correct/len(selected)}
    return {"engine":"azad-local-reasoning-v1","groups":out}


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--report",type=Path)
    a=p.parse_args()
    items,report=dataset()
    report["local_solver_holdout"]=solver_benchmark(items)
    msg=json.dumps(report,indent=2,ensure_ascii=False)+"\n"
    if a.report:
        with a.report.open("x",encoding="utf-8") as f: f.write(msg)
    print(msg,end="")
