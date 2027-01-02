"""Structured joint-span attention reader, trained from scratch using NumPy.
Usage: python training/pqa-structured.py examples.jsonl model.json
By default articles 0..779 fit parameters; 780..900 select epoch by joint span loss.
Optional arguments: [epochs [fitEnd [validationEnd]]]. For an independent
verifier use 600 780 so neither stage fits on development. No null class in the span softmax.
"""
import base64,json,os,sys
os.environ['OPENBLAS_NUM_THREADS']='2'
os.environ['OMP_NUM_THREADS']='2'
import numpy as np
rng=np.random.default_rng(42)
D=16; H=40; M=32; V=4096
data=[]
for line in open(sys.argv[1]):
    a,serial,lo,hi,positive,query,entries=json.loads(line)
    assert 0<=a<901 and len(query)<=32 and len(query)>0
    idx,ids,x=zip(*entries)
    data.append((a,np.array(idx,'i'),np.array(ids,'i'),np.array(x,'f'),np.array(query,'i'),lo,hi,positive))
fitEnd=int(sys.argv[4]) if len(sys.argv)>4 else 780
validationEnd=int(sys.argv[5]) if len(sys.argv)>5 else 901
assert 1<=fitEnd<=780 and fitEnd<validationEnd<=901
fit=np.array([i for i,t in enumerate(data) if t[0]<fitEnd]);dev=np.array([i for i,t in enumerate(data) if fitEnd<=t[0]<validationEnd])
assert len(fit)>1000 and len(dev)>100
fitx=np.concatenate([data[i][3] for i in fit])
mu=fitx.mean(0);scale=np.maximum(fitx.std(0),.1)
print('fit groups',len(fit),'fit tokens',len(fitx),'dev groups',len(dev),'fit gold',sum(data[i][5]>0 for i in fit),flush=True)
del fitx
for i,(a,idx,ids,x,q,lo,hi,positive) in enumerate(data):
    data[i]=(a,idx,ids,np.clip((x-mu)/scale,-5,5),q,lo,hi,positive)
def batch(indices):
    ex=[data[i] for i in indices]
    lengths=np.array([len(z[1]) for z in ex]);begin=np.cumsum(lengths)-lengths
    owner=np.repeat(np.arange(len(ex)),lengths);idx=np.concatenate([z[1] for z in ex])
    ids=np.concatenate([z[2] for z in ex]);x=np.concatenate([z[3] for z in ex]);n=len(x)
    qlen=max(len(z[4]) for z in ex)
    query=np.zeros((len(ex),qlen,8),'i');mask=np.zeros((len(ex),qlen),bool)
    y=np.zeros((n,3),'f');non=np.zeros(len(ex),'f')
    for k,z in enumerate(ex):
        length=len(z[4]);query[k,:length]=z[4];mask[k,:length]=True
        lo,hi=z[5:7];y[begin[k]+lo,0]=1;y[begin[k]+hi,1]=1
        if lo>0:y[begin[k]+lo:begin[k]+hi+1,2]=1;non[k]=1
    near=np.arange(n)[:,None]+np.arange(-1,2)
    valid=(near>=begin[owner,None])&(near<(begin+lengths)[owner,None])
    near=np.clip(near,0,n-1)
    valid&=idx[near]==idx[:,None]
    near[~valid]=n
    return x,ids,query,mask,y,non,owner,begin,near,idx
def init(d,n):return (rng.normal(size=(d,n))*np.sqrt(2/d)).astype('f')
params=[rng.normal(0,.1,(V,D)).astype('f'),init(D,D),init(D,D),init(len(mu)+3*D,H),np.zeros(H,'f'),
        init(3*H,M),np.zeros(M,'f'),init(M,4),np.zeros(4,'f'),np.zeros(20,'f')]
mom=[np.zeros_like(p) for p in params];variance=[np.zeros_like(p) for p in params];step=0
def run(B,train=False):
    global step
    X,I,J,mask,Y,nonnull,owner,begin,near,idx=B
    E,Q,K,A,b,C,d,G,h,L=params;N=len(X);Bsize=len(begin)
    ce=E[I].mean(1);qe=E[J].mean(2);qk=qe@Q;ck=ce@K
    qko=qk[owner]
    att=np.einsum('nd,nqd->nq',ck,qko,optimize=True)/np.sqrt(D)
    att[~mask[owner]]=-1e9
    att-=att.max(1,keepdims=True)
    ap=np.exp(att);ap/=ap.sum(1,keepdims=True)
    qeo=qe[owner];ctx=np.einsum('nq,nqd->nd',ap,qeo,optimize=True)
    inp=np.concatenate([X,ce,ctx,ce*ctx],axis=1)
    f=np.maximum(inp@A+b,0)
    dropout=(rng.random(f.shape)>.13).astype('f')/.87 if train else 1
    conv=np.vstack([f*dropout,np.zeros((1,H),'f')])[near].reshape(-1,H*3)
    hidden=np.maximum(conv@C+d,0)
    logits=hidden@G+h
    # Full span log-softmax over valid endpoints within one source sentence.
    # Gold-unavailable examples train answerability, not the span ranking.
    ends=np.arange(N)[:,None]+np.arange(20)
    safe=np.minimum(ends,N-1)
    valid=(ends<N)&(owner[safe]==owner[:,None])&(idx[safe]==idx[:,None])&(idx[:,None]>0)&(nonnull[owner,None]>0)
    i,k=np.nonzero(valid);j=i+k
    base=np.flatnonzero(np.r_[True,owner[i][1:]!=owner[i][:-1]]) if len(i) else np.array([],dtype=int)
    grad=np.zeros_like(logits);dL=np.zeros_like(L);loss=0.;correct=0
    if len(i):
        prefix=np.r_[0.,np.cumsum(logits[:,2],dtype='d')]
        lengths=k+1
        score=logits[i,0]+logits[j,1]+L[k]+.15*(prefix[j+1]-prefix[i])/lengths
        pair_owner=np.repeat(np.arange(len(base)),np.diff(np.r_[base,len(i)]))
        score-=np.maximum.reduceat(score,base)[pair_owner]
        p=np.exp(score);p/=np.maximum(np.add.reduceat(p,base)[pair_owner],1e-30)
        target=Y[i,0]*Y[j,1]
        assert len(base)==int(nonnull.sum()) and np.sum(target)==len(base)
        loss=-np.sum(target*np.log(np.maximum(p,1e-30)))/len(base)
        correct=int((np.maximum.reduceat(p,base)==np.add.reduceat(p*target,base)).sum())
        if train:
            g=(p-target)/len(base)
            np.add.at(grad[:,0],i,g);np.add.at(grad[:,1],j,g)
            np.add.at(dL,k,g)
            delta=np.zeros(N+1)
            np.add.at(delta,i,.15*g/lengths);np.add.at(delta,j+1,-.15*g/lengths)
            grad[:,2]+=np.cumsum(delta)[:-1]
    logistic=lambda z:1/(1+np.exp(-np.clip(z,-40,40)))
    ab=logistic(logits[begin,3]);inside=logistic(logits[:,2])
    loss-=.75*np.mean(nonnull*np.log(np.maximum(ab,1e-30))+(1-nonnull)*np.log(np.maximum(1-ab,1e-7)))
    if not train:
        return float(loss),correct,int(nonnull.sum()),int(((ab>=.5)==nonnull).sum())
    grad[:,2]+=.02*(inside-Y[:,2])/Bsize
    grad[begin,3]=.75*(ab-nonnull)/Bsize
    u=(grad@G.T)*(hidden>0)
    dz=(u@C.T).reshape(-1,3,H);df=np.zeros((N+1,H),'f')
    for k in range(3):np.add.at(df,near[:,k],dz[:,k])
    df=df[:-1]*(f>0)*dropout
    din=df@A.T
    z=len(mu)
    ge=din[:,z:z+D]+din[:,z+2*D:]*ctx
    gc=din[:,z+D:z+2*D]+din[:,z+2*D:]*ce
    dap=np.einsum('nd,nqd->nq',gc,qeo,optimize=True)
    dl=ap*(dap-(dap*ap).sum(1,keepdims=True))
    dck=np.einsum('nq,nqd->nd',dl,qko,optimize=True)/np.sqrt(D)
    dqk=np.add.reduceat(dl[:,:,None]*ck[:,None,:],begin,axis=0)/np.sqrt(D)
    dqe=np.add.reduceat(ap[:,:,None]*gc[:,None,:],begin,axis=0)+dqk@Q.T
    dce=ge+dck@K.T
    dE=np.zeros_like(E)
    for k in range(8):
        np.add.at(dE,I[:,k],dce/8)
        np.add.at(dE,J[:,:,k].reshape(-1),dqe.reshape(-1,D)/8)
    dQ=qe.reshape(-1,D).T@dqk.reshape(-1,D);dK=ce.T@dck
    grads=[dE,dQ,dK,inp.T@df,df.sum(0),conv.T@u,u.sum(0),hidden.T@grad,grad.sum(0),dL]
    step+=1
    for i,(w,g) in enumerate(zip(params,grads)):
        g=np.clip(g,-5,5)
        mom[i]=.9*mom[i]+.1*g;variance[i]=.999*variance[i]+.001*g*g
        w-=.0015*(mom[i]/(1-.9**step))/(np.sqrt(variance[i]/(1-.999**step))+1e-7)
    return float(loss)
best=float('inf');bestepoch=0
epochs=int(sys.argv[3]) if len(sys.argv)>3 else 8
assert 1<=epochs<=16
for epoch in range(1,epochs+1):
    order=rng.permutation(fit);loss=[]
    for i in range(0,len(order),24):loss.append(run(batch(order[i:i+24]),True))
    values=[]
    for i in range(0,len(dev),24):
        group=dev[i:i+24];values.append((len(group),*run(batch(group))))
    v=np.array(values);dl=float(np.sum(v[:,0]*v[:,1])/len(dev))
    print('epoch',epoch,'fit loss',round(float(np.mean(loss)),5),'dev loss',round(dl,5),'dev joint span exact',int(v[:,2].sum()),'of',int(v[:,3].sum()),'dev answerability',int(v[:,4].sum()),'of',len(dev),flush=True)
    if dl<best:
        best=dl;bestepoch=epoch
        E,Q,K,A,b,C,d,G,h,L=params
        es=max(float(np.abs(E).max()/32760),1e-9)
        model=dict(mean=mu.tolist(),scale=scale.tolist(),embedding=dict(scale=es,weights=base64.b64encode(np.round(E/es).astype('<i2').tobytes()).decode()),
                   query=Q.tolist(),key=K.tolist(),A=A.tolist(),b=b.tolist(),C=C.tolist(),d=d.tolist(),G=G.tolist(),h=h.tolist(),lengthBias=L.tolist())
        with open(sys.argv[2],'w') as f:json.dump(model,f,separators=(',',':'))
    if epoch-bestepoch>=3:break
print('selected epoch',bestepoch,'dev loss',best,flush=True)
