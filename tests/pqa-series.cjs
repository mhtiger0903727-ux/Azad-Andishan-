const assert=require('node:assert/strict')
const {passageFeatures,seriesPool}=require('../ai/reader')
const question='انواع پنجره را نام ببرید؟'
const list='پنجره ساده یا تکی، پنجره دوتایی با دو ردیف شیشه، پنجره کشویی، پنجره تاشو'
const sentence='انواع پنجره: '+list+'.'
const rows=passageFeatures(sentence+' خانه دو اتاق دارد.',question)
const pool=seriesPool(rows,question)
assert.ok(pool.some(z=>z.answer===list&&z.index===1))
assert.ok(pool.every(z=>z.sentence===sentence&&sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(seriesPool(rows,'رشته‌های دانشگاه را نام ببرید؟'),[])
assert.deepEqual(seriesPool(passageFeatures('پنجره ساده، پنجره کشویی.',question),question),[])
