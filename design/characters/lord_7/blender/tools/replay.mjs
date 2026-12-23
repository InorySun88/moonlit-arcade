import {V,Q,rot,ori,pos} from './source.mjs'
import * as T from '../../../../../dist/vendor/three.js'
import {createYinling} from '../../../../../dist/yinling.js'
import {createDuel} from '../../../../../dist/duel.js'
import {sample,steps} from '../../../../../dist/kata.js'
import {materialsOf} from './model.js'
import assert from 'node:assert/strict'
import {trials} from './rules.mjs'

export function times(duration,beats=[]){
 const r=Array.from({length:Math.floor(duration*60+1e-5)+1},(_,i)=>i/60)
 if(duration-r.at(-1)>1e-5)r.push(duration)
 for(const t of beats)if(r.every(v=>Math.abs(v-t)>1e-6))r.push(t)
 return r.sort((a,b)=>a-b)
}
export function capture(actor){
 const data=[]
 for(const o of actor.joints)data.push(...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),Number(o.visible))
 const {gaze,expression}=actor.uniforms
 data.push(...gaze.value.toArray(),...expression.value.toArray())
 return Float32Array.from(data)
}
export function put(actor,a){
 for(const [i,o] of actor.joints.entries()){
   o.position.fromArray(a,i*11);o.quaternion.fromArray(a,i*11+3).normalize()
   o.scale.fromArray(a,i*11+7);o.visible=a[i*11+10]>.5
 }
 actor.uniforms.gaze.value.fromArray(a,a.length-6);actor.uniforms.expression.value.fromArray(a,a.length-3)
}
function readActor(root){
 const joints=[]
 root.traverse(o=>{if(o.isGroup||o===root)joints.push(o)})
 const head=root.getObjectByName('face').children.find(o=>o.geometry?.attributes.position.count===17018)
 return {root,joints,uniforms:materialsOf(head.material)}
}
function point(a,base){
 const p=a.root.position.clone().sub(base.p).multiplyScalar(1/base.scale).applyQuaternion(base.q)
 const q=base.q.clone().multiply(a.root.quaternion)
 return [...p.toArray(),...q.toArray()]
}
function runStage(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1.62,.035,180)
 const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
 const hero=createYinling(null),bones=[],source=hero.combat
 scene.add(hero.root)
 hero.rig.traverse(o=>{if(o.isBone)bones.push(o)})
 let frame,current,tick=0
 const contacts=[]
 hero.combat=function(t,p){
   assert(!hero.guest&&p.kata?.key)
   frame=p
   return source.call(this,t,p)
 }
 const hud={beat(c){current=c},hit(h,p){assert(p.toArray().every(Number.isFinite));contacts.push(h.at)},boost(){},complete(){},insert(){},artFrame(){},cooling(){},channel(){}}
 const duel=createDuel({scene,camera,hero,world:{stages:[172,268]},tex,lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect(){}},motion:{checked:true}})
 const update=d=>duel.update(tick+=d,d)
 return ({s,cell,events,action,desired,form,c:raw})=>{
   const trip={state:s,current:()=>cell}
   hero.resetFlow()
   duel.begin(hud,trip)
   const originalOpponent=readActor(scene.children.find(o=>o.isGroup&&o.getObjectByName('face')))
   duel.skip();update(0)
   duel.run(structuredClone(events),action)
   for(let i=0;i<520&&duel.locked&&(current.id!==desired||current.kind!==raw.kind);i++)update(1/60)
   assert(duel.locked&&current.id===desired&&current.kind===raw.kind,desired+' not dispatched')
   const c=current,linked=!!c.track
   const beats=linked?c.track.beats.slice():[...new Set(c.hits.filter(h=>h.type!=='heal').map(h=>h.at))]
   const clock=times(c.span,beats),frames=[],silver=[],actual=[]
   const actors=scene.children.filter(o=>o.isGroup&&o.getObjectByName('face'))
   const actor=form==='enemy'?originalOpponent:readActor(actors.at(-1))
   let base,age=0
   contacts.length=0
   for(const time of clock){
     let retry=0
     do{
       assert(++retry<286&&current===c,'unexpected clip change '+desired+' @ '+time+' age '+age+' / '+current.id)
       update(Math.max(0,time-age))
       assert(frame.kata.key===c)
       age=frame.kata.age
     }while(age<time-1e-8)
     assert(Math.abs(age-time)<.00001)
     const {root}=actor
     if(!base){
       base={scale:root.scale.x,p:root.position.clone(),q:rot(0,-root.rotation.y)}
       base.p.y=0
     }
     for(const o of actor.joints)if(o.name.startsWith('armor ')&&o.parent===root)assert(!o.visible,'active debris')
     const data=capture(actor)
     data.set(point(actor,base));data.set([1,1,1,1],7)
     assert(data.every(Number.isFinite))
     frames.push(data)
     if(linked){
       assert(frame.kata.clip===c&&frame.feet&&Number.isFinite(frame.feet.forward))
       const expected=steps(c,time,frame.motionPose)
       assert(Math.abs(expected.forward-frame.feet.forward)<1e-5)
       const n=beats.findIndex(t=>Math.abs(time-t)<1e-6)
       if(n>=0&&!c.ranged)assert(sample(c.track,beats[n]).every((x,k)=>Math.abs(x-c.track.list[n].hit[k])<1e-6))
       const facing=base.q.clone().multiply(ori(hero.rig)),at=pos(hero.rig).sub(base.p).applyQuaternion(base.q)
       const row=[...at.toArray(),...facing.toArray()]
       for(const b of bones)row.push(...b.position.clone().multiplyScalar(.01).toArray(),...b.quaternion.toArray())
       const g=frame.motionPose||{}
       row.push(g.weight||0,g.x||0,g.reach||0,g.pull||0,g.flight||0,+!!g.raised,+!!g.ultimate,Math.max(frame.swing||0,frame.wind||0))
       const bow=hero.offhand.getObjectByName('Yinling · bow')
       const shots=scene.children.filter(o=>o.isGroup&&o.children.length===3&&o.children[0].geometry?.attributes.position.count===76&&o.scale.x<.011)
       assert(bow&&shots.length===5&&c.family==='bow')
       const local=p=>p.sub(base.p).applyQuaternion(base.q).toArray()
       const facingOf=o=>base.q.clone().multiply(ori(o)).toArray()
       const line=bow.children.find(o=>o.isGroup)
       row.push(...local(pos(bow)),...facingOf(bow),...local(line.localToWorld(V(0,0,1))))
       for(const o of shots)row.push(...local(pos(o)),...facingOf(o),+o.visible)
       silver.push(Float32Array.from(row))
     }
     actual.push(age)
   }
   const seen=contacts.filter(Number.isFinite)
   for(const t of beats)assert(seen.some(v=>Math.abs(v-t)<1e-5),desired+' missing contact at '+t+' '+seen)
   duel.close()
   return {name:desired,form,title:c.name,card:desired,move:c.move,family:c.family,clock,beats,frames,scale:base.scale,seconds:c.span,linked,silver,links:bones.map(o=>o.name),contacts:seen,keys:c.track?.keys.length||0,phase:c.phase,stroke:c.stroke,magic:!!c.magic}
 }
}
export function performances(list=trials()){
 const run=runStage()
 return list.map(entry=>{
   const d=run(entry)
   console.log('Replay',d.name,d.form,d.title,d.seconds,d.beats.length,d.contacts.length,d.keys,d.scale)
   return d
 })
}
