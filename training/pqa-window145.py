"""Cross-sentence span correction: fit articles 600..719, calibrate 720..779,
choose zero-falseDirect gate on development 780..900 only."""
import os,sys,json
os.environ['OMP_NUM_THREADS']='4'
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
groups=[]
for p in sys.argv[2:]:
    with open(p) as fh:
        for line in fh:
            a,s,m,vs=json.loads(line)
            y=np.asarray([v[0] for v in vs],dtype=np.int8)
            x=np.asarray([v[1] for v in vs],dtype=np.float32)
            groups.append((a,s,m,x,y))
groups.sort(key=lambda r:r[:2])
assert all(600<=r[0]<901 for r in groups) and len({r[:2] for r in groups})==len(groups)
fit=[r for r in groups if r[0]<720];cal=[r for r in groups if 720<=r[0]<780];dev=[r for r in groups if 780<=r[0]<901]
X=np.concatenate([r[3] for r in fit]);Y=np.concatenate([r[4] for r in fit])
assert X.shape[1]==113 and np.isfinite(X).all()
def weights(y):
    n=len(y);p=y.sum()
    return np.where(y,.5/p,.5/(n-p)) if 0<p<n else np.full(n,1/n)
w=np.concatenate([weights(r[4]) for r in fit]);w*=len(w)/w.sum()
kw=dict(max_iter=100,max_leaf_nodes=15,min_samples_leaf=24,l2_regularization=1.5,learning_rate=.08,random_state=42,early_stopping=False)
m=HistGradientBoostingClassifier(**kw).fit(X,Y,sample_weight=w)
# Matched ablation: same candidates and weights without new retrieval features.
control=HistGradientBoostingClassifier(**kw).fit(X[:,:82],Y,sample_weight=w)
def tree(nodes,i=0):
    t=nodes[i]
    if t['is_leaf']:return float(t['value'])
    return [int(t['feature_idx']),float(t['num_threshold']),tree(nodes,t['left']),tree(nodes,t['right'])]
rank=[float(m._baseline_prediction.item()),*[tree(p[0].nodes) for p in m._predictors]]
def predict(gs):
    x=np.concatenate([r[3] for r in gs]);pp=m.predict_proba(x)[:,1];cc=control.predict_proba(x[:,:82])[:,1]
    out=[];off=0
    for a,s,m0,x,y in gs:
        n=len(y);p=pp[off:off+n];c=cc[off:off+n];off+=n
        order=np.argsort(-p,kind='stable');i=order[0];j=order[1] if n>1 else None
        # The retrieval rank uniquely identifies the sentence inside each question.
        rivals=[k for k in order if x[k,83]!=x[i,83]]
        rival=rivals[0] if rivals else None
        old=(x[:,82]==1)
        out.append((int(y[i]),m0,int(y.max()),[p[i],p[i]-(p[j] if j is not None else 0),p[i]-(p[rival] if rival is not None else 0),np.log1p(n),*x[i,:40].tolist(),*x[i,82:88].tolist()],int(y[np.argmax(c)]),int(y[old].max()) if old.any() else 0,int(x[i,82])))
    return out
C=predict(cal);D=predict(dev)
cx=np.asarray([r[3] for r in C]);dx=np.asarray([r[3] for r in D]);assert cx.shape[1]==50
scale=StandardScaler().fit(cx);heads=[];probs=[]
for idx in (0,1):
    clf=LogisticRegression(C=.25,max_iter=500,random_state=42).fit(scale.transform(cx),[r[idx] for r in C])
    probs.append(clf.predict_proba(scale.transform(dx))[:,1])
    coef=clf.coef_[0]/scale.scale_;bias=float(clf.intercept_[0]-coef@scale.mean_)
    heads.append(dict(coef=coef.tolist(),bias=bias))
y=np.array([r[0] for r in D]);missing=np.array([r[1] for r in D]);options=[]
for a in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.6,.7,.8,.9]:
  for b in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.65,.8,1]:
    for c in [0,.01,.03,.05,.1,.2,.3,.5]:
      mask=(probs[0]>=a)&(probs[1]<=b)&(dx[:,1]>=c)
      options.append(dict(exactThreshold=a,maxRisk=b,minRankMargin=c,offered=int(mask.sum()),exact=int(y[mask].sum()),falseDirect=int(missing[mask].sum())))
options.append(dict(exactThreshold=1,maxRisk=0,minRankMargin=1,offered=0,exact=0,falseDirect=0))
safe=max((x for x in options if x['falseDirect']==0),key=lambda x:(x['exact'],-x['offered'],x['exactThreshold'],-x['maxRisk'],x['minRankMargin']))
diagnostic=max(options,key=lambda x:(x['exact'],-x['falseDirect'],-x['offered']))
result=dict(fitGroups=len(fit),fitCandidates=len(Y),fitExact=int(Y.sum()),featureCount=X.shape[1],calibration=len(C),calibrationPoolExact=sum(r[2] for r in C),calibrationTopExact=sum(r[0] for r in C),development=len(D),poolExact=sum(r[2] for r in D),citedPoolExact=sum(r[5] for r in D),topExact=int(y.sum()),denseOnlyTop=sum(r[4] for r in D),topFromAlternative=sum(1-r[6] for r in D),topExactFromAlternative=sum(r[0]*(1-r[6]) for r in D),rank=rank,heads=heads,safe=safe,diagnostic=diagnostic,trial=safe)
json.dump(result,open(sys.argv[1],'w'),separators=(',',':'),allow_nan=False)
print(json.dumps({k:v for k,v in result.items() if k not in ('rank','heads')}))
