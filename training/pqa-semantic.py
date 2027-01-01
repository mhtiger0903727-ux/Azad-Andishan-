"""python training/pqa-semantic.py corpus.jsonl > vectors.json
Learn PPMI/SVD word vectors from the first 600 PersianQA training articles
only, including local context and annotated question/sentence cooccurrence.
"""
import os,sys,json,collections,base64
os.environ['OPENBLAS_NUM_THREADS']='2'
os.environ['OMP_NUM_THREADS']='2'
import numpy as np
from scipy.sparse import coo_matrix
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import normalize
data=[json.loads(l) for l in open(sys.argv[1])]
assert data and all(0<=r[0]<600 for r in data)
freq=collections.Counter(w for r in data for s in r[1:] for w in s)
vocab=[w for w,n in sorted(freq.items(),key=lambda x:(-x[1],x[0]))[:7000] if n>=4]
index={w:i for i,w in enumerate(vocab)}
counts=collections.Counter()
for r in data:
    if len(r)==2:
        s=[index.get(w,-1) for w in r[1]]
        for i,a in enumerate(s):
            if a<0:continue
            for j in range(max(0,i-4),min(len(s),i+5)):
                b=s[j]
                if j!=i and b>=0:counts[a,b]+=1
    else:
        a={index[w] for w in r[1] if w in index}
        b={index[w] for w in r[2] if w in index}
        for i in a:
            for j in b:
                counts[i,j]+=2;counts[j,i]+=2
ind=np.array(list(counts),dtype=np.int32)
values=np.array(list(counts.values()),dtype=np.float64)
n=len(vocab)
rows=np.bincount(ind[:,0],weights=values,minlength=n)
cols=np.bincount(ind[:,1],weights=values,minlength=n)**.75
ppmi=np.maximum(0,np.log(values*cols.sum()/np.maximum(rows[ind[:,0]]*cols[ind[:,1]],1e-12)))
mat=coo_matrix((ppmi,(ind[:,0],ind[:,1])),shape=(n,n)).tocsr()
mat.eliminate_zeros()
svd=TruncatedSVD(n_components=40,n_iter=7,random_state=42)
vec=normalize(svd.fit_transform(mat))*127
out=np.round(vec).astype(np.int8)
print('vocab',n,'pairs',mat.nnz,'corpus records',len(data),file=sys.stderr)
print(json.dumps([vocab,40,base64.b64encode(out.tobytes()).decode()],ensure_ascii=False,separators=(',',':')))
