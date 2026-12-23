"""Train an independent, small Persian next-token network on CPU. Requires NumPy."""
import base64, json, os, pathlib
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
root=pathlib.Path(__file__).resolve().parents[1]
data=[s.split('|') for s in (root/'training/verse-fa.txt').read_text().splitlines()]
labels=[r[0] for r in data]
vocab=['$']+sorted({w for row in data for line in row[1:] for w in line.split()})
# Predict each next word from subject, variant, position and previous word.
size=len(labels)+2+24+len(vocab)
rows=[]
for i,row in enumerate(data):
    for j,line in enumerate(row[1:]):
        prev=0
        for t,word in enumerate(line.split()+['$']):
            assert t<24
            token=vocab.index(word)
            rows.append(([i,28+j,30+t,54+prev],token))
            prev=token
assert len(labels)==28
X=np.zeros((len(rows),size))
for i,(idx,_) in enumerate(rows): X[i,idx]=1
y=np.array([v for _,v in rows])
rng=np.random.default_rng(42)
A=rng.normal(0,.1,(size,64))
B=rng.normal(0,.1,(64,len(vocab)))
for epoch in range(600):
    H=np.tanh(X@A)
    scores=H@B
    prob=np.exp(scores-scores.max(1,keepdims=True))
    prob/=prob.sum(1,keepdims=True)
    if prob[np.arange(len(y)),y].min()>.92: break
    prob[np.arange(len(y)),y]-=1
    A-=.01*X.T@((prob@B.T)*(1-H*H))
    B-=.01*H.T@prob
def pack(w):
    scale=np.abs(w).max()/127
    quant=(w/scale).round().astype(np.int8)
    return [float(scale),base64.b64encode(quant.tobytes()).decode()],scale*quant
a,qa=pack(A)
b,qb=pack(B)
assert np.all((np.tanh(X@qa)@qb).argmax(1)==y)
print(len(y),'training tokens,',len(vocab),'vocabulary,',epoch,'epochs,',A.size+B.size,'parameters')
(root/'ai/verse-v1.json').write_text(json.dumps(dict(labels=labels,vocab=vocab,a=a,b=b),ensure_ascii=False,separators=(',',':')))
