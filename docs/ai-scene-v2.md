# Experimental geometric scenes

With Python 3.12, NumPy and Pillow, run
```
OPENBLAS_NUM_THREADS=1 python training/train_scene.py private-run
python training/pack_scene.py private-run
node tests/ai-scene.test.mjs private-run/azad-studio-v2.html
```
Keep the generated folder private. Opening the bundled HTML runs the network locally with embedded weights. The unbundled template needs packaging first. No remote inference or training services are involved.

This separate 1,985-parameter MLP starts from random weights and predicts shape membership at each pixel using normalized coordinates and four shape codes. Training samples 4,300,800 points from analytical silhouettes. The compositor assigns colors, positions, scales, backgrounds and jitter in three slots at native 128×128. Python also supports plus-separated structured prompts with distinct positions and matching backgrounds.

On 120 fixed two- and three-object scenes the mean per-object intersection over union was 0.99666 across 300 masks, minimum 0.95531. Reference masks use the same four shape definitions and prescribed layout as training and rendering. This tests geometric approximation on new coordinates, excludes general prompt understanding and has a different metric from v1. The JS test uses a mock DOM and pixel buffer. No production authorization or site settings change.
