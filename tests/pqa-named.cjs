const assert=require('node:assert/strict')
const {passageFeatures,namedPool}=require('../ai/reader')
const text='سارا بهرامی دو برادر به نام‌های علی و رضا دارد.'
for(const role of ['داداش','برادر']){
 const q='اسم '+role+' های سارا بهرامی چیه؟'
 const rows=passageFeatures(text,q)
 const pool=namedPool(rows,q)
 assert.ok(pool.some(z=>z.answer==='علی و رضا'&&z.features.at(-1)))
 assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
 assert.deepEqual(namedPool([],q),[])
}
