// node --expose-gc check-sector-bounds.mjs [dist-directory] [area IDs...]
// Real Three / map painters. No GL context, hardware timing or heap-size cutoff.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setImmediate as nextTurn} from 'node:timers/promises'
import {loadTestRules} from './load-test-rules.mjs'

assert.equal(typeof global.gc,'function','Run with node --expose-gc')
const dist=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('./dist/',import.meta.url)
const read=p=>readFileSync(new URL(p,dist),'utf8')
loadTestRules(read)
const [T,{createJourney},{buildMap},{readPainter},{solidKit},{lighting},{buildCastle}]=await Promise.all(
  ['vendor/three.js','rpg.js','area.js','district-painters.js','geometry.js','light.js','castle.js'].map(p=>import(new URL(p,dist))))
const kit=solidKit(JSON.parse(read('sculta.json')))
const ids=process.argv.length>3?process.argv.slice(3).map(Number):[0,1,2,3,9]

async function collect(){for(let i=0;i<4;i++){await nextTurn();global.gc()}}
async function check(id){
  const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221)
  const map=trip.area(id),scene=new T.Scene(),lights=lighting(scene,{})
  await readPainter(id)
  // These are boxes unioned during placement and then finalized as culling
  // spheres, not independent geometry/mesh bounding boxes.
  const accumulated=new WeakSet(),refs=[]
  const proto=T.Box3.prototype,union=proto.union,end=proto.getBoundingSphere
  proto.union=function(b){accumulated.add(this);return union.call(this,b)}
  proto.getBoundingSphere=function(s){
    if(accumulated.has(this))refs.push(new WeakRef(this))
    return end.call(this,s)
  }
  let castle
  try{castle=buildCastle(scene,map,kit,lights)}
  finally{proto.union=union;proto.getBoundingSphere=end}
  assert.ok(refs.length,'Expected real sector bounds for area '+id)
  await collect()
  const keep=!!(map.curtain||map.avenuePlan||map.chapel)
  const alive=refs.filter(r=>r.deref())
  assert.equal(alive.length,keep?refs.length:0,map.area.name+' retained the wrong set of sector boxes')

  // Exercise the actual box-reading cutaways after GC, including above/below
  // street and chapel nave/apse height tests. Count real accesses on a sample.
  let reads=0
  for(let i=0;i<alive.length;i+=Math.max(1,Math.floor(alive.length/64))){
    const box=alive[i].deref()
    for(const key of ['min','max']){
      const value=box[key]
      Object.defineProperty(box,key,{configurable:true,get(){reads++;return value}})
    }
  }
  const first=map.zones.get(0),t=first.center||first.cells[0]
  const camera=new T.PerspectiveCamera(56,16/9,.12,1960)
  const at=(x,y,z,h,cam=camera)=>{
    camera.position.set(x,y,z);camera.lookAt(x+1,y-1,z-5);camera.updateMatrixWorld()
    castle.update(camera.position,.016,cam,h)
  }
  at(t.x,t.h+1.68,t.z,t.h)
  assert.ok(scene.children.some(o=>o.name==='Castle masonry'&&o.visible&&o.count),'No masonry rendered at entrance')
  for(const wet of [0,1]){
    lights.U.wet.value=wet
    for(const [x,h,z] of [[0,9,-18],[0,-12,-200],[0,33,-406],[0,60,-660],[100,-2,-400]])at(x,h+1.68,z,h)
  }
  // A pose reached on foot reuses the distances gathered some metres back. It
  // must submit exactly what the same pose submits after a jump from far away.
  const submitted=()=>scene.children.filter(o=>o.name==='Castle masonry').map(o=>[o.visible,o.count,o.layers.mask,
    o.instanceMatrix.array.slice(0,o.count*16),o.instanceColor?.array.slice(0,o.count*3)].join()).join('\n')
  for(const step of [3,7,11,19]){
    at(t.x,t.h+1.68,t.z,t.h)
    for(let d=1;d<=step;d++)at(t.x,t.h+1.68,t.z-d,t.h)
    const walked=submitted()
    at(5000,1,5000,0);at(t.x,t.h+1.68,t.z-step,t.h)
    assert.ok(walked===submitted(),'Walking '+step+' m changed the masonry drawn in area '+id)
  }
  lights.sky.material.uniforms.stage.value=1
  at(castle.stages[0],2,4,0,null)
  assert.equal(reads>0,keep,'Expected the retained bounds to be exercised only on cutaway maps')
  console.log(map.area.number+' '+map.area.name+': '+alive.length+'/'+refs.length+' sector boxes retained')
}
for(const id of ids){await check(id);await collect()}
