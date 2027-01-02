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

const hem=['RightTrain','LeftTrain'].filter(n=>b[n]).map(n=>{
  const sheet=b[n],end=b[n+'Hem'],pool=[]
  for(const p of parts)for(let i=0;i<p.joints.length;i+=4)if(p.joints[i]===record[n]&&p.weights[i+1]>.35)
    pool.push({v:V().fromArray(p.xyz,i/4*3).sub(sheet.bind),w:p.weights[i+1]})
  return {sheet,end,pool}
})
function trail(){
 for(const {sheet,end,pool} of hem){
   end.position.copy(end.rest)
   sheet.updateWorldMatrix(true,false)
   const a=sheet.matrixWorld.elements
   let h=-1e5
   for(const {v,w} of pool)h=Math.max(h,(.008-(v.x*a[1]+v.y*a[5]+v.z*a[9]+a[13]))/w)
   end.position.y+=Math.max(0,h)/Math.max(.02,a[5])
 }
}
function equip(d,t){
  const walk=d.form==='gait',run=d.name==='Run',u=t/d.seconds*Math.PI*2
  for(const l of legs){
    const sleeve=b[l.i?'LeftSleeve':'RightSleeve']
    if(sleeve)orient(sleeve,rot(.197+l.s*.026*Math.sin(u),-.15*l.s,l.s*.158))
  }
  if(b.Fan){
    const right=b.RightHand
    // Point the fan along the source weapon's +Z. A slight outward bank
    // brings the broad rim out past the elbow during the rear swing.
    if(walk)right.quaternion.multiply(rot(0,0,run?-.429:-.238))
    b.Fan.quaternion.copy(rot(Math.PI*.5,0,0)).multiply(rot(0,Math.PI*.5,0))
    if(run)b.Fan.quaternion.premultiply(rot(0,-.28*fade(pos(right).z,.075,-.14)))
    if(walk)b.Foxfire.scale.setScalar(.00001)
  }
}
function fold(level){
  const f=1-clamp(level)
  for(let i=0;i<=18;i++)b['Leaf_'+i].quaternion.copy(rot(0,0,(i-9)*2.46/18*f))
}
function reach(l,offset){
  const q=ori(l.hand)
  const delta=offset.clone().applyQuaternion(ori(origin)),target=pos(l.hand).add(delta)
  const pole=pos(l.elbow).sub(pos(l.arm)).projectOnPlane(pos(l.hand).sub(pos(l.arm)).normalize())
  const sleeve=b[l.i?'LeftSleeve':'RightSleeve'],h=ori(sleeve)
  arm(l,target,q,pole)
  orient(sleeve,h)
}
// The game's own fox choreography runs until her armour breaks.
const danced=d=>d.form==='enemy'&&!/^phase_[23]$/.test(d.name)
function guard(d,t){
  const wave=(a,k,h,e)=>fade(t,a,k)*fade(t,e,h)
  const fan=ori(b.Fan)
  if(d.form==='gait'){
    fold(d.name==='Run'?.227:.338)
  }else if(d.form==='kata'){
    // The fox's hilt is lower than the sword grip. Register it just outside
    // the gathered waist, and turn the palm out of the rolled sleeve.
    const h=b.RightHand
    const forward=ori(origin).invert().multiply(ori(hip))
    const front=hip.worldToLocal(pos(b.Fan))
    const at=fade(front.y,.356,.157)*fade(Math.abs(front.x),.301,.148)
    const padding=.213+.027*fade(front.y,.094,-.015)+(d.move==='rise'?.039*wave(.057,.122,.216,.301):0)
    const swing=d.move==='spin'||d.move==='sweep'?wave(.072,.133,.236,.324):0
    const k=at*Math.max(0,padding-front.z)*(1-swing)
    if(k>.00002)reach(legs[0],V(0,0,k).applyQuaternion(forward))
    if(d.move==='rise'&&t>.55)reach(legs[0],V(.127,.014,.037).multiplyScalar(wave(.55,.643,.861,.967)))
    if(d.move==='spin'||d.move==='sweep'){
      const f=wave(.043,.129,.236,.324)
      reach(legs[1],V(.017,.049,-.129).multiplyScalar(f))
      reach(legs[0],V(-.016,-.01,.168).multiplyScalar(f))
    }
    if(d.move==='draw')reach(legs[1],V(0,.029,-.17).multiplyScalar(wave(.016,.064,.203,.278)))
    const face=pos(b.Fan).sub(pos(b.Head)).applyQuaternion(ori(b.Head).invert())
    const out=fade(Math.abs(face.y+.061),.23,.126)*fade(Math.abs(face.x),.288,.173)*fade(face.z,.252,.131)
    if(out>.001)reach(legs[0],V(0,0,.097*out).applyQuaternion(ori(origin).invert().multiply(ori(b.Head))))
    const away=pos(h).sub(pos(b.RightElbow)).normalize(),dir=pos(b.Fan).sub(pos(h)).normalize()
    const dot=away.dot(dir)
    if(dot<-.199){
      const goal=dir.clone().addScaledVector(away,-.127-dot).normalize()
      orient(h,Q().setFromUnitVectors(dir,goal).multiply(ori(h)))
    }
    orient(b.Fan,fan)
    const open=Math.max(...d.beats.map(v=>wave(v-.14,v-.013,v+.032,v+.159)),0)
    fold(.086+.195*open)
  }else if(d.name==='Recover')fold(1-.679*wave(.213,.526,1.426,1.946))
  else if(d.form==='soul'&&d.magic)fold(1-.823*wave(.101,.184,.235,.329))
  else if(d.name==='phase_3'){
    const w=wave(.12,.21,.371,.446),h=wave(.584,.695,.742,.876)
    reach(legs[0],V(-.07*w+.026*h,.053*w+.061*h+.073*wave(.767,.856,.881,.956),.09*w+.128*h+.067*wave(.361,.421,.451,.481)))
    const roll=wave(.085,.169,.335,.404)
    const toward=pos(b.Fan).sub(pos(b.RightHand)).normalize()
    const goal=toward.clone().addScaledVector(V(-.58,.65,.565).applyQuaternion(ori(origin)),roll*.912).normalize()
    orient(b.RightHand,Q().setFromUnitVectors(toward,goal).multiply(ori(b.RightHand)))
    if(t>.35)reach(legs[1],V(.022,.028,-.063).multiplyScalar(wave(.35,.41,.558,.624)))
    orient(b.Fan,fan)
    fold(1-.782*wave(.098,.249,.387,.487)-.734*wave(.569,.65,.782,.927))
  }else if(d.name==='phase_2'){
    const w=wave(.674,.781,.919,1.018)
    reach(legs[1],V(.068*w,.074*w,-.112*w))
    reach(legs[0],V(0,-.035*w,.092*w));orient(b.Fan,fan)
    fold(1-.79*w)
  }else if(danced(d))fold(.09+.91*b.Fan.userData.open)
  else fold(1)
}
function landing(t){
  const fall=fade(t,.128,.784)*(1-fade(t,1.26,2.011))
  if(!fall)return
  for(const l of legs){
    const wide=l.i?1.782:1.697
    const roll=wide*fall
    const up=V(-Math.sin(roll),Math.cos(roll),-(l.i?.181:.278)*fall**1.71).normalize()
    const q=ori(l.foot)
    const correction=Q().setFromUnitVectors(up.applyQuaternion(q),V(0,1,0))
    orient(l.foot,q.premultiply(correction))
    const target=pos(l.foot)
    target.y+=.00068*fade(fall,0,.18)-low(l.foot,l.sole)
    const pole=pos(l.shin).sub(pos(l.thigh))
    solve(l.thigh,l.shin,l.foot,target,pole,q)
  }
}
function showcase(t){
  const v=Math.sin(t*Math.PI)
  hip.position.set(.016,.948,-.011)
  hip.quaternion.copy(rot(0,-.134,.013))
  b.Spine.quaternion.copy(rot(-.079,-.292,.006))
  orient(b.Head,rot(-.018+.025*v,-.248,.233))
  for(const l of legs){
    const foot=V(l.s*.039,.14,l.s*.093)
    const q=rot(0,l.s*.154)
    const pole=V(.025*l.s,0,1)
    for(let i=0;i<2;i++){
      solve(l.thigh,l.shin,l.foot,foot,pole,q)
      foot.y-=low(l.foot,l.sole)
    }
  }
  const hand=rot(.096,-.651,1.158)
  arm(legs[0],V(-.35,1.202,.176).sub(b.Fan.rest.clone().applyQuaternion(hand)),hand,V(-.4,-1.32,-.586))
  orient(b.Fan,rot(.089,-.162,.511+.031*v))
  arm(legs[1],V(.316,1.394+.013*v,.303),rot(-.133,2.731,-1.814-.051*v),V(.091,-1,-.783))
  for(const l of legs)orient(b[l.i?'LeftSleeve':'RightSleeve'],rot(.068,-l.s*.134,l.s*.227))
  b.Foxfire.position.set(-.102,-.074,.008);b.Foxfire.scale.setScalar(.706+.064*v)
  orient(b.Foxfire,rot(.058,-.091,.069+.118*v))
}
function drive(d,i,t){
  put(actor,d.frames[i])
  apply()
  if(d.form==='gait'||d.form==='kata'){
    let src
    origin.position.set(0,0,0);origin.quaternion.identity()
    if(d.form==='gait'){source[d.name](t,source.b);src=source}
    else src=silver(d,i,kata)
    transfer(src,d.form==='kata',d.name==='Run')
    equip(d,t)
    if(src.at){origin.position.copy(src.at);origin.quaternion.copy(src.facing)}
  }
  if(d.form==='study')showcase(t)
  if(d.name==='Recover')landing(t)
  if(['enemy','soul','contract'].includes(d.form)&&d.beats.length&&!danced(d)){
    let glow=0
    for(const t0 of d.beats)glow=Math.max(glow,fade(t,t0-.326,t0-.041)*fade(t,t0+.24,t0+.025))
    if(glow>0){
      b.Foxfire.position.set(-.101,-.076,.013)
      b.Foxfire.scale.setScalar(.91*glow)
      orient(b.Foxfire,ori(origin).multiply(rot(.094,.263*Math.sin(t*3),.183*Math.cos(t*5))))
    }
  }
  guard(d,t);flex();trail()
}
import {fitFan,unwind} from './clearance.mjs'
const cloth=fitFan(b,bones,parts,record)
const order=bones.map(n=>b[n.name]),keepers=parts.filter(p=>Object.keys(p.shapes).length)
// Preserve every source time. Only subdivide a span when the rotating shin
// would sweep the heel through the ground between two good samples.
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
 const poses=new Float32Array(10*order.length*n)
 const cap=[]
 const morphs=keepers.map(p=>[p.name,Object.keys(p.shapes),new Float32Array(n*Object.keys(p.shapes).length)])
 const rise=danced(d)&&cloth.ease(d.clock.map((t,i)=>(drive(d,i,t),cloth.lift())),clock)
 for(const [i,t] of d.clock.entries()){
   drive(d,i,t)
   if(rise)cloth.raise(rise[i])
   cap.push(cloth.frame(d.form==='study'))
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
 cloth.sweep(poses,clock,cap)
 if(d.form==='kata')unwind(bones,record,role.limbs,poses,clock)
 assert(poses.every(Number.isFinite),d.name)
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
