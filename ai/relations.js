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
 function session(){
  let records=[],why=''
  function reset(){records=[];why=''}
  function turn(raw){
   if(raw.length>600)return null
   const parts=clean(raw.replace(/\n/g,'؛')).split(/(?:[.!؟?،؛,\n]+| و بعد | و (?=[آ-ی]+ از ))/).map(x=>x.trim().replace(/^(?:پس |حالا |خب |اگه |اگر |داداش |یعنی )+/, '')).filter(Boolean)
   if(!parts.length)return null
   const result=(text,choices=[])=>({text,choices,options:[],logic:true})
   if(parts.length===1){
    const q=parts[0]
    if(/^(چرا|از کجا فهمیدی|چطور فهمیدی|دلیلت چیه|توضیح بده)$/.test(q)&&why)return result(why)
    if(q==='پاک کردن مقایسه'||q==='مقایسه رو پاک کن'){reset();return result('باشه، مقایسه‌ها رو پاک کردم.')}
    if(q==='برگرد یه قدم'&&records.length){records.pop();why='';return result('باشه، آخرین رابطه رو برداشتم.')}
   }
   const next=records.slice()
   let question=null,changed=false
   for(const [i,s] of parts.entries()){
    const m=s.match(fact),p=s.match(pair),q=s.match(ask),b=s.match(both)
    if(q||p||b){
     if(i!==parts.length-1)return null
     question=p?[p[2],p[1],p[3]]:b?[b[3],b[1],b[2]]:[q[1]]
     break
    }
    if(!m||/^(کی|چی|کدوم|چه کسی|کدام|چرا|ایا|آیا)( |$)/.test(s))return null
    const [,a,c,rel]=m
    if([a,c].some(n=>/^(شاید|نه|فکر|منظورم|احتمالا|مگه|آیا|اگه|اگر|پس|یعنی) /.test(n)))return null
    const axis=axes.findIndex(t=>t.includes(rel))
    const [x,y]=axes[axis][0]===rel?[a,c]:[c,a]
    const edges=next.filter(row=>row[2]===axis)
    if(/[?؟]\s*$/.test(raw)&&i===parts.length-1){
     const forward=path(edges,x,y),back=path(edges,y,x)
     if(!forward&&!back){why='';return result('هنوز نمی‌دونم. یه مقایسهٔ دیگه لازمه که این دوتا رو به هم وصل کنه.')}
     question=[rel,a,c];break
    }
    if(path(edges,y,x)){
     why=''
     return result(x===y?'یه چیز نمی‌تونه از خودش '+rel+' باشه.':'این با بقیهٔ حرفات جور درنمیاد. کدوم مقایسه رو اصلاح کنیم؟',records.length?['برگرد یه قدم','پاک کردن مقایسه']:[])
    }
    if(!edges.some(([u,v])=>u===x&&v===y)){
     if(next.length>=50)return result('برای شروع یه مجموعهٔ تازه، مقایسه‌های قبلی رو پاک کن.',['پاک کردن مقایسه'])
     next.push([x,y,axis]);changed=true
    }
   }
   records=next;why=''
   if(!question){
    const rel=axes[next.at(-1)[2]][0]
    return result(changed?'باشه، اینو توی همین گپ یادم می‌مونه. مقایسهٔ بعدی رو بگو یا سؤالت رو بپرس.':'این رو قبلاً گفتی. چی رو با چی مقایسه کنیم؟',['کدوم '+rel+'ه؟','برگرد یه قدم'])
   }
   const [rel,a,b]=question,axis=axes.findIndex(t=>t.includes(rel))
   const edges=next.filter(row=>row[2]===axis).map(([x,y])=>axes[axis][0]===rel?[x,y]:[y,x])
   if(!edges.length&&!next.length)return null
   const names=a?[a,b]:[...new Set(edges.flat())]
   if(a&&a===b)return result('هر دو اسم یکیه. دو تا اسم متفاوت بگو.')
   const winner=names.find(x=>names.every(y=>path(edges,x,y)))
   if(!winner)return result('از چیزایی که گفتی هنوز معلوم نیست. یه رابطهٔ دیگه دربارهٔ همین ویژگی لازم دارم.')
   const route=a?path(edges,winner,winner===a?b:a):null
   const evidence=route?route.slice(1).map((v,i)=>[route[i],v]):edges
   why='چون '+evidence.map(([x,y])=>x+' از '+y+' '+rel+'ه').join(' و ')+'.'
   return result(winner+(a?' از '+(winner===a?b:a):' از بقیه')+' '+rel+'ه.',['چرا؟','پاک کردن مقایسه'])
  }
  return {turn,reset,interrupt(){why=''}}
 }
 return {session}
})()
if(typeof module!=='undefined')module.exports=AzadRelations
