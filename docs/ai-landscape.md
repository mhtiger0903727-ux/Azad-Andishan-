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

## Local soundtrack and studio v7

Open azad-film-v7.html for the self-contained studio. The site's ai/film.html accepts the private azad-models-v7.json from the archive using a local file picker. It does not send its contents over the network. The file format check does not authenticate its origin. Use the private owner copy. The renderer and sound generation run locally. Neither the standalone HTML nor the model JSON is intended for public Git. The site source is generated by the pack script and checked for parity in CI.

For music the app fits 84 note transitions from 12 original short phrases, samples a melody with a seeded first-order Markov chain and synthesizes accompanying chords. Wind, water and rain are filtered synthetic sounds. The movie recorder loops a 16-second mono bed. Set both levels to zero for silent video. Listening previews the loop. The music panel also offers a local WAV export independent of the remote service. This does not train a singing voice, separate stems or clone a performer. The audio panel uses windowed grains to shift the whole mix at constant buffer length. Pitch is approximate and can produce artifacts.

For the three-scene CLI demo use the v6 video command with the same prompts, then run in the extracted ZIP:
```
node training/landscape-sound.cjs . 4 "غروب ابری با جنگل" "روز بارانی با جنگل" "شب برفی با ماه" > soundtrack.wav
ffmpeg -i sample.mp4 -i soundtrack.wav -c:v copy -c:a aac -movflags +faststart film.mp4
```
The standalone sound script holds up to 300 seconds in memory. Browser recording duration remains device-dependent.

The optional low and high vocal parts synthesize only sustained vowels from harmonic bands. No lyrics or identities are imitated. The browser search panel can rank selected UTF-8 text files locally, with source names and line numbers. It uses term frequency and inverse document frequency. It does not crawl the public web. The standalone film page also offers the two synthetic vocal timbres.

The site file picker optionally saves only the validated model JSON in same-origin local storage under azad.landscape.v7. This is off by default. Storage is unencrypted and accessible to other scripts on that origin. Use only a private browser profile. Removing the saved copy preserves the current session and other tabs until closed. Clearing site data or browser eviction can require reimport. A failed write leaves temporary operation available. No prompts, media or credentials are saved by this option.

For phones, download azad-model.zip and select the ZIP directly in the film page. The packer writes a single uncompressed azad-models-v7.json member. The local reader checks framing, size and CRC before parsing. It does not unpack files to disk, support general ZIP archives or authenticate the source. Keep using the original JSON if already saved.

## Local storyboards and soundtracks

The public film page offers a file-free option. It trains the small Persian word classifier on the device using the shared examples in training/landscape-words.js and draws procedural geometry. Importing the owner's private landscape model enables learned shapes instead. The language research checkpoint is separate and cannot be loaded by this page.

In the video controls, open «فیلم چندصحنه‌ای» and enable «اجرای فهرست صحنه‌ها». Each line specifies seconds and a Persian description. For example

```
۵ | روز بارانی با جنگل
۴ | غروب ابری با جنگل
۶ | شب مهتابی
```

A sequence contains up to eight shots. The total duration replaces the single-shot time field. Manual-stop mode repeats the sequence. Keep the tab visible and download all parts before leaving. Parts longer than a minute are split for separate downloads. Memory and codec support vary by device.

A local audio file replaces the generated score. Nature ambience follows the weather and has a separate level. The optional gallery auto-save includes the mixed sound in the video. The original audio file stays local. A long song must fit in device memory when decoded.

The mobile browser test checks day-to-night luminance change and the frequency of a supplied 523 Hz tone in the exported movie.
