# Offline landscape experiment

Run from the repository root with Python 3.12, NumPy, Pillow and Node.
```
OPENBLAS_NUM_THREADS=1 python training/landscape.py private-run
node tests/landscape.cjs private-run
node training/landscape-train.cjs private-run
node tests/landscape-fa.cjs private-run
node tests/landscape-weather.cjs private-run
python training/pack_landscape.py private-run
```
Open the generated HTML offline. Keep the output directory private because the page embeds the checkpoint. No site flags change.

The randomly initialized coordinate network learns four synthetic mountain profiles, a pine and a disc. Evaluation uses the same analytical definitions on a fixed grid of 256 by 160 points per class. The pine score informed a second design with vertical periodic features, so the grid is a development diagnostic. The score order in the report is ridges 0 through 3, pine, disc. No full scenes are used for training. The renderer arranges learned masks with programmed gradients, lighting, reflection, textures and placement. It exports 600 by 400 illustrated landscapes in three palettes. No general text encoder, photographic training or external model is involved. Node checks repeatability and toggles for six layouts. The browser test checks offline operation at mobile width and a PNG download.

## Persian prompt experiment v4

The offline HTML bundles the existing visual network plus a new softmax classifier initialized with seeded random weights. It trains locally on 41 synthetic word/polarity examples using 613 character and polarity features. A controlled vocabulary and handwritten rules normalize Persian spelling, segment phrases, detect local negation and resolve moon/sun and conflicting settings. The classifier assigns seven categories. Defaults are sunset, visible trees and a visible disc. A moon request implies night unless the context specifies otherwise. Unsupported input can be rejected without repainting. Conjunction and negation scope remain limited.

Tests cover 48 templated combinations, spelling and polarity checks and rejection cases. These authored examples share vocabulary with the training set and are regression tests only. No broad language or image quality score is implied. The scene remains a mountain lake. Open azad-landscape-fa-v5.html locally. No public activation or connection to an outside model is required.

## Weather and forest v5

The updated Persian softmax model trains from seeded random weights on 63 word and polarity examples with 836 features and 15 categories. It reuses the v3 visual checkpoint. Cloud noise, rain streaks, snow, ice shading and tree placement are procedural. The forest uses the existing learned pine mask. Rain and snow select clouds and default to hiding the sun or moon on text input. Manual controls keep the current disc choice. Mixed precipitation and precipitation without clouds are unsupported. The scene remains a 600 by 400 illustration.

Run the commands above in order. The weather tests replace the six development samples in the output directory before packaging. The offline demo embeds both models. No site flags change. Tests cover 18 new template combinations, five conflict cases, pixel differences and repeatability. Results apply only to this grammar and generator.

## Local motion export v6

Open azad-film-v6.html in a browser with canvas recording and MediaRecorder support. Choose the scene, enter a positive whole number of seconds and record in the foreground. Hiding the page ends recording early. Save the last silent clip before recording another. Browser recording runs in real time, prefers WebM and falls back to MP4 if supported. Memory, device speed, codecs and storage constrain duration and frame rate. No fixed application duration cap is set. The HTML embeds the private v3 visual and v5 language weights. Motion uses programmed cloud drift, water ripples and particle trajectories. No video model was trained.

For offline reproducible silent MP4 export with Node and FFmpeg, run from the extracted archive root (or replace the first dot argument with the model directory):
```
node training/landscape-video.cjs . 4 "غروب ابری با جنگل" "روز بارانی با جنگل" "شب برفی با ماه" | ffmpeg -f rawvideo -pix_fmt rgba -s 600x400 -r 24 -i - -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart sample.mp4
```
Seconds apply per prompt. The command streams frames and produces a 12-second video for this example. The local browser app and CLI are separate from the public site.
