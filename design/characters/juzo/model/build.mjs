// Reuse the project's 3D toolchain. Build and verify locally, with no CDN or service.
import fs from 'node:fs'
import path from 'node:path'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {Scene,AnimationClip} from 'three'
import {buildSync} from 'esbuild'
import verify from 'gltf-validator'
import {gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import os from 'node:os'
import assert from 'node:assert/strict'
import {build} from './juzo.mjs'
import {AnimationMixer,Vector3,LoopOnce,Matrix4} from '../../../../dist/vendor/three.js'
process.chdir(import.meta.dirname)
const {scene,paint,bones,animations,prop,arrow,limb,holdPoint,handles,gripDepth,bowSize,drawTime,settleTime,palmSeat,cradleFrame}=build()
let triangles=0,vertices=0,draws=0,skinned=0
scene.traverse(m=>{
  m.pivot=null // Three r169 scene nodes predate r187 pivot support.
  if(!m.isMesh)return
  const g=m.geometry,N=g.attributes.position.count
  draws++;vertices+=N;triangles+=g.index.count/3
  for(const [name,a] of Object.entries(g.attributes))assert(a.count===N&&a.array.every(Number.isFinite),m.name+' '+name)
  for(const a of Object.values(g.morphAttributes).flat())assert(a.count===N&&a.array.every(Number.isFinite),m.name+' morph')
  assert(g.index.array.every(i=>i<N),m.name+' index')
  if(m.name.startsWith('Boots_')){
    g.computeBoundingBox()
    assert(g.boundingBox.min.y>=-1e-6,m.name+' below floor')
  }
  if(!m.isSkinnedMesh)return
  skinned+=N
  const {skinWeight:w,skinIndex:b}=g.attributes
  for(let i=0;i<N;i++){
    let sum=0
    for(let j=4*i;j<4*i+4;j++){
      assert(b.array[j]<bones.length&&w.array[j]>=0,m.name+' joint')
      sum+=w.array[j]
    }
    assert(Math.abs(sum-1)<1e-5,m.name+' weights')
  }
})
// Sample the same tracks that will be exported. Positions below use cm, +Z forwards.
const mixer=new AnimationMixer(scene),point=new Vector3(),inv=new Matrix4()
const sole=scene.getObjectByName('Boots_Worn_sole')
const hands=scene.children.filter(m=>m.isSkinnedMesh&&m.name.startsWith('Hands_')&&m.morphTargetDictionary)
const cloth=scene.getObjectByName('Mantle_Peacock_twill')
assert.equal(hands.length,6)
const fingers=scene.getObjectByName('Hands_Forearm_Grip_R')
const onPalm=new Vector3(0,-.08,0)
const onStock=onPalm.clone().applyQuaternion(cradleFrame()).addScaledVector(palmSeat,.01)
let frames=0,drift=0,contact=0,wrapGap=0,handoff=0,minFloor=Infinity
for(const clip of animations){
  const action=mixer.clipAction(clip).setLoop(LoopOnce).play()
  action.clampWhenFinished=true
  const previous=limb.map(()=>null)
  for(let k=0;k<=Math.round(clip.duration*60);k++){
    const t=k/60,volley=clip.name==='Volley'
    frames++
    mixer.setTime(t);scene.updateMatrixWorld(true)
    for(let i=0;i<sole.geometry.attributes.position.count;i++){
      minFloor=Math.min(minFloor,sole.getVertexPosition(i,point).y)
    }
    const low=clip.name==='Ready'||volley&&t>=drawTime
    const wrapped=clip.name==='Ready'||volley&&t>=settleTime
    if(low){
      assert(Math.abs(prop.position.y-bones[0].position.y-.125)<.06,'rail above or below belt at '+t)
      assert(point.set(0,0,1).applyQuaternion(prop.quaternion).z>.54,'bow cant at '+t)
    }
    for(const [i,{hand}] of limb.entries()){
      if(previous[i])assert(hand.quaternion.angleTo(previous[i])<.31,clip.name+' wrist discontinuity at '+t)
      previous[i]=hand.quaternion.clone()
      if(i?low:wrapped){
        const center=hand.localToWorld(i?holdPoint(limb[i].s).multiplyScalar(.01):onPalm.clone())
        const grip=prop.localToWorld(i?point.set(0,handles[i],gripDepth).multiply(bowSize).multiplyScalar(.01):onStock.clone())
        drift=Math.max(drift,center.distanceTo(grip)*100)
      }
    }
    if(clip.name==='Unarmed'){assert.equal(prop.scale.lengthSq(),0);continue}
    assert.equal(prop.scale.y,1)
    if(clip.name==='Carry'||volley&&t<.6){
      const tip=prop.localToWorld(point.set(0,1.03,.07))
      assert(tip.x<-.55&&tip.y>1.94&&tip.z<-.19,'upper right shoulder')
      const bed=point.set(0,0,1).applyQuaternion(prop.quaternion)
      assert(bed.z<-.94,'bolt must face away from back')
    }
    if(volley&&t>drawTime+1.78)assert.equal(arrow.scale.y,0)
    if(volley&&t>drawTime+1.68&&t<drawTime+1.73)assert(arrow.position.y>1&&arrow.scale.y===1)
    // Sample both handles, the raised end caps, rivets and bracket cores against
    // all hand vertices and a sample of the moving mantle.
    inv.copy(prop.matrixWorld).invert()
    let rearGap=Infinity,thumb=Infinity,pads=Infinity
    for(const m of [...hands,cloth])for(let i=0;i<m.geometry.attributes.position.count;i+=m===cloth?9:1){
      m.getVertexPosition(i,point).applyMatrix4(inv).multiplyScalar(100).divide(bowSize)
      const {x,y,z}=point
      // The thumb closes over one brass rim and the fingers curl around the
      // opposite bevel. Check the animated skin, including the approach.
      if(low&&m===fingers&&y>-40&&y<-11){
        const w=7.30+.06*(-11-y)/41,d=Math.abs(x)
        const wood=Math.max(d-w,Math.abs(z)-4.61,(d+Math.abs(z)-w-4.61+1.35)*Math.SQRT1_2)
        const rim=Math.hypot(d-w+1.09,z-4.61)-.29
        assert(Math.min(wood,rim)>-.02,'finger inside stock at '+t)
        if(x<-5)thumb=Math.min(thumb,rim)
        if(x>7&&z<3.5)pads=Math.min(pads,wood)
      }
      if(Math.abs(x)>2.1||z>-4)continue
      for(const grip of handles){
        const h=Math.abs(y-grip)
        const radial=Math.hypot(x,z-gripDepth)
        const barrel=Math.min(1.63-radial,6.84-h)
        const cap=Math.min(1.84-radial,.78-Math.abs(h-7.13))
        const rivet=.73*(.39-Math.hypot(x,h-7.08,(z-gripDepth+1.78)/.73))
        const bracket=Math.min(1.47-Math.abs(x),1.37-Math.abs(h-7.62),4.38-Math.abs(z+9.1))
        contact=Math.max(contact,barrel,bracket,cap,rivet)
        if(m!==cloth&&grip===handles[0])rearGap=Math.min(rearGap,-barrel,-bracket,-cap,-rivet)
      }
    }
    if(wrapped)wrapGap=Math.max(wrapGap,thumb,pads)
    // The left palm slides down the rear handle until the right takes the load.
    if(volley&&t>=.7&&t<=drawTime)handoff=Math.max(handoff,rearGap)
  }
  action.stop()
}
assert(minFloor>=-1e-5&&minFloor<.001,'boot contact '+minFloor)
assert(drift<.065,'two-handed grip drift '+drift)
assert(wrapGap<.15,'loose right-hand cradle '+wrapGap)
assert(handoff<.2,'lost contact during handoff '+handoff)
assert(contact<.02,'contact beyond soft tissue tolerance '+contact)
console.log('60 Hz:',frames,'samples, max two-hand drift', (drift*10).toFixed(3),'mm, grip overlap',(contact*10).toFixed(2),'mm, right hand gap',(wrapGap*10).toFixed(2),'mm, rear grip gap',(handoff*10).toFixed(2),'mm.')
scene.updateMatrixWorld(true)
const stats={textures:new Set(paint.values()).size,triangles,vertices,skinned,joints:bones.length,draws,animations:animations.map(a=>a.name)}
console.log(stats)
// No DOM or canvas conversion. UV coordinates already use glTF's upper-left origin.
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const out=new Scene()
out.name=scene.name
out.add(...scene.children.slice())
out.updateMatrixWorld(true)
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'juzo-'))
const exporter=new GLTFExporter().register(w=>({
  writeNode(mesh,def){
    if(!mesh.isSkinnedMesh||w.skins.length<2)return
    // These material groups share their skeleton AND their inverse bind matrices.
    assert(mesh.skeleton===w.skins[0].skeleton&&mesh.bindMatrix.equals(w.skins[0].bindMatrix))
    assert.equal(w.skins.pop(),mesh)
    def.skin=0
  },
  async writeMaterialAsync(m,def){
    const name=paint.get(m)
    if(!name)return
    const images=w.json.images??=[],maps=w.json.textures??=[]
    let index=images.findIndex(t=>t.name===name)
    if(index<0){
      const file=(['hair','face','textiles','materials','walnut'].includes(name)?'':'../studies/')+name+'.png'
      const target=path.join(temp,name+'.jpg'),jpg=fs.existsSync('/usr/bin/sips')
      if(jpg)execFileSync('/usr/bin/sips',['-s','format','jpeg','-s','formatOptions','96',file,'--out',target])
      const bufferView=await w.processBufferViewImage(new Blob([fs.readFileSync(jpg?target:file)]))
      if(jpg)fs.unlinkSync(target)
      index=images.push({bufferView,mimeType:jpg?'image/jpeg':'image/png',name})-1
      maps.push({source:index})
    }
    def.pbrMetallicRoughness.baseColorTexture={index}
  }
}))
const bytes=new Uint8Array(await exporter.parseAsync(out,{binary:true,trs:true,animations:animations.map(a=>new AnimationClip(a.name,a.duration,a.tracks))}))
fs.rmdirSync(temp)
const {issues}=await verify.validateBytes(bytes,{uri:'Juzo.glb',maxIssues:1000})
console.log(bytes.length,issues.numErrors+' errors, '+issues.numWarnings+' warnings',Array.from(new Set(issues.messages.map(m=>m.code))))
if(issues.numErrors+issues.numWarnings){
  console.log(issues.messages.filter(m=>m.severity<2).slice(0,3))
  assert.equal(issues.numErrors+issues.numWarnings,0)
}
const glb=Buffer.from(bytes.buffer)
const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
assert.equal(json.skins.length,1)
assert.equal(json.skins[0].joints.length,bones.length)
assert.deepEqual(json.animations.map(a=>a.name),['Carry','Unarmed','Ready','Volley'])
assert(json.images.every(img=>img.bufferView!==undefined&&!img.uri)&&json.buffers.every(buf=>!buf.uri))
fs.writeFileSync('Juzo.glb',bytes)
// Keep embedded Three.js shader sources escaped in the single-file viewer.
const bundle=buildSync({entryPoints:['stage.js'],bundle:true,write:false,minify:true,
  supported:{'template-literal':false},legalComments:'none'})
const html=fs.readFileSync('stage.html','utf8').replace('/* THREE LICENSE */',()=>'/*'+fs.readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')+'*/')
  .replace('/* STUDIO */',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('GLB_DATA',()=>gzipSync(bytes,{level:4}).toString('base64'))
fs.writeFileSync('viewer.html',html)
