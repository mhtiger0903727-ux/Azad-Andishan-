// Train a small local intent classifier from original phrases. Arithmetic and evidence rules are explicit.
const AzadReason=(()=>{
 const names=['بررسی','جمع','اختلاف','میانگین','مقایسه']
 const forms=[
  ['بررسی','بررسی کن','درستی','تایید','صحت','راستی آزمایی','تطبیق','یکسان بودن','verify','check'],
  ['جمع','مجموع','روی هم','روی هم رفته','در مجموع','جمع کل','حاصل جمع','جمع بزن','sum','total'],
  ['اختلاف','فرق','فاصله','تفاوت','قدر مطلق اختلاف','اختلاف عددی','تفاضل مطلق','difference','gap'],
  ['میانگین','معدل','متوسط','میانگین حسابی','حد متوسط','average','mean'],
  ['مقایسه','مقایسه کن','بیشتر','کمتر','بزرگتر','کوچکتر','بالاتر','پایینتر','compare','larger','smaller']
 ]
 const clean=s=>s.normalize('NFKC').toLowerCase().replace(/ك/g,'ک').replace(/[ىي]/g,'ی').replace(/[آأإ]/g,'ا')
 .replace(/[\u064b-\u065fـ]/g,'').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
 .replace(/[\s\u200c]+/g,' ').trim()
 const filler=new Set(clean('لطفا خواهش میکنم می کنم عدد مقدار این دو را رو و با هم از برای بین چقدر چند چندتا است هست میشه میشود چنده حساب کن بگو بده نشان بدید بگیر به دست بیار کدام یا کدوم اعداد در من میخوام میخواهم برام بر اساس منابع ها چقدره کدامیک and the of please calculate what is').split(' '))
 const cues=new Map()
 forms.forEach((list,k)=>list.forEach(s=>clean(s).split(' ').forEach(w=>{if(!filler.has(w))cues.set(w,k)})))
 function features(s){
  const words=clean(s).split(' ').filter(w=>!filler.has(w))
  const f=new Map()
  for(const word of words){
   const w='^'+word+'$'
   f.set(w,2)
   for(let n=2;n<=4;n++)for(let i=0;i+n<=w.length;i++)f.set(w.slice(i,i+n),1)
  }
  return f
 }
 let seed=137
 const weights=new Map(),rows=[]
 forms.forEach((list,k)=>list.forEach(s=>{
  const x=features(s)
  if(!x.size)throw Error('Empty example')
  for(const key of x.keys())if(!weights.has(key))weights.set(key,names.map(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5)*.01))
  rows.push([x,k])
 }))
 function predict(x){
  const logits=names.map(()=>0)
  for(const [key,v] of x)weights.get(key)?.forEach((w,i)=>logits[i]+=w*v)
  const p=logits.map(t=>Math.exp(t-Math.max(...logits))),sum=p.reduce((a,b)=>a+b)
  return p.map(t=>t/sum)
 }
 for(let epoch=0;epoch<80;epoch++)for(const [x,k] of rows){
  const p=predict(x)
  for(const [key,v] of x)for(let i=0;i<names.length;i++)weights.get(key)[i]+=.045*v*(+(i===k)-p[i])
 }
 function parseFacts(raw){
  if(typeof raw!=='string'||raw.length>12000)throw Error('متن منابع باید حداکثر ۱۲ هزار نویسه باشد.')
  const facts=[]
  raw.split(/\r?\n/).forEach((line,i)=>{
   if(!line.trim())return
   const parts=line.split('|').map(s=>s.trim())
   const [source,key,num]=parts.map(clean)
   const number=num?.replace(/−/g,'-')
   if(parts.length!==3||!source||source.length>80||!key||key.length>60||!/^[\p{L}\p{N} _-]+$/u.test(key)||!/^[-+]?\d{1,12}$/.test(number))
    throw Error('خط '+(i+1)+' را به شکل «منبع | عنوان | عدد صحیح» بنویس.')
   facts.push({source,key,value:Number(number),line:i+1,text:line})
  })
  if(facts.length>100)throw Error('حداکثر ۱۰۰ ردیف وارد کن.')
  return facts
 }
 function run(question,raw){
  if(!question||question.length>300)throw Error('یک سؤال کوتاه وارد کن.')
  const facts=parseFacts(raw),keys=[]
  let q=clean(question).replace(/[؟?،!,.:]/g,' ')
  const quoted=/«([^«»]+)»|"([^"]+)"/g
  q=q.replace(quoted,(_,a,b)=>{keys.push(clean(a||b));return ' '})
  if(!keys.length){
   const known=[...new Set(facts.map(f=>f.key))].sort((a,b)=>b.length-a.length)
   const tokens=clean(q).split(' ')
   for(let i=0;i<tokens.length;i++){
    const found=known.find(k=>tokens.slice(i,i+k.split(' ').length).join(' ')===k)
    if(found){keys.push(found);tokens.splice(i,found.split(' ').length,'')}
   }
   q=tokens.join(' ')
  }
  q=q.replace(/(بزرگ|کوچک|بیش|کم|بالا|پایین) تر/g,'$1تر').replace(/(بیشتر|کمتر|بزرگتر|کوچکتر)ه/g,'$1')
  const terms=clean(q).split(' ').filter(w=>!filler.has(w))
  const labels=new Set(terms.map(w=>cues.get(w)))
  if(!terms.length||labels.size!==1||labels.has(undefined))throw Error('عملیات روشن نیست. یکی از بررسی، جمع، اختلاف، میانگین یا مقایسه را با عنوان‌ها داخل « » بنویس.')
  const p=predict(features(q)),op=p.indexOf(Math.max(...p))
  if(p[op]<.72||!labels.has(op))throw Error('نوع محاسبه روشن نیست. سؤال را ساده‌تر بنویس.')
  if(keys.length!==(op===0?1:2)||keys.some(k=>!k)||new Set(keys).size!==keys.length)throw Error(op===0?'برای بررسی یک عنوان مشخص کن.':'دو عنوان متفاوت داخل « » بنویس.')
  const matches=facts.filter(f=>keys.includes(f.key))
  const values=keys.map(k=>[...new Set(matches.filter(f=>f.key===k).map(f=>f.value))])
  const result={operation:names[op],keys,matches,value:null}
  const bad=keys.filter((k,i)=>values[i].length>1)
  if(bad.length)return {...result,state:'conflict',text:'اعداد متفاوت برای '+bad.join(' و ')+' ثبت شده‌اند.'}
  const absent=keys.filter((k,i)=>!values[i].length)
  if(absent.length||new Set(matches.map(f=>f.source)).size<2)return {...result,state:'insufficient',text:absent.length?'داده‌ای برای '+absent.join(' و ')+' پیدا نشد.':'دست‌کم دو منبع با نام متفاوت لازم است.'}
  const [[a],[b]=[]]=values
  const value=[a,a+b,Math.abs(a-b),(a+b)/2,a===b?'=':a>b?'>':'<'][op]
  const formula=[String(a),a+' + '+b+' = '+value,'|'+a+' − '+b+'| = '+value,'('+a+' + '+b+') ÷ 2 = '+value,a+' '+value+' '+b][op]
  const smaller=terms.some(w=>['کمتر','کوچکتر','پایینتر','smaller'].includes(w))
  const comparison=a===b?'دو مقدار برابرند.':keys[(a>b)!==smaller?0:1]+(smaller?' کمتر است.':' بیشتر است.')
  return {...result,state:op===0?'consistent':'combined',value,formula,text:op===4?comparison:names[op]+' '+keys.join(' و ')+' برابر با '+value+' است.'}
 }
 return {run,examples:rows.length,features:weights.size}
})()
if(typeof module!=='undefined')module.exports=AzadReason
