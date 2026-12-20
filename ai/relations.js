// Local, session-only comparisons. Each directed edge goes from more to less.
const AzadRelations=(()=>{
 const axes=[['بلندتر','کوتاهتر'],['بزرگتر','کوچکتر'],['سنگینتر','سبکتر'],['گرونتر','ارزونتر'],['سریعتر','کندتر'],['بیشتر','کمتر'],['مسنتر','جوانتر'],['زودتر','دیرتر']]
 const clean=s=>s.normalize('NFKC').replace(/ك/g,'ک').replace(/[ىي]/g,'ی').replace(/[\u064b-\u065fـ]/g,'')
  .replace(/[\s\u200c]+/g,' ').replace(/ تر(?=ه?(?: |$|[؟?.،]))/g,'تر').replace(/قد ?بلندتر/g,'بلندتر').replace(/قد ?کوتاهتر/g,'کوتاهتر').replace(/گرانتر/g,'گرونتر').replace(/ارزانتر/g,'ارزونتر').replace(/جوونتر/g,'جوانتر').trim()
 const term=axes.flat().join('|'),subject='([آ-ی]{1,24}(?: [آ-ی]{1,24})?)'
 const end='(?:ه| است| هست| بود)?$'
 const fact=new RegExp('^'+subject+' از '+subject+' ('+term+')'+end)
 const pair=new RegExp('^'+subject+' ('+term+')(?:ه| است)? یا '+subject+'$')
 const ask=new RegExp('^(?:کی|چی|کدوم|کدومشون|کدام|چه کسی|کدوم یکی|کدومش) (?:از همه )?('+term+')'+end)
 const both=new RegExp('^بین '+subject+' و '+subject+' (?:کی|چی|کدوم|کدومشون) ('+term+')'+end)
 function path(edges,a,b){
  const paths=[[a]],seen=new Set([a])
  for(const p of paths){
   if(p.at(-1)===b)return p
   for(const [x,y] of edges)if(x===p.at(-1)&&!seen.has(y)){
    paths.push([...p,y]);seen.add(y)
   }
  }
  return null
 }
 const features=['قد','اندازه','وزن','قیمت','سرعت','مقدار','سن','زمان']
 const rankPattern=/^(?:به ترتیب|بر اساس) (قد|اندازه|وزن|قیمت|سرعت|مقدار|سن|زمان)(?: بگو| مرتب کن| بچین)?$/
 const correction=/^(?:نه +)?(?:اشتباه گفتم|برعکس گفتم|اصلاح می ?کنم|اصلاح کن|منظورم این بود که|منظورم اینه که|درستش اینه که)(?: +|$)/
 const number=n=>n.toLocaleString('fa-IR')
 const result=(text,choices=[])=>({text,choices,options:[],logic:true})
 const sentence=([a,b,i])=>a+' از '+b+' '+axes[i][0]+'ه'
 const edgesFor=(rows,i,reverse=false)=>rows.filter(r=>r[2]===i).map(([a,b])=>reverse?[b,a]:[a,b])
 function session(){
  let records=[],why='',history=[],focus=-1,previous=null,pending=null
  function reset(){records=[];why='';history=[];focus=-1;previous=pending=null}
  function explain(edges,rel){
   return 'چون '+edges.map(([x,y])=>x+' از '+y+' '+rel+'ه').join(' و ')+'.'
  }
  function clarify(x,y,rel,question,lead){
   pending={x,y,rel,question}
   return result(lead+' بین '+x+' و '+y+' کدوم '+rel+'ه؟',[x,y,'نمی‌دونم'])
  }
  function evaluate(question){
   const [rel,a,b,sort]=question,axis=axes.findIndex(t=>t.includes(rel))
   const edges=edgesFor(records,axis,axes[axis][0]!==rel)
   why=''
   if(!edges.length&&!records.length&&!a)return null
   if(a&&a===b)return result('هر دو اسم یکیه. دو تا اسم متفاوت بگو.')
   focus=axis;previous=question
   if(!edges.length)return result('هنوز نمی‌دونم. دربارهٔ '+features[axis]+' چیزی نگفتی.')
   const names=a?[a,b]:[...new Set(edges.flat())]
   // At most one node without an incoming edge gives a unique next place.
   const remaining=new Set(names),ordered=[]
   while(remaining.size){
    const heads=[...remaining].filter(x=>!edges.some(([u,v])=>v===x&&remaining.has(u)))
    if(heads.length!==1)break
    ordered.push(heads[0]);remaining.delete(heads[0])
   }
   if(sort){
    if(remaining.size){
     const [x,y]=[...remaining].filter(n=>!edges.some(([u,v])=>v===n&&remaining.has(u)))
     const lead=ordered.length?'تا اینجا '+ordered.join('، ')+' جلوتر'+(ordered.length===1?'ه.':'ن.'):'ترتیب کامل هنوز معلوم نیست.'
     return clarify(x,y,rel,question,lead)
    }
    why=explain(ordered.slice(1).map((v,i)=>[ordered[i],v]),rel)
    return result('به ترتیب از '+rel+' به '+axes[axis].find(t=>t!==rel)+'، '+ordered.join('، ')+'.',['چرا؟','مرور مقایسه‌ها'])
   }
   const winner=a?names.find(x=>names.every(y=>path(edges,x,y))):ordered[0]
   if(!winner){
    if(a)return result('هنوز نمی‌دونم. از حرفات معلوم نیست '+a+' '+rel+'ه یا '+b+'.')
    const [x,y]=names.filter(n=>!edges.some(([,v])=>v===n))
    return clarify(x,y,rel,question,'هنوز معلوم نیست.')
   }
   const route=a?path(edges,winner,winner===a?b:a):null
   // Explain the winner with a spanning tree, omitting redundant assertions.
   const evidence=[]
   if(route)route.slice(1).forEach((v,i)=>evidence.push([route[i],v]))
   else{
    const visited=new Set([winner])
    for(const n of visited)for(const [x,y] of edges)if(x===n&&!visited.has(y)){
     visited.add(y);evidence.push([x,y])
    }
   }
   why=explain(evidence,rel)
   return result(winner+(a?' از '+(winner===a?b:a):' از بقیه')+' '+rel+'ه.',['چرا؟','به ترتیب بگو','مرور مقایسه‌ها'])
  }
  function turn(raw){
   if(raw.length>600)return null
   const parts=clean(raw.replace(/\n/g,'؛')).split(/(?:[.!؟?،؛,:]+| و بعد | و (?=[آ-ی]+ از ))/).map(x=>x.trim().replace(/^(?:پس |حالا |خب |داداش |یعنی )+/, '')).filter(Boolean)
   if(!parts.length)return null
   const waiting=pending;pending=null
   let resume=null
   if(waiting&&parts.length===1){
    const {x,y,rel,question}=waiting
    if(parts[0]===x||parts[0]===y){
     const chosen=parts[0]
     parts[0]=chosen+' از '+(chosen===x?y:x)+' '+rel+'ه'
     resume=question
    }else if(/^(نمی ?دونم|نمیدانم|مطمئن نیستم)$/.test(parts[0]))return result('باشه، پس فعلاً ترتیب رو قطعی نمی‌گم.',['مرور مقایسه‌ها'])
   }
   let correcting=false
   if(parts[0]==='نه'&&parts.length>1&&correction.test(parts[1]))parts.shift()
   if(correction.test(parts[0])){
    parts[0]=parts[0].replace(correction,'').trim()
    if(!parts[0])parts.shift()
    if(!parts.length||!fact.test(parts[0]))return null
    correcting=true
   }
   if(parts.length===1&&!correcting){
    const q=parts[0]
    if(/^(چرا|از کجا فهمیدی|چطور فهمیدی|دلیلت چیه|توضیح بده)$/.test(q)&&why)return result(why)
    if(q==='چطور مقایسه کنم'||q==='مثال مقایسه')return result('مثلاً بگو «علی از امیر بلندتره. امیر از رضا بلندتره. کی بلندتره؟» بعدش می‌تونی بپرسی «چرا؟» یا بگی «اصلاح کن امیر از علی بلندتره».')
    if(q==='پاک کردن مقایسه'||q==='مقایسه رو پاک کن'){reset();return result('باشه، مقایسه‌ها رو پاک کردم.')}
    if(/^(مرور مقایسه ?ها|مقایسه ?ها رو بگو|چی گفتم|چه مقایسه ?هایی گفتم)$/.test(q)&&records.length){
     why=''
     return result(records.map((row,i)=>number(i+1)+' · '+sentence(row)).join('\n'),['برگرد یه قدم','پاک کردن مقایسه'])
    }
    if(/^(برگرد یه قدم|برش گردون|اصلاح رو برگردون|قبلی رو برگردون)$/.test(q)&&history.length){
     const old=history.pop()
     records=old.records;focus=old.focus;previous=old.previous;why=''
     return result(old.replaced?'اصلاح رو برگردوندم.':'باشه، آخرین رابطه رو برداشتم.',records.length?['مرور مقایسه‌ها']:[])
    }
   }
   let next=records,question=null,changed=false,replaced='',axisNow=focus
   const changes=[]
   for(const [i,s] of parts.entries()){
    const m=s.match(fact),p=s.match(pair),q=s.match(ask),b=s.match(both),order=s.match(rankPattern)
    const sort=order?features.indexOf(order[1]):/^(به ترتیب بگو|مرتبشون کن|ترتیبشون چیه|ردیفشون کن)$/.test(s)?axisNow:-1
    if(q||p||b||sort>=0){
     if(i!==parts.length-1)return null
     question=sort>=0?[axes[sort][0],null,null,true]:p?[p[2],p[1],p[3]]:b?[b[3],b[1],b[2]]:[q[1]]
     break
    }
    if(!m||/^(کی|چی|کدوم|چه کسی|کدام|چرا|ایا|آیا)( |$)/.test(s))return null
    const [,a,c,rel]=m
    if([a,c].some(n=>/^(شاید|نه|فکر|منظورم|احتمالا|مگه|آیا|اگه|اگر|پس|یعنی) /.test(n)))return null
    const axis=axes.findIndex(t=>t.includes(rel))
    const [x,y]=axes[axis][0]===rel?[a,c]:[c,a]
    if(/[?؟]\s*$/.test(raw)&&i===parts.length-1){
     if(correcting&&i===0)return result('می‌خوای اصلاحش کنی یا سؤال داری؟ هنوز چیزی رو عوض نکردم.')
     question=[rel,a,c];break
    }
    if(x===y)return result('یه چیز نمی‌تونه از خودش '+rel+' باشه.')
    const reverse=next.findIndex(([u,v,k])=>k===axis&&u===y&&v===x)
    const same=next.some(([u,v,k])=>k===axis&&u===x&&v===y)
    if(correcting&&i===0&&reverse<0&&!same)
     return result('این دوتا رو دربارهٔ '+features[axis]+' مستقیم مقایسه نکردی. چیزی عوض نشد. کدوم جمله رو می‌خوای اصلاح کنی؟',records.length?['مرور مقایسه‌ها']:[])
    const replace=correcting&&i===0&&reverse>=0
    const edges=edgesFor(replace?next.filter((_,k)=>k!==reverse):next,axis)
    const conflict=path(edges,y,x)
    if(conflict){
     why=explain(conflict.slice(1).map((v,k)=>[conflict[k],v]),axes[axis][0])
     return result('این با بقیهٔ حرفات جور درنمیاد. چیزی رو عوض نکردم. '+why,
      !replace&&reverse>=0&&!changed?['اصلاح کن '+sentence([x,y,axis]),'مرور مقایسه‌ها']:records.length?['مرور مقایسه‌ها']:[])
    }
    if(!same){
     if(!replace&&next.length>=50)return result('برای شروع یه مجموعهٔ تازه، مقایسه‌های قبلی رو پاک کن.',['پاک کردن مقایسه'])
     changes.push({records:next,focus:axisNow,previous,replaced:replace})
     next=next.slice()
     if(replace){next[reverse]=[x,y,axis];replaced=sentence(next[reverse])}
     else next.push([x,y,axis])
     changed=true
    }
    axisNow=axis
   }
   records=next;focus=axisNow;why=''
   history=history.concat(changes).slice(-50)
   if(!question&&resume)question=resume
   if(!question&&replaced&&previous&&axes[focus].includes(previous[0]))question=previous
   if(question){
    const answer=evaluate(question)
    if(replaced&&answer)answer.text='اصلاح شد. '+answer.text
    return answer
   }
   previous=null
   const rel=axes[focus][0]
   return result(replaced?'اصلاح شد. '+replaced+'.':changed?'باشه، اینو توی همین گپ یادم می‌مونه. مقایسهٔ بعدی رو بگو یا سؤالت رو بپرس.':'این رو قبلاً گفتی. چی رو با چی مقایسه کنیم؟',['کدوم '+rel+'ه؟','به ترتیب بگو','مرور مقایسه‌ها'])
  }
  return {turn,reset,interrupt(){why='';pending=null}}
 }
 return {session}
})()
if(typeof module!=='undefined')module.exports=AzadRelations
