// Play every attack of the two fox bosses at 120 Hz: each move has its own silhouette, each
// hit its own swing, boots stay on the floor, no limb snaps, and she returns to her idle pose.
// A rebuilt fox is covered as soon as createFoe returns her with the same joint names.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from './dist/vendor/three.js'
import {setModelQuality} from './dist/character-model.js'
import {loadTestRules} from './load-test-rules.mjs'
import {foxPace,foxFlight} from './dist/fox-motion.js'
loadTestRules(file=>fs.readFileSync('dist/'+file,'utf8'))
const {catalog}=await import('./dist/rpg.js')
const {createFoe}=await import('./dist/foes.js')
const G=globalThis.SoulGame
const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),V=()=>new T.Vector3()
const names=['wrist -1','wrist 1','elbow -1','elbow 1','knee -1','knee 1','ankle -1','ankle 1']
const dt=1/120
let frames=0,moves=0
for(const [id,level] of [['lord_0',1],['lord_0',2],['secret_0_3',1]]){
  setModelQuality(level)
  const boss=createFoe(id,tex),{root,motion}=boss,scale=boss.lordScale
  root.scale.setScalar(scale)
  const joints=names.map(n=>root.getObjectByName(n)),fan=joints[0].children.find(o=>o.isGroup)
  // In her own metres. The duel adds the turn and the jump to the root.
  const at=()=>{root.updateMatrixWorld(true);return joints.map(j=>root.worldToLocal(j.getWorldPosition(V())))}
  const show=(t,clip,age,stage=0)=>{
    const strike=motion.sample(clip,age,stage,V().set(-1,0,3))
    boss.pose(t,0,0,0,0,0,0,clip?.id||'',0,null,stage)
    return strike
  }
  const parts=[];root.traverse(o=>parts.push(o))
  const face=parts.find(o=>o.material?.map===tex.muses)
  assert.equal(!!face.material.defines.SCARLET_MOON,id==='lord_0')
  if(id==='lord_0'){
    assert(!Object.hasOwn(tex,'wing'),'the fox must not request the lazy wing atlas')
    const meshes=parts.filter(o=>o.isMesh)
    const triangles=meshes.reduce((sum,{geometry:g})=>sum+(g.index?.count??g.attributes.position.count)/3,0)
    assert(triangles<(level===2?450000:190000),'Scarlet Moon lost her lightweight geometry')
    assert(face.geometry.index.count/3>=33516,'keep the full portrait grid')
    const lids=meshes.filter(o=>o.geometry.attributes.blinkOffset)
    assert.equal(lids.length,2,'the iris and liner both follow the eyelid')
    const iris=lids.find(o=>o.material.map?.name==='Hizuki amber').material
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'}
    iris.onBeforeCompile(shader)
    const gaze=shader.uniforms.gaze.value
    for(const t of [1.72,2,4.45]){
      show(t,null,0)
      root.updateMatrixWorld(true)
      const center=boss.face.localToWorld(V().set(0,162.7,6)),blink=gaze.z
      if(t===1.72)assert(blink>.99,'test eye contact during the blink')
      const camera=new T.PerspectiveCamera()
      const look=(x,y,z)=>{
        camera.position.copy(center).add(V().set(x,y,z).transformDirection(boss.face.matrixWorld))
        camera.updateMatrixWorld()
        iris.onBeforeRender(null,null,camera)
        assert.equal(gaze.z,blink)
      }
      look(0,0,1)
      assert(Math.hypot(gaze.x,gaze.y)<1e-5,'idle should keep eye contact')
      look(-1,.4,2)
      assert(gaze.x<0&&gaze.y>0)
      look(1,-.4,2)
      assert(gaze.x>0&&gaze.y<0)
      const direct=gaze.clone()
      iris.onBeforeRender(null,null,{userData:{viewer:camera}})
      assert(gaze.equals(direct),'reflection changed the gaze')
      const flat=new T.OrthographicCamera()
      flat.position.copy(camera.position)
      flat.lookAt(center)
      flat.translateX(2)
      flat.updateMatrixWorld()
      iris.onBeforeRender(null,null,flat)
      assert(gaze.distanceTo(direct)<1e-5,'orthographic gaze should follow the view direction')
      look(1,0,0)
      assert(Math.abs(gaze.x)<1e-5,'profile should relax the eyes')
    }
    for(const {geometry:g} of lids){
      const delta=g.attributes.blinkOffset
      assert.equal(delta.count,g.attributes.position.count)
      assert(delta.array.every(Number.isFinite)&&delta.array.some(x=>Math.abs(x)>.5))
    }
    const plumes=meshes.filter(m=>m.material.name==='Hizuki · silver fox'),point=V()
    assert.equal(plumes.length,9)
    // The low outer plume used to dip through the floor during knockdown.
    for(const t of [.1,3.1,5.42]){
      boss.pose(t,0,0,0,0,1)
      root.updateMatrixWorld(true)
      let floor=Infinity
      for(const plume of plumes)for(let i=0;i<plume.geometry.attributes.position.count;i++)
        floor=Math.min(floor,plume.getVertexPosition(i,point).applyMatrix4(plume.matrixWorld).y)
      assert(floor>=0,'tail below the floor at '+t)
    }
  }
  const matrices=()=>{root.updateMatrixWorld(true);return parts.map(o=>o.matrixWorld.elements.slice())}
  const same=(a,b,what)=>a.forEach((m,i)=>m.forEach((n,j)=>assert(Math.abs(n-b[i][j])<1e-5,what+' '+parts[i].name)))
  show(2,null,0);const idle=matrices()
  if(id==='lord_0'){
    const skin=face.material,old=face.geometry,rigs=parts.map(o=>o.skeleton)
    let released=0
    old.addEventListener('dispose',()=>released++)
    // Node exercises the synchronous fallback with the same data as the worker.
    setModelQuality(3-level)
    assert.equal(released,1)
    assert.equal(face.geometry.attributes.position.count>old.attributes.position.count,level===1)
    setModelQuality(level)
    assert.equal(face.geometry.attributes.position.count,old.attributes.position.count)
    assert.equal(face.material,skin)
    parts.forEach((o,i)=>assert.equal(o.skeleton,rigs[i]))
    same(matrices(),idle,'quality changed the pose of ')
  }
  const m=catalog.monsters[id],pursuit=G.court.pursuit({monsterId:id},1)
  const shoes=parts.filter(o=>o.isMesh&&o.parent.name.startsWith('Fitted boot ')),point=V()
  if(id==='lord_0')assert.equal(new Set(shoes.map(o=>o.parent)).size,2)
  const seen=new Map()
  for(const {id:move,name,hits=1,power} of [...m.randomSkills,m.thresholds[0],m.burstSkill,{...pursuit,hits:1}]){
    const pace=foxPace(id,move),beats=power?hits:0,label=id+' '+name
    const impact=.522*pace,last=impact+Math.max(0,beats-1)*.206*pace
    const clip={kind:'enemy',id:move,impact,last,span:last+.516*pace,cadence:.206*pace,hits:[]}
    const track=[]
    for(let age=0;age<=clip.span+1e-6;age+=dt){
      const s=show(2+age,clip,age)
      assert(s,label+' has no choreography')
      const p=at()
      assert(p.every(v=>Number.isFinite(v.x+v.y+v.z)),label)
      for(const k of [6,7])assert(p[k].y>.09,label+' boot through the floor '+p[k].y.toFixed(3))
      // An ankle can stay on target while a longer heel or toe clips the floor.
      for(const shoe of shoes){
        let floor=Infinity
        for(let i=0;i<shoe.geometry.attributes.position.count;i++)
          floor=Math.min(floor,shoe.getVertexPosition(i,point).applyMatrix4(shoe.matrixWorld).y)
        assert(floor>=0,label+' shoe below the floor at '+age)
      }
      for(const k of [4,5])assert(p[k].y>.12,label+' knee on the floor')
      if(!s.jump)assert(Math.min(p[6].y,p[7].y)<.13,label+' stands on air at '+age.toFixed(2))
      const prior=track.at(-1)?.p
      track.push({age,p,speed:prior?Math.max(p[0].distanceTo(prior[0]),p[1].distanceTo(prior[1]))/dt:0})
      frames++
    }
    // A swing builds up over several frames. A flipped joint moves in a single one.
    for(let i=2;i<track.length-1;i++)for(const [k,name] of names.entries()){
      const step=j=>track[j].p[k].distanceTo(track[j-1].p[k]),now=step(i)
      assert(now<.2&&now<.03+1.8*Math.max(step(i-1),step(i+1)),label+' '+name+' snaps '+now.toFixed(3)+' at '+track[i].age.toFixed(3))
    }
    // Every hit is thrown: the hands move fast as its fire leaves, and slow down in between.
    for(let k=0;k<beats;k++){
      const release=impact+k*.206*pace-foxFlight
      const fast=Math.max(...track.filter(f=>Math.abs(f.age-release)<.06).map(f=>f.speed))
      assert(fast>2.4,label+' hit '+(k+1)+' has no swing: '+fast.toFixed(2)+' m/s')
    }
    // Pressure: on the last frames before the throw she is wound up and nearly still.
    if(beats){
      const hold=track.filter(f=>f.age>impact-foxFlight-.115&&f.age<impact-foxFlight-.075)
      const drift=hold.reduce((n,f)=>n+f.speed,0)/hold.length
      assert(drift<2.2,label+' has no hold '+drift.toFixed(2))
    }
    const key=track.filter((_,i)=>i%12===0).flatMap(f=>f.p.slice(0,4).flatMap(v=>v.toArray())).map(n=>Math.round(n*12)).join()
    assert(!seen.has(key),label+' repeats '+seen.get(key));seen.set(key,name)
    show(2,null,0);same(matrices(),idle,label+' leaves her out of place:')
    assert(root.getObjectByName('plume 0')&&fan.scale.x===1)
    moves++
  }
  // After the armour breaks, the strokes in performances.js own the body again.
  assert.equal(motion.sample({kind:'enemy',id:'burst_ultimate',impact:1,last:1,span:2},.5,2),null)
  assert.equal(motion.sample({kind:'warning',id:'phase_1',span:1},.5,1),null)
  boss.release()
  if(id==='lord_0'){
    const final=face.geometry
    setModelQuality(3-level)
    assert.equal(face.geometry,final,'released fox still listens for quality changes')
  }
}
console.log('Fox attacks: '+moves+' moves, '+frames+' frames. Every hit is thrown, boots grounded, no snaps, idle restored.')
