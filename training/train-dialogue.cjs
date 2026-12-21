// Original command families. Train a small multiclass averaged perceptron, no network access.
const corpus={
 explain:['چرا','دلیلش چی بود','از کجا فهمیدی','بر چه اساسی','چطور به این نتیجه رسیدی','دلیل بیار','مدرک داری','چرا اینطوریه','چطوری نتیجه گرفتی','استدلالت رو بگو','دلیل این جواب چیه','با دلیل بگو','اثبات کن'],
 recall:['چی گفتم','فرض ها رو بگو','چه چیزهایی میدونی','داده ها رو نشون بده','چی یادت مونده','فرضیات رو فهرست کن','چی بهت دادم','قانون ها چی بودن','اطلاعات مسئله','فرض هام چی بود','مرور فرض ها','چه اطلاعاتی داری'],
 undo:['برگرد به قبل','تغییر آخر رو لغو کن','اصلاح آخر رو برگردون','برگرد عقب','فرض قبلی رو برگردون','آخرین تغییر رو بردار','برش گردون','لغو تغییر','یه قدم برگرد','قبلی رو برگردون'],
 missing:['چه چیزی کمه','چی کم داریم','چه اطلاعاتی لازمه','چی لازمه بدونی','چی باید بگم','چه فرضی کم داریم','چی رو نمیدونی','چی نیاز داری','کدوم شرط مونده','چه چیزی رو باید بدونی'],
 other:['سلام','دلیل بارون چیه','فیلم بساز','آهنگ بساز','ممنون','خوبی','درباره شهر چی میدونی','چی بلدی','یه داستان کوتاه بگو','بریم بعدی','چرا باران میاد','چرا هوا سرده','مثال بزن','چرا ناراحتی','چرا اینجا','کی','دلیل لغو جشن چی بود','ساعت چند','معنی فرض','آهنگ قبلی رو برگردون','خلاصه کن','بیا گپ بزنیم','چه روزی','بیشتر بگو','چی شد','یه چیزی بگو','چه کاری بلدی','آماده است','این متن رو بخون','از کجا اومدی','چرا نمیخونی','چی گفتی']
}
function words(s){
 return [...new Set(s.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ').replace(/[\u064b-\u065f]/g,'').replace(/[؟?!،.]/g,' ').trim().split(/\s+/))]
}
const labels=Object.keys(corpus),vocab=new Map(),samples=[]
for(const [i,k] of labels.entries())for(const text of corpus[k])for(const prefix of ['','داداش ','خب ','میشه ','حالا '])for(const end of ['',' لطفا']){
 const row=words(prefix+text+end).map(w=>{if(!vocab.has(w))vocab.set(w,vocab.size);return vocab.get(w)})
 samples.push([row,i])
}
let seed=53,steps=0
const w=Array.from(vocab,()=>labels.map(()=>0)),avg=w.map(r=>r.slice())
for(let epoch=0;epoch<15;epoch++){
 for(let i=samples.length-1;i;i--){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  const j=seed%(i+1);[samples[i],samples[j]]=[samples[j],samples[i]]
 }
 for(const [row,y] of samples){
  const scores=labels.map((_,k)=>row.reduce((s,j)=>s+w[j][k],0)-(k===y?1:0))
  const p=scores.indexOf(Math.max(...scores))
  if(p!==y)for(const i of row){w[i][y]++;w[i][p]--}
  steps++
  for(let i=0;i<w.length;i++)for(let j=0;j<labels.length;j++)avg[i][j]+=w[i][j]
 }
}
function infer(labels,features){
 const map=new Map(features)
 return text=>{
  const tokens=words(text),known=tokens.filter(t=>map.has(t))
  if(!known.length||known.length<tokens.length*.7)return null
  const scores=labels.map((label,k)=>({label,score:known.reduce((s,t)=>s+map.get(t)[k],0)})).sort((a,b)=>b.score-a.score)
  return scores[0].label==='other'||scores[0].score-scores[1].score<12?null:scores[0].label
 }
}
console.error(samples.length,'variants,',vocab.size,'features,',steps,'updates')
const features=[...vocab].map(([word,i])=>[word,avg[i].map(v=>Math.round(v*32/steps))])
console.log('const DialogueAction=(()=>{'+words.toString()+'\nreturn ('+infer.toString()+')('+JSON.stringify(labels)+','+JSON.stringify(features)+')})()\nif(typeof module!=="undefined")module.exports=DialogueAction')
