// Reuse the project's 3D toolchain. Build and verify locally, with no CDN or service.
import fs from 'node:fs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {Scene,AnimationClip} from 'three'
import {buildSync} from 'esbuild'
import verify from 'gltf-validator'
import {gzipSync} from 'node:zlib'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {scene,paint,bones,assemble} from './mesh.mjs'
import {portrait} from './portrait.mjs'
import {costume} from './costume.mjs'
import {field} from './field.mjs'
import {bake} from './motion.mjs'
import {equipment} from './equipment.mjs'
import {hands} from './hands.mjs'
import {saveSculta} from './sculta.mjs'
process.chdir(import.meta.dirname)
portrait()
costume()
hands()
equipment()
assemble()
saveSculta()
const animations=bake(scene)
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
const stats={triangles,vertices,skinned,joints:bones.length,draws,animations:animations.map(a=>a.name)}
console.log(stats)
// No DOM or canvas conversion. UV coordinates already use glTF's upper-left origin.
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const out=new Scene()
out.name=scene.name
out.add(...scene.children.slice())
out.updateMatrixWorld(true)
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
      const data=await sharp(file).toColourspace('srgb').jpeg({quality:97,chromaSubsampling:'4:4:4'}).toBuffer()
      const bufferView=await w.processBufferViewImage(new Blob([data]))
      index=images.push({bufferView,mimeType:'image/jpeg',name})-1
      maps.push({source:index})
    }
    def.pbrMetallicRoughness.baseColorTexture={index}
  }
}))
const bytes=new Uint8Array(await exporter.parseAsync(out,{binary:true,trs:true,animations:animations.map(a=>new AnimationClip(a.name,a.duration,a.tracks))}))
const {issues}=await verify.validateBytes(bytes,{uri:'Mifuyu.glb',maxIssues:1000})
console.log(bytes.length,issues.numErrors+' errors, '+issues.numWarnings+' warnings',Array.from(new Set(issues.messages.map(m=>m.code))))
if(issues.numErrors+issues.numWarnings){
  console.log(issues.messages.filter(m=>m.severity<2).slice(0,3))
  assert.equal(issues.numErrors+issues.numWarnings,0)
}
const glb=Buffer.from(bytes.buffer)
const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
assert.equal(json.skins.length,1)
assert.equal(json.skins[0].joints.length,bones.length)

assert.deepEqual(json.animations.map(a=>a.name),['Idle','Feather'])
assert(json.images.every(img=>img.bufferView!==undefined&&!img.uri)&&json.buffers.every(buf=>!buf.uri))
fs.writeFileSync('Mifuyu.glb',bytes)
// Keep embedded Three.js shader sources escaped in the single-file viewer.
const bundle=buildSync({entryPoints:['stage.js'],bundle:true,write:false,minify:true,
  supported:{'template-literal':false},legalComments:'none'})
const html=fs.readFileSync('stage.html','utf8').replace('/* THREE LICENSE */',()=>'/*'+fs.readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')+'*/')
  .replace('/* STUDIO */',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('GLB_DATA',()=>gzipSync(bytes,{level:4}).toString('base64'))
fs.writeFileSync('viewer.html',html)
// Use the original r169 scene after export so the game's ObjectLoader reads its own revision.
scene.add(...out.children.slice())
await field(scene,paint)
