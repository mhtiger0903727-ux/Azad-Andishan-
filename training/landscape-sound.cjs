const fs=require('node:fs'),sound=require('../ai/sound.js')
const {readLandscape}=require('./landscape-fa.js')
const [dir,seconds,...prompts]=process.argv.slice(2)
const net=JSON.parse(fs.readFileSync(dir+'/persian.json'))
const music=sound.render({seconds:seconds*prompts.length,nature:0,music:.85})
for(const [i,prompt] of prompts.entries()){
 const weather=readLandscape(net,prompt).weather
 const bed=sound.render({seconds:+seconds,seed:921+i,weather,music:0,nature:.8})
 for(let j=0;j<bed.length;j++)music[i*bed.length+j]=Math.tanh(music[i*bed.length+j]+bed[j])
}
process.stdout.write(sound.wav(music))
