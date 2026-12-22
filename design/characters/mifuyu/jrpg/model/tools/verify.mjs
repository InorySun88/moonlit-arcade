// Inspect the packed GLBs independently of the viewer and the source pose generator.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import validator from 'gltf-validator'
import {AnimationMixer, LoopOnce, Texture, Vector3, Triangle} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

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
assert(clearance.pairs.length>=60)
assert.deepEqual(Object.values(clearance.clips).map(c=>c.frames),[2,121,33,23,91,271])
assert(Object.values(clearance.clips).every(c=>!Object.keys(c.intersections).length))
let reference,tracks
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
 const {scene,animations}=await new GLTFLoader().register(()=>({
   name:'geometryOnly',loadTexture:()=>Promise.resolve(new Texture())
 })).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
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
  const start={}
  let slip=0,contact=0,lift=0
  for(let i=0;i<=steps*8;i++){
   const t=i/(steps*8)
   sample(t*clip.duration)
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
   for(const [j,side] of ['R','L'].entries()){
    const sole=vertices('Sole.'+side),heel=vertices('Heel.'+side)
    const floor=points=>Math.min(...points.map(v=>v.y))
    const h=floor(sole),r=floor(heel)
    minY=Math.min(minY,h,r)
    if(!stride)continue
    lift=Math.max(lift,Math.min(h,r))
    const phase=(t+.5*j)%1
    if(phase*steps>stride.planted+1e-6)continue
    contact=Math.max(contact,Math.abs(h),Math.abs(r))
    for(const [label,p] of [['toe',sole.at(-1)],['heel',heel.at(-1)]]){
     p.z+=phase*stride.travel
     const id=side+label
     start[id]??=p
     slip=Math.max(slip,p.distanceTo(start[id]))
    }
   }
  }
  if(stride)gait[clip.name]={travelM:stride.travel,speedMps:+(stride.travel/clip.duration).toFixed(3),
       plantedSlipMm:round(slip),contactErrorMm:round(contact),clearanceMm:round(lift)}
 }
 const draw={stringLengthErrorMm:round(tension),nockDriftMm:round(nocked),seatErrorMm:round(seatError),
    pinchToAxisMm:round(pinchError),extensionMm:round(extension),maxDrawMm:round(reach)}
 const result={draw,sha256:hash(bytes),validator:[issues.numErrors,issues.numWarnings],fingerGapsMm:gaps,
   bowDriftMm:round(bowDrift),maxStringEndGapMm:round(nockError),floorMinMm:round(minY),blink,gait}
 console.log('CHECK',tier,JSON.stringify(result))
 report[tier]=result
 assert(blink>.99&&result.bowDriftMm<.05&&result.maxStringEndGapMm<1.5)
 assert(Math.max(...gaps)<1)
 assert(draw.maxDrawMm>530&&draw.extensionMm>385&&draw.seatErrorMm<.1)
 assert(draw.stringLengthErrorMm<1&&draw.nockDriftMm<1&&draw.pinchToAxisMm<6.5)
 assert(result.floorMinMm> -.5)
 for(const row of Object.values(gait))assert(row.plantedSlipMm<.5&&row.contactErrorMm<.5&&row.clearanceMm>40)
}
if(process.argv[2])fs.writeFileSync(path.join(dir,'measurements.json'),JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,JSON.parse(read('measurements.json')))
console.log('VALID shared rest joints and animation tracks, grip, string, blink and support feet')
