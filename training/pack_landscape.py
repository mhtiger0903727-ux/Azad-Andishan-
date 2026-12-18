from pathlib import Path
import sys,json,hashlib,zipfile
from PIL import Image
p=Path(sys.argv[1])
root=Path(__file__).parent
sheet=Image.new('RGB',(1824,818),'#faf4eb')
for i in range(6):
    im=Image.frombytes('RGBA',(600,400),(p/f'{i}.rgba').read_bytes())
    sheet.paste(im,(6+i%3*606,6+i//3*406))
sheet.save(p/'azad-weather-v5.png')
raw=(p/'weights.json').read_bytes()
if hashlib.sha256(raw).hexdigest()!=json.loads((p/'landscape-report.json').read_text())['weights_sha256']:
    raise ValueError('Weight checksum mismatch')
html=(root/'landscape.html').read_text().replace('__ENGINE__',(root/'landscape.js').read_text()).replace('__NET__',json.dumps(json.loads(raw),allow_nan=False).replace('<','\\u003c'))
html=html.replace('__MOTION__',(root/'landscape-motion.js').read_text()).replace('__RECORD__',(root/'landscape-record.js').read_text())
language=json.loads((p/'persian.json').read_text())
html=html.replace('__PARSER__',(root/'landscape-fa.js').read_text()).replace('__LANGUAGE__',json.dumps(language,allow_nan=False))
(p/'azad-film-v6.html').write_text(html)
with zipfile.ZipFile(p/'azad-film-v6.zip','w',zipfile.ZIP_DEFLATED) as z:
    for name in ['persian.json','weights.json','landscape-report.json','azad-weather-v5.png','azad-film-v6.html']:
        z.write(p/name,name)
    for name in ['landscape-motion.js','landscape-video.cjs','landscape-record.js','landscape-fa.js','landscape-train.cjs','landscape.py','landscape.js','landscape.html','pack_landscape.py']:
        z.write(root/name,'training/'+name)
    z.write(root.parent/'tests/landscape.cjs','tests/landscape.cjs')
    z.write(root.parent/'tests/landscape-fa.cjs','tests/landscape-fa.cjs')
    z.write(root.parent/'tests/landscape-weather.cjs','tests/landscape-weather.cjs')
    z.write(root.parent/'tests/landscape-motion.cjs','tests/landscape-motion.cjs')
    z.write(root.parent/'docs/ai-landscape.md' if (root.parent/'docs/ai-landscape.md').exists() else root.parent/'README.md','README.md')
