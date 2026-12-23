// Convert reference performances to editable Blender channels, preserving each bind vector.
import {writeFileSync as write, mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {clamp,fade} from '../../../../../dist/geometry.js'
import {yinling,performer,deck,bind,V,Q,rot,pos,ori} from './source.mjs'
import {geometry} from './geometry.mjs'
import {role,finish,plan,candidates,abduction} from './shape.mjs'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]);mkdirSync(dir,{recursive:true})
const {bones,parts,materials,original,reset}=geometry(dir)
const b=bind(bones),origin=b.Origin,hip=b[role.core[0]],source=yinling()
const sides=['right','left'],core=['pelvis','spine','ribs','neck','head']
const legs=sides.map((side,i)=>{
  const [thigh,shin,foot,arm,elbow,hand]=role.limbs[i].map(n=>b[n])
  const c=key=>source.b[side+' '+key]
  const basis=(a,key)=>Q().setFromUnitVectors(a.rest.clone().normalize(),c(key).rest.clone().normalize())
  const scale=(shin.rest.length()+foot.rest.length())/(c('shin').rest.length()+c('foot').rest.length())
  const sole=[],id=bones.findIndex(r=>r.name===foot.name)
  for(const p of parts)for(let k=0;k<p.xyz.length/3;k++)if(p.xyz[k*3+1]<.068&&p.joints[k*4]===id&&p.weights[k*4]>.6)
    sole.push(V().fromArray(p.xyz,k*3).sub(foot.bind))
  assert(sole.length>8,side+' boot')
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
  const aim=(j,axis,v)=>orient(j,Q().setFromUnitVectors(axis.clone().normalize(),v.normalize()))
  aim(a,m.rest,off.clone())
  aim(m,e.rest,dir.multiplyScalar(d).sub(off))
  orient(e,q)
  return pos(e).distanceTo(end)
}
function arm(l,to,q,pole=V(l.s*.77,-.91,-.746)){
  return solve(l.arm,l.elbow,l.hand,to,pole,q)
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
  const driver=src.b,inv=src.facing.clone().invert()
  const world=n=>inv.clone().multiply(ori(driver[n]))
  const local=n=>driver[n].position.clone().multiplyScalar(combat?.01:1)
  for(const s of ['Right','Left'])b[s+'Clavicle'].quaternion.identity()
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
    l.clearance=combat?Math.max(0,low(ref,combatSole)-src.at.y):Math.max(0,low(ref,sourceSole)-.003)
  }
  const min=Math.min(...legs.map(l=>l.low)),ref=Math.min(...legs.map(l=>l.clearance))
  // Only the support height is registered. Keep the airborne groove of the supplied Run.
  hip.position.y+=(ref-min)*(combat?fade(src.at.y,.11,.008):1)
  if(!combat&&!run){
    // Ease each sole into the landing, including both feet as support changes.
    for(const l of legs){
      const dy=(l.clearance-low(l.foot,l.sole))*fade(l.clearance,.045,.007)
      if(Math.abs(dy)<.00018)continue
      const d=pos(l.shin).sub(pos(l.thigh))
      solve(l.thigh,l.shin,l.foot,pos(l.foot).add(V(0,dy,0)),d,ori(l.foot))
    }
    hip.position.y+=ref-Math.min(...legs.map(l=>low(l.foot,l.sole)))
  }
  return world
}
let buffer=[],size=0
function save(arr){
  const bytes=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),at=size
  buffer.push(bytes);size+=bytes.length
  return [at,arr.length]
}
const {clips:attacks,cards}=deck(role.family)
const clips=[],keepers=parts.filter(p=>Object.keys(p.shapes).length)
const pose=new Float32Array(bones.length*7),order=bones.map(r=>b[r.name])
const ctx={b,hip,legs,origin,orient,solve,arm,parts,scale}
let start=1
function take(name,seconds,beats,fn,meta={},setup){
  const times=Array.from({length:Math.floor(seconds*60+1e-5)+1},(_,i)=>i/60)
  if(seconds-times.at(-1)>1e-5)times.push(seconds)
  for(const t of beats)if(times.every(v=>Math.abs(v-t)>.00004))times.push(t)
  times.sort((a,b)=>a-b)
  if(setup)setup(times)
  const clip={name,start,seconds,beats,frames:times.length,clock:save(Float32Array.from(times)),...meta}
  const poses=new Float32Array(pose.length*times.length)
  const morphs=keepers.map(m=>[m.name,new Float32Array(times.length*Object.keys(m.shapes).length)])
  let worst=0
  for(const [k,t] of times.entries()){
    const morph={}
    reset(b,morph)
    const err=fn(t,morph,k)||0
    for(const n of ['Face_Lip','Face_Canine'])morph[n]=[morph[role.face][1]]
    worst=Math.max(worst,err)
    for(const [i,j] of order.entries()){
      j.position.toArray(pose,i*7)
      j.quaternion.normalize().toArray(pose,i*7+3)
    }
    assert(pose.every(Number.isFinite),name+' '+t)
    poses.set(pose,k*pose.length)
    for(const [n,vals] of morphs)vals.set(morph[n],k*morph[n].length)
  }
  clip.pose=save(poses)
  clip.morph=Object.fromEntries(morphs.map(([n,m])=>[n,save(m)]))
  clips.push(clip)
  console.log(name,seconds.toFixed(3),times.length,'frames',beats.length,'beats',worst?('IK error '+(worst*1000).toFixed(2)+' mm'):'')
  start+=Math.ceil(seconds*60)+12
}
for(const {name,duration,apply} of original)take(name,duration,[],(t,morph)=>{
  apply(t,b,morph,ctx)
  finish({...ctx,original:true,name,t,morph})
})
for(const [name,n] of [['Walk',56],['Run',40]]){
  const run=name==='Run'
  function walk(t){
    source[name](t,source.b)
    return transfer({b:source.b,facing:Q()},false,run)
  }
  const angle=Array.from({length:n},(_,k)=>{
    reset(b,{})
    walk(k/60)
    return abduction(ctx)
  })
  // A short circular envelope eases the shoulder before and after the obstruction.
  const correction=angle.map((_,k)=>legs.map(({i})=>Math.max(...angle.map((value,j)=>{
    const d=Math.min(Math.abs(k-j),n-Math.abs(k-j))
    return value[i]*Math.exp(-((d/2.6)**2))
  }))))
  take(name,n/60,[],(t,morph,k)=>finish({...ctx,t,name,morph,world:walk(t),phase:k/n,run,spread:correction[k%n]}))
}
for(const {name,c,school,label,index} of attacks){
  const sourceFrame=performer(c.family)
  let path
  take(name,c.span,c.track.beats,(t,morph,k)=>{
    const src=sourceFrame(c,t),world=transfer(src,true)
    const err=finish({...ctx,t,name,morph,world,src,c,adjust:path[k]})
    origin.position.copy(src.at)
    origin.quaternion.copy(src.facing)
    return err
  },{school,label,index,card:c.id,title:c.name,move:c.move,family:c.family,travel:c.travel||0,keys:c.track.keys.length},times=>{
    // Preserve 60 Hz and every authored beat. Sample the same kata between rapid reversals.
    const probe=performer(c.family),more=[]
    let previous
    for(const [k,t] of times.entries()){
      const {b:rig,facing}=probe(c,t)
      const current=sides.map(s=>[pos(rig[s+' hand']).sub(pos(rig.pelvis)).applyQuaternion(facing.clone().invert()),facing.clone().invert().multiply(ori(rig[s+' hand']))])
      if(k){
        const steps=Math.min(5,Math.ceil(Math.max(...current.map(([p,q],i)=>Math.max(p.distanceTo(previous[i][0])/.104,q.angleTo(previous[i][1])/.43)))))
        for(let j=1;j<steps;j++)more.push(times[k-1]+(t-times[k-1])*j/steps)
      }
      previous=current
    }
    times.push(...more);times.sort((a,b)=>a-b)
    const sample=performer(c.family)
    path=plan(times.map(t=>{
      reset(b,{})
      const src=sample(c,t),world=transfer(src,true)
      return candidates({...ctx,t,c,src,world})
    }))
  })
}
const summary={role,bones,materials,clips,cards,source:source.hash,scale}
summary.parts=parts.map(({name,mat,group,xyz,tri,uv,rgb,joints,weights,shapes})=>({
 name,mat,group,xyz:save(xyz),tri:save(tri),uv:uv&&save(uv),rgb:rgb&&save(rgb),joints:save(joints),weights:save(weights),
 shapes:Object.fromEntries(Object.entries(shapes).map(([k,v])=>[k,save(v)]))
}))
write(join(dir,'data.bin'),Buffer.concat(buffer))
write(join(dir,'record.json'),JSON.stringify(summary))
