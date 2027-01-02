const assert=require('node:assert/strict')
const {plan}=require('../training/research.cjs')
const {stageReviewed}=require('../training/research-receipt.cjs')
const p=plan(),a='https://science.nasa.gov/kids/earth/what-is-the-water-cycle/',b='https://www.noaa.gov/education/resource-collections/freshwater/water-cycle',c='https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle'
const r={receipt:{topic:p.topic,queries:p.queries.map((query,i)=>({query,urls:i===0?[a]:[b]}))},pages:[]}
const record={id:'independent-example',topic:p.topic,answer:'خلاصهٔ آموزشی آزمایشی',sources:[{url:a},{url:b}],date:'2027-01-02',verification:'cross-checked'}
const reviews=[{url:a,date:record.date,mode:'authorized-web'},{url:b,date:record.date,mode:'authorized-web'}]
assert.equal(stageReviewed(p,r,[record],[],reviews)[0].status,'verified-proposal')
assert.ok(stageReviewed(p,r,[record],[],[])[0].reason.includes('missing-controlled-review'))
assert.ok(stageReviewed(p,r,[{...record,sources:[{url:a},{url:c}]}],[],[...reviews,{url:c,date:record.date,mode:'authorized-web'}])[0].reason.includes('source-outside-receipt'))
assert.ok(stageReviewed(p,r,[{...record,topic:'نامرتبط'}],[],reviews)[0].reason.includes('topic-mismatch'))
assert.ok(stageReviewed(p,r,[record],[],reviews.map(x=>({...x,mode:'local-review'})))[0].reason.includes('missing-controlled-review'))
assert.equal(stageReviewed(p,{...r,pages:[{url:a,status:'unverified',fingerprint:'a'.repeat(64)},{url:b,status:'unverified',fingerprint:'b'.repeat(64)}]},[record],[],reviews.map(x=>({...x,mode:'local-review'})))[0].status,'verified-proposal')
assert.ok(stageReviewed(p,r,[record],[],reviews.map(x=>({...x,date:'2027-01-01'})))[0].reason.includes('missing-controlled-review'))
assert.ok(stageReviewed(p,r,[record],[record],reviews)[0].reason.includes('duplicate-id'))

// Two approved hostnames carrying the same underlying publisher are one source.
assert.ok(stageReviewed(p,r,[record],[],reviews.map(x=>({...x,origin:'nasa.gov'})))[0].reason.includes('insufficient-independent-origins'))
assert.ok(stageReviewed(p,r,[record],[],[{...reviews[0],origin:'unapproved.example'},reviews[1]])[0].reason.includes('missing-controlled-review'))
assert.equal(stageReviewed(p,r,[record],[],[{...reviews[0],origin:'nasa.gov'},{...reviews[1],origin:'noaa.gov'}])[0].status,'verified-proposal')
