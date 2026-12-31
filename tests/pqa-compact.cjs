const assert=require('node:assert/strict')
const {passageFeatures,compactPool}=require('../ai/reader')
const text='رنگ پنجره‌های مدرسه آبی کم‌رنگ است.'
for(const question of ['رنگ پنجره های مدرسه چیست؟','رنگ پنجره‌های مدرسه چیست؟']){
 const pool=compactPool(passageFeatures(text,question),question)
 assert.ok(pool.some(z=>z.answer==='آبی کم‌رنگ'))
 assert.ok(pool.every(z=>text.includes(z.answer)&&z.features.every(Number.isFinite)))
}
assert.deepEqual(compactPool([], 'رنگ پنجره‌ها چیست؟'),[])
assert.deepEqual(compactPool(passageFeatures(text,'کدام؟'),'کدام؟'),[])
