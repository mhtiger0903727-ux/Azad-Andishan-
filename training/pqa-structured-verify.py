"""Fit a two-stage risk verifier on articles 600..779; evaluate articles 780..900 only.
The structured pointer was fitted on articles 0..599. No official test accepted here.
python training/pqa-structured-verify.py candidates.txt questions.txt model.json gate.json
"""
import json,os,sys
os.environ['OMP_NUM_THREADS']='2'
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
spans=np.loadtxt(sys.argv[1]);questions=np.loadtxt(sys.argv[2])
def fit_model(fit,skip,label,small=False):
    assert fit[:,0].min()>=600 and fit[:,0].max()<780
    m=HistGradientBoostingClassifier(max_iter=60 if small else 100,max_leaf_nodes=5 if small else 7,learning_rate=.07,
        l2_regularization=4 if small else 3,min_samples_leaf=18 if small else 24,random_state=42,early_stopping=False)
    m.fit(fit[:,skip:],fit[:,label])
    def tree(nodes,i=0):
        v=nodes[i]
        if v['is_leaf']:return round(float(v['value']),8)
        return [int(v['feature_idx']),round(float(v['num_threshold']),9),tree(nodes,v['left']),tree(nodes,v['right'])]
    return m,[float(m._baseline_prediction.item()),*[tree(p[0].nodes) for p in m._predictors]]
assert spans[:,0].min()>=600 and spans[:,0].max()<901
assert questions[:,0].min()>=600 and questions[:,0].max()<901
sf=spans[spans[:,0]<780];qf=questions[questions[:,0]<780]
candidate,cmodel=fit_model(sf,4,2)
answerability,amodel=fit_model(qf,3,2)
dev=spans[spans[:,0]>=780];qd=questions[questions[:,0]>=780]
p=candidate.predict_proba(dev[:,4:])[:,1];a=answerability.predict_proba(qd[:,3:])[:,1]
qa={(int(x[0]),int(x[1])):a[i] for i,x in enumerate(qd)}
groups=np.split(np.arange(len(dev)),np.flatnonzero(np.any(np.diff(dev[:,:2],axis=0),axis=1))+1)
best=np.array([g[p[g].argmax()] for g in groups])
runner=np.array([max(p[g[g!=i]],default=0) for g,i in zip(groups,best)])
a=np.array([qa[tuple(dev[i,:2].astype(int))] for i in best])
print('training candidates',int((spans[:,0]<780).sum()),'training questions',int((questions[:,0]<780).sum()),'positive spans',int(spans[spans[:,0]<780,2].sum()))
print('dev questions',len(groups),'pool exact',int(sum(dev[g,2].max() for g in groups)),'top exact',int(dev[best,2].sum()))
# Out-of-fold top-candidate correctness/unsupported classifiers. The two
# lower-level models cannot have seen the question used to train this risk head.
def predict_groups(rows,qs,cp,ap):
    qa={(int(x[0]),int(x[1])):ap[i] for i,x in enumerate(qs)}
    groups=np.split(np.arange(len(rows)),np.flatnonzero(np.any(np.diff(rows[:,:2],axis=0),axis=1))+1)
    results=[]
    for g in groups:
        i=g[cp[g].argmax()]
        runner=max(cp[g[g!=i]],default=0)
        a=qa[tuple(rows[i,:2].astype(int))]
        results.append([*rows[i,:2],rows[i,2],1-rows[i,3],cp[i],a,cp[i]-runner,len(g),*rows[i,4:]])
    return np.array(results)
oof=[]
for fold in range(4):
    sc,sa=sf[:,0].astype(int)%4==fold,qf[:,0].astype(int)%4==fold
    cm,_=fit_model(sf[~sc],4,2)
    am,_=fit_model(qf[~sa],3,2)
    oof.append(predict_groups(sf[sc],qf[sa],cm.predict_proba(sf[sc,4:])[:,1],am.predict_proba(qf[sa,3:])[:,1]))
oof=np.concatenate(oof)
exact,emodel=fit_model(oof,4,2,True)
missing,mmodel=fit_model(oof,4,3,True)
dgroup=predict_groups(dev,qd,p,answerability.predict_proba(qd[:,3:])[:,1])
e=exact.predict_proba(dgroup[:,4:])[:,1];m=missing.predict_proba(dgroup[:,4:])[:,1]
print('OOF question groups',len(oof),'top exact',int(oof[:,2].sum()),'no answer',int(oof[:,3].sum()))
options=[]
# Predetermined grid. Require no false direct answers; penalize wrong spans on
# answerable prompts as well as maximizing exact. No test access or tuning.
for c in (.04,.07,.1,.15,.2,.3,.4,.5):
    for risk in (.05,.1,.15,.2,.25,.3,.4):
        for margin in (.005,.015,.03,.06):
            ix=(e>=c)&(m<=risk)&(dgroup[:,6]>=margin)
            correct=int(dgroup[ix,2].sum());false=int(dgroup[ix,3].sum())
            options.append(dict(exactCert=c,maxMissingRisk=risk,margin=margin,offered=int(ix.sum()),exact=correct,falseDirect=false))
valid=[x for x in options if not x['falseDirect']]
# Empty gate allowed. Favor exact, then precision, then stricter thresholds.
chosen=max(valid,key=lambda x:(x['exact'],-x['offered'],-x['maxMissingRisk'],x['exactCert'],x['margin'])) if valid else dict(exactCert=1,maxMissingRisk=0,margin=1,offered=0,exact=0,falseDirect=0)
# If no nonempty zero-false gain exists, still evaluate one development-only
# diagnostic candidate (lowest missing error among gates with maximal exact).
diagnostic=max(options,key=lambda x:(x['exact'],-x['falseDirect'],-x['offered']))
trial=chosen if chosen['exact'] else diagnostic
print('chosen',json.dumps(chosen))
print('diagnostic',json.dumps(diagnostic))
print('trial',json.dumps(trial))
for x in sorted(options,key=lambda x:(-x['exact'],x['falseDirect'],x['offered']))[:20]:print(json.dumps(x))
with open(sys.argv[3],'w') as f:json.dump([cmodel,amodel,emodel,mmodel],f,separators=(',',':'))
with open(sys.argv[4],'w') as f:json.dump(dict(safe=chosen,diagnostic=diagnostic,trial=trial),f)
