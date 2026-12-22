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
  const min=Math.min(...legs.map(l=>l.low)),ref=Math.min(...legs.map(l=>l.clearance))
  // Only the support height is registered. Keep the airborne groove of the supplied Run.
  hip.position.y+=ref-min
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

const hem=['Bloom'].map(n=>{
  const sheet=b[n],end=b.Hem,pool=[]
  for(const p of parts)for(let i=0;i<p.joints.length;i+=4)if(p.joints[i+1]===record.Hem&&p.weights[i+1]>.13)
    pool.push({v:V().fromArray(p.xyz,i/4*3).sub(sheet.bind),w:p.weights[i+1]})
  return {sheet,end,pool}
})
function trail(){
 for(const {sheet,end,pool} of hem){
   end.position.copy(end.rest)
   sheet.updateWorldMatrix(true,false)
   const a=sheet.matrixWorld.elements
   let h=-1e5
   for(const {v,w} of pool)h=Math.max(h,(.016-(v.x*a[1]+v.y*a[5]+v.z*a[9]+a[13]))/w)
   if(h>0){
     const to=pos(sheet).add(V(0,h,0))
     end.position.add(sheet.worldToLocal(to))
   }
 }
}
import {unwind} from './clearance.mjs'
import {options,route} from './route.mjs'
import {twine} from './vine.mjs'
import {wield,release} from './wield.mjs'
function settle(d,t){
 const load=d.name==='Recover'?release(d.name,t):0
 for(const l of legs){
   const foot=pos(l.foot);foot.y=.107
   const side=ori(origin)
   const q=side.clone().multiply(rot(0,l.s*.133))
   const pole=V(l.s*(.22+.89*load),.037,1).applyQuaternion(side)
   for(let k=0;k<2;k++){
     solve(l.thigh,l.shin,l.foot,foot,pole,q)
     foot.y+=.0003-low(l.foot,l.sole)
   }
 }
}
function showcase(t){
  const v=Math.sin(t*Math.PI)
  hip.position.set(.009,.944,-.01)
  hip.quaternion.copy(rot(0,-.123,-.039))
  b.Spine.quaternion.copy(rot(-.031,.244,.081))
  for(const l of legs){
    const foot=V(l.s*.132,.14,-l.s*.115)
    const q=rot(0,l.s*.107)
    const pole=V(.025*l.s,0,1)
    for(let i=0;i<2;i++){
      solve(l.thigh,l.shin,l.foot,foot,pole,q)
      foot.y-=low(l.foot,l.sole)
    }
  }
  orient(b.Head,rot(-.117+.018*v,-.163,.221))

}
let prevWrist
function drive(d,i,t,path){
  let src
  put(actor,d.frames[i])
  if(d.form==='soul'&&!d.beats.length&&i>9&&i<16){
    // The buff changes state in one tick. Blend only the affected joints over the surrounding six frames.
    const end=d.frames[16],start=d.frames[9],f=fade(i,8,17)
    for(const [k,j] of actor.joints.entries()){
      const r=k*11
      const a=Q().fromArray(start,r+3),z=Q().fromArray(end,r+3)
      if(a.angleTo(z)>.057)j.quaternion.copy(a.slerp(z,f))
      const p=V().fromArray(start,r),q=V().fromArray(end,r)
      if(p.distanceTo(q)>.019)j.position.copy(p.lerp(q,f))
    }
  }
  apply()
  if(d.form==='gait'||d.form==='kata'){
    origin.position.set(0,0,0);origin.quaternion.identity()
    if(d.form==='gait'){source[d.name](t,source.b);src=source}
    else src=silver(d,i,kata)
    transfer(src,d.form==='kata',d.name==='Run')

  }else{
    if(d.form==='study')showcase(t)
    else settle(d,t)
  }
  const travel=d.form==='gait'||d.form==='kata',phase=t*2*Math.PI/d.seconds
  b.Hem.position.copy(b.Hem.rest)
  b.Bloom.quaternion.slerp(Q(),travel?.85:.5)
  if(d.form==='study')b.Mane.quaternion.copy(rot(.053,.046,.02))
  if(travel)b.Mane.quaternion.copy(ori(b.Head).invert().multiply(rot(.621,.016,.113*Math.sin(phase))))
  for(let j=0;j<19;j++){
     const o=b['Sepal_'+String(j).padStart(2,'0')]
     const a=2*Math.PI*j/19,off=1-Math.cos(a)
     const raw=Math.atan2(o.quaternion.x,o.quaternion.w)*2+(j>=10?2*Math.PI:0)
     o.quaternion.copy(rot(1.301+.218*raw+.084*off,a))
     o.position.y+=.234+.034*Math.sin(j*7)
     o.position.z-=.011
     o.scale.set(.867,.931,.878-.033*off)
  }
  if(travel){b.Bloom.position.z-=.084;b.Bloom.scale.x*=.782}
  if(d.form!=='study'&&d.name!=='Idle'){
    const target=ori(b.Head).invert().multiply(ori(origin))
    b.Mane.quaternion.copy(target.clone().multiply(rot(d.name==='Walk'?.282:d.name==='Run'?.539:.743,-.04,.085*Math.sin(phase))))
    b.Fringe.quaternion.slerp(target.multiply(rot(.258,-.072,.035)),.54)
    b.Fringe.scale.set(.782,.699,.866)
    b.Mane.scale.set(.874,.931,.88)
  }
  if(path==='test')return options(b,legs,d,t,{q:ori(b.Stem),center:pos(b.Stem),span:.262},false)
  if(d.form!=='kata')wield(b,legs,d,t,null,path)
  else{
    const l=legs[0],w=pos(l.hand),q=ori(l.hand),pole=pos(l.elbow).sub(pos(l.arm))
    const target=w.clone()
    const center=pos(b.Ribs)
    for(const h of [-.126,-.063,0,.104,.17,.22]){
       const v=V(.015,-.067,.002+h).applyQuaternion(q).add(target)
       const delta=v.clone().sub(center)
       const side=fade(Math.abs(delta.x),.412,.153)
       const high=fade(delta.y,.751,.047)
       const depth=delta.y>.216?.253:delta.y<-.344?.365:.287
       if(delta.z<depth&&side>0){
         target.z+=(depth-delta.z)*side*high
         target.x-=Math.max(0,.346+delta.x)*.34*side*(1-high)
       }
       if(h<0&&v.distanceTo(pos(l.elbow))<.119)target.z+=.023
    }
    const p=pos(l.arm)
    if(target.distanceTo(p)>.528)target.sub(p).setLength(.528).add(p)
    if(target.distanceTo(w)>.0001)solve(l.arm,l.elbow,l.hand,target,pole,q)
    const forearm=pos(l.elbow).sub(pos(l.hand)).normalize()
    const palm=V(-.015,.067,-.002).normalize().applyQuaternion(q)
    const angle=palm.angleTo(forearm)
    if(angle>.71){
      const cur=V(0,0,1).applyQuaternion(q)
      const target=cur.clone().projectOnPlane(forearm).normalize()
      const tilt=cur.angleTo(target)
      const armQ=tilt<.664?q:Q().slerp(Q().setFromUnitVectors(cur,target),1-.664/tilt).multiply(q)
      const up=V(-.015,.067,0).normalize().applyQuaternion(armQ)
      const guide=forearm.clone().projectOnPlane(V(0,0,1).applyQuaternion(armQ)).normalize()
      const diff=up.angleTo(guide)
      const roll=diff>.32?Q().slerp(Q().setFromUnitVectors(up,guide),1-.32/diff):Q()
      orient(l.hand,roll.multiply(armQ))
    }
    const last=i&&prevWrist
    const local=l.hand.quaternion
    if(last&&last.angleTo(local)>1.023)local.copy(last.clone().slerp(local,1.023/last.angleTo(local)))
    prevWrist=local.clone()
  }
  twine(b,d,i,src)
  trail()
  if(src?.at){origin.position.copy(src.at);origin.quaternion.copy(src.facing)}
}
const order=bones.map(n=>b[n.name]),keepers=parts.filter(p=>Object.keys(p.shapes).length)
// Keep every source sample. Add subframes when a heel dips or a rotating grip slides between keys.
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
   for(const l of legs){
     const h=low(l.foot,l.sole)
     if(h>=-.00065)continue
     const goal=pos(l.foot);goal.y+=.00029-h
     const pole=pos(l.shin).sub(pos(l.thigh))
     solve(l.thigh,l.shin,l.foot,goal,pole,ori(l.foot))
     revised=true
   }
   const grip=b[role.grip[0]],blade=ori(grip),axis=V(0,1,0).applyQuaternion(blade)
   const center=pos(grip)
   if(clip.form!=='kata')for(const l of legs){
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
   if(clip.form==='kata'){
     const group=Array.from({length:41},(_,i)=>b['Vine'+i])
     const points=group.map(o=>pos(o))
     const unit=ori(origin).invert()
     const tmp=V()
     for(let j=0;j<36;j++)for(let k=j+5;k<=40;k++){
       const r=.042-(j+k)*.00016
       const offset=tmp.subVectors(points[k],points[j]),d=offset.length()
       if(d>r-.003)continue
       const step=offset.setLength((r-d)*(j===0||k===40?1:.5)).applyQuaternion(unit)
       if(j)group[j].position.sub(step)
       if(k<40)group[k].position.add(step)
       revised=true
     }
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
 const path=['enemy','soul','summon','contract'].includes(d.form)||d.name==='Invitation'?route(d.clock.map((t,i)=>drive(d,i,t,'test')),d.clock):null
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
   const keys={Blink_R:Math.max(gaze.value.z,y),Blink_L:gaze.value.z,Smile:x,Focus:z,Release_R:release(d.name,t),Release_L:['study','gait','kata'].includes(d.form)?1:0}
   for(const [,names,array] of morphs)for(const [j,k] of names.entries())array[i*names.length+j]=keys[k]
 }
 assert(poses.every(Number.isFinite),d.name)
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
