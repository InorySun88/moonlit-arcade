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
import {build} from './fujino.mjs'
import {AnimationMixer,Vector3} from '../../../../dist/vendor/three.js'
process.chdir(import.meta.dirname)
const {scene,paint,bones,baseline,animations}=build()
let triangles=0,vertices=0,draws=0,skinned=0
scene.traverse(m=>{
  m.pivot=null // Three r169 scene nodes predate r187 pivot support.
  if(!m.isMesh)return
  const g=m.geometry,N=g.attributes.position.count
  draws++;vertices+=N;triangles+=g.index.count/3
  for(const [name,a] of Object.entries(g.attributes))assert(a.count===N&&a.array.every(Number.isFinite),m.name+' '+name)
  for(const a of Object.values(g.morphAttributes).flat())assert(a.count===N&&a.array.every(Number.isFinite),m.name+' morph')
  assert(g.index.array.every(i=>i<N),m.name+' index')
  if(m.name.startsWith('Heeled_boots_')){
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
// Sample the actual interpolated 5-second clips at 60 Hz. Keep the forward quillon
// facing +Z, the grip fixed in the right palm, and the lowest blade point on the floor.
const weapon=scene.getObjectByName('Lionheart'),blade=weapon.getObjectByName('Greatsword_Knight_engraving')
const mixer=new AnimationMixer(scene),p=new Vector3(),position=new Vector3()
blade.geometry.computeBoundingBox()
assert.equal(weapon.parent.name,'right hand')
for(const [i,clip] of animations.entries()){
  const action=mixer.clipAction(clip).play()
  for(let k=0;k<=300;k++){
    mixer.setTime(k/60)
    if(i===0){
      assert(weapon.getWorldPosition(p).distanceTo(position.set(-.448,1.29,.265))<1e-5,'grip drift')
      assert(weapon.localToWorld(p.set(0,blade.geometry.boundingBox.min.y,0)).distanceTo(position.set(-.448,0,.265))<1e-5,'blade tip')
      assert(weapon.localToWorld(p.set(-1,0,0)).distanceTo(position.set(-.448,1.29,1.265))<1e-5,'guard yaw')
    }else assert.equal(weapon.scale.lengthSq(),0)
  }
  action.stop()
}
scene.updateMatrixWorld(true)
const stats={baseline,triangles,vertices,skinned,joints:bones.length,draws,animations:animations.map(a=>a.name)}
console.log(stats)
// No DOM or canvas conversion. UV coordinates already use glTF's upper-left origin.
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const out=new Scene()
out.name=scene.name
out.add(...scene.children.slice())
out.updateMatrixWorld(true)
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'fujino-'))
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
      const file=(['hair','face','brocade'].includes(name)?'':'../studies/')+name+'.png'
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
const {issues}=await verify.validateBytes(bytes,{uri:'Fujino.glb',maxIssues:1000})
console.log(bytes.length,issues.numErrors+' errors, '+issues.numWarnings+' warnings',Array.from(new Set(issues.messages.map(m=>m.code))))
if(issues.numErrors+issues.numWarnings){
  console.log(issues.messages.filter(m=>m.severity<2).slice(0,3))
  assert.equal(issues.numErrors+issues.numWarnings,0)
}
const glb=Buffer.from(bytes.buffer)
const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
assert.equal(json.skins.length,1)
assert.equal(json.skins[0].joints.length,bones.length)
assert.deepEqual(json.animations.map(a=>a.name),['Lion Oath','Unarmed'])
assert(json.images.every(img=>img.bufferView!==undefined&&!img.uri)&&json.buffers.every(buf=>!buf.uri))
fs.writeFileSync('Fujino.glb',bytes)
// Keep embedded Three.js shader sources escaped in the single-file viewer.
const bundle=buildSync({entryPoints:['stage.js'],bundle:true,write:false,minify:true,
  supported:{'template-literal':false},legalComments:'none'})
const html=fs.readFileSync('stage.html','utf8').replace('/* THREE LICENSE */',()=>'/*'+fs.readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')+'*/')
  .replace('/* STUDIO */',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('GLB_DATA',()=>gzipSync(bytes,{level:4}).toString('base64'))
fs.writeFileSync('viewer.html',html)
