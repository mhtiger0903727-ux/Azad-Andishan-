"""Fit IBM-1-style lexical correspondences from gold-containing training sentences.
Only supplied articles 0..599; no test or development access.
python training/pqa-translation.py pairs.jsonl > lexicon.json
"""
import sys,json,collections,math
import numpy as np
pairs=[json.loads(line) for line in open(sys.argv[1])]
assert pairs and all(0<=p[0]<600 for p in pairs)
qfreq=collections.Counter(w for _,q,s in pairs for w in q)
sfreq=collections.Counter(w for _,q,s in pairs for w in s)
qwords=sorted(w for w,n in qfreq.items() if n>=3)
swords=['<null>']+sorted(w for w,n in sfreq.items() if n>=3)
qid={w:i for i,w in enumerate(qwords)};sid={w:i for i,w in enumerate(swords)}
pairid={};row=[];col=[];groups=[]
for _,q,s in pairs:
    sids=[0]+[sid[w] for w in s if w in sid]
    for w in q:
        if w not in qid:continue
        qi=qid[w];g=[]
        for si in sids:
            key=(si,qi)
            k=pairid.get(key)
            if k is None:
                k=len(row);pairid[key]=k;row.append(si);col.append(qi)
            g.append(k)
        groups.append(g)
row=np.array(row);col=np.array(col)
starts=np.r_[0,np.cumsum([len(g) for g in groups])[:-1]]
owner=np.repeat(np.arange(len(groups)),[len(g) for g in groups])
ix=np.concatenate(groups)
counts=np.bincount(row,minlength=len(swords))
prob=1/np.maximum(counts[row],1)
for epoch in range(7):
    v=prob[ix];z=np.add.reduceat(v,starts)
    v/=np.maximum(z[owner],1e-30)
    e=np.bincount(ix,weights=v,minlength=len(row))
    total=np.bincount(row,weights=e,minlength=len(swords))
    prob=e/np.maximum(total[row],1e-30)
    print('epoch',epoch+1,'mean logsum',round(float(np.log(np.maximum(z,1e-30)).mean()),5),file=sys.stderr)
result={}
for si,qi,p in zip(row,col,prob):
    if si==0 or p<.025:continue
    q,s=qwords[qi],swords[si]
    # Downweight frequent question words using their marginal probability.
    lift=p/(qfreq[q]/len(pairs))
    if lift<1.6:continue
    result.setdefault(q,[]).append((s,round(float(p),6),round(float(min(8,lift)),5)))
result={q:sorted(v,key=lambda a:(-a[1],-a[2],a[0]))[:16] for q,v in result.items()}
print('pairs',len(pairs),'source words',len(swords),'question words',len(qwords),'lexical edges',sum(map(len,result.values())),file=sys.stderr)
print(json.dumps(result,ensure_ascii=False,separators=(',',':')))
