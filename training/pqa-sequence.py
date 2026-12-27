"""python training/pqa-sequence.py sequences.txt sequence.json
Token projection, five-position convolution, three outputs.
Train on articles 0..779 only. Report dev accuracy with oracle sentences.
"""
import os,json,sys
os.environ['OPENBLAS_NUM_THREADS']='1'
os.environ['OMP_NUM_THREADS']='1'
import numpy as np
rng=np.random.default_rng(42)
data=np.loadtxt(sys.argv[1],dtype=np.float32)
starts=np.flatnonzero(data[:,1]==0)
groups=np.split(np.arange(len(data)),starts[1:])
fit=np.flatnonzero(data[starts,0]<780)
dev=np.flatnonzero(data[starts,0]>=780)
X=data[:,5:]
Y=data[:,2:5]
A=X[data[:,0]<780]
mu=A.mean(0)
scale=np.maximum(A.std(0),.1)
X=np.clip((X-mu)/scale,-5,5)
def batch(ids):
    size=np.array([len(groups[i]) for i in ids])
    idx=np.concatenate([groups[i] for i in ids])
    begin=np.cumsum(size)-size
    owner=np.repeat(np.arange(len(ids)),size)
    left=begin[owner]
    near=np.arange(len(idx))[:,None]+np.arange(-2,3)
    near[(near<left[:,None])|(near>=(left+size[owner])[:,None])]=len(idx)
    return X[idx],Y[idx],begin,owner,near
def init(d,n):
    return (rng.normal(size=(d,n))*np.sqrt(2/d)).astype('f')
params=[init(X.shape[1],24),np.zeros(24,'f'),init(120,32),np.zeros(32,'f'),init(32,3),np.zeros(3,'f')]
m=[np.zeros_like(p) for p in params]
v=[np.zeros_like(p) for p in params]
step=0
def run(B,train=False):
    global step
    x,y,begin,owner,near=B
    a,b,c,d,e,f=params
    h=np.maximum(x@a+b,0)
    mask=1
    if train:
        mask=(rng.random(h.shape)>.15).astype('f')/.85
    z=np.vstack([h*mask,np.zeros((1,24),'f')])[near].reshape(-1,120)
    u=np.maximum(z@c+d,0)
    logits=u@e+f
    logits[:,:2]-=np.maximum.reduceat(logits[:,:2],begin,axis=0)[owner]
    p=np.exp(np.clip(logits,-40,40))
    p[:,:2]/=np.add.reduceat(p[:,:2],begin,axis=0)[owner]
    p[:,2]/=1+p[:,2]
    if not train:
        pred=np.maximum.reduceat(p[:,:2],begin,axis=0)
        correct=pred==np.add.reduceat(p[:,:2]*y[:,:2],begin,axis=0)
        return correct.mean(0),correct.all(1).mean(),-np.sum(y[:,:2]*np.log(p[:,:2]))/len(begin)
    g=(p-y)/len(begin)
    g[:,2]*=.06
    du=(g@e.T)*(u>0)
    dz=(du@c.T).reshape(-1,5,24)
    dh=np.zeros((len(h)+1,24),'f')
    for k in range(5):
        valid=near[:,k]<len(h)
        dh[near[valid,k]]+=dz[valid,k]
    dh=dh[:-1]*(h>0)*mask
    grads=[x.T@dh,dh.sum(0),z.T@du,du.sum(0),u.T@g,g.sum(0)]
    step+=1
    for i,(w,grad) in enumerate(zip(params,grads)):
        m[i]=.9*m[i]+.1*grad
        v[i]=.999*v[i]+.001*grad**2
        w-=.002*(m[i]/(1-.9**step))/(np.sqrt(v[i]/(1-.999**step))+1e-7)
val=batch(dev)
best=np.inf
for epoch in range(22):
    ids=rng.permutation(fit)
    for k in range(0,len(ids),80):
        run(batch(ids[k:k+80]),True)
    acc,em,loss=run(val)
    print(epoch,acc,em,loss,flush=True)
    if loss<best:
        best=loss
        with open(sys.argv[2],'w') as stream:
            json.dump([np.round(t.astype(float),5).tolist() for t in [mu,scale,*params]],stream,separators=(',',':'))
