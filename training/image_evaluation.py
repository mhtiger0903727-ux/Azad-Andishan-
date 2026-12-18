"""Independent geometric diagnostic; no pretrained vision evaluator."""
from collections import Counter
import numpy as np
from image_data import SIZE,SHAPES,COLORS,POSITIONS,BACKGROUNDS,PALETTE,BG,shape_mask

def detect(image):
    if image.shape!=(SIZE,SIZE,3) or not np.isfinite(image).all():return (None,)*4
    border=np.concatenate((image[0],image[-1],image[:,0],image[:,-1]),axis=0)
    bg=np.median(border,axis=0)
    bdist=np.linalg.norm(BG-bg,axis=1);background=BACKGROUNDS[int(bdist.argmin())] if bdist.min()<.25 else None
    diff=np.linalg.norm(image-bg,axis=2)
    mask=diff>.30
    yy,xx=np.where(mask)
    if not 22<=len(xx)<=350:return None,None,None,background
    mean=np.median(image[mask],axis=0)
    dist=np.linalg.norm(PALETTE-mean,axis=1)
    color=COLORS[int(dist.argmin())] if dist.min()<.44 else None
    cx=float(xx.mean());position="left" if cx<11.5 else "right" if cx>19.5 else "center"
    dx,dy=xx.max()-xx.min()+1,yy.max()-yy.min()+1
    if not 5<=dx<=24 or not 5<=dy<=24:return None,color,position,background
    # Compare normalized silhouette to fixed analytical templates, not training images.
    size=24
    u=(np.arange(size)+.5)/size*2-1;v=u.copy()
    ys=np.minimum(yy.min()+(np.arange(size)*dy/size).astype(int),SIZE-1)
    xs=np.minimum(xx.min()+(np.arange(size)*dx/size).astype(int),SIZE-1)
    observed=mask[ys[:,None],xs[None,:]]
    scores=[]
    for shape in SHAPES:
        tpl=shape_mask(shape,u[None,:],v[:,None])
        scores.append((np.count_nonzero(tpl&observed)/max(1,np.count_nonzero(tpl|observed)),shape))
    best=max(scores)
    return best[1] if best[0]>.54 else None,color,position,background

def score(images,conditions):
    keys=("shape","color","position","background");hits=Counter();all_correct=0;valid=0
    for image,desired in zip(images,conditions):
        got=detect(image)
        valid+=int(all(v is not None for v in got))
        all_correct+=int(got==tuple(desired))
        for name,a,b in zip(keys,got,desired):hits[name]+=int(a==b)
    return {"total":len(conditions),"all_attributes_correct":all_correct,"valid_detection":valid,
            "attribute_correct":{k:hits[k] for k in keys}}
