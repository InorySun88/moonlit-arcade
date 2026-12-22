// Read the live practice rules and the merged Blender performance. Units here are metres.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {loadTestRules} from '../../../../../load-test-rules.mjs'
import * as T from '../../../../../dist/vendor/three.js'
import {createYinling} from '../../../../../dist/yinling.js'
import {regalia} from '../../../../../dist/magic.js'
import {steps,sample} from '../../../../../dist/kata.js'
import {arcAt,gesture,score} from '../../../../../dist/strikes.js'
export const root=new URL('../../../../../',import.meta.url)
export const file=path=>read(new URL(path,root))
export const digest=b=>createHash('sha256').update(b).digest('hex')
export const V=(...a)=>new T.Vector3(...a), Q=(...a)=>new T.Quaternion(...a), rot=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
export const pos=b=>b.getWorldPosition(V()),ori=b=>b.getWorldQuaternion(Q())
export function glb(buf){
  const end=20+buf.readUInt32LE(12),g=JSON.parse(buf.toString('utf8',20,end))
  const view=i=>{const v=g.bufferViews[i],off=end+8+(v.byteOffset||0);return buf.subarray(off,off+v.byteLength)}
  function data(i){
    const a=g.accessors[i],v=g.bufferViews[a.bufferView],b=view(a.bufferView)
    const F=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
    const n=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16})[a.type]
    assert(!a.sparse&&(!v.byteStride||v.byteStride===F.BYTES_PER_ELEMENT*n))
    const values=new F(b.buffer,b.byteOffset+(a.byteOffset||0),a.count*n)
    return a.normalized?Float32Array.from(values,x=>x/(F===Uint8Array?255:65535)):values
  }
  const parents=[]
  g.nodes.forEach((node,i)=>node.children?.forEach(id=>parents[id]=i))
  const skeleton={}
  for(const skin of g.skins){
    const bind=data(skin.inverseBindMatrices)
    for(const [k,i] of skin.joints.entries()){
      const m=new T.Matrix4().fromArray(bind,k*16).invert()
      assert(1-Math.abs(Q().setFromRotationMatrix(m).w)<.00001)
      skeleton[g.nodes[i].name]=V().setFromMatrixPosition(m)
    }
  }
  function motion(name){
    const a=g.animations.find(a=>a.name===name);assert(a,'Missing '+name)
    const tracks=a.channels.map(({target,sampler})=>{
      const s=a.samplers[sampler], t=data(s.input),y=data(s.output)
      const interp=target.path==='rotation'?T.QuaternionLinearInterpolant:T.LinearInterpolant
      assert(!s.interpolation||s.interpolation==='LINEAR')
      return [g.nodes[target.node].name,target.path,new interp(t,y,y.length/t.length)]
    })
    return (time,b,morph)=>{
      for(const [n,path,f] of tracks){
        if(path==='weights'){if(morph)morph[n]=Array.from(f.evaluate(time));continue}
        if(!b[n]||path==='scale')continue
        const a=f.evaluate(time)
        if(path==='translation')b[n].position.fromArray(a)
        else b[n].quaternion.fromArray(a).normalize()
      }
    }
  }
  return {g,view,data,parents,skeleton,motion}
}
export function bind(records){
  const b={}
  for(const {name,parent,head} of records){
    const j=b[name]=new T.Bone();j.name=name
    j.bind=V().fromArray(head);j.position.copy(j.bind)
    if(parent){b[parent].add(j);j.position.sub(b[parent].bind)}
    j.rest=j.position.clone()
  }
  return b
}
export function yinling(){
  const buf=file('design/characters/yinling/model/Yinling-Field.glb')
  assert(buf.equals(file('dist/art/yinling/Yinling-Field.glb')))
  const {g,skeleton,motion,parents}=glb(buf)
  const b=bind(g.skins[0].joints.map(i=>({name:g.nodes[i].name,parent:g.nodes[parents[i]]?.name,head:skeleton[g.nodes[i].name].toArray()})))
  return {b,Walk:motion('Walk'),Run:motion('Run'),hash:digest(buf)}
}
loadTestRules(f=>file('dist/'+f).toString())
const {G,catalog}=await import('../../../../../dist/rpg.js')
const {practice,disciplines}=await import('../../../../../dist/practice.js')
const {cues}=await import('../../../../../dist/duel.js')
export function deck(family){
  const clips=[],cards=[],player=G.newGame(178,'all-cards')
  for(const [school,d] of Object.entries(disciplines)){
    if(d.family!==family)continue
    for(const [index,id] of d.cards.entries()){
      const demo=practice(player,family,undefined,id==='arts_twilight_5'?{family}:null)
      demo.choose(school)
      const setup={arts_twilight_5:[0,10],arts_twilight_7:[0],arts_twilight_9:[0],arts_twilight_10:[0],arts_swarm_7:[0,10],arts_sleight_9:[0]}[id]||[]
      for(const i of setup)assert(demo.dispatch({type:'play',index:i}).ok,'prerequisite '+id)
      const action={type:'play',index:demo.state.battle.hand.indexOf(id)},res=demo.dispatch(action)
      const row={school,label:d.name,index:index+1,id,name:catalog.cards[id]?.name,setup:setup.map(i=>d.cards[i]||'arts_sleight_2'),moves:[]}
      cards.push(row)
      if(!res.ok){row.reason=res.reason||'未触发';continue}
      // No guest argument. duel.js intentionally skips compose() for guests.
      for(const c of cues(res.events,action,false)){
        if(c.kind!=='strike')continue
        if(c.magic){row.magic=true;continue}
        if(c.family!==family)(row.borrowed??=[]).push(c.family)
        assert(c.track?.beats.length&&c.track.keys.length>2,c.id+' 没有 kata 轨道')
        const ref={...c,hits:c.hits.map(h=>({...h})),track:undefined}
        score(ref)
        assert.deepEqual(ref.hits.map(h=>h.at),c.hits.map(h=>h.at))
        if(!c.ranged)for(const [i,t] of c.track.beats.entries())
          assert(sample(c.track,t).every((x,k)=>Math.abs(x-c.track.list[i].hit[k])<1e-6))
        const name=school+'_'+String(index+1).padStart(2,'0')+(row.moves.length?'_'+row.moves.length:'')
        row.moves.push(name)
        clips.push({name,c,school,label:d.name,index:index+1})
      }
      if(!row.moves.length)row.reason=row.magic?'法术或辅助效果，无武器轨道':'无攻击轨道'
    }
  }
  return {clips,cards}
}
export function performer(family){
  const hero=createYinling(null),b={}
  assert(!hero.guest)
  hero.rig.traverse(o=>{if(o.isBone)b[o.name]=o})
  const distance={daggers:2.9-1.093,whip:.502,special:0,spear:.831,greatsword:1.07,hammer:1.386,katana:1.3,bow:0}[family]
  const rack=new T.Group(),blade=regalia(hero.grip,hero.offhand,rack)
  blade.equip(family,0x6199df)
  const lash=rack.children.find(o=>o.geometry?.attributes.position.count===328)
  assert(lash&&hero.grip===b['right hand'])
  let last
  function frame(c,t){
    const arc=c?arcAt(c,t):null,g=c?gesture(c,t):null,feet=c?steps(c,t,g):null
    if(g)Object.assign(g,{aim:arc.aim,x:arc.x,y:arc.y,reach:arc.reach})
    if(c)assert(c.track&&feet&&Number.isFinite(feet.forward))
    hero.root.position.set(feet?.side||0,feet?.lift||0,distance*(feet?.forward||0))
    hero.root.rotation.y=feet?.turn||0
    const p={family,arc,motionPose:g,feet,kata:{clip:c,age:t,key:c,distance}}
    if(last!==c){hero.resetFlow();last=c}
    hero.combat(2+t,p);hero.root.updateMatrixWorld(true)
    const facing=ori(hero.rig)
    const at=pos(b.pelvis).sub(b.pelvis.position.clone().multiplyScalar(.01).applyQuaternion(facing))
    blade.pose(2+t,0,0,0,0,g,V(0,1.17,2.9))
    // Seven equally spaced vertices per ring, excluding the duplicated seam.
    const curve=Array.from({length:41},(_,i)=>{
      const p=V()
      for(let k=0;k<7;k++)p.add(V().fromBufferAttribute(lash.geometry.attributes.position,i*8+k))
      return p.multiplyScalar(1/7)
    })
    assert(curve[40].distanceTo(blade.end)<1e-5)
    return {b,facing,at,feet,g,arc,curve}
  }
  return frame
}
