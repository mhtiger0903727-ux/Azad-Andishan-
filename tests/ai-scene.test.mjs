import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const html=readFileSync(process.argv[2],'utf8')
let pixels
const elements={}, selects=[]
function element(){return {style:{},selectedIndex:0,add(){},append(){},setAttribute(){}}}
const document={
 querySelector(key){return elements[key]??=element()},
 createElement(key){const item=element();if(key==='select')selects.push(item);return item},
 addEventListener(name,fn){this[name]=fn}
}
Object.assign(document.querySelector('canvas'),{
 getContext(){return {createImageData(){return {data:new Uint8ClampedArray(128*128*4)}},putImageData(im){pixels=im.data}}},
 toDataURL(){return 'data:image/png;base64,'+Buffer.from(pixels).toString('base64')}
})
runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,Option:class{}})
assert.equal(selects.length,6)
const initial=pixels
elements['#shuffle'].onclick()
assert.notDeepEqual(pixels,initial)
for(const i of [0,2,4])selects[i].selectedIndex=4
document.change()
assert.equal(elements['#save'].hidden,true)
selects[0].selectedIndex=1
document.change()
assert.equal(elements['#save'].hidden,false)
assert(pixels.some((v,i)=>i%4===0&&v<220))
console.log('Offline demo JS and pixel buffer passed')
