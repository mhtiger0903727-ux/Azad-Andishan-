import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'training'))
from evidence_data import dataset,counterfactual,no_evidence
rows=[r for r in dataset()[0] if r['split']=='test']
def case(r):
    # Quote identifiers to preserve absent identifiers, and supply no operation or key fields.
    q=r['prompt']
    for k in r['keys']:q=q.replace(k,'«'+k+'»')
    return dict(prompt=q,claims=r['claims'],expected=r['expected'])
print(json.dumps({name:[case(fn(r)) for r in rows] for name,fn in [('heldout',lambda r:r),('changed',counterfactual),('empty',no_evidence)]}))
