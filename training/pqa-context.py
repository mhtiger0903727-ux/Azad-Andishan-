"""python training/pqa-context.py context.jsonl > context.json
Conditional softmax over sentences in the same example, regularized
against the lexical baseline. Fit on the first 780 articles only.
"""
import os,json,sys,re,unicodedata
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from scipy.sparse import csr_matrix
from scipy.optimize import minimize
def words(t):
    s=unicodedata.normalize('NFKC',t).replace('ي','ی').replace('ى','ی').replace('ك','ک')
    return set(re.findall('[آ-ی]{2,}',re.sub('[‌ـ\\u064b-\\u065f]','',s)))
stop=set('در از به با برای و بر این آن که را یک می شده شد است بود دارد'.split())
def examples():
    with open(sys.argv[1]) as f:
        for line in f:
            article,q,label,lines=json.loads(line)
            if article>=780: break
            if label<0 or len(lines)<2:continue
            yield article,words(q),label,[words(s) for s in lines]
def keys(q,s):
    for w in s-q:
        yield '* '+w
        for v in q-stop:
            yield v+' '+w
seen={}
for article,q,label,rows in examples():
    for k in keys(q,rows[label]):
        last,n=seen.get(k,(-1,0))
        if last!=article:seen[k]=(article,n+1)
vocab={k:i for i,k in enumerate(sorted(k for k,(_,n) in seen.items() if n>=6))}
del seen
ind=[];ptr=[0];base=[];starts=[];answers=[]
for article,q,label,rows in examples():
    starts.append(len(base))
    answers.append(len(base)+label)
    freq={w:sum(w in row for row in rows) for w in q}
    for i,s in enumerate(rows):
        ind.extend(vocab[k] for k in keys(q,s) if k in vocab)
        ptr.append(len(ind))
        base.append(1.3*sum(1/np.sqrt(freq[w]) for w in (s&q)-stop)-.012*len(s)+.25*(i==0))
x=csr_matrix((np.ones(len(ind)),ind,ptr),shape=(len(base),len(vocab)))
owner=np.repeat(np.arange(len(starts)),np.diff(starts+[len(base)]))
def loss(w):
    logits=base+x@w
    logits-=np.maximum.reduceat(logits,starts)[owner]
    p=np.exp(logits)
    p/=np.add.reduceat(p,starts)[owner]
    value=-np.log(p[answers]).sum()+6*w@w
    p[answers]-=1
    return value,x.T@p+12*w
res=minimize(loss,np.zeros(x.shape[1]),method='L-BFGS-B',jac=True,options={'maxiter':80})
print(res.message,x.shape,file=sys.stderr)
weights={k:round(res.x[i],4) for k,i in vocab.items() if abs(res.x[i])>=.16}
print(json.dumps(weights,ensure_ascii=False,separators=(',',':')))
