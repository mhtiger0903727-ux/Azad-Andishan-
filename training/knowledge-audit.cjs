// Fixed local educational retrieval probes. No user messages or PersianQA data.
// A failed probe changes the curriculum priority, not the PersianQA score.
const knowledge=require('../ai/knowledge.js')
const probes=Object.freeze([
 ['ریاضی','نسبت چیست؟','ratio-meaning'],
 ['زیست‌شناسی','سلول چیست؟','cell-basics'],
 ['تاریخ','منبع دست اول چیست؟','history-primary'],
 ['جغرافیا','عرض و طول جغرافیایی چگونه تعریف می‌شوند؟','geo-coordinates'],
 ['فناوری','تفاوت حافظه و پردازنده در رایانه چیست؟','tech-cpu-memory'],
 ['شیمی','اتم و مولکول چه تفاوتی دارند؟','chem-atom-molecule'],
 ['فیزیک','انرژی و توان چه تفاوتی دارند؟','physics-energy-power'],
 ['زمین‌شناسی','چرخهٔ آب چه مرحله‌هایی دارد؟','water-cycle'],
 ['فضا','چرا زمین فصل‌های مختلف دارد؟','earth-seasons'],
 ['اندازه‌گیری','یکاهای پایهٔ SI چه هستند؟','si-base-units']
].map(x=>Object.freeze(x)))
function audit(k=knowledge){
 const results=probes.map(([topic,question,expected])=>{
  const hit=k.lookup(question)
  const passed=hit?.id===expected&&hit.topic===topic&&typeof hit.answer==='string'&&hit.answer.length>0&&/^https:\/\//.test(hit.source?.url||'')
  return {topic,question,expected,passed:!!passed}
 })
 return {checked:results.length,passed:results.filter(x=>x.passed).length,
  failures:results.filter(x=>!x.passed).map(x=>x.topic),results}
}
module.exports={audit,probes}
if(require.main===module)console.log(JSON.stringify(audit(),null,2))
