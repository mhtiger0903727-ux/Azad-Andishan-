"""Local implicit silhouette network and compositing for structured scenes."""
import numpy as np
from image_data import parse_prompt, SHAPES, COLORS, POSITIONS, BACKGROUNDS, BG, PALETTE

SIZE = 128
DIMS = (7, 48, 32, 1)
def features(x,y,k):
    return np.column_stack((abs(x),abs(y),y,np.eye(4)[k])).astype('f')

def forward(p,X):
    a=np.maximum(X@p[0]+p[1],0)
    b=np.maximum(a@p[2]+p[3],0)
    return 1/(1+np.exp(-np.clip(b@p[4]+p[5],-30,30))),a,b

def render(p,prompt,seed=0):
    items=[parse_prompt(s) for s in prompt.split('+')]
    if len({c[2] for c in items})!=len(items) or len({c[3] for c in items})!=1:
        raise ValueError('Use distinct positions and one shared background')
    rng=np.random.default_rng(seed)
    y,x=np.mgrid[:SIZE,:SIZE]+.5
    img=np.broadcast_to(BG[BACKGROUNDS.index(items[0][3])],(SIZE,SIZE,3)).copy()
    for shape,color,pos,_ in items:
        u=(x-[22,64,106][POSITIONS.index(pos)])/rng.uniform(16,20)
        v=(y-rng.uniform(46,82))/rng.uniform(16,20)
        area=(abs(u)<1.25)&(abs(v)<1.25)
        X=features(u[area],v[area],np.full(area.sum(),SHAPES.index(shape)))
        alpha=forward(p,X)[0]
        img[area]+=alpha*(PALETTE[COLORS.index(color)]-img[area])
    return np.rint(img*255).astype('uint8')
