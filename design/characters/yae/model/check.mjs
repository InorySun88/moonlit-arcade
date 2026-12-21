import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'

process.chdir(import.meta.dirname)
const bytes=readFileSync('Yae.glb')
const report=await validator.validateBytes(new Uint8Array(bytes),{uri:'Yae.glb',maxIssues:1000})
const {numErrors,numWarnings,messages}=report.issues
console.log('Khronos glTF Validator',numErrors,'errors,',numWarnings,'warnings.',[...new Set(messages.map(m=>m.code))])
assert.equal(numErrors+numWarnings,0)
const length=bytes.readUInt32LE(12)
const json=JSON.parse(bytes.toString('utf8',20,20+length))
assert.equal(json.skins.length,1)
assert(json.images.every(t=>t.bufferView!==undefined&&!t.uri))
assert(json.buffers.every(t=>!t.uri))
// Load the actual exported buffers without invoking a browser image decoder.
// The Khronos pass above runs on the intact file, including all image data.
for(const m of json.materials)delete m.pbrMetallicRoughness?.baseColorTexture
delete json.textures;delete json.images
bytes.fill(32,20,20+length)
bytes.write(JSON.stringify(json),20,length,'utf8')
const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const find=name=>{const o=scene.getObjectByName(name);assert(o,name);return o}
const mixer=new T.AnimationMixer(scene),bell=find('EveningBell')
const sides=['right','left'],hands=sides.map(s=>find(s+'_fingers')),boots=sides.map(s=>find(s+'_boot_Leather'))
const V=(...q)=>new T.Vector3(...q),point=V()
const cm=x=>+(x*100).toFixed(3)
function sample(time){
  mixer.setTime(time)
  scene.updateMatrixWorld(true)
  const local=new T.Matrix4().copy(bell.matrixWorld).invert()
  const m=hands.map(hand=>new T.Matrix4().multiplyMatrices(local,hand.matrixWorld))
  const grip=hands.map((hand,i)=>V(i?-.0385:.0385,0,.0605).applyMatrix4(m[i]))
  const boot=boots.map(o=>{
    let y=Infinity,x=Infinity
    for(let i=0;i<o.geometry.attributes.position.count;i++){
      o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld)
      y=Math.min(y,point.y)
      x=Math.min(x,point.x)
    }
    return {y,x}
  })
  let tap=Infinity,rest=Infinity,cap=0
  const fingers=hands.map((hand,k)=>{
    const radial=[1,1,1,1,1,1]
    const p=hand.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      hand.getVertexPosition(i,point).applyMatrix4(m[k])
      const {x,y,z}=point,r=Math.hypot(x,z),j=i<792?0:1+Math.floor((i-792)/360)
      if(k===1&&y>=1.157&&y<=1.19)cap=Math.max(cap,Math.min(.0502-r,y-1.157,1.19-y))
      if(k===1&&r<=.0474){if(j===4)tap=Math.min(tap,y-1.19);else rest=Math.min(rest,y-1.19)}
      if(y>=.32&&y<1.103)radial[j]=Math.min(radial[j],r-.0205)
    }
    return radial
  })
  return {tap,rest,boot,grip,fingers,cap}
}
assert.deepEqual(animations.map(c=>c.name),['Idle','TwoKnocks'])
assert.equal(hands[1].morphTargetDictionary.Tap,2)
const headParts=['RightAnvil','LeftAnvil','BellShell','BellWindow'].map(find)
const clapper=find('Clapper')
for(const o of headParts)o.geometry.computeBoundingBox()
const headFloor=Math.min(...headParts.map(o=>o.geometry.boundingBox.min.y))
const headEdge=find('LeftAnvil').geometry.boundingBox.max.x
const stats={sole:0,grip:0,finger:0,cap:0,drift:0,lift:0,gap:1,reach:0,train:1,pleats:1,window:1,crouch:1}
const arms=sides.map(s=>find(s+'_arm')),neutral=arms.map(o=>o.position.clone())
// Test the lowest part of the two-layer train, the front pleats against the
// thighs, and the swinging bronze inside the clear part of the window.
function select(name,test){
  const mesh=find(name),p=mesh.geometry.attributes.position,ids=[]
  for(let i=0;i<p.count;i++)if(test(p.getX(i),p.getY(i),p.getZ(i)))ids.push(i)
  assert(ids.length>0)
  return f=>{for(const i of ids)f(mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld))}
}
const train=select('Train_Damask',(_,y)=>y<.34)
const hem=select('Yae_Damask',(x,y,z)=>y<.89&&z>.104&&Math.abs(x)<.18)
const tongue=select('Clapper',(_,y)=>y<-.05)
const axes=sides.map(()=>new T.Line3())
const near=V()
const hits=[]
let previous=false,crossings=0,sign=0
function peak(name,n){stats[name]=Math.max(stats[name],n)}
for(const [i,clip] of animations.entries()){
  const action=mixer.clipAction(clip).play()
  for(const track of clip.tracks){
    const n=track.getValueSize(),p=track.values
    for(let j=0;j<n;j++)assert(Math.abs(p[j]-p[p.length-n+j])<1e-5,track.name+' loop seam')
  }
  for(let k=0;k<=1200;k++){
    const t=k/240,s=sample(t),height=bell.position.y+headFloor
    for(const [j,a] of arms.entries()){
      peak('sole',Math.abs(s.boot[j].y))
      peak('reach',a.position.distanceTo(neutral[j]))
      if(!j||i&&t>=1.5&&t<=2.8){
        peak('grip',Math.hypot(s.grip[j].x,s.grip[j].z))
        assert(s.grip[j].y>.79&&s.grip[j].y<1.085,'wrist outside wood')
        assert(Math.max(...s.fingers[j])<.001,'open digit at '+t)
      }
      peak('finger',-Math.min(...s.fingers[j]))
    }
    if(k%4===0){
      for(const [j,a] of axes.entries()){
        find(sides[j]+'_thigh').getWorldPosition(a.start)
        find(sides[j]+'_shin').getWorldPosition(a.end)
      }
      train(p=>stats.train=Math.min(stats.train,p.y))
      hem(p=>{
        for(const a of axes){
          const d=p.distanceTo(a.closestPointToPoint(p,true,near))-.099
          stats.pleats=Math.min(stats.pleats,d)
          if(i&&t===1.75)stats.crouch=Math.min(stats.crouch,d)
        }
      })
      tongue(p=>{
        const z=p.y-bell.position.y
        stats.window=Math.min(stats.window,.0595-Math.abs(p.x-bell.position.x),z-.0448)
      })
    }
    peak('cap',s.cap)
    stats.gap=Math.min(stats.gap,s.boot[0].x-(bell.position.x+headEdge))
    peak('lift',height)
    if(i===0||t<1.75||t>=2.2)peak('drift',Math.abs(height))
    assert(height>=-1e-6&&Math.abs(bell.position.x+.371)<1e-6&&Math.abs(bell.position.z-.206)<1e-6)
    assert(bell.quaternion.angleTo(new T.Quaternion())<1e-6)
    if(!i||t<=1.1){
      const touching=s.tap<.00032
      if(touching&&!previous)hits.push(+t.toFixed(3))
      previous=touching
      assert(!touching||i)
      assert(Math.abs(s.rest)<.0003,'resting fingers at '+t)
    }
    if(i&&t>2.2&&t<3.2){
      const a=clapper.rotation.z
      if(Math.abs(a)>.005){
        if(sign&&Math.sign(a)!==sign)crossings++
        sign=Math.sign(a)
      }
      if(t<=3.2)assert(find('Face_Freckles').morphTargetInfluences[1]<1e-6)
    }
    if(i&&t===3.6)assert(find('Face_Freckles').morphTargetInfluences[1]>.99)
    if(t===3.3)assert(find('Face_Freckles').morphTargetInfluences[0]>.99)
  }
  action.stop()
}
assert(stats.train>.005&&stats.window>.005&&stats.pleats>0&&stats.crouch>.05)
console.log('240 Hz contacts, 60 Hz cloth and window, cm',Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,cm(v)])),{hits,crossings})
assert.equal(hits.length,2)
assert(crossings===2)
assert(stats.drift<1e-6&&Math.abs(stats.lift-.061)<1e-5)
assert(stats.sole<.00035&&stats.gap>.01)
assert(stats.grip<.0004&&stats.finger<.0004&&stats.cap<.0004)
assert(stats.reach<.055)
