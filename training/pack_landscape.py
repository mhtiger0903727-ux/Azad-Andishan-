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
html=html.replace('__CLIP__',(root/'landscape-clip.js').read_text()).replace('__MOTION__',(root/'landscape-motion.js').read_text()).replace('__RECORD__',(root/'landscape-record.js').read_text())
language=json.loads((p/'persian.json').read_text())
html=html.replace('__PARSER__',(root/'landscape-fa.js').read_text())
html=html.replace('__SOUND__',(root.parent/'ai/sound.js').read_text())
bundle=json.dumps(dict(weights=json.loads(raw),language=language),allow_nan=False)
(p/'azad-models-v7.json').write_text(bundle)
with zipfile.ZipFile(p/'azad-model.zip','w',zipfile.ZIP_STORED) as package:
    package.writestr('azad-models-v7.json',bundle)
standalone=html.replace('__LANGUAGE__',json.dumps(language,allow_nan=False)).replace('__NET__',raw.decode())
(p/'azad-film-v7.html').write_text(standalone)
loader="""
const picker=el('models'),storageKey='azad.landscape.v7',cacheNote=el('cacheNote');
function loadModel(raw){
 if(!raw||raw.length>1000000)throw Error();
 const data=JSON.parse(raw);
 const sizes=[[21,48],[48],[48,32],[32],[32,1],[1]];
 function valid(a,d){return d.length?Array.isArray(a)&&a.length===d[0]&&a.every(x=>valid(x,d.slice(1))):Number.isFinite(a)}
 if(!Array.isArray(data.weights)||data.weights.length!==6||!sizes.every((s,i)=>valid(data.weights[i],s))||
    !Array.isArray(data.language.vocab)||!data.language.vocab.length||!data.language.vocab.every(x=>typeof x==='string')||
    !Object.keys(data.language.w).length||!Object.values(data.language.w).every(a=>valid(a,[15])))throw Error();
 const next=landscapeModel(data.weights);
 language=data.language;model=next;
 paint();el('new').disabled=false;el('apply').disabled=false;unlockMovie();
 el('modelBox').hidden=true
}
function cached(){
 cacheNote.textContent='مدل در این مرورگر ذخیره شده است.';
 el('forget').hidden=false
}
el('forget').onclick=()=>{
 try{
  localStorage.removeItem(storageKey);
  el('forget').hidden=true;
  cacheNote.textContent='نسخهٔ ذخیره‌شده پاک شد. تا بستن صفحه می‌توانی از مدل استفاده کنی.'
 }catch{cacheNote.textContent='حذف انجام نشد. تنظیمات ذخیره‌سازی مرورگر را بررسی کن.'}
};
async function modelText(file){
 if(file.size>1000000)throw Error();
 const bytes=new Uint8Array(await file.arrayBuffer());
 const decoder=new TextDecoder('utf-8',{fatal:true});
 if(bytes[0]!==80||bytes[1]!==75)return decoder.decode(bytes);
 // Only accept the single stored member written by this packer. Never extract paths.
 const v=new DataView(bytes.buffer),u16=n=>v.getUint16(n,true),u32=n=>v.getUint32(n,true);
 if(bytes.length<98||u32(0)!==0x04034b50||u16(6)!==0||u16(8)!==0||u16(28)!==0)throw Error();
 const name='azad-models-v7.json',start=30+name.length,end=start+u32(18),footer=bytes.length-22;
 if(u16(26)!==name.length||decoder.decode(bytes.subarray(30,start))!==name||u32(22)!==u32(18)||
    end+46+name.length!==footer||u32(end)!==0x02014b50||u32(footer)!==0x06054b50||
    u16(footer+10)!==1||u32(footer+16)!==end||u32(end+16)!==u32(14))throw Error();
 const payload=bytes.subarray(start,end);
 let crc=-1;
 for(const byte of payload){
  crc^=byte;
  for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 if((~crc>>>0)!==u32(14))throw Error();
 return decoder.decode(payload)
}
picker.onchange=async()=>{
 const file=picker.files[0];if(!file)return;
 picker.disabled=true;el('quickStart').disabled=true;
 try{
  cacheNote.textContent='در حال آماده‌سازی مدل…';
  const raw=await modelText(file);
  loadModel(raw);
  if(el('remember').checked){
   try{localStorage.setItem(storageKey,raw);cached()}
   catch{cacheNote.textContent='مدل اجرا شد، اما مرورگر نتوانست آن را ذخیره کند.'}
  }else cacheNote.textContent='مدل فقط در این صفحه فعال است.'
 }catch{cacheNote.textContent='فایل خوانده نشد. بستهٔ azad-model.zip یا فایل JSON مدل را انتخاب کن.'}
 finally{picker.value='';picker.disabled=false;el('quickStart').disabled=false}
};
try{
 const raw=localStorage.getItem(storageKey);
 if(raw!==null){
  try{loadModel(raw);cached()}
  catch{localStorage.removeItem(storageKey);cacheNote.textContent='نسخهٔ ذخیره‌شده معتبر نبود. فایل را دوباره انتخاب کن.'}
 }
}catch{el('remember').disabled=true;cacheNote.textContent='فقط استفادهٔ موقت در این مرورگر ممکن است.'}
"""
site=html.split('setTimeout(()=>{try{model=landscapeModel')[0].replace('const language=__LANGUAGE__;','let language;').replace('<h1>', '<div id="modelBox"><button id="quickStart">شروع بدون فایل مدل</button><p>برای اجرای مدل خصوصی، فایل azad-model.zip را از پوشهٔ دانلودها انتخاب کن. لازم نیست بازش کنی.</p><label><input id="remember" type="checkbox"> مدل را در این مرورگر نگه دار</label><p>روی دستگاه مشترک این گزینه را خاموش بگذار. فایل روی این دستگاه بدون رمزگذاری ذخیره می‌شود.</p><input aria-label="انتخاب فایل مدل" type="file" id="models" accept=".zip,.json,application/zip,application/x-zip-compressed,application/json" style="max-width:100%"></div><p id="cacheNote" aria-live="polite"></p><button hidden id="forget">حذف مدل از مرورگر</button><h1>').replace('در حال آماده‌سازی مدل روی دستگاه…','منتظر انتخاب فایل مدل').replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="robots" content="noindex">')
assert '__NET__' not in site and '__LANGUAGE__' not in site
(p/'film.html').write_text(site+loader+(root/'landscape-words.js').read_text()+(root/'landscape-lite.js').read_text()+'</script></html>')

with zipfile.ZipFile(p/'azad-film-v7.zip','w',zipfile.ZIP_DEFLATED) as z:
    for name in ['azad-models-v7.json','persian.json','weights.json','landscape-report.json','azad-weather-v5.png','azad-film-v7.html']:
        z.write(p/name,name)
    for name in ['landscape-sound.cjs','landscape-motion.js','landscape-video.cjs','landscape-record.js','landscape-clip.js','landscape-fa.js','landscape-train.cjs','landscape-words.js','landscape-lite.js','landscape.py','landscape.js','landscape.html','pack_landscape.py']:
        z.write(root/name,'training/'+name)
    z.write(root.parent/'tests/landscape.cjs','tests/landscape.cjs')
    z.write(root.parent/'tests/landscape-fa.cjs','tests/landscape-fa.cjs')
    z.write(root.parent/'tests/landscape-weather.cjs','tests/landscape-weather.cjs')
    z.write(root.parent/'tests/landscape-motion.cjs','tests/landscape-motion.cjs')
    z.write(root.parent/'docs/ai-landscape.md' if (root.parent/'docs/ai-landscape.md').exists() else root.parent/'README.md','README.md')
    z.write(root.parent/'ai/sound.js','ai/sound.js')
    z.write(root.parent/'ai/local-search.js','ai/local-search.js')
    z.write(root.parent/'tests/landscape-sound.cjs','tests/landscape-sound.cjs')
