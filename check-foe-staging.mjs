// Run separately with: node --expose-gc check-foe-staging.mjs (Node 22.15+).
// Observe the actual join inputs without keeping the inputs or their buffers alive.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {setImmediate as turn} from 'node:timers/promises'
import {Texture} from './dist/vendor/three.js'

assert.equal(typeof global.gc,'function','run with --expose-gc')
const source=new URL('./dist/geometry.js',import.meta.url).href
const consumer=new URL('./dist/foes.js',import.meta.url).href
const observed=source+'?observe-foe-join'
registerHooks({
  resolve(spec,ctx,next){
    if(ctx.parentURL===consumer&&spec==='./geometry.js')return {shortCircuit:true,url:observed}
    return next(spec,ctx)
  },
  load(url,ctx,next){
    if(url!==observed)return next(url,ctx)
    const ref=JSON.stringify(source)
    return {format:'module',shortCircuit:true,source:
      'export * from '+ref+';import {join as merge} from '+ref+';'+
      'export function join(group){const out=merge(group);globalThis.observeFoeJoin(group,out);return out}'}
  }
})
const {createFoe}=await import('./dist/foes.js')
for(const id of ['court_ember','lord_0']){
  const sourceOnly=[],mounted=[],bufferRefs=[]
  globalThis.observeFoeJoin=(group,out)=>{
    mounted.push(new WeakRef(out))
    for(const g of group)if(g!==out){
      sourceOnly.push(new WeakRef(g))
      for(const a of [g.index,...Object.values(g.attributes)])if(a)bufferRefs.push(new WeakRef(a.array.buffer))
    }
  }
  const tex=new Proxy({},{get:(o,k)=>o[k]??(o[k]=new Texture())})
  const actor=createFoe(id,tex),visible=new Set(),liveBuffers=new WeakSet()
  actor.root.traverse(o=>{if(o.isMesh){visible.add(o.geometry)
    for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])if(a)liveBuffers.add(a.array.buffer)
  }})
  assert(sourceOnly.length&&bufferRefs.length&&mounted.length&&mounted.every(w=>visible.has(w.deref())))
  // Non-singleton source buffers can be shared: only staging-only data must disappear.
  const unused=bufferRefs.filter(w=>!liveBuffers.has(w.deref()))
  assert(unused.length)
  const released=sourceOnly.filter(w=>!visible.has(w.deref()))
  assert(released.length)
  for(let i=0;i<7;i++){await turn();global.gc()}
  assert(released.every(w=>!w.deref()),id+' retained merged source geometry')
  assert(unused.every(w=>!w.deref()),id+' retained source-only backing buffers')
  assert(mounted.every(w=>visible.has(w.deref())),id+' lost an attached output')
  actor.pose(.4);actor.release()
  console.log(id+': released '+released.length+' merged source geometries; kept '+visible.size+' mounted outputs')
}
delete globalThis.observeFoeJoin

// Old, per-sheet allocation must fail here even though the rendered indices match.
// Observe real join inputs from the two room-7 foes twice. The shared registry is
// weak so the assertion itself does not keep any actor or previous build alive.
const {sheetGridIndex,dressHair}=await import('./dist/hair.js')
const {random}=await import('./dist/geometry.js')
function topology(a,width,segments){
  const stride=width+1,vertices=stride*(segments+1)
  assert.equal(a.constructor,vertices>65535?Uint32Array:Uint16Array)
  assert.equal(a.length,width*segments*6)
  for(let i=0;i<a.length;i+=6){
    const cell=i/6,first=Math.floor(cell/width)*stride+cell%width,next=first+stride
    if(a[i]!==first||a[i+1]!==next||a[i+2]!==first+1||
       a[i+3]!==next||a[i+4]!==next+1||a[i+5]!==first+1)assert.fail('wrong winding or stride')
  }
}
// Equal element counts do not imply the same stride. Test the restart boundary too.
for(const [w,s] of [[2,4],[4,2],[254,256],[255,255]])topology(sheetGridIndex(w,s).array,w,s)
function layout(g){
  const f=g.attributes.fibre
  if(!f||f.getX(0)!==0||f.getY(0)!==0)return
  const width=Math.round(1/f.getX(1)),segments=f.count/(width+1)-1
  // Sheets carry a regular 0..1 strip in fibre.xy. Exclude scalp/cap primitives.
  if(!Number.isInteger(segments)||width<1||width+1>=f.count||
     f.getX(width)!==1||f.getX(width+1)!==0||f.getY(width+1)!==Math.fround(1/segments))return
  return [width,segments]
}
const generations=new WeakMap()
let serial=0
for(let round=0;round<2;round++)for(const id of ['mob_1_3','mob_1_9']){
  const layouts=new Map(),owned=new Set()
  serial++
  globalThis.observeFoeJoin=(group,out)=>{
    for(const g of group){
      const dims=layout(g)
      if(!dims)continue
      const a=g.index.array,b=a.buffer,k=dims.join('x')
      assert.equal(g.index.itemSize,1);assert.equal(g.index.normalized,false)
      topology(a,...dims)
      assert(!generations.has(b)||generations.get(b)===serial,'atlas leaked across builds')
      generations.set(b,serial)
      let pool=layouts.get(k)
      if(!pool)layouts.set(k,pool={buffers:new Set(),n:0,solo:[]})
      if(g===out){pool.solo.push(b);owned.add(g)}
      else{pool.n++;pool.buffers.add(b)}
    }
  }
  const tex=new Proxy({},{get:(o,k)=>o[k]??(o[k]=new Texture())})
  const actor=createFoe(id,tex),mounted=new Set()
  actor.root.traverse(o=>{if(o.isMesh)mounted.add(o.geometry)})
  let sharedLayouts=0,forwarded=0
  for(const [k,{buffers,n,solo}] of layouts){
    if(n>1){sharedLayouts++;assert.equal(buffers.size,1,id+' allocated duplicate '+k+' indices')}
    for(const b of solo){
      assert(!buffers.has(b)&&solo.indexOf(b)===solo.lastIndexOf(b),'mounted hair index aliases another sheet')
      if(n)forwarded++
    }
  }
  assert(sharedLayouts>1&&layouts.has('8x24'),id+' did not exercise repeated hair sheets')
  if(id==='mob_1_9')assert(forwarded>0,'expected a singleton alongside grouped copies of its topology')
  for(const g of owned)assert(mounted.has(g),'singleton test must inspect a live mesh')
  actor.pose(.125);actor.pose(.4);actor.release()
}
delete globalThis.observeFoeJoin
// Silverling and other direct callers retain private editable sheet indices.
// Two swept-temple locks suffice; stop before constructing the rest of her model.
const reached=Symbol('observed two private locks'),privateSheets=[]
assert.throws(()=>dressHair({tex:{pearl:new Texture()},head:{},hair:{},front:{},rand:random(),add(g){
  if(layout(g)?.join('x')!=='8x24')return
  privateSheets.push(g.index.array)
  if(privateSheets.length===2)throw reached
}}),e=>e===reached)
assert.notEqual(privateSheets[0].buffer,privateSheets[1].buffer)
console.log('Hair-sheet topology: same-build staging only, independent live singleton/player indices, two encounters, exact winding and index widths')

// The first courtyard boss must release its source while its decoded scene is still mounted.
await import('./check-moonbreaker-buffer.mjs')
