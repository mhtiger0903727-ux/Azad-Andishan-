"""Extend the verified owner-trained Azad decoder's positional context, then
fine-tune only on synthetic memory prompts plus prior training-only replay.
This is a research experiment, never a production promotion.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import random

import torch
from azad_model import AzadModel,ModelConfig
from train_instruction import load_base,loss,heldout_loss,score,greedy_group,sha
from instruction_data import dataset as instruction_dataset
from reasoning_data import dataset as reasoning_dataset
from context_data import dataset,counterfactual,render,CONTEXT


def extend(model):
    old=model.cfg.context
    expanded=AzadModel(ModelConfig(**{**model.cfg.as_dict(),"context":CONTEXT}))
    state=model.state_dict()
    before=state["position.weight"]
    # Preserve all old weights, including old positions. New random positions
    # are initialized independently; no imported parameters.
    state["position.weight"]=torch.cat((before,expanded.position.weight.detach()[old:].clone()))
    expanded.load_state_dict(state,strict=True)
    return expanded


def evaluated(model,rows,device,include=True):
    prepared=[{**r,"formatted_prompt":render(r,model.cfg.context,include)[0]} for r in rows]
    return score(model,prepared,device,max_new=4,sliding=True)


def paired_score(model,rows,device):
    originals=[r for r in rows if r["target_index"] is not None]
    changed=[counterfactual(r) for r in originals]
    model.eval()
    hits=changed_hits=both=0
    with torch.inference_mode():
        for i in range(0,len(originals),12):
            rs=originals[i:i+12];cs=changed[i:i+12]
            x=greedy_group(model,rs,device,max_new=4)
            y=greedy_group(model,cs,device,max_new=4)
            for a,b,r,c in zip(x,y,rs,cs):
                h=a==(r["answer"].encode(),True);j=b==(c["answer"].encode(),True)
                hits+=h;changed_hits+=j;both+=h and j
    return {"pairs":len(originals),"original_correct":hits,"changed_correct":changed_hits,"both_correct":both}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--base",required=True,type=Path)
    p.add_argument("--expected-corpus-sha256",required=True)
    p.add_argument("--output",required=True,type=Path)
    p.add_argument("--steps",type=int,default=600)
    p.add_argument("--batch-size",type=int,default=4)
    p.add_argument("--learning-rate",type=float,default=.0005)
    p.add_argument("--seed",type=int,default=139)
    p.add_argument("--cpu-threads",type=int,default=2)
    a=p.parse_args()
    if not 1<=a.steps<=5000 or not 2<=a.batch_size<=16 or not 0<a.learning_rate<=.01 or a.cpu_threads<1:p.error("Invalid experiment settings")
    torch.set_num_threads(a.cpu_threads);torch.manual_seed(a.seed)
    device="cpu"
    original,parent=load_base(a.base,device,a.expected_corpus_sha256)
    reasons,reason_report=reasoning_dataset()
    instructions,instruction_report=instruction_dataset()
    if (original.cfg.context!=96 or parent.get("reasoning_training_steps")!=1600
          or parent.get("reasoning_dataset",{}).get("dataset_sha256")!=reason_report["dataset_sha256"]
          or parent.get("instruction_dataset",{}).get("dataset_sha256")!=instruction_report["dataset_sha256"]):
        raise ValueError("Expected the independently trained verified reasoning experiment")
    rows,report=dataset()
    parts={s:[r for r in rows if r["split"]==s] for s in ("train","validation","test")}
    old_train=[r for r in instructions+reasons if r["split"]=="train"]
    instruction_test=[r for r in instructions if r["split"]=="test"]
    reason_test=[r for r in reasons if r["split"]=="test"]
    model=extend(original)
    # The window extension must not change existing short-sequence logits.
    original.eval();model.eval()
    sample=torch.tensor([[256,65,66,67]])
    with torch.inference_mode():assert torch.allclose(model(sample),original(sample),atol=1e-6)
    before={"original_context_test":evaluated(original,parts["test"],device),
            "expanded_context_test":evaluated(model,parts["test"],device),
            "expanded_validation_loss":heldout_loss(model,parts["validation"],device,batch_size=8),
            "instruction_test":score(original,instruction_test,device),
            "reasoning_test":score(original,reason_test,device)}
    print("AZAD_CONTEXT_BASELINE="+json.dumps(before,separators=(",",":")),flush=True)
    del original
    rng=random.Random(a.seed)
    opt=torch.optim.AdamW(model.parameters(),lr=a.learning_rate)
    model.train()
    for step in range(1,a.steps+1):
        chosen=rng.choices(parts["train"],k=a.batch_size)
        replay=rng.choices(old_train,k=2)
        opt.zero_grad(set_to_none=True)
        l=.8*loss(model,chosen,device)+.2*loss(model,replay,device)
        if not torch.isfinite(l):raise RuntimeError("Nonfinite context loss")
        l.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(),1.)
        opt.step()
        if step==1 or step%100==0 or step==a.steps:
            vl=heldout_loss(model,parts["validation"],device,batch_size=8)
            print(json.dumps({"step":step,"mixed_train_loss":l.item(),"validation_loss":vl}),flush=True)
            model.train()
    after={"expanded_context_test":evaluated(model,parts["test"],device),
           "no_memory_ablation":evaluated(model,parts["test"],device,False),
           "counterfactual_test":paired_score(model,parts["test"],device),
           "expanded_validation_loss":heldout_loss(model,parts["validation"],device,batch_size=8),
           "instruction_test":score(model,instruction_test,device),
           "reasoning_test":score(model,reason_test,device)}
    a.output.mkdir(parents=True,exist_ok=False)
    cp=a.output/"azad-text.pt"
    torch.save({"config":model.cfg.as_dict(),"state_dict":model.state_dict()},cp)
    meta={**parent,"parameter_count":sum(p.numel() for p in model.parameters()),"config":model.cfg.as_dict(),
          "training_steps":parent["training_steps"]+a.steps,"context_training_steps":a.steps,
          "context_parent_checkpoint_sha256":parent["checkpoint_sha256"],"context_dataset":report,
          "context_parent_window":96,"context_window":CONTEXT,"context_seed":a.seed,
          "context_learning_rate":a.learning_rate,"context_batch_size":a.batch_size,
          "context_replay_records_per_step":2,"context_replay_loss_weight":.2,
          "checkpoint_sha256":sha(cp),"context_evaluation_before":before,"context_evaluation_after":after,
          "validated_for_production":False}
    (a.output/"azad-text.manifest.json").write_text(json.dumps(meta,indent=2),encoding="utf-8")
    print("AZAD_CONTEXT_REPORT="+json.dumps(meta,separators=(",",":")),flush=True)

if __name__=="__main__":main()
