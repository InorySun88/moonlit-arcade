// node --expose-gc bench-map-inventory.mjs (run identically on both revisions).
// Real district constructors and a portrait entry-side probe, not a GPU/FPS test.
import './test-district-painters.mjs'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {buildMap} from './dist/area.js'
import {buildCastle} from './dist/castle.js'
import {lighting} from './dist/light.js'
import {solidKit} from './dist/geometry.js'
import {districtOrder} from './dist/regions.js'
import * as T from './dist/vendor/three.js'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
const box=vm.createContext({structuredClone,console})
for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(f),box)
globalThis.SoulGame=box.SoulGame
const {createJourney}=await import('./dist/rpg.js')
const json=name=>JSON.parse(read(name+'.json'))
const trip=createJourney(json('rules/world-map'),buildMap(json('area')),undefined,221)
const kit=solidKit(json('sculta')),lights=lighting(new T.Scene(),{})
function survey(id){
  const scene=new T.Scene(),t=performance.now(),map=trip.area(id),nav=performance.now()
  const world=buildCastle(scene,map,kit,lights),end=performance.now()
  const c=new T.PerspectiveCamera(48,375/812,.035,2500)
  const p=map.ports[0]?.cell||map.zones.get(0)?.center||map.tiles.values().next().value
  c.position.set(p.x,p.h+2,p.z+4);c.lookAt(p.x,p.h+1,p.z);c.updateMatrixWorld()
  world.update(c.position,0,c,p.h)
  const meshes=scene.children.filter(o=>o.name==='Castle masonry'),hash=createHash('sha256')
  let capacity=0,visible=0,bytes=0
  for(const o of meshes){
    capacity+=o.instanceMatrix.count;visible+=o.count
    hash.update(String(o.count)+':')
    for(const attr of [o.instanceMatrix,o.instanceColor]){
      if(!attr)continue
      bytes+=attr.array.byteLength
      hash.update(Buffer.from(attr.array.buffer,attr.array.byteOffset,o.count*attr.itemSize*4))
    }
  }
  return {number:map.area.number,rooms:map.zones.size,blocks:map.blocks.length,navMs:+(nav-t).toFixed(1),
    buildMs:+(end-nav).toFixed(1),batches:meshes.length,capacity,visible,bytes,prefix:hash.digest('hex')}
}
for(const {id} of districtOrder){global.gc?.();console.log(JSON.stringify(survey(id)))}
