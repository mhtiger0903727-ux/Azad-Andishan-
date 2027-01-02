"""Fixed-budget local multiscale sentence retrieval fit only on articles 0..599."""
import os,sys,json
os.environ['OMP_NUM_THREADS']='4'
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
groups=sorted([json.loads(l) for p in sys.argv[2:] for l in open(p)],key=lambda r:r[:2])
assert all(0<=r[0]<600 for r in groups) and len({tuple(r[:2]) for r in groups})==len(groups)
X=np.asarray([v[1] for r in groups for v in r[2]],dtype=np.float32)
Y=np.asarray([v[0] for r in groups for v in r[2]],dtype=np.int8)
w=[]
for r in groups:
    p=sum(v[0] for v in r[2]);n=len(r[2])
    w.extend([(.5/p if v[0] else .5/(n-p)) if 0<p<n else 1/n for v in r[2]])
w=np.asarray(w);w*=len(w)/w.sum()
assert X.shape[1]==101 and np.isfinite(X).all()
m=HistGradientBoostingClassifier(max_iter=100,max_leaf_nodes=15,min_samples_leaf=24,l2_regularization=1.5,learning_rate=.08,random_state=42,early_stopping=False).fit(X,Y,sample_weight=w)
def tree(nodes,i=0):
    t=nodes[i]
    if t['is_leaf']:return float(t['value'])
    return [int(t['feature_idx']),float(t['num_threshold']),tree(nodes,t['left']),tree(nodes,t['right'])]
rank=[float(m._baseline_prediction.item()),*[tree(p[0].nodes) for p in m._predictors]]
result=dict(fitGroups=len(groups),fitSentences=len(Y),fitPositive=int(Y.sum()),featureCount=X.shape[1],rank=rank)
json.dump(result,open(sys.argv[1],'w'),separators=(',',':'),allow_nan=False)
print(json.dumps({k:v for k,v in result.items() if k!='rank'}))
