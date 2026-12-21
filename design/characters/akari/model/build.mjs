import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {Scene,AnimationClip} from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import verify from 'gltf-validator'
import {buildSync} from 'esbuild'
import sharp from 'sharp'
import {build} from './akari.mjs'
import {inspect} from './inspect.mjs'
process.chdir(import.meta.dirname)
const model=build()
const {scene,animations,paint,R}=model
const stats=inspect(model)
const target=new Scene()
target.name=scene.name
scene.traverse(n=>{n.pivot=null}) // vendor r169 predates r187 pivot support
target.add(...scene.children.slice())
target.updateMatrixWorld(true)
// Export through the same shared-skin and embedded-image pipeline as Fujino.
globalThis.FileReader=class{
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const exporter=new GLTFExporter().register(w=>({
  writeNode(o,d){
    if(!o.isSkinnedMesh||w.skins.length<2)return
    assert(o.skeleton===w.skins[0].skeleton && o.bindMatrix.equals(w.skins[0].bindMatrix))
    assert.equal(w.skins.pop(),o)
    d.skin=0
  },
  async writeMaterialAsync(m,d){
    const name=paint.get(m)
    if(!name)return
    const images=w.json.images??=[],textures=w.json.textures??=[]
    let index=images.findIndex(v=>v.name===name)
    if(index<0){
      const file=(name.includes('-')?'../studies/':'')+name+'.png'
      const pixels=await sharp(file).toColourspace('srgb').jpeg({quality:96,chromaSubsampling:'4:4:4'}).toBuffer()
      const bufferView=await w.processBufferViewImage(new Blob([pixels]))
      index=images.push({name,bufferView,mimeType:'image/jpeg'})-1
      textures.push({source:index})
    }
    d.pbrMetallicRoughness.baseColorTexture={index}
  }
}))
const glb=Buffer.from(await exporter.parseAsync(target,{binary:true,trs:true,
  animations:animations.map(a=>new AnimationClip(a.name,a.duration,a.tracks))}))
const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
assert.equal(json.meshes.filter(m=>m.extras?.targetNames?.[0]==='Relaxed').length,4)
assert.equal(json.meshes.filter(m=>m.extras?.targetNames?.[0]==='Blink').length,2)
assert.equal(json.skins.length,1)
assert.equal(json.skins[0].joints.length,R.bones.length)
assert.deepEqual(json.animations.map(a=>a.name),['Idle','Butterfly'])
assert(json.images.every(im=>im.bufferView!==undefined&&!im.uri)&&json.buffers.every(b=>!b.uri))
const {issues}=await verify.validateBytes(glb,{uri:'Akari.glb',maxIssues:150})
console.log('GLB',glb.length, 'textures',json.images.length,'Khronos',issues.numErrors,'errors,',issues.numWarnings,'warnings,',issues.numInfos,'infos',Array.from(new Set(issues.messages.map(m=>m.code))))
if(issues.numErrors+issues.numWarnings)console.log(issues.messages.filter(m=>m.severity<=1).slice(0,4))
assert.equal(issues.numErrors+issues.numWarnings,0)
writeFileSync('Akari.glb',glb)
const bundle=buildSync({entryPoints:['stage.js'],bundle:true,write:false,minify:true,
  supported:{'template-literal':false},legalComments:'none'}).outputFiles[0].text
const html=readFileSync('stage.html','utf8')
  .replace('/* THREE LICENSE */',()=>'/*'+readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')+'*/')
  .replace('/* STUDIO */',()=>bundle.replaceAll('</script','<\\/script'))
  .replace('GLB_DATA',()=>gzipSync(glb,{level:5}).toString('base64'))
writeFileSync('viewer.html',html)
writeFileSync('checks.json',JSON.stringify({...stats,textures:json.images.length,
  gltfValidator:{version:verify.version(),errors:issues.numErrors,warnings:issues.numWarnings,infos:issues.numInfos,codes:[...new Set(issues.messages.map(m=>m.code))]}},null,2)+'\n')
