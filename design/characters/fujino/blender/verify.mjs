// Validate the actual packed GLBs and exercise the same Three.js animation mixer as the viewer.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {AnimationMixer,Box3,LoopOnce,Ray,Texture,Vector3,Quaternion} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'

const main=import.meta.dirname
const source=path.resolve(process.argv[2]||main)
const budget=JSON.parse(fs.readFileSync(path.join(source,'budget.json')))
const {takes,fps}=budget.master
const ranges=JSON.parse(fs.readFileSync(path.join(source,'review/ranges.json')))
const surfaces=JSON.parse(fs.readFileSync(path.join(main,'review/contacts.json')))
assert.equal(surfaces.frames,budget.master.samples)
assert.equal(surfaces.handoffSubframes,72)
assert.equal(Object.keys(surfaces.pairs).length,77)
assert(Object.values(surfaces.pairs).every(h=>h.length===0))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
assert.equal(fps,60)
assert.deepEqual(takes.map(a=>a[0]),['Salute','Lion Oath','Draw','Guard','Cleave','Sweep','Rise','Recover','Walk','Run','Unarmed','Walk Free','Run Free'])
const pages={}
for(const file of ['viewer','field']){
 const html=fs.readFileSync(path.join(source,file+'.html'),'utf8')
 const tag=id=>html.match(new RegExp('<script [^>]*id="'+id+'"[^>]*>([^<]+)</script>'))?.[1]
 assert(!/<(?:script|img) [^>]*src=/.test(html))
 const info=JSON.parse(tag('budget'))
 for(const type of ['master','portrait','field'])assert.deepEqual(info[type],budget[type])
 const model=id=>gunzipSync(Buffer.from(tag(id),'base64'))
 for(const ref of ['art','calm','front','side','back'])assert(tag('ref-'+ref).startsWith('/9j/'))
 pages[file]={field:sha(model('field'))}
 if(file==='viewer'){
  pages.viewer.portrait=sha(model('portrait'))
  assert.equal(sha(model('original')),sha(fs.readFileSync(path.join(main,'../model/Fujino.glb'))))
 }else assert(!tag('portrait')&&!tag('original'))
}
const report={fps,takes:takes.length,offline:Object.keys(pages)}
const position=new Vector3(),other=new Vector3(),q=new Quaternion()
let reference
for(const type of ['portrait','field']){
 const spec=budget[type]
 const bytes=fs.readFileSync(path.join(source,spec.file))
 const digest=sha(bytes)
 assert.equal(digest,pages.viewer[type])
 if(type==='field')assert.equal(digest,pages.field[type])
 assert.equal(bytes.length,spec.bytes)
 const {issues}=await validator.validateBytes(new Uint8Array(bytes),{maxIssues:100})
 assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,3)))
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
 assert(doc.images.length===10&&doc.images.every(image=>!image.uri&&image.bufferView!==undefined))
 assert(doc.buffers.length===1&&!doc.buffers[0].uri)
 // Node needs only the meshes and animation. The validator above checks the encoded images.
 const loader=new GLTFLoader().register(()=>({name:'GeometryOnly',loadTexture:async()=>new Texture()}))
 const {scene,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 const get=n=>scene.getObjectByName(n)
 const meshes=scene.children.filter(n=>n.isSkinnedMesh)
 const sword=get('Lionheart'),blade=get('Blade'),skeleton=blade.skeleton
 const {bones}=skeleton
 assert.equal(bones.length,60)
 assert.equal(sword.parent,get('right_hand'))
 assert.deepEqual(animations.map(c=>c.name),takes.map(t=>t[0]))
 assert.deepEqual(meshes.length,spec.primitives)
 const common=sha(JSON.stringify(bones.map(b=>[b.name,b.parent.name]))+animations.map(c=>c.tracks.map(t=>
  t.name+sha(t.times)+sha(t.values)).join()).join())
 if(reference)assert.equal(common,reference,'Divergent LOD rig or animation tracks')
 reference=common
 let verts=0,triangles=0,weapon=0
 const groups={boots:[],train:[]}
 for(const obj of meshes){
  const {attributes,index}=obj.geometry
  verts+=attributes.position.count
  triangles+=index.count/3
  if(obj===blade||obj===get('Hilt'))weapon+=index.count/3
  const P=attributes.position.array,W=attributes.skinWeight.array,J=attributes.skinIndex.array
  assert(W instanceof Uint16Array&&attributes.skinWeight.normalized)
  for(let j=0;j<attributes.position.count;j++){
   let total=0,winner=-1,largest=0
   for(let k=4*j;k<4*j+4;k++){
    if(W[k]>largest){winner=J[k];largest=W[k]}
    total+=W[k]
   }
   assert.equal(total,65535)
   if(P[3*j+1]>.52)continue
   const joint=bones[winner].name
   const group=/_(shin|foot|knee_arc)$/.test(joint)?groups.boots:
    /^(Train|Orchid|(?:left|right)_(tail|tip|hem|train))/.test(joint)?groups.train:null
   if(group)group.push([obj,j])
  }
 }
 assert.deepEqual([verts,triangles,weapon],[spec.vertices,spec.triangles,spec.weapon])
 assert(triangles<=(type==='field'?58000:125000))
 const high=Math.max(...[blade,get('Hilt')].map(o=>{
  o.geometry.computeBoundingBox()
  return o.geometry.boundingBox.max.y
 }))
 const low=blade.geometry.attributes.position
 let tipIndex=0
 for(let i=1;i<low.count;i++)if(low.getY(i)<low.getY(tipIndex))tipIndex=i
 const bladeLength=high-low.getY(tipIndex)
 assert(Math.abs(bladeLength-1.554432)<.00005,'Lionheart length')
 // Apply actual skin and corrective weights to all lower-body vertices with a possible floor contact.
 const floorPoints=Object.values(groups).map(points=>{
  assert(points.length>500)
  const objects=new Set(points.map(a=>a[0]))
  const items=[]
  for(const ob of objects){
   const indices=Uint32Array.from(points.filter(a=>a[0]===ob),a=>a[1])
   const a=ob.geometry.attributes
   items.push({indices,p:a.position.array,w:a.skinWeight.array,j:a.skinIndex.array,ob,
    changes:(ob.geometry.morphAttributes.position||[]).map(a=>a.array)})
  }
  return items
 })
 const floor=items=>{
  let low=Infinity
  const skin=skeleton.boneMatrices
  for(const {indices,p,w,j,ob,changes} of items){
   for(const i of indices){
    const k=3*i
    let x=p[k],y=p[k+1],z=p[k+2]
    for(let l=0;l<changes.length;l++){
     const t=ob.morphTargetInfluences[l],delta=changes[l]
     if(t){x+=delta[k]*t;y+=delta[k+1]*t;z+=delta[k+2]*t}
    }
    let value=0
    for(let a=i*4;a<i*4+4;a++)if(w[a]){
     const b=j[a]*16
     value+=w[a]*(skin[b+1]*x+skin[b+5]*y+skin[b+9]*z+skin[b+13])
    }
    low=Math.min(low,value)
   }
  }
  return low/65535
 }
 const checkPairs=surfaceCheck(get,ranges[spec.file])
 const mixer=new AnimationMixer(scene),pelvis=get('pelvis')
 const state=()=>bones.flatMap(b=>b.matrixWorld.toArray()).concat(meshes.flatMap(m=>m.morphTargetInfluences||[]))
 const same=(a,b,n)=>assert(a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<.00005),'Pose mismatch '+n)
 const ends={},result={}
 let handoffSubframes=0,maxTurn=0,gripError=0,tipError=0,maxWrist=0,samples=0,minSword=Infinity,minBoot=Infinity,minTrain=Infinity
 const targets=new Vector3(-.448,0,.265)
 const dir=new Vector3(0,-1,0)
 const anchors=[new Vector3(.0167,-.0652,.0115),new Vector3(-.0167,-.0652,.0115)]
 const hands=['right_hand','left_hand'].map(get)
 const elbows=['right_elbow','left_elbow'].map(get)
 const impacts={Cleave:783,Sweep:881,Rise:981}
 const opening=(()=>{scene.updateMatrixWorld(true);return state()})()
 for(const [k,[name,first,last]] of takes.entries()){
  const clip=animations[k],action=mixer.clipAction(clip)
  const free=name==='Unarmed'||name.endsWith('Free')
  assert(Math.abs(clip.duration-(last-first)/fps)<1e-5)
  let contact=0,maxStep=0,minY=Infinity,span=0,prevTip,highHip=-Infinity,lowHip=Infinity
  const hit=impacts[name],path=[],toeBox=new Box3()
  const prev=bones.map(()=>new Quaternion())
  mixer.stopAllAction()
  action.reset().setLoop(LoopOnce,1).play()
  action.paused=true
  action.clampWhenFinished=true
  function seek(frame){
   action.time=Math.min((frame-first)/fps,clip.duration)
   mixer.update(0)
   scene.updateMatrixWorld(true)
   skeleton.update()
  }
  for(let frame=first;frame<=last;frame++){
   if(frame>524&&frame<=536||frame>1108&&frame<=1120){
    for(const delta of [.75,.5,.25]){
     seek(frame-delta)
     checkPairs(frame-delta,free)
     handoffSubframes++
    }
   }
   seek(frame)
   samples++
   checkPairs(frame,free)
   highHip=Math.max(pelvis.position.y,highHip)
   lowHip=Math.min(pelvis.position.y,lowHip)
   if(frame===first)ends[name]=[state()]
   if(frame===last)ends[name].push(state())
   if(frame===86)same(opening,state(),'default pose')
   for(let i=0;i<bones.length;i++){
    if(frame>first)maxTurn=Math.max(maxTurn,prev[i].angleTo(bones[i].quaternion)*180/Math.PI)
    prev[i].copy(bones[i].quaternion)
   }
   const boot=floor(floorPoints[0]),train=floor(floorPoints[1])
   minBoot=Math.min(minBoot,boot)
   minTrain=Math.min(minTrain,train)
   maxStep=Math.max(maxStep,boot)
   if(boot<.0031)contact++
   assert(boot>-.001&&train>0,'Floor contact '+frame+' '+[boot,train])
   if(free){assert(sword.scale.x<.0002);continue}
   assert(Math.abs(sword.scale.x-1)<.00001)
   const tip=blade.getVertexPosition(tipIndex,new Vector3())
   minSword=Math.min(tip.y,minSword)
   minY=Math.min(minY,tip.y)
   if(hit){
    // One planted boot pivots on its toe while the other takes the step.
    const phase=(frame-first)/(last-first)
    if(phase>=.14&&phase<=.86)toeBox.expandByPoint(get('left_foot').localToWorld(new Vector3(0,-.1018,.2024)))
    if(Math.abs(frame-hit)<=4){
     sword.getWorldQuaternion(q)
     path.push({point:sword.localToWorld(new Vector3(0,-1.1,0)),edge:new Vector3(1,0,0).applyQuaternion(q),
       axis:dir.clone().applyQuaternion(q),tip})
    }
   }
   if(prevTip)span+=tip.distanceTo(prevTip)
   prevTip=tip
   const planting=['Salute','Lion Oath'].includes(name)||name==='Draw'&&frame<=536||name==='Recover'&&frame>=1108
   if(planting)tipError=Math.max(tipError,tip.distanceTo(targets))
   if(name==='Lion Oath'||frame===86){
    sword.getWorldQuaternion(q)
    position.set(-1,0,0).applyQuaternion(q)
    assert(position.distanceTo(name==='Lion Oath'?other.set(0,0,1):other.set(-1,0,0))<.0001)
   }
   const together=['Cleave','Sweep','Rise','Guard','Run','Walk'].includes(name)||
      name==='Draw'&&frame>=570||name==='Recover'&&frame<=1071
   const left=together||name==='Draw'&&frame>=538||name==='Recover'&&frame<=1106
   const single=name==='Lion Oath'||name==='Salute'
   for(let j=0;j<2;j++){
    if(j===0 ? !single&&!together : !left)continue
    hands[j].localToWorld(position.copy(anchors[j]))
    sword.localToWorld(other.set(0,single?0:j?.061:-.061,0))
    gripError=Math.max(gripError,position.distanceTo(other))
    if(together){
     position.setFromMatrixPosition(hands[j].matrixWorld)
     other.setFromMatrixPosition(elbows[j].matrixWorld)
     const bend=position.sub(other).angleTo(other.copy(dir).applyQuaternion(hands[j].getWorldQuaternion(q)))
     maxWrist=Math.max(maxWrist,bend*180/Math.PI)
    }
   }
  }
  if(!['Draw','Recover'].includes(name))same(...ends[name],name)
  assert(contact>0&&maxStep<(name.startsWith('Run')?.10:.012),name+' supporting foot')
  if(name.startsWith('Walk'))assert(contact===last-first+1&&maxStep<.002,name+' ground support')
  result[name]={frames:last-first+1,contactFrames:contact,pelvisRangeMm:+((highHip-lowHip)*1000).toFixed(1),maxSupportGapMm:+(maxStep*1000).toFixed(4),bladeTravelM:free?null:+span.toFixed(2)}
  if(hit){
   assert(span>2.5&&minY>.03&&highHip-lowHip>.1,name+' sword arc and weight shift')
   const toe=toeBox.getSize(new Vector3()).setY(0).length()
   assert(maxStep<.002&&toe<.001,name+' support or rear toe slide')
   result[name].strike=stroke(name,hit,path,toe)
  }
 }
 for(const [a,b] of [['Salute','Lion Oath'],['Lion Oath','Draw'],['Draw','Guard'],['Guard','Cleave'],['Cleave','Sweep'],['Sweep','Rise'],['Rise','Recover'],['Recover','Lion Oath']])same(ends[a][1],ends[b][0],a+' → '+b)
 assert.equal(samples,budget.master.samples)
 assert.equal(handoffSubframes,surfaces.handoffSubframes)
 const mm=value=>+(value*1000).toFixed(4)
 const summary={file:spec.file,sha256:digest,triangles,samples,handoffSubframes,surfacePairs:Object.keys(surfaces.pairs).length,glTF:{errors:issues.numErrors,warnings:issues.numWarnings},
  swordLengthMm:mm(bladeLength),tipErrorMm:mm(tipError),gripErrorMm:mm(gripError),minSwordMm:mm(minSword),minBootMm:mm(minBoot),minTrainMm:mm(minTrain),
  maxWristDeg:+maxWrist.toFixed(2),maxBoneTurnDegPerFrame:+maxTurn.toFixed(2)}
 console.log(summary)
 assert(tipError<.0004&&gripError<.0001&&minSword>-.00025,'Tip or grip drift')
 assert(maxWrist<62&&maxTurn<24,'Joint motion')
 report[type]={...summary,clips:result}
}
if(process.argv[3])fs.writeFileSync(path.resolve(process.argv[3]),JSON.stringify(report,null,2)+'\n')
console.log('Two GLBs, identical rig tracks, joins, endpoints and offline data verified')

// Lionheart is double-edged. Its cutting edges span local X. Ignore motion along the shaft.
function stroke(name,frame,path,toe){
 const errors=[]
 let speed
 for(let i=1;i<path.length-1;i++){
  const {axis,edge}=path[i]
  const v=path[i+1].point.clone().sub(path[i-1].point).multiplyScalar(fps/2)
  if(i===4){
   speed=v.length()
   const drive=name==='Cleave'?-v.y:name==='Sweep'?-v.x:v.y
   assert(drive>6&&path[i].tip.z>1.8,name+' direction or reach')
  }
  const tangent=v.projectOnPlane(axis).normalize()
  errors.push(Math.acos(Math.min(1,Math.abs(tangent.dot(edge))))*180/Math.PI)
 }
 const peak=Math.max(...errors)
 assert(peak<8,name+' cutting edge out of plane '+peak)
 return {frame,reachM:+path[4].tip.z.toFixed(3),speedAt110cmMps:+speed.toFixed(2),edgeErrorDeg:+errors[3].toFixed(2),
  maxEdgeError7FramesDeg:+peak.toFixed(2),rearToeTravelXZMm:+(toe*1000).toFixed(4)}
}

// Build one bounding-volume tree per source part before playing the clips.
// The triangle vertices are updated in place after morphing and skinning.
function surfaceCheck(get,ranges){
 const size=new Vector3(),ray=new Ray(),point=new Vector3()
 function build(triangles){
  assert(triangles.length)
  const box=new Box3()
  for(const tri of triangles)for(const v of tri)box.expandByPoint(v)
  if(triangles.length<6)return {box,triangles}
  box.getSize(size)
  const axis=size.x>size.y?(size.x>size.z?'x':'z'):(size.y>size.z?'y':'z')
  const center=t=>t[0][axis]+t[1][axis]+t[2][axis]
  triangles.sort((a,b)=>center(a)-center(b))
  const mid=triangles.length>>1
  return {box,left:build(triangles.slice(0,mid)),right:build(triangles.slice(mid))}
 }
 function refit({box,left,right,triangles}){
  if(left)return box.copy(refit(left)).union(refit(right))
  box.makeEmpty()
  for(const tri of triangles)for(const v of tri)box.expandByPoint(v)
  return box
 }
 function part(name){
  const [group,first,count,base,n]=ranges[name],mesh=get(group)
  const {index,attributes}=mesh.geometry,triangles=[]
  const vertices=Array.from({length:n},(_,i)=>new Vector3().fromBufferAttribute(attributes.position,base+i))
  for(let i=first;i<first+count;i+=3){
   const tri=[0,1,2].map(k=>vertices[index.array[i+k]-base])
   // The two stitched rows of the native sleeve become irregular triangles
   // after reduction. Identify the seam by its height in the bind pose.
   const y=(tri[0].y+tri[1].y+tri[2].y)/3
   tri.sword=name.startsWith('Greatsword |')
   tri.palm=name==='Left arm | Porcelain'&&y<.965
   tri.seam=name==='Flutter | Wisteria damask'&&y>=1.30
   tri.shoulder=name==='Left arm | Porcelain'&&y>1.30||name.startsWith('Neckline |')&&y>1.275
   triangles.push(tri)
  }
  return {name,tree:build(triangles),update(){
   for(let i=0;i<n;i++)mesh.getVertexPosition(base+i,vertices[i])
   refit(this.tree)
  }}
 }
 function edge(a,b,t){
  ray.origin.copy(a)
  ray.direction.subVectors(b,a)
  return ray.intersectTriangle(t[0],t[1],t[2],false,point)&&point.distanceToSquared(a)<=ray.direction.lengthSq()+1e-15
 }
 function cuts(a,b){return edge(a[0],a[1],b)||edge(a[1],a[2],b)||edge(a[2],a[0],b)}
 function overlap(x,y){
  if(!x.box.intersectsBox(y.box))return false
  if(x.left)return overlap(x.left,y)||overlap(x.right,y)
  if(y.left)return overlap(x,y.left)||overlap(x,y.right)
  for(const a of x.triangles)for(const b of y.triangles){
   if(a.seam&&b.shoulder||a.sword&&b.palm)continue
   if(cuts(a,b)||cuts(b,a))return true
  }
  return false
 }
 const parts=new Map([...new Set(Object.values(surfaces.geometry).flat())].map(n=>[n,part(n)]))
 const groups=Object.fromEntries(Object.entries(surfaces.geometry).map(([k,names])=>[k,names.map(n=>parts.get(n))]))
 const pairs=Object.keys(surfaces.pairs).map(pair=>pair.split('/'))
 return (frame,free)=>{
  for(const p of parts.values())p.update()
  for(const [a,b] of pairs){
   if(free&&a==='sword')continue
   for(const x of groups[a])for(const y of groups[b]){
    if(overlap(x.tree,y.tree))assert.fail('Contact F'+frame+' '+x.name+' / '+y.name)
   }
  }
 }
}
