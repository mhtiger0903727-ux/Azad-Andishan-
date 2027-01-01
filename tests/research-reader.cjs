const assert=require('node:assert/strict')
const {readPublicPage}=require('../training/research-reader.cjs')
const url='https://medlineplus.gov/genetics/understanding/basics/cell/'
function fake(body,type='text/html',overrides={}){
 return async(u,o)=>{
  assert.equal(u,url);assert.equal(o.method,'GET');assert.equal(o.redirect,'error')
  assert.equal(o.credentials,'omit');assert.ok(o.signal)
  const r=new Response(body,{status:200,headers:{'content-type':type}})
  Object.defineProperty(r,'url',{value:url,configurable:true})
  for(const [k,v] of Object.entries(overrides))Object.defineProperty(r,k,{value:v})
  return r
 }
}
;(async()=>{
 const p=await readPublicPage(url,{maxBytes:200},fake('<p>Cell &amp; tissue</p><script>do not run this</script>'))
 assert.equal(p.text,'Cell & tissue');assert.equal(p.status,'unverified')
 await assert.rejects(()=>readPublicPage('https://unapproved.example/',{},fake('x')),/not approved/)
 await assert.rejects(()=>readPublicPage(url,{maxBytes:4},fake('12345')),/byte budget/)
 await assert.rejects(()=>readPublicPage(url,{},fake('x','application/octet-stream')),/Unsupported/)
 await assert.rejects(()=>readPublicPage(url,{},fake('x','text/plain',{redirected:true})),/redirect/)
 await assert.rejects(()=>readPublicPage(url,{},fake('x','text/html',{url:'https://www.genome.gov/'})),/redirect/)
})().catch(e=>{console.error(e);process.exitCode=1})
