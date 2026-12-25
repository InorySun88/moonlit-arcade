// Exercise the exported file through Three's mixer. No server, credentials or GPU required.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {AnimationMixer, FrontSide, LoopOnce, Quaternion, Texture, Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'
import sharp from 'sharp'
import {armContour,repeatedEdge} from './tools/geometry.mjs'

const root=import.meta.dirname,source=path.resolve(process.argv[2]||root)
const dump=process.argv[4]
if(dump)assert(fs.realpathSync(dump).startsWith(path.join(root,'.qa')+path.sep))
const read=name=>fs.readFileSync(path.join(source,name))
const budget=JSON.parse(read('budget.json'))
const ranges=JSON.parse(read('review/ranges.json'))
const {takes,fps,samples}=budget.master
const poseSamples=8*(samples-takes.length)+takes.length
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const report={fps,samples,takes:takes.length}
assert.equal(fps,60)
assert.equal(samples,1807)
assert.deepEqual(takes.map(t=>t[0]),['TwoKnocks','Idle','Quiet','Walk','Run','Crush','Sweep','Rise','Lift','Recover','Carry','Walk Free','Run Free'])

const finishes=[['Flounce | Alabaster','Flounce | Scarlet'],['Train | Evening','Train | Cochineal']]

function checkedSurfaces(contact,tier){
 assert.deepEqual([contact.frames,contact.armed,contact.poseSamples],[1807,1408,poseSamples])
 const pairs=Object.values(contact.pairs)
 assert.equal(pairs.length,91)
 assert(contact.geometry.brassard.includes('Brassard | Brocade'))
 if(contact.sourceSha256)for(const part of ['Studs','Tracery'])assert(contact.geometry.brassard.includes('Brassard | '+part))
 for(const pair of ['brassard/skin','crown/skin','sash/pleats','flounce/waistband','earrings/skin','earrings/wisps',
  'earrings/nape','earrings/crown','earrings/braid','earrings/pendants'])assert.deepEqual(contact.pairs[pair],[],pair)
 assert(pairs.every(rows=>rows.length===0))
 assert.deepEqual(contact.skinSelfIntersections,{})
 for(const side of ['Left','Right'])for(const part of ['Anvil','Collar','Frieze','Inner','Outer']){
  assert(contact.geometry.hammer.includes('Bell | '+side+part))
 }
 assert(contact.headExtent.mm>0&&contact.headExtent.mm<450&&contact.headExtent.part&&contact.headExtent.frame)
 const legs=[],limbs=['Thigh','Smoke silk','Ribbon band']
 for(const side of ['left | ','right | ']){
  for(const part of ['Thigh','Smoke silk'])legs.push([side+'Ribbon band',side+part])
  for(const edge of ['0','3'])legs.push([side+'Thigh',side+'Stocking strap '+edge])
 }
 for(const a of limbs)for(const b of limbs)legs.push(['left | '+a,'right | '+b])
 const parts=['Face | Cheek & profile',...new Set(legs.flat())]
 const edges=['Back','Red damask','Back turn','Back binding'].map(b=>['Flounce | Ruffled red lining','Train | '+b])
 if(contact.sourceSha256){
  assert.equal(contact.heldFrames,190)
  assert.equal(Object.keys(contact.forgings).length,16)
  for(const name of contact.geometry.hammer)assert(contact.forgings[name]>0)
  for(const label of ['Gilt seams','Crests','Stitch']){
   const peak=contact.embroidery['Sash | '+label]
   assert(peak.mm>0&&peak.mm<4&&peak.frame)
  }
  assert(contact.floor.shoes.minMm>-.01)
  for(const [name,n] of [['right',11194],['left',6297]]){
   const g=contact.grips[name]
   assert(g.samples===n&&g.frame&&g.maxMm<.05)
  }
  const flounces=['Flounce | Alabaster','Flounce | Scarlet','Flounce | Ruffled red lining']
  const pleats=['Pleats | Damask','Pleats | Petticoat']
  const belt='Sash | Folded silk',piping='Pleats | Gold piping'
  parts.push('Sleeve | Plum','Sleeve | Lining','Sleeve | Cinnabar fold',
   'Train | Evening','Train | Cochineal','Train | Back','Train | Red damask',
   'Plait | Strand 1','Plait | Strand 2','Plait | Strand 3',...flounces,...pleats,'Pleats | Return 0','Pleats | Return 1')
  assert.deepEqual(contact.looseTies,{inside:[],outside:[]})
  const layers=[
   ['Sleeve | Plum','Sleeve | Lining'],['Sleeve | Plum','Sleeve | Cinnabar fold'],
   ['Sleeve | Lining','Sleeve | Cinnabar fold'],['Train | Evening','Train | Cochineal'],
   ...legs,...['Train | Evening','Train | Cochineal','Train | Ivory ruffle',...flounces,belt].map(a=>[a,piping]),
   ...flounces.slice(1).map(b=>[flounces[0],b]),...edges,pleats,['Pleats | Return 0',pleats[1]],
   ['Pleats | Return 1','Train | Evening'],['Pleats | Return 1','Train | Cochineal'],
   ...pleats.flatMap(a=>[...flounces,belt].map(b=>[a,b])),
   ...[...flounces,...pleats,piping].map(a=>[a,'Obijime | Knot twist']),[piping,'Obijime | Knot']
  ]
  assert.deepEqual(contact.linings,Object.fromEntries(layers.map(pair=>[pair.join('/'),[]])))
 }else{
  const layers=[
   ['Sleeve | Plum','Sleeve | Lining'],['Sleeve | Plum','Sleeve | Cinnabar fold'],
   ['Sleeve | Lining','Sleeve | Cinnabar fold'],
   ['Flounce | Alabaster','Flounce | Ruffled red lining'],['Pleats | Damask','Pleats | Petticoat'],
   ['Train | Back','Train | Red damask'],['Pleats | Return 1','Train | Evening']
  ]
  if(tier==='portrait')layers.push(['Pleats | Return 1','Train | Cochineal'])
  layers.push(...legs)
  parts.push(...new Set([...layers,...finishes].flat()))
  if(tier==='portrait')layers.push(...edges)
  else layers.push(...edges.slice(0,2))
  assert.deepEqual(contact.linings,Object.fromEntries(layers.map(pair=>[pair.join('/'),[]])))
 }
 assert.deepEqual(contact.localSelfIntersections,Object.fromEntries(parts.map(name=>[name,{}])))
 for(const layer of ['Evening','Cochineal','Ivory ruffle','Back','Red damask'])assert(contact.geometry.train.includes('Train | '+layer))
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
const pages={},documents={},reference=new Map()
for(const page of ['viewer','web']){
 const html=read(page+'.html').toString()
 assert(!/<(?:script|img) [^>]*src=/.test(html))
 const tag=id=>html.match(new RegExp('<script [^>]*id="'+id+'"[^>]*>([^<]+)</script>'))?.[1]
 const info=JSON.parse(tag('budget'))
 for(const id of ['master',...tiers])assert.deepEqual(info[id],budget[id])
 for(const id of ['art','calm','guard','smile','front','side','back']){
  const art=sharp(Buffer.from(tag('ref-'+id),'base64'))
  assert.equal((await art.metadata()).format,'webp')
  await art.raw().toBuffer()
 }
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
 const doc=documents[tier]=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
 assert.equal(bytes.length,spec.bytes)
 assert(doc.images.length===8&&doc.images.every(image=>!image.uri&&image.bufferView!==undefined))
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
 assert.deepEqual(textures.threads,[128,4])
 const faceSize=tier==='web'?864:1254
 assert.deepEqual(textures.face,[faceSize,faceSize])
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
 const clapper=get('Clapper')
 assert.equal(clapper.parent,bell)
 assert(parts['Bell | Clapper']&&parts['Bell | Links'])
 assert.deepEqual(animations.map(c=>c.name),takes.map(t=>t[0]))
 assert.equal(meshes.length,spec.primitives)
 if(tier==='web'){
  assert(spec.triangles<=30000&&spec.primitives<=16&&spec.texels<=2113536&&spec.bytes<=4300000)
  assert.equal(parts['Face | Cheek & profile'][2],2878*3)
 }else{
  assert(spec.triangles>=300000&&spec.triangles<=450000&&spec.bytes<=25000000)
  assert(spec.primitives<=24&&spec.texels<=7000000)
 }
 let vertices=0,triangles=0,weapon=0,shaftInsetMm=0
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
   const faces=index.array.subarray(start,start+count)
   assert(faces.every(i=>i>=first&&i<first+n))
   assert(!repeatedEdge(faces,a.position.count),name+' repeated directed edge')
   const origin=new Vector3(),u=new Vector3(),v=new Vector3()
   for(let i=0;i<count;i+=3){
    origin.fromBufferAttribute(a.position,faces[i])
    u.fromBufferAttribute(a.position,faces[i+1]).sub(origin)
    v.fromBufferAttribute(a.position,faces[i+2]).sub(origin)
    assert(u.cross(v).lengthSq()>1e-30,name+' zero area at index '+i)
   }
   // Check each piece in bind space, before any skinning or shape correction.
   for(let i=first;i<first+n;i++){
    if(name==='Bell | Clapper'||name==='Bell | Links'){
     assert.equal(bones[a.skinIndex.getX(i)],clapper)
     assert.equal(a.skinWeight.getX(i),1)
    }
    const y=a.position.getY(i)
    if(!(y>=-.0003&&y<1.8))assert.fail(name+' / vertex '+(i-first)+' at bind height '+y)
   }
   if(name==='Bell | Walnut'){
    // Test the chord, too. Endpoints alone miss long cuts through the shaft.
    const axis=skeleton.boneInverses[bones.indexOf(bell)]
    const p=new Vector3(),q=new Vector3()
    for(let k=start;k<start+count;k++){
     const i=index.getX(k),j=index.getX((k-start)%3===2?k-2:k+1)
     assert.equal(bones[a.skinIndex.getX(i)],bell)
     assert.equal(a.skinWeight.getX(i),1)
     p.fromBufferAttribute(a.position,i).applyMatrix4(axis).setY(0)
     q.fromBufferAttribute(a.position,j).applyMatrix4(axis).setY(0).sub(p)
     assert(Math.abs(p.length()*1000-20.5)<.001)
     const t=Math.max(0,Math.min(1,-q.dot(p)/(q.lengthSq()||1)))
     shaftInsetMm=Math.max(shaftInsetMm,20.5-p.addScaledVector(q,t).length()*1000)
    }
   }
   cursor+=count
   base+=n
   const hammer=name.startsWith('Bell |')
   if(hammer)weapon+=count/3
   const kind=hammer?'bell':/ (Heel tip|Outsole|Stacked heel|Welt)$/.test(name)?'boots':name.startsWith('Train |')?'train':null
   if(kind)for(let j=first;j<first+n;j++)ids[kind].push(j)
  }
  // Two single-sided swatches, one moving sheet. Check the actual Three.js data
  // so that a back face cannot drift away when the knee is raised.
  for(const [outer,inside] of finishes){
   const [label,start,count,first,n]=parts[outer]
   if(label!==m.material.name)continue
   const [other,back,length,offset,size]=parts[inside]
   assert.deepEqual([other,length,size,m.material.side],[label,count,n,FrontSide])
   for(let i=0;i<count;i++)assert.equal(index.array[start+i]-first,index.array[back+count-1-i]-offset)
   const {position=[],normal=[]}=m.geometry.morphAttributes
   for(const attr of [a.position,a.skinIndex,a.skinWeight,...position,a.normal,...normal]){
    const sign=attr===a.normal||normal.includes(attr)?-1:1
    for(let i=0;i<n;i++)for(let k=0;k<attr.itemSize;k++)assert(attr.getComponent(first+i,k)===sign*attr.getComponent(offset+i,k))
   }
  }
  assert.equal(cursor,index.count)
  assert.equal(base,a.position.count)
  for(const k in groups)if(ids[k].length)groups[k].push({
   indices:Uint32Array.from(ids[k]),p:a.position.array,w:W,j:a.skinIndex.array,ob:m,
   changes:(m.geometry.morphAttributes.position||[]).map(x=>x.array)
  })
 }
 assert.deepEqual([vertices,triangles,weapon],[spec.vertices,spec.triangles,spec.weapon])
 if(tier==='web'){
  // Every endpoint of the two brocade rings must be sewn to the turned lining
  // with the same rigid weight, including the UV seam.
  function ring(label){
   const [material,,,first,n]=parts['Brassard | '+label]
   const {geometry:{attributes:a},skeleton}=meshes.find(m=>m.material.name===material)
   const points=new Set()
   for(let i=first;i<first+n;i++){
    assert.equal(skeleton.bones[a.skinIndex.getX(i)].name,'right_arm')
    assert.equal(a.skinWeight.getX(i),1)
    points.add(a.position.array.subarray(i*3,i*3+3).join())
   }
   return points
  }
  const outer=ring('Brocade')
  assert.equal(outer.size,64)
  assert(outer.isSubsetOf(ring('Gilt return')))
 }
 assert(parts['Bell | Walnut']&&shaftInsetMm<.11,'Wood grip inset (mm) '+shaftInsetMm)
 const openings=checkTopology(skin,parts['Skin | Continuous shoulders'])
 const mouth=parts['Expression | Smile']
 // Eight upper teeth and the tongue retain independent surfaces.
 checkTopology(meshes.find(m=>m.material.name===mouth[0]),mouth,9,false)
 // The close-up clapper has two links and five bands of raised wire.
 for(const piece of ['Clapper','Links','TapCap','Crown','Socket','Pivot']){
  const part=parts['Bell | '+piece]
  const components=piece==='Links'?(tier==='web'?2:7):1
  checkTopology(meshes.find(m=>m.material.name===part[0]),part,components)
 }
 if(tier==='web'){
  // The thin connectors are kept as open strips. Each faceted drop, cap
  // and cord must still be a closed component after the draw calls merge.
  const closed=[
   ['Earring | Garnet left',1],['Earring | Garnet right',1],['Obijime | Coral twists',3],
   ['Ginkgo | Bead 1',1],['Ginkgo | Bead 2',1],['Tassel 1 | Finial',1],['Tassel 2 | Finial',1]
  ]
  // Count the separate lash tips, strips and buckles after packing.
  const strips=[
   ['Eyes | Lashes left',14],['Eyes | Lashes right',14],['Eyes | Lower left',13],['Eyes | Lower right',13],
   ['left | Buckles',4],['right | Buckles',4],['Obijime | Beads',5],['Reverse | Obijime | Beads',5],
   ['Temple | Ringlets left',6],['Temple | Ringlets right',6],['Braid | Behind the ear',3],
   ['Fringe | Sweep L',6],['Fringe | Sweep R',6],['Fringe | Part',2],['Fringe | Pencilled layers',8],
   ['Veil | Lace fringe',5],['Veil | Light threads',6],['Veil | Tendrils windward',7],
   ['Veil | Tendrils right',4],['Veil | Tendrils left',1],['Veil | Nape tendrils',3],
   ['Veil | Interlace',4],['Crown | Occipital flow',19],['Plait | Loosened wisps',10],['Ribbon | Free ends',8]
  ]
  for(const group of [closed,strips])for(const [name,components] of group){
   const part=parts[name]
   checkTopology(meshes.find(m=>m.material.name===part[0]),part,components,group===closed)
  }
 }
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
 const parity={maxAngleDeg:0,maxWeight:0,armContourMm:{}}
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
 const wrists=['right_roll4','left_roll4'].map(get)
 const wristBend={right:{deg:0},left:{deg:0}}
 for(const [j,hand] of hands.entries())assert(hand.parent===wrists[j].parent)
 const finger=k=>skin.morphTargetInfluences[skin.morphTargetDictionary[k]]
 const face=meshes.find(m=>m.material.name==='Freckles')
 const expression=k=>face.morphTargetInfluences[face.morphTargetDictionary[k]]
 const state=()=>bones.flatMap(b=>b.matrixWorld.toArray()).concat(meshes.flatMap(m=>m.morphTargetInfluences||[]))
 const same=(a,b,n)=>assert(a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<.00005),'Pose mismatch '+n)
 const min={boots:Infinity,train:Infinity,bell:Infinity}
 const soles={samples:0,minMm:Infinity,frame:null}
 const hit={Crush:1103,Sweep:1203,Rise:1303}
 const contacts={},ends={},actions={},taps={},clapperDeg={}
 const grips={right:{samples:0,maxMm:0},left:{samples:0,maxMm:0}}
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
   // Rotating knees can drive the soles through the floor between two planted poses.
   const bootHeight=floor(groups.boots)
   soles.samples++
   if(bootHeight*1000<soles.minMm)Object.assign(soles,{minMm:bootHeight*1000,frame})
   // The decimated wrist and elbow can fold between two clean keyframes.
   if(stream!==null){
    meta.frames.push([frame,!free])
    const sample=Float32Array.from([...skeleton.boneMatrices,...meshes.flatMap(m=>m.morphTargetInfluences||[])])
    assert.equal(sample.length,meta.width)
    assert.equal(fs.writeSync(stream,sample),sample.byteLength)
   }
   poseParity(frame)
   if(frame===1281||frame===1088){
    const [,,,start,n]=parts['Skin | Continuous shoulders']
    const p=skin.geometry.attributes.position.array.subarray(3*start,3*(start+n))
    const v=new Vector3()
    const arc=armContour(frame,p,i=>skin.getVertexPosition(i+start,v).toArray(),.5)
    const baseline=reference.get(frame)
    if(tier==='portrait')baseline.outline=arc
    else{
     const gap=Math.max(...arc.map(({mm},i)=>Math.abs(mm-baseline.outline[i].mm)))
     assert(gap<.25,'Arm contour at '+frame+' / '+gap+' mm')
     parity.armContourMm[frame]=round(gap)
    }
   }
   // The last forearm roll bone carries the hand's axial twist, leaving the bend.
   for(const [j,hand] of hands.entries()){
    const angle=wrists[j].quaternion.clone().normalize().angleTo(hand.quaternion.clone().normalize())*180/Math.PI
    const side=j?'left':'right'
    if(angle>wristBend[side].deg)wristBend[side]={frame,deg:angle}
   }
   if([125,133,142,163,194].includes(frame))clapperDeg[frame]=round(clapper.rotation.z*180/Math.PI)
   if(frame===202)assert(['Blink','Laugh','Crescent'].every(k=>expression(k)>.999))
   if(frame===216)assert(expression('Laugh')>.999&&expression('Blink')<.001)
   if(frame===1281)assert(expression('Focus')>.75)
   if(frame===1)assert(expression('Smile')>.5&&expression('Laugh')<.001)
   for(const [k,surfaces] of Object.entries(groups)){
    if(free&&k==='bell')continue
    const h=k==='boots'?bootHeight:floor(surfaces)
    assert(h>-.0003&&Number.isFinite(h),k+' through floor at '+frame+' '+h)
    if(k==='bell'&&name==='TwoKnocks')taps[frame]=h
    min[k]=Math.min(min[k],h)
   }
   const integer=Number.isInteger(frame)
   if(!integer)subframes++
   if(free){
    assert(bell.scale.x<.00001)
    if(!integer)return
   }else{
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
     const info=j?grips.left:grips.right
     info.samples++
     if(radius*1000>info.maxMm)Object.assign(info,{maxMm:radius*1000,frame})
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
   // Local metres sampled from the saved Quiet pose. A rotation-only
   // export leaves the silk bow low and the train behind the calf.
   if(frame===621){
    assert(get('bow').position.distanceTo(new Vector3(.0967844,-.2308847,-.0042607))<1e-6)
    assert(get('train_end').position.distanceTo(new Vector3(.1507,-.4315001,.0951))<1e-6)
   }
   if(frame===25||frame===52)assert(finger('Tap')>.99999)
   if(frame===39)assert(finger('Rest')>.99999)
   for(const [j,b] of bones.entries()){
    if(frame!==first)maxTurn=Math.max(maxTurn,prev[j].normalize().angleTo(b.quaternion.clone().normalize())*180/Math.PI)
    prev[j].copy(b.quaternion)
   }
   frames++
  }
  for(let tick=first*8;tick<=last*8;tick++)sample(tick/8)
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
 assert.equal(subframes,poseSamples-samples)
 assert.deepEqual([wristBend.right.frame,wristBend.left.frame],[1293,1331],'Update the peak wrist views')
 for(const bend of Object.values(wristBend))bend.deg=round(bend.deg)
 assert(maxTurn<24)
 assert(maxRadius<.00001,maxRadius)
 assert(maxBetween<.00005,maxBetween)
 assert.deepEqual([grips.right.samples,grips.left.samples],[11194,6297])
 for(const g of Object.values(grips))g.maxMm=round(g.maxMm)
 assert(Math.abs(taps[125]-.061)<.0005&&Math.abs(taps[133])<.0001,'Bell heights '+[taps[125],taps[133]])
 // At impact the clapper swings through centre, reverses and comes to rest.
 assert(clapperDeg[125]<-3&&Math.abs(clapperDeg[133])<.01)
 assert(clapperDeg[142]>13&&clapperDeg[163]<-6&&Math.abs(clapperDeg[194])<.01)
 soles.minMm=round(soles.minMm)
 assert.equal(soles.samples,poseSamples)
 assert(soles.minMm>-.01,JSON.stringify(soles))
 const floorMm=Object.fromEntries(Object.entries(min).map(([k,h])=>[k,round(h*1000)]))
 if(stream!==null){
  fs.closeSync(stream)
  assert.equal(meta.frames.length,poseSamples)
  fs.writeFileSync(path.join(dump,tier+'.json'),JSON.stringify(meta),{flag:'wx'})
 }
 report[tier]={sha256:sha(bytes),vertices,triangles,weapon,textures,openings,frames,subframes,floorMm,soles,maxTurnDeg:round(maxTurn),
  grips,shaftInsetMm:round(shaftInsetMm),gripMm:round(maxRadius*1000),betweenMm:round(maxBetween*1000),wristBend,clapperDeg,contacts,actions}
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
  const back=geometry[tier].blenderImport
  assert.equal(back.poseSamples,poseSamples)
  assert.equal(back.vertices,budget[tier].vertices)
  assert(back.maxMm>=0&&back.maxMm<.02&&back.vertex>=0&&back.vertex<back.vertices)
  assert(takes.some(([,start,last])=>start<=back.frame&&back.frame<=last))
  console.log(tier,'Blender import',back.blender,back.maxMm,'mm',back.part,'frame',back.frame)
  console.log(tier,'tap gaps (mm)',checkedSurfaces(geometry[tier],tier))
  const test=playback.pages[tier==='portrait'?'viewer':'web']
  assert.equal(test.sha256,report[tier].sha256)
  const {primitives,triangles}=budget[tier]
  assert.deepEqual(test.draws,{visible:primitives+1,triangles:triangles+2,shadow:primitives})
  // Compare live WebGL allocations with the packed buffers and Three's
  // RGBA32F morph layers, including the padding on the final row.
  const {maxTextureSize}=test.allocations
  assert(Number.isInteger(maxTextureSize)&&maxTextureSize>0)
  const {meshes,accessors,bufferViews}=documents[tier]
  const views=new Set()
  let morph=0
  for(const {primitives} of meshes)for(const {attributes,indices,targets=[]} of primitives){
   for(const id of [indices,...Object.values(attributes)])views.add(accessors[id].bufferView)
   const pixels=accessors[attributes.POSITION].count*(targets[0]?.NORMAL===undefined?1:2)
   const width=Math.min(pixels,maxTextureSize)
   morph+=16*width*Math.ceil(pixels/width)*targets.length
  }
  const mesh=[...views].reduce((n,id)=>n+bufferViews[id].byteLength,0)
  assert.deepEqual(test.allocations,{mesh,morph,maxTextureSize})
  for(const f of [1,25,39,52,131.5,133,142,415,622,1012.5,1032.5,1034,1077,1099.5,1189,1207.5,1214,1281,1293,1305.375,1331,1461])assert(test.markers.includes(f))
  assert.equal(test.frames.length,takes.length)
  assert(test.frames.every((f,i)=>f>=takes[i][1]&&f<=takes[i][2]))
  assert.deepEqual(test.sequence,['LIFT','CARRY','CRUSH','SWEEP','RISE','RECOVER','LIFT'])
  assert.deepEqual(test.expressions,{calm:'QUIET　F0621',guard:'RISE　F1281',smile:'TWOKNOCKS　F0202'})
  assert.deepEqual(test.loops.map(l=>l.viewport),[[1320,894],[393,852]])
  for(const loop of test.loops){
   assert(loop.canvas.every(k=>k>0)&&loop.intervals>0&&loop.ms>0)
   assert(loop.maxMs>=loop.p95ms&&loop.p95ms>0)
  }
  assert.deepEqual(test.viewports,[[320,644],[393,852],[844,390]])
  assert.deepEqual(test.errors,[])
 }
}
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n')
function round(x){return Math.round(x*1e5)/1e5}

// Check parts by component count and the welded body by its hidden neck and waist openings.
function checkTopology(mesh,[,start,count,first,n],parts=0,closed=true){
 assert(n>0&&first>=0)
 const geo=mesh.geometry,p=geo.attributes.position,index=geo.index.array
 // A separate closed shoulder cap would pass the boundary test below.
 const parent=Uint32Array.from({length:n},(_,i)=>i)
 function root(i){
  while(parent[i]!==i)i=parent[i]=parent[parent[i]]
  return i
 }
 const edges=new Map()
 const add=(a,b)=>{
  parent[root(a-first)]=root(b-first)
  const id=Math.min(a,b)*p.count+Math.max(a,b)
  edges.set(id,(edges.get(id)||0)+1)
 }
 for(let i=start;i<start+count;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  add(a,b);add(b,c);add(c,a)
 }
 if(parts){
  assert.equal(new Set(parent.map((_,i)=>root(i))).size,parts)
  assert([...edges.values()].every(n=>n===2||(!closed&&n===1)))
  return
 }
 const component=root(0)
 assert(parent.every((_,i)=>root(i)===component),'Detached upper body geometry')
 const at={waist:0,neck:0,other:0}
 for(const [id,uses] of edges){
  if(uses===2)continue
  const y=p.getY(Math.floor(id/p.count)),z=p.getY(id%p.count)
  if(uses===1&&Math.abs(y-.91)<.006&&Math.abs(z-.91)<.006)at.waist++
  else if(uses===1&&Math.abs(y-1.56)<.006&&Math.abs(z-1.56)<.006)at.neck++
  else at.other++
 }
 console.log('upper body',n,at)
 assert(at.waist&&at.neck&&!at.other)
 return at
}
