"""Fit two question-only priors on first 600 articles: answer length and form.
Do not memorize or output answer text. python training/pqa-form.py form.jsonl > prior.json
"""
import os,sys,json,base64
os.environ['OPENBLAS_NUM_THREADS']='2'
os.environ['OMP_NUM_THREADS']='2'
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import LogisticRegression
rows=[json.loads(line) for line in open(sys.argv[1])]
assert rows and all(0<=r[0]<600 for r in rows)
n=8192
indices=np.concatenate([r[3] for r in rows])
ptr=np.r_[0,np.cumsum([len(r[3]) for r in rows])]
X=csr_matrix((np.ones(len(indices),dtype='f'),indices,ptr),shape=(len(rows),n))
out=[]
for k,classes in [(1,8),(2,4)]:
    y=np.array([r[k] for r in rows])
    assert np.array_equal(np.unique(y),np.arange(classes))
    model=LogisticRegression(C=1.25,max_iter=250,solver='lbfgs',random_state=42).fit(X,y)
    weights=model.coef_;scale=max(float(np.abs(weights).max()/32760),1e-8)
    quantized=np.round(weights/scale).astype('<i2')
    out.append(dict(bias=model.intercept_.tolist(),scale=scale,weights=base64.b64encode(quantized.tobytes()).decode()))
    print('training questions',len(rows),'classes',classes,'counts',np.bincount(y).tolist(),'fit accuracy',round(model.score(X,y),4),file=sys.stderr)
print(json.dumps(out,separators=(',',':')))
