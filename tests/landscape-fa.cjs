const assert=require('node:assert/strict'),fs=require('node:fs')
const {readLandscape}=require('../training/landscape-fa.js')
const net=JSON.parse(fs.readFileSync(process.argv[2]+'/persian.json'))
let total=0
for(const [mode,sky] of ['غروب','روز','شب','غروبگاه','روزهنگام','شبانگاه'].entries()){
 for(const trees of [false,true])for(const sun of [false,true]){
  const body=mode%3===2?'ماه':'خورشید'
  const a=trees?'با کاج‌ها':'بدون درخت',b=sun?'با '+body:body+' نباشه'
  for(const s of [sky+' کنار دریاچه، '+a+' و '+b,'لطفاً یک منظره '+a+' در '+sky+' '+b+' بکش']){
   assert.deepEqual(readLandscape(net,s),{mode:mode%3,trees,sun});total++
  }
 }
}
for(const s of ['شب و روز','شب با خورشید','غروب با ماه','بدون درخت با کاج','بدون کوه','تصویر ماشین','بدون','غروب بدون','شب بدون ماه با ماه','روز بدون دریاچه','شب با باران',''])assert.throws(()=>readLandscape(net,s))
for(const s of ['شب مهتابی','ماهتابی','شب با ماه','شب با كاج'])assert.deepEqual(readLandscape(net,s),{mode:2,trees:true,sun:true})
assert.equal(readLandscape(net,'کاج نباشه').trees,false)
console.log(total,'composition cases passed')
assert.deepEqual(readLandscape(net,'شب با ماه و بدون خورشید'),{mode:2,trees:true,sun:true})
assert.deepEqual(readLandscape(net,'شب بدون درخت و ماه'),{mode:2,trees:false,sun:false})
assert.deepEqual(readLandscape(net,'بدون ماه'),{mode:2,trees:true,sun:false})
assert.equal(readLandscape(net,'درخت نمی‌خوام').trees,false)
