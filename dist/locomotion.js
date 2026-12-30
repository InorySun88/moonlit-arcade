import * as T from './vendor/three.js'
import {V,sin,cos,abs,max,min,exp,sqrt,tau,clamp,lerp,fade} from './geometry.js'
import {createYinling,weaponArms,strideClock} from './yinling.js'
import {joints,outsole,clips} from './locomotion-data.js'
import {treadDepth} from './stair-gait.js'
import {gaitClip} from './character-model.js'

// One walk and one run for the whole cast. Yinling's approved export supplies the
// movement, her solver supplies starts, stops, turns and stairs, and this module fits
// both to any skeleton. A character may only adjust the numbers in `gaits`.
//
//   const gait=dress(skin,driver,gaits.name)    a released GLB with her own cloth clips
//   const motion=locomotion(model,gaits.name)   a character with her own root
//   const motion=wear(hero,model,gaits.name)    a character standing in for the hero
//   bakeGait(model,gaits.name)                  the same frames for a Blender timeline
//
// Actor space is metres, +Y up, +Z ahead. Bones must have unrotated bind matrices.

// Multipliers of Yinling's own movement, and a few small offsets. Leg length, boots and
// bone lengths are measured from the model, never typed in.
const limits={
  stride:[.8,1.2,1],   // step length for the leg; the cadence follows, speed never changes
  blendRate:[4,18,13], // response to starting, slowing and stopping, per second
  bounce:[0,1.8,1],    // rise and fall of the pelvis
  sway:[0,1.8,1],      // sideways travel and roll of the pelvis
  twist:[0,1.8,1],     // counter-rotation of waist and ribs
  arms:[0,1.5,1],      // arm swing
  width:[.6,2.2,1],    // distance between the two lines of footprints
  lean:[-.15,.2,0],    // extra forward pitch of the back at full stride, radians
  stairDrop:[0,.1,0],    // extra knee room on short treads, metres
  stairOffset:[0,.1,.074], // forward clearance for a closed skirt on a flight
  turnout:[-.2,.35,0]  // extra outward angle of each boot, radians
}
export function defineGait(name,{height,splay=[0,0],fight={},cadence='own',hold=[],groundBoots=false,bellSkirt=false,treadBoots=false,...style}={}){
  if(!hold.every(side=>side==='right'||side==='left'))throw Error(name+': hold lists right, left or both')
  if(typeof bellSkirt!=='boolean')throw Error(name+': bellSkirt is a boolean')
  if(typeof treadBoots!=='boolean')throw Error(name+': treadBoots is a boolean')
  const gait={name,height,splay,cadence,hold,groundBoots,bellSkirt,treadBoots,fight:{body:1,x:1,z:1,...fight}}
  for(const key of Object.keys(style))if(!limits[key])throw Error(`${name}: unknown gait setting "${key}". Use ${Object.keys(limits).join(', ')}`)
  for(const [key,[low,high,normal]] of Object.entries(limits)){
    const v=style[key]??normal
    if(!(v>=low&&v<=high))throw Error(`${name}: ${key} ${v} is outside ${low} to ${high}`)
    gait[key]=v
  }
  return Object.freeze(gait)
}
// height: pelvis above the floor when it differs from the bind pose. splay: angle already
// modelled into the right and left boot. fight: reach of the shared combat stance.
// cadence 'hero': shares the hero's footsteps instead of stepping to her own leg length.
// groundBoots: place each measured sole on the floor instead of preserving a tiny exported bind-pose gap.
// treadBoots: use both sides of the exported sole to clear the edge of a stair.
// bellSkirt: leave room for a wide, closed skirt and keep the boot under it on a flight.
// hold: arms that carry a weapon and so stay on the model's own clip, on the same beat.
export const gaits={
  yinling:defineGait('yinling',{cadence:'hero',blendRate:8,stairDrop:.058,fight:{body:.86},hold:['right','left'],groundBoots:true,treadBoots:true,bellSkirt:true,stairOffset:.022}),
  raid_bellwarden:defineGait('raid_bellwarden',{splay:[-.262,.262],stride:.82,width:2.19,bounce:.83,sway:1.32,twist:.78,arms:.46,hold:['right','left'],groundBoots:true,treadBoots:true,turnout:.145}),
  fujino:defineGait('fujino',{cadence:'hero',hold:['right','left']}),
  // Both Juzo exports use the same held arms and boot clearance.
  juzo:defineGait('juzo',{hold:['right','left'],groundBoots:true,stride:.96}),
  akari:defineGait('akari',{treadBoots:true,cadence:'hero',height:.94,hold:['right','left'],fight:{body:.8,x:.8,z:.8}}),
  // A shorter step keeps her knees inside the long skirt.
  tsubaki:defineGait('tsubaki',{splay:[-.25,.307],stride:.9,hold:['right','left'],fight:{x:.88,z:.9}}),
  sosuke:defineGait('sosuke',{hold:['right']}),
  yayoi:defineGait('yayoi',{hold:['right'],bellSkirt:true}),
  yae:defineGait('yae',{hold:['right','left']})
}

// A boot rolls over the floor without slipping when its ankle advances by its height
// times the change of pitch, whatever the shape of the heel, ball and toe.
const pitchLow=-1.2,pitchStep=.01,pitches=291
export function bootRoll(points){
  const support=a=>{let y=-Infinity;for(const [z,down] of points)y=max(y,down*cos(a)+z*sin(a));return y}
  const travel=new Float64Array(pitches)
  for(let i=1;i<pitches;i++)travel[i]=travel[i-1]+pitchStep*support(pitchLow+(i-.5)*pitchStep)
  const at=a=>{
    const u=clamp((a-pitchLow)/pitchStep,0,pitches-1.0001),i=Math.floor(u)
    return lerp(travel[i],travel[i+1],u-i)
  }
  const rest=at(0)
  return {points,support,roll:a=>at(a)-rest}
}
const source=bootRoll(outsole)

function unpack(text,Kind){
  const raw=atob(text),bytes=new Uint8Array(raw.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
  return new Kind(bytes.buffer)
}
const performances=new WeakMap()
// Decode once. Each foot is kept as the point it would occupy if flat on the floor.
function performance(sourceClips=clips){
  if(performances.has(sourceClips))return performances.get(sourceClips)
  const library={}
  for(const [name,{frames,speed,...data}] of Object.entries(sourceClips)){
    const pelvis=unpack(data.pelvis,Float32Array),feet=unpack(data.feet,Float32Array)
    const turns=Float32Array.from(unpack(data.turns,Int16Array),x=>x/32767)
    const travel=speed*frames/60,mean=joints.map(()=>new T.Vector4()),centre=V(),q=new T.Vector4()
    for(let i=0;i<frames;i++){
      centre.x+=pelvis[i*3]/frames;centre.y+=pelvis[i*3+1]/frames;centre.z+=pelvis[i*3+2]/frames
      for(const [j,sum] of mean.entries()){
        q.fromArray(turns,(i*joints.length+j)*4)
        sum.addScaledVector(q,sum.dot(q)<0?-1:1)
      }
    }
    const tracks=[0,5].map(side=>{
      const rows=Array.from({length:frames},(_,i)=>{
        const [x,z,lift,pitch,yaw]=feet.subarray(i*10+side,i*10+side+5),r=source.roll(pitch)
        return {x:x-r*sin(yaw),z:z-r*cos(yaw),lift,pitch,yaw}
      })
      // Hold the bearing boot exactly still on the floor, and spread the correction
      // over the free part of the step.
      const bearing=i=>rows[(i+frames)%frames].lift<.0015
      let first=0
      while(!bearing(first)||bearing(first-1)){
        if(++first===frames)throw Error(name+' needs a planted and a free foot')
      }
      let count=0,mid=0,line=0
      while(bearing(first+count)){
        const r=rows[(first+count)%frames]
        mid+=r.z+travel*count/frames;line+=r.x;count++
      }
      mid/=count;line/=count
      const fix=k=>{const r=rows[(first+k)%frames];return [line-r.x,mid-travel*k/frames-r.z]}
      const start=fix(0),end=fix(count-1),free=frames-count+1
      const fixes=rows.map((_,k)=>{
        if(k<count)return fix(k)
        const u=fade(k-count+1,0,free)
        return [lerp(end[0],start[0],u),lerp(end[1],start[1],u)]
      })
      for(const [k,[x,z]] of fixes.entries()){
        const r=rows[(first+k)%frames]
        r.x+=x;r.z+=z
        if(k<count)r.lift=0
      }
      return {rows,strike:first/frames,duty:(count-1)/frames}
    })
    library[name]={frames,speed,travel,pelvis,turns,centre,tracks,mean:mean.map(v=>v.normalize())}
  }
  performances.set(sourceClips,library)
  return library
}
export const strideLength=run=>performance()[run?'Run':'Walk'].travel

const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),quat=()=>new T.Quaternion()
const swing=/^(right|left) (arm|elbow|hand)$/
// Put the authored walk or run on the solver's own bones. Returns the two footprints.
function reference(driver,gait,stride,sourceClips){
  const takes=performance(sourceClips),bones=joints.map(name=>driver.rig.getObjectByName(name)),clock=strideClock(stride,gait.blendRate)
  const now=joints.map(quat),hips=V(),feet=[0,1].map(()=>({x:0,z:0,lift:0,pitch:0,yaw:0}))
  const marks=[0,1].map(()=>({x:0,z:0,lift:0,pitch:0,yaw:0}))
  const a=quat(),b=quat(),m=quat(),turn=quat(),euler=new T.Euler(),v=V()
  const pelvisAt=joints.indexOf('pelvis')
  function read({turns,mean},j,i,k,f,out){
    const n=joints.length
    out.fromArray(turns,(i*n+j)*4).slerp(b.fromArray(turns,(k*n+j)*4),f).normalize()
    // Scale the movement around its own average, not around a T-pose.
    const name=joints[j],scale=name==='pelvis'?gait.sway:name==='spine'||name==='ribs'?gait.twist:swing.test(name)?gait.arms:1
    if(scale!==1){
      m.copy(mean[j]);b.copy(m).invert().multiply(out)
      if(b.w<0)b.set(-b.x,-b.y,-b.z,-b.w)
      const half=Math.acos(clamp(b.w,-1,1)),s=sin(half)
      if(s>1e-6){const r=sin(half*scale)/s;b.set(b.x*r,b.y*r,b.z*r,cos(half*scale))}
      out.copy(m).multiply(b)
    }
    return out
  }
  function sample(phase,run,legScale,runReach=1){
    for(const [w,take] of [[1-run,takes.Walk],[run,takes.Run]]){
      const {frames,pelvis,centre,tracks}=take,u=((phase%1)+1)%1*frames,i=Math.floor(u)%frames,k=(i+1)%frames,f=u-Math.floor(u)
      const first=take===takes.Walk
      if(!first&&!w)break
      for(const [j,out] of now.entries()){
        if(first)read(take,j,i,k,f,out)
        else out.slerp(read(take,j,i,k,f,a),w)
      }
      const at=c=>lerp(pelvis[i*3+c],pelvis[k*3+c],f)
      v.set(centre.x+(at(0)-centre.x)*gait.sway,centre.y+(at(1)-centre.y)*gait.bounce,at(2))
      if(first)hips.copy(v).multiplyScalar(w);else hips.addScaledVector(v,w)
      for(const [n,out] of feet.entries()){
        const {rows}=tracks[n],p=rows[i],q=rows[k]
        // The footprint jumps back one stride between the last frame and the first
        // only in time, not in space, so neighbouring rows always interpolate.
        const side=n?1:-1
        const mark={x:lerp(p.x,q.x,f)*legScale*gait.width,z:lerp(p.z,q.z,f)*stride*runReach,lift:lerp(p.lift,q.lift,f)*legScale,
          pitch:lerp(p.pitch,q.pitch,f),yaw:lerp(p.yaw,q.yaw,f)+side*gait.turnout}
        for(const key in mark)out[key]=first?mark[key]*w:out[key]+mark[key]*w
      }
    }
  }
  function solved(){
    for(const [n,mark] of marks.entries()){
      const {x,z,lift,pitch,yaw}=driver.footprints[n],r=source.roll(pitch)
      mark.x=x*.01-r*sin(yaw);mark.z=z*.01-r*cos(yaw);mark.lift=lift*.01;mark.pitch=pitch;mark.yaw=yaw
    }
    return marks
  }
  function lay(move,legs){
    for(const [j,bone] of bones.entries())bone.quaternion.slerp(now[j],j===pelvisAt?legs:move)
    bones[pelvisAt].position.lerp(v.copy(hips).multiplyScalar(100),legs)
    for(const [n,mark] of marks.entries())for(const key in mark)mark[key]=lerp(mark[key],feet[n][key],legs)
    return marks
  }
  const spine=joints.indexOf('spine'),head=joints.indexOf('head')
  function step(legScale,input,personal){
    const {phase,stairs,climb,dt,speed,wish,turn:bend,look,tilt,runReach=1}={...driver.stride,...input}
    clock.advance(dt,speed,wish,{phase,stairs},runReach)
    solved()
    const {move}=clock
    if(!move)return marks
    // A short quick step on a flight needs a smaller arm swing than a level sprint.
    sample(clock.phase,clock.run*(1-.4*stairs),legScale,runReach)
    const rise=climb*stairs
    now[spine].multiply(turn.setFromAxisAngle(X,(rise>0?.12:.03)*rise+gait.lean*(.35+.65*clock.run)))
    now[head].multiply(turn.setFromAxisAngle(Y,clamp(look*.3+bend*.14,-.48,.48)))
      .multiply(turn.setFromAxisAngle(X,clamp(tilt*.52,-.45,.45)-gait.lean*(.35+.65*clock.run)))
    // A supplied idle is blended once in fit(), including the final step.
    const weight=personal?1:move
    return lay(weight,weight*(1-stairs))
  }
  // An exact frame of the loop, without the solver. For timelines and tests.
  function at(run,phase,legScale){
    sample(phase,run,legScale)
    now[spine].multiply(turn.setFromAxisAngle(X,gait.lean*(.35+.65*run)))
    now[head].multiply(turn.setFromAxisAngle(X,-gait.lean*(.35+.65*run)))
    return lay(1,1)
  }
  return {step,at,solved,clock,marks,feet}
}

// The cast's naming styles: "right thigh", "right_thigh", "RightThigh", "R_thigh", "Thigh.R".
const words={hips:'pelvis',pelvis:'pelvis',spine:'spine',ribs:'ribs',chest:'ribs',neck:'neck',head:'head',
  thigh:'thigh',shin:'shin',knee:'shin',foot:'foot',arm:'arm',upper:'arm',upperarm:'arm',elbow:'elbow',forearm:'elbow',hand:'hand'}
// A model may tag its hair with these names to take the solver's standing and combat hair.
const solverHair=/^(nape|hair|ends|(right|left) (curls|ribbon|sidelock))$/
export function jointName(bone){
  const tagged=bone.userData.motion||bone.userData.name||bone.name
  if(joints.includes(tagged)||solverHair.test(tagged)||/^(right|left) (thigh|shin|foot)$/.test(tagged))return tagged
  let side='',key=tagged.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[_.]/g,' ')
  key=key.replace(/^(right|left|r|l) | (r|l)$/g,(_,a,b)=>{side=(a||b)[0]==='r'?'right':'left';return ''}).replaceAll(' ','')
  const word=words[key],paired=/^(thigh|shin|foot|arm|elbow|hand)$/.test(word)
  return word&&paired===!!side?(side?side+' ':'')+word:null
}
export function readSkeleton(model){
  const bones={},all=new Map()
  model.traverse(o=>{
    if(o.isBone){const name=jointName(o);if(name)bones[name]??=o}
    if(!o.isSkinnedMesh)return
    for(const [i,bone] of o.skeleton.bones.entries())if(!all.has(bone)){
      const m=o.skeleton.boneInverses[i].clone().invert(),p=V(),q=quat(),s=V()
      m.decompose(p,q,s)
      all.set(bone,{p,q})
    }
  })
  const missing=['pelvis','spine','ribs','neck','head'].concat(...['right','left'].map(s=>['thigh','shin','foot','arm','elbow','hand'].map(k=>s+' '+k))).filter(k=>!bones[k])
  if(missing.length)throw Error((model.name||'Model')+' has no bone for '+missing.join(', ')+'. Name it like Yinling or set userData.motion')
  const bind={}
  for(const [name,bone] of Object.entries(bones)){
    const rest=all.get(bone)
    if(!rest){if((joints.includes(name)||solverHair.test(name))&&!swing.test(name)&&!words[name]){delete bones[name];continue}throw Error(name+' does not deform any mesh')}
    if(1-abs(rest.q.w)>1e-4)throw Error(name+' has a rotated bind matrix. Export bones along the world axes')
    bind[name]=rest.p
  }
  return {bones,bind}
}
// Lower edge of the actual boot, as forward and down distances from the ankle.
export function measureBoot(model,foot,rest,splay=0,treadBoots=false){
  const rows=[],p=V()
  model.traverse(m=>{
    if(!m.isSkinnedMesh)return
    const at=m.skeleton.bones.indexOf(foot)
    if(at<0)return
    const {position,skinIndex,skinWeight}=m.geometry.attributes
    for(let i=0;i<position.count;i++){
      let w=0
      for(let k=0;k<4;k++)if(skinIndex.getComponent(i,k)===at)w+=skinWeight.getComponent(i,k)
      if(w<.6)continue
      p.fromBufferAttribute(position,i).applyMatrix4(m.bindMatrix).sub(rest).applyAxisAngle(Y,-splay)
      rows.push(treadBoots?[p.z,-p.y,p.x]:[p.z,-p.y])
    }
  })
  if(rows.length<8)throw Error('No boot is weighted to '+foot.name)
  const edge=new Set()
  for(let a=pitchLow;a<=1.7;a+=.02){
    let best,high=-Infinity
    for(const row of rows){const y=row[1]*cos(a)+row[0]*sin(a);if(y>high){high=y;best=row}}
    edge.add(best)
  }
  const boot=bootRoll([...edge])
  if(treadBoots){
    // Lower edge on both sides, including the instep and heel. One row per millimetre.
    const sections=new Map(),sole=boot.support(0)
    for(const [z,h,x] of rows)if(h>sole*.54){
      const key=2*Math.floor(1000*z)+(x>0?1:0),prev=sections.get(key)
      // Prefer the lower point, then the outer edge. The stair solver uses cm.
      if(!prev||prev[1]+.1*abs(prev[2])<100*(h+.1*abs(x)))sections.set(key,[100*z,100*h,100*x])
    }
    boot.tread=[...sections.values()]
    // With the heel raised the upper lip of a pointed toe reaches the
    // next step before the outsole directly beneath it.
    const tip=Math.max(...boot.tread.map(p=>p[0]))-1
    for(const [z,h,x] of rows)if(100*z>=tip&&h>sole*.54)boot.tread.push([100*z,100*h,100*x])
  }
  return boot
}

// Fit the measured outsole to a continuous sloping plank. Preserve the released
// walk/run swing phase; forward reach shares the available leg length with rise.
function placeBeamBoot(l,beam,player,mark,move,dt,roll,yaw,pitch,pivot){
  const {goal,boot}=l,{cs,sn}=beam,sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch)
  const sx=beam.x*cy-beam.z*sy,sz=beam.x*sy+beam.z*cy
  let bearing=-Infinity,point
  for(const row of boot.tread){
    const [z,h,x]=row,level=sx*x+sz*(z*cp-h*sp)+h*cp+z*sp
    if(level>bearing){bearing=level;point=row}
  }
  const mix=beam.weight*move,air=mark.lift*move
  goal.x=lerp(goal.x,mark.x+roll*sy,mix)
  goal.z=lerp(goal.z,mark.z/(1+abs(beam.grade))+roll*cy,mix)
  // A reversal changes the stance under the body, not the rotation of the old
  // world-space foothold. Bring the feet back under their respective hips.
  goal.x=lerp(goal.x,mark.x,pivot)
  goal.z=lerp(goal.z,mark.z/(1+abs(beam.grade))+roll*cy,pivot)
  let wx=player.x+cs*goal.x+sn*goal.z,wz=player.z+cs*goal.z-sn*goal.x
  const planted=air<.018,ss=sn*cy+cs*sy,cc=cs*cy-sn*sy,[rz,rh,rx]=point
  // During sole roll the ankle moves around the bearing point. Release it into
  // the swing, and never carry an old planted foot through a teleport.
  const pin=l.plankPin??={}
  if(pin.tag===beam.tag&&pivot<1){
    if(planted&&pin.planted){
      const oldDist=pin.cp*rz-pin.sp*rh,newDist=cp*rz-sp*rh
      const px=pin.wx+.01*(oldDist*pin.ss+rx*pin.cc-newDist*ss-rx*cc)
      const pz=pin.wz+.01*(oldDist*pin.cc-rx*pin.ss-newDist*cc+rx*ss)
      if(Math.hypot(px-wx,pz-wz)<.64){wx=lerp(px,wx,pivot);wz=lerp(pz,wz,pivot)}
    }else if(!planted){
      if(pin.planted){pin.ex=pin.wx-wx;pin.ez=pin.wz-wz}
      const a=exp(-dt*16);pin.ex*=a;pin.ez*=a;wx+=pin.ex*(1-pivot);wz+=pin.ez*(1-pivot)
    }
  }else {pin.tag=beam.tag;pin.ex=0;pin.ez=0}
  pin.wx=wx;pin.wz=wz;pin.sp=sp;pin.cp=cp;pin.ss=ss;pin.cc=cc;pin.planted=planted&&pivot<1
  const ex=wx-player.x,ez=wz-player.z
  goal.x=lerp(goal.x,cs*ex-sn*ez,beam.weight)
  goal.z=lerp(goal.z,cs*ez+sn*ex,beam.weight)
  goal.y=lerp(goal.y,beam.h+beam.x*goal.x+beam.z*goal.z+.01*bearing+air,beam.weight)
}

const yinlingLeg=.8512
const torso=/^(pelvis|spine|ribs|neck|head)$/
// Fit the shared movement to a skeleton that has its own proportions and boots.
// clips: the model's own clips move hair, cloth and the arms in gait.hold.
// lead: another body on the same driver, already posed this frame. Share its footprints.
export function wear(driver,model,gait=gaits.yinling,{clips=false,lead}={}){
  const {bones,bind}=readSkeleton(model),{pelvis}=bones,origin=driver.rig.getObjectByName('pelvis')
  if(!origin)throw Error('The driver has no skeleton to follow')
  const span=(a,b)=>bind[b].clone().sub(bind[a])
  const legs=['right','left'].map((side,i)=>{
    const [thigh,shin,foot,arm,elbow,hand]=['thigh','shin','foot','arm','elbow','hand'].map(k=>bones[side+' '+k])
    const upper=span(side+' thigh',side+' shin'),lower=span(side+' shin',side+' foot'),rest=bind[side+' foot'].clone()
    const boot=measureBoot(model,foot,rest,gait.splay[i],clips&&gait.treadBoots)
    return {s:i?1:-1,side,thigh,shin,foot,arm,elbow,hand,knee:shin,rest,boot,upper:upper.length(),lower:lower.length(),
      reach:upper.length()+lower.length()-.0002,joint:span('pelvis',side+' thigh'),down:upper.clone(),up:lower.clone(),alongUpper:upper.normalize(),alongLower:lower.normalize(),
      hip:V(),goal:V(),sole:quat(),heldGoal:V(),heldSole:quat(),heldPole:V(),fix:quat().setFromAxisAngle(Y,-gait.splay[i]),pole:V()}
  })
  const scale=(legs[0].reach+legs[1].reach)/2/yinlingLeg
  const stride=gait.cadence==='hero'?1:scale*gait.stride
  driver.setStride?.(stride,gait.bellSkirt)
  // A retargeted performance supplies footprints and upper-body keys on
  // the same shared clock. Boot fitting, stairs and transitions stay common.
  const ref=lead?.ref||reference(driver,gait,stride,model.userData.strides)
  // Straight copies for the torso and anything that hangs from it. Arms follow the
  // direction of each segment, so an A-pose and a relaxed pose give the same swing.
  const links=[],limbs=[]
  for(const [name,bone] of Object.entries(bones)){
    if(/ (thigh|shin|foot)$/.test(name))continue
    const from=driver.rig.getObjectByName(name),next={arm:'elbow',elbow:'hand'}[name.split(' ')[1]]
    if(!from)continue
    if(!swing.test(name)){if(!clips||torso.test(name))links.push({bone,from});continue}
    if(clips&&gait.hold.includes(name.split(' ')[0]))continue
    const target=next&&from.children.find(c=>c.name===name.split(' ')[0]+' '+next)
    limbs.push({bone,from,basis:target?quat().setFromUnitVectors(span(name,target.name).normalize(),target.position.clone().normalize()):quat()})
  }
  limbs.sort((a,b)=>'arm elbow hand'.indexOf(a.from.name.split(' ')[1])-'arm elbow hand'.indexOf(b.from.name.split(' ')[1]))
  const height=gait.height??bind.pelvis.y,flat=[0,0]
  for(const [i,l] of legs.entries())flat[i]=gait.groundBoots?0:l.rest.y-l.boot.support(0)
  const room=clips&&gait.bellSkirt,covers=room?['R_Mantle','L_Mantle'].map(k=>model.getObjectByName(k)):[]
  const world=(bone,top,out)=>{
    out.copy(bone.quaternion)
    for(let p=bone.parent;p&&p!==top;p=p.parent)out.premultiply(p.quaternion)
    return out
  }
  const q=quat(),r=quat(),euler=new T.Euler(),axis=V(),knee=V(),v=V(),at=V()
  // A weapon hung from the model's root rather than from a hand rides with the ribs,
  // like the arms that hold it.
  const loose=clips?pelvis.parent.children.filter(o=>o.isBone&&o!==pelvis):[],ribs=quat(),ribsAt=V()
  const place=(top,out)=>{
    out.set(0,0,0)
    for(let p=bones.ribs;p!==top;p=p.parent)out.applyQuaternion(p.quaternion).add(p.position)
    return out
  }
  // The clip shapes a closed skirt (rings of Gore_ joints) around its own level step. On a
  // flight the shared thigh rises further. Swing the cloth over it through the same extra
  // angle, and let what is below the knee hang.
  const cloth=[],clipThigh=[quat(),quat()]
  if(clips)model.traverse(o=>{if(o.isBone&&/^Gore_/.test(o.name))cloth.push(o)})
  // A pleat is parented to the pelvis or a joint on it. Work in pelvis space.
  function pleatPoint({position,parent}){
    v.copy(position)
    if(parent!==pelvis)v.applyQuaternion(parent.quaternion).add(parent.position)
    return v
  }
  function shiftPleat({position,parent},delta){
    if(parent!==pelvis)delta.applyQuaternion(r.copy(parent.quaternion).invert())
    position.add(delta)
  }
  function drape(wide,stairs){
    for(const [i,l] of legs.entries()){
      const extra=q.copy(l.thigh.quaternion).multiply(clipThigh[i].invert())
      if(extra.w<0)extra.set(-extra.x,-extra.y,-extra.z,-extra.w)
      const amount=fade(abs(extra.x),.02,.08),ahead=extra.x<0?1:-1
      if(!amount)continue
      for(const o of cloth){
        const v=pleatPoint(o)
        const share=(wide?fade(-v.y,.01,.086):1)*amount*fade(l.s*v.x,-.09,.04)*fade(ahead*v.z,-.06,.08)
        if(!share)continue
        v.sub(l.joint);v.multiplyScalar(min(1,l.upper/v.length()))
        at.copy(v).applyQuaternion(extra).sub(v).multiplyScalar(share)
        if(wide){
          at.y*=.62
          at.z+=.105*ahead*share*abs(extra.x)
        }
        shiftPleat(o,at)
      }
    }
    // Open the hem ahead of the shin. Support the front pleats along each raised
    // thigh, leaving the belt and its ornaments where the clip put them.
    if(stairs>0){
      for(const o of cloth){
        const v=pleatPoint(o)
        const forward=stairs*.025*fade(-v.y,.20,.35)*fade(v.z,.1,.22)
        if(forward)shiftPleat(o,at.set(0,0,forward))
      }
      for(const l of legs){
        knee.copy(l.down).applyQuaternion(l.thigh.quaternion).add(l.joint)
        const strength=stairs*fade(knee.z,.15,.30),side=stairs*max(0,l.s*knee.x-.17)
        if(!strength&&!side)continue
        for(const o of cloth){
          const v=pleatPoint(o)
          if(side&&l.s*v.x>.10){
            const across=side*fade(l.s*v.x,.10,.195)*fade(-v.y,.04,.16)*fade(abs(v.z-knee.z),.36,.14)
            if(across)shiftPleat(o,at.set(l.s*across,0,0))
          }
          if(!strength)continue
          const u=min(1,max(0,v.z/knee.z))
          const gap=lerp(l.joint.y,knee.y,u)+.13-v.y
          const mask=fade(v.z,.114,.168)*fade(v.z-.5*abs(v.x),.052,.115)*fade(v.z-knee.z,.129,.055)*fade(abs(v.x-lerp(l.joint.x,knee.x,u)),.225,.11)
          const spread=l.s*.052*fade(knee.y,-.28,-.14)*fade(l.s*v.x,.038,.137)*fade(v.z,.108,.198)
          if(mask>0)shiftPleat(o,at.set(spread,max(0,gap),0).multiplyScalar(strength*mask))
        }
      }
    }
  }
  // Where the pose under the walk holds each boot and knee.
  function heldLegs(){
    for(const l of legs){
      q.copy(pelvis.quaternion);l.heldGoal.copy(l.joint).applyQuaternion(q).add(pelvis.position)
      axis.copy(l.heldGoal)
      l.heldGoal.add(knee.copy(l.down).applyQuaternion(q.multiply(l.thigh.quaternion)))
      l.heldPole.copy(l.heldGoal)
      l.heldGoal.add(v.copy(l.up).applyQuaternion(q.multiply(l.shin.quaternion)))
      l.heldSole.copy(q.multiply(l.foot.quaternion))
      // The knee points ahead of the line from hip to ankle, or along the boot if straight.
      axis.sub(l.heldGoal).normalize();l.heldPole.sub(l.heldGoal);l.heldPole.addScaledVector(axis,-l.heldPole.dot(axis))
      v.set(0,0,1).applyQuaternion(q.copy(l.heldSole).multiply(r.copy(l.fix).invert())).setY(0).normalize()
      const bent=fade(l.heldPole.length(),.004,.03)
      l.heldPole.normalize().multiplyScalar(bent).addScaledVector(v,1-bent)
    }
  }
  // weight<1 blends from whatever idle pose the model is holding.
  let recovery=0,pelvisY
  function fit(marks,weight,{body,x,z,bend},live=false){
    const surface=live&&clips&&gait.treadBoots?driver.stride:null
    const beam=surface?.ground?.beam?.(),pivot=beam?fade(abs(surface.turn),.10,.48):0
    if(weight<1)heldLegs()
    if(cloth.length)for(const [i,l] of legs.entries())clipThigh[i].copy(l.thigh.quaternion)
    if(loose.length){world(bones.ribs,pelvis.parent,ribs).invert();place(pelvis.parent,ribsAt)}
    for(const {bone,from} of links)bone.quaternion.slerp(from.quaternion,weight)
    for(const {bone,from,basis} of limbs){
      world(from,driver.rig,q).multiply(basis)
      bone.quaternion.slerp(world(bone.parent,model,r).invert().multiply(q),weight)
    }
    v.copy(origin.position).multiplyScalar(.01);v.y-=.99
    v.multiplyScalar(body);v.y+=height
    pelvis.position.lerp(v,weight)
    const flight=room&&live?driver.stride:null,stairs=(flight?.stairs||0)*fade(weight,.002,.35)
    if(stairs)pelvis.position.y-=gait.stairDrop*stairs
    if(room&&live){
      const changing=min(1,max(4*weight*(1-weight),1.7*(weight-ref.clock.move)))
      for(const [i,l] of legs.entries()){
        const held=gait.hold.includes(l.side)
        const lower=held&&stairs?stairs*fade(-flight.climb,.04,.55):0
        // Ease a held arm clear before the pelvis rolls onto the first boot.
        const angle=l.s*(held?max(.28*changing,.15*sqrt(changing),.03*weight,.22*stairs+.30*lower):max(.32*changing,.26*stairs))
        l.arm.quaternion.premultiply(q.setFromAxisAngle(Z,angle))
        if(lower)l.arm.quaternion.premultiply(q.setFromAxisAngle(Y,-l.s*lower*.49))
        if(covers[i]){
          covers[i].quaternion.premultiply(q.setFromAxisAngle(Z,angle*.91))
          covers[i].position.y+=.015*abs(angle)
        }
      }
    }
    const toe=stairs ? gait.stairOffset*stairs*fade(-flight.climb,-.135,.115) : 0
    let drop=0
    const base=min(marks[0].lift,marks[1].lift)
    for(const [i,l] of legs.entries()){
      const {hip,goal,boot,sole,fix}=l,{lift}=marks[i]
      let {pitch,yaw}=marks[i]
      if(beam){
        const mark=ref.feet[i],move=ref.clock.move
        yaw=lerp(yaw,mark.yaw,beam.weight*move)
        const grade=Math.atan(beam.z*cos(yaw)+beam.x*sin(yaw))
        pitch=lerp(pitch,clamp(lerp(pitch,mark.pitch,move)-grade,-.60,1.04),beam.weight)
      }else if(l.plankPin)l.plankPin.tag=null
      const roll=boot.roll(pitch)
      goal.set(marks[i].x*x+roll*sin(yaw),boot.support(pitch)+flat[i]+lift,marks[i].z*z+roll*cos(yaw)+toe)
      sole.setFromEuler(euler.set(pitch,yaw,0,'YXZ')).multiply(fix)
      l.pole.set(sin(yaw),0,cos(yaw))
      if(weight<1){
        goal.lerp(l.heldGoal,1-weight);sole.slerp(l.heldSole,1-weight);l.pole.lerp(l.heldPole,1-weight)
        // Halfway between two poses the boot still rolls on its sole, not through the floor.
        v.set(0,0,1).applyQuaternion(q.copy(sole).multiply(r.copy(fix).invert()))
        goal.y=max(goal.y,boot.support(Math.asin(clamp(-v.y,-1,1)))+flat[i]+lift*weight)
      }
      if(beam)placeBeamBoot(l,beam,driver.root.position,ref.feet[i],ref.clock.move,surface.dt,roll,yaw,pitch,pivot)
      else if(boot.tread&&surface?.stairs&&surface.ground){
        const depth=treadDepth(pitch,yaw,100*goal.x,100*goal.y,100*goal.z,surface.ground,boot.tread)
        if(depth<24)goal.y+=depth*.01 // Skip walls outside the step range.
      }
      hip.copy(l.joint).applyQuaternion(pelvis.quaternion).add(pelvis.position)
      const reach=sqrt(max(0,l.reach**2-(goal.x-hip.x)**2-(goal.z-hip.z)**2))
      // Both legs share one pelvis. Lower it for a bearing boot, not for a free one.
      const support=beam?1-fade(ref.feet[i].lift*ref.clock.move,.012,.10):bend?1:fade(lift-base,.07,0)
      drop=max(drop,(hip.y-goal.y-reach)*support)
    }
    // The flight solver has already balanced the hips over the supporting tread.
    if(stairs)drop*=1-stairs*(1-(beam?.weight||0))
    // A short shoe leaves the tread sooner than a long one. Release the
    // support offset at a finite speed as the trailing boot lifts.
    if(surface){
      drop=max(drop,recovery-(1.08+2.4*pivot)*surface.dt)
      recovery=drop
    }else recovery=0
    // Dampen the upward rebound between descending steps. Keep the
    // supporting ankle within the reach already solved for this stride.
    if(!room&&surface?.stairs&&surface.climb<-.03){
      const y=pelvis.position.y-drop
      if(pelvisY!==undefined){
        drop+=max(0,y-pelvisY)*exp(-surface.dt*9)
        drop=min(drop,pelvis.position.y-pelvisY+1.42*surface.dt)
      }
      pelvisY=pelvis.position.y-drop
    }else pelvisY=undefined
    pelvis.position.y-=drop
    for(const [i,l] of legs.entries()){
      const {hip,goal,sole,pole,upper,lower,reach,thigh,shin,foot,alongUpper,alongLower}=l
      hip.y-=drop
      axis.subVectors(goal,hip)
      // A short leg can land one tread closer on a tight turn. Check the
      // reachable ankle, since the original mark may be on the lower step.
      if(!beam&&surface?.stairs&&surface.ground&&axis.lengthSq()>reach*reach){
        v.addVectors(hip,axis.setLength(reach))
        const {pitch,yaw}=marks[i]
        const depth=treadDepth(pitch,yaw,100*v.x,100*v.y,100*v.z,surface.ground,l.boot.tread)
        if(depth<24)axis.y+=depth*.01
      }
      const d=clamp(axis.length(),abs(upper-lower)+.0001,reach)
      axis.normalize()
      const h=(upper*upper-lower*lower+d*d)/(2*d)
      pole.addScaledVector(axis,-pole.dot(axis)).normalize()
      knee.copy(axis).multiplyScalar(h).addScaledVector(pole,sqrt(max(0,upper*upper-h*h)))
      at.copy(axis).multiplyScalar(d).sub(knee).normalize()
      thigh.quaternion.copy(pelvis.quaternion).invert().multiply(q.setFromUnitVectors(alongUpper,knee.normalize()))
      shin.quaternion.copy(q).invert().multiply(q.setFromUnitVectors(alongLower,at))
      foot.quaternion.copy(q).invert().multiply(sole)
    }
    if(cloth.length)drape(live&&room,stairs)
    if(loose.length){
      world(bones.ribs,pelvis.parent,q).multiply(ribs);place(pelvis.parent,v)
      for(const o of loose){o.position.sub(ribsAt).applyQuaternion(q).add(v);o.quaternion.premultiply(q)}
    }
  }
  const walking={body:scale,x:1,z:1}
  // Every bone fit() writes.
  const driven=[...new Set([pelvis,...links.map(l=>l.bone),...limbs.map(l=>l.bone),...legs.flatMap(l=>[l.thigh,l.shin,l.foot]),...loose,...cloth,...covers.filter(Boolean),...(room?legs.map(l=>l.arm):[])])]
  return {
    bones,legs,pelvis,scale,stride,gait,ref,driven,clock:ref.clock,ankle:max(...legs.map(l=>l.boot.support(0))),
    // Call after driver.pose(). Reads her inputs from the driver. under(clock) may put the
    // model's own clips in place for this beat before the shared movement goes on top.
    walk(weight=1,input,under){
      const marks=lead?ref.marks:ref.step(scale,input,weight===null)
      under?.(ref.clock)
      // A personal idle takes over on level ground, even while the shared clock winds down.
      weight??=max(ref.clock.move,driver.stride.stairs||0)
      if(weight>(room ? .0001 : .002))fit(marks,weight,walking,true)
      else {recovery=0;pelvisY=undefined}
    },
    fight(weight=1){ref.clock.reset();fit(ref.solved(),weight,gait.fight)},
    at(run,phase){fit(ref.at(run,phase,scale),1,walking)},
    // Weapon IK is local. Only then bank or somersault the solved figure about its hips.
    bank(){
      model.quaternion.copy(driver.rig.quaternion)
      model.position.copy(pelvis.position).sub(v.copy(pelvis.position).applyQuaternion(model.quaternion))
    }
  }
}

// Direct a resident down a flat, straight, animated stage path. Don't give the
// resident the player's skeleton or change the player's stride. The caller
// advances the resident's existing upper-body/prop clip before sampling.
export function flatRun(model,gait){
  const body=wear(createYinling(),model,gait,{clips:true})
  const stride=strideLength(1)*body.stride
  return distance=>body.at(1,distance/stride)
}

// A character with her own root, idle clip and hands. The caller adds weapon and cloth.
export function locomotion(model,gait){
  const driver=createYinling(),{root}=driver
  model.traverse(b=>{
    if(!b.isMesh)return
    b.frustumCulled=false
    b.castShadow=!b.material.transparent
    b.receiveShadow=true
  })
  const body=wear(driver,model,gait),{legs,pelvis,bones}=body
  const mixer=new T.AnimationMixer(model),idle=model.animations.find(a=>/idle/i.test(a.name))||model.animations[0]
  if(idle)mixer.clipAction(idle).play()
  root.add(model)
  const arms=weaponArms(root,pelvis,legs,1)
  let blend=0
  return {root,driver,legs,arms,pelvis,bones,head:bones.head,body,
    get gait(){return blend},get bob(){return driver.bob},
    pose(t,dt,speed,turn,look,tilt,ground,wish){
      const step=driver.pose(t,dt,speed,turn,look,tilt,ground,wish)
      blend=lerp(blend,fade(speed,.035,.55),1-exp(-dt*(speed>.035?15:6)))
      mixer.setTime(t)
      body.walk(blend)
      return step
    },
    combat(t,p){
      blend=0
      driver.combat(t,p)
      mixer.setTime(t)
      body.fight()
    }
  }
}

// A released GLB, loaded and swapped between quality tiers by characterModel(). Her own
// clips keep idle, hair, cloth and weapon arms. Pelvis, legs, torso and free arms are shared.
// A skeleton this module cannot read falls back to the baked walk and run.
export function dress(skin,driver,gait,lead,fittings){
  let blend=0
  // A fit reaches every bone, and so the whole model. Tie it to the scene it belongs to:
  // when characterModel() drops that scene, on hide or for another tier, both can go.
  const fits=new WeakMap()
  function fitted(){
    const {scene}=skin
    if(!scene)return null
    if(!fits.has(scene)){
      let body=null
      try{body=wear(driver,scene,gait,{clips:true,lead})}
      catch(e){console.warn('Shared gait unavailable, using the baked walk: '+gait.name,e)}
      fits.set(scene,body)
    }
    return fits.get(scene)
  }
  return {
    get body(){return fitted()},get gait(){return blend},
    // Call after driver.pose(), and after the lead body has walked.
    walk(t,dt,speed,input){
      blend=lerp(blend,fade(speed,.035,.55),1-exp(-dt*(speed>.035?15:6)))
      const body=fitted()
      if(!body)return skin.sample(gaitClip(speed),t)
      driver.setStride?.(body.stride,gait.bellSkirt)
      // Sample the hands on the shared beat. Attach equipment after the torso and hips settle.
      let carry
      body.walk(blend,input,({phase,run})=>{
        carry=skin.stride(t,phase,blend*(1-run),blend*run,body.driven,fittings)
      })
      carry?.place(driver.stride)
    },
    // Give the driver its own step back.
    stop(){blend=0;driver.setStride?.(1)}
  }
}

// Exact loops for authoring. Each frame holds local rotations and the pelvis position
// for the bones this module owns. Add cloth, hair and weapons on top, never new legs.
export function bakeGait(model,gait,rate=120){
  const driver=createYinling(),body=wear(driver,model,gait),out={}
  for(const [name,run] of [['Walk',0],['Run',1]]){
    const {frames,speed,travel}=performance()[name],seconds=travel*body.stride/speed
    const count=Math.round(frames*rate/60),rows=[]
    for(let i=0;i<count;i++){
      body.at(run,i/count)
      rows.push({pelvis:body.pelvis.position.toArray(),
        turns:Object.fromEntries(Object.entries(body.bones).map(([k,b])=>[k,b.quaternion.toArray()]))})
    }
    rows.push(rows[0])
    out[name]={speed,seconds,travel:travel*body.stride,frames:rows,
      names:Object.fromEntries(Object.entries(body.bones).map(([k,b])=>[k,b.name]))}
  }
  return out
}
