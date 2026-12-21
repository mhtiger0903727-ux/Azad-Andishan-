const {decoder}=require('../ai/persian-core'),fs=require('node:fs')
const generate=decoder(require('../ai/fa-core-v1.json'))
const rows=JSON.parse(fs.readFileSync(0,'utf8'))
const stats={},errors=[]
for(const [group,q,a] of rows){
 if(group>1)continue
 const key=(group===0?'test':'validation')+' '+q[0]
 const s=stats[key]??={exact:0,total:0}
 s.total++
 let actual
 try{actual=generate(q)}catch{actual=[]}
 if(actual.join(' ')===a.slice(0,-1).join(' '))s.exact++
 else errors.push([q,actual.join(' ')])
}
console.log(stats,errors.slice(0,3))
if(!Object.keys(stats).length||Object.values(stats).some(s=>s.exact/s.total<.90))process.exitCode=1
