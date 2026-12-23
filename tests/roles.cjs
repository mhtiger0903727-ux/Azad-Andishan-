const assert=require('node:assert/strict')
const W=require('../ai/workshop')
const src='علی رضا یک گیتار آبی را به سارا داد. سارا گیتار آبی را به امیر حسین داد. امیر حسین گیتار آبی را به مریم داد. نرگس یک ساز قرمز را به کامران داد.'
const rows=[
 ['چه کسی یک گیتار آبی را به سارا داد؟','علی رضا'],
 ['سارا گیتار آبی را به چه کسی داد؟','امیر حسین'],
 ['امیر حسین چی رو به مریم داد؟','گیتار آبی'],
 ['نرگس چی داد؟','یک ساز قرمز'],
 ['گیتار آبی الان دست کیه؟','مریم'],
 ['ساز قرمز دست کیه؟','کامران'],
 ['سارا گیتار آبی رو به کی داد؟','امیر حسین'],
 ['گیتار آبی اول دست کی بود؟','علی رضا'],
 ['مریم گیتار آبی را از چه کسی گرفت؟','امیر حسین'],
 ['کامران چی از نرگس گرفت؟','یک ساز قرمز'],
 ['چه کسی گیتار آبی را از سارا گرفت؟','امیر حسین'],
 ['گیتار زرد دست کیه؟',null],
 ['امیر حسین گیتار آبی را به کامران داد؟',null],
 ['سارا ساز قرمز را به چه کسی داد؟',null]
]
let n=0
for(const [q,expected] of rows){
 const s=W.session()
 s.answer('متن: '+src)
 const a=s.answer(q)?.text||''
 if(expected?a.split('\n')[0]===expected&&a.includes('جملهٔ'):a.includes('مدرک کافی'))n++
 else console.log(q,a.split('\n')[0])
}
console.log(n,'of',rows.length)
assert.equal(n,rows.length)
const check=(src,q,re)=>{
 const s=W.session()
 s.answer('متن: '+src)
 assert.match(s.answer(q).text,re)
}
check(src,'آیا امیر حسین گیتار آبی را به مریم داد؟',/^بله\n\[جملهٔ ۳\]/)
check(src,'گیتار آبی الان دست کیه؟',/^مریم\n\[جملهٔ ۱\][^]*\[جملهٔ ۲\][^]*\[جملهٔ ۳\]/)
check('امیر حسین کتاب را به مریم داد.','چه کسی کتاب را به مریم داد؟',/^امیر حسین\n/)
check('مینا ساعت را از نیما گرفت. مینا ساعت را به سامان داد.','ساعت دست کیه؟',/^سامان\n/)
check('مینا کتاب را به نیما داد. رضا کتاب را به سارا داد.','کتاب دست کیه؟',/روشن نیست[^]*جملهٔ ۲/)
check('علی کتاب را به سارا داد. سارا کتاب را گم کرد.','کتاب دست کیه؟',/روشن نیست[^]*جملهٔ ۲/)
const names=['نگار','محمد رضا','لیلا','بهمن','سمیرا']
let checks=0
for(const thing of ['دفتر سبز','بلیت قطار','دوربین','چتر زرد'])for(let i=0;i<names.length;i++){
 const path=[...names.slice(i),...names.slice(0,i)]
 for(let depth=1;depth<path.length;depth++){
  const story=path.slice(0,depth).map((who,k)=>k%2?path[k+1]+' '+thing+' را از '+who+' گرفت.':who+' '+thing+' را به '+path[k+1]+' داد.').join(' ')
  const s=W.session()
  s.answer('متن: '+story)
  const [answer,...quotes]=s.answer(thing+' الان دست کیه؟').text.split('\n')
  assert.equal(answer,path[depth])
  assert.equal(quotes.length,depth)
  checks++
 }
}
console.log(checks,'custody paths passed')
