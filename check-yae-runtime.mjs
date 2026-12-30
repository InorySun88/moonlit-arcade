// CI uses exact shipped GLBs, not .blend, reference artwork or offline films.
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import * as T from './dist/vendor/three.js'
import {setModelQuality} from './dist/character-model.js'
import {createYinling} from './dist/yinling.js'
import {practiceRoster} from './dist/practice-roster.js'
import {loadTestRules} from './load-test-rules.mjs'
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

// Exercise the actual idle/carry blend, including the open left hand leaving the cap.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const native=fetch
globalThis.fetch=(url,...args)=>url?.protocol==='file:'?new Response(readFileSync(url)):native(url,...args)
loadTestRules(n=>get('./dist/'+n).toString())
const {G}=await import('./dist/rpg.js'),{practice,disciplines}=await import('./dist/practice.js'),{cues}=await import('./dist/duel.js')
const crossed=[]
for(const [quality,tier] of [[1,'lite'],[2,'full']]){
 setModelQuality(quality)
 const hero=createYinling(null),{actor}=await practiceRoster(()=>hero).load('yae')
 actor.show()
 const model=hero.root.getObjectByName('Cast yae '+tier),bell=model.getObjectByName('EveningBell')
 const surfaces=[]
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return
  const {skinIndex,skinWeight}=mesh.geometry.attributes,indices=[]
  for(let i=0;i<skinIndex.count;i++)for(let j=0;j<4;j++){
   if(!skinWeight.getComponent(i,j))continue
   if(/^(left|right)_hand$/.test(mesh.skeleton.bones[skinIndex.getComponent(i,j)].name)){indices.push(i);break}
  }
  if(indices.length)surfaces.push({mesh,indices})
 })
 assert.equal(surfaces.length,2,'Expected skin and fingernails on both hands')
 const dt=1/60,v=new T.Vector3(),local=new T.Matrix4()
 let speed=0,time=0
 for(let frame=0;frame<160;frame++){
  const wish=frame<8||frame>=88?0:1.69
  speed+=(wish-speed)*(1-Math.exp(-13*dt))
  hero.pose(time+=dt,dt,speed,0,0,0,()=>0,wish)
  actor.walk(time,dt,speed)
  hero.root.updateMatrixWorld(true)
  if(frame===70){
   const left=model.getObjectByName('left_hand')
   bell.worldToLocal(left.localToWorld(v.set(-.0385,-.0605,0)))
   assert(Math.hypot(v.x,v.z)<.001&&Math.abs(v.y-1.041)<.001,tier+' left hand missed the carry grip')
  }
  checkHands(frame)
 }
 function checkHands(frame){
  let depth=0
  for(const {mesh,indices} of surfaces){
   local.copy(bell.matrixWorld).invert().multiply(mesh.matrixWorld)
   // Walnut is a 20.5 mm radius cylinder. Allow surface contact and 0.1 mm of tolerance.
   for(const i of indices){
    mesh.getVertexPosition(i,v).applyMatrix4(local)
    if(v.y>.3191&&v.y<1.1053)depth=Math.max(depth,20.5-1000*Math.sqrt(v.x*v.x+v.z*v.z))
   }
  }
  if(depth>.1)crossed.push([tier,frame,depth.toFixed(2)])
 }
 // Start with the palm on the cap, chain all three hammer swings, then
 // interrupt a return to idle. A closed left palm must already be on the shaft.
 const hand=model.getObjectByName('left_hand'),skin=model.getObjectByName('Complexion')
 const close=()=>skin.morphTargetInfluences[skin.morphTargetDictionary['Grip.L']]
 for(const [move,n] of [[null,1],['sweep',41],['rise',39],[null,8],['quake',48],[null,16]]){
  for(let i=0;i<n;i++){
   const castAction=move&&{id:'weapon_hammer',age:i*dt,move,hits:[{at:.5}]}
   actor.drawCast(time+=dt,{castAction})
   hero.root.updateMatrixWorld(true)
   checkHands((move||'rest')+' '+i)
   if(i===n-1&&n>=16)assert.equal(close(),move?1:0)
   if(close()<.999)continue
   bell.worldToLocal(hand.localToWorld(v.set(-.0385,-.0605,0)))
   assert(Math.hypot(v.x,v.z)<.001&&v.y>1.04&&v.y<1.057,tier+' closed hand misses hammer during '+move+' '+i)
  }
 }
 // Check the striking arm at the hook contact and both arms during the
 // two-contact crossfade. A centred grip alone can hide a folded wrist.
 const leftElbow=model.getObjectByName('left_elbow'),rightElbow=model.getObjectByName('right_elbow'),rightHand=model.getObjectByName('right_hand')
 const wrist=(elbow,palm)=>{
  const fore=palm.getWorldPosition(new T.Vector3()).sub(elbow.getWorldPosition(new T.Vector3())).normalize()
  const along=new T.Vector3(0,-1,0).transformDirection(palm.matrixWorld)
  return {bend:T.MathUtils.radToDeg(fore.angleTo(along)),elevation:T.MathUtils.radToDeg(Math.asin(fore.y))}
 }
 for(const cid of ['arts_forge_3','arts_forge_5','arts_bells_5']){
  const school=Object.keys(disciplines).find(key=>disciplines[key].cards.includes(cid))
  const arena=practice(G.newGame(178,'all-cards'),'hammer');arena.choose(school)
  const play={type:'play',index:arena.state.battle.hand.indexOf(cid)},result=arena.dispatch(play)
  assert(result.ok,cid)
  const cue=cues(result.events,play,false,undefined,{family:'hammer'}).find(e=>e.kind==='strike')
  const hook=cid==='arts_forge_3'
  assert.equal(cue.move,hook?'hook':'cross');assert.equal(cue.hits.length,hook?1:2)
  for(let i=0;i<18;i++)actor.drawCast(time+=dt,{})
  let measured=0
  for(let i=0;i<=Math.ceil(cue.span/dt);i++){
   const age=Math.min(i*dt,cue.span),since=age-cue.hits[0].at
   actor.drawCast(time+=dt,{castAction:{...cue,id:cue.artId||cue.id,age}})
   if(hook){
    if(Math.abs(since)>.02)continue
   }else{
    const phase=since/(cue.hits[1].at-cue.hits[0].at)
    if(phase<.48||phase>.6)continue
   }
   hero.root.updateMatrixWorld(true);const l=wrist(leftElbow,hand),r=wrist(rightElbow,rightHand)
   if(hook){
    const point=bone=>model.worldToLocal(bone.getWorldPosition(new T.Vector3()))
    const elbow=point(rightElbow),drop=point(model.getObjectByName('right_arm')).y-elbow.y,reach=point(rightHand).z-elbow.z
    assert(r.bend<40&&drop>.025&&reach>.125,`${tier} ${cid} ${age.toFixed(3)}s striking wrist ${r.bend.toFixed(1)}° elbow drop ${drop} reach ${reach}`)
    bell.worldToLocal(rightHand.localToWorld(v.set(.0385,-.0605,0)))
    assert(Math.hypot(v.x,v.z)<.001&&Math.abs(v.y-.927)<.001,`${tier} ${cid} lost the striking grip`)
   }else assert(l.bend<60&&r.bend<55&&l.elevation<15,`${tier} ${cid} ${age.toFixed(3)}s forearm/hand axis L=${l.bend.toFixed(1)} R=${r.bend.toFixed(1)} left forearm elevation=${l.elevation.toFixed(1)}`)
   assert(close()>.999);bell.worldToLocal(hand.localToWorld(v.set(-.0385,-.0605,0)))
   assert(Math.hypot(v.x,v.z)<.001&&v.y>1.04&&v.y<1.057,`${tier} ${cid} lost the supporting grip`)
   checkHands(cid+' '+i);measured++
  }
  assert(measured>=2,`${cid}: insufficient forearm samples`)
 }
 actor.hide()
}
assert.deepEqual(crossed,[],'Yae hands inside the wooden shaft [tier, frame from zero, depth in mm]')
console.log('Yae shipping receipt:',JSON.stringify(counts),'13 clips, three restored pleats, both actual runtime tiers, hand clearance and forearm alignment through starts, stops, real two-contact cards and recovery.')
