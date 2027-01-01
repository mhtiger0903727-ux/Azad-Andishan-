const assert=require('node:assert/strict')
const {cloze}=require('../training/pqa-augment.cjs')
const context='رنگ مدرسه قدیمی شهر آبی بود و حیاط بزرگی داشت.'
const q={question:'مدرسه چه رنگی بود؟',answers:[{text:'آبی',answer_start:context.indexOf('آبی')}]}
const a=cloze(context,q)
assert.ok(a&&a.question.includes('چه چیزی')&&!a.question.includes('آبی'))
assert.equal(a.answer.text,'آبی')
assert.deepEqual(cloze(context,{...q,answers:[]}),null)
assert.deepEqual(cloze(context,q),a)
