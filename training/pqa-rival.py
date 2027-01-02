"""Global cost-augmented structured passive-aggressive training with averaged weights.
python training/pqa-rival.py model.json examples.0.jsonl ... [only 0..779].
The calibration partition (600..779) selects an epoch; never use test questions.
"""
import base64,json,sys,os
os.environ['OPENBLAS_NUM_THREADS']='1'
os.environ['OMP_NUM_THREADS']='1'
import numpy as np
from functools import lru_cache

V=65536;L=24
rng=np.random.default_rng(42)
def dense(xs):
    a=np.full((len(xs),max(map(len,xs))),V,dtype='i')
    for i,x in enumerate(xs):a[i,:len(x)]=x
    return a
@lru_cache(maxsize=121)
def positions(n):
    i,j=np.nonzero(np.triu(np.ones((n,n),dtype=bool))&np.tril(np.ones((n,n),dtype=bool),L-1))
    return i,j,j-i
class Example:
    def __init__(self,line):
        self.article,self.serial,self.positive,gold,null,length,entries=json.loads(line)
        assert 0<=self.article<780
        self.gold=[tuple(x) for x in gold]
        self.goldset=set(self.gold or [(-1,0,0)])
        self.null=np.array(null,dtype='i')
        self.length=dense(length)
        self.rows=[(np.array(r,dtype='i'),dense(a),dense(b),dense(ins)) for r,a,b,ins in entries]
    def features(self,z):
        rank,i,j=z
        if rank<0:return self.null,np.ones(len(self.null),'f')
        r,a,b,ins=self.rows[rank];k=j-i
        flat=np.concatenate([r,a[i],b[j],self.length[k],ins[i:j+1].ravel()])
        core=len(r)+a.shape[1]+b.shape[1]+self.length.shape[1]
        factors=np.ones(len(flat),'f');factors[core:]=1/(k+1)
        keep=flat!=V
        return flat[keep],factors[keep]
    def rank(self,w,augment=False):
        null=float(w[self.null].sum());best=(-1,0,0);bestv=null
        spanbest=(-1,0,0);spanv=-np.inf;gv=-np.inf;g=None
        if not self.gold:gv=null;g=best
        if augment and self.gold:bestv+=1
        length=w[self.length].sum(axis=1)
        for rank,(r,a,b,ins) in enumerate(self.rows):
            i,j,k=positions(a.shape[0])
            aa=w[a].sum(axis=1);bb=w[b].sum(axis=1)
            pp=np.r_[0,np.cumsum(w[ins].sum(axis=1),dtype=np.float64)]
            v=w[r].sum()+aa[i]+bb[j]+length[k]+(pp[j+1]-pp[i])/(k+1)
            idx=int(v.argmax());vv=float(v[idx])
            if vv>spanv:spanv=vv;spanbest=(rank,int(i[idx]),int(j[idx]))
            if augment:
                # A wrong direct prediction on an annotated unanswerable item
                # costs more than a wrong boundary. Unsupported retrieved
                # answerable items teach the null option without using labels elsewhere.
                wrong=1.5 if not self.positive else 1.0 if self.gold else .75
                v=v+wrong
                for _,start,end in (z for z in self.gold if z[0]==rank):
                    pos=np.flatnonzero((i==start)&(j==end))
                    assert len(pos)==1
                    index=pos[0];v[index]-=wrong
                    if v[index]>gv:gv=float(v[index]);g=(rank,start,end)
            idx=int(v.argmax());vv=float(v[idx])
            if vv>bestv:bestv=vv;best=(rank,int(i[idx]),int(j[idx]))
        return best,bestv,g,gv,spanbest,spanv
data=[]
for path in sys.argv[2:]:
    with open(path) as f:
        for line in f:data.append(Example(line))
data.sort(key=lambda t:(t.article,t.serial))
fit=[x for x in data if x.article<600];cal=[x for x in data if x.article>=600]
assert len(fit)>1000 and len(cal)>100
print('fit',len(fit),'supported',sum(bool(x.gold) for x in fit),'calibration',len(cal),'supported',sum(bool(x.gold) for x in cal),flush=True)
w=np.zeros(V+1,'f');totals=np.zeros(V+1,'d');last=np.zeros(V+1,'i')
step=0;bestkey=(-1,-1);chosen=0;best=None
for epoch in range(1,9):
    updates=0
    for i in rng.permutation(len(fit)):
        z=fit[int(i)];step+=1
        pred,pv,g,gv,_,_=z.rank(w,True)
        if pred in z.goldset or g is None or pv<=gv:continue
        pos,pa=z.features(g);neg,na=z.features(pred)
        ids,inv=np.unique(np.r_[pos,neg],return_inverse=True)
        delta=np.bincount(inv,weights=np.r_[pa,-na]).astype('f')
        keep=delta!=0;ids=ids[keep];delta=delta[keep]
        den=float(delta@delta)
        if not den:continue
        tau=min(.18,max(0.,(pv-gv)/den))
        totals[ids]+=(step-last[ids])*w[ids]
        last[ids]=step;w[ids]+=tau*delta
        updates+=1
    avg=((totals+(step+1-last)*w)/(step+1)).astype('f')
    exact=spanexact=missingnull=unsupportednull=offers=0
    for z in cal:
        p,_,_,_,span,_=z.rank(avg)
        exact+=int(p[0]>=0 and p in z.goldset)
        spanexact+=int(span[0]>=0 and span in z.goldset)
        missingnull+=int(not z.positive and p[0]<0)
        unsupportednull+=int(not z.gold and p[0]<0)
        offers+=int(p[0]>=0)
    print(json.dumps(dict(epoch=epoch,updates=updates,calibrationTopSpanExact=spanexact,calibrationJointExact=exact,calibrationTrueMissingNull=missingnull,calibrationUnsupportedNull=unsupportednull,calibrationOffers=offers)),flush=True)
    key=(spanexact,exact)
    if key>bestkey:bestkey=key;chosen=epoch;best=avg[:V].copy()
assert best is not None
scale=float(max(abs(best))/32767) or 1
q=np.rint(best/scale).astype('<i2')
json.dump(dict(weights=base64.b64encode(q.tobytes()).decode(),scale=scale),open(sys.argv[1],'w'))
print(json.dumps(dict(chosenEpoch=chosen,nonzero=int((q!=0).sum()),fitQuestions=len(fit),fitGoldGroups=sum(bool(x.gold) for x in fit),calibrationQuestions=len(cal),calibrationGoldGroups=sum(bool(x.gold) for x in cal))),flush=True)
