// Run from the repository root with node design/characters/sosuke/check.mjs.
// The guest follows the duel clock. A delayed damage event does not start a new thrust.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadTestRules} from '../../../load-test-rules.mjs'
import {modelFile} from '../../../dist/character-assets.js'
import {characterModel} from '../../../dist/character-model.js'
import {Group,AnimationClip} from '../../../dist/vendor/three.js'
import {cardMotion} from '../../../dist/card-motions.js'

const read=path=>readFileSync(new URL('../../../dist/'+path,import.meta.url))
loadTestRules(path=>read(path).toString())
const {G}=await import('../../../dist/rpg.js')
const {disciplines,practice}=await import('../../../dist/practice.js')
const {cues}=await import('../../../dist/duel.js')

// An animation alone cannot play the insert. Check the independently loaded effects too.
const fx=JSON.parse(gunzipSync(read('art/sosuke-gale.bin')))
assert.equal(fx.layers.length,44)
assert.deepEqual(fx.layers.filter(l=>!l.systems.length).map(l=>l.frame),[212,264])
assert.equal(fx.blur.length,4)
for(const {systems} of fx.layers)for(const s of systems){
  assert(s.start<s.end&&s.end<=330&&s.sparks.length)
  const material=fx.surfaces[s.style]
  assert(fx.shapes[s.shape]&&material)
  for(const index of [material.map,material.mask])assert(index===-1||fx.images[index]?.[2])
}
let reference
for(const tier of ['lite','full']){
  const file=modelFile('sosuke',tier),bytes=read('art/cast/'+file)
  const g=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  assert.equal(g.skins.length,1)
  const joints=g.skins[0].joints.map(i=>g.nodes[i].name)
  assert.equal(joints.length,48)
  assert.equal(new Set(joints).size,joints.length)
  assert.equal(g.animations.length,25)
  const named=name=>g.nodes.find(n=>n.name===name)
  for(const {anchor} of fx.layers)if(anchor)assert(named(anchor),file+' missing effect anchor '+anchor)
  for(const side of ['Right','Left']){
    for(const part of ['Elbow','Hand']){
      const [x,y,z]=named(side+part).translation
      assert.equal(Math.sign(x),side==='Right'?-1:1)
      assert.deepEqual([y,z],[0,0])
    }
    assert(named(side+'Hand').children.includes(g.nodes.indexOf(named(side+'WeaponPos'))))
  }
  assert(named('RightWeaponPos').children.includes(g.nodes.indexOf(named('Saikaze'))))
  const triangles=name=>g.accessors[g.meshes.find(m=>m.name===name).primitives[0].indices].count/3
  assert.equal(triangles('Gale'),384)
  assert.equal(triangles('Profile'),tier==='lite'?14740:39006)
  // Both tiers drive the same rig and face on the same clock, even during a strike.
  const bin=28+bytes.readUInt32LE(12)
  function view(index){
    const v=g.bufferViews[g.accessors[index].bufferView]
    const start=bin+(v.byteOffset||0)
    return bytes.subarray(start,start+v.byteLength)
  }
  const tracks=g.animations.map(a=>[a.name,a.channels.map(({target,sampler})=>{
    const s=a.samplers[sampler]
    return [g.nodes[target.node].name,target.path,s.interpolation,view(s.input),view(s.output)]
  })])
  if(reference)assert.deepEqual({joints,tracks},reference)
  else reference={joints,tracks}
  const profile=g.meshes.findIndex(m=>m.name==='Profile')
  const face=g.meshes[profile],node=g.nodes.findIndex(n=>n.mesh===profile)
  assert.deepEqual(face.extras.targetNames,['Blink','Focus','Ease'])
  const [surface]=face.primitives
  assert.equal(surface.targets.length,3)
  for(const {POSITION} of surface.targets){
    const delta=g.accessors[POSITION]
    assert.equal(delta.count,g.accessors[surface.attributes.POSITION].count)
    assert(delta.max.some((x,i)=>x>delta.min[i]),file+' has an empty expression')
  }
  const clips=new Map(g.animations.map(a=>[a.name,a]))
  assert(clips.get('Idle').channels.some(c=>c.target.node===node&&c.target.path==='weights'))
  const burst=clips.get('GaleBurst'),lens=named('GaleLens')
  assert.equal(g.cameras[lens.camera].type,'perspective')
  assert.deepEqual(burst.extras,lens.extras)
  assert.equal(burst.extras.seconds,11)
  assert.deepEqual(burst.extras.beats,[131,156,183,269].map(f=>f/30))
  for(const path of ['translation','rotation']){
    const c=burst.channels.find(c=>g.nodes[c.target.node]===lens&&c.target.path===path)
    assert.equal(g.accessors[burst.samplers[c.sampler].input].max[0],burst.extras.seconds)
  }
  const moves=new Set()
  let casts=0,contacts=0,follows=0
  for(const [school,d] of Object.entries(disciplines)){
    if(d.family!=='spear')continue
    for(const id of d.cards){
      const demo=practice(G.newGame(178,'all-cards'),'spear')
      demo.choose(school)
      const action={type:'play',index:demo.state.battle.hand.indexOf(id)},res=demo.dispatch(action)
      assert(res.ok,id)
      const strikes=cues(res.events,action,false,undefined,{family:'spear'}).filter(c=>c.kind==='strike')
      assert.equal(strikes.length,1,id)
      const [c]=strikes
      const sample=age=>cardMotion('sosuke',{...c,id:c.artId||c.id,age},name=>clips.has(name))
      if(c.magic){
        assert.equal(sample(c.span*.486)?.[0],'Tassels',id)
        casts++
        continue
      }
      const [name]=sample(c.hits[0].at),{card,beats}=clips.get(name).extras
      assert.equal(card,id)
      moves.add(name)
      let index=0
      for(const hit of c.hits){
        const [clip,time]=sample(hit.at)
        assert.equal(clip,name,id)
        if(hit.follow){follows++;continue}
        assert(Math.abs(time-beats[index++])<1e-6,id+' contact '+index)
        contacts++
      }
      assert.equal(index,beats.length,id)
    }
  }
  assert.deepEqual([moves.size,contacts,casts,follows],[20,28,7,3])
  console.log(tier,'宗介通过绑定、表情、奥义四击、44 个特效事件、20 段攻击、28 次命中、7 次施术和 3 次追击检查')
}

// The camera belongs to the playing insert. Ordinary downgrades still release immediately.
for(const clip of ['Idle','GaleBurst']){
  let tier='full'
  const host=new Group()
  const load=async()=>({scene:new Group(),animations:['Idle','GaleBurst'].map(n=>new AnimationClip(n,11,[]))})
  const skin=characterModel('sosuke',host,undefined,undefined,load,()=>tier)
  assert(await skin.start())
  skin.sample(clip,1)
  const previous=skin.scene
  tier='lite'
  const swap=skin.refresh()
  assert.equal(host.children.includes(previous),clip==='GaleBurst',clip)
  assert(await swap)
  assert.equal(skin.tier,'lite')
  assert(!host.children.includes(previous))
  skin.stop()
  assert.equal(host.children.length,0)
}
