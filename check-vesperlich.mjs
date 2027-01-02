// node check-vesperlich.mjs — paired release, actual combat and its presentation clock.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {loadTestRules} from './load-test-rules.mjs'
import {modelFile} from './dist/character-assets.js'
import {createFoe} from './dist/foes.js'
import * as T from './dist/vendor/three.js'

const bytes=f=>readFileSync(new URL('./dist/'+f,import.meta.url))
loadTestRules(f=>bytes(f).toString())
const {G,catalog}=await import('./dist/rpg.js')
const {practice,opponents}=await import('./dist/practice.js')
const {cues}=await import('./dist/duel.js')
const id='raid_vesperlich',boss=catalog.monsters[id]
assert.equal(opponents[3][0],'lord_3')
assert.equal(opponents.flat().filter(x=>x===id).length,1)
assert(opponents[3].includes(id)&&boss.raid&&boss.zone===3)
assert(!Object.keys(G.MONSTERS).includes(id)&&!Object.keys(catalog.monsters).includes(id))
assert.equal(Object.keys(boss.phases).length,7)
for(const {art} of Object.values(boss.phases))assert.equal(bytes(art).toString('ascii',8,12),'WEBP')

const spans={Idle:60,Walk:30,Run:14,Rake:39,StarLance:63,Syzygy:49,Guard:23,Chant:40,Eclipse:63,Inversion:81,Hurt:12,Recover:67,Fall:40}
const contact={Rake:[13],StarLance:[31],Syzygy:[13,27],Eclipse:[31],Inversion:[44]}
let previous,triangles=0
for(const tier of ['lite','full']){
  const data=bytes('art/cast/'+modelFile(id,tier)),end=20+data.readUInt32LE(12)
  const g=JSON.parse(data.toString('utf8',20,end))
  const rig=g.skins[0].joints.map(i=>g.nodes[i].name),mats=g.materials.map(m=>m.name)
  assert.equal(new Set(rig).size,95)
  assert.equal(mats.length,11)
  assert.equal(g.images.length,4)
  assert(g.images.every(x=>!x.uri&&g.bufferViews[x.bufferView].byteLength>1000))
  assert.deepEqual(g.animations.map(c=>c.name),Object.keys(spans))
  for(const a of g.animations){
    assert.equal(a.extras.fps,30)
    assert.deepEqual(a.extras.impactFrames,contact[a.name]||[])
    assert.equal(Math.round(Math.max(...a.samplers.map(s=>g.accessors[s.input].max[0]))*30),spans[a.name])
  }
  // A tier change must not change the pose between marks either.
  const timeline=createHash('sha256')
  for(const a of g.animations)for(const {sampler,target} of a.channels){
    const {input,output,interpolation}=a.samplers[sampler]
    timeline.update(JSON.stringify([a.name,g.nodes[target.node].name,target.path,interpolation]))
    for(const index of [input,output]){
      const v=g.bufferViews[g.accessors[index].bufferView],start=end+8+v.byteOffset
      timeline.update(data.subarray(start,start+v.byteLength))
    }
  }
  const pair={rig,mats,motion:timeline.digest('hex')}
  if(previous)assert.deepEqual(pair,previous)
  previous=pair
  const array=(index,C)=>{
    const a=g.accessors[index],v=g.bufferViews[a.bufferView]
    return new C(data.buffer,data.byteOffset+end+8+v.byteOffset+(a.byteOffset||0),a.count*4)
  }
  let count=0,blended=0
  const used=new Set()
  for(const p of g.meshes[0].primitives){
    count+=g.accessors[p.indices].count/3
    const weights=array(p.attributes.WEIGHTS_0,Uint16Array),joints=array(p.attributes.JOINTS_0,Uint8Array)
    assert.equal(weights.length,joints.length)
    for(let i=0;i<weights.length;i+=4){
      assert.equal(weights[i]+weights[i+1]+weights[i+2]+weights[i+3],65535)
      for(let j=i;j<i+4;j++)if(weights[j])used.add(joints[j])
      if(weights[i+1])blended++
    }
  }
  assert.deepEqual(rig.filter((k,i)=>!used.has(i)),['Origin','Clavicle_R','Clavicle_L','Meridian'])
  assert(blended>1000&&count>triangles)
  triangles=count
  console.log(tier,count,'triangles,',blended,'vertices with multiple influences')
}

const foe=createFoe(id,{}),actors=new Map([['unit_0',foe]]),seen=new Set()
foe.id=id
function dispatch(m,index){
  const action=index<0?{type:'endTurn'}:{type:'play',index},r=m.dispatch(action)
  assert(r.ok,r.reason)
  const clips=cues(r.events,action,true,actors)
  for(const c of clips.filter(c=>c.kind==='enemy')){
    seen.add(c.move)
    assert.equal(Math.round(c.span*30),spans[c.move])
    if(c.move==='Guard')assert(!c.hits.length)
    else assert.deepEqual(c.hits.map(h=>Math.round(30*h.at)),contact[c.move].slice(0,c.hits.length))
  }
  if(r.events.some(e=>e.type==='shield-break')&&!r.events.some(e=>e.type==='enemy-death'))
    assert(clips.some(c=>c.kind==='break'&&c.phase==='broken'))
  return r.events
}
const player=G.newGame(1834,'all-cards'),original=JSON.stringify(player)
for(const phase of [1,2,3]){
  const m=practice(player)
  m.match(id,'raid',phase)
  const b=m.state.battle,e=b.enemies[0]
  assert(!b.freePractice&&m.trial&&e.violet===G.court.shieldSize(e))
  assert.equal(m.opening.id,'phase_'+phase)
  const events=dispatch(m,-1)
  assert(events.some(x=>x.type==='enemy-windup'&&x.charged&&x.skillId==='phase_'+phase))
  assert(m.state.hp<player.maxhp&&!e.violet)
}
// Same real deck and seed. For the complete interrupt run, deliberately
// withhold a lethal finisher: a single paid attack can now kill through the
// second shield thanks to the player's retained school resources. To witness
// all three phases, spend smaller legal attacks and let a queued phase rise.
function allPhases(m,preferred){
  const s=m.state,b=s.battle,e=b.enemies[0],move=G.definition(s,b.hand[preferred])
  if(e.stage?.id!=='phase_2')return preferred
  if(e.thresholdDone.includes('phase_3'))return -1 // give the queued third phase its actual window
  const alternative=move?.name==='天坠·启明'?'焰环':!e.violet&&move?.name==='回环·深渊'?'走电':null
  if(!alternative)return preferred
  const exact=b.hand.findIndex((uid,i)=>G.definition(s,uid)?.name===alternative&&!G.cardReason(s,i))
  if(exact>=0)return exact
  const other=b.hand.findIndex((uid,i)=>i!==preferred&&G.definition(s,uid)?.move?.power&&!G.cardReason(s,i))
  return other>=0?other:-1
}
for(const cap of [100,1000]){
  const m=practice(player),breaks=[],phases=[]
  m.match(id,'raid',0)
  for(let i=0;i<135&&!m.receipt;i++){
    const preferred=m.state.battle.heat>=cap?-1:G.combos.hint(m.state)
    const events=dispatch(m,cap===1000?allPhases(m,preferred):preferred)
    for(const e of events){if(e.type==='shield-break')breaks.push(e.skill);if(e.type==='boss-phase')phases.push(e.id)}
  }
  assert.equal(m.receipt?.outcome,cap===100?'lose':'win')
  assert(!m.dispatch({type:'endTurn'}).ok)
  if(cap===1000){assert.deepEqual(phases,['phase_1','phase_2','phase_3']);assert.deepEqual(breaks,phases)}
  m.match()
  assert(!m.receipt&&m.state.hp===player.maxhp&&m.state.battle.hp===m.state.battle.maxhp)
  m.match('lord_3','repeat',0)
  assert.equal(m.state.battle.monsterId,'lord_3')
  assert(!JSON.stringify(m.state.battle).includes(id))
}
assert.equal(JSON.stringify(player),original)
assert.deepEqual([...seen].sort(),['Eclipse','Guard','Inversion','Rake','StarLance','Syzygy'])
foe.release()

// Sample the live Three.js chain and its aimed effect at two different player positions.
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const native=globalThis.fetch
globalThis.fetch=(url,options)=>String(url).startsWith('blob:')?native(url,options):new Response(readFileSync(url))
const {setModelQuality}=await import('./dist/character-model.js')
setModelQuality('1')
const scene=new T.Scene(),actor=createFoe(id,{},undefined,{role:'battle',scene})
scene.add(actor.root)
actor.root.position.set(268,0,-1.645);actor.root.rotation.y=-.35;actor.root.scale.setScalar(actor.lordScale)
for(const setting of ['1','2']){
  setModelQuality(setting)
  assert(await actor.refreshSkin())
  for(const aim of [new T.Vector3(266.6,1.084,2.02),new T.Vector3(267,1.216,1)]){
    for(const [move,frames] of Object.entries(contact))for(const f of frames){
      for(let n=0;n<2;n++){
        actor.pose(2,0,0,0,0,0,0,move,0,aim,3,0,0,null,f/spans[move])
        const bone=actor.root.getObjectByName(move==='StarLance'?'Ray':f===13?'Wake_R':f===27?'Wake_L':'Nova')
        const point=bone.localToWorld(new T.Vector3(0,0,bone.name==='Nova'?0:1))
        if(move==='Inversion'){assert(point.y<.5);point.y=aim.y}
        assert(point.distanceTo(aim)<.005,move+' misses by '+point.distanceTo(aim))
      }
    }
  }
  // A 40% counter starts from the bowed pose, then lands at the same frame.
  const aim=new T.Vector3(266.6,1.084,2.02)
  const sample=(t,move,q)=>actor.pose(t,0,0,0,0,0,0,move,0,aim,2,1,0,null,q)
  sample(4,'',null);sample(4.3,'',null)
  const low=actor.eyes(new T.Vector3())
  sample(4.31,'Rake',0)
  assert(actor.eyes(new T.Vector3()).distanceTo(low)<.01,'teleported from bowed stance')
  for(let f=1;f<=13;f++)sample(4.31+f/30,'Rake',f/39)
  const claw=actor.root.getObjectByName('Wake_R')
  assert(claw.localToWorld(new T.Vector3(0,0,1)).distanceTo(aim)<.005)
}
await import('./dist/vesperlich-hall.js')
assert(scene.getObjectByName('Vesperlich · 藏书库'))
actor.release()
assert.equal(scene.children.length,0)
console.log('PASS 葬星巫皇 · 13 clips, 7 illustrations, live contacts, three interrupts and releases, victory, defeat, retries and isolated campaign.')
