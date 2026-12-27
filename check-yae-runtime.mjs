// CI uses exact shipped GLBs, not .blend, reference artwork or offline films.
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {modelFile,shippedFiles,tierFor} from './dist/character-assets.js'
const get=p=>readFileSync(new URL(p,import.meta.url)),receipt=JSON.parse(get('./design/qa/yae-runtime.json'))
assert.equal(receipt.schema,1);assert.equal(receipt.character,'yae')
assert.deepEqual(['0','1','2'].map(tierFor),['lite','lite','full'])
const names=['TwoKnocks','Idle','Quiet','Walk','Run','Crush','Sweep','Rise','Lift','Recover','Carry','Walk Free','Run Free']
const intervals=receipt.takes;assert.deepEqual(intervals.map(a=>a[0]),names)
assert.equal(intervals.reduce((n,[,a,b])=>n+b-a+1,0),1807)
assert.equal(intervals.reduce((n,[,a,b])=>n+(b-a)*8+1,0),14365)
assert.equal(receipt.actualThreePlaybackPoses,14365)
const frames=receipt.targetedWholeBodyFrameList
assert.equal(frames.length,507);assert.equal(new Set(frames).size,frames.length)
assert(names.every((n,i)=>frames.includes(intervals[i][1])&&frames.includes(intervals[i][2])))
for(const f of [25,39,52,735.125,1024.375,1046.5,1462.375,1992.875])assert(frames.includes(f),String(f))
const strict=receipt.highStrictRearCloth
assert.deepEqual(strict.tested,['Train | Evening','Train | Cochineal']);assert.deepEqual(strict.areas,['quiet','running','raised'])
assert.equal(strict.poses,14365);assert.equal(strict.trianglesPerFinish,4733);assert.equal(strict.properInteriorCrossingFrames,0)
const sums=receipt.targetedRegression;assert.equal(sums.poses,296);assert.deepEqual(sums.original.properFramesByArea,{quiet:74,running:75,raised:1});assert.deepEqual(sums.final.properFramesByArea,{quiet:0,running:0,raised:0})
const counts={}
for(const [tier,key]of [['lite','web'],['full','portrait']]){
 const z=receipt.tiers[key],file=modelFile('yae',tier),shipped=shippedFiles('yae',tier)
 assert.equal(z.file,file);assert.deepEqual(shipped,tier==='lite'?['Yae-Web.glb']:['Yae.glb.gz.1','Yae.glb.gz.2'])
 const parts=shipped.map(n=>get('./dist/art/cast/'+n));assert(parts.every(b=>b.length>0&&b.length<=25*1024**2))
 const bytes=parts.length===1?parts[0]:gunzipSync(Buffer.concat(parts)),sha=createHash('sha256').update(bytes).digest('hex')
 assert.equal(sha,z.sha256,file+' does not match tested content');assert.equal(bytes.length,z.bytes);assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length)
 const source=new URL('./design/characters/yae/portrait/'+file,import.meta.url)
 if(existsSync(source))assert.deepEqual(readFileSync(source),bytes,'shipped file differs from approved reduced asset')
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12))),prims=doc.meshes.flatMap(m=>m.primitives)
 assert.equal(doc.skins.length,1);assert.equal(new Set(doc.skins[0].joints).size,55)
 assert.equal(z.bones,55);assert.equal(doc.images.length,8);assert(doc.images.every(i=>i.bufferView!==undefined&&!i.uri));assert(doc.buffers.length===1&&!doc.buffers[0].uri)
 assert.deepEqual(doc.animations.map(a=>a.name),names)
 const bones=doc.animations.flatMap(a=>a.channels).filter(c=>c.target.path!=='weights').length
 assert.equal(bones,958);assert.equal(bones,z.boneAnimationChannels)
 const morph=doc.animations.flatMap(a=>a.channels).filter(c=>c.target.path==='weights').length;assert.equal(morph,z.morphAnimationChannels)
 assert.equal(new Set(doc.meshes.flatMap(m=>m.extras?.targetNames||[])).size,29);assert.equal(z.uniqueMorphs,29)
 assert.equal(prims.length,z.primitives);const tris=prims.reduce((n,p)=>n+doc.accessors[p.indices].count/3,0),verts=prims.reduce((n,p)=>n+doc.accessors[p.attributes.POSITION].count,0)
 assert.equal(tris,z.triangles);assert.equal(verts,z.vertices);assert.equal(tris,tier==='lite'?29076:388040)
 assert.equal(z.testedWholeBodyPoses,frames.length);assert.equal(z.wholeBodyPairGroups,91);assert.equal(z.intersectionCount,0)
 assert.equal(z.blenderImport.sha256,sha);assert.equal(z.blenderImport.poseSamples,frames.length);assert.equal(z.blenderImport.vertices,verts);assert(z.blenderImport.maxMm>=0&&z.blenderImport.maxMm<.02)
 counts[tier]={file,bytes:bytes.length,triangles:tris,vertices:verts,bones:z.bones,boneChannels:bones,boundMorphs:morph}
}
console.log('Yae shipping receipt:',JSON.stringify(counts),'13 clips, three restored pleats, both actual runtime tiers.')
