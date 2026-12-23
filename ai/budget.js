// Arithmetic over explicit amounts, kept only for the current conversation.
const Budget=(()=>{
 const local=typeof module!=='undefined'
 const reader=local?require('./reader'):AzadReader
 const brief=local?require('./brief'):CreativeBrief
 const fa=v=>v.toLocaleString('fa-IR')
 const answer=(text,choices=[])=>({text,choices,options:[]})
 const sample='بودجه: ۲ میلیون تومان. ضبط ۸۰۰ هزار تومان. کاور ۳۵۰ هزار تومان. چقدر می‌مونه؟'
 function fail(reason){throw Error(reason)}
 function parse(line){
  const text=brief.normalize(line.replace(/رفت و آمد/g,'رفتوآمد').replace(/(\d),(?=\d{3}(?:,|\D|$))/g,'$1٬'))
  if(/پس گرفتم|قرض|ندادم|نگرفتم|درآمد|واریز|برگشت|نخریدم|نداشتم|حدود|تقریب|نمی|نشد|ندادم|نکردم|نبود|نیست|ندارم|نخریدم|تخفیف|منهای|درصد|شاید|کمتر|بیشتر|[٪%+−-]| یا | و /.test(text))fail('مبلغ دقیق هر مورد رو جدا بنویس.')
  const pair=text.match(/^(.+?)\s+(?:هر کدام|هر کدوم|هر عدد|دونه ای|دانه ای)\s+(.+)$/)
  let count=1n,label,price=text
  if(pair){
   const qty=pair[1].match(/^(\d+) (?:تا |عدد )?([^\d]+)$/)
   if(!qty||qty[1].length>6||BigInt(qty[1])===0n)fail('تعداد رو قبل از اسم مورد بنویس.')
   count=BigInt(qty[1]);label=qty[2];price=pair[2]
  }
  const amount=reader.quantities([{sentence:price}])?.[0]
  if(!amount||!['تومان','ریال','دلار'].includes(amount.unit)||amount.value%1000000n)fail('هر مبلغ رو با واحد کامل بنویس. مثلاً «ضبط ۱٫۵ میلیون تومان».')
  if((price.match(/تومان|تومن|دلار|ریال/g)||[]).length!==1)fail('واحد پول رو فقط یک بار بنویس.')
  const rest=price.replace(/\d[\d.,٫٬]*\s*(?:هزار|میلیون|میلیارد)?\s*(?:تومان|تومن|ریال|دلار)/,' ').replace(/\s+/g,' ').trim()
  const name=rest.replace(/^(?:خرج کردم|هزینه کردم|پرداخت کردم)$/,'').replace(/^(?:برای |واسه |بابت |خرج |هزینه |پول |قیمت )/,'').replace(/(?: رو)?(?: هزینه کردم| خرج کردم| پرداخت کردم| دادم| خریدم| شد| بود| است| بودش)$/,'').replace(/^(?:خرج کردم|دادم|خریدم|پرداخت کردم)$/,'').trim()
  if(pair&&name)fail('قیمت هر واحد رو بعد از تعداد و اسم بنویس.')
  label=(label||name).replace(/[:：]$/,'').trim()
  label=label.replace('رفتوآمد','رفت و آمد')
  if(label.length>45||/\d|تومان|تومن|ریال|دلار/.test(label))fail('اسم هر هزینه رو کوتاه و جدا بنویس.')
  const unitPrice=amount.value/1000000n
  return {label,count,unitPrice,value:count*unitPrice,unit:amount.unit}
 }
 function session(){
  let state=null,history=[]
  function reset(){state=null;history=[]}
  function show(s,preview=false){
   const sum=s.rows.reduce((a,b)=>a+b.value,0n),left=s.limit-sum
   const rows=s.rows.map(r=>r.label+' · '+(r.count>1n?fa(r.count)+' × '+fa(r.unitPrice)+' = ':'')+fa(r.value))
   const line=left<0n?fa(-left)+' '+s.unit+' کم میاری.':left===0n?'بودجه دقیقاً تموم می‌شه.':fa(left)+' '+s.unit+' می‌مونه.'
   const choices=['ریز هزینه‌ها','راهنمای بودجه']
   if(history.length)choices.push('برگرد به بودجه قبلی')
   return answer((preview?'با این فرض موقت، ':'')+line+'\nبودجه '+fa(s.limit)+' · جمع هزینه‌ها '+fa(sum)+' '+s.unit+'\n'+rows.join('\n'),choices)
  }
  function turn(raw){
   const q=raw.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/‌/g,' ').replace(/[؟?!،. ]+$/,'').trim().replace(/^(?:اگه|اگر) (.+(?:تومان|تومن|دلار|ریال)) (?:بشه|باشه|شود)(?: چی)?$/,'فرض موقت: $1')
   if(/^(از اول|بودجه رو پاک کن|همه چی رو فراموش کن)$/.test(q)){reset();return q.startsWith('بودجه')?answer('بودجهٔ این گفت‌وگو پاک شد.'):null}
   if(q==='راهنمای بودجه')return answer('مثلاً بنویس «'+sample+'»\nبعدش می‌تونی بگی «اضافه کن: رفت‌وآمد ۱۰۰ هزار تومان»، «اصلاح: ضبط ۷۰۰ هزار تومان»، «فرض موقت: کاور ۴۰۰ هزار تومان» یا «حذف: ضبط».')
   const start=/^(?:بودجه(?: ام| م)?(?:[:： ]|$)|[^.،\n]{1,50}(?:تومن|تومان|ریال|دلار) (?:دارم|داشتم|بودجه دارم|بودجه داشتم))/.test(q)
   if(!start&&!state)return null
   if(!start&&/^(?:مسئله|استدلال|متن|فرض ها)[:：]/.test(q)){reset();return null}
   if(q.length>1800)return start?answer('بودجه رو کوتاه‌تر بنویس.'):null
   try{
    const parts=q.replace(/(دارم|داشتم|دادم|خریدم|خرج کردم|تومان|تومن|ریال|دلار) و (?=[^،.]{0,45}(?:تومان|تومن|ریال|دلار))/g,'$1، ').split(/\n+|[؛،]|[.]\s+|(?<=\D),\s+/).map(x=>x.trim()).filter(Boolean)
    if(/^(?:چقدر|چقد|چند|جمع|روی هم|پولم کافیه|کافیه|کم میارم)/.test(parts.at(-1))&&!/\d/.test(parts.at(-1)))parts.pop()
    let draft,preview=false
    if(start){
     const first=parts.shift().replace(/^بودجه(?: ام| م)?[:： ]+/, '').replace(/ (?:بودجه )?(?:دارم|داشتم|هست|است)$/,'')
     const cash=parse(first)
     if(cash.label||cash.count!==1n)fail('مبلغ بودجه رو از هزینه‌ها جدا کن.')
     draft={limit:cash.value,unit:cash.unit,rows:[]}
    }else{
     if(/^(ریز هزینه ها|جمع هزینه ها|چقدر مونده|چقدر می مونه|چقدر میمونه|چقدر خرج کردم|نتیجه بودجه)$/.test(q))return show(state)
     if(q==='برگرد به بودجه قبلی'){if(history.length)state=history.pop();return show(state)}
     if(!/^(اصلاح|اضافه کن|فرض موقت|حذف)[:：]/.test(q))return null
     draft={...state,rows:state.rows.slice()}
     preview=q.startsWith('فرض موقت')
    }
    if(!start&&parts.length!==1)fail('هر تغییر رو در یک پیام بفرست.')
    if(parts.length>20)fail('تا ۲۰ هزینه رو در یک بودجه بنویس.')
    for(const part of parts){
     const [,op,body]=part.match(/^(?:(اصلاح|اضافه کن|فرض موقت|حذف)[:：]\s*)?(.+)$/)
     if(start&&op)fail('برای بودجهٔ جدید، هزینه‌ها رو بدون فرمان تغییر بنویس.')
     if(op==='حذف'){
      const i=draft.rows.findIndex(r=>r.label===body)
      if(i<0)fail('این اسم توی هزینه‌ها نیست.')
      draft.rows.splice(i,1);continue
     }
     const r=parse(body)
     if(r.unit!==draft.unit)fail('واحد بودجه و همهٔ هزینه‌ها باید یکی باشه.')
     if(!r.label)r.label='هزینه '+fa(draft.rows.length+1)
     if(r.label==='بودجه'){if(!op||op==='اضافه کن')fail('مبلغ بودجه تکرار شده.');draft.limit=r.value;continue}
     const index=draft.rows.findIndex(x=>x.label===r.label)
     if((op==='اصلاح'||op==='فرض موقت')&&index<0)fail('این اسم رو توی هزینه‌ها پیدا نکردم.')
     if(index>=0){
      if(op!=='اصلاح'&&op!=='فرض موقت')fail('این هزینه تکراریه. برای تغییرش از «اصلاح:» استفاده کن.')
      draft.rows[index]=r
     }else draft.rows.push(r)
    }
    if(draft.rows.length>20)fail('ظرفیت این بودجه ۲۰ مورده.')
    if(!preview){
     if(start)history=[]
     else{history.push(state);if(history.length>8)history.shift()}
     state=draft
    }
    return show(draft,preview)
   }catch(e){return answer((/[آ-ی]/.test(e.message)?e.message:'مبلغ‌ها رو جداگانه وارد کن.')+(state?' بودجهٔ قبلی تغییر نکرد.':''),['راهنمای بودجه'])}
  }
  return {turn,reset,hasData:()=>!!state}
 }
 return {session}
})()
if(typeof module!=='undefined')module.exports=Budget
