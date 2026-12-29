const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const office='دفتر مرکزی دارای ۲۱ میز، ۶ صندلی و ۳ کمد است.'
const family='نیما صادقی در قم متولد شد. صادقی دو برادر و یک خواهر دارد.'
for(const [text,question,gold] of [
 [office,'دفتر مرکزی چندتا صندلی دارد؟','۶'],
 [office,'دفتر مرکزی چند تا کمد داره؟','۳'],
 [office,'دفتر مرکزی چند میز و صندلی دارد؟','۲۱ میز، ۶ صندلی'],
 ['مدرسه بیست و سه کلاس و دو سالن دارد.','مدرسه چند کلاس دارد؟','بیست و سه'],
 [family,'نیما صادقی چندتا خواهر و برادر داره؟','دو برادر و یک خواهر'],
 [family,'نیما صادقی چند تا داداش داره؟','دو']
]){
 const hit=passage(text,question)
 assert.equal(hit?.answer,gold,question)
 const session=W.session()
 session.answer('متن: '+text)
 assert.equal(session.answer(question)?.text.split('\n')[0],gold,question)
}
for(const [text,q] of [
 ['مینا دو کتاب و سارا سه دفتر دارد.','مینا چندتا دفتر داره؟'],
 ['مینا دو کتاب دارد. مینا یک دفتر دارد.','مینا چند کتاب و دفتر دارد؟'],
 ['مینا دو کتاب و یک دفتر دارد.','مینا چند کتاب و مداد دارد؟'],
 ['مینا دو کتاب دارد. مینا پنج کتاب دارد.','مینا چندتا کتاب دارد؟'],
 ['مینا دو تا پنج کتاب دارد.','مینا چندتا کتاب دارد؟'],
 ['مینا دو کتاب ندارد.','مینا چندتا کتاب دارد؟'],
 [family,'پویا صادقی چندتا خواهر و برادر داره؟']
])assert.ok(!passage(text,q)?.answer,q)
assert.ok(!passage(family+' رضا صادقی برادر نیما است.','نیما صادقی چندتا داداش داره؟')?.answer)
