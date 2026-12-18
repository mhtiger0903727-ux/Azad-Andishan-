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
html=(root/'landscape.html').read_text().replace('__ENGINE__',(root/'landscape.js').read_text())
html=html.replace('__MOTION__',(root/'landscape-motion.js').read_text()).replace('__RECORD__',(root/'landscape-record.js').read_text())
language=json.loads((p/'persian.json').read_text())
html=html.replace('__PARSER__',(root/'landscape-fa.js').read_text())
html=html.replace('__SOUND__',(root.parent/'ai/sound.js').read_text())
bundle=json.dumps(dict(weights=json.loads(raw),language=language),allow_nan=False)
(p/'azad-models-v7.json').write_text(bundle)
standalone=html.replace('__LANGUAGE__',json.dumps(language,allow_nan=False)).replace('__NET__',raw.decode())
(p/'azad-film-v7.html').write_text(standalone)
loader="""
const picker=el('models');
picker.onchange=async()=>{
 const file=picker.files[0];if(!file)return;
 try{
  if(file.size>1000000)throw Error();
  const data=JSON.parse(await file.text());
  const sizes=[[21,48],[48],[48,32],[32],[32,1],[1]];
  function valid(a,d){return d.length?Array.isArray(a)&&a.length===d[0]&&a.every(x=>valid(x,d.slice(1))):Number.isFinite(a)}
  if(data.weights.length!==6||!sizes.every((s,i)=>valid(data.weights[i],s))||
     !Array.isArray(data.language.vocab)||!data.language.vocab.every(x=>typeof x==='string')||
     !Object.values(data.language.w).every(a=>valid(a,[15])))throw Error();
  model=landscapeModel(data.weights);language=data.language;
  paint();el('new').disabled=false;el('apply').disabled=false;unlockMovie();
  el('modelBox').hidden=true
 }catch{picker.value='';statusLine.textContent='فایل مدل معتبر نیست.'}
};
"""
site=html.split('setTimeout(()=>{try{model=landscapeModel')[0].replace('const language=__LANGUAGE__;','let language;').replace('<h1>', '<div id="modelBox"><label>فایل خصوصی azad-models-v7.json را انتخاب کن. پردازش روی دستگاه انجام می‌شود.<input type="file" id="models" accept=".json" style="max-width:100%"></label></div><h1>').replace('در حال آماده‌سازی مدل روی دستگاه…','منتظر انتخاب فایل مدل').replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="robots" content="noindex">')
assert '__NET__' not in site and '__LANGUAGE__' not in site
(p/'film.html').write_text(site+loader+'</script></html>')

with zipfile.ZipFile(p/'azad-film-v7.zip','w',zipfile.ZIP_DEFLATED) as z:
    for name in ['azad-models-v7.json','persian.json','weights.json','landscape-report.json','azad-weather-v5.png','azad-film-v7.html']:
        z.write(p/name,name)
    for name in ['landscape-sound.cjs','landscape-motion.js','landscape-video.cjs','landscape-record.js','landscape-fa.js','landscape-train.cjs','landscape.py','landscape.js','landscape.html','pack_landscape.py']:
        z.write(root/name,'training/'+name)
    z.write(root.parent/'tests/landscape.cjs','tests/landscape.cjs')
    z.write(root.parent/'tests/landscape-fa.cjs','tests/landscape-fa.cjs')
    z.write(root.parent/'tests/landscape-weather.cjs','tests/landscape-weather.cjs')
    z.write(root.parent/'tests/landscape-motion.cjs','tests/landscape-motion.cjs')
    z.write(root.parent/'docs/ai-landscape.md' if (root.parent/'docs/ai-landscape.md').exists() else root.parent/'README.md','README.md')
    z.write(root.parent/'ai/sound.js','ai/sound.js')
    z.write(root.parent/'ai/local-search.js','ai/local-search.js')
    z.write(root.parent/'tests/landscape-sound.cjs','tests/landscape-sound.cjs')
