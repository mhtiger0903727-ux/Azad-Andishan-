"""Generate a private experimental image from a local, independently trained checkpoint."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image
from azad_image_model import generate,load_checkpoint

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--checkpoint",required=True,type=Path)
    p.add_argument("--prompt",required=True)
    p.add_argument("--seed",type=int,default=12)
    p.add_argument("--output",required=True,type=Path)
    p.add_argument("--experimental",action="store_true")
    a=p.parse_args()
    if not a.experimental or not 0<=a.seed<2**32 or a.output.suffix.lower()!=".png":
        p.error("Explicit experimental consent, a valid seed and a PNG output are required")
    model=load_checkpoint(a.checkpoint,experimental=True)
    pixels=generate(model,a.prompt,a.seed)
    with a.output.open("xb") as f:
        Image.fromarray(np.uint8(np.clip(pixels,0,1)*255+.5)).save(f,format="PNG")

if __name__=="__main__":main()
