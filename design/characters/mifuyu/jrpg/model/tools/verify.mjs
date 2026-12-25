// Inspect the packed GLBs independently of the viewer and the source pose generator.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import validator from 'gltf-validator'
import {AnimationMixer, LoopOnce, Quaternion, Vector3, Triangle} from 'three'
import {loadRig,yinling} from './gait.mjs'
import {prepare,advance,offset} from './transition.mjs'

const dir=path.resolve(process.argv[2]||path.join(import.meta.dirname,'..'))
const read=f=>fs.readFileSync(path.join(dir,f))
const specs=JSON.parse(read('budget.json'))
const hash=b=>createHash('sha256').update(b).digest('hex')
if(!process.argv[2]){
 const master=JSON.parse(read('inspection.json'))
 assert(master.background&&master.bones===specs.portrait.bones&&master.quads===master.polygons)
 for(const project of [master,master.head])assert.equal(hash(read(project.file)),project.sha256,'Changed project, rerun --plates')
 assert.deepEqual(master.maps.sort(),['Damask.png','Expression.png'])
 const browser=JSON.parse(read('browser.json'))
 assert(browser.offline&&browser.pages.length===6)
 for(const file of ['viewer.html','field.html'])assert.equal(hash(read(file)),browser.sha256[file],'Changed page, rerun proofs')
 assert(browser.pages.every(p=>!p.overflow&&!p.failures.length))
}
const round=m=>Number((1000*m).toFixed(4))
const V=()=>new Vector3()
const pages=['viewer','field'].map(name=>{
 const match=read(name+'.html').toString('utf8').match(/^const DATA=(.+);$/m)
 assert(match,'Missing offline payload')
 const data=JSON.parse(match[1])
 assert.deepEqual(data.budget,specs)
 return data
})
assert(pages[0].reference&&!pages[1].models.portrait)
const clearance=JSON.parse(read('clearance.json'))
assert.equal(clearance.self,'Open sleeve')
for(const key of ['shell/lining','sleeve/wrist','sleeve/body','sleeve/glove','sleeve/arrow','sleeve/bow']){
 assert(clearance.pairs.includes(key))
}
assert(clearance.pairs.length>=65)
assert.deepEqual(Object.values(clearance.clips).map(c=>c.frames),[2,121,57,41,91,271])
assert(Object.values(clearance.clips).every(c=>!Object.keys(c.intersections).length))
const source=await yinling()
let reference,tracks
// Reuse the actual skinned export vertices for Blender's triangle overlap test.
function sleeveSamples(scene,tier,dir){
 const groups={shell:/^Open sleeve \|/,lining:/^Vermilion/,trim:/^(Slit|Sleeve slash|Open sleeve welt)/,
  arm:/^Shoulder /,hand:/^(Finger\.R|Glove\.R|Palm\.R|Thumb\.R|Nails\.R|Wrap\.R|Glove welts|Glove seam)/,
  hair:/^Pony /,chest:/^Crossed wrap/,quiver:/^(Shaft|Inner tube|Middle tube|Fletching|Barb|Wind|Fork|Socket|Arrowhead|Bands|Seat|Buckles|Carry strap|Case )/}
 const ranges=[],frames=[],base=path.join(dir,tier)
 let length=0
 for(const [key,re] of Object.entries(groups)){
  const start=length,faces=[]
  scene.traverse(m=>{
   if(!m.isSkinnedMesh)return
   for(const [name,[at,n,first,size]] of Object.entries(m.userData.ranges)){
    if(!re.test(name))continue
    ranges.push({m,at,n})
    const index=m.geometry.index.array
    for(let j=first;j<first+size;j+=3)faces.push([0,1,2].map(k=>index[j+k]+length-start-at))
    length+=n
   }
  })
  assert(length>start,key)
  groups[key]=[start,length,faces]
 }
 const fd=fs.openSync(base+'.bin','w'),row=new Float32Array(3*length),v=V()
 return {
  add(label){
   let offset=0
   for(const {m,at,n} of ranges)for(let j=at;j<at+n;j++){
    m.getVertexPosition(j,v).toArray(row,offset)
    offset+=3
   }
   fs.writeSync(fd,row)
   frames.push(label)
  },
  close(){
   fs.closeSync(fd)
   fs.writeFileSync(base+'.json',JSON.stringify({groups,frames}))
  }
 }
}
const report={}
for(const [tier,spec] of Object.entries(specs)){
 const bytes=read(spec.file)
 const {issues}=await validator.validateBytes(bytes)
 for(const page of tier==='field'?pages:[pages[0]])assert(bytes.equals(Buffer.from(page.models[tier],'base64')),tier+' payload mismatch')
 assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,3)))
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
 const joints=doc.skins[0].joints.map(i=>doc.nodes[i])
 reference??=joints
 assert.deepEqual(joints,reference)
 assert.equal(joints.length,spec.bones)
 assert.equal(bytes.byteLength,spec.bytes)
 assert.equal(doc.meshes.length,spec.primitives)
 assert.equal(doc.meshes.reduce((s,m)=>s+doc.accessors[m.primitives[0].indices].count/3,0),spec.triangles)
 assert.equal(doc.meshes.reduce((s,m)=>s+doc.accessors[m.primitives[0].attributes.POSITION].count,0),spec.vertices)
 assert(spec.triangles<=(tier==='field'?40000:90000)&&spec.primitives<=18)
 assert.deepEqual(doc.animations.map(c=>c.name),['Lineup','Idle','Walk','Run','Greet','Draw'])
 assert(doc.images.length===2&&doc.images.every(im=>im.bufferView!=null&&!im.uri))
 const {scene,animations}=await loadRig(bytes)
 const sleeve=process.argv[3]?sleeveSamples(scene,tier,process.argv[3]):null
 const motion=hash(JSON.stringify(animations.map(c=>c.tracks.map(t=>[t.name,...t.times,...t.values]))))
 tracks??=motion
 assert.equal(motion,tracks,'The clips must be identical at both resolutions')
 const mixer=new AnimationMixer(scene),parts=new Map()
 let bones
 scene.traverse(m=>{
  if(!m.isSkinnedMesh)return
  bones=m.skeleton.bones
  for(const [label,[start,n,first,len]] of Object.entries(m.userData.ranges)){
   const part=label.split(' | ')[0]
   parts.set(part,{m,start,n,first,len})
  }
 })
 const bone=name=>bones[joints.findIndex(o=>o.name===name)]
 const at=name=>bone(name).getWorldPosition(V())
 const point=(m,i)=>m.getVertexPosition(i,V()).applyMatrix4(m.matrixWorld)
 function vertices(name){
  const {m,start,n}=parts.get(name)
  return Array.from({length:n},(_,i)=>point(m,start+i))
 }
 function sample(t){
  mixer.setTime(t)
  scene.updateMatrixWorld(true)
  bones[0].updateMatrixWorld(true)
 }
 sample(0)
 const {m,first,len}=parts.get('Binding'),index=m.geometry.index.array,grip=[]
 for(let i=first;i<first+len;i+=3)grip.push(new Triangle(...[0,1,2].map(j=>point(m,index[i+j]))))
 const gaps=['Thumb.L','Finger.L.1','Finger.L.2','Finger.L.3','Finger.L.4'].map(key=>{
  let nearest=Infinity
  for(const p of vertices(key))for(const tri of grip)nearest=Math.min(nearest,p.distanceTo(tri.closestPointToPoint(p,V())))
  return round(nearest)
 })
 const rest=at('Bow').distanceTo(at('Hand.L'))
 const gait={}
 const settle=prepare(scene,Object.fromEntries(bones.map(b=>[b.name,b])),animations[2],animations[3])
 const stowed=at('Shaft.1')
 const length=['High','Low'].map(end=>at('Nock').distanceTo(at('Tip.'+end)))
 let tension=0,nocked=0,pinchError=0,seatError=0,extension=0,reach=0
 const short=at('Slide.2').distanceTo(stowed)
 let bowDrift=0,nockError=0,minY=Infinity,blink=0
 for(const [k,clip] of animations.entries()){
  mixer.stopAllAction()
  for(const track of clip.tracks){
   const size=track.getValueSize(),v=track.values
   const seam=sign=>v.subarray(0,size).every((x,j)=>Math.abs(x-sign*v.at(j-size))<1e-5)
   assert(seam(1)||(track.ValueTypeName==='quaternion'&&seam(-1)),clip.name+' loop seam at '+track.name)
  }
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.clampWhenFinished=true
  const steps=Math.round(clip.duration*30),stride=doc.animations[k].extras
  const ref=source[clip.name],rolling=[[],[]]
  if(ref){
   assert.equal(steps*4,ref.frames.length)
   assert(Math.abs(clip.duration-ref.frames.length/120)<1e-6)
   assert(clip.tracks.every(t=>t.times.length===ref.frames.length+1))
   assert.deepEqual(stride,{travel:ref.travel,support:ref.support,fps:ref.fps})
  }
  let slip=0,contact=0,lift=0,flight=0,body=0,arm=0,leg=0,legSum=0,legCount=0,liftError=0
  for(let i=0;i<=steps*8;i++){
   const t=i/(steps*8)
   sample(t*clip.duration)
   if(i%(ref?4:8)===0)sleeve?.add(clip.name+' '+i/(ref?4:8))
   blink=Math.max(blink,scene.getObjectByName('Eyelids').morphTargetInfluences[0])
   bowDrift=Math.max(bowDrift,Math.abs(at('Bow').distanceTo(at('Hand.L'))-rest))
   if(clip.name==='Draw'){
    const frame=i/8,arrow=at('Shaft.1'),nock=at('Nock')
    const axis=at('Slide.1').sub(arrow).normalize()
    for(const [j,end] of ['High','Low'].entries()){
     tension=Math.max(tension,Math.abs(at('Tip.'+end).distanceTo(nock)-length[j]))
    }
    if(frame>=81&&frame<=189){
     nocked=Math.max(nocked,arrow.distanceTo(nock))
     reach=Math.max(reach,nock.distanceTo(at('Bow')))
     extension=Math.max(extension,at('Slide.2').distanceTo(arrow)-short)
    }
    if(frame<=34||frame>=236)seatError=Math.max(seatError,arrow.distanceTo(stowed))
    if(frame>=34&&frame<=236&&i%4===0){
     const target=arrow.clone().addScaledVector(axis,8/900)
     for(const part of ['Thumb.R','Finger.R.4']){
      const near=Math.min(...vertices(part).map(p=>p.distanceTo(target)))
      pinchError=Math.max(pinchError,near)
     }
    }
   }
   if(i%4===0)for(const end of ['High','Low']){
    const pts=vertices('String.'+end)
    for(const key of ['Tip.'+end,'Nock']){
     const joint=at(key)
     nockError=Math.max(nockError,Math.min(...pts.map(v=>v.distanceTo(joint))))
    }
   }
   let floor=Infinity
   const row=ref?.frames[(i/2)%ref.frames.length]
   if(row){
    for(const [a,b] of [['Hips','pelvis'],['Spine','spine'],['Chest','ribs'],['Neck','neck'],['Head','head']]){
     const src=new Quaternion(...row[b].local).normalize()
     body=Math.max(body,src.angleTo(bone(a).quaternion.clone().normalize()))
    }
   }
   for(const [j,side] of ['R','L'].entries()){
    const pads=vertices('Sole.'+side).concat(vertices('Heel.'+side))
    const low=Math.min(...pads.map(v=>v.y))
    minY=Math.min(minY,low)
    if(!ref)continue
    floor=Math.min(floor,low)
    lift=Math.max(lift,low)
    if(row){
     // Sagittal swing is independent of limb length and lateral equipment clearance.
     const key=j?'left ':'right '
     liftError=Math.max(liftError,Math.abs(low-row[key+'foot'].lift))
     const from=n=>V().fromArray(row[key+n].p)
     const pitch=v=>Math.atan2(v.z,-v.y)
     const angle=(a,b,x,y)=>Math.abs(pitch(at(b+'.'+side).sub(at(a+'.'+side)))-pitch(from(y).sub(from(x))))
     arm=Math.max(arm,angle('Upper','Forearm','arm','elbow'),angle('Forearm','Hand','elbow','hand'))
     for(const error of [angle('Thigh','Shin','thigh','shin'),angle('Shin','Foot','shin','foot')]){
      leg=Math.max(leg,error)
      legSum+=error*error
      legCount++
     }
    }
    const phase=(i+steps*4*j)%(steps*8)
    const [a,b]=stride.support
    if(phase<4*a||phase>4*b)continue
    contact=Math.max(contact,Math.abs(low))
    rolling[j][phase-4*a]=pads
   }
   if(ref)flight=Math.max(flight,floor)
  }
  if(ref){
   // A rolling boot pivots about a changing vertex. Accumulate horizontal drift
   // of the loaded point relative to the travelling ground, including the seam.
   for(const support of rolling){
    assert.equal(support.length,(stride.support[1]-stride.support[0])*4+1)
    const drift=V()
    for(let i=1;i<support.length;i++){
     const a=support[i-1],b=support[i]
     let k=0
     for(let j=1;j<a.length;j++)if(a[j].y+b[j].y<a[k].y+b[k].y)k=j
     drift.add(b[k]).sub(a[k])
     drift.z+=stride.travel/(steps*8)
     drift.y=0
     slip=Math.max(slip,drift.length())
    }
   }
   const deg=x=>+(x*180/Math.PI).toFixed(4)
   gait[clip.name]={travelM:stride.travel,speedMps:+(stride.travel/clip.duration).toFixed(3),
     sourceFrames:ref.frames.length/2,torsoMaxDeg:deg(body),armSwingMaxDeg:deg(arm),
     legSwingMaxDeg:deg(leg),legSwingRmsDeg:deg(Math.sqrt(legSum/legCount)),
     plantedSlipMm:round(slip),contactErrorMm:round(contact),clearanceMm:round(lift),flightMm:round(flight),sourceLiftErrorMm:round(liftError)}
  }
 }

 // Check both directions, including a reversal mid-transition.
 mixer.stopAllAction()
 const [walk,run]=animations.slice(2,4).map(c=>mixer.clipAction(c).reset().play())
 let lowest=Infinity,peak=0
 function transition(weight,phase,reverse=false){
  const mix={weight,velocity:0,lag:Array(4).fill(weight)}
  for(let i=0;i<(reverse?240:54);i++){
   const target=reverse?Number(i<16||i>=32&&i<122):1-weight
   phase=(phase+advance(mix,target,1/60))%1
   walk.time=phase*walk.getClip().duration
   run.time=((phase+1-offset)%1)*run.getClip().duration
   walk.setEffectiveWeight(1-mix.weight)
   run.setEffectiveWeight(mix.weight)
   mixer.update(0)
   settle(mix,walk.time,run.time)
   scene.updateMatrixWorld(true)
   sleeve?.add((reverse?'Reversal':weight?'ToWalk':'ToRun')+' '+i+' @'+phase.toFixed(4))
   peak=Math.max(peak,mix.weight)
   for(const part of ['Sole.R','Heel.R','Sole.L','Heel.L']){
    for(const v of vertices(part))lowest=Math.min(lowest,v.y)
   }
  }
  if(reverse)assert(peak>.999&&mix.weight<.001)
 }
 transition(0,0,true)
 // Fletching can brush the elbow between two individually clear poses.
 for(const start of [0,1])for(let j=0;j<18;j++)transition(start,j/18)
 sleeve?.close()
 assert(lowest>.00039,'walk/run transition '+lowest)

 const draw={stringLengthErrorMm:round(tension),nockDriftMm:round(nocked),seatErrorMm:round(seatError),
    pinchToAxisMm:round(pinchError),extensionMm:round(extension),maxDrawMm:round(reach)}
 const result={draw,sha256:hash(bytes),validator:[issues.numErrors,issues.numWarnings],fingerGapsMm:gaps,
   bowDriftMm:round(bowDrift),maxStringEndGapMm:round(nockError),floorMinMm:round(minY),transitionFloorMm:round(lowest),blink,gait}
 console.log('CHECK',tier,JSON.stringify(result))
 report[tier]=result
 if(!process.argv[2]){
  assert.equal(clearance.sleevePairs.length,16)
  assert(clearance.sleevePairs.includes('shell/quiver'))
  const audit=clearance.exports[tier]
  assert.equal(audit.sha256,result.sha256)
  assert.equal(audit.samples,583+240+2*18*54)
  assert.deepEqual(audit.intersections,{})
 }
 assert(blink>.99&&result.bowDriftMm<.05&&result.maxStringEndGapMm<1.5)
 assert(Math.max(...gaps)<1)
 assert(draw.maxDrawMm>530&&draw.extensionMm>385&&draw.seatErrorMm<.1)
 assert(draw.stringLengthErrorMm<1&&draw.nockDriftMm<1&&draw.pinchToAxisMm<6.5)
 assert(result.floorMinMm> -.5)
 assert(gait.Walk.flightMm<.5&&gait.Run.flightMm>30)
 for(const row of Object.values(gait)){
  assert(row.plantedSlipMm<.5&&row.contactErrorMm<.5&&row.clearanceMm>40&&row.sourceLiftErrorMm<1)
  assert(row.torsoMaxDeg<.01&&row.armSwingMaxDeg<.01&&row.legSwingRmsDeg<1.6&&row.legSwingMaxDeg<4)
 }
}
if(process.argv[2])fs.writeFileSync(path.join(dir,'measurements.json'),JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,JSON.parse(read('measurements.json')))
console.log('VALID shared rest joints and animation tracks, grip, string, blink and support feet')
