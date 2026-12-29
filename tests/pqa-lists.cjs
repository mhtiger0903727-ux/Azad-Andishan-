const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const parts='پیستون، شاتون، میل‌لنگ، سوپاپ و فنر'
const text='اجزای موتور شامل: '+parts+' است.'
const question='موتور چه بخش‌هایی داره؟'
assert.deepEqual(passage(text,question),{answer:parts,index:1,sentence:text})
const session=W.session()
session.answer('متن: '+text)
assert.equal(session.answer(question).text.split('\n')[0],parts)
for(const raw of [text.replace('موتور','گیربکس'),text.replace(' است.',' نیست.'),text+' '+text.replace('فنر','واشر')])
 assert.ok(!passage(raw,question)?.answer)
