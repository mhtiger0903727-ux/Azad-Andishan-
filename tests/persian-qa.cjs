// Fixed local regression set. The production scripts never read these prompts.
const {session}=require('../ai/workshop')
const fixtures=[
 ['نمایش','جمعه','تبریز','۱۷','۳۵۰','بلیط نمایش چنده؟','نمایش چه روزیه؟','نمایش ساعت چند شروع میشه؟','نمایش کدوم شهره؟'],
 ['کارگاه','شنبه','بابل','۱۰','۱۵۰','هزینه کارگاه چقدره؟','کارگاه کدوم روز برگزار میشه؟','کارگاه چه ساعتی آغاز میشه؟','کارگاه کجاست؟'],
 ['مسابقه','دوشنبه','کرج','۱۴','۱۲۰','مسابقه چند تومن درمیاد؟','روز مسابقه رو میگی؟','ساعت شروع مسابقه چنده؟','مسابقه تو چه شهری برگزار شد؟'],
 ['جشنواره','سه‌شنبه','یزد','۱۶','۸۰','جشنواره چقدر هزینه داره؟','جشنواره چه روزی بود؟','جشنواره ساعت چنده؟','محل برگزاری جشنواره کجاست؟'],
 ['همایش','چهارشنبه','شیراز','۱۳','۲۰۰','قیمت بلیت همایش چقدره؟','همایش کدوم روزه؟','ساعت همایش رو بهم بگو','همایش در کدام شهر برگزار میشه؟'],
 ['اردو','پنجشنبه','کرمان','۱۲','۹۰','برای اردو چقدر باید بدم؟','اردو چه روزی برگزار می‌شه؟','اردو چه ساعتیه؟','اردو کجا برگزار میشه؟']
]
const cases=[]
for(const [name,day,place,time,cost,...qs] of fixtures){
 const src='گردش یکشنبه در قم برگزار شد. گردش ساعت ۹ شروع شد. گردش ۴۰ تومان است. '+name+' '+day+' برگزار شد. '+name+' در '+place+' برگزار شد. '+name+' ساعت '+time+' شروع شد. بلیت '+name+' '+cost+' تومان است.'
 const expected=[[cost+' تومان',7],[day,4],['ساعت '+time,6],[place,5]]
 qs.forEach((q,i)=>cases.push([src,[],q,...expected[i]]))
 cases.push([src,[name+' کجا بود؟'],'ساعتش چنده؟',...expected[2]])
 cases.push([src,[name+' چه روزی بود؟'],'قیمتش چنده؟',...expected[0]])
 cases.push([src.split(' بلیت ')[0],[],name+' قیمتش چنده؟','مدرک کافی',0])
 cases.push([src,[],name+' چه روزی و کجا بود؟','روز — '+day+'\nمحل — '+place,[4,5]])
}
let passed=0
for(const [src,history,q,want,ref] of cases){
 const s=session()
 s.answer('متن: '+src)
 history.forEach(h=>s.answer(h))
 const answer=s.answer(q)?.text||''
 const refs=Array.from(answer.matchAll(/\[جملهٔ ([۰-۹]+)\]/g),m=>Number(m[1].replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776)))
 const body=answer.split('\n[')[0]
 const ok=(ref?body===want:body.includes(want))&&JSON.stringify(refs)===JSON.stringify(ref?[ref].flat():[])
 if(ok)passed++
 else console.log(q,JSON.stringify(body),refs)
}
console.log(passed+'/'+cases.length)
if(passed/cases.length<0.9)process.exitCode=1
