"""Private CPU image generator sanity, data separation, and checkpoint gates."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import numpy as np
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"training"))
from image_data import groups, report, dataset, parse_prompt, vector, make_image
from azad_image_model import ImageModel, Adam, generate, load_checkpoint, sha, PARAMETERS, LATENT, ARCHITECTURE
from image_evaluation import score

class ImageTests(unittest.TestCase):
    def test_fixed_split(self):
        self.assertEqual(report(),json.loads((root/"training/image-data-report.json").read_text()))
        g=groups()
        self.assertEqual(sum(map(len,g.values())),120)
        self.assertEqual(len(set().union(*map(set,g.values()))),120)
        self.assertEqual(sum(report()["images"].values()),2368)
        self.assertEqual(int(PARAMETERS),1033368)

    def test_strict_bilingual_prompt(self):
        expected=("circle","red","left","light")
        self.assertEqual(parse_prompt("دایره قرمز سمت چپ زمینه روشن"),expected)
        self.assertEqual(parse_prompt("a red circle at left on light background"),expected)
        for text in ("", "circle red left light square", "circle red left light movie", "red circle", "عکس واقعی از دریا"):
            with self.assertRaises(ValueError):parse_prompt(text)

    def test_data_and_evaluator(self):
        img,mask=make_image(("square","green","center","dark"),42)
        self.assertEqual(img.shape,(32,32,3))
        self.assertEqual(mask.shape,(32,32))
        self.assertTrue(np.all((img>=0)&(img<=1)))
        self.assertFalse(np.array_equal(img,make_image(("square","green","center","dark"),43)[0]))
        x,_,_,rows=dataset("test")
        self.assertEqual(score(x,[c for c,_ in rows])["all_attributes_correct"],128)

    def test_training_gradients(self):
        model=ImageModel(4)
        x,m,c,_=dataset("validation")
        x,m,c=x[:4],m[:4],c[:4]
        eps=np.random.default_rng(42).standard_normal((4,LATENT)).astype(np.float32)
        old,_,_,g=model.loss_grad(x,m,c,eps,.01)
        self.assertTrue(all(np.isfinite(v).all() for v in g.values()))
        idx=int(np.argmax(np.abs(g["ob"])))
        value=model.p["ob"][idx].copy()
        delta=.002
        model.p["ob"][idx]=value+delta
        plus=model.loss_grad(x,m,c,eps,.01)[0]
        model.p["ob"][idx]=value-delta
        minus=model.loss_grad(x,m,c,eps,.01)[0]
        model.p["ob"][idx]=value
        self.assertAlmostEqual(float(g["ob"][idx]),(plus-minus)/(2*delta),delta=4e-5)
        opt=Adam(model)
        for _ in range(25):
            opt.update(model.loss_grad(x,m,c,eps,.01)[3])
        self.assertLess(model.loss_grad(x,m,c,eps,.01)[0],old*.8)

    def test_checkpoint_provenance_and_generation(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);model=ImageModel(8)
            path=root/"azad-image.npz";np.savez_compressed(path,**model.p)
            manifest={"architecture":ARCHITECTURE,"initialization":"random","external_weights_used":False,
                      "validated_for_production":False,"native_resolution":[32,32],"parameter_count":int(PARAMETERS),
                      "checkpoint_sha256":sha(path)}
            mf=root/"azad-image.manifest.json";mf.write_text(json.dumps(manifest))
            with self.assertRaises(RuntimeError):load_checkpoint(root)
            restored=load_checkpoint(root,experimental=True)
            with patch("image_data.make_image",side_effect=AssertionError("Renderer used")):
                a=generate(restored,"red circle left light",18)
                self.assertEqual(a.shape,(32,32,3))
                self.assertTrue(np.array_equal(a,generate(restored,"دایره قرمز چپ روشن",18)))
                self.assertFalse(np.array_equal(a,generate(restored,"red circle left light",19)))
            manifest["validated_for_production"]=True;mf.write_text(json.dumps(manifest))
            with self.assertRaises(ValueError):load_checkpoint(root,experimental=True)
            manifest["validated_for_production"]=False;mf.write_text(json.dumps(manifest))
            with path.open("ab") as f:f.write(b"tamper")
            with self.assertRaises(ValueError):load_checkpoint(root,experimental=True)

if __name__=="__main__":unittest.main()
