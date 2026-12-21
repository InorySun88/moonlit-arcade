// node bench-placement-bounds.mjs --edges                   # small affine edge cases only
// node --expose-gc bench-placement-bounds.mjs              # exact, all 13 regions
// node --expose-gc bench-placement-bounds.mjs --time 10 11 7 # time just the recorded bounds calls
// No browser, GPU or frame timing. Uses the shipping kit, rules and seeded campaign.
import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import vm from 'node:vm'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'

const argv=process.argv.slice(2),timed=argv[0]==='--time',edges=argv[0]==='--edges'
if(timed||edges)argv.shift()
if(edges)assert.equal(argv.length,0)
const ids=edges?[]:argv.length?argv.map(Number):timed?[10,11,7]:Array.from({length:13},(_,i)=>i)
assert(ids.every(i=>Number.isInteger(i)&&i>=0&&i<13))
const dist=new URL('./dist/',import.meta.url),read=name=>readFileSync(new URL(name,dist),'utf8'),json=name=>JSON.parse(read(name))
const hook='cell.bounds.union(placementBounds(bounds,g.boundingBox,matrix))'
const castle=read('castle.js')
assert.equal(castle.split(hook).length,2,'placement hook changed')
registerHooks({load(url,ctx,next){
  const result=next(url,ctx)
  return url===new URL('castle.js',dist).href?{...result,source:castle.replace(hook,
    'cell.bounds.union(globalThis.checkPlacement(bounds,g.boundingBox,matrix))')+'\nexport {placementBounds}\n'}:result
}})
const rules=vm.createContext({console,structuredClone})
for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(f),rules,{filename:f})
globalThis.SoulGame=rules.SoulGame
const {createJourney}=await import('./dist/rpg.js'),{buildCastle,placementBounds}=await import('./dist/castle.js')
const trip=!edges&&createJourney(json('rules/world-map.json'),buildMap(json('area.json')),null,221)
const kit=!edges&&solidKit(json('sculta.json')),lights=!edges&&lighting(new T.Scene(),{})
const native=(out,b,m)=>out.copy(b).applyMatrix4(m),expected=new T.Box3()
const sameVector=(a,b)=>Object.is(a.x,b.x)&&Object.is(a.y,b.y)&&Object.is(a.z,b.z)
const sameBox=(a,b)=>sameVector(a.min,b.min)&&sameVector(a.max,b.max)
// This is a bound on the tested inputs, not a limit imposed on the game.
// Products stay below overflow; empty boxes bypass the corner arithmetic.
const limit=2**32,within=n=>Math.abs(n)<=limit
const bounded=v=>within(v.x)&&within(v.y)&&within(v.z)
function compare(out,box,matrix,label){
  const e=matrix.elements
  if(e[3]!==0||e[7]!==0||e[11]!==0||e[15]!==1||!e.every(within)||
    (!box.isEmpty()&&(!bounded(box.min)||!bounded(box.max)))){
    throw Error('outside the finite, bounded affine test domain: '+label())
  }
  placementBounds(out,box,matrix);native(expected,box,matrix)
  if(!sameBox(out,expected))assert.deepEqual(out,expected,label())
}
let total=0

for(const id of ids){
  const boxes=[],matrices=[],recorded=new Map()
  let placements=0
  const label=()=>`region ${id}, placement ${placements}`
  globalThis.checkPlacement=(out,box,matrix)=>{
    compare(out,box,matrix,label)
    if(timed){
      let copy=recorded.get(box)
      if(!copy||!sameBox(copy,box))recorded.set(box,copy=box.clone())
      boxes.push(copy);matrices.push(matrix.clone())
    }
    placements++
    return out
  }
  global.gc?.()
  const layer=new T.Group()
  buildCastle(layer,trip.area(id),kit,lights)
  layer.clear()
  assert(placements>0)
  total+=placements
  if(!timed){console.log('region',id,placements,'matched');continue}
  global.gc?.()
  function replay(fn){
    const out=new T.Box3(),start=performance.now()
    let sum=0
    for(let i=0;i<placements;i++){
      const {min:a,max:b}=fn(out,boxes[i],matrices[i])
      sum+=a.x+b.x+a.y+b.y+a.z+b.z
    }
    return {ms:performance.now()-start,sum}
  }
  const samples=new Map([[native,[]],[placementBounds,[]]])
  let sum
  for(let n=0;n<14;n++)for(const fn of n%2?[placementBounds,native]:[native,placementBounds]){
    const row=replay(fn)
    sum??=row.sum;assert.equal(row.sum,sum)
    if(n>=3)samples.get(fn).push(row.ms)
  }
  const median=fn=>samples.get(fn).sort((a,b)=>a-b)[5].toFixed(2)
  console.log('region',id,placements,'matched; median real-input replay ms (11 each):',median(native),'->',median(placementBounds))
}
// Small affine controls, including shear, cancellation, a reflection,
// non-uniform rotated scales, signed zero, and empty or flat boxes.
const V=(...a)=>new T.Vector3(...a)
const boxes=[new T.Box3(),new T.Box3(V(-2,-0,-4),V(3,+0,5)),new T.Box3(V(-5,-1.75,-2),V(.0625,3.25,8))]
const skew=new T.Matrix4().set(1,-.25,.5,limit,-2,3,-4,-limit,.125,-2,1,-0,0,0,0,1)
const q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const rotated=new T.Matrix4().compose(V(3.5,-2.25,9),q(-.61,.43,1.07),V(-.31,2.75,.009))
const matrices=[new T.Matrix4(),new T.Matrix4().makeScale(-1,0,2).setPosition(-0,0,-0),skew,rotated]
const out=new T.Box3()
for(const [i,b] of boxes.entries())for(const [j,m] of matrices.entries())compare(out,b,m,()=>`affine fixture ${i}/${j}`)

let seed=221
const signed=()=>2*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-1
for(let n=0;n<256;n++){
  const b=new T.Box3().setFromPoints([V(30*signed(),signed(),signed()),V(19*signed(),signed(),signed())])
  const m=new T.Matrix4().compose(V(2600*signed(),70*signed(),2600*signed()),
    q(Math.PI*signed(),Math.PI*signed(),Math.PI*signed()),V(3*signed(),.18*signed(),36*signed()))
  compare(out,b,m,()=>`bounded affine control ${n}`)
}
console.log(boxes.length*matrices.length+256,'bounded affine controls matched, including signed zero.')
if(!edges)console.log(total,'authored placement bounds matched the eight-corner reference.')
