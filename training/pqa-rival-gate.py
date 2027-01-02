"""Fit exactness and unanswerable-risk heads on calibration articles 600..779;
development 780..900 only determines candidate gate. No test access."""
import json,sys,numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
rows=[json.loads(line) for path in sys.argv[2:] for line in open(path)]
assert all(600<=r[0]<901 for r in rows)
cal=[r for r in rows if r[0]<780];dev=[r for r in rows if r[0]>=780]
X=np.array([r[4] for r in cal],dtype=float);D=np.array([r[4] for r in dev],dtype=float)
scale=StandardScaler().fit(X)
heads=[];probs=[]
for idx in (1,2):
    clf=LogisticRegression(C=.25,max_iter=500,random_state=42).fit(scale.transform(X),[r[idx] for r in cal])
    probs.append(clf.predict_proba(scale.transform(D))[:,1])
    coef=clf.coef_[0]/scale.scale_;bias=float(clf.intercept_[0]-coef@scale.mean_)
    heads.append(dict(coef=coef.tolist(),bias=bias))
y=np.array([r[1] for r in dev]);missing=np.array([r[2] for r in dev])
options=[]
for a in [.025,.05,.075,.1,.15,.2,.3,.4,.5,.6,.7,.8,.9]:
  for b in [.05,.1,.15,.2,.3,.4,.5,.65,.8,1]:
    for m in [-10,-.5,-.1,0,.1,.25,.5]:
      mask=(probs[0]>=a)&(probs[1]<=b)&(D[:,2]>=m)
      options.append(dict(exactThreshold=a,maxRisk=b,minNullMargin=m,offered=int(mask.sum()),exact=int(y[mask].sum()),falseDirect=int(missing[mask].sum())))
safe=max((x for x in options if x['falseDirect']==0),key=lambda x:(x['exact'],-x['offered'],x['exactThreshold'],-x['maxRisk'],x['minNullMargin']),default=dict(exactThreshold=1,maxRisk=0,minNullMargin=10,offered=0,exact=0,falseDirect=0))
diagnostic=max(options,key=lambda x:(x['exact'],-x['falseDirect'],-x['offered']))
trial=safe if safe['exact'] else diagnostic
result=dict(calibration=len(cal),development=len(dev),poolExact=sum(r[3] for r in dev),topExact=int(y.sum()),jointExact=int(y[D[:,2]>=0].sum()),heads=heads,safe=safe,diagnostic=diagnostic,trial=trial)
json.dump(result,open(sys.argv[1],'w'));print(json.dumps({k:v for k,v in result.items() if k!='heads'}))
