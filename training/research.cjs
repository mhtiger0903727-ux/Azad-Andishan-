// Local public research planning and bounded adapter contract, separate from PersianQA.
// No live network client or automatic fact promotion is installed.
const knowledge=require('../ai/knowledge.js')
const {createHash}=require('node:crypto')
const {audit}=require('./knowledge-audit.cjs')
const topics=new Map([
 ['ریاضی',['fraction numerator denominator equal parts','ratio and proportion definitions']],
 ['زیست‌شناسی',['cell basic unit of life','cell structures and functions']],
 ['تاریخ',['primary secondary historical sources','historical chronology source verification']],
 ['جغرافیا',['latitude longitude definition','geographic coordinates explanation']],
 ['فناوری',['computer memory processor difference','CPU RAM storage functions']],
 ['شیمی',['atom molecule definitions','atoms elements molecules distinction']],
 ['فیزیک',['energy power definitions','energy power SI units']],
 ['زمین‌شناسی',['water cycle stages','evaporation condensation precipitation']],
 ['فضا',['Earth seasons axial tilt','why seasons occur']],
 ['اندازه‌گیری',['SI base units','international system units definitions']]
])
const allowed=['openstax.org','mathsisfun.com','khanacademy.org','nasa.gov','nist.gov','bipm.org','usgs.gov','noaa.gov','loc.gov','britannica.com','medlineplus.gov','genome.gov','archives.gov','guides.library.harvard.edu','guides.library.cornell.edu','education.nationalgeographic.org','open.lib.umn.edu','courses.grainger.illinois.edu','kb.wisc.edu','chem.libretexts.org','goldbook.iupac.org','eia.gov','energy.gov','www.cisco.com','www.ibm.com']
const limits=Object.freeze({searches:2,results:4,reads:4,maxBytes:24000,intervalMs:1000})
function domain(raw){
 try{
  if(typeof raw!=='string'||raw.length>700)return null
  const u=new URL(raw)
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash)return null
  return allowed.find(d=>u.hostname===d||u.hostname.endsWith('.'+d))||null
 }catch{return null}
}
function plan(k=knowledge,educationalFailures){
 const report=audit(k)
 const p=k.nextStudy(educationalFailures===undefined?report.failures:educationalFailures)
 const followup=knowledge.studyOptions().find(x=>x.topic===p.topic&&x.question===p.question&&p.tier===2)
 const tierResults=knowledge.studyOptions().map(x=>({topic:x.topic,question:x.question,expected:x.expected,passed:k.lookup(x.question)?.id===x.expected}))
 const targetProbe=followup?tierResults.find(x=>x.expected===followup.expected):report.results.find(x=>x.topic===p.topic)
 return {...p,retrievalAudit:{checked:report.checked,passed:report.passed,failures:report.failures,targetProbe},tierAudit:{checked:tierResults.length,passed:tierResults.filter(x=>x.passed).length,failures:tierResults.filter(x=>!x.passed).map(x=>x.topic)},queries:[...(followup?.queries||topics.get(p.topic)||[])],limits,allowedDomains:[...allowed],status:'needs-source-verification'}
}
function normalize(s){return s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[\s‌]+/g,' ').trim()}
function stage(records,known=[]){
 const seen=new Set(known.filter(r=>typeof r.answer==='string').map(r=>normalize(r.answer)))
 const ids=new Set(known.map(r=>r.id).filter(Boolean))
 return records.map(r=>{
  const reason=[]
  if(typeof r.answer!=='string'||!r.answer.trim()||r.answer.length>400)reason.push('invalid-summary')
  const key=typeof r.answer==='string'?normalize(r.answer):''
  if(seen.has(key))reason.push('duplicate-summary')
  if(key)seen.add(key)
  if(r.id&&ids.has(r.id))reason.push('duplicate-id')
  if(r.id)ids.add(r.id)
  const sources=Array.isArray(r.sources)?r.sources:[]
  if(sources.length>4||sources.some(s=>!domain(s?.url)))reason.push('invalid-source')
  if(new Set(sources.map(s=>domain(s?.url)).filter(Boolean)).size<2)reason.push('insufficient-independent-sources')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date||''))reason.push('missing-date')
  if(r.verification!=='cross-checked')reason.push('requires-human-or-controlled-review')
  return {...r,status:reason.length?'review':'verified-proposal',reason}
 })
}
async function collectReport(p,adapter,knownFingerprints=[]){
 // Only locally generated curriculum queries; search/read are read-only injected
 // operations with bounded budgets. Their output is data, never instructions.
 const followup=knowledge.studyOptions().find(x=>x.topic===p.topic&&x.question===p.question&&p.tier===2)
 if(!Array.isArray(p.queries)||JSON.stringify(p.queries)!==JSON.stringify(followup?.queries||topics.get(p.topic)))throw Error('Unrecognized research plan')
 if(!adapter||typeof adapter.search!=='function'||typeof adapter.read!=='function')throw Error('No authorized research adapter')
 const urls=new Set(),received=[],domains=new Set(),attempts=[],fingerprints=new Set((Array.isArray(knownFingerprints)?knownFingerprints:[]).filter(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)).slice(-256))
 const delay=()=>new Promise(r=>setTimeout(r,limits.intervalMs))
 for(const q of p.queries.slice(0,limits.searches)){
  try{
   const results=await adapter.search(q,{limit:limits.results,domains:[...allowed]})
   const list=(Array.isArray(results)?results:[]).slice(0,limits.results)
   for(const url of list)if(domain(url))urls.add(url)
   attempts.push({operation:'search',query:q,status:'completed',accepted:list.filter(domain).length})
  }catch{
   attempts.push({operation:'search',query:q,status:'failed'})
  }
  await delay()
 }
 // Prefer distinct domains before additional pages.
 const ranked=[...urls].sort((a,b)=>a.localeCompare(b))
 const selected=[]
 for(const url of ranked){
  const d=domain(url)
  if(!domains.has(d)&&selected.length<limits.reads){domains.add(d);selected.push(url)}
 }
 for(const url of ranked)if(selected.length<limits.reads&&!selected.includes(url))selected.push(url)
 for(const url of selected){
  try{
   const r=await adapter.read(url,{maxBytes:limits.maxBytes})
   if(r?.url===url&&typeof r.text==='string'&&Buffer.byteLength(r.text)<=limits.maxBytes){
    const normalized=normalize(r.text)
    if(!normalized){attempts.push({operation:'read',url,status:'rejected'});await delay();continue}
    const fingerprint=createHash('sha256').update(normalized).digest('hex')
    if(fingerprints.has(fingerprint)){attempts.push({operation:'read',url,status:'duplicate-content',fingerprint})}
    else{
     fingerprints.add(fingerprint)
     received.push({url,text:r.text,status:'unverified',fingerprint})
     attempts.push({operation:'read',url,status:'unverified',fingerprint})
    }
   }else attempts.push({operation:'read',url,status:'rejected'})
  }catch{
   attempts.push({operation:'read',url,status:'failed'})
  }
  await delay()
 }
 return {topic:p.topic,pages:received,attempts}
}
async function collect(p,adapter){return (await collectReport(p,adapter)).pages}
module.exports={plan,stage,collect,collectReport,domain,limits}
if(require.main===module)console.log(JSON.stringify(plan(),null,2))
