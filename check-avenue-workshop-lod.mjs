// node check-avenue-workshop-lod.mjs — no GL needed. Start a real game, open the
// first city gate, and inspect the scene actually built on entering the Avenue.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {enterCity} from './test-city-entry.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {buildCastle} from './dist/castle.js'
import {readPainter} from './dist/district-painters.js'

const read=p=>readFileSync(new URL('./dist/'+p,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js')
const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221)
enterCity(trip)
await readPainter(1)
const scene=new T.Scene(),lights=lighting(scene,{})
const kit=solidKit(JSON.parse(read('sculta.json'))),castle=buildCastle(scene,trip.map,kit,lights)
// Both the near carving and its distant relief must draw the original triangle
// stream, including UV/normal seams, without storing a private vertex per corner.
const shapes=new Set(scene.children.filter(o=>o.name==='Castle masonry').map(o=>o.geometry))
function sameCorners(g,src,order){
  if(!g.index||g.index.count!==order.length||g.attributes.position.count>=order.length)return false
  for(const key of ['position','normal','uv']){
    const a=g.attributes[key],b=src.attributes[key]
    if(!a||a.itemSize!==b.itemSize)return false
    for(let j=0;j<order.length;j++)for(let k=0;k<b.itemSize;k++)
      if(!Object.is(a.array[g.index.array[j]*a.itemSize+k],b.array[order[j]*b.itemSize+k]))return false
  }
  return true
}
for(const name of ['star','ogive']){
  const src=kit[name],n=src.attributes.position.count,all=Array.from({length:n},(_,i)=>i)
  assert.equal(src.index,null,'do not change the kit shared with other districts')
  const front=all.filter(i=>src.attributes.normal.getZ(i-i%3)>.999)
  for(const [kind,order] of [['near',all],['far',front]]){
    assert([...shapes].some(g=>sameCorners(g,src,order)),name+' '+kind+' no longer draws the original indexed corners')
  }
}
const models=new Map(scene.children.filter(o=>o.name==='Castle masonry'&&o.geometry?.name.startsWith('Cellar / '))
  .map(mesh=>[mesh.geometry.name.slice('Cellar / '.length),mesh]))
// Sample both wall bays (25 m) and stock (27 m). They retire before the 28 m
// district LOD threshold. The high-detail original must still exist in each case.
for(const name of ['ochre vault','wall arms','votive shade','tools','barrels','pikes']){
  assert(models.has(name),'Missing near model: '+name)
  assert(!models.has(name+' (far)'),'Unreachable far model allocated: '+name)
}
// Long floor decorations from exactly the same workshop API still need their LODs.
const floor=['vine border','slotted drain','floor vintage','floor water']
for(const name of floor)for(const suffix of ['',' (far)'])assert(models.has(name+suffix),'Missing floor model: '+name+suffix)
const used=new Set()
for(const z of trip.map.zones.values()){
  const cell=z.center||z.cells[0]
  castle.update(new T.Vector3(cell.x,cell.h+1.62,cell.z),0,undefined,cell.h)
  for(const name of floor)if(models.get(name+' (far)').count)used.add(name)
  if(used.size===floor.length)break
}
assert.equal(used.size,floor.length,'A legitimate distant floor stopped drawing')
console.log('Avenue: close walls and stock have near geometry only; all four long-range floor LODs remain drawable.')
