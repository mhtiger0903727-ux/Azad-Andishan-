"""python training/pqa-verify.py candidates.txt questions.txt > verify.json
Both second-stage models fit only articles 600..779; the lexical boundary
models fitted 0..599. Articles 780..900 are scored but never used for fit.
"""
import os,sys,json
os.environ['OMP_NUM_THREADS']='3'
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
spans=np.loadtxt(sys.argv[1])
questions=np.loadtxt(sys.argv[2])
def train(rows,skip,label):
    assert rows[:,0].min()>=600 and rows[:,0].max()<901
    fit=rows[(rows[:,0]>=600)&(rows[:,0]<780)]
    m=HistGradientBoostingClassifier(max_iter=85,max_leaf_nodes=9,learning_rate=.09,
        l2_regularization=2,min_samples_leaf=30,random_state=42,early_stopping=False)
    m.fit(fit[:,skip:],fit[:,label])
    def tree(nodes,i=0):
        v=nodes[i]
        if v['is_leaf']:return round(float(v['value']),6)
        return [int(v['feature_idx']),round(float(v['num_threshold']),7),tree(nodes,v['left']),tree(nodes,v['right'])]
    return m,[float(m._baseline_prediction.item()),*[tree(p[0].nodes) for p in m._predictors]]
candidate,cmodel=train(spans,4,2)
answerability,amodel=train(questions,3,2)
dev=spans[spans[:,0]>=780]
qdev=questions[questions[:,0]>=780]
p=candidate.predict_proba(dev[:,4:])[:,1]
a=answerability.predict_proba(qdev[:,3:])[:,1]
qa={(int(x[0]),int(x[1])):a[i] for i,x in enumerate(qdev)}
groups=np.split(np.arange(len(dev)),np.flatnonzero(np.any(np.diff(dev[:,:2],axis=0),axis=1))+1)
best=np.array([g[p[g].argmax()] for g in groups])
a=np.array([qa[tuple(dev[i,:2].astype(int))] for i in best])
print('training candidates',int((spans[:,0]<780).sum()),'training questions',int((questions[:,0]<780).sum()),file=sys.stderr)
print('dev questions',len(groups),'pool exact',sum(dev[g,2].max() for g in groups),'top exact',int(dev[best,2].sum()),file=sys.stderr)
for c in (.1,.2,.3,.4,.5,.6,.7,.8):
    ix=best[(p[best]>=c)&(a>=.7)]
    print('candidate cutoff, offers, correct, missing:',c,len(ix),int(dev[ix,2].sum()),int((1-dev[ix,3]).sum()),file=sys.stderr)
print(json.dumps([cmodel,amodel],separators=(',',':')))
