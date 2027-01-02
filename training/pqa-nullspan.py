"""Joint null/span marginal likelihood with pooled evidence and endpoint interaction.
python training/pqa-nullspan.py examples.jsonl model.json [epochs]
Fit articles 0..779; 780..900 only select epoch and report. No external model.
"""
import base64,json,os,sys
os.environ['OPENBLAS_NUM_THREADS']='2'
os.environ['OMP_NUM_THREADS']='2'
import numpy as np
rng=np.random.default_rng(42)
D=16; H=40; M=32; R=8; V=4096
data=[]
for line in open(sys.argv[1]):
    a,serial,gold,positive,query,entries=json.loads(line)
    assert 0<=a<901 and len(query)<=32 and len(query)>0
    idx,ids,x=zip(*entries)
    assert all(0<i<=j<len(idx) and j-i<20 and idx[i]==idx[j] for i,j in gold)
    data.append((a,np.array(idx,'i'),np.array(ids,'i'),np.array(x,'f'),np.array(query,'i'),gold,positive))
fit=np.array([i for i,t in enumerate(data) if t[0]<780]);dev=np.array([i for i,t in enumerate(data) if t[0]>=780])
assert len(fit)>1000 and len(dev)>100
fitx=np.concatenate([data[i][3] for i in fit])
mu=fitx.mean(0);scale=np.maximum(fitx.std(0),.1)
print('fit groups',len(fit),'fit tokens',len(fitx),'fit valid gold groups',sum(bool(data[i][5]) for i in fit),'fit gold spans',sum(len(data[i][5]) for i in fit),'dev groups',len(dev),'dev valid gold groups',sum(bool(data[i][5]) for i in dev),flush=True)
del fitx
for i,(a,idx,ids,x,q,gold,positive) in enumerate(data):
    data[i]=(a,idx,ids,np.clip((x-mu)/scale,-5,5),q,gold,positive)
def batch(indices):
    ex=[data[i] for i in indices]
    lengths=np.array([len(z[1]) for z in ex]);begin=np.cumsum(lengths)-lengths
    owner=np.repeat(np.arange(len(ex)),lengths);idx=np.concatenate([z[1] for z in ex])
    ids=np.concatenate([z[2] for z in ex]);x=np.concatenate([z[3] for z in ex]);n=len(x)
    qlen=max(len(z[4]) for z in ex)
    query=np.zeros((len(ex),qlen,8),'i');mask=np.zeros((len(ex),qlen),bool)
    y=np.zeros((n,20),bool);inside=np.zeros(n,'f');nonnull=np.zeros(len(ex),bool);positive=np.zeros(len(ex),'f')
    for k,z in enumerate(ex):
        length=len(z[4]);query[k,:length]=z[4];mask[k,:length]=True
        positive[k]=z[6]
        for lo,hi in z[5]:
            nonnull[k]=True
            y[begin[k]+lo,hi-lo]=True
            inside[begin[k]+lo:begin[k]+hi+1]=1
    near=np.arange(n)[:,None]+np.arange(-1,2)
    valid=(near>=begin[owner,None])&(near<(begin+lengths)[owner,None])
    near=np.clip(near,0,n-1)
    valid&=idx[near]==idx[:,None]
    near[~valid]=n
    ends=np.arange(n)[:,None]+np.arange(20);safe=np.minimum(ends,n-1)
    valid=(ends<n)&(owner[safe]==owner[:,None])&(idx[safe]==idx[:,None])&(idx[:,None]>0)
    i,k=np.nonzero(valid);j=i+k
    assert y[valid].sum()==y.sum()
    return x,ids,query,mask,y[i,k],inside,nonnull,positive,owner,begin,near,idx,i,j,k
def init(d,n):return (rng.normal(size=(d,n))*np.sqrt(2/d)).astype('f')
params=[rng.normal(0,.1,(V,D)).astype('f'),init(D,D),init(D,D),init(len(mu)+3*D,H),np.zeros(H,'f'),
        init(3*H,M),np.zeros(M,'f'),init(M,3),np.zeros(3,'f'),np.zeros(20,'f'),
        init(M,R)*.15,init(M,R)*.15,init(M*3,1).ravel(),np.zeros(1,'f'),init(M*3,1).ravel(),np.zeros(1,'f')]
mom=[np.zeros_like(p) for p in params];variance=[np.zeros_like(p) for p in params];step=0
def run(B,train=False):
    global step
    X,I,J,mask,Y,insideGold,nonnull,positive,owner,begin,near,idx,i,j,k=B
    E,Q,K,A,b,C,d,G,h,L,P,T,U,c,W,e=params;N=len(X);Bsize=len(begin)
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
    # Global null and answerability use the same question-conditioned context,
    # including mean/max evidence pooling instead of the isolated null token.
    counts=np.bincount(owner,weights=(idx>0).astype(float),minlength=Bsize).astype('f')
    assert (counts>0).all()
    sm=np.zeros((Bsize,M),'f')
    np.add.at(sm,owner,hidden*(idx[:,None]>0))
    mean=sm/counts[:,None]
    mx=np.full((Bsize,M),-1e9,'f')
    np.maximum.at(mx,owner,np.where(idx[:,None]>0,hidden,-1e9))
    pooled=np.concatenate([hidden[begin],mean,mx],axis=1)
    nlog=pooled@U+c[0];ablog=pooled@W+e[0]
    # The span score learns start/end compatibility, not just independent heads.
    ps=hidden@P;pe=hidden@T
    prefix=np.r_[0.,np.cumsum(logits[:,2],dtype='d')]
    lengths=k+1
    interaction=np.einsum('nd,nd->n',ps[i],pe[j],optimize=True)/np.sqrt(R)
    span=logits[i,0]+logits[j,1]+L[k]+.15*(prefix[j+1]-prefix[i])/lengths+interaction
    # True null competes against every valid span. Marginalize all annotated
    # spans in the retrieved pool; missing gold evidence trains abstention.
    score=np.r_[nlog,span];own=np.r_[np.arange(Bsize),owner[i]]
    target=np.r_[~nonnull,Y]
    best=np.full(Bsize,-np.inf)
    np.maximum.at(best,own,score)
    ex=np.exp(score-best[own])
    denom=np.bincount(own,weights=ex,minlength=Bsize)
    p=ex/denom[own]
    correctMass=np.bincount(own,weights=target*p,minlength=Bsize)
    assert (correctMass>0).all()
    loss=-np.log(np.maximum(correctMass,1e-30)).mean()
    sigmoid=lambda z:1/(1+np.exp(-np.clip(z,-40,40)))
    ab=sigmoid(ablog)
    loss-=.2*np.mean(positive*np.log(np.maximum(ab,1e-30))+(1-positive)*np.log(np.maximum(1-ab,1e-7)))
    correct=np.bincount(own,weights=(target&(score==best[own])).astype(float),minlength=Bsize)>0
    if not train:
        return float(loss),int(correct[nonnull].sum()),int(nonnull.sum()),int(correct[~nonnull].sum()),int((~nonnull).sum()),int(((ab>=.5)==positive).sum())
    grad=(p-target*p/correctMass[own])/Bsize
    gn=grad[:Bsize].astype('f');g=grad[Bsize:]
    grad_ab=.2*(ab-positive)/Bsize
    dlog=np.zeros_like(logits);dL=np.zeros_like(L);dps=np.zeros_like(ps);dpe=np.zeros_like(pe)
    np.add.at(dlog[:,0],i,g);np.add.at(dlog[:,1],j,g)
    np.add.at(dL,k,g)
    delta=np.zeros(N+1)
    np.add.at(delta,i,.15*g/lengths);np.add.at(delta,j+1,-.15*g/lengths)
    dlog[:,2]+=np.cumsum(delta)[:-1]
    dlog[:,2]+=.01*(sigmoid(logits[:,2])-insideGold)/Bsize
    np.add.at(dps,i,(g[:,None]*pe[j]/np.sqrt(R)).astype('f'))
    np.add.at(dpe,j,(g[:,None]*ps[i]/np.sqrt(R)).astype('f'))
    dp=gn[:,None]*U+grad_ab[:,None]*W
    dh=dlog@G.T+dps@P.T+dpe@T.T
    dh[begin]+=dp[:,:M]
    dh+=(dp[:,M:2*M]/counts[:,None])[owner]*(idx[:,None]>0)
    equal=(hidden==mx[owner])&(idx[:,None]>0)
    equalCounts=np.zeros((Bsize,M),'f');np.add.at(equalCounts,owner,equal)
    dh+=equal*(dp[:,2*M:]/np.maximum(1,equalCounts))[owner]
    u=dh*(hidden>0)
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
    grads=[dE,dQ,dK,inp.T@df,df.sum(0),conv.T@u,u.sum(0),hidden.T@dlog,dlog.sum(0),dL,
           hidden.T@dps,hidden.T@dpe,pooled.T@gn,np.array([gn.sum()]),pooled.T@grad_ab,np.array([grad_ab.sum()])]
    step+=1
    for i,(w,g) in enumerate(zip(params,grads)):
        g=np.clip(g,-5,5)
        mom[i]=.9*mom[i]+.1*g;variance[i]=.999*variance[i]+.001*g*g
        w-=.0015*(mom[i]/(1-.9**step))/(np.sqrt(variance[i]/(1-.999**step))+1e-7)
    return float(loss)
best=float('inf');bestepoch=0
epochs=int(sys.argv[3]) if len(sys.argv)>3 else 10
assert 1<=epochs<=20
for epoch in range(1,epochs+1):
    order=rng.permutation(fit);loss=[]
    for i in range(0,len(order),24):loss.append(run(batch(order[i:i+24]),True))
    values=[]
    for i in range(0,len(dev),24):
        group=dev[i:i+24];values.append((len(group),*run(batch(group))))
    v=np.array(values);dl=float(np.sum(v[:,0]*v[:,1])/len(dev))
    print('epoch',epoch,'fit loss',round(float(np.mean(loss)),5),'dev loss',round(dl,5),'dev joint span exact',int(v[:,2].sum()),'of',int(v[:,3].sum()),'dev null correct',int(v[:,4].sum()),'of',int(v[:,5].sum()),'dev actual answerability',int(v[:,6].sum()),'of',len(dev),flush=True)
    if dl<best:
        best=dl;bestepoch=epoch
        E,Q,K,A,b,C,d,G,h,L,P,T,U,c,W,e=params
        es=max(float(np.abs(E).max()/32760),1e-9)
        model=dict(mean=mu.tolist(),scale=scale.tolist(),embedding=dict(scale=es,weights=base64.b64encode(np.round(E/es).astype('<i2').tobytes()).decode()),
                   query=Q.tolist(),key=K.tolist(),A=A.tolist(),b=b.tolist(),C=C.tolist(),d=d.tolist(),G=G.tolist(),h=h.tolist(),lengthBias=L.tolist(),
                   pairStart=P.tolist(),pairEnd=T.tolist(),nullWeights=U.tolist(),nullBias=float(c[0]),answerWeights=W.tolist(),answerBias=float(e[0]))
        with open(sys.argv[2],'w') as f:json.dump(model,f,separators=(',',':'))
    if epoch-bestepoch>=3:break
print('selected epoch',bestepoch,'dev loss',best,flush=True)
