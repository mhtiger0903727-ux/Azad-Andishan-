"""Continue the owner-trained Azad instruction experiment with new reasoning tasks
and a replay sample of old training records only. Report model and solver separately.
"""
import argparse
import json
from pathlib import Path
import random

import torch
from train_instruction import load_base, loss, heldout_loss, score, sha
from instruction_data import dataset as old_dataset
from reasoning_data import dataset, solver_benchmark


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base",required=True,type=Path)
    parser.add_argument("--expected-corpus-sha256",required=True)
    parser.add_argument("--output",required=True,type=Path)
    parser.add_argument("--steps",type=int,default=1600)
    parser.add_argument("--batch-size",type=int,default=12)
    parser.add_argument("--learning-rate",type=float,default=0.0005)
    parser.add_argument("--seed",type=int,default=101)
    parser.add_argument("--cpu-threads",type=int,default=2)
    a=parser.parse_args()
    if not 1<=a.steps<=10000 or not 1<=a.batch_size<=64 or not 0<a.learning_rate<=.01 or a.cpu_threads<1:
        parser.error("Invalid experiment settings")
    torch.set_num_threads(a.cpu_threads)
    torch.manual_seed(a.seed)
    device="cpu"
    model,base=load_base(a.base,device,a.expected_corpus_sha256)
    old,old_report=old_dataset()
    if (base.get("instruction_training_steps")!=1200 or
            base.get("instruction_dataset",{}).get("dataset_sha256")!=old_report["dataset_sha256"]):
        raise ValueError("Base is not the verified owner-trained instruction experiment")
    rows,report=dataset()
    parts={s:[r for r in rows if r["split"]==s] for s in ("train","validation","test")}
    old_train=[r for r in old if r["split"]=="train"]
    old_test=[r for r in old if r["split"]=="test"]
    before={"validation_loss":heldout_loss(model,parts["validation"],device),
            "new_test_model":score(model,parts["test"],device),
            "previous_test_model":score(model,old_test,device)}
    print("AZAD_REASONING_BASELINE="+json.dumps(before,separators=(",",":")),flush=True)
    rng=random.Random(a.seed)
    opt=torch.optim.AdamW(model.parameters(),lr=a.learning_rate)
    replay_n=max(1,a.batch_size//4)
    if replay_n>=a.batch_size: parser.error("Batch size must support mixed rehearsal")
    model.train()
    for step in range(1,a.steps+1):
        chosen=rng.choices(parts["train"],k=a.batch_size-replay_n)+rng.choices(old_train,k=replay_n)
        rng.shuffle(chosen)
        opt.zero_grad(set_to_none=True)
        l=loss(model,chosen,device)
        if not torch.isfinite(l): raise RuntimeError("Nonfinite training loss")
        l.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(),1.)
        opt.step()
        if step==1 or step%200==0 or step==a.steps:
            vl=heldout_loss(model,parts["validation"],device)
            print(json.dumps({"step":step,"answer_only_train_loss":l.item(),"validation_loss":vl}),flush=True)
            model.train()
    after={"validation_loss":heldout_loss(model,parts["validation"],device),
           "new_test_model":score(model,parts["test"],device),
           "previous_test_model":score(model,old_test,device),
           "new_test_local_solver":solver_benchmark(rows)}
    a.output.mkdir(parents=True,exist_ok=False)
    cp=a.output/"azad-text.pt"
    torch.save({"config":model.cfg.as_dict(),"state_dict":model.state_dict()},cp)
    meta={**base,"training_steps":base["training_steps"]+a.steps,
          "reasoning_training_steps":a.steps,"reasoning_dataset":report,
          "reasoning_seed":a.seed,"reasoning_learning_rate":a.learning_rate,"reasoning_batch_size":a.batch_size,
          "reasoning_replay_records_per_batch":replay_n,
          "reasoning_parent_checkpoint_sha256":base["checkpoint_sha256"],"checkpoint_sha256":sha(cp),
          "reasoning_evaluation_before":before,"reasoning_evaluation_after":after,
          "validated_for_production":False}
    (a.output/"azad-text.manifest.json").write_text(json.dumps(meta,indent=2),encoding="utf-8")
    print("AZAD_REASONING_REPORT="+json.dumps(meta,separators=(",",":")),flush=True)


if __name__=="__main__": main()
