"""Fit exactness of structural answer repairs on the first 780 articles only."""
import os,sys,json
os.environ['OMP_NUM_THREADS']='3'
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
data=np.loadtxt(sys.argv[1])
assert data.ndim==2 and np.all((data[:,0]>=0)&(data[:,0]<901))
fit=data[data[:,0]<780];dev=data[data[:,0]>=780]
model=HistGradientBoostingClassifier(max_iter=85,max_leaf_nodes=9,learning_rate=.09,
    l2_regularization=2,min_samples_leaf=40,random_state=42,early_stopping=False)
model.fit(fit[:,4:],fit[:,2])
def tree(nodes,i=0):
 v=nodes[i]
 if v['is_leaf']:return round(float(v['value']),6)
 return [int(v['feature_idx']),round(float(v['num_threshold']),7),tree(nodes,v['left']),tree(nodes,v['right'])]
print(json.dumps([float(model._baseline_prediction.item()),*[tree(p[0].nodes) for p in model._predictors]],separators=(',',':')))
p=model.predict_proba(dev[:,4:])[:,1]
groups=np.split(np.arange(len(dev)),np.flatnonzero(np.any(np.diff(dev[:,:2],axis=0),axis=1))+1)
records=[]
for g in groups:
 order=g[np.argsort(-p[g],kind='stable')]
 best=order[0]
 original=next(i for i in g if dev[i,4]==1)
 records.append((int(dev[original,5]),p[best],p[best]-p[order[1]] if len(order)>1 else p[best],
                 p[best]-p[original],int(dev[best,2]),int(dev[original,2]),int(dev[best,3]),best==original))
print('fit spans',len(fit),'dev spans',len(dev),'dev groups',len(groups),'pool successes',sum(int(dev[g,2].max()) for g in groups),file=sys.stderr)
for direct in [1,0]:
 for t in [.15,.2,.3,.4,.5,.6,.7,.8,.9]:
  for m in [.02,.05,.1,.2]:
   for delta in ([.05,.15,.25] if direct else [0]):
    a=[x for x in records if x[0]==direct and x[1]>=t and x[2]>=m and (not direct or (not x[7] and x[3]>=delta))]
    gain=sum(x[4]-(x[5] if direct else 0) for x in a)
    false=sum(not x[6] for x in a) if not direct else 0
    print(direct,t,m,delta,len(a),gain,false,file=sys.stderr)
