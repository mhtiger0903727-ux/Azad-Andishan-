const fs=require('node:fs'),assert=require('node:assert/strict')
const core=require('../ai/persian-core')
const html=fs.readFileSync(require.resolve('../ai/index.html'),'utf8')
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
const source=script.slice(script.indexOf('const PersianCore='),script.indexOf('const AzadCompanion='))
const bytes=fs.readFileSync(require.resolve('../ai/fa-core-v1.json'))
const model=require('../ai/verse-v1.json')
const decode=core.verseDecoder(model)
const pairs=fs.readFileSync(require.resolve('../training/verse-fa.txt'),'utf8').trim().split('\n').map(s=>s.split('|'))
const seen=new Set()
for(const [scene,a,b] of pairs.slice(0,12))for(const [item,c,d] of pairs.slice(12,22))for(const [mood,e,f] of pairs.slice(22)){
 const p=['ترانه',scene,item,mood,'>']
 for(const [i,lines] of [[0,[a,c,e]],[1,[b,d,f]]]){
  const result=decode(p,i)
  assert.equal(result,lines.join('\n').replace(' / ','\n'))
  seen.add(result)
 }
}
assert.equal(seen.size,1440)
console.log('1440 distinct combinations of training lines reproduced')
const stub=async url=>{
 assert.equal(url,'./fa-core-v1.json')
 return new Response(bytes)
}
const embedded=new Function('fetch','module',source+';return PersianCore')(stub,undefined)
async function test(){
 const s=embedded.session()
 const ask=async q=>embedded.write(s.turn(q))
 const first=await ask('ترانه با کوه و گیتار و دلتنگی بنویس')
 assert.ok(first.choices.includes('بند بعدی'))
 const second=await ask('بند بعدی')
 const third=await ask('ادامه بده')
 assert.match(second.text,/خورشید از اون قله گذشت/)
 assert.match(third.text,/برگشت صدام از دل سنگ/)
 assert.equal(third.text.split('\n').filter(Boolean).length,13)
 assert.ok(!third.choices.includes('بند بعدی'))
 assert.equal((await ask('برگرد به متن قبلی')).text,second.text)
 assert.match((await ask('شادترش کن')).text,/خندیدم/)
 s.reset()
 assert.equal(s.turn('بند بعدی'),null)
 console.log(third.text)
}
test().catch(e=>{console.error(e);process.exitCode=1})
