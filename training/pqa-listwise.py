"""Group-normalized span ranking with an explicit null option.
python training/pqa-listwise.py spans.txt > model.json
Null is gold when no candidate exactly matches a reference. Train articles 0..779;
use articles 780..900 only to choose the epoch and report validation.
"""
import os,sys,json
os.environ['OPENBLAS_NUM_THREADS']='2'
os.environ['OMP_NUM_THREADS']='2'
import numpy as np
rng=np.random.default_rng(42)
data=np.loadtxt(sys.argv[1],dtype=np.float32)
starts=np.flatnonzero(data[:,4]==1)
groups=np.split(np.arange(len(data)),starts[1:])
assert starts[0]==0 and len(groups)==len(starts)
fit=np.flatnonzero(data[starts,0]<780)
dev=np.flatnonzero(data[starts,0]>=780)
assert len(fit)>1000 and len(dev)>100
fitrows=data[:,0]<780
X=data[:,4:]
mean=X[fitrows].mean(0);scale=np.maximum(X[fitrows].std(0),.08)
X=np.clip((X-mean)/scale,-5,5)
Y=data[:,2];H=48;J=24
def init(d,n):return (rng.normal(size=(d,n))*np.sqrt(2/d)).astype('f')
params=[init(X.shape[1],H),np.zeros(H,'f'),init(H,J),np.zeros(J,'f'),init(J,1),np.zeros(1,'f')]
m=[np.zeros_like(p) for p in params];v=[np.zeros_like(p) for p in params];step=0
def batch(groupids):
    lengths=np.array([len(groups[i]) for i in groupids])
    idx=np.concatenate([groups[i] for i in groupids])
    begin=np.r_[0,np.cumsum(lengths)[:-1]]
    owner=np.repeat(np.arange(len(groupids)),lengths)
    return X[idx],Y[idx],begin,owner,idx
def run(B,train=False):
    global step
    x,y,begin,owner,idx=B
    A,b,C,d,G,h=params
    pre=np.maximum(x@A+b,0)
    mask=(rng.random(pre.shape)>.13).astype('f')/.87 if train else 1
    hidden=np.maximum((pre*mask)@C+d,0)
    logits=(hidden@G+h)[:,0]
    p=np.exp(np.clip(logits-np.maximum.reduceat(logits,begin)[owner],-40,0))
    p/=np.add.reduceat(p,begin)[owner]
    good=np.add.reduceat(p*y,begin)
    assert np.min(np.add.reduceat(y,begin))>0
    loss=-np.mean(np.log(np.maximum(good,1e-30)))
    if not train:return float(loss),p
    dz=((p-p*y/np.maximum(good[owner],1e-30))/len(begin))[:,None]
    u=(dz@G.T)*(hidden>0)
    dp=(u@C.T)*(pre>0)*mask
    grads=[x.T@dp,dp.sum(0),(pre*mask).T@u,u.sum(0),hidden.T@dz,dz.sum(0)]
    step+=1
    for i,(w,g) in enumerate(zip(params,grads)):
        m[i]=.9*m[i]+.1*g;v[i]=.999*v[i]+.001*g*g
        w-=.001*(m[i]/(1-.9**step))/(np.sqrt(v[i]/(1-.999**step))+1e-7)
    return loss
valid=batch(dev)
bestloss=float('inf');best=None
print('fit groups',len(fit),'fit spans',int(fitrows.sum()),'dev groups',len(dev),'features',X.shape[1],file=sys.stderr)
for epoch in range(12):
    order=rng.permutation(fit)
    for i in range(0,len(order),48):run(batch(order[i:i+48]),True)
    loss,p=run(valid)
    start=valid[2];end=np.r_[start[1:],len(p)]
    top=np.array([lo+p[lo:hi].argmax() for lo,hi in zip(start,end)])
    correct=int((valid[1][top]*(top!=start)).sum())
    print('epoch',epoch+1,'dev loss',round(loss,5),'exact',correct,'non-null',int((top!=start).sum()),file=sys.stderr)
    if loss<bestloss:
        bestloss=loss;best=[a.copy() for a in params]
params=best
loss,p=run(valid)
start=valid[2];end=np.r_[start[1:],len(p)]
top=np.array([lo+p[lo:hi].argmax() for lo,hi in zip(start,end)])
idx=valid[4]
for cutoff in (.2,.3,.4,.5,.6,.7,.8,.9,.95):
    selected=top[(top!=start)&(p[top]>=cutoff)]
    print('threshold',cutoff,'offered',len(selected),'exact',int(valid[1][selected].sum()),'missing',int((1-data[idx[selected],3]).sum()),file=sys.stderr)
A,b,C,d,G,h=params
def arr(a):return np.round(a.astype('d'),7).tolist()
print(json.dumps(dict(mean=arr(mean),scale=arr(scale),A=arr(A),b=arr(b),C=arr(C),d=arr(d),G=arr(G[:,0]),h=round(float(h[0]),7)),separators=(',',':')))
