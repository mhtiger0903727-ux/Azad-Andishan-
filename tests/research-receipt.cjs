const assert=require('node:assert/strict')
const {plan,limits}=require('../training/research.cjs')
const {receipt,runReceipt,reportSummary}=require('../training/research-receipt.cjs')
const p=plan()
const raw={topic:p.topic,queries:p.queries.map((query,i)=>({query,urls:i===0?['https://oceanservice.noaa.gov/facts/latitude.html','https://unapproved.example/','https://oceanservice.noaa.gov/facts/latitude.html']:['https://education.nationalgeographic.org/resource/equator/']}))}
assert.deepEqual(receipt(p,raw).queries[0].urls,['https://oceanservice.noaa.gov/facts/latitude.html'])
assert.equal(receipt(p,raw).queries[0].rejected,2)
assert.throws(()=>receipt(p,{...raw,topic:'private question'}))
assert.throws(()=>receipt(p,{...raw,queries:[{query:'user private text',urls:[]},raw.queries[1]]}))
assert.throws(()=>receipt(p,{...raw,queries:[{query:p.queries[0],urls:Array(limits.results+1).fill('https://oceanservice.noaa.gov/a')},raw.queries[1]]}))
;(async()=>{
 let reads=0
 const r=await runReceipt(raw,p,async(url,opt)=>{reads++;assert.equal(opt.maxBytes,limits.maxBytes);return {url,text:'unverified source text '+url}})
 assert.equal(reads,2)
 assert.equal(r.pages.length,2)
 const summary=reportSummary(r)
 assert.ok(summary.pages.every(x=>x.status==='unverified'&&!('text'in x)))
})().catch(e=>{console.error(e);process.exitCode=1})
