const fs=require('node:fs'),{faFeatures}=require('./landscape-fa.js')
const groups=[['غروب','غروبی','شفق','عصر','عصرگاهی'],['روز','روشن','روزانه','صبح','صبحگاهی','ظهر'],['شب','شبانه','تاریک','شبهنگام'],['درخت','کاج','جنگل','درختان','جنگلی','کاجستان'],['ماه','خورشید','آفتاب','مهتاب','ماهتاب','آفتابی','مهتابی']]
const net={w:Object.create(null),vocab:groups.flat().concat(['غروبگاه','روزهنگام','شبانگاه','درختی','ماهتابی'])}
const rows=[]
for(const [i,group] of groups.entries())for(const w of group){
 rows.push([faFeatures(w,false),i===4?5:i])
 if(i>2)rows.push([faFeatures(w,true),i===3?4:6])
}
let seed=485
for(const [keys] of rows)for(const k of keys)net.w[k]??=Array.from({length:7},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5)*.01)
for(let epoch=0;epoch<140;epoch++)for(const [keys,y] of rows){
 const a=Array(7).fill(0)
 for(const k of keys)net.w[k].forEach((w,i)=>a[i]+=w)
 const prob=a.map(Math.exp),sum=prob.reduce((a,b)=>a+b)
 for(const k of keys)for(let i=0;i<7;i++)net.w[k][i]+=.045*(+(i===y)-prob[i]/sum)
}
console.log({examples:rows.length,features:Object.keys(net.w).length})
fs.writeFileSync(process.argv[2]+'/persian.json',JSON.stringify(net))
