// The Field Post and the temporary assist share this ObjectLoader pack at every quality.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {AnimationMixer,ObjectLoader} from '../../../dist/vendor/three.js'

const bytes=readFileSync(new URL('../../../dist/art/awakening/juzo.bin',import.meta.url))
const pack=JSON.parse(gunzipSync(bytes))
const portrait=pack.materials.find(m=>m.name==='Portrait')
const tex=pack.textures.find(t=>t.uuid===portrait.map)
assert(pack.images.some(i=>i.uuid===tex.image&&i.url.startsWith('data:image/jpeg;base64,')))
// No DOM in Node. Read the actual skeleton, clip bindings and morph buffers.
delete pack.images
delete pack.textures
for(const m of pack.materials)delete m.map
const model=new ObjectLoader().parse(pack),mixer=new AnimationMixer(model)
const face=model.getObjectByName('Face_Portrait_Blink_R'),head=model.getObjectByName('head')
assert.equal(model.name,'Juzo')
assert.deepEqual(model.animations.map(a=>a.name),['Carry','Volley','Unarmed'])
assert.equal(face.skeleton.bones.length,34)
const {position}=face.geometry.attributes,lids=face.geometry.morphAttributes.position
assert.equal(lids.length,2)
for(const [side,lid] of lids.entries()){
  assert.equal(lid.count,position.count)
  let fall=0
  for(let i=0;i<position.count;i++){
    const dy=position.getY(i)-lid.getY(i)
    if(dy<=0)continue
    assert(side?position.getX(i)>0:position.getX(i)<0,'each eyelid must move independently')
    fall=Math.max(fall,dy)
  }
  assert(fall>.006&&fall<.009,'upper eyelid should cross the iris')
}
for(const clip of model.animations){
  mixer.stopAllAction()
  mixer.clipAction(clip).play()
  const volley=clip.name==='Volley'
  mixer.setTime(volley?4.235:.905)
  assert(face.morphTargetInfluences.every(v=>volley?v>.15&&v<.25:v>.95),clip.name+' eye pose')
  if(volley)continue
  mixer.setTime(1.24)
  assert(face.morphTargetInfluences.every(v=>v===0))
  const neutral=head.quaternion.clone()
  mixer.setTime(2.71)
  assert(head.quaternion.angleTo(neutral)>.25,clip.name+' turns to listen')
}
let triangles=0,vertices=0,meshes=0
model.traverse(o=>{
  if(!o.isMesh)return
  meshes++
  triangles+=o.geometry.index.count/3
  vertices+=o.geometry.attributes.position.count
})
console.log({bytes:bytes.length,triangles,vertices,meshes,faceTriangles:face.geometry.index.count/3})
