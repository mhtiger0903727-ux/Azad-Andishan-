"""Fit exact and token-overlap utility on articles 0..599; calibrate 600..779;
choose only a zero-falseDirect gate on development 780..900. Never read test."""
import os,sys,json
os.environ['OMP_NUM_THREADS']='4'
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
groups=[]
for p in sys.argv[2:]:
    with open(p) as fh:
        for line in fh:
            a,s,m,vs=json.loads(line)
            y=np.asarray([v[0] for v in vs],dtype=np.int8)
            f=np.asarray([v[1] for v in vs],dtype=np.float32)
            x=np.asarray([v[2] for v in vs],dtype=np.float32)
            groups.append((a,s,m,x,y,f))
groups.sort(key=lambda r:r[:2])
assert all(0<=r[0]<901 for r in groups) and len({r[:2] for r in groups})==len(groups)
fit=[r for r in groups if r[0]<600];cal=[r for r in groups if 600<=r[0]<780];dev=[r for r in groups if 780<=r[0]<901]
X=np.concatenate([r[3] for r in fit]);Y=np.concatenate([r[4] for r in fit]);F=np.concatenate([r[5] for r in fit])
assert np.isfinite(X).all()
def weights(y):
    n=len(y);p=y.sum()
    return np.where(y,.5/p,.5/(n-p)) if 0<p<n else np.full(n,1/n)
w=np.concatenate([weights(r[4]) for r in fit]);w*=len(w)/w.sum()
v=np.concatenate([np.full(len(r[4]),1/len(r[4])) for r in fit]);v*=len(v)/v.sum()
kw=dict(max_leaf_nodes=15,min_samples_leaf=24,l2_regularization=1.5,learning_rate=.08,random_state=42,early_stopping=False)
exact=HistGradientBoostingClassifier(max_iter=100,**kw).fit(X,Y,sample_weight=w)
partial=HistGradientBoostingRegressor(max_iter=80,**kw).fit(X,F,sample_weight=v)
def tree(nodes,i=0):
    t=nodes[i]
    if t['is_leaf']:return float(t['value'])
    return [int(t['feature_idx']),float(t['num_threshold']),tree(nodes,t['left']),tree(nodes,t['right'])]
def forest(model):return [float(model._baseline_prediction.item()),*[tree(p[0].nodes) for p in model._predictors]]
def predict(gs):
    x=np.concatenate([r[3] for r in gs])
    ep=exact.predict_proba(x)[:,1];pp=np.clip(partial.predict(x),0,1)
    out=[];off=0
    for a,s,m,x,y,f in gs:
        n=len(y);e=ep[off:off+n];p=pp[off:off+n];off+=n
        z=.8*e+.2*p;order=np.argsort(-z,kind='stable')
        i=order[0];j=order[1] if n>1 else None
        out.append((int(y[i]),m,int(y.max()),[z[i],z[i]-(z[j] if j is not None else 0),e[i],p[i],np.log1p(n),*x[i,:48].tolist()],int(y[np.argmax(e)]),int(y[np.argmax(x[:,0])]),float(f[i])))
    return out
C=predict(cal);D=predict(dev)
cx=np.asarray([r[3] for r in C]);dx=np.asarray([r[3] for r in D])
assert cx.shape[1]==53
scale=StandardScaler().fit(cx);heads=[];probs=[]
for idx in (0,1):
    clf=LogisticRegression(C=.25,max_iter=500,random_state=42).fit(scale.transform(cx),[r[idx] for r in C])
    probs.append(clf.predict_proba(scale.transform(dx))[:,1])
    coef=clf.coef_[0]/scale.scale_;bias=float(clf.intercept_[0]-coef@scale.mean_)
    heads.append(dict(coef=coef.tolist(),bias=bias))
y=np.array([r[0] for r in D]);m=np.array([r[1] for r in D]);options=[]
for a in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.6,.7,.8,.9]:
  for b in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.65,.8,1]:
    for c in [0,.01,.03,.05,.1,.2,.3,.5]:
      mask=(probs[0]>=a)&(probs[1]<=b)&(dx[:,1]>=c)
      options.append(dict(exactThreshold=a,maxRisk=b,minRankMargin=c,offered=int(mask.sum()),exact=int(y[mask].sum()),falseDirect=int(m[mask].sum())))
safe=max((x for x in options if x['falseDirect']==0),key=lambda x:(x['exact'],-x['offered'],x['exactThreshold'],-x['maxRisk'],x['minRankMargin']))
diagnostic=max(options,key=lambda x:(x['exact'],-x['falseDirect'],-x['offered']))
result=dict(fitGroups=len(fit),fitCandidates=len(Y),fitExact=int(Y.sum()),featureCount=X.shape[1],calibration=len(C),calibrationPoolExact=sum(r[2] for r in C),calibrationTopExact=sum(r[0] for r in C),development=len(D),poolExact=sum(r[2] for r in D),topExact=int(y.sum()),exactOnlyTop=sum(r[4] for r in D),sequenceTop=sum(r[5] for r in D),meanPartial=float(np.mean([r[6] for r in D])),rank=dict(exact=forest(exact),partial=forest(partial)),heads=heads,safe=safe,diagnostic=diagnostic,trial=safe)
json.dump(result,open(sys.argv[1],'w'),separators=(',',':'),allow_nan=False)
print(json.dumps({k:v for k,v in result.items() if k not in ('rank','heads')}))
