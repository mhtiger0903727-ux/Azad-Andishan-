import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'training'))
from train_scene import train
from scene_model import render
import numpy as np

class SceneTests(unittest.TestCase):
    def test_composition(self):
        p=train(150)
        prompt='دایره قرمز چپ روشن + مربع آبی راست روشن'
        a=render(p,prompt,1)
        self.assertEqual(a.shape,(128,128,3))
        self.assertTrue(np.array_equal(a,render(p,'circle red left light + square blue right light',1)))
        self.assertFalse(np.array_equal(a,render(p,prompt,2)))
        for text in ['circle red left light + square blue left light','circle red left light + square blue right dark','unknown']:
            with self.assertRaises(ValueError):render(p,text)

if __name__=='__main__':unittest.main()
