// Exercise the exported file through Three's mixer. No server, credentials or GPU required.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {AnimationMixer, LoopOnce, Quaternion, Texture, Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'
import sharp from 'sharp'

const root=import.meta.dirname,source=path.resolve(process.argv[2]||root)
const dump=process.argv[4]
if(dump)assert(fs.realpathSync(dump).startsWith(path.join(root,'.qa')+path.sep))
const read=name=>fs.readFileSync(path.join(source,name))
const budget=JSON.parse(read('budget.json'))
const ranges=JSON.parse(read('review/ranges.json'))
const {takes,fps,samples}=budget.master
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const report={fps,samples,takes:takes.length}
assert.equal(fps,60)
assert.equal(samples,1807)
assert.deepEqual(takes.map(t=>t[0]),['TwoKnocks','Idle','Quiet','Walk','Run','Crush','Sweep','Rise','Lift','Recover','Carry','Walk Free','Run Free'])

function checkedSurfaces(contact){
 assert.deepEqual([contact.frames,contact.armed,contact.handoffSubframes],[1807,1408,129])
 const pairs=Object.values(contact.pairs)
 assert(pairs.length===63&&pairs.every(rows=>rows.length===0))
 assert.deepEqual(contact.skinSelfIntersections,{})
 const tap=contact.tapClearanceMm
 assert(Math.max(tap[25],tap[52])<1.2&&tap[39]>8)
 return tap
}

// A fresh export can be checked without running the separate full surface audit.
if(source===root&&!dump){
 const contact=JSON.parse(read('review/contacts.json'))
 assert.equal(contact.sourceSha256,sha(read('Yae.blend')),'The contact report belongs to another scene revision.')
 for(const side of ['left','right'])for(const joint of ['Wrist','Elbow','Knee']){
  assert(contact.sections[side+joint].minAreaRatio>.6)
 }
 for(const part of ['bell','shoes','hem'])assert(contact.floor[part].minMm>-.3)
 console.log('Cycles scene',contact.frames,'frames, tap gaps (mm)',checkedSurfaces(contact))
}

const tiers=['portrait','web']
const pages={},reference=new Map()
for(const page of ['viewer','web']){
 const html=read(page+'.html').toString()
 assert(!/<(?:script|img) [^>]*src=/.test(html))
 const tag=id=>html.match(new RegExp('<script [^>]*id="'+id+'"[^>]*>([^<]+)</script>'))?.[1]
 const info=JSON.parse(tag('budget'))
 for(const id of ['master',...tiers])assert.deepEqual(info[id],budget[id])
 for(const id of ['art','calm','front','side','back'])assert(tag('ref-'+id).startsWith('/9j/'))
 const asset=id=>sha(gunzipSync(Buffer.from(tag(id),'base64')))
 if(page==='viewer'){
  pages.viewer=Object.fromEntries(tiers.map(id=>[id,asset(id)]))
  assert.equal(asset('original'),sha(fs.readFileSync(path.join(root,'../model/Yae.glb'))))
 }else{
  assert(!tag('portrait')&&!tag('original'))
  assert.equal(asset('web'),pages.viewer.web)
 }
}
for(const tier of tiers){
 const spec=budget[tier],file=spec.file,bytes=read(file),parts=ranges[file]
 assert.equal(sha(bytes),pages.viewer[tier])
 const {issues}=await validator.validateBytes(new Uint8Array(bytes),{maxIssues:100})
 assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,3)))
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
 assert.equal(bytes.length,spec.bytes)
 assert(doc.images.length===7&&doc.images.every(image=>!image.uri&&image.bufferView!==undefined))
 assert.equal(doc.buffers.length,1)
 assert(!doc.buffers[0].uri)
 const textures={}
 const bin=28+bytes.readUInt32LE(12)
 let pixels=0
 for(const image of doc.images){
  const {byteOffset=0,byteLength}=doc.bufferViews[image.bufferView]
  const data=bytes.subarray(bin+byteOffset,bin+byteOffset+byteLength)
  const {info:{width,height,channels}}=await sharp(data).raw().toBuffer({resolveWithObject:true})
  assert.equal(channels,3)
  textures[image.name]=[width,height]
  pixels+=width*height
 }
 assert.equal(pixels,spec.texels)
 assert.equal(Object.keys(textures).length,spec.maps)
 // The motion pass needs only geometry and animation after decoding the images.
 const loader=new GLTFLoader().register(()=>({name:'GeometryOnly',loadTexture:async()=>new Texture()}))
 const {scene,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const meshes=scene.children.filter(o=>o.isSkinnedMesh)
 const skeleton=meshes[0].skeleton,{bones}=skeleton
 const get=name=>scene.getObjectByName(name)
 const bell=get('EveningBell'),head=get('head'),pelvis=get('pelvis')
 const skin=meshes.find(m=>m.material.name===parts['Skin | Continuous shoulders'][0])
 assert.equal(bones.length,55)
 assert.equal(bell.parent.name,'Root')
 assert.equal(get('Clapper').parent,bell)
 assert.deepEqual(animations.map(c=>c.name),takes.map(t=>t[0]))
 assert.equal(meshes.length,spec.primitives)
 if(tier==='web')assert(spec.triangles<=37113&&spec.primitives<=18&&spec.texels<=2113536)
 let vertices=0,triangles=0,weapon=0
 const groups={boots:[],train:[],bell:[]}
 for(const m of meshes){
  const {attributes:a,index}=m.geometry
  const W=a.skinWeight.array
  vertices+=a.position.count
  triangles+=index.count/3
  assert(W instanceof Uint16Array&&a.skinWeight.normalized)
  for(let j=0;j<W.length;j+=4)assert.equal(W[j]+W[j+1]+W[j+2]+W[j+3],65535)
  const ids={boots:[],train:[],bell:[]}
  let cursor=0,base=0
  for(const [name,[bin,start,count,first,n]] of Object.entries(parts)){
   if(bin!==m.material.name)continue
   assert(start===cursor&&base===first&&count%3===0&&count>0&&n>0)
   assert(index.array.subarray(start,start+count).every(i=>i>=first&&i<first+n))
   cursor+=count
   base+=n
   const hammer=name.startsWith('Bell |')
   if(hammer)weapon+=count/3
   const kind=hammer?'bell':/ (Heel tip|Outsole|Stacked heel)$/.test(name)?'boots':name.startsWith('Train |')?'train':null
   if(kind)for(let j=first;j<first+n;j++)ids[kind].push(j)
  }
  assert.equal(cursor,index.count)
  assert.equal(base,a.position.count)
  for(const k in groups)if(ids[k].length)groups[k].push({
   indices:Uint32Array.from(ids[k]),p:a.position.array,w:W,j:a.skinIndex.array,ob:m,
   changes:(m.geometry.morphAttributes.position||[]).map(x=>x.array)
  })
 }
 assert.deepEqual([vertices,triangles,weapon],[spec.vertices,spec.triangles,spec.weapon])
 const openings=checkSkin(skin,parts['Skin | Continuous shoulders'])
 for(const items of Object.values(groups))assert(items.length)
 const floor=items=>{
  const matrices=skeleton.boneMatrices
  let min=Infinity
  for(const {indices,p,w,j,ob,changes} of items){
   for(const i of indices){
    const k=3*i
    let x=p[k],y=p[k+1],z=p[k+2]
    for(let l=0;l<changes.length;l++){
     const t=ob.morphTargetInfluences[l],d=changes[l]
     if(t){x+=t*d[k];y+=t*d[k+1];z+=t*d[k+2]}
    }
    let value=0
    for(let a=i*4;a<i*4+4;a++)if(w[a]){
     const b=j[a]*16
     value+=w[a]*(matrices[b+1]*x+matrices[b+5]*y+matrices[b+9]*z+matrices[b+13])
    }
    min=Math.min(min,value)
   }
  }
  return min/65535
 }
 // Compare all local bone transforms and each named shape on the original 60 Hz grid.
 const parity={maxAngleDeg:0,maxWeight:0}
 const morphs=meshes.flatMap(m=>Object.entries(m.morphTargetDictionary||{}).map(([key,k])=>[key,m,k]))
 function poseParity(frame){
  if(tier==='portrait'){
   reference.set(frame,{rot:bones.map(b=>b.quaternion.clone()),
    offsets:bones.flatMap(b=>[...b.position,...b.scale]),
    values:Object.fromEntries(morphs.map(([k,m,i])=>[k,m.morphTargetInfluences[i]]))})
   return
  }
  const {rot,offsets,values}=reference.get(frame)
  for(const [i,b] of bones.entries()){
   const angle=rot[i].normalize().angleTo(b.quaternion.clone().normalize())*180/Math.PI
   parity.maxAngleDeg=Math.max(parity.maxAngleDeg,angle)
   const secondary=/(drop|wisp|fringe|braid|plait|bow|tassels|skirt|train|sleeve|cuff|Clapper)/.test(b.name)
   assert(angle<(secondary?.03:.001),b.name+' '+angle+' at '+frame)
   assert([...b.position,...b.scale].every((v,j)=>v===offsets[6*i+j]))
  }
  for(const [k,m,i] of morphs){
   const delta=Math.abs(m.morphTargetInfluences[i]-values[k])
   parity.maxWeight=Math.max(parity.maxWeight,delta)
   assert(delta<.00021,k+' '+delta)
  }
 }
 // The Blender BVH check replays exactly these mixer matrices and morph weights.
 const stream=dump?fs.openSync(path.join(dump,tier+'.raw'),'wx'):null
 const meta={sha256:sha(bytes),layout:{},width:bones.length*16,frames:[]}
 if(stream!==null){
  for(const m of meshes){
   const g=m.geometry,a=g.attributes,delta=g.morphAttributes.position||[]
   const keys=Object.keys(m.morphTargetDictionary||{}).sort((a,b)=>m.morphTargetDictionary[a]-m.morphTargetDictionary[b])
   assert.equal(keys.length,delta.length)
   meta.layout[m.material.name]=[a.position.count,g.index.count,meta.width,keys]
   meta.width+=keys.length
   const arrays=[a.position.array,Uint32Array.from(g.index.array),a.skinIndex.array,a.skinWeight.array,...delta.map(e=>e.array)]
   for(const data of arrays)assert.equal(fs.writeSync(stream,data),data.byteLength)
  }
 }
 const mixer=new AnimationMixer(scene)
 const hands=['right_hand','left_hand'].map(get)
 const finger=k=>skin.morphTargetInfluences[skin.morphTargetDictionary[k]]
 const state=()=>bones.flatMap(b=>b.matrixWorld.toArray()).concat(meshes.flatMap(m=>m.morphTargetInfluences||[]))
 const same=(a,b,n)=>assert(a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<.00005),'Pose mismatch '+n)
 const min={boots:Infinity,train:Infinity,bell:Infinity}
 const hit={Crush:1103,Sweep:1203,Rise:1303}
 const contacts={},ends={},actions={},taps={}
 let maxTurn=0,maxRadius=0,maxBetween=0,frames=0,subframes=0
 scene.updateMatrixWorld(true)
 const opening=state()

 for(const [i,[name,first,last]] of takes.entries()){
  const clip=animations[i],free=name==='Quiet'||name.endsWith('Free')
  assert(Math.abs(clip.duration-(last-first)/fps)<1e-5)
  mixer.stopAllAction()
  const action=mixer.clipAction(clip).reset().setLoop(LoopOnce,1).play()
  action.paused=true
  action.clampWhenFinished=true
  const prev=bones.map(()=>new Quaternion())
  const heights=[],trace=[]
  let both=0,travel=0,old
  function sample(frame){
   action.time=Math.min((frame-first)/fps,clip.duration)
   mixer.update(0)
   scene.updateMatrixWorld(true)
   skeleton.update()
   poseParity(frame)
   if(stream!==null){
    meta.frames.push([frame,!free])
    const sample=Float32Array.from([...skeleton.boneMatrices,...meshes.flatMap(m=>m.morphTargetInfluences||[])])
    assert.equal(sample.length,meta.width)
    assert.equal(fs.writeSync(stream,sample),sample.byteLength)
   }
   for(const [k,surfaces] of Object.entries(groups)){
    if(free&&k==='bell')continue
    const h=floor(surfaces)
    assert(h>-.0003&&Number.isFinite(h),k+' through floor at '+frame+' '+h)
    if(k==='bell'&&name==='TwoKnocks')taps[frame]=h
    min[k]=Math.min(min[k],h)
   }
   const integer=Number.isInteger(frame)
   if(!integer)subframes++
   if(free)assert(bell.scale.x<.00001)
   else{
    assert(Math.abs(bell.scale.x-1)<1e-5)
    const left=finger('Grip.L')>.99999
    assert(finger('Grip.R')>.99999)
    if(integer&&left)both++
    for(const [j,hand] of hands.entries()){
     if(j&&!left)continue
     const grip=new Vector3(j?-.0385:.0385,-.0605,0).applyMatrix4(hand.matrixWorld)
     bell.worldToLocal(grip)
     assert(grip.y>.79&&grip.y<1.1)
     const radius=Math.hypot(grip.x,grip.z)
     if(integer)maxRadius=Math.max(maxRadius,radius)
     else maxBetween=Math.max(maxBetween,radius)
    }
    if(!integer)return
    const center=new Vector3(0,.124,0).applyMatrix4(bell.matrixWorld)
    if(old)travel+=center.distanceTo(old)
    old=center
    if(Math.abs(frame-hit[name])<=1){
     const R=bell.getWorldQuaternion(new Quaternion())
     trace.push({center,axis:new Vector3(0,1,0).applyQuaternion(R),normal:new Vector3(1,0,0).applyQuaternion(R)})
    }
   }
   heights.push(pelvis.position.y)
   assert(head.matrixWorld.elements.every(Number.isFinite))
   if(frame===first)ends[name]=[state()]
   if(frame===last)ends[name].push(state())
   if(frame===1)same(opening,state(),'default')
   if(frame===25||frame===52)assert(finger('Tap')>.99999)
   if(frame===39)assert(finger('Rest')>.99999)
   for(const [j,b] of bones.entries()){
    if(frame!==first)maxTurn=Math.max(maxTurn,prev[j].normalize().angleTo(b.quaternion.clone().normalize())*180/Math.PI)
    prev[j].copy(b.quaternion)
   }
   frames++
  }
  for(let f=first;f<=last;f++){
   sample(f)
   if(f>=68&&f<94||f>=173&&f<190)for(const step of [.25,.5,.75])sample(f+step)
  }
  if(name!=='Lift'&&name!=='Recover')same(...ends[name],name)
  if(hit[name]){
   const {axis,normal,center}=trace[1]
   const v=trace[2].center.clone().sub(trace[0].center).multiplyScalar(fps/2)
   const aim=v.clone().projectOnPlane(axis)
   const angle=Math.acos(Math.min(1,Math.abs(aim.normalize().dot(normal))))*180/Math.PI
   assert(angle<1&&center.z>1.55&&v.length()>7&&both===last-first+1)
   contacts[name]={frame:hit[name],angleDeg:round(angle),speedMps:round(v.length()),reachM:round(center.z)}
  }
  if(['Walk','Run','Carry'].includes(name))assert.equal(both,last-first+1)
  const lift=Math.max(...heights)-Math.min(...heights)
  if(/^(Walk|Run)/.test(name))assert(lift>.01)
  actions[name]={samples:last-first+1,twoHandFrames:both,travelM:round(travel),hipMm:round(lift*1000)}
 }
 for(const name of ['Idle','Lift'])same(ends.TwoKnocks[0],ends[name][0],name+' start')
 same(ends.Recover[1],ends.Idle[0],'settle')
 same(ends.Lift[1],ends.Recover[0],'pickup')
 same(ends.Lift[1],ends.Carry[0],'guard after lift')
 for(const name of Object.keys(hit))same(ends.Carry[0],ends[name][0],'guard '+name)
 assert.equal(frames,samples)
 assert.equal(subframes,129)
 assert(maxTurn<24)
 assert(maxRadius<.00001,maxRadius)
 assert(maxBetween<.001,maxBetween)
 assert(Math.abs(taps[125]-.061)<.0005&&Math.abs(taps[133])<.0001,'Bell heights '+[taps[125],taps[133]])
 const floorMm=Object.fromEntries(Object.entries(min).map(([k,h])=>[k,round(h*1000)]))
 if(stream!==null){
  fs.closeSync(stream)
  fs.writeFileSync(path.join(dump,tier+'.json'),JSON.stringify(meta),{flag:'wx'})
 }
 report[tier]={sha256:sha(bytes),vertices,triangles,weapon,textures,openings,frames,subframes,floorMm,maxTurnDeg:round(maxTurn),
  gripMm:round(maxRadius*1000),betweenMm:round(maxBetween*1000),contacts,actions}
 if(tier==='web')report[tier].parity=parity
 console.log(tier,frames,subframes,openings,floorMm,report[tier].gripMm,report[tier].betweenMm,round(maxTurn))
}
if(source===root&&!dump){
 const recorded=JSON.parse(read('validation.json'))
 const geometry=JSON.parse(read('review/surfaces.json'))
 const playback=JSON.parse(read('review/playback.json'))
 assert.equal(playback.network,false)
 for(const tier of tiers){
  assert.deepEqual(recorded[tier],report[tier])
  assert.equal(geometry[tier].sha256,report[tier].sha256)
  console.log(tier,'tap gaps (mm)',checkedSurfaces(geometry[tier]))
  const test=playback.pages[tier==='portrait'?'viewer':'web']
  assert.equal(test.sha256,report[tier].sha256)
  assert.equal(test.frames.length,takes.length)
  assert(test.frames.every((f,i)=>f>=takes[i][1]&&f<=takes[i][2]))
  assert.deepEqual(test.errors,[])
 }
}
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n')
function round(x){return Math.round(x*1e5)/1e5}

// The only open loops on the welded upper body are hidden inside the waist and head.
function checkSkin(mesh,[,start,count,first,n]){
 assert(n>0&&first>=0)
 const geo=mesh.geometry,p=geo.attributes.position,index=geo.index.array
 const edges=new Map()
 const add=(a,b)=>{
  const id=Math.min(a,b)*p.count+Math.max(a,b)
  edges.set(id,(edges.get(id)||0)+1)
 }
 for(let i=start;i<start+count;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  add(a,b);add(b,c);add(c,a)
 }
 const at={waist:0,neck:0,other:0}
 for(const [id,uses] of edges){
  if(uses===2)continue
  const y=p.getY(Math.floor(id/p.count))
  if(uses===1&&Math.abs(y-.91)<.006)at.waist++
  else if(uses===1&&Math.abs(y-1.56)<.006)at.neck++
  else at.other++
 }
 console.log('upper body',n,at)
 assert(at.waist&&at.neck&&!at.other)
 return at
}
