function localSearch(documents,query){
 const words=s=>s.normalize('NFKC').toLowerCase().replace(/ي|ى/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065f]/g,'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).match(/[\p{L}\p{N}]+/gu)||[]
 const terms=[...new Set(words(query))]
 if(!terms.length||terms.length>24)throw Error('بین یک تا ۲۴ واژه بنویس.')
 const hits=[],freq=terms.map(()=>0)
 let n=0
 for(const doc of documents){
  for(const [index,line] of doc.text.split(/\r?\n/).entries()){
   for(let j=0;j<line.length;j+=450){
    const text=line.slice(j,j+520),tokens=words(text)
    if(!tokens.length)continue
    n++
    const counts=new Map()
    for(const word of tokens)counts.set(word,(counts.get(word)||0)+1)
    const tf=terms.map((word,i)=>{const count=counts.get(word)||0;if(count)freq[i]++;return count})
    if(tf.some(Boolean))hits.push({name:doc.name,line:index+1,text,tf,len:tokens.length})
   }
  }
 }
 for(const hit of hits)hit.score=hit.tf.reduce((v,t,i)=>v+Math.log(1+(n-freq[i]+.5)/(freq[i]+.5))*t*2.2/(t+1.2*(.25+.75*hit.len/50)),0)
 return hits.sort((a,b)=>b.score-a.score).slice(0,8)
}
if(typeof module!=='undefined')module.exports=localSearch
