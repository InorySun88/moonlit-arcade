// Independent continuous (not sampled) bound for every vertex in both eligible clips.
// This test only opens the shipped GLBs; never inspect or require modelling sources.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from './dist/vendor/three.js'
import {juzo} from './dist/juzo.js'
import {setModelQuality,readCharacterModel} from './dist/character-model.js'
import {plazaMeet} from './dist/workshop-story-state.js'
import {stationFrusta} from './dist/juzo-post-frusta.js'
const original=fetch,expected={lite:'e5b8f6a36b7178d7572b182cac28a6864bd52b2f142a57c94715b30bd8dfc85b',full:'602e83469b643ab5a8a413410960551af52cbd5f446333cc5ca4a9880b4c76ef'}
globalThis.self??=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.fetch=(u,opts)=>{const url=new URL(u);if(url.protocol!=='file:')return original(u,opts)
  const r=new Response(fs.readFileSync(url));Object.defineProperty(r,'url',{value:url.href});return Promise.resolve(r)}
const v=new T.Vector3(),w=new T.Vector3(),vlen=a=>Math.hypot(...a)
function bound(scene){
  const reach=new Map(),per=new Map();let count=0,max=0
  scene.traverse(o=>{per.set(o,{travel:o.position.length(),scale:Math.max(...o.scale.toArray().map(Math.abs)),weights:o.morphTargetInfluences?.map(Math.abs)})})
  for(const name of ['Carry','Unarmed'])for(const tr of T.AnimationClip.findByName(scene.animations,name).tracks){
    const b=T.PropertyBinding.parseTrackName(tr.name),node=scene.getObjectByName(b.nodeName),r=per.get(node)
    assert(r&&!b.objectName&&b.propertyIndex===undefined)
    const n=tr.getValueSize();assert([T.InterpolateLinear,T.InterpolateDiscrete].includes(tr.getInterpolation()))
    for(let i=0;i<tr.values.length;i+=n){
      const sample=tr.values.subarray(i,i+n)
      // Linear interpolation never increases the maximum Euclidean norm; take arbitrary
      // rotations rather than assuming a keyframe-only direction for an intermediate pose.
      if(b.propertyName==='position')r.travel=Math.max(r.travel,vlen(sample))
      else if(b.propertyName==='scale')r.scale=Math.max(r.scale,...sample.map(Math.abs))
      else if(b.propertyName==='quaternion')assert(Math.abs(vlen(sample)-1)<.00002)
      else {assert.equal(b.propertyName,'morphTargetInfluences');assert.equal(r.weights.length,n)
        for(let k=0;k<n;k++)r.weights[k]=Math.max(r.weights[k],Math.abs(sample[k]))}
    }
  }
  scene.traverse(o=>{const a=per.get(o),p=reach.get(o.parent)||[0,1]
    reach.set(o,[p[0]+p[1]*a.travel,p[1]*a.scale])})
  scene.traverse(o=>{
    if(!o.isSkinnedMesh)return
    assert.equal(o.parent,scene);assert.deepEqual(o.bindMatrix.elements,new T.Matrix4().elements)
    const g=o.geometry,{position,skinIndex,skinWeight}=g.attributes,morph=g.morphAttributes.position||[]
    assert(!morph.length||g.morphTargetsRelative);const weights=per.get(o).weights
    const linear=o.skeleton.boneInverses.map(m=>new T.Matrix3().setFromMatrix4(m))
    for(let i=0;i<position.count;i++){
      let sum=0,upper=0
      for(let k=0;k<skinWeight.itemSize;k++){
        const wt=skinWeight.getComponent(i,k);assert(wt>=0);if(!wt)continue
        const j=skinIndex.getComponent(i,k),m=o.skeleton.boneInverses[j],b=reach.get(o.skeleton.bones[j])
        assert(m&&b)
        let length=v.fromBufferAttribute(position,i).applyMatrix4(m).length()
        for(let t=0;t<morph.length;t++)if(weights[t])length+=weights[t]*w.fromBufferAttribute(morph[t],i).applyMatrix3(linear[j]).length()
        upper+=wt*(b[0]+b[1]*length);sum+=wt
      }
      assert(Math.abs(sum-1)<.001&&Number.isFinite(upper));max=Math.max(max,upper);count++
    }
  })
  assert(max<8);return [count,+max.toFixed(6)]
}
for(const tier of ['lite','full']){
  const file=tier==='full'?'Juzo.glb':'Juzo-Field.glb',bytes=fs.readFileSync(new URL('./dist/art/cast/'+file,import.meta.url)),same=createHash('sha256').update(bytes).digest('hex')===expected[tier]
  const {scene,animations}=await readCharacterModel('juzo',tier,new AbortController().signal)
  scene.name='Cast juzo '+tier;scene.userData.cast={id:'juzo',tier};scene.animations=animations
  const meshes=[];scene.traverse(o=>{if(o.isMesh){o.frustumCulled=false;meshes.push(o)}})
  const ctrl=stationFrusta(scene)
  await ctrl?.verify()
  // As in the first real draw, don't precompute sort centers until Three does.
  assert.equal(ctrl?.enter(),undefined);scene.updateMatrixWorld(true)
  for(const o of meshes)if(o.isSkinnedMesh)o.computeBoundingSphere()
  const spheres=meshes.map(o=>o.boundingSphere),restore=ctrl?.enter()
  if(!same){assert(!restore,'new export must not silently inherit a prior spatial certificate');continue}
  assert.equal(typeof restore,'function')
  for(const [i,o] of meshes.entries()){assert(o.frustumCulled)
    if(o.isSkinnedMesh){assert(o.boundingSphere.center.equals(spheres[i].center));assert(o.boundingSphere.radius>=8+spheres[i].center.length())}}
  restore();for(const [i,o] of meshes.entries()){assert(!o.frustumCulled);assert.equal(o.boundingSphere,spheres[i])}
  const measured=bound(scene);console.log(file,'skinned vertices and proven metres:',...measured)
  // A same-topology edit changes only a real vertex. No old certificate may match it.
  const pos=meshes.find(o=>o.isSkinnedMesh).geometry.attributes.position;pos.setX(0,pos.getX(0)+.03125)
  const unknown=stationFrusta(scene);await unknown.verify();assert.equal(unknown.enter(),undefined)
  ctrl.retire();assert.equal(ctrl.enter(),undefined)
}

// Drive the actual resident; no renderer or game saves are replaced. Old or
// unproved releases may still render normally and simply don't enter this case.
setModelQuality(1)
const layer=new T.Group(),near=new T.Vector3(),far=new T.Vector3(20,0,0),wall={trigger:near,edge:new T.Vector3(2,0,3),open:false},gunner=juzo(layer,wall)
gunner.update(true,near,1/60,false)
await gunner.prepare();gunner.update(true,near,1/60,false)
const model=layer.getObjectByName('Cast juzo lite')
assert(model&&gunner.loadState==='ready')
if(createHash('sha256').update(fs.readFileSync(new URL('./dist/art/cast/Juzo-Field.glb',import.meta.url))).digest('hex')===expected.lite){
  const can=(at,walk=true)=>gunner.startPostRender(at,()=>walk)
  // No proof setup while the resident is close, even as the real Carry
  // animation changes eye/morph weights. A later distant walk must still
  // validate the original unposed defaults, not today's animated weights.
  const nativeDigest=crypto.subtle.digest.bind(crypto.subtle);let digests=0
  crypto.subtle.digest=(...args)=>{digests++;return nativeDigest(...args)}
  for(let i=0;i<60;i++){gunner.update(true,near,1/60,false);assert.equal(can(near),undefined)}
  await new Promise(r=>setTimeout(r,0));assert.equal(digests,0)
  gunner.update(true,far,1/60,false)
  const leaves=[];model.updateMatrixWorld(true);model.traverse(o=>{if(o.isMesh){if(o.isSkinnedMesh)o.computeBoundingSphere();leaves.push(o)}})
  let restore;const expires=Date.now()+10000
  while(!restore&&Date.now()<expires){restore=can(far);if(!restore)await new Promise(r=>setTimeout(r,5))}
  assert(restore&&leaves.every(o=>o.frustumCulled));assert(digests>0);restore()
  assert(leaves.every(o=>!o.frustumCulled));assert.equal(can(far,false),undefined) // non-ordinary render
  assert.equal(can(near),undefined) // near even though ordinary
  gunner.assist({root:{position:near}},far,.7);assert.equal(can(far),undefined)
  gunner.update(true,far,1/60,false);assert.equal(typeof (restore=can(far)),'function');restore()
  // #625 reuses the same Unarmed actor at the actual central-plaza mark. Neither
  // an old valid certificate nor ordinary exploration can opt this placement in.
  const mark=new T.Vector3(plazaMeet.x,0,plazaMeet.z),approach=mark.clone();approach.x+=19
  gunner.update(true,approach,1/60,false,false,false,true,true,false,mark)
  assert(model.parent.visible&&model.parent.position.equals(mark));assert.equal(can(approach),undefined)
  assert(leaves.every(o=>!o.frustumCulled));gunner.hideForInsert();assert.equal(can(approach),undefined)
  gunner.update(true,far,1/60,false);assert.equal(typeof (restore=can(far)),'function');restore()
  gunner.update(true,new T.Vector3(70,0,0),1/60,false);assert.equal(can(far),undefined)
  assert.equal(gunner.loadState,'idle');assert(!layer.getObjectByName('Cast juzo lite'));crypto.subtle.digest=nativeDigest
}
