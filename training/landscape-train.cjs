const fs=require('node:fs'),{faFeatures}=require('./landscape-fa.js')
const net=require('./landscape-words.js')(faFeatures)
console.log({features:Object.keys(net.w).length})
fs.writeFileSync(process.argv[2]+'/persian.json',JSON.stringify(net))
