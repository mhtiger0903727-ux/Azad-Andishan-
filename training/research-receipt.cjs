// Explicit bridge from an authorized public search provider to bounded local reading.
// The program itself chooses the curriculum topic and query strings; a receipt
// carries URLs only. It has no credentials, arbitrary query input, or live search API.
const {plan,domain,limits,collectReport}=require('./research.cjs')
const {readPublicPage}=require('./research-reader.cjs')
function receipt(p,raw){
 if(!raw||raw.topic!==p.topic||!Array.isArray(raw.queries)||raw.queries.length!==p.queries.length)throw Error('Receipt does not match local curriculum plan')
 const queries=raw.queries.map((r,i)=>{
  if(r.query!==p.queries[i]||!Array.isArray(r.urls)||r.urls.length>limits.results)throw Error('Invalid query receipt')
  const seen=new Set(),urls=[]
  for(const u of r.urls)if(domain(u)&&!seen.has(u)){seen.add(u);urls.push(u)}
  return {query:r.query,urls,rejected:r.urls.length-urls.length}
 })
 return {topic:p.topic,queries}
}
// Read only previous public research audit digests; no private questions or page text.
function historyFingerprints(history){
 const out=[]
 for(const round of Array.isArray(history)?history.slice(-32):[]){
  for(const report of Array.isArray(round?.sourceAttempts)?round.sourceAttempts.slice(-4):[]){
   for(const attempt of Array.isArray(report?.attempts)?report.attempts.slice(-8):[]){
    if(attempt.operation==='read'&&['unverified','duplicate-content'].includes(attempt.status)&&
       domain(attempt.url)&&typeof attempt.fingerprint==='string'&&/^[a-f0-9]{64}$/.test(attempt.fingerprint))out.push(attempt.fingerprint)
   }
  }
 }
 return [...new Set(out)].slice(-256)
}
async function runReceipt(raw,p=plan(),reader=readPublicPage,knownFingerprints=[]){
 const checked=receipt(p,raw),map=new Map(checked.queries.map(x=>[x.query,x.urls]))
 const report=await collectReport(p,{search:async q=>map.get(q)||[],read:reader},knownFingerprints)
 return {...report,receipt:checked}
}
function reportSummary(report){
 return {topic:report.topic,receipt:report.receipt,
  pages:report.pages.map(x=>({url:x.url,bytes:Buffer.byteLength(x.text),status:'unverified',fingerprint:x.fingerprint})),
  attempts:report.attempts}
}
module.exports={receipt,runReceipt,reportSummary,historyFingerprints}
if(require.main===module){
 const input=JSON.parse(require('node:fs').readFileSync(process.argv[2]))
 const history=require('./knowledge-progress.json').history
 runReceipt(input,plan(),readPublicPage,historyFingerprints(history)).then(r=>console.log(JSON.stringify(reportSummary(r),null,2)))
 .catch(e=>{console.error(e.message);process.exitCode=1})
}
