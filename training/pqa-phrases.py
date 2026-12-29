"""python training/pqa-phrases.py phrases.txt > model.json
Use features from pqa-phrases.cjs on the original PersianQA training file.
Articles 780 onward are diagnostics only. Never supply the official test set.
"""
import os,sys,json
os.environ['OMP_NUM_THREADS']='3'
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier

data=np.loadtxt(sys.argv[1])
fit=data[data[:,0]<780]
dev=data[data[:,0]>=780]
model=HistGradientBoostingClassifier(max_iter=85,max_leaf_nodes=9,learning_rate=.09,
    l2_regularization=2,min_samples_leaf=40,random_state=42,early_stopping=False)
model.fit(fit[:,4:],fit[:,2])
def tree(nodes,i=0):
    v=nodes[i]
    if v['is_leaf']:return round(float(v['value']),6)
    return [int(v['feature_idx']),round(float(v['num_threshold']),7),tree(nodes,v['left']),tree(nodes,v['right'])]
print(json.dumps([float(model._baseline_prediction.item()),*[tree(p[0].nodes) for p in model._predictors]],separators=(',',':')))
if len(dev):
    prob=model.predict_proba(dev[:,4:])[:,1]
    groups=np.split(np.arange(len(dev)),np.flatnonzero(np.any(np.diff(dev[:,:2],axis=0),axis=1))+1)
    best=np.array([g[prob[g].argmax()] for g in groups])
    print('training spans',len(fit),'dev questions',len(groups),'pool hits',sum(dev[g,2].max() for g in groups),file=sys.stderr)
    for cutoff in (0,.1,.15,.2,.25,.3,.4,.5,.6,.7,.8):
        ix=best[prob[best]>=cutoff]
        print('threshold, offered, correct, missing:',cutoff,len(ix),int(dev[ix,2].sum()),int((1-dev[ix,3]).sum()),file=sys.stderr)
