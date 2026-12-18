"""Bundle locally trained weights into a standalone offline demo."""
import hashlib
import json
from pathlib import Path
import sys
import zipfile
import numpy as np
from scene_model import DIMS

def pack(out):
    root=Path(__file__).parent
    raw=(out/'scene.json').read_bytes()
    report=json.loads((out/'scene-report.json').read_text())
    if hashlib.sha256(raw).hexdigest()!=report['weights_sha256']:
        raise ValueError('Weight checksum mismatch')
    p=json.loads(raw)
    shapes=[s for a,b in zip(DIMS,DIMS[1:]) for s in [(a,b),(b,)]]
    if len(p)!=len(shapes) or any(np.shape(w)!=s or not np.isfinite(w).all() for w,s in zip(p,shapes)):
        raise ValueError('Invalid network')
    html=(root/'scene-demo.html').read_text().replace('__WEIGHTS__',json.dumps([np.asarray(w,float).tolist() for w in p],allow_nan=False))
    (out/'azad-studio-v2.html').write_text(html)
    with zipfile.ZipFile(out/'azad-scene-v2.zip','w',zipfile.ZIP_DEFLATED) as z:
        for f in ['scene.json','scene-report.json','azad-studio-v2.html','azad-scenes-v2.png']:
            z.write(out/f,f)
        for f in ['image_data.py','scene_model.py','train_scene.py','scene-demo.html','pack_scene.py']:
            z.write(root/f,f)

if __name__=='__main__':pack(Path(sys.argv[1]))
