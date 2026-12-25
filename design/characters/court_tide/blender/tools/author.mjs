import {writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {clamp,fade} from '../../../../../dist/geometry.js'
import {role} from './role.mjs'
import {geometry} from './geometry.mjs'
import {V,Q,rot,ori,pos,yinling} from './source.mjs'
import {library,meta,silver} from './takes.mjs'
import {put} from './replay.mjs'
const dir=resolve(process.argv[2]);mkdirSync(dir,{recursive:true})
const {bones,b,record,materials,parts,actor,apply,flex}=await geometry(dir,resolve(process.argv[3]||'.qa/surfaces'))
const origin=b.Origin,hip=b.Pelvis,source=yinling(),kata=yinling()
const sides=['right','left'],core=['pelvis','spine','ribs','neck','head']
const legs=sides.map((side,i)=>{
  const [thigh,shin,foot,arm,elbow,hand]=role.limbs[i].map(n=>b[n])
  const c=key=>source.b[side+' '+key]
  const basis=(a,key)=>Q().setFromUnitVectors(a.rest.clone().normalize(),c(key).rest.clone().normalize())
  const scale=(shin.rest.length()+foot.rest.length())/(c('shin').rest.length()+c('foot').rest.length())
  const sole=[V(0,-.11,-.017),V(0,-.106,.218)]
  return {side,i,s:i?1:-1,thigh,shin,foot,arm,elbow,hand,scale,sole,
    rest:[basis(shin,'shin'),basis(foot,'foot'),basis(elbow,'elbow'),basis(hand,'hand')]}
})
const scale=(legs[0].scale+legs[1].scale)/2
function orient(j,q){j.quaternion.copy(ori(j.parent).invert()).multiply(q).normalize()}
function solve(a,m,e,end,pole,q){
  const start=pos(a),dir=end.clone().sub(start)
  const A=m.rest.length(),B=e.rest.length(),d=clamp(dir.length(),Math.abs(A-B)+1e-6,A+B-.00004)
  dir.normalize()
  const along=(A*A-B*B+d*d)/(2*d)
  const off=pole.clone().projectOnPlane(dir).setLength(Math.sqrt(Math.max(0,A*A-along*along))).addScaledVector(dir,along)
  const aim=(j,axis,v)=>{
    const old=ori(j),dir=axis.clone().normalize().applyQuaternion(old)
    orient(j,Q().setFromUnitVectors(dir,v.normalize()).multiply(old))
  }
  aim(a,m.rest,off.clone())
  aim(m,e.rest,dir.multiplyScalar(d).sub(off))
  orient(e,q)
  return pos(e).distanceTo(end)
}
function low(foot,sole){
  const up=V(0,1,0).applyQuaternion(ori(foot).invert())
  let min=Infinity
  for(const v of sole)min=Math.min(min,v.dot(up))
  return min+pos(foot).y
}
const sourceSole=[V(0,-.11,-.017),V(0,-.106,.218)]
const combatSole=sourceSole.concat([V(0,-.1073,.1912),V(0,-.0993,.235)])
function transfer(src,combat,run=false){
  const driver=src.b
  const inv=Q()
  const world=n=>inv.clone().multiply(ori(driver[n]))
  const local=n=>driver[n].position.clone()
  for(const [i,k] of core.entries())b[role.core[i]].quaternion.copy(driver[k].quaternion)
  const h=local('pelvis')
  hip.position.copy(h).sub(source.b.pelvis.bind).multiplyScalar(scale).add(hip.bind)
  for(const l of legs){
    const {side,arm,elbow,hand,thigh,shin,foot,rest,i}=l
    const q=n=>world(side+' '+n)
    l.srcHand=q('hand')
    l.srcWrist=pos(driver[side+' hand']).sub(pos(driver.pelvis)).applyQuaternion(inv)
    const leg=[thigh,shin,arm,elbow],key=['thigh','shin','arm','elbow']
    for(const [k,j] of leg.entries())orient(j,q(key[k]).multiply(rest[k]))
    orient(hand,l.srcHand)
    orient(foot,q('foot').multiply(rot(0,role.bootYaw?.[i]||0)))
    l.low=low(foot,l.sole)
    const ref=driver[side+' foot']
    l.clearance=combat?Math.max(0,low(ref,combatSole)):Math.max(0,low(ref,sourceSole)-.003)
  }
  return world
}

let buffer=[],size=0
function save(arr){
  const bytes=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),at=size
  buffer.push(bytes);size+=bytes.length
  return [at,arr.length]
}

// The human joints remain unweighted source guides. Register the actual tail belly instead.
const support=[]
for(const p of parts)if(p.name.startsWith('Tail_')){
 for(let i=0;i<p.xyz.length/3;i++){
   const a=p.joints[i*4],w=p.weights[i*4+1],v=V().fromArray(p.xyz,i*3)
   const j=b[bones[a].name],other=b[bones[p.joints[i*4+1]].name]
   support.push({j,v:v.clone().sub(j.bind),other,w,off:v.sub(other.bind)})
 }
}
function register(height){
 origin.updateMatrixWorld(true)
 const sample=V(),at=V()
 let low=Infinity
 for(const {j,v,other,w,off} of support){
   sample.copy(v).applyMatrix4(j.matrixWorld)
   if(w)sample.lerp(at.copy(off).applyMatrix4(other.matrixWorld),w)
   low=Math.min(low,sample.y)
 }
 const lift=height-low
 b.Tail.position.add(V(0,lift,0).applyQuaternion(ori(b.Pelvis).invert()))
}
import {unwind} from './clearance.mjs'
import {options,route} from './route.mjs'
import {standard,wield,seating,release} from './wield.mjs'
function showcase(t){
  const v=Math.sin(t*Math.PI)
  hip.position.set(.009,.956,-.01)
  hip.quaternion.copy(rot(0,-.231,-.074))
  b.Spine.quaternion.copy(rot(-.035,.412,.058))
  orient(b.Head,rot(-.229+.018*v,.16,-.184))

}
function drive(d,i,t,path){
  let src
  put(actor,d.frames[i])
  apply()
  if(d.form==='gait'||d.form==='kata'){
    origin.position.set(0,0,0);origin.quaternion.identity()
    if(d.form==='gait'){source[d.name](t,source.b);src=source}
    else src=silver(d,i,kata)
    transfer(src,d.form==='kata',d.name==='Run')

  }else{
    if(d.form==='study')showcase(t)
  }
  const phase=2*Math.PI*t/d.seconds
  const gait=d.form==='gait',show=d.form==='study'
  if(gait||show){
    b.Tail.quaternion.copy(ori(hip).invert())
    b.Tail.position.copy(b.Tail.rest)
    if(gait)b.Tail.position.add(V(0,.99,0).applyQuaternion(ori(hip).invert()).sub(V(0,.99,0)).negate())
  }
  const wave=gait?legs[0].thigh.quaternion.x-legs[1].thigh.quaternion.x:.076*Math.cos(phase)
  const roll=show?-3.085:gait?-1.354+wave*.21:d.name==='Invitation'?-1.819:-1.347+wave
  for(let i=0;i<7;i++){
    const j=b[i?'Bend'+i:'TailBend']
    j.quaternion.copy(rot(.007,roll*[.08,.139,.161,.178,.192,.151,.099][i],show?(i<4?.011:i===4?.204:i===5?.369:.42):.001))
  }
  if(!show){
    const swing=d.form==='enemy'||d.name==='Invitation'
    b.Mane.scale.set(swing?.547:.782,swing?.731:.819,.779)
    b.Mane.quaternion.copy(ori(b.Head).invert().multiply(ori(origin)).multiply(rot(.678,-.058,.023)))
    b.Fringe.quaternion.slerp(rot(.314,0,0),swing?.87:.628)
  }
  for(const s of [-1,1]){
     const fin=b[s<0?'HipFin_R':'HipFin_L']
     const tuck=gait||d.form==='enemy'
     fin.quaternion.copy(rot(tuck?.163:.008,s*(tuck?.158:.058),s*(tuck?-.32:.031)))
  }
  if(show)b.TailFin.quaternion.copy(rot(.238,.177,.124))
  else if(gait)b.TailFin.rotateX(.384*wave)
  const refLow=gait?Math.min(...legs.map(l=>l.clearance)):0
  register(gait?.001+refLow:.007)
  flex()
  const ref=d.form==='kata'?src.b:null
  if(path==='test')return options(b,legs,d,t,ref?standard(ref):{q:ori(b.Spear),center:pos(b.Spear),span:.262},!!ref)
  wield(b,legs,d,t,ref,path)
  for(const l of legs){
    const n=l.i?'Left':'Right',o=b[n+'Sleeve']
    let drape=gait?rot(.261,0,-.139*l.s):show?rot(.01,0,l.s*.459):rot(.351,l.s*-.12,l.s*.269)
    if(d.form==='enemy'){
      drape=l.i?rot(.182,-.262,-.056):d.name==='court_tide_pursuit'||d.name==='phase_2'?rot(.412,.12,0):
        d.name==='tide_skill'?rot(1.067,.12,.424):rot(.623,.12,-.79)
    }
    orient(o,ori(hip).multiply(drape))
  }
  if(src?.at){origin.position.copy(src.at);origin.quaternion.copy(src.facing)}
}
const order=bones.map(n=>b[n.name]),keepers=parts.filter(p=>Object.keys(p.shapes).length)
// Keep every source sample. Add subframes when a rotating grip slides between keys.
function landingKeys(poses,clock,morphs,clip){
 const stride=order.length*10,rows=[],q=Q()
 function mid(a,z){
   if((z.t-a.t)*60<.092)return
   for(const [k,j] of order.entries()){
     const i=10*k
     j.position.fromArray(a.p,i).lerp(V().fromArray(z.p,i),.5)
     j.quaternion.fromArray(a.p,i+3).slerp(q.fromArray(z.p,i+3),.5).normalize()
     j.scale.fromArray(a.p,i+7).lerp(V().fromArray(z.p,i+7),.5)
   }
   let revised=false
   const grip=b[role.grip[0]],blade=ori(grip),axis=V(0,1,0).applyQuaternion(blade)
   const center=pos(grip)
   for(const l of legs){
     if(!l.i&&release(clip.name,(a.t+z.t)/2)>0)continue
     const h=l.hand,anchor=V(...role.anchors[l.i]),current=h.localToWorld(anchor.clone())
     const slide=current.clone().sub(center).dot(axis)
     const target=center.clone().addScaledVector(axis,slide)
     const pose=ori(h),line=V(0,0,1).applyQuaternion(pose)
     if(target.distanceTo(current)<.00072&&line.dot(axis)>.9998)continue
     const pole=pos(l.elbow).sub(pos(l.arm))
     pose.premultiply(Q().setFromUnitVectors(line,axis))
     solve(l.arm,l.elbow,h,target.sub(anchor.applyQuaternion(pose)),pole,pose)
     revised=true
   }
   if(!revised)return
   flex()
   const m={t:(a.t+z.t)*.5,f:(a.f+z.f)*.5,p:new Float32Array(stride)}
   for(const [i,o] of order.entries()){
     o.position.toArray(m.p,i*10);o.quaternion.toArray(m.p,i*10+3);o.scale.toArray(m.p,i*10+7)
   }
   mid(a,m);rows.push(m);mid(m,z)
 }
 for(const [i,t] of clock.entries()){
   const r={f:i,t,p:poses.subarray(stride*i,stride*i+stride)}
   if(i&&!['gait','study'].includes(clip.form))mid(rows.at(-1),r)
   rows.push(r)
 }
 clip.frames=rows.length;clip.supportKeys=rows.length-clock.length
 clip.clock=save(Float32Array.from(rows,r=>r.t))
 const output=new Float32Array(rows.length*stride)
 rows.forEach((r,i)=>output.set(r.p,i*stride))
 clip.pose=save(output)
 clip.morph={}
 for(const [name,names,values] of morphs){
   const w=names.length
   const out=new Float32Array(rows.length*w)
   rows.forEach(({f},i)=>{
     const a=Math.floor(f),z=Math.ceil(f),k=f-a
     for(let j=0;j<w;j++)out[i*w+j]=(1-k)*values[a*w+j]+k*values[z*w+j]
   })
   clip.morph[name]=save(out)
 }
}
const clips=[],cards=[]
let start=1
for(const d of library(process.argv.includes('--quick'))){
 const clock=Float32Array.from(d.clock),n=clock.length
 const clip={...meta(d),start,frames:n}
 const path=(d.form==='enemy'||d.name==='Invitation')?route(d.clock.map((t,i)=>drive(d,i,t,'test')),d.clock):null
 const poses=new Float32Array(10*order.length*n)
 const morphs=keepers.map(p=>[p.name,Object.keys(p.shapes),new Float32Array(n*Object.keys(p.shapes).length)])
 for(const [i,t] of d.clock.entries()){
   drive(d,i,t,path?.[i])
   for(const [k,j] of order.entries()){
     const base=(i*bones.length+k)*10
     j.position.toArray(poses,base)
     j.quaternion.normalize().toArray(poses,base+3)
     j.scale.toArray(poses,base+7)
   }
   const {gaze,expression}=actor.uniforms
   const {x,y,z}=expression.value
   const keys={Blink_R:Math.max(gaze.value.z,y),Blink_L:gaze.value.z,Smile:x,Focus:z}
   for(const [,names,array] of morphs)for(const [j,k] of names.entries())array[i*names.length+j]=keys[k]
 }
 assert(poses.every(Number.isFinite),d.name)
 if(d.form==='kata')seating(b,legs,order,poses,clock)
 if(!['gait','study'].includes(d.form))unwind(bones,record,role.limbs,poses,clock)
 landingKeys(poses,clock,morphs,clip)
 clips.push(clip)
 if(clip.card)cards.push(meta(d))
 start+=Math.ceil(d.seconds*60)+12
}
const summary={role,bones,materials,clips,cards,source:source.hash,scale}
summary.parts=parts.map(({name,mat,group,xyz,tri,uv,rgb,joints,weights,shapes})=>({
 name,mat,group,xyz:save(xyz),tri:save(tri),uv:uv&&save(uv),rgb:rgb&&save(rgb),joints:save(joints),weights:save(weights),
 shapes:Object.fromEntries(Object.entries(shapes).map(([k,v])=>[k,save(v)]))
}))
write(join(dir,'data.bin'),Buffer.concat(buffer))
write(join(dir,'record.json'),JSON.stringify(summary))
console.log('Built',role.name,parts.length,'pieces',bones.length,'joints',clips.length,'clips',clips.reduce((n,c)=>n+c.frames,0),'samples')
