"""python training/pqa-neural.py neural.txt model.json
Joint start/end softmax over retrieved sentence tokens plus null.
Train only articles 0..779, choose epoch by 780..900 dev cross entropy.
"""
import os,sys,json,base64
os.environ['OPENBLAS_NUM_THREADS']='2'
os.environ['OMP_NUM_THREADS']='2'
import numpy as np
rng=np.random.default_rng(42)
data=np.loadtxt(sys.argv[1],dtype=np.float32)
starts=np.flatnonzero(data[:,3]==-1)
groups=np.split(np.arange(len(data)),starts[1:])
fit=np.flatnonzero(data[starts,0]<780)
dev=np.flatnonzero(data[starts,0]>=780)
ids=data[:,8:20].astype(np.int32)
x=data[:,20:]
y=data[:,4:7]
fitrows=data[:,0]<780
mu=x[fitrows].mean(0);scale=np.maximum(x[fitrows].std(0),.1)
x=np.clip((x-mu)/scale,-5,5)
assert ids.min()>=0 and ids.max()<8192 and starts[0]==0
def batch(groupids):
    lengths=np.array([len(groups[i]) for i in groupids])
    idx=np.concatenate([groups[i] for i in groupids])
    begin=np.cumsum(lengths)-lengths
    owner=np.repeat(np.arange(len(groupids)),lengths)
    pos=np.arange(len(idx))
    near=pos[:,None]+np.arange(-2,3)
    valid=(near>=begin[owner,None])&(near<(begin+lengths)[owner,None])
    near=np.clip(near,0,len(idx)-1)
    valid &= data[idx[near],2]==data[idx,None,2]
    near[~valid]=len(idx)
    return x[idx],ids[idx],y[idx],begin,owner,near
def init(d,n):return (rng.normal(size=(d,n))*np.sqrt(2/d)).astype('f')
mode=sys.argv[3] if len(sys.argv)>3 else 'joint'
if mode not in ('joint','factorized','augmented'):raise ValueError('Unknown training mode')
factorized=mode in ('factorized','augmented')
pretraining=False
D=12;H=32
params=[rng.normal(0,.1,(8192,D)).astype('f'),init(x.shape[1]+D,H),np.zeros(H,'f'),
    init(H*5,H),np.zeros(H,'f'),init(H,4 if factorized else 3),np.zeros(4 if factorized else 3,'f')]
m=[np.zeros_like(p) for p in params];v=[np.zeros_like(p) for p in params];step=0
def run(B,train=False):
    global step
    X,I,Y,begin,owner,near=B
    E,A,b,C,d,G,h=params
    embedding=E[I].mean(axis=1)
    inp=np.concatenate([X,embedding],axis=1)
    pre=np.maximum(inp@A+b,0)
    mask=(rng.random(pre.shape)>.15).astype('f')/.85 if train else 1
    conv=np.vstack([pre*mask,np.zeros((1,H),'f')])[near].reshape(-1,H*5)
    hidden=np.maximum(conv@C+d,0)
    logits=hidden@G+h
    nonnull=Y[begin,0]==0
    if factorized:
        logits[begin,:2]=-1e9
        logits[:,:2]-=np.maximum.reduceat(logits[:,:2],begin,axis=0)[owner]
        p=np.exp(np.clip(logits,-40,40))
        p[begin,:2]=0
        p[:,:2]/=np.maximum(np.add.reduceat(p[:,:2],begin,axis=0)[owner],1e-30)
        p[:,2:]/=1+p[:,2:]
        loss=-np.sum(Y[:,:2]*np.log(np.maximum(p[:,:2],1e-30))*nonnull[owner,None])/max(1,nonnull.sum())
        ab=p[begin,3]
        loss+=float(-np.mean(nonnull*np.log(np.maximum(ab,1e-30))+(~nonnull)*np.log(np.maximum(1-ab,1e-7))))
        correct=np.maximum.reduceat(p[:,:2],begin,axis=0)==np.add.reduceat(p[:,:2]*Y[:,:2],begin,axis=0)
        if not train:
            both=correct.all(1)
            return float(loss),float(((ab>=.5)==nonnull).mean()),int(both[nonnull].sum()),int(nonnull.sum())
        grad=np.zeros_like(p)
        grad[:,:2]=(p[:,:2]-Y[:,:2])*nonnull[owner,None]/max(1,nonnull.sum())
        grad[begin,:2]=0
        grad[:,2]=(p[:,2]-Y[:,2])*.025/len(begin)
        if not pretraining:grad[begin,3]=(ab-nonnull)/len(begin)
    else:
        logits[:,:2]-=np.maximum.reduceat(logits[:,:2],begin,axis=0)[owner]
        p=np.exp(np.clip(logits,-40,40))
        p[:,:2]/=np.add.reduceat(p[:,:2],begin,axis=0)[owner]
        p[:,2]/=1+p[:,2]
        if not train:
            correct=np.maximum.reduceat(p[:,:2],begin,axis=0)==np.add.reduceat(p[:,:2]*Y[:,:2],begin,axis=0)
            both=correct.all(1)
            return float(-np.sum(Y[:,:2]*np.log(np.maximum(p[:,:2],1e-30)))/len(begin)),float(both.mean()),int(both[nonnull].sum()),int(nonnull.sum())
        grad=(p-Y)/len(begin)
        grad[:,2]*=.025
    u=(grad@G.T)*(hidden>0)
    dz=(u@C.T).reshape(-1,5,H)
    dh=np.zeros((len(pre)+1,H),'f')
    for k in range(5):np.add.at(dh,near[:,k],dz[:,k])
    dh=dh[:-1]*(pre>0)*mask
    dp=dh@A.T
    ge=np.zeros_like(E)
    for k in range(I.shape[1]):np.add.at(ge,I[:,k],dp[:,-D:]/I.shape[1])
    grads=[ge,inp.T@dh,dh.sum(0),conv.T@u,u.sum(0),hidden.T@grad,grad.sum(0)]
    step+=1
    for i,(w,g) in enumerate(zip(params,grads)):
        m[i]=.9*m[i]+.1*g;v[i]=.999*v[i]+.001*g*g
        w-=.0015*(m[i]/(1-.9**step))/(np.sqrt(v[i]/(1-.999**step))+1e-7)
print('train groups',len(fit),'train tokens',int(fitrows.sum()),'dev groups',len(dev),'gold nonnull',int((y[starts[fit],0]==0).sum()),flush=True)
val=batch(dev);best=np.inf
if mode=='augmented':
    synth=fit[data[starts[fit],1]<0]
    fit=fit[data[starts[fit],1]>=0]
    assert len(synth)>0 and np.all(data[starts[synth],0]<780)
    print('synthetic groups',len(synth),'real groups',len(fit),flush=True)
    pretraining=True
    for epoch in range(3):
        order=rng.permutation(synth)
        for k in range(0,len(order),60):run(batch(order[k:k+60]),True)
        print('cloze pretraining epoch',epoch+1,flush=True)
    pretraining=False
for epoch in range(14 if not factorized else 12):
    order=rng.permutation(fit)
    for k in range(0,len(order),60):run(batch(order[k:k+60]),True)
    loss,acc,exact,positive=run(val)
    print('epoch',epoch+1,'dev loss',round(loss,5),'dev joint-boundary or answerability accuracy',round(acc,5),'nonnull exact',exact,'/',positive,flush=True)
    if loss<best:
        best=loss
        E=params[0];es=max(float(np.abs(E).max()/30000),1e-8)
        encoded=[es,base64.b64encode(np.round(E/es).astype('<i2').tobytes()).decode()]
        out=[np.round(mu.astype(float),6).tolist(),np.round(scale.astype(float),6).tolist(),encoded,
            *[np.round(t.astype(float),6).tolist() for t in params[1:]]]
        with open(sys.argv[2],'w') as f:json.dump(out,f,separators=(',',':'))
