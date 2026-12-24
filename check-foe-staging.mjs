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
  assert(sourceOnly.length&&bufferRefs.length&&mounted.length)
  // Joints that share a surface are drawn together: their own outputs are staging too.
  const kept=mounted.filter(w=>visible.has(w.deref()))
  sourceOnly.push(...mounted.filter(w=>!visible.has(w.deref())))
  // Non-singleton source buffers can be shared: only staging-only data must disappear.
  const unused=bufferRefs.filter(w=>!liveBuffers.has(w.deref()))
  assert(unused.length)
  const released=sourceOnly.filter(w=>!visible.has(w.deref()))
  assert(released.length)
  for(let i=0;i<7;i++){await turn();global.gc()}
  assert(released.every(w=>!w.deref()),id+' retained merged source geometry')
  assert(unused.every(w=>!w.deref()),id+' retained source-only backing buffers')
  assert(kept.every(w=>visible.has(w.deref())),id+' lost an attached output')
  actor.pose(.4);actor.release()
  console.log(id+': released '+released.length+' merged source geometries; kept '+visible.size+' mounted outputs')
}
delete globalThis.observeFoeJoin
