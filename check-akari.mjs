// CPU-only regression on the shipped skeleton and the real practice event stream.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from './dist/vendor/three.js'
import {V,solidKit} from './dist/geometry.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import {akari} from './dist/akari.js'
import {arcAt,footwork,gesture} from './dist/strikes.js'
import {loadTestRules} from './load-test-rules.mjs'

const read=f=>readFileSync('dist/'+f,'utf8')
loadTestRules(read)
const {G,catalog}=await import('./dist/rpg.js')
const {practice}=await import('./dist/practice.js')
const {cues}=await import('./dist/duel.js')
const data=JSON.parse(gunzipSync(readFileSync('dist/art/akari.bin')))
delete data.images;delete data.textures
for(const m of data.materials)delete m.map
const model=new T.ObjectLoader().parse(data)
const tex=Object.fromEntries(portraitMaps.map(k=>[k.split('-').at(-1),new T.Texture()]))
const hero=createYinling(tex,solidKit(JSON.parse(read('sculta.json')))),actor=akari(hero,model)
const knives=['Asanagi','Yunagi'].map(n=>model.getObjectByName(n))
const hands=knives.map(o=>o.parent),pelvis=model.getObjectByName('Pelvis')
assert.deepEqual(hands.map(h=>h.name),['RightHand','LeftHand'])
assert(knives.every(o=>o.userData.grip==='reverse'))
actor.show()
assert(!hero.rig.visible)
const soles=[],v=V()
model.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const p=m.geometry.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)<.021)soles.push([m,i])
})
let time=0
const dt=1/60
function walk(speed){
  hero.pose(time+=dt,dt,speed,0,0,0,()=>0)
  actor.walk(time,dt,speed)
  hero.root.updateMatrixWorld(true)
  let low=Infinity
  for(const [m,i] of soles)low=Math.min(low,m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).y)
  // The shared run lifts both of Yinling's boots 6.6 cm between steps.
  assert(low>=-.002&&low<.071,'boot height '+low)
  return low
}
for(const speed of [1.69,4.15,0]){
  let flight=false
  for(let i=0;i<120;i++)if(walk(speed)>.015&&i>36)flight=true
  assert.equal(flight,speed>2)
  assert(knives.every(o=>o.parent===pelvis))
}
actor.flourish()
for(let i=0;i<330;i++){
  walk(0)
  if(i===138)assert(knives.every((o,j)=>o.parent===hands[j]))
}
assert(knives.every(o=>o.parent===pelvis))

const edge=()=>({start:V(),end:V()}),blade={...edge(),second:edge()},target=V(0,1.18,actor.reach)
const edges=[blade,blade.second],previous=knives.map(()=>V())
function combat(pose,q=1){
  pose.family='daggers'
  hero.combat(time+=dt,pose)
  actor.combat(time,pose,blade,target,q)
}
for(let i=0;i<=66;i++){
  combat({},i/66)
  for(const [j,{end}] of edges.entries()){
    if(i)assert(end.distanceTo(previous[j])<.07,'knife jumped while drawing')
    previous[j].copy(end)
  }
}
assert(knives.every((o,j)=>o.parent===hands[j]))
assert(blade.end.x<-.3&&blade.second.end.x>.25&&blade.start.y>blade.second.start.y)
const player=G.newGame(178,'all-cards'),before=JSON.stringify(player)
const demo=practice(player,actor.family,undefined,actor)
for(const [school,index,hits] of [['twilight',0,2],['sleight',3,3],['swarm',8,10]]){
  demo.choose(school)
  const action={type:'play',index},result=demo.dispatch(action)
  assert(result.ok)
  const clip=cues(result.events,action,false,null,actor).find(c=>c.kind==='strike')
  assert.equal(clip.hits.length,hits)
  for(const h of clip.hits){
    const g=gesture(clip,h.at),feet=footwork(clip,h.at,g),arc=arcAt(clip,h.at)
    Object.assign(g,{x:arc.x,y:arc.y,reach:arc.reach})
    target.set(feet.side*actor.sideStep,1.18,actor.reach-.043*feet.brace)
    combat({motionPose:g,arc,feet,charge:1,swing:arc.reach})
    assert(edges[h.step%2].end.distanceTo(target)<.07,school+' hit '+h.step)
    assert(knives[0].getWorldPosition(v).distanceTo(knives[1].getWorldPosition(V()))>.09)
  }
  demo.deal()
  const deck=demo.state.loadouts.daggers
  assert(!G.arsenal.legal(demo.state,deck,'daggers')&&!deck.some(id=>catalog.cards[id].link))
}
demo.choose('twilight')
for(const id of ['weapon_daggers','arts_sleight_2','arts_twilight_5']){
  const index=demo.state.battle.hand.indexOf(id)
  assert(index>=0&&demo.dispatch({type:'play',index}).ok,id)
}
assert.equal(demo.state.battle.block,0)
demo.choose('swarm')
const action={type:'play',index:9},borrowed=demo.dispatch(action)
const strikes=cues(borrowed.events,action,false,null,actor).filter(c=>c.kind==='strike'&&!c.magic)
assert(strikes.length>1&&strikes.every(c=>c.family==='daggers'&&!c.ranged))
assert.equal(JSON.stringify(player),before)
actor.hide()
assert(hero.rig.visible&&!model.parent)
console.log('Akari walk, run, butterfly, reverse draw, three schools and borrowed strikes passed.')
