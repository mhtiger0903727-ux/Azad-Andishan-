# Offline landscape experiment

Run from the repository root with Python 3.12, NumPy, Pillow and Node.
```
OPENBLAS_NUM_THREADS=1 python training/landscape.py private-run
node tests/landscape.cjs private-run
python training/pack_landscape.py private-run
```
Open the generated HTML offline. Keep the output directory private because the page embeds the checkpoint. No site flags change.

The randomly initialized coordinate network learns four synthetic mountain profiles, a pine and a disc. Evaluation uses the same analytical definitions on a fixed grid of 256 by 160 points per class. The pine score informed a second design with vertical periodic features, so the grid is a development diagnostic. The score order in the report is ridges 0 through 3, pine, disc. No full scenes are used for training. The renderer arranges learned masks with programmed gradients, lighting, reflection, textures and placement. It exports 600 by 400 illustrated landscapes in three palettes. No general text encoder, photographic training or external model is involved. Node checks repeatability and toggles for six layouts. The browser test checks offline operation at mobile width and a PNG download.
