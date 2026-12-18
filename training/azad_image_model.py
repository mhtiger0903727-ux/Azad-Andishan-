"""Small conditional variational autoencoder, manual NumPy gradients, random initialization.
All sample RGB pixels are learned decoder outputs. No renderer is used at inference.
"""
import hashlib
import json
from pathlib import Path
import numpy as np
from image_data import SIZE,CONDITION_DIM,vector,parse_prompt

ARCHITECTURE="azad-image-cvae-v1"
PIXELS=SIZE*SIZE*3
LATENT=12
ENC=128
DEC=192
SHAPES={
    "ew":(PIXELS+CONDITION_DIM,ENC),"eb":(ENC,),
    "mw":(ENC,LATENT),"mb":(LATENT,),"vw":(ENC,LATENT),"vb":(LATENT,),
    "d1w":(LATENT+CONDITION_DIM,DEC),"d1b":(DEC,),
    "d2w":(DEC,DEC),"d2b":(DEC,),
    "ow":(DEC,PIXELS),"ob":(PIXELS,)
}
PARAMETERS=sum(np.prod(s) for s in SHAPES.values())

def sigmoid(x):
    return 1/(1+np.exp(-np.clip(x,-30,30)))

class ImageModel:
    def __init__(self,seed=12,parameters=None):
        rng=np.random.default_rng(seed)
        if parameters is None:
            self.p={k:(rng.normal(0,np.sqrt(2/s[0]),s).astype(np.float32) if len(s)==2 else np.zeros(s,np.float32)) for k,s in SHAPES.items()}
            self.p["mw"]*=.15;self.p["vw"]*=.15;self.p["ow"]*=.45
        else:
            if set(parameters)!=set(SHAPES) or any(parameters[k].shape!=s or parameters[k].dtype!=np.float32 or not np.isfinite(parameters[k]).all() for k,s in SHAPES.items()):
                raise ValueError("Invalid image parameters")
            self.p={k:v.copy() for k,v in parameters.items()}

    def decoder(self,z,c):
        p=self.p
        d=np.concatenate((z,c),axis=1)
        h1=np.maximum(d@p["d1w"]+p["d1b"],0)
        h2=np.maximum(h1@p["d2w"]+p["d2b"],0)
        out=sigmoid(h2@p["ow"]+p["ob"])
        return out,(d,h1,h2)

    def sample(self,c,z):
        c=np.asarray(c,np.float32);z=np.asarray(z,np.float32)
        if c.ndim!=2 or c.shape[1]!=CONDITION_DIM or z.shape!=(len(c),LATENT) or not np.isfinite(z).all() or not np.isfinite(c).all():
            raise ValueError("Invalid conditioning or noise")
        return self.decoder(z,c)[0].reshape(-1,SIZE,SIZE,3)

    def reconstruct(self,x,c):
        flat=x.reshape(len(x),PIXELS)
        h=np.maximum(np.concatenate((flat,c),axis=1)@self.p["ew"]+self.p["eb"],0)
        mu=h@self.p["mw"]+self.p["mb"]
        return self.sample(c,mu)

    def loss_grad(self,x,m,c,eps,beta):
        p=self.p;n=len(x)
        xf=x.reshape(n,PIXELS);ing=np.concatenate((xf,c),axis=1)
        h=np.maximum(ing@p["ew"]+p["eb"],0)
        mu=h@p["mw"]+p["mb"]
        raw=h@p["vw"]+p["vb"];lv=np.clip(raw,-6,3)
        std=np.exp(.5*lv);z=mu+std*eps
        pred,(d,h1,h2)=self.decoder(z,c)
        w=np.repeat((1+3*m).reshape(n,SIZE*SIZE),3,axis=1)
        diff=pred-xf
        norm=float(w.sum())
        recon=float(np.sum(w*diff*diff)/norm)
        kl=float(np.mean(.5*(np.exp(lv)+mu*mu-1-lv)))
        g={}
        delta=(2/norm)*w*diff*pred*(1-pred)
        g["ow"]=h2.T@delta;g["ob"]=delta.sum(0)
        dh2=(delta@p["ow"].T)*(h2>0)
        g["d2w"]=h1.T@dh2;g["d2b"]=dh2.sum(0)
        dh1=(dh2@p["d2w"].T)*(h1>0)
        g["d1w"]=d.T@dh1;g["d1b"]=dh1.sum(0)
        dz=(dh1@p["d1w"].T)[:,:LATENT]
        dmu=dz+beta*mu/(n*LATENT)
        dlv=(.5*dz*eps*std+beta*.5*(np.exp(lv)-1)/(n*LATENT))*((raw>-6)&(raw<3))
        g["mw"]=h.T@dmu;g["mb"]=dmu.sum(0);g["vw"]=h.T@dlv;g["vb"]=dlv.sum(0)
        dh=(dmu@p["mw"].T+dlv@p["vw"].T)*(h>0)
        g["ew"]=ing.T@dh;g["eb"]=dh.sum(0)
        return recon+beta*kl,recon,kl,g

class Adam:
    def __init__(self,model,lr=.0015):
        self.model=model;self.lr=lr;self.step=0
        self.m={k:np.zeros_like(v) for k,v in model.p.items()}
        self.v={k:np.zeros_like(v) for k,v in model.p.items()}
    def update(self,grads):
        self.step+=1
        norm=np.sqrt(sum(float(np.sum(g*g)) for g in grads.values()))
        if not np.isfinite(norm):raise RuntimeError("Nonfinite gradient")
        scale=min(1.,2./max(1e-12,norm))
        for k,g in grads.items():
            g=g*scale
            self.m[k]=.9*self.m[k]+.1*g
            self.v[k]=.999*self.v[k]+.001*g*g
            self.model.p[k]-=self.lr*(self.m[k]/(1-.9**self.step))/(np.sqrt(self.v[k]/(1-.999**self.step))+1e-8)

def sha(path):
    with open(path,"rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()

def load_checkpoint(root,experimental=False):
    root=Path(root);manifest=json.loads((root/"azad-image.manifest.json").read_text())
    path=root/"azad-image.npz"
    if (manifest.get("architecture")!=ARCHITECTURE or manifest.get("initialization")!="random"
        or manifest.get("external_weights_used") is not False or manifest.get("checkpoint_sha256")!=sha(path)
        or manifest.get("parameter_count")!=int(PARAMETERS) or manifest.get("native_resolution")!=[SIZE,SIZE]
        or manifest.get("validated_for_production") is not False):
        raise ValueError("Invalid experimental checkpoint")
    if experimental is not True:raise RuntimeError("Experimental image checkpoint; public use is disabled")
    with np.load(path,allow_pickle=False) as data:model=ImageModel(parameters={k:data[k] for k in data.files})
    return model

def generate(model,prompt,seed):
    c=vector(parse_prompt(prompt))[None,:]
    z=np.random.default_rng(seed).standard_normal((1,LATENT)).astype(np.float32)
    return model.sample(c,z)[0]
