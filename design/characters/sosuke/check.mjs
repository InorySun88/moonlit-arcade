// Run from the repository root with node design/characters/sosuke/check.mjs.
// The guest follows the duel clock. A delayed damage event does not start a new thrust.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from '../../../load-test-rules.mjs'
import {modelFile} from '../../../dist/character-assets.js'
import {cardMotion} from '../../../dist/card-motions.js'
import {castGuest} from '../../../dist/cast-guests.js'
import {setModelQuality} from '../../../dist/character-model.js'
import {createYinling} from '../../../dist/yinling.js'

const read=path=>readFileSync(new URL('../../../dist/'+path,import.meta.url))
loadTestRules(path=>read(path).toString())
const {G}=await import('../../../dist/rpg.js')
const {disciplines,practice}=await import('../../../dist/practice.js')
const {cues}=await import('../../../dist/duel.js')

// Exercise the live guest, including the transition from a fitted step to a card.
const nativeFetch=globalThis.fetch
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.fetch=async(url,opts)=>String(url.url??url).startsWith('blob:')?nativeFetch(url,opts):new Response(readFileSync(url))
async function checkCloth(tier,thrust){
  setModelQuality(tier==='lite'?'1':'2')
  const hero=createYinling(null),{actor}=await castGuest(hero,'sosuke').ready
  actor.show()
  const scene=hero.root.getObjectByName('Cast sosuke '+tier),bone=name=>scene.getObjectByName(name)
  // Lifting the mantle exposes the top of each deltoid. Match directed
  // edges by position because the material seam duplicates its vertices.
  const {index,attributes:{position:p}}=bone('LeftBiceps').geometry
  const rim=new Map(),point=i=>[p.getX(i),p.getY(i),p.getZ(i)].join(',')
  for(let i=0;i<index.count;i++){
    const a=index.getX(i),b=index.getX(i-i%3+(i+1)%3)
    if(Math.abs(p.getX(a))<.16||Math.min(p.getY(a),p.getY(b))<1.5468)continue
    const x=point(a),y=point(b),key=x<y?x+' '+y:y+' '+x
    rim.set(key,(rim.get(key)||0)+(x<y?1:-1))
  }
  assert(rim.size>0&&[...rim.values()].every(n=>!n),'unsealed or reversed shoulder cap')
  // The rails and studs used to stay behind on the pelvis as the plate tilted.
  const trim=bone('BuckleEdge'),{position,skinIndex,skinWeight}=trim.geometry.attributes
  const spine=trim.skeleton.bones.indexOf(bone('Spine'))
  let studs=0
  for(let i=0;i<position.count;i++){
    if(Math.abs(position.getX(i))>.072||position.getY(i)<1.13||position.getY(i)>1.19||position.getZ(i)<.143)continue
    assert([0,1,2,3].some(k=>skinIndex.getComponent(i,k)===spine&&skinWeight.getComponent(i,k)>.3),'loose waist trim')
    studs++
  }
  assert(studs>0)
  const fold=bone('LeftGusset'),dt=1/60
  let peak=0,tucked=false,speed=0
  for(let i=1;i<=104;i++){
    const wish=i<=90?4.15:0
    speed+=(wish-speed)*(1-Math.exp(-13*dt))
    hero.pose(i*dt,dt,speed,0,0,0,()=>0,wish)
    actor.walk(i*dt,dt,speed)
    peak=Math.max(peak,fold.rotation.z)
    if(fold.rotation.z<-.005)tucked=true
  }
  assert(peak>.05&&peak<.2,'coat should open for the knee without accumulating offsets')
  assert(tucked,'upper fold must tuck back as the leg comes down')
  actor.drawCast(2,{})
  assert(Math.abs(fold.rotation.z)<1e-6,'walk adjustment leaked into idle')
  for(const age of [0,.1])actor.drawCast(3+age,{castAction:{...thrust,id:'tech_spear',age}})
  assert(bone('LeftMantle').position.y>.05,'raised arm must lift the mantle')
  assert(bone('RightCuff').position.y>.01,'bent wrist must clear the bracer')
  actor.hide()
}

let reference
for(const tier of ['lite','full']){
  const file=modelFile('sosuke',tier),bytes=read('art/cast/'+file)
  const g=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  assert.equal(g.skins.length,1)
  const joints=g.skins[0].joints.map(i=>g.nodes[i].name)
  assert.deepEqual(joints.slice(43),['LeftMantle','RightMantle','LeftCuff','RightCuff'])
  assert.equal(new Set(joints).size,47)
  assert.equal(g.animations.length,24)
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
  const moves=new Set()
  let casts=0,contacts=0,follows=0,thrust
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
      if(id==='tech_spear')thrust=c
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
  await checkCloth(tier,thrust)
  console.log(file,'cloth, expressions, 20 attacks, 28 contacts, 7 casts and 3 follow-ups passed')
}
