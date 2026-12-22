// Grounded implications in the current chat only. No code evaluation or external calls.
const Inference=(()=>{
 const action=typeof module==='undefined'?DialogueAction:require('./dialogue-action')
 const clean=s=>s.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065fـ]/g,'').replace(/[‌\s]+/g,' ').trim().replace(/[؟?!،.]+$/,'').trim()
 const result=(text,choices=[])=>({text,choices,options:[]})
 const literal=s=>{
  let text=clean(s).replace(/^آیا /,'').replace(/ (باشد|باشه|هست|است)$/,'').replace(/ (نباشد|نباشه)$/,' نیست').replace(/ ندارد$/,' دارد نیست')
  text=text.replace(/ (می شه|میشه|بشه|بشود)$/, ' می شود').replace(/ (نمی شه|نمیشه|نشه|نشود)$/,' نمی شود')
  const negative=/ (نیست|نشد|نمی شود)$/.test(text)
  const name=text.replace(/ نیست$/,'').replace(/ نشد$/,' شد').replace(/ نمی شود$/,' می شود')
  if(!name||name.length>100||/^(اگر|اگه|هر |هیچ |شاید |احتمال|نه |همه )| یا | مگر | به شرط | و | نباید | باید |[؟?]/.test(name))throw Error('هر شرط رو ساده بنویس. مثلاً «اگر هوا صاف باشد، آسمان روشن است».')
  return {name,negative}
 }
 const key=p=>(p.negative?'-':'+')+p.name
 const flip=p=>({...p,negative:!p.negative})
 function parse(text){
  // Keep the source index of every universal rule when grounding a named subject.
  const all=text.match(/^(همه|تمام|هر) ([آ-ی]+)(?: ها)? (.+) (هستند|اند|است|دارد|دارند|ندارند|ندارد|نیستند|نیست)$/)
  if(all){
   const [,quant,noun,attribute,verb]=all
   const category=quant==='هر'||text.startsWith(quant+' '+noun+' ها ')?noun:noun.replace(/گان$|ها$|ان$/,suffix=>suffix==='گان'?'ه':'')
   const prop=attribute+(/دار/.test(verb)?' دارد':'')
   const rule={category,prop,negative:/^ن/.test(verb)}
   literal(category);literal(prop)
   return {text,rule,needs:[],fact:{name:text,negative:false}}
  }

  const match=text.match(/^(?:اگر|اگه) (.+?)(?:[،,]\s*(?:پس |آنگاه )?| (?:پس|آنگاه|اون وقت) )(.+)$/)
  if(!match)return {needs:[],fact:literal(text),text}
  const needs=match[1].split(/ و /).map(literal)
  if(needs.length>4)throw Error('تا چهار شرط رو با «و» کنار هم بنویس.')
  return {needs,fact:literal(match[2]),text}
 }
 function solve(input,goal){
  const rows=[]
  const subjects=new Set(input.filter(r=>!r.rule).map(r=>r.fact.name.split(' ')[0]))
  input.forEach((row,index)=>{
   if(!row.rule){rows.push({...row,index});return}
   const {category,prop,negative}=row.rule
   for(const who of subjects)rows.push({index,needs:[{name:who+' '+category,negative:false}],fact:{name:who+' '+prop,negative}})
  })

  const known=new Map()
  for(let pass=0;pass<=rows.length;pass++){
   let added=false
   rows.forEach(({needs,fact},i)=>{
    if(known.has(key(fact))||!needs.every(p=>known.has(key(p))))return
    const proof=new Set()
    for(const p of needs)for(const j of known.get(key(p)))proof.add(j)
    proof.add(rows[i].index);known.set(key(fact),proof);added=true
   })
   if(!added)break
  }
  const cite=proof=>[...proof].map(i=>'['+(i+1).toLocaleString('fa-IR')+'] '+input[i].text).join('\n')
  for(const {fact} of rows){
   if(known.has(key(fact))&&known.has(key(flip(fact)))){
    const proof=new Set([...known.get(key(fact)),...known.get(key(flip(fact)))])
    return {state:'conflict',answer:'فرض‌ها دربارهٔ «'+fact.name+'» با هم تناقض دارن. اول یکی رو اصلاح کن.',proof: cite(proof)}
   }
  }
  if(!goal)return {state:'ready',answer:'فرض‌ها رو گرفتم. حالا سؤالت رو بپرس.',proof: cite(input.keys())}
  for(const [p,yes] of [[goal,true],[flip(goal),false]]){
   const proof=known.get(key(p))
   if(proof)return {state:yes?'yes':'no',answer:yes?'بله، از این فرض‌ها می‌شه نتیجه گرفت.':'نه، خلافش از این فرض‌ها نتیجه می‌شه.',proof: cite(proof)}
  }
  const visited=new Set(),reasons=[]
  function missing(p){
   const k=key(p)
   if(known.has(k)||visited.has(k))return
   visited.add(k)
   const rules=rows.filter(r=>key(r.fact)===k)
   for(const rule of rules){
    const unmet=rule.needs.filter(t=>!known.has(key(t)))
    const desc=unmet.map(t=>t.name+(t.negative?' (منفی)':'')).join(' و ')
    reasons.push('برای «'+p.name+'» هنوز «'+desc+'» ثابت نشده.')
    unmet.forEach(missing)
   }
  }
  missing(goal)
  return {state:'unknown',answer:'با این اطلاعات نمی‌شه قطعی جواب داد.',proof:reasons.join('\n')||'برای این سؤال، نه خودش و نه خلافش از فرض‌ها به دست نمیاد.'}
 }
 function session(){
  let rows=[],goal=null,history=[],last=null
  function reset(){rows=[];goal=last=null;history=[]}
  function reply(r,lead=''){
   last=r
   const choices=r.state==='ready'?['مرور فرض‌ها']:['از کجا فهمیدی؟','مرور فرض‌ها']
   if(history.length)choices.push('برگرد به قبل')
   return result(lead+r.answer+(r.state==='ready'?'':'\n'+r.proof),choices)
  }
  function turn(input){
   const q=clean(input)
   if(/^(لغو|از اول|بی خیال|فرض ها رو پاک کن|همه چی رو فراموش کن)$/.test(q)){reset();return null}
   const start=/^(?:استدلال|مسئله|فرض ها|فرض کن)\s*[:：]/.test(q)||/^(?:اگر|اگه) .+[.؛\n].+[؟?]$/.test(input)
   if(!rows.length&&!start)return null
   try{
    if(!start){
     if(/^(متن|خلاصه کن|داستان|یاد بگیر|جستجو در متن)[:：]/.test(q)){reset();return null}
     const update=q.match(/^(اصلاح|اضافه کن|فرض تازه|اگر به جاش|فرض موقت|اگه به جاش)\s*[:：]\s*(.+)$/)
     if(update){
      const next=parse(update[2]),temp=/موقت|جاش/.test(update[1])
      let draft=rows.slice()
      if(temp||update[1]==='اصلاح')draft=draft.filter(r=>Boolean(r.needs.length)!==Boolean(next.needs.length)||r.fact.name!==next.fact.name)
      if(draft.length>=32)return result('این مسئله ۳۲ فرض داره. برای شروع دوباره بگو «از اول».')
      draft.push(next)
      const r=solve(draft,goal)
      if(temp)return result('فقط با فرض موقت\n'+r.answer+'\n'+r.proof,['نتیجه اصلی'])
      history.push(rows);if(history.length>8)history.shift()
      rows=draft;return reply(r)
     }
     if(q==='نتیجه اصلی')return reply(solve(rows,goal))
     const command=/(?:^| )(?:نیست|است|باشد|هست)$/.test(q)?null:action(q)
     if(command==='recall')return result(rows.map((r,i)=>(i+1).toLocaleString('fa-IR')+' · '+r.text).join('\n'),['نتیجه اصلی'])
     if(command==='undo'){
      if(!history.length)return result('تغییر قبلی نداریم.')
      rows=history.pop();return reply(solve(rows,goal))
     }
     if(command==='explain'||command==='missing')return result(last.proof,['مرور فرض‌ها'])
     if(!/^آیا |^سؤال[:：]|^سوال[:：]/.test(q)){
      if(!/[؟?]$/.test(input)||/ و | یا |^اگر |^اگه /.test(q))return null
      const name=literal(q).name
      if(!rows.some(r=>r.fact.name===name||r.needs.some(t=>t.name===name)))return null
     }
     const next=literal(q.replace(/^س[ؤو]ال[:：]\s*/,''));goal=next
     return reply(solve(rows,goal))
    }
    const parts=input.replace(/^[^:：\n]{1,15}[:：]/,'').split(/\n|[؛;]|[.](?:\s+|$)/).map(s=>s.trim()).filter(Boolean)
    const ask=parts.length&&(/^[آا]یا /.test(parts.at(-1))||/[؟?]$/.test(parts.at(-1)))?literal(parts.pop()):null
    if(parts.some(x=>/[؟?]/.test(x)))return result('سؤال رو بعد از فرض‌ها در آخرین جمله بنویس.')
    if(!parts.length||parts.length>32)return result('بین یک و ۳۲ جملهٔ کوتاه رو با نقطه جدا کن.')
    const prepared=parts.map(s=>parse(clean(s)))
    reset();rows=prepared;goal=ask
    return reply(solve(rows,goal))
   }catch(e){return result(e.message)}
  }
  return {turn,reset}
 }
 return {session}
})()
if(typeof module!=='undefined')module.exports=Inference
