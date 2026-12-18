"""Learn four ridge silhouettes, a conifer and a solar disc from synthetic points."""
import argparse,json,hashlib
from pathlib import Path
import numpy as np

def features(x,y,k):
    return np.column_stack([x,abs(x),y,*[f(x*t) for t in (3,7,17,37,83) for f in (np.sin,np.cos)],np.sin(16*np.pi*y),np.cos(16*np.pi*y),np.eye(6)[k]]).astype('f')

def labels(x,y,k):
    out=np.zeros(len(x),bool)
    for i in range(4):
        h=.07+abs(x)*.68+.12*np.sin(7*x+i*2)+.052*np.cos(17*x-i)+.027*np.sin(37*x+i)+.013*np.sin(83*x-i)
        out|=(k==i)&(y>h)
    pine=abs(x)<.053
    for i in range(6):
        a=.012+i*.125
        pine|=(y>=a)&(y<a+.196)&(abs(x)<(y-a)*(1.55+i*.62))
    return out|((k==4)&pine)|((k==5)&(x*x+(2*y-1)**2<.94))

def forward(p,X):
    a=np.maximum(X@p[0]+p[1],0)
    b=np.maximum(a@p[2]+p[3],0)
    return 1/(1+np.exp(-np.clip(b@p[4]+p[5],-30,30))),a,b

def train(steps):
    rng=np.random.default_rng(907)
    p=[]
    for i,j in [(21,48),(48,32),(32,1)]:
        p.extend([rng.normal(0,(2/i)**.5,(i,j)).astype('f'),np.zeros(j,'f')])
    m=[np.zeros_like(t) for t in p]
    v=[np.zeros_like(t) for t in p]
    for step in range(1,steps+1):
        x=rng.uniform(-1,1,1024)
        y=rng.random(1024)
        k=rng.choice(6,len(x),p=[.12]*4+[.35,.17])
        X=features(x,y,k)
        prob,a,b=forward(p,X)
        d=(prob-labels(x,y,k)[:,None])/len(x)
        db=(d@p[4].T)*(b>0)
        da=(db@p[2].T)*(a>0)
        for i,g in enumerate([X.T@da,da.sum(0),a.T@db,db.sum(0),b.T@d,d.sum(0)]):
            m[i]=.9*m[i]+.1*g
            v[i]=.999*v[i]+.001*g*g
            p[i]-=(.004 if step<=steps*.85 else .0007)*m[i]/(1-.9**step)/(np.sqrt(v[i]/(1-.999**step))+1e-8)
    return p

def evaluate(p):
    y,x=np.mgrid[:160,:256]
    x=(x.flatten()+.5)/128-1
    y=(y.flatten()+.5)/160
    scores=[]
    for i in range(6):
        k=np.full(len(x),i)
        pred=forward(p,features(x,y,k))[0].ravel()>=.5
        target=labels(x,y,k)
        scores.append(float((pred&target).sum()/(pred|target).sum()))
    return scores

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    parser.add_argument('--steps',type=int,default=5400)
    args=parser.parse_args()
    if not 1<=args.steps<=10000:parser.error('Invalid steps')
    args.out.mkdir(mode=0o700,exist_ok=False)
    p=train(args.steps)
    raw=json.dumps([a.tolist() for a in p],allow_nan=False)
    report=dict(seed=907,steps=args.steps,batch=1024,parameters=sum(a.size for a in p),mask_iou=evaluate(p),weights_sha256=hashlib.sha256(raw.encode()).hexdigest(),experimental=True)
    print(report)
    (args.out/'weights.json').write_text(raw)
    (args.out/'landscape-report.json').write_text(json.dumps(report,indent=2)+'\n')
