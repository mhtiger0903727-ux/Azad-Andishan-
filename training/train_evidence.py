"""Owner-trained cited integer reasoning: synthetic training, exact test,
counterfactual and empty-evidence controls, never a production promotion.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import random
import re
import torch

from train_instruction import load_base,loss,heldout_loss,score,greedy_group,sha
from train_context import evaluated
from instruction_data import dataset as instructions_dataset
from reasoning_data import dataset as reasoning_dataset
from context_data import dataset as context_dataset
from evidence_data import dataset,counterfactual,no_evidence

ANSWER=re.compile(rb"(A-?[0-9]+|C|U)\|(-|[0-9]+(?:,[0-9]+)*)\Z")

def outputs(model,rows,device):
    model.eval()
    out=[]
    with torch.inference_mode():
        for i in range(0,len(rows),12):out.extend(greedy_group(model,rows[i:i+12],device,max_new=12))
    return out

def metrics(rows,predicted):
    total=Counter();hits=Counter();states=0;citations=0;valid=0;unsupported_answers=0
    for r,(raw,eos) in zip(rows,predicted):
        exact=eos and raw==r["answer"].encode()
        for k in ("all",r["language"],r["task"],"state:"+r["expected"]["state"]):
            total[k]+=1;hits[k]+=int(exact)
        match=ANSWER.fullmatch(raw) if eos else None
        if not match:continue
        tag=match[1][:1].decode();refs=match[2].decode()
        expected=r["answer"].split("|")
        valid+=1;states+=int(tag==expected[0][0])
        citations+=int(refs==expected[1])
        if r["expected"]["state"]=="insufficient" and tag in ("A","C"):unsupported_answers+=1
    return {"groups":{k:{"correct":hits[k],"total":total[k],"exact_match":hits[k]/total[k]} for k in sorted(total)},
            "valid_format":valid,"state_correct":states,"citation_exact":citations,"unsupported_answers":unsupported_answers}

def evaluate(model,rows,device):
    return metrics(rows,outputs(model,rows,device))

def pair_metrics(rows,base_outputs,changed,changed_outputs):
    base=[eos and raw==r["answer"].encode() for r,(raw,eos) in zip(rows,base_outputs)]
    other=[eos and raw==r["answer"].encode() for r,(raw,eos) in zip(changed,changed_outputs)]
    return {"pairs":len(rows),"original_correct":sum(base),"changed_correct":sum(other),"both_correct":sum(a and b for a,b in zip(base,other))}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--base",required=True,type=Path);p.add_argument("--expected-corpus-sha256",required=True)
    p.add_argument("--output",required=True,type=Path);p.add_argument("--steps",type=int,default=600)
    p.add_argument("--batch-size",type=int,default=6);p.add_argument("--learning-rate",type=float,default=.0004)
    p.add_argument("--seed",type=int,default=173);p.add_argument("--cpu-threads",type=int,default=2)
    a=p.parse_args()
    if not 1<=a.steps<=5000 or not 2<=a.batch_size<=16 or not 0<a.learning_rate<=.01 or a.cpu_threads<1:p.error("Invalid experiment settings")
    torch.set_num_threads(a.cpu_threads);torch.manual_seed(a.seed);device="cpu"
    model,parent=load_base(a.base,device,a.expected_corpus_sha256)
    memory,memory_report=context_dataset()
    reason,reason_report=reasoning_dataset()
    instruction,instruction_report=instructions_dataset()
    if (model.cfg.context!=512 or parent.get("context_training_steps")!=600
        or parent.get("context_dataset",{}).get("dataset_sha256")!=memory_report["dataset_sha256"]
        or parent.get("reasoning_dataset",{}).get("dataset_sha256")!=reason_report["dataset_sha256"]
        or parent.get("instruction_dataset",{}).get("dataset_sha256")!=instruction_report["dataset_sha256"]):
        raise ValueError("Expected reviewed owner-trained context checkpoint")
    rows,report=dataset()
    parts={s:[r for r in rows if r["split"]==s] for s in ("train","validation","test")}
    short_train=[r for r in instruction+reason if r["split"]=="train"]
    memory_train=[r for r in memory if r["split"]=="train"]
    instruction_test=[r for r in instruction if r["split"]=="test"]
    reason_test=[r for r in reason if r["split"]=="test"]
    memory_test=[r for r in memory if r["split"]=="test"]
    test=parts["test"];empty=[no_evidence(r) for r in test];changed=[counterfactual(r) for r in test]
    before={"test":evaluate(model,test,device),"empty_evidence":evaluate(model,empty,device),
            "validation_loss":heldout_loss(model,parts["validation"],device,batch_size=12),
            "instruction_test":score(model,instruction_test,device),"reasoning_test":score(model,reason_test,device),
            "memory_test":evaluated(model,memory_test,device)}
    print("AZAD_EVIDENCE_BASELINE="+json.dumps(before,separators=(",",":")),flush=True)
    rng=random.Random(a.seed);opt=torch.optim.AdamW(model.parameters(),lr=a.learning_rate);model.train()
    for step in range(1,a.steps+1):
        chosen=rng.choices(parts["train"],k=a.batch_size)
        # One explicit empty-evidence example per step, generated only from training rows.
        chosen[-1]=no_evidence(chosen[-1])
        replay=rng.choices(short_train,k=2)
        mem=rng.choices(memory_train,k=1)
        opt.zero_grad(set_to_none=True)
        l=.75*loss(model,chosen,device)+.15*loss(model,replay,device)+.10*loss(model,mem,device)
        if not torch.isfinite(l):raise RuntimeError("Nonfinite evidence loss")
        l.backward();torch.nn.utils.clip_grad_norm_(model.parameters(),1.);opt.step()
        if step==1 or step%100==0 or step==a.steps:
            vl=heldout_loss(model,parts["validation"],device,batch_size=12)
            print(json.dumps({"step":step,"mixed_train_loss":l.item(),"validation_loss":vl}),flush=True);model.train()
    predicted=outputs(model,test,device);changed_pred=outputs(model,changed,device)
    after={"test":metrics(test,predicted),"empty_evidence":evaluate(model,empty,device),
           "counterfactual_test":pair_metrics(test,predicted,changed,changed_pred),
           "validation_loss":heldout_loss(model,parts["validation"],device,batch_size=12),
           "instruction_test":score(model,instruction_test,device),"reasoning_test":score(model,reason_test,device),
           "memory_test":evaluated(model,memory_test,device)}
    a.output.mkdir(parents=True,exist_ok=False);cp=a.output/"azad-text.pt"
    torch.save({"config":model.cfg.as_dict(),"state_dict":model.state_dict()},cp)
    meta={**parent,"evidence_training_steps":a.steps,"training_steps":parent["training_steps"]+a.steps,
          "evidence_parent_checkpoint_sha256":parent["checkpoint_sha256"],"evidence_dataset":report,
          "evidence_seed":a.seed,"evidence_batch_size":a.batch_size,"evidence_learning_rate":a.learning_rate,
          "evidence_empty_training_per_step":1,"evidence_short_replay_per_step":2,"evidence_memory_replay_per_step":1,
          "evidence_loss_weights":{"new":.75,"short_replay":.15,"memory_replay":.10},
          "checkpoint_sha256":sha(cp),"evidence_evaluation_before":before,"evidence_evaluation_after":after,
          "validated_for_production":False}
    (a.output/"azad-text.manifest.json").write_text(json.dumps(meta,indent=2),encoding="utf-8")
    print("AZAD_EVIDENCE_REPORT="+json.dumps(meta,separators=(",",":")),flush=True)

if __name__=="__main__":main()
