const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const root=process.argv[2], engine=require('../training/landscape.js')
const m=engine.landscapeModel(JSON.parse(fs.readFileSync(root+'/weights.json')))
for(let i=0;i<6;i++){
 const args=[m,i%3,i<3,915+i,true]
 const pixels=Buffer.from(engine.landscape(...args))
 assert.equal(pixels.length,600*400*4)
 assert(pixels.equals(Buffer.from(engine.landscape(...args))))
 assert(!pixels.equals(Buffer.from(engine.landscape(m,i%3,i>=3,915+i,true))))
 assert(!pixels.equals(Buffer.from(engine.landscape(m,i%3,i<3,915+i,false))))
 fs.writeFileSync(root+'/'+i+'.rgba',pixels)
}
