import fs from 'node:fs'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {buildSync} from 'esbuild'
import {Scene,AnimationClip} from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import verify from 'gltf-validator'
import {build} from './yayoi.mjs'
import {check} from './check.mjs'

process.chdir(import.meta.dirname)
const {scene,paint,bones,animations}=build()
check(scene,bones,animations)
// Project geometry uses Three r169. Reuse the r187 binary exporter, without a DOM
// or image conversion. UV origin is top left. Each fabric shares its own PNG.
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const out=new Scene()
out.name='Yayoi'
out.add(...scene.children.slice())
out.updateMatrixWorld(true)
out.traverse(o=>{o.pivot=null})
const exporter=new GLTFExporter().register(w=>({
  writeNode(mesh,def){
    if(!mesh.isSkinnedMesh||w.skins.length<2)return
    assert(mesh.skeleton===w.skins[0].skeleton&&mesh.bindMatrix.equals(w.skins[0].bindMatrix))
    assert.equal(w.skins.pop(),mesh);def.skin=0
  },
  async writeMaterialAsync(m,def){
    const name=paint.get(m)
    if(!name)return
    const images=w.json.images??=[],maps=w.json.textures??=[]
    let index=images.findIndex(a=>a.name===name)
    if(index<0){
      const bufferView=await w.processBufferViewImage(new Blob([fs.readFileSync(name+'.png')]))
      index=images.push({name,bufferView,mimeType:'image/png'})-1
      maps.push({source:index})
    }
    def.pbrMetallicRoughness.baseColorTexture={index}
  }
}))
const clips=animations.map(a=>new AnimationClip(a.name,a.duration,a.tracks))
const glb=Buffer.from(await exporter.parseAsync(out,{binary:true,trs:true,animations:clips}))
const data=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
assert.equal(data.skins.length,1)
assert.equal(data.skins[0].joints.length,bones.length)
assert.deepEqual(data.animations.map(a=>a.name),['Idle','Set the Star'])
assert(data.images.every(m=>m.bufferView!==undefined&&!m.uri)&&data.buffers.every(b=>!b.uri))
const {issues}=await verify.validateBytes(glb,{uri:'Yayoi.glb',maxIssues:500})
const {numErrors,numWarnings,numInfos,numHints}=issues
console.log('Yayoi.glb',glb.length,'bytes',data.images.length,'maps',{numErrors,numWarnings,numInfos,numHints})
if(numErrors||numWarnings)console.log(issues.messages.filter(m=>m.severity<2).slice(0,5))
assert.equal(numErrors+numWarnings,0)
fs.writeFileSync('Yayoi.glb',glb)
const code=buildSync({entryPoints:['stage.js'],bundle:true,write:false,minify:true,legalComments:'none',
  supported:{'template-literal':false}}).outputFiles[0].text
const license=fs.readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')
const html=fs.readFileSync('stage.html','utf8').replace('/* STUDIO */',()=>'/*'+license+'*/\n'+code.replaceAll('</script','<\\/script'))
  .replace('GLB_DATA',()=>gzipSync(glb,{level:5}).toString('base64'))
fs.writeFileSync('viewer.html',html)
console.log('Offline viewer',Buffer.byteLength(html),'bytes')
