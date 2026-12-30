const assert=require('node:assert/strict')
const {passage,passageFeatures,fullDefinition}=require('../ai/reader')
const W=require('../ai/workshop')
for(const sentence of [
 'دوچرخه وسیله‌ای است که با نیروی پا حرکت می‌کند',
 'کاغذ محصولی از چوب است که در کارخانه تولید می‌شود'
]){
 const text=sentence+'.'+' در روزگار گذشته در این منطقه مردم بسیاری زندگی می‌کردند.'.repeat(6)
 const question=sentence.split(' ')[0]+' چیه؟'
 const row=passageFeatures(text,question)[0]
 assert.deepEqual(fullDefinition(row,'بادبادک چیه؟'),[])
 assert.equal(fullDefinition(row,question)[0].answer,sentence)
 assert.equal(passage(text,question).answer,sentence)
 const session=W.session()
 session.answer('متن: '+text)
 assert.equal(session.answer(question).text.split('\n')[0],sentence)
}
