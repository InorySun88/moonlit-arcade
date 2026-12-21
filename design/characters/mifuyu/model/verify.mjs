import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,Texture,Vector3,Quaternion,Ray,Triangle} from 'three'
import {readFileSync} from 'node:fs'
import validate from 'gltf-validator'
import assert from 'node:assert/strict'
import {grip,hook,seated,tip,nock as notch,span,rest,arrowLength,shafts} from './archery.mjs'
process.chdir(import.meta.dirname)

// Decode the actual GLB. Texture decoding is covered by the browser smoke test.
const data=readFileSync('Mifuyu.glb')
const {issues}=await validate.validateBytes(data,{uri:'Mifuyu.glb',maxIssues:100})
const {numErrors,numWarnings}=issues
console.log('Validator',numErrors,'errors',numWarnings,'warnings',Array.from(new Set(issues.messages.map(m=>m.code))))
assert.equal(numErrors+numWarnings,0)
const {scene,animations}=await new GLTFLoader().register(()=>({
  name:'geometryOnly',loadTexture:()=>Promise.resolve(new Texture())
})).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const nodes={},mixer=new AnimationMixer(scene)
scene.traverse(o=>nodes[o.name]=o)
const V=(...args)=>new Vector3(...args)
const cm=(o,p=V())=>p.clone().multiplyScalar(.01).applyMatrix4(o.matrixWorld).multiplyScalar(100)
const sample=(t)=>{mixer.setTime(t);scene.updateMatrixWorld(true)}
const {Quiver,GreyArrow,Qixue,left_hand,right_hand}=nodes
assert.deepEqual(animations.map(a=>a.name),['Idle','Feather'])
assert.equal(Qixue.parent,left_hand)
assert.equal(Quiver.parent,nodes.pelvis)
assert.equal(GreyArrow.parent,scene)
assert.equal(scene.children.filter(o=>o.name==='GreyArrow').length,1)
let count=0
for(const m of scene.children.filter(o=>o.isSkinnedMesh)){
  const {skinIndex:index,skinWeight:weight}=m.geometry.attributes
  assert.equal(m.skeleton.bones.length,28)
  for(let i=0;i<weight.count;i++){
    let sum=0
    for(let j=i*4;j<i*4+4;j++){
      assert(index.array[j]<28&&weight.array[j]>=0)
      sum+=weight.array[j]
    }
    assert(Math.abs(sum-1)<1e-5,m.name)
  }
  count+=weight.count
}
console.log(count,'normalized skinned vertices')
const bones=Object.values(nodes).filter(o=>o.isBone)
const soles=nodes.Boots_Oiled_welt
const contacts=[]
for(let i=0;i<soles.geometry.attributes.position.count;i++){
  const a=soles.geometry.attributes.position
  if(Math.abs(a.getY(i))<1e-6)contacts.push([i,a.getX(i),a.getZ(i)])
}
for(const s of [-1,1])for(const h of [-1,1])assert(contacts.some(([,x,z])=>x*s>0&&z*h>0))
const previous=new Map()
function checkPad(index,t){
  const hand=nodes.ReleaseDigits_Rose_ivory,point=V(),near=V()
  const feathers=nodes[shafts[index]].children.find(m=>/vanes/.test(m.name))
  const vertices=Array.from({length:feathers.geometry.attributes.position.count},(_,i)=>
    feathers.getVertexPosition(i,V()).applyMatrix4(feathers.matrixWorld))
  const indices=feathers.geometry.index.array
  let nearest=100
  const triangle=new Triangle()
  for(let k=0;k<indices.length;k+=3){
    triangle.set(vertices[indices[k]],vertices[indices[k+1]],vertices[indices[k+2]])
    for(let i=0;i<hand.geometry.attributes.position.count/5;i++){
      hand.getVertexPosition(i,point).applyMatrix4(hand.matrixWorld)
      nearest=Math.min(nearest,point.distanceTo(triangle.closestPointToPoint(point,near))*100)
    }
  }
  assert(nearest<.055,'pad too far from '+feathers.name+' '+nearest)
  console.log(shafts[index],t.toFixed(3)+' s','pad to vane',nearest.toFixed(3),'cm')
}
function checkGrip(){
  const fingers=nodes.BowhandDigits_Rose_ivory,point=V()
  const inverse=Qixue.matrixWorld.clone().invert(),count=fingers.geometry.attributes.position.count/5
  const gaps=Array(5).fill(Infinity)
  for(let i=0;i<5*count;i++){
    fingers.getVertexPosition(i,point).applyMatrix4(fingers.matrixWorld).applyMatrix4(inverse).multiplyScalar(100)
    const digit=Math.floor(i/count)
    gaps[digit]=Math.min(gaps[digit],Math.hypot(point.x,point.z)-1.44)
  }
  assert(gaps.every(x=>Math.abs(x)<.1),'left hand must wrap the leather grip')
  console.log('Finger pads to handle (cm)',gaps.map(x=>x.toFixed(3)).join(' '))
}
// Pad compression is measured against the 2.8 mm core, including the
// hemispherical reference at the end of the nock. The other two digits clear it.
function checkCarry(t){
  const hand=nodes.ReleaseDigits_Rose_ivory,point=V()
  const inverse=GreyArrow.matrixWorld.clone().invert(),stride=hand.geometry.attributes.position.count/5
  const gaps=Array(5).fill(Infinity)
  for(let i=0;i<5*stride;i++){
    hand.getVertexPosition(i,point).applyMatrix4(hand.matrixWorld).applyMatrix4(inverse).multiplyScalar(100)
    const gap=Math.hypot(point.x,point.y,Math.min(0,point.z))-.28
    const finger=Math.floor(i/stride)
    gaps[finger]=Math.min(gaps[finger],gap)
  }
  extreme('Free digit clearance',Math.min(gaps[2],gaps[3]),t)
  extreme('Pad compression',-Math.min(...gaps),t,true)
  extreme('Index gap',gaps[0],t,true)
}
const limits=new Map()
function extreme(name,value,t,max=false){
  const prev=limits.get(name)
  if(!prev||(max?value>prev.value:value<prev.value))limits.set(name,{value,t})
}
function segment(a,b){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,scale=1/(x*x+y*y+z*z)
  const distance=p=>{
    const u=p.x-a.x,v=p.y-a.y,w=p.z-a.z
    const t=Math.min(1,Math.max(0,(u*x+v*y+w*z)*scale))
    return (u-t*x)**2+(v-t*y)**2+(w-t*z)**2
  }
  const ray=new Ray(a,b.clone().sub(a).normalize()),hit=V()
  distance.intersects=(u,v,w)=>ray.intersectTriangle(u,v,w,false,hit)&&a.distanceToSquared(hit)*scale<=1
  return distance
}
const sampled=scene.children.filter(m=>m.isSkinnedMesh&&/^(Face_|Neckline_|Locks_|Kyudo_|Sash_|Kosode_|Yugake|Shoulders_|Umanori_Snow|Bowhand_|Cuffs_)/.test(m.name))
const pts=Array.from({length:Math.max(...sampled.map(m=>m.geometry.attributes.position.count))},()=>V())
function clearance(t,nock){
  const lines=[nodes.LowerTip,nodes.UpperTip].map(o=>segment(nock,cm(o)))
  const path=segment(cm(GreyArrow),cm(GreyArrow,V(0,0,arrowLength)))
  for(const m of sampled){
    const region=m.name.split('_')[0],attr=m.geometry.attributes.position
    let ds=Infinity,da=Infinity,braid=Infinity,nose=Infinity
    for(let i=0;i<attr.count;i++){
      const p=m.getVertexPosition(i,pts[i]).applyMatrix4(m.matrixWorld).multiplyScalar(100)
      const d=Math.min(lines[0](p),lines[1](p))
      ds=Math.min(ds,d);da=Math.min(da,path(p))
      if(region==='Locks'&&attr.getY(i)<1.47&&attr.getZ(i)<-.09)braid=Math.min(braid,d)
      if(region==='Face'&&attr.getZ(i)>.079&&Math.abs(attr.getX(i))<.01&&attr.getY(i)<1.55)nose=Math.min(nose,d)
    }
    if(Number.isFinite(nose))extreme('String to nose',Math.sqrt(nose),t)
    if(Number.isFinite(braid))extreme('String to braid',Math.sqrt(braid),t)
    extreme('String to '+region,Math.sqrt(ds),t)
    extreme('Shaft to '+region,Math.sqrt(da),t)
    const indices=m.geometry.index.array
    for(let i=0;i<indices.length;i+=3){
      const a=pts[indices[i]],b=pts[indices[i+1]],c=pts[indices[i+2]]
      if(lines[0].intersects(a,b,c)||lines[1].intersects(a,b,c)||path.intersects(a,b,c))
        assert.fail('String or arrow intersects '+m.name+' at '+t)
    }
  }
}
for(const clip of animations){
  const active=mixer.clipAction(clip).play()
  const special=clip.name==='Feather'
  // Compare the exported keyframes directly. Looping a sampler at duration
  // alone would mask a bad last frame by evaluating frame zero again.
  for(const track of clip.tracks){
    const n=track.getValueSize(),a=track.values
    for(let j=0;j<n;j++)assert(Math.abs(a[j]-a[a.length-n+j])<1e-4,track.name+' loop')
  }
  previous.clear()
  const freq=96
  for(let i=0;i<clip.duration*freq;i++){
    const t=i/freq
    sample(t)
    for(const bone of bones){
      const q=bone.getWorldQuaternion(new Quaternion())
      assert(q.toArray().every(Number.isFinite))
      if(previous.has(bone))extreme('Frame rotation',q.angleTo(previous.get(bone))*180/Math.PI,t,true)
      previous.set(bone,q)
    }
    const nock=cm(nodes.UpperString,V(0,100,0))
    extreme('String gap',nock.distanceTo(cm(nodes.LowerString,V(0,100,0))),t,true)
    extreme('Grip drift',cm(left_hand,grip).distanceTo(cm(Qixue)),t,true)
    const pull=nodes.LimbUpper_Ebony.morphTargetInfluences[0]
    extreme('Notch error',nock.distanceTo(cm(Qixue,notch(pull))),t,true)
    for(const [s,id] of [[-1,'Lower'],[1,'Upper']]){
      const p=cm(nodes[id+'Tip'])
      extreme('String length',Math.abs(p.distanceTo(nock)-(span-s*rest)),t,true)
      extreme('Tip slip',p.distanceTo(cm(nodes[id+'String'])),t,true)
      extreme('Fold error',p.distanceTo(cm(Qixue,tip(s,pull))),t,true)
    }
    if(special){
      if(i===0)checkGrip()
      if(i===412||i===1070){
        const p=cm(GreyArrow,V(0,0,arrowLength)).multiplyScalar(.01)
        assert(Quiver.worldToLocal(p).y>.02,'point must clear rim before turning')
      }
      if(i===116||i===167||i===217)checkPad([116,167,217].indexOf(i),t)
      if(t>1.01&&t<3.91)assert(nodes.Face_Tea_light.morphTargetInfluences[0]>.996)
      if(t>7.5&&t<8.2)assert(pull>.999)
      if(t<5.99||t>10.12)assert(pull===0)
      if(t>8.22&&t<10)assert(pull<=previous.get('pull')+.0001,'uncontrolled release')
      previous.set('pull',pull)
    }else assert.equal(pull,0)
    if(pull>.0001){
      extreme('Nock slip',nock.distanceTo(cm(GreyArrow)),t,true)
      extreme('Rest height',Math.abs(cm(GreyArrow,V(0,0,arrowLength)).y-nock.y),t,true)
    }
    if(special&&t>=2.97&&t<=12.01)extreme('Pinch error',cm(right_hand,hook).distanceTo(cm(GreyArrow)),t,true)
    if(!special||t<2.94||t>12.07)extreme('Quiver drift',cm(Quiver,seated(2).base).distanceTo(cm(GreyArrow)),t,true)
    for(const side of ['left','right']){
      const wrist=nodes[side+'_hand'],d=cm(wrist).sub(cm(nodes[side+'_elbow']))
      const v=V(0,-1,0).applyQuaternion(wrist.getWorldQuaternion(new Quaternion()))
      extreme(side+' wrist bend',d.angleTo(v)*180/Math.PI,t,true)
      const sole=cm(nodes[side+'_foot'],V(0,-9.3,0))
      extreme('Sole lift',Math.abs(sole.y),t,true)
    }
    if(i%4===0){
      const p=V()
      for(const [j] of contacts){
        soles.getVertexPosition(j,p).applyMatrix4(soles.matrixWorld)
        extreme('Sole lift',Math.abs(p.y*100),t,true)
      }
      clearance(t,nock)
      if(special&&t>=2.97&&t<=12.01)checkCarry(t)
    }
  }
  active.stop()
}
for(const [name,{value,t}] of limits)console.log(name.padEnd(24),value.toFixed(4),'at',t.toFixed(3))
for(const name of ['String gap','Grip drift','Notch error','String length','Tip slip','Fold error','Quiver drift','Sole lift','Nock slip','Rest height']){
  assert(limits.get(name).value<.01,name+' exceeds 0.1 mm')
}
assert(limits.get('Pinch error').value<.04)
assert(limits.get('Free digit clearance').value>.2)
assert(limits.get('Pad compression').value<.125)
assert(limits.get('Index gap').value<.2)
assert(limits.get('Frame rotation').value<4)
for(const side of ['left','right'])assert(limits.get(side+' wrist bend').value<53)
for(const name of ['nose','Face','Locks','braid','Kosode','Sash','Kyudo','YugakeGuard'])assert(limits.get('String to '+name).value>2,name)
for(const [name,{value}] of limits)if(/ to /.test(name))assert(value>1.5,name+' too close')

// V02, relaxed at t=0. Compare garment sections with the projected shoulder,
// excluding arms, hair and gear. Measurements use the exported, skinned mesh.
function checkProfile(){
  mixer.clipAction(animations[0]).play()
  sample(0)
  const p=V(),neck=[],chest=[]
  let top=-Infinity,sole=Infinity,chin=Infinity,seam=-Infinity
  for(const o of scene.children){
    const part=o.name.split('_')[0]
    if(!o.isSkinnedMesh||!['Boots','Crown','Locks','Face','Neckline','Kosode','Sash','Kyudo'].includes(part))continue
    if(part==='Sash')o.morphTargetInfluences.fill(0)
    for(let i=0;i<o.geometry.attributes.position.count;i++){
      const {x,y,z}=o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).multiplyScalar(100)
      if(part==='Crown'||part==='Locks')top=Math.max(top,y)
      else if(part==='Boots')sole=Math.min(sole,y)
      else if(part==='Face')chin=Math.min(chin,y)
      else{
        if(part==='Sash'&&x< -5)seam=Math.max(seam,y)
        if(part==='Neckline'&&y>140)neck.push({y,z})
        if(Math.abs(y-126.25)<.4)chest.push(z)
      }
    }
  }
  const nape=h=>Math.min(...neck.filter(p=>Math.abs(p.y-seam-h)<.22).map(p=>p.z))
  const height=top-sole,depth=Math.max(...chest)-Math.min(...chest)
  const back=cm(nodes.right_arm).z-Math.min(...chest)
  console.log('V02 profile (cm)',{height,head:top-chin,gap:chin-seam,depth,back})
  assert(Math.abs(height/(top-chin)-7.6)<.25,'head proportion')
  assert(Math.abs(chin-seam-3.9)<.55,'chin to shoulder')
  assert(Math.abs(nape(5)-nape(0)-.8)<.46&&Math.abs(nape(5)-nape(2.5))<.36,'nape')
  assert(Math.abs(depth/height-.13)<.007&&Math.abs(back-6.4)<.8,'dressed chest profile')
}
checkProfile()
