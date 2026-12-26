// Real approved GLB geometry and actions; only bitmap decode is stubbed for Node.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from './dist/vendor/three.js'
import * as B from './dist/character-model.js'
const base=new URL('./dist/art/cast/',import.meta.url)
globalThis.self??=globalThis
const native=fetch, gets=[],images=[]
let fail=new Set(),holdImages=null,holdFetch=null
const jpeg=async b=>{const v=new Uint8Array(await b.slice(0,2).arrayBuffer());assert(v[0]===255&&v[1]===216||v[0]===137&&v[1]===80||v[0]===82&&v[1]===73);const i={width:1,height:1,closed:0,close(){assert.equal(++this.closed,1)}};images.push(i);if(holdImages)await holdImages;return i}
globalThis.createImageBitmap=jpeg
globalThis.fetch=async(input,opt)=>{
 const u=new URL(input.href??input.url??input,import.meta.url)
 if(u.protocol==='blob:')return native(input,opt)
 assert(u.pathname.includes('/art/cast/'));const n=u.pathname.split('/').at(-1);gets.push(n)
 if(holdFetch?.name===n)await holdFetch.gate
 if(fail.has(n))return new Response('',{status:404})
 return new Response(await readFile(new URL(n,base)))
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms)), until=async f=>{const end=Date.now()+30000;while(!f()){if(Date.now()>end)throw Error('timeout');await sleep(10)}}
const actor=(m,label,raw=false)=>{const host=new T.Group();const skin=m.characterModel('lord_2',host,()=>{},mat=>{mat.userData.actor=label;mat.onBeforeCompile=shader=>{shader.own=label}},raw?(...args)=>m.readCharacterModel(...args):undefined);return {host,skin,label}}
const meshes=a=>{const out=[];a.skin.scene.traverse(o=>{if(o.isSkinnedMesh)out.push(o)});return out}
const bones=a=>{const out=[];a.skin.scene.traverse(o=>{if(o.isBone)out.push(o)});return out}
const pose=a=>{a.host.updateMatrixWorld(true);return [...bones(a).map(o=>[o.name,...o.matrixWorld.elements]),...meshes(a).map(o=>[o.name,...o.morphTargetInfluences||[],...(o.boundingSphere?[...o.boundingSphere.center.toArray(),o.boundingSphere.radius]:[])])]}
const values=a=>JSON.stringify(pose(a))
function match(x,y){const a=pose(x),b=pose(y);assert.equal(a.length,b.length);for(const [i,v] of a.entries()){assert.equal(v.length,b[i].length);for(const [k,n] of v.entries()){if(typeof n==='number')assert(Math.abs(n-b[i][k])<1e-8,x.label+' '+i+' '+k+' '+n+' '+b[i][k]);else assert.equal(n,b[i][k])}}}
function shared(x,y){
 const a=meshes(x),b=meshes(y);assert.equal(a.length,b.length);assert(a.length>0)
 for(const [i,p] of a.entries()){
  const q=b[i];assert.equal(p.name,q.name);assert.equal(p.geometry,q.geometry)
  assert.notEqual(p.material,q.material);assert.equal(p.material.userData.actor,x.label);assert.equal(q.material.userData.actor,y.label)
  const s={},t={};p.material.onBeforeCompile(s);q.material.onBeforeCompile(t);assert.equal(s.own,x.label);assert.equal(t.own,y.label)
  assert.notEqual(p.skeleton,q.skeleton);assert.notEqual(p.skeleton.boneMatrices,q.skeleton.boneMatrices)
  assert(p.skeleton.bones.length>0);assert.equal(p.skeleton.bones.length,q.skeleton.bones.length);assert.notEqual(p.skeleton.bones[0],q.skeleton.bones[0])
  if(p.morphTargetInfluences)assert.notEqual(p.morphTargetInfluences,q.morphTargetInfluences)
  for(const k of Object.keys(p.material))if(p.material[k]?.isTexture)assert.equal(p.material[k],q.material[k])
 }
}
function counts(a){
 const geos=new Set(),tex=new Set(),mats=new Set(),skins=new Set()
 for(const o of meshes(a)){geos.add(o.geometry);skins.add(o.skeleton);mats.add(o.material);for(const v of Object.values(o.material))if(v?.isTexture)tex.add(v)}
 const ret={count:{geos:geos.size,tex:tex.size,mats:mats.size,skins:skins.size},disposed:{geos:0,tex:0,mats:0,skins:0},images:[...tex].map(t=>t.image)}
 for(const [k,set] of Object.entries({geos,tex,mats,skins}))for(const o of set){if(o.addEventListener)o.addEventListener('dispose',()=>ret.disposed[k]++);else {const drop=o.dispose;o.dispose=function(){ret.disposed[k]++;return drop.call(this)}}}
 return ret
}
const stop=a=>{a.skin.stop();assert.equal(a.host.children.length,0)}
const json=await readFile(new URL('Bishop-Field.glb',base));const manifest=JSON.parse(json.subarray(20,20+json.readUInt32LE(12))),names=manifest.animations.map(a=>a.name),imageCount=manifest.images.length
for(const quality of [1,2]){
 B.setModelQuality(quality)
 const a=actor(B,'baseline',true),x=actor(B,'field'),y=actor(B,'battle')
 assert(await a.skin.start());assert(await x.skin.start())
 const mark=gets.length,decoded=images.length
 x.skin.sample('Invitation',2,.71);assert(await y.skin.start());assert.equal(gets.length,mark);assert.equal(images.length,decoded)
 const c=counts(x),d=counts(y);shared(x,y)
 const drawOrder=u=>{const m=meshes(u),mats=[...new Set(m.map(o=>o.material))];return [m.sort((a,b)=>a.id-b.id).map(o=>o.name),mats.sort((a,b)=>a.id-b.id).map(o=>o.name)]}
 assert.deepEqual(drawOrder(a),drawOrder(x),"the loader's object and material tie-breaks are preserved")
 assert.deepEqual(drawOrder(a),drawOrder(y),'a second view preserves the same draw order')
 assert(c.count.tex>0&&c.count.skins>0&&c.count.geos>0)
 for(const n of names){assert(a.skin.has(n)&&x.skin.has(n)&&y.skin.has(n),n);for(const at of [0,.13,.49,.91,1]){
  a.skin.sample(n,0,at);y.skin.sample(n,0,at);match(a,y)
  const saved=values(y);x.skin.sample(n,0,1-at);assert.equal(values(y),saved);a.skin.sample(n,0,1-at);match(a,x)
 }}
 // Battle can die/release independently; field retains its live view.
 stop(y);assert.equal(c.disposed.geos,0);assert.equal(c.disposed.tex,0);assert.equal(d.disposed.mats,d.count.mats)
 assert(c.images.every(i=>i.closed===0))
 a.skin.sample('Idle',1,.73);x.skin.sample('Idle',1,.73);match(a,x)
 const renewed=actor(B,'renewed');assert(await renewed.skin.start());assert.equal(gets.length,mark);shared(x,renewed)
 stop(x);assert.equal(c.disposed.geos,0);assert(c.images.every(i=>i.closed===0))
 stop(renewed);assert.equal(c.disposed.geos,c.count.geos);assert.equal(c.disposed.tex,c.count.tex);assert(c.images.every(i=>i.closed===1))
 stop(a)
 const later=actor(B,'later');assert(await later.skin.start());assert.equal(gets.length,mark+1);stop(later)
 console.log('tier PASS',quality,{clips:names.length,samples:names.length*5,resources:c.count,fetchedAgainOnlyAfterLastRelease:true})
}
{
 B.setModelQuality(1);const x=actor(B,'field'),y=actor(B,'battle');const k=gets.length,n=images.length
 assert.deepEqual(await Promise.all([x.skin.start(),y.skin.start()]),[true,true]);shared(x,y);assert.equal(gets.length,k+2)
 assert.equal(images.length,n+2*imageCount);assert.equal(images.slice(n).filter(i=>i.closed===1).length,imageCount)
 stop(x);stop(y);assert.equal(images.slice(n).filter(i=>i.closed===1).length,2*imageCount)
 console.log('concurrent read PASS')
}
{
 B.setModelQuality(2);fail=new Set(['Bishop.glb']);const x=actor(B,'field'),y=actor(B,'battle'),k=gets.length
 assert(await x.skin.start());assert.equal(x.skin.tier,'lite');assert(await y.skin.start());assert.equal(y.skin.tier,'lite')
 assert.deepEqual(gets.slice(k),['Bishop.glb','Bishop-Field.glb','Bishop.glb']);shared(x,y)
 // A rejected Full with healthy active Lite does not discard either view.
 B.setModelQuality(1);B.setModelQuality(2);assert.deepEqual(await Promise.all([x.skin.start(),y.skin.start()]),[false,false]);shared(x,y)
 stop(x);stop(y);fail=new Set(['Bishop.glb','Bishop-Field.glb'])
 const z=actor(B,'both offline');assert.equal(await z.skin.start(),false);assert.equal(z.host.children.length,0);stop(z);fail.clear()
 console.log('fallback and both off PASS')
}
{
 B.setModelQuality(1);const x=actor(B,'field'),y=actor(B,'battle')
 assert(await x.skin.start());assert(await y.skin.start());const lite=counts(x)
 B.setModelQuality(2);assert(await x.skin.start());assert(await y.skin.start());shared(x,y);assert.equal(x.skin.tier,'full');const full=counts(x)
 assert(lite.images.every(i=>i.closed===1));assert.equal(lite.disposed.geos,lite.count.geos)
 B.setModelQuality(1);assert(!x.host.children.length&&!y.host.children.length);assert(await x.skin.start());assert(await y.skin.start());shared(x,y);assert.equal(x.skin.tier,'lite')
 assert(full.images.every(i=>i.closed===1));assert.equal(full.disposed.geos,full.count.geos)
 stop(x);stop(y);console.log('two-view hot switch PASS')
}
{
 B.setModelQuality(1);const x=actor(B,'abort during decode'),n=images.length
 let allow;holdImages=new Promise(r=>allow=r);const pending=x.skin.start();await until(()=>images.length>n);stop(x);holdImages=null;allow();assert.equal(await pending,false)
 assert.equal(x.host.children.length,0);assert.equal(images.slice(n).length,imageCount);assert(images.slice(n).every(i=>i.closed===1))
 const y=actor(B,'retry'),k=gets.length;assert(await y.skin.start());assert.equal(gets.length,k+1);stop(y);console.log('late abort/discard/retry PASS')
}
{
 B.setModelQuality(1);const x=actor(B,'cancel field'),y=actor(B,'keep battle')
 let resolve;holdFetch={name:'Bishop-Field.glb',gate:new Promise(r=>resolve=r)}
 const first=x.skin.start(),second=y.skin.start();stop(x);holdFetch=null;resolve()
 assert.deepEqual(await Promise.all([first,second]),[false,true]);assert.equal(y.skin.tier,'lite');stop(y)
 console.log('independent abort PASS')
}
assert(images.every(i=>i.closed===1));console.log('ALL CPU OWNERSHIP PASS',{downloads:gets.length,fakeImages:images.length})
