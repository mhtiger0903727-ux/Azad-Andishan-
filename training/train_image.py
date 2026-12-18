"""Train an original 32x32 conditional image VAE with NumPy on CPU."""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from image_data import SIZE,dataset,report,vector,groups
from azad_image_model import ARCHITECTURE,LATENT,PARAMETERS,ImageModel,Adam,sha,load_checkpoint
from image_evaluation import score

def measure(model,images,conditions,rows,z):
    reconstructed=model.reconstruct(images,conditions)
    generated=model.sample(conditions,z)
    return {"reconstruction_mse":float(np.mean((images-reconstructed)**2)),
            "prior_samples":score(generated,[c for c,_ in rows])}

def preview(model,output):
    conditions=groups()["test"][:12]
    rng=np.random.default_rng(907)
    c=np.array([vector(x) for x in conditions])
    samples=model.sample(c,rng.standard_normal((len(c),LATENT)).astype(np.float32))
    # No rendered or target images on the preview; all tiles are decoder samples.
    cellw,cellh=176,170
    sheet=Image.new("RGB",(4*cellw+20,3*cellh+64),(22,28,40))
    draw=ImageDraw.Draw(sheet)
    draw.text((10,12),"AZAD ANDISHAN | learned samples | unseen combinations | 32 x 32",fill=(245,245,248))
    for i,(condition,img) in enumerate(zip(conditions,samples)):
        x=10+(i%4)*cellw;y=40+(i//4)*cellh
        tile=Image.fromarray(np.uint8(np.clip(img,0,1)*255+.5)).resize((128,128),Image.Resampling.NEAREST)
        sheet.paste(tile,(x+16,y))
        shape,color,pos,bg=condition
        draw.text((x+4,y+131),f"{color} {shape}",fill=(235,235,240))
        draw.text((x+4,y+144),f"{pos} / {bg}",fill=(180,190,205))
    sheet.save(output)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--output",required=True,type=Path);p.add_argument("--steps",type=int,default=1200)
    p.add_argument("--batch-size",type=int,default=32);p.add_argument("--seed",type=int,default=180)
    a=p.parse_args()
    if not 1<=a.steps<=5000 or not 1<=a.batch_size<=128:p.error("Invalid training settings")
    a.output.mkdir(parents=True,exist_ok=False)
    train,mask,cond,_=dataset("train");val,_,vc,vr=dataset("validation");test,_,tc,tr=dataset("test")
    rng=np.random.default_rng(a.seed);eval_rng=np.random.default_rng(98201)
    vz=eval_rng.standard_normal((len(val),LATENT)).astype(np.float32);tz=eval_rng.standard_normal((len(test),LATENT)).astype(np.float32)
    model=ImageModel(a.seed);opt=Adam(model);beta=.010
    before=measure(model,test,tc,tr,tz)
    print("IMAGE_BASELINE="+json.dumps(before),flush=True)
    for step in range(1,a.steps+1):
        ids=rng.integers(len(train),size=a.batch_size);eps=rng.standard_normal((a.batch_size,LATENT)).astype(np.float32)
        total,reconstruction,kl,grad=model.loss_grad(train[ids],mask[ids],cond[ids],eps,beta)
        opt.update(grad)
        if step==1 or step%200==0 or step==a.steps:
            metrics=measure(model,val,vc,vr,vz)
            print(json.dumps({"step":step,"loss":total,"recon":reconstruction,"kl":kl,"validation":metrics}),flush=True)
    after=measure(model,test,tc,tr,tz)
    calib=score(test,[c for c,_ in tr])
    samples=model.sample(tc,tz);alt=model.sample(tc,-tz)
    variation=float(np.mean(np.abs(samples-alt)))
    cp=a.output/"azad-image.npz"
    np.savez_compressed(cp,**model.p)
    preview(model,a.output/"azad-image-samples.png")
    manifest={"architecture":ARCHITECTURE,"initialization":"random","external_weights_used":False,"validated_for_production":False,
              "native_resolution":[SIZE,SIZE],"parameter_count":int(PARAMETERS),"latent_dim":LATENT,"steps":a.steps,"batch_size":a.batch_size,
              "seed":a.seed,"beta":beta,"training":"manual_numpy_adam","dataset":report(),"before":before,"after":after,
              "detector_calibration":calib,"mean_absolute_latent_variation":variation,"checkpoint_sha256":sha(cp),
              "preview_sha256":sha(a.output/"azad-image-samples.png")}
    (a.output/"azad-image.manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    try:load_checkpoint(a.output)
    except RuntimeError:pass
    else:raise AssertionError("Experimental checkpoint allowed outside private test")
    recovered=load_checkpoint(a.output,experimental=True)
    assert np.array_equal(recovered.sample(tc[:2],tz[:2]),model.sample(tc[:2],tz[:2]))
    print("IMAGE_TRAINING_REPORT="+json.dumps(manifest),flush=True)

if __name__=="__main__":main()
