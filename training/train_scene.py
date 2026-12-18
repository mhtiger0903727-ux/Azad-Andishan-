"""Fit pixel occupancy from synthetic coordinates with no imported weights."""
import numpy as np
import argparse, json, hashlib, itertools
from pathlib import Path
from PIL import Image
from image_data import SHAPES, COLORS, POSITIONS, BACKGROUNDS, shape_mask, BG, PALETTE
from scene_model import features, forward, render, DIMS, SIZE

def train(steps):
    rng=np.random.default_rng(726)
    p=[]
    for i,j in zip(DIMS,DIMS[1:]):
        p.extend([rng.normal(0,(2/i)**.5,(i,j)).astype('f'),np.zeros(j,'f')])
    m=[np.zeros_like(t) for t in p]
    v=[np.zeros_like(t) for t in p]
    for step in range(1,steps+1):
        x,y=rng.uniform(-1.3,1.3,(2,1024))
        k=rng.integers(4,size=len(x))
        target=np.choose(k,[shape_mask(s,x,y) for s in SHAPES]).astype('f')[:,None]
        X=features(x,y,k)
        prob,a,b=forward(p,X)
        d=(prob-target)/len(x)
        db=(d@p[4].T)*(b>0)
        da=(db@p[2].T)*(a>0)
        grads=[X.T@da,da.sum(0),a.T@db,db.sum(0),b.T@d,d.sum(0)]
        for i,g in enumerate(grads):
            m[i]=.9*m[i]+.1*g
            v[i]=.999*v[i]+.001*g*g
            p[i]-=(.004 if step<=steps*.8 else .0008)*m[i]/(1-.9**step)/(np.sqrt(v[i]/(1-.999**step))+1e-8)
    return p

def evaluate(p):
    rows=[]
    sheet=Image.new('RGB',(4*136+8,3*136+8),'#292e39')
    for i in range(120):
        n=2+i%2
        items=[(SHAPES[(i//2+j)%4],COLORS[(i//3+2*j)%5],POSITIONS[j*2 if n==2 else j],BACKGROUNDS[(i//4)%2]) for j in range(n)]
        seed=9042+i
        img=render(p,' + '.join(' '.join(t) for t in items),seed)
        if i<12: sheet.paste(Image.fromarray(img),(8+i%4*136,8+i//4*136))
        rng=np.random.default_rng(seed)
        y,x=np.mgrid[:SIZE,:SIZE]+.5
        bg=BG[BACKGROUNDS.index(items[0][3])]
        for shape,color,pos,_ in items:
            cx=[22,64,106][POSITIONS.index(pos)]
            u=(x-cx)/rng.uniform(16,20)
            w=(y-rng.uniform(46,82))/rng.uniform(16,20)
            truth=shape_mask(shape,u,w)
            fg=PALETTE[COLORS.index(color)]
            pred=(abs(x-cx)<21)&(np.linalg.norm(img/255-fg,axis=2)<np.linalg.norm(img/255-bg,axis=2))
            rows.append(float((pred&truth).sum()/(pred|truth).sum()))
    return sheet,dict(scenes=120,objects=len(rows),mean_mask_iou=float(np.mean(rows)),minimum_mask_iou=min(rows))

if __name__=='__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument('out',type=Path)
    out=arg.parse_args().out
    out.mkdir(mode=0o700,exist_ok=False)
    p=train(4200)
    sheet,metrics=evaluate(p)
    sheet.save(out/'azad-scenes-v2.png')
    weights=out/'scene.json'
    weights.write_text(json.dumps([a.tolist() for a in p],allow_nan=False))
    report=dict(metrics,steps=4200,points_per_step=1024,seed=726,parameters=sum(a.size for a in p),resolution=SIZE,experimental=True,weights_sha256=hashlib.sha256(weights.read_bytes()).hexdigest())
    print(report)
    (out/'scene-report.json').write_text(json.dumps(report,indent=2)+'\n')
