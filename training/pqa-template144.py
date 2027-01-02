"""Listwise conditional log-likelihood with a learned null alternative.
Features are numeric evidence and hashed delexicalized Persian grammar templates.
Fit articles 0..599; calibration 600..779; development 780..900 only."""
import os,sys,json
os.environ['OPENBLAS_NUM_THREADS']='4'
os.environ['OMP_NUM_THREADS']='4'
import numpy as np
from scipy import sparse
from scipy.optimize import minimize
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

D=82; H=8192; N=19
groups=[]
for p in sys.argv[2:]:
    with open(p) as fh:
        for line in fh:
            a,s,m,n,vs=json.loads(line)
            y=np.asarray([v[0] for v in vs],dtype=np.int8)
            x=np.asarray([v[1] for v in vs],dtype=np.float32)
            lengths=np.asarray([len(v[2]) for v in vs],dtype=np.int32)
            indices=np.concatenate([np.asarray(v[2],dtype=np.int32) for v in vs])
            sp=sparse.csr_matrix((np.ones(len(indices),dtype=np.float32),indices,np.r_[0,np.cumsum(lengths)]),shape=(len(vs),H))
            groups.append((a,s,m,np.asarray(n,dtype=float),x,y,sp))
groups.sort(key=lambda r:r[:2])
assert all(0<=r[0]<901 for r in groups) and len({r[:2] for r in groups})==len(groups)
fit=[r for r in groups if r[0]<600];cal=[r for r in groups if 600<=r[0]<780];dev=[r for r in groups if 780<=r[0]<901]
def bundle(gs):
    lens=np.array([len(r[5]) for r in gs],dtype=np.int32)
    starts=np.r_[0,np.cumsum(lens)[:-1]]
    X=np.concatenate([r[4] for r in gs]).astype(np.float64)
    Y=np.concatenate([r[5] for r in gs]).astype(bool)
    Z=np.stack([r[3] for r in gs])
    S=sparse.vstack([r[6] for r in gs],format='csr')
    return X,Y,Z,S,starts,np.repeat(np.arange(len(gs)),lens),lens
X,Y,Z,S,starts,gid,lens=bundle(fit)
assert X.shape[1]==D and Z.shape[1]==N and np.isfinite(X).all() and np.isfinite(Z).all()
sc=StandardScaler().fit(X);ns=StandardScaler().fit(Z)
# Constant null column becomes zero after scaling; explicit bias remains.
X=sc.transform(X);Z=ns.transform(Z)
G=len(fit);has=np.maximum.reduceat(Y,starts)
# An answer is the marginal likelihood of every gold span in the same question.
# Unanswerable or no-exact-in-pool examples put their mass on the null alternative.
# Each question has equal total contribution, irrespective of candidate count.
def train(use_templates):
    h=H if use_templates else 0
    size=D+h+N+1
    reg=np.r_[np.full(D,.002),np.full(h,.001),np.full(N,.002),.0001]
    def objective(w):
        a=w[:D];b=w[D:D+h];c=w[D+h:D+h+N];bias=w[-1]
        z=X@a
        if h:z+=S@b
        null=Z@c+bias
        top=np.maximum(np.maximum.reduceat(z,starts),null)
        e=np.exp(z-top[gid]);en=np.exp(null-top)
        den=np.add.reduceat(e,starts)+en
        # The positive numerator is computed with its own maximum for stability.
        zg=np.where(Y,z,-np.inf)
        goldmax=np.maximum.reduceat(zg,starts)
        goldmax=np.where(has,goldmax,null)
        eg=np.where(Y,np.exp(np.minimum(0,z-goldmax[gid])),0.0)
        goldsum=np.add.reduceat(eg,starts)
        goldsum=np.where(has,goldsum,1.)
        loggold=goldmax+np.log(goldsum)
        err=e/den[gid]-eg/goldsum[gid]
        errn=en/den-(~has)
        loss=np.mean(top+np.log(den)-loggold)+.5*np.dot(reg,w*w)
        gd=X.T@err/G
        gn=Z.T@errn/G
        grad=np.r_[gd,(S.T@err/G if h else []),gn,errn.mean()]+reg*w
        return float(loss),grad
    init=np.zeros(size);init[-1]=np.log(np.mean(lens))
    res=minimize(objective,init,method='L-BFGS-B',jac=True,options=dict(maxiter=70,ftol=1e-8,gtol=1e-5,maxls=25))
    w=res.x
    assert np.isfinite(w).all()
    # Export coefficients in original, unstandardized feature space.
    coef=w[:D]/sc.scale_
    nc=w[D+h:D+h+N]/ns.scale_
    model=dict(coef=coef.tolist(),bias=float(-coef@sc.mean_),sparse=w[D:D+h].tolist() if h else [0.]*H,nullCoef=nc.tolist(),nullBias=float(w[-1]-nc@ns.mean_))
    return model,dict(iterations=int(res.nit),loss=float(res.fun),converged=bool(res.success),message=str(res.message))
def predict(gs,model):
    xx,yy,zz,ss,st,gi,ll=bundle(gs)
    val=xx@np.asarray(model['coef'])+model['bias']+ss@np.asarray(model['sparse'])
    null=zz@np.asarray(model['nullCoef'])+model['nullBias']
    out=[]
    for r,start,n,nl in zip(gs,st,ll,null):
        x=r[4];y=r[5];v=val[start:start+n]
        order=np.argsort(-v,kind='stable')
        i=order[0];j=order[1] if n>1 else None
        a=v[i];b=v[j] if j is not None else nl
        top=max(a,nl);et=np.exp(v-top).sum()+np.exp(nl-top)
        prob=np.exp(a-top)/et;pn=np.exp(nl-top)/et
        out.append((int(y[i]),r[2],int(y.max()),[prob,pn,a,a-b,a-nl,np.log1p(n),*x[i,:40].tolist()]))
    return out
model,optimization=train(True)
control,control_opt=train(False)
C=predict(cal,model);Drows=predict(dev,model);A=predict(dev,control)
cx=np.asarray([r[3] for r in C]);dx=np.asarray([r[3] for r in Drows]);assert cx.shape[1]==46
scale=StandardScaler().fit(cx);heads=[];probs=[]
for idx in (0,1):
    clf=LogisticRegression(C=.25,max_iter=500,random_state=42).fit(scale.transform(cx),[r[idx] for r in C])
    probs.append(clf.predict_proba(scale.transform(dx))[:,1])
    coef=clf.coef_[0]/scale.scale_;bias=float(clf.intercept_[0]-coef@scale.mean_)
    heads.append(dict(coef=coef.tolist(),bias=bias))
y=np.array([r[0] for r in Drows]);m=np.array([r[1] for r in Drows]);options=[]
for a in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.6,.7,.8,.9]:
  for b in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.65,.8,1]:
    for c in [0,.1,.25,.5,1,2,4,8]:
      mask=(probs[0]>=a)&(probs[1]<=b)&(dx[:,3]>=c)&(dx[:,4]>=0)
      options.append(dict(exactThreshold=a,maxRisk=b,minRankMargin=c,offered=int(mask.sum()),exact=int(y[mask].sum()),falseDirect=int(m[mask].sum())))
# A conservative fallback may decline every span if the learned null dominates.
options.append(dict(exactThreshold=1,maxRisk=0,minRankMargin=100,offered=0,exact=0,falseDirect=0))
safe=max((x for x in options if x['falseDirect']==0),key=lambda x:(x['exact'],-x['offered'],x['exactThreshold'],-x['maxRisk'],x['minRankMargin']))
diagnostic=max(options,key=lambda x:(x['exact'],-x['falseDirect'],-x['offered']))
result=dict(fitGroups=len(fit),fitCandidates=len(Y),fitExact=int(Y.sum()),featureCount=82,templateSize=8192,templateNonzero=int(S.nnz),calibration=len(C),calibrationPoolExact=sum(r[2] for r in C),calibrationTopExact=sum(r[0] for r in C),development=len(Drows),poolExact=sum(r[2] for r in Drows),topExact=int(y.sum()),denseOnlyTop=sum(r[0] for r in A),nullWinner=int(sum(r[3][4]<0 for r in Drows)),optimization=optimization,controlOptimization=control_opt,rank=model,heads=heads,safe=safe,diagnostic=diagnostic,trial=safe)
json.dump(result,open(sys.argv[1],'w'),separators=(',',':'),allow_nan=False)
print(json.dumps({k:v for k,v in result.items() if k not in ('rank','heads')}))
