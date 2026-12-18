"""Original procedural image fixtures; no downloaded photos, pretrained model, or user data."""
import hashlib
import itertools
import json
import re
import unicodedata
import numpy as np

VERSION="azad-geometric-images-v1"
SIZE=32
SHAPES=("circle","square","triangle","diamond")
COLORS=("red","blue","green","yellow","purple")
POSITIONS=("left","center","right")
BACKGROUNDS=("light","dark")
FIELDS=(SHAPES,COLORS,POSITIONS,BACKGROUNDS)
PALETTE=np.array([[.84,.18,.20],[.15,.38,.88],[.18,.72,.28],[.95,.76,.14],[.61,.27,.82]],dtype=np.float32)
BG=np.array([[.92,.94,.96],[.10,.13,.18]],dtype=np.float32)
CONDITION_DIM=sum(map(len,FIELDS))
FA={
    "دایره":"circle","مربع":"square","مثلث":"triangle","لوزی":"diamond",
    "قرمز":"red","آبی":"blue","سبز":"green","زرد":"yellow","بنفش":"purple",
    "چپ":"left","وسط":"center","راست":"right","روشن":"light","تیره":"dark",
}
OPTIONAL={"a","an","on","the","background","shape","at","سمت","زمینه","پس","یک","در","با","رنگ"}

def validate_condition(condition):
    if not isinstance(condition,(list,tuple)) or len(condition)!=4 or any(v not in field for v,field in zip(condition,FIELDS)):
        raise ValueError("Expected one supported shape, color, position, and background")
    return tuple(condition)

def parse_prompt(text):
    if not isinstance(text,str) or not 1<=len(text)<=160:raise ValueError("Invalid prompt")
    s=unicodedata.normalize("NFKC",text).casefold().replace("\u200c"," ").replace("ي","ی").replace("ك","ک")
    words=s.split()
    mapped=[FA.get(w,w) for w in words if w not in OPTIONAL]
    if len(mapped)!=4 or any(sum(v in field for v in mapped)!=1 for field in FIELDS):
        raise ValueError("Research model supports only a shape, color, position and background")
    return tuple(next(v for v in mapped if v in field) for field in FIELDS)

def vector(condition):
    condition=validate_condition(condition)
    return np.concatenate([np.array([v==chosen for v in field],dtype=np.float32) for chosen,field in zip(condition,FIELDS)])

def groups():
    all_groups=list(itertools.product(*FIELDS))
    rank=sorted(all_groups,key=lambda c:hashlib.sha256((VERSION+":"+"/".join(c)).encode()).digest())
    split={"train":rank[:88],"validation":rank[88:104],"test":rank[104:]}
    for rows in split.values():
        assert all({c[i] for c in rows}==set(field) for i,field in enumerate(FIELDS))
    return split

def shape_mask(shape,x,y):
    if shape=="circle":return x*x+y*y<=1
    if shape=="square":return (np.abs(x)<=1)&(np.abs(y)<=1)
    if shape=="diamond":return np.abs(x)+np.abs(y)<=1
    if shape=="triangle":return (y>=-1)&(y<=1)&(np.abs(x)<=(y+1)/2)
    raise ValueError("Unknown shape")

def make_image(condition,seed):
    """Render a labeled original fixture used only for training/evaluation, not sampling."""
    shape,color,pos,bg=validate_condition(condition)
    rng=np.random.default_rng(seed)
    side=SIZE*2
    yy,xx=np.mgrid[:side,:side].astype(np.float32)/2+.25
    cx={"left":8.0,"center":16.0,"right":24.0}[pos]+rng.uniform(-.65,.65)
    cy=16+rng.uniform(-1.6,1.6)
    radius=rng.uniform(5.3,7.15)
    alpha=shape_mask(shape,(xx-cx)/radius,(yy-cy)/radius).reshape(SIZE,2,SIZE,2).mean((1,3)).astype(np.float32)
    fg=np.clip(PALETTE[COLORS.index(color)]+rng.uniform(-.045,.045,size=3),0,1).astype(np.float32)
    back=np.clip(BG[BACKGROUNDS.index(bg)]+rng.uniform(-.02,.02,size=3),0,1).astype(np.float32)
    img=alpha[:,:,None]*fg+(1-alpha[:,:,None])*back
    return img.astype(np.float32),alpha

def fixtures(split):
    if split not in ("train","validation","test"):raise ValueError("Invalid split")
    count={"train":24,"validation":8,"test":8}[split]
    rows=[]
    for c in groups()[split]:
        for i in range(count):
            key=VERSION+":"+split+":"+"/".join(c)+":"+str(i)
            seed=int.from_bytes(hashlib.sha256(key.encode()).digest()[:8],"big")
            rows.append((c,seed))
    return rows

def dataset(split):
    rows=fixtures(split);images=[];masks=[];conditions=[]
    for c,seed in rows:
        img,mask=make_image(c,seed);images.append(img);masks.append(mask);conditions.append(vector(c))
    return np.array(images),np.array(masks),np.array(conditions),rows

def report():
    group_rows=groups();rows={s:fixtures(s) for s in group_rows}
    canonical=json.dumps({s:[[list(c),seed] for c,seed in rs] for s,rs in rows.items()},sort_keys=True,separators=(",",":")).encode()
    return {"schema":VERSION,"native_resolution":[SIZE,SIZE],"color_channels":3,
            "condition_groups":{s:len(g) for s,g in group_rows.items()},
            "images":{s:len(rs) for s,rs in rows.items()},"condition_fields":[list(f) for f in FIELDS],
            "dataset_sha256":hashlib.sha256(canonical).hexdigest(),"teacher_ai_used":False,"external_images_used":False,"private_data_used":False}

if __name__=="__main__":print(json.dumps(report(),indent=2))
