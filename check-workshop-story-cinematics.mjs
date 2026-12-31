// CPU smoke for all Chapter 01 field inserts using the real scene graph, real
// path collision, exported GLB animation bones and the original particle pack.
// This cannot certify native GPU presentation. No browser or outside service.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,dirname} from 'node:path'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {buildCastle} from './dist/castle.js'
import {createYinling} from './dist/yinling.js'
import {characterModel} from './dist/character-model.js'
import {workshopScenes} from './dist/workshop-story-scenes.js'
import {createWorkshopCinematics} from './dist/workshop-story-cinematics.js'

const here=dirname(fileURLToPath(import.meta.url))
const find=(name,cast)=>[...(process.env.WORKSHOP_CINE_ASSETS?[join(process.env.WORKSHOP_CINE_ASSETS,name)]:[]),
 join(here,'dist','art',...(cast?['cast']:[]),name)].find(existsSync)
const asset=(name,cast=false)=>{const f=find(name,cast);assert(f,'Missing runtime asset '+name);return readFileSync(f)}
const spec=JSON.parse(readFileSync(new URL('./dist/area.json',import.meta.url)))
const kit=solidKit(JSON.parse(readFileSync(new URL('./dist/sculta.json',import.meta.url))))
const furnished=new Map()
const makeMap=phase=>{
 if(!furnished.has(phase)){
  const map=buildMap({...spec,workshopPhase:phase}),scene=new T.Scene()
  map.baseBlocks=map.blocks.length;buildCastle(scene,map,kit,lighting(scene,{carving:new T.Texture()}));scene.clear()
  furnished.set(phase,map);global.gc?.()
 }
 // Rebuild the failure probe separately rather than corrupting a shared map.
 return furnished.get(phase)
}
const slugs={fujino:'Fujino',juzo:'Juzo',sosuke:'Sosuke',moonbreaker:'Moonbreaker'}
const actualRead=async(id,tier)=>{const b=asset(slugs[id]+(tier==='lite'?'-Field':'')+'.glb',true)
 return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')}
globalThis.self??=globalThis
// No pixel claims: native GLB accessors, bones, clips and instances remain real.
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
const network=globalThis.fetch
globalThis.fetch=(url,options)=>String(url)==='./art/sosuke-gale.bin'?Promise.resolve(new Response(asset('sosuke-gale.bin'))):network(url,options)
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const skin=(id,host)=>characterModel(id,host,undefined,undefined,actualRead,()=>((id==='sosuke'&&process.env.WORKSHOP_SOSUKE_FULL)||(['juzo','fujino'].includes(id)&&process.env.WORKSHOP_RESCUE_FULL))?'full':'lite')
const queue=Object.values(workshopScenes).flat().map(row=>row[3]).filter(Boolean)
const info=[],impacts=['royal-tremor','show-first-impact','diverge','front-gate-impact']
const phases=[0,1,4,5,6,7,9]
const getMap=(phase)=>{if(!phases.includes(phase))throw Error('Unexpected QA phase '+phase);return makeMap(phase)}
const cell=(m,n)=>{const r=m.zones.get(n).cells[0];return new T.Vector3(r.x,r.h,r.z)}
const at=(m,x,z,h=0)=>new T.Vector3(x,m.floor(x,z,false,h),z)
const near=(p,x,z,tol=.035)=>Math.hypot(p.x-x,p.z-z)<tol
// Representative actual skinned vertices from each boot sole, sampled by
// authored bind-plane height; the bone origin alone is not sphere contact.
function soles(root){
 const sets=[]
 for(const side of ['rightfoot','leftfoot']){
  let foot;root.traverse(b=>{if(b.isBone&&b.name.toLowerCase().replace(/[^a-z]/g,'')===side)foot=b})
  const rows=[]
  root.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return
   const id=mesh.skeleton.bones.indexOf(foot);if(id<0)return
   const {position,skinIndex,skinWeight}=mesh.geometry.attributes
   for(let i=0;i<position.count;i++){
    let weight=0;for(let k=0;k<4;k++)if(skinIndex.getComponent(i,k)===id)weight+=skinWeight.getComponent(i,k)
    if(weight<.965)continue
    const v=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix)
    rows.push({v,mesh,i})
   }
  })
  rows.sort((a,b)=>a.v.y-b.v.y);assert(rows.length>5)
  const ymin=rows[0].v.y,selected=rows.filter(r=>r.v.y<ymin+.035)
  sets.push(selected.filter((r,i)=>i%Math.ceil(selected.length/16)===0))
 }
 return sets
}
async function until(check){const start=Date.now();while(!check()){if(Date.now()-start>12000)throw Error('cast load timed out');await new Promise(r=>setTimeout(r,1))}}
const wallEye=new T.Vector3(-24.6,32.98,-375)
// The real trigger accepts an approach *anywhere* in a 2.2m disk. A route
// passing only from the exact centre can get the west runner stuck at a brick.
function approachEdges(){
 let map=getMap(5),ok=0,rescues=0
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),hero={root:new T.Group()}
 const cin=createWorkshopCinematics({scene,camera:cam,hero,getMap:()=>map,modelFactory:()=>({start:()=>new Promise(()=>{}),stop(){}})})
 for(let a=0;a<36;a++)for(const r of [.5,1.4,2.19]){
  const p=at(map,2+r*Math.cos(a*Math.PI/18),-420.5+r*Math.sin(a*Math.PI/18));if(!map.clear(p.x,p.z,.29,p.y+1.6,p.y))continue
  let hit=0,error
  assert(cin.play('diverge',{map,player:p,onImpact(){hit++;assert(near(p,-12,-421))},onError(e){error=e}}));cin.skip()
  assert.ifError(error);assert.equal(hit,1);ok++
 }
 map=getMap(1);const door=cell(map,752)
 for(const x of [-3.4,-2,-1,0,1,2,3.4])for(const z of [-3.4,-2,-1,0,1,2,3.4]){
  const p=at(map,door.x+x,door.z+z);if(Math.abs(p.y)>.08||!map.clear(p.x,p.z,.29,0,p.y))continue
  let finished=0,error
  assert(cin.play('cooperative-rescue',{map,player:p,onComplete(){finished++},onError(e){error=e}}));cin.skip()
  assert.ifError(error);assert.equal(finished,1);rescues++
 }
 cin.dispose();console.log(JSON.stringify({approaches:ok,rescues}));assert(ok>=90&&rescues>=9)
}
async function run({reduced=false,skipping=false,all=true}={}){
 let m=getMap(0),logs=[],arrivals=[],q,quenched=0,realRows=0
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,.94,.08,560),hero=createYinling()
 scene.add(hero.root);cam.position.set(1,2,3);cam.rotation.set(.32,.43,.1)
 const camP=cam.position.clone(),camQ=cam.quaternion.clone()
 const cin=createWorkshopCinematics({scene,camera:cam,hero,getMap:()=>m,modelFactory:skin,isFirstPerson:()=>true})
 const p=cell(m,754)
 function args(cue,extra={}){
  return {map:m,player:p,motion:!reduced,onError:e=>{q.error=e},onComplete:x=>{assert.equal(x,cue);q.completed++},
   onImpact(x){
    assert.equal(x,cue);assert(!logs.includes(x),'repeated impact');logs.push(x)
    if(x==='diverge'){
     assert(near(p,-12,-421),'player still in the crater');for(const [id,x,z] of [['juzo',11,-419],['fujino',-12,-419]]){
      assert(near(scene.getObjectByName('Workshop story '+id).position,x,z),id+' moved across the crater *after* impact')}
    }
    const phase={ 'royal-tremor':1,'show-first-impact':5,'diverge':6,'front-gate-impact':7 }[x];m=getMap(phase)
   },onJuzoArrived(pos){
    assert(near(pos,15.2,-456)&&m.at(pos.x,pos.z,pos.y)===m.zones.get(92).cells[0])
    assert(pos.walk&&pos.cell===1&&pos.node===92&&pos.zone===0);arrivals.push(pos)
   },...extra}
 }
 function stage(cue){
  if(cue==='royal-tremor')p.copy(cell(m,754))
  if(cue==='juzo-under-rubble'||cue==='cooperative-rescue')p.copy(cell(m,752))
  if(cue==='show-collapsed-gate'||cue==='show-rubble-exit')p.copy(cell(m,750))
  if(cue==='plaza-view'||cue==='moonbreaker-view'||cue==='show-first-impact'||cue==='distant-duel'||cue==='distant-warning'||cue==='diverge')p.copy(at(m,2,-420.5))
  if(cue==='front-gate-impact'||cue==='point-actual-slope')p.copy(at(m,8.9,-451.8))
  if(cue==='watch-sosuke'||cue==='gale-burst'||cue==='moonbreaker-resists')p.copy(at(m,wallEye.x,wallEye.z,31.36))
 }
 async function shot(cue,options,doSkip=skipping){
  q={completed:0,error:null};let t=0,rows=0,previous,marks=[],count=[]
  const expected=[4.36666667,5.2,6.1,8.96666667]
  const rescue=[];let bootRows;const bone=(r,key)=>{let hit;r.traverse(b=>{if(b.isBone&&b.name.toLowerCase().replace(/[^a-z]/g,'')===key)hit=b});assert(hit,key);return hit.getWorldPosition(new T.Vector3())}
  assert(cin.play(cue,args(cue,options)),'start '+cue);assert(!cin.play(cue,args(cue)))
  if(doSkip){assert(cin.skip());await Promise.resolve()}
  else{
   await until(()=>cin.ready||!cin.active);assert.ifError(q.error)
   while(cin.active&&t<31){
    const dt=1/30;t+=dt;rows++;assert(cin.tick(dt))
    if(!cin.active)break
    for(const node of [cam,...Object.keys(slugs).map(k=>scene.getObjectByName('Workshop story '+k)).filter(Boolean)]){
     assert(node.position.toArray().concat(node.quaternion.toArray()).every(Number.isFinite),'invalid transform: '+cue+'/'+node.name)
    }
    if(cue==='point-actual-slope'&&t>1.65&&t<1.73){
     const e=new T.Vector3(7.6,1.62,-452.8),mid=new T.Vector3(-41.53,27.96,-377.84)
     assert(cam.position.distanceTo(e)<.025);assert(cam.getWorldDirection(new T.Vector3()).angleTo(mid.sub(e))<.004)
    }
    if(cue==='cooperative-rescue'){
     const f=scene.getObjectByName('Workshop story fujino'),j=scene.getObjectByName('Workshop story juzo')
     const a=bone(f,'righthand'),b=bone(j,'lefthand'),d=bone(f,'lefthand'),e=bone(j,'righthand')
     const dist=[a.distanceTo(b),d.distanceTo(e)]
     const feet=[bone(f,'rightfoot'),bone(f,'leftfoot'),bone(j,'rightfoot'),bone(j,'leftfoot')].map(v=>v.y-m.floor(v.x,v.z,false,v.y))
     if(!bootRows)bootRows=[...soles(f),...soles(j)]
     scene.updateMatrixWorld(true)
     const bootMin=bootRows.map(set=>Math.min(...set.map(({mesh,i})=>{
      const v=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld)
      return v.y-m.floor(v.x,v.z,false,v.y)
     })))
     rescue.push({t,x:j.position.x,z:j.position.z,y:j.position.y,dist,feet,bootMin})
    }
    if(cue==='gale-burst'){
     const layer=scene.getObjectByName('GaleBurst')
     assert(layer?.children.length&&cam.position.distanceTo(wallEye)<1e-8)
     assert.equal(cam.near,.08);assert(!cam.userData.insertLens,'arena camera leaked into the rampart')
     if(expected[marks.length]!=null&&t+.000002>=expected[marks.length]){
      const n=layer.children.reduce((s,r)=>s+(r.visible?r.count:0),0);assert(n>0,'real particle pack absent at '+t)
      marks.push(t);count.push(n)
     }
     const mb=scene.getObjectByName('Workshop story moonbreaker')
     assert(mb.visible&&mb.position.distanceTo(wallEye)>20)
    }
    if(cue==='eastward-departure'){
     const j=scene.getObjectByName('Workshop story juzo').position
     if(previous)assert(Math.hypot(j.x-previous.x,j.z-previous.z)<.201,'Juzo horizontal teleport')
     assert(Math.abs(j.y-m.floor(j.x,j.z,false,j.y))<.02,'Juzo lost floor contact')
     previous=j.clone()
    }
   }
  }
  assert.ifError(q.error);assert.equal(q.completed,1,cue);assert(!cin.active)
  assert(scene.children.length===1&&hero.root.parent===scene,'leaked prop/cast');assert(camP.distanceTo(cam.position)<1e-7&&camQ.angleTo(cam.quaternion)<1e-6)
  assert.equal(cam.fov,57);if(cue==='gale-burst'&&!doSkip){assert.equal(marks.length,4);assert(Math.abs(t-11)<.04);info.push({tier:process.env.WORKSHOP_SOSUKE_FULL?'full':'lite',marks,particles:count})}
  if(rescue.length){
   const first=rescue[0],last=rescue.at(-1),grasp=rescue.find(q=>q.y< -1.35&&q.dist.every(d=>d<.095)),upper=rescue.find(q=>q.y>-.025&&q.dist.every(d=>d<.095))
   assert(Math.abs(first.y-m.curtain.storyRescue.bottom.y)<.025,'Juzo did not start at the actual bottom')
   assert(grasp&&upper&&upper.t>grasp.t,'Juzo must have both wrists met before exiting and as he climbs')
   assert(Math.abs(last.y)<.015&&near(last,m.curtain.storyRescue.landing.x,m.curtain.storyRescue.landing.z),'Juzo did not reach rim safely')
   const carried=rescue.filter(q=>q.t>=grasp.t&&q.t<=upper.t),maxGap=Math.max(...carried.flatMap(v=>v.dist))
   assert(maxGap<.13,'lost wrist connection on uphill: '+maxGap)
   let maxStep=0
   for(let i=1;i<rescue.length;i++){
    const a=rescue[i-1],b=rescue[i];maxStep=Math.max(maxStep,Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z))
   }
   assert(maxStep<.12,'non-continuous Juzo lift '+maxStep)
   assert(rescue.every(r=>r.bootMin.every(y=>y>-.035&&y<.22)&&Math.min(...r.bootMin.slice(2))<.10),'floating or sunken actual sole '+JSON.stringify(rescue.filter(r=>!(r.bootMin.every(y=>y>-.035&&y<.22)&&Math.min(...r.bootMin.slice(2))<.10))))
   console.log(JSON.stringify({rescueTier:process.env.WORKSHOP_RESCUE_FULL?'full':'lite',graspY:grasp.y,graspT:grasp.t,upperT:upper.t,maxGap,maxStep,footMin:Math.min(...rescue.flatMap(v=>v.feet)),footMax:Math.max(...rescue.flatMap(v=>v.feet)),soleMin:Math.min(...rescue.flatMap(r=>r.bootMin)),soleMax:Math.max(...rescue.flatMap(r=>r.bootMin))}))
  }
  realRows+=rows;return t
 }
 for(const cue of queue){
  stage(cue)
  if(cue==='show-first-impact')m=getMap(4)
  if(cue==='watch-sosuke')m=getMap(9)
  await shot(cue)
 }
 assert.deepEqual(logs,impacts);assert.equal(arrivals.length,1)
 // Continue after impact cannot send the player to the centre, replay damage,
 // or generate a second arrival. The observer's side is always the west bank.
 m=getMap(6);p.copy(at(m,-12,-421));const bank=p.clone()
 await shot('diverge',{impactApplied:true},true);assert(p.distanceTo(bank)<1e-7)
 await shot('eastward-departure',{juzoArrived:true},true);assert.equal(arrivals.length,1)
 if(all){
  m=getMap(5);stage('diverge');const ctrl=new AbortController(),start=p.clone()
  q={completed:0,error:null};assert(cin.play('diverge',args('diverge',{signal:ctrl.signal})))
  await until(()=>cin.ready||!cin.active);for(let i=0;i<22;i++)cin.tick(1/30)
  assert(!near(p,start.x,start.z,.1));ctrl.abort();assert(!cin.active&&q.completed===0);assert(p.distanceTo(start)<1e-7)
  // A true terrain receiver can fail after committing the new map/landing.
  // Under two-stage ownership this must not rewind to the pre-blast center.
  // The same receiver failing *before* commit must still roll back.
  // Run the game's actual receiver, not a parallel implementation of the
  // commit handshake. This also detects losing committed() during a refactor.
  const game=readFileSync(new URL('./dist/game.js',import.meta.url),'utf8')
  const first=game.indexOf('onImpact(_cue,committed){'),last=game.indexOf('          onJuzoArrived(',first)
  assert(first>=0&&last>first,'actual workshop impact receiver')
  const receiver=new Function('trip','player','mountArea','stamp','id','let yaw=0,currentRoom=-1,map=trip.map;return ({'+game.slice(first,last)+'}).onImpact')
  for(const committed of [false,true]){
   m=getMap(5);stage('diverge');const center=p.clone();let landed=null,attempts=0
   q={completed:0,error:null}
   const trip={get map(){return m},get place(){return {...landed,yaw:0}},workshopImpact(){
    attempts++;assert(near(p,-12,-421),'the physical escape precedes impact')
    if(!committed)return false
    m=getMap(6);p.y=m.floor(p.x,p.z,false,p.y);landed=p.clone();return true
   }}
   const failMount=()=>{throw Error('controlled renderer failure')}
   assert(cin.play('diverge',args('diverge',{onImpact:receiver(trip,p,failMount,()=>{},'party-strike')})))
   assert(cin.skip());assert.match(q.error?.message||'',committed?/controlled renderer failure/:/剧情地形未能切换/)
   assert(!cin.active&&q.completed===0&&attempts===1)
   assert(p.distanceTo(committed?landed:center)<1e-7,'rollback follows the story commit, not renderer completion')
   if(committed){assert(m.clear(p.x,p.z,.29,0,p.y));assert(Math.abs(p.y-m.floor(p.x,p.z,false,p.y))<1e-7)
    await shot('diverge',{impactApplied:true,onImpact(){assert.fail('Retry re-fired committed impact')}},true);assert(p.distanceTo(landed)<1e-7)
    assert(near(p,-12,-421))
   }
  }
  // A blocked crossing fails closed, never fabricates an arrival or scene-end.
  m=getMap(6);const walk=m.walk;m.walk=()=>{};q={completed:0,error:null}
  assert(cin.play('eastward-departure',args('eastward-departure')));cin.skip()
  assert.match(q.error?.message||'',/path obstructed/);assert.equal(q.completed,0);assert.equal(arrivals.length,1);quenched++;m.walk=walk
 }
 cin.dispose();console.log(JSON.stringify({reduced,skipping,rows:realRows,cues:queue.length,impacts:logs,arrivals:arrivals.length,failClosed:quenched}))
}
try{
 approachEdges();await run();await run({reduced:true,all:false});await run({reduced:true,skipping:true,all:false});console.log(JSON.stringify(info))
}finally{globalThis.fetch=network}
