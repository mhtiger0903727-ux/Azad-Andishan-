"""Supervised decoder fine-tuning on deterministic Azad instructions.
The input checkpoint must be from the owner's random-initialized Azad pipeline.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import random

import torch
from torch.nn import functional as F
from azad_model import AzadModel, ModelConfig, VOCAB_SIZE, BOS, EOS
from instruction_data import dataset, format_prompt

IGNORE = -100


def sha(path):
    with open(path, "rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def record_prefix(record):
    return [BOS, *record.get("formatted_prompt",format_prompt(record["prompt"])).encode()]


def example(record):
    prefix = record_prefix(record)
    response = [*record["answer"].encode(), EOS]
    sequence = prefix + response
    x = sequence[:-1]
    y = [IGNORE]*(len(prefix)-1) + response
    if len(x) != len(y):
        raise AssertionError("Label alignment")
    return x, y


def batch(records, context, device):
    pairs = [example(r) for r in records]
    width = max(len(x) for x,_ in pairs)
    if width > context:
        raise ValueError("Instruction exceeds context")
    x = [a+[EOS]*(width-len(a)) for a,_ in pairs]
    y = [b+[IGNORE]*(width-len(b)) for _,b in pairs]
    return torch.tensor(x,device=device,dtype=torch.long),torch.tensor(y,device=device,dtype=torch.long)


def loss(model, records, device):
    x,y=batch(records,model.cfg.context,device)
    return F.cross_entropy(model(x).reshape(-1,VOCAB_SIZE),y.reshape(-1),ignore_index=IGNORE)


def heldout_loss(model, records, device, batch_size=24):
    model.eval()
    total=count=0
    with torch.inference_mode():
        for i in range(0,len(records),batch_size):
            x,y=batch(records[i:i+batch_size],model.cfg.context,device)
            cef=F.cross_entropy(model(x).reshape(-1,VOCAB_SIZE),y.reshape(-1),ignore_index=IGNORE,reduction="sum")
            total+=cef.item()
            count+=int((y!=IGNORE).sum().item())
    return total/count


def greedy_group(model, records, device, max_new=12, sliding=False):
    prefixes=[record_prefix(r) for r in records]
    answers=[[] for _ in records]
    done=[False]*len(records)
    for _ in range(max_new):
        active=[i for i in range(len(records)) if not done[i]]
        if not active: break
        seq=[prefixes[i]+answers[i] for i in active]
        if sliding: seq=[s[-model.cfg.context:] for s in seq]
        width=max(map(len,seq))
        if width>model.cfg.context:
            raise ValueError("Greedy evaluation context exceeded")
        x=torch.tensor([v+[EOS]*(width-len(v)) for v in seq],device=device,dtype=torch.long)
        last=torch.tensor([len(v)-1 for v in seq],device=device)
        logits=model(x)[torch.arange(len(seq),device=device),last]
        logits[:,BOS]=float("-inf")
        for idx,token in zip(active,logits.argmax(-1).tolist()):
            if token==EOS: done[idx]=True
            else: answers[idx].append(token)
    return [(bytes(a),d) for a,d in zip(answers,done)]


def score(model, records, device, max_new=12, sliding=False):
    model.eval()
    totals=Counter(); hits=Counter()
    eos_count=0
    with torch.inference_mode():
        for i in range(0,len(records),24):
            rs=records[i:i+24]
            outputs=greedy_group(model,rs,device,max_new=max_new,sliding=sliding)
            for r,(result,eos) in zip(rs,outputs):
                keys=("all",r["language"],r["task"],r["language"]+"_"+r["task"])
                correct=eos and result==r["answer"].encode()
                eos_count+=int(eos)
                for k in keys:
                    totals[k]+=1
                    hits[k]+=int(correct)
    return {"groups":{k:{"correct":hits[k],"total":totals[k],"exact_match":hits[k]/totals[k]} for k in sorted(totals)},
            "eos_terminated":eos_count}


def load_base(root,device,expected_corpus):
    root=Path(root)
    m=json.loads((root/"azad-text.manifest.json").read_text())
    path=root/"azad-text.pt"
    if (m.get("architecture")!="azad-decoder-v1" or m.get("initialization")!="random"
            or m.get("tokenizer")!="azad-utf8-byte-v1" or m.get("validated_for_production") is not False
            or m.get("checkpoint_sha256")!=sha(path) or m.get("corpus_manifest_sha256")!=expected_corpus):
        raise ValueError("Checkpoint is not the verified Azad experimental base")
    raw=torch.load(path,map_location=device,weights_only=True)
    model=AzadModel(ModelConfig(**raw["config"])).to(device)
    model.load_state_dict(raw["state_dict"],strict=True)
    if sum(p.numel() for p in model.parameters())!=m["parameter_count"]:
        raise ValueError("Base parameter count mismatch")
    return model,m


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--base",required=True,type=Path)
    p.add_argument("--expected-corpus-sha256",required=True)
    p.add_argument("--output",required=True,type=Path)
    p.add_argument("--steps",default=1200,type=int)
    p.add_argument("--batch-size",default=12,type=int)
    p.add_argument("--learning-rate",default=0.0007,type=float)
    p.add_argument("--seed",default=73,type=int)
    p.add_argument("--cpu-threads",default=2,type=int)
    a=p.parse_args()
    if not 1<=a.steps<=10000 or not 1<=a.batch_size<=64 or not 0<a.learning_rate<=0.01 or a.cpu_threads<1:
        p.error("Invalid experiment settings")
    torch.set_num_threads(a.cpu_threads)
    torch.manual_seed(a.seed)
    device="cpu"
    model,base=load_base(a.base,device,a.expected_corpus_sha256)
    rs,report=dataset()
    sets={s:[r for r in rs if r["split"]==s] for s in ("train","validation","test")}
    # Evaluate the untouched holdout exactly once per checkpoint. Never train on it.
    before={"validation_loss":heldout_loss(model,sets["validation"],device),
            "test_exact_match":score(model,sets["test"],device)}
    print("AZAD_INSTRUCTION_BASELINE="+json.dumps(before,separators=(",",":")),flush=True)
    rng=random.Random(a.seed)
    opt=torch.optim.AdamW(model.parameters(),lr=a.learning_rate)
    model.train()
    for step in range(1,a.steps+1):
        chosen=rng.choices(sets["train"],k=a.batch_size)
        opt.zero_grad(set_to_none=True)
        l=loss(model,chosen,device)
        if not torch.isfinite(l): raise RuntimeError("Nonfinite instruction loss")
        l.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(),1.)
        opt.step()
        if step==1 or step%200==0 or step==a.steps:
            vl=heldout_loss(model,sets["validation"],device)
            print(json.dumps({"step":step,"answer_only_train_loss":l.item(),"validation_loss":vl}),flush=True)
            model.train()
    after={"validation_loss":heldout_loss(model,sets["validation"],device),
           "test_exact_match":score(model,sets["test"],device)}
    a.output.mkdir(parents=True,exist_ok=False)
    cp=a.output/"azad-text.pt"
    torch.save({"config":model.cfg.as_dict(),"state_dict":model.state_dict()},cp)
    meta={**base,"pretraining_steps":base["training_steps"],"training_steps":base["training_steps"]+a.steps,
          "instruction_training_steps":a.steps,"instruction_dataset":report,
          "instruction_seed":a.seed,"instruction_learning_rate":a.learning_rate,"instruction_batch_size":a.batch_size,
          "parent_checkpoint_sha256":base["checkpoint_sha256"],"checkpoint_sha256":sha(cp),
          "instruction_evaluation_before":before,"instruction_evaluation_after":after,
          "validated_for_production":False}
    (a.output/"azad-text.manifest.json").write_text(json.dumps(meta,indent=2),encoding="utf-8")
    print("AZAD_INSTRUCTION_REPORT="+json.dumps(meta,separators=(",",":")),flush=True)


if __name__=="__main__":
    main()
