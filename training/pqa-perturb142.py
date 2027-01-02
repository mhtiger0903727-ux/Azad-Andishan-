"""Learn a counterfactual query-stability correction from articles 600..719, calibrate 720..779,
select conservative gate with development articles 780..900 only."""
import os,sys,json
os.environ['OMP_NUM_THREADS']='4'
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
rows=sorted([json.loads(l) for p in sys.argv[2:] for l in open(p)],key=lambda r:(r[0],r[1]))
assert all(600<=r[0]<901 for r in rows) and len({(r[0],r[1]) for r in rows})==len(rows)
fit=[r for r in rows if r[0]<720]
cal=[r for r in rows if 720<=r[0]<780]
dev=[r for r in rows if 780<=r[0]<901]
X=np.array([v[1] for r in fit for v in r[3]],dtype=float)
Y=np.array([v[0] for r in fit for v in r[3]])
# Each question has total weight one; exact candidates receive half the
# weight where available, to learn from hard negatives rather than easy spans.
weights=[]
for r in fit:
    n=len(r[3]);p=sum(v[0] for v in r[3])
    weights.extend([(.5/p if v[0] else .5/(n-p)) if 0<p<n else 1/n for v in r[3]])
weights=np.array(weights);weights*=len(weights)/weights.sum()
model=HistGradientBoostingClassifier(max_iter=100,max_leaf_nodes=15,min_samples_leaf=15,l2_regularization=1.5,learning_rate=.08,random_state=42,early_stopping=False)
model.fit(X,Y,sample_weight=weights)
# Matched ablation: same split, candidate pool, labels and estimator, without perturbation features.
control=HistGradientBoostingClassifier(max_iter=100,max_leaf_nodes=15,min_samples_leaf=15,l2_regularization=1.5,learning_rate=.08,random_state=42,early_stopping=False)
control.fit(X[:,:198],Y,sample_weight=weights)
def tree(nodes,i=0):
    v=nodes[i]
    if v['is_leaf']:return float(v['value'])
    return [int(v['feature_idx']),float(v['num_threshold']),tree(nodes,v['left']),tree(nodes,v['right'])]
rank=[float(model._baseline_prediction.item()),*[tree(p[0].nodes) for p in model._predictors]]
def predict(group):
    x=np.array([v[1] for v in group[3]])
    probs=model.predict_proba(x)[:,1]
    order=np.argsort(-probs,kind='stable')
    a=order[0];b=order[1] if len(order)>1 else None
    return [group[3][a][0],group[2],int(any(v[0] for v in group[3])),[float(probs[a]),float(probs[a]-(probs[b] if b is not None else 0)),float(np.log1p(len(order))),*x[a,:34].tolist(),*x[a,198:].tolist()]]
C=[predict(r) for r in cal];D=[predict(r) for r in dev]
controlTop=sum(r[3][int(np.argmax(control.predict_proba(np.array([v[1][:198] for v in r[3]]))[:,1]))][0] for r in dev)
assert X.shape[1]==225 and len(C[0][3])==64
cx=np.array([r[3] for r in C]);dx=np.array([r[3] for r in D])
scale=StandardScaler().fit(cx)
heads=[];probs=[]
for idx in (0,1):
    clf=LogisticRegression(C=.25,max_iter=500,random_state=42).fit(scale.transform(cx),[r[idx] for r in C])
    probs.append(clf.predict_proba(scale.transform(dx))[:,1])
    coef=clf.coef_[0]/scale.scale_;bias=float(clf.intercept_[0]-coef@scale.mean_)
    heads.append(dict(coef=coef.tolist(),bias=bias))
y=np.array([r[0] for r in D]);m=np.array([r[1] for r in D])
options=[]
for a in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.6,.7,.8,.9]:
  for b in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.65,.8,1]:
    for c in [0,.01,.03,.05,.1,.2,.3,.5]:
      mask=(probs[0]>=a)&(probs[1]<=b)&(dx[:,1]>=c)
      options.append(dict(exactThreshold=a,maxRisk=b,minRankMargin=c,offered=int(mask.sum()),exact=int(y[mask].sum()),falseDirect=int(m[mask].sum())))
safe=max((x for x in options if x['falseDirect']==0),key=lambda x:(x['exact'],-x['offered'],x['exactThreshold'],-x['maxRisk'],x['minRankMargin']))
diagnostic=max(options,key=lambda x:(x['exact'],-x['falseDirect'],-x['offered']))
trial=safe # never activate a development gate with falseDirect
result=dict(fitGroups=len(fit),fitCandidates=len(Y),fitExact=int(Y.sum()),featureCount=X.shape[1],calibration=len(C),calibrationPoolExact=sum(r[2] for r in C),calibrationTopExact=sum(r[0] for r in C),development=len(D),ablationTopExact=int(controlTop),poolExact=sum(r[2] for r in D),topExact=int(y.sum()),rank=rank,heads=heads,safe=safe,diagnostic=diagnostic,trial=trial)
json.dump(result,open(sys.argv[1],'w'),separators=(',',':'),allow_nan=False)
print(json.dumps({k:v for k,v in result.items() if k not in ('rank','heads')}))
