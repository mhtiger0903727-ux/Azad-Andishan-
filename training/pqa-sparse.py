"""python training/pqa-sparse.py sparse.bin > model.json
Train three sparse logistic classifiers (start, end, inside). Input contains
only articles 0..779 of pinned PersianQA train. No test inputs accepted.
"""
import os,sys,json,base64,array
os.environ['OPENBLAS_NUM_THREADS']='1'
os.environ['OMP_NUM_THREADS']='1'
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
raw=np.memmap(sys.argv[1],dtype='<u2',mode='r')
ids=array.array('H')
ptr=array.array('I',[0])
labels=array.array('B')
p=0
while p<len(raw):
    a,q,s,t,lo,hi,inside,n=map(int,raw[p:p+8])
    assert a<780 and 0<n<400 and p+8+n<=len(raw)
    ids.frombytes(raw[p+8:p+8+n].tobytes())
    ptr.append(len(ids))
    labels.extend((lo,hi,inside))
    p+=8+n
y=np.frombuffer(labels,dtype=np.uint8).reshape(-1,3)
x=csr_matrix((np.ones(len(ids),dtype=np.float32),np.frombuffer(ids,dtype=np.uint16).astype(np.int32),np.frombuffer(ptr,dtype=np.uint32).astype(np.int32)),shape=(len(y),32768))
del ids,ptr,raw
print('tokens',len(y),'features',x.nnz,'positives',y.sum(0),file=sys.stderr)
model=[]
for k,weight in enumerate((4,4,2)):
    m=SGDClassifier(loss='log_loss',alpha=.00008,max_iter=17,tol=None,
        random_state=42+k,average=True,class_weight={0:1,1:weight})
    m.fit(x,y[:,k])
    w=m.coef_[0]
    scale=max(abs(w).max()/30000,1e-8)
    q=np.round(w/scale).astype('<i2')
    model.append([float(m.intercept_[0]),float(scale),base64.b64encode(q.tobytes()).decode()])
    print('trained',k,'iterations',m.n_iter_,file=sys.stderr)
print(json.dumps(model,separators=(',',':')))
