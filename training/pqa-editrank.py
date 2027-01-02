"""Sparse pairwise logistic preferences; symmetric training pairs, no answer test data."""
import json,sys,base64
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
indices=[];values=[];ptr=[0];labels=[];questions=0
for f in sys.argv[2:]:
    for line in open(f):
        article,serial,pos,neg=json.loads(line)
        assert 0<=article<600
        questions+=1
        a=set(pos)
        for rival in neg:
            b=set(rival); ids=sorted(a^b)
            if not ids:continue
            val=[1 if k in a else -1 for k in ids]
            indices.extend(ids);values.extend(val);ptr.append(len(indices));labels.append(1)
            indices.extend(ids);values.extend(-v for v in val);ptr.append(len(indices));labels.append(0)
X=csr_matrix((np.array(values,dtype=np.float32),np.array(indices,dtype=np.int32),np.array(ptr,dtype=np.int32)),shape=(len(labels),65536))
model=SGDClassifier(loss='log_loss',fit_intercept=False,alpha=0.00015,max_iter=18,tol=None,average=True,random_state=42).fit(X,np.array(labels))
w=model.coef_.ravel()
scale=float(max(abs(w))/32767) or 1
q=np.rint(w/scale).astype('<i2')
json.dump(dict(weights=base64.b64encode(q.tobytes()).decode(),scale=scale),open(sys.argv[1],'w'))
print(json.dumps(dict(questions=questions,pairs=len(labels)//2,nonzero=int((q!=0).sum()),fitAccuracy=float(model.score(X,labels)))))
