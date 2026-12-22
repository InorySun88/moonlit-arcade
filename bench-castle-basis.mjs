// node --expose-gc bench-castle-basis.mjs [region IDs, default all 13]
// CPU structural test. For every actual placement, keep an independent Three
// matrix until construction finishes, then check that no cache eviction changed
// any of its 16 eventual GPU floats. This is not a browser timing benchmark.
import {readPainter} from './dist/district-painters.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
const selected=process.argv.slice(2).map(Number)
// Keep all-zone runs on the shared fixture. A filtered run only needs its painters.
if(selected.length)await Promise.all(selected.map(id=>readPainter(id)))
else await import('./test-district-painters.mjs')
const dist=new URL('./dist/',import.meta.url)
const read=name=>readFileSync(new URL(name,dist),'utf8')
let source=read('castle.js')
function once(needle,extra){
  assert.equal(source.split(needle).length,2,'Benchmark hook changed: '+needle)
  source=source.replace(needle,extra)
}
const dst='const dst=obj.instanceMatrix.array,start=obj.count*16'
const color='obj.setColorAt(obj.count++,part.tint)'
assert.equal(source.split(dst).length,2)
assert.equal(source.split(color).length,2)
const fill=source.slice(source.indexOf(dst)+dst.length,source.indexOf(color))
once('  const region=layout.area.id',`
  const stats=globalThis.basisStats={placements:0,writes:0,bytes:0}
  const refs=[],pages=[],expectedMatrix=new T.Matrix4(),p=V(),sz=V()
  const expectedQuat=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ')
  const output=new Float32Array(16),actual=new Uint32Array(output.buffer)
  const region=layout.area.id`)
once('matrixPage=new Float32Array(1024*9)','matrixPage=new Float32Array(1024*9);stats.bytes+=matrixPage.byteLength')
once('matrixOffset+=9','matrixOffset+=9;stats.writes++')
const begin='    cell.parts.push({x,y,z,matrixPage:linear.page'
once(begin,`
    const n=stats.placements++,page=n>>10,slot=(n&1023)*16
    if(!pages[page]){
      const words=new Uint32Array(1024*16)
      pages[page]={words,floats:new Float32Array(words.buffer)}
    }
    expectedMatrix.compose(p.set(x,y,z),expectedQuat.setFromEuler(euler.set(rx,rot,rz)),sz.set(w,h,d))
    for(let j=0;j<16;j++)if(!Object.is(matrix.elements[j],expectedMatrix.elements[j]))throw Error('full-precision matrix differs: '+n+'/'+j)
    expectedMatrix.toArray(pages[page].floats,slot)
    refs.push([cell,cell.parts.length])
`+begin)
const finish='  recentBasis.length=0'
once(finish,`
  for(let n=0;n<refs.length;n++){
    const [cell,slot]=refs[n],part=cell.parts[slot],dst=output,start=0
    ${fill}
    const expected=pages[n>>10].words,i0=(n&1023)*16
    for(let j=0;j<16;j++)if(actual[j]!==expected[i0+j])throw Error('packed matrix differs after construction: '+n+'/'+j)
  }
`+finish)
// Import the instrumented module in memory; don't overwrite production files.
source=source.replaceAll(/from '(\.\/[^']+)'/g,(_,s)=>"from '"+new URL(s,dist).href+"'")
const {buildCastle}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const ctx=vm.createContext({console,structuredClone})
for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(f),ctx,{filename:f})
globalThis.SoulGame=ctx.SoulGame
const {createJourney}=await import('./dist/rpg.js')
const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221)
const kit=solidKit(JSON.parse(read('sculta.json'))),lights=lighting(new T.Scene(),{})
const ids=selected.length?selected:Array.from({length:13},(_,i)=>i)
let total=0
for(const id of ids){
  assert(Number.isInteger(id)&&id>=0&&id<13)
  global.gc?.()
  const scene=new T.Group()
  buildCastle(scene,trip.area(id),kit,lights)
  const {placements,writes,bytes}=globalThis.basisStats
  const denseBytes=Math.ceil(placements/1024)*1024*16*4
  assert(placements>0&&writes<=placements&&bytes<denseBytes)
  total+=placements
  console.log(JSON.stringify({id,placements,writes,denseBytes,packedBytes:bytes}))
  scene.clear()
}
console.log(total+' placements match at full precision and after float32 expansion.')
