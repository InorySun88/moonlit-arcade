// Node 24+, no browser or GPU. Test the same furnished map, journey and Three
// scene as the walk view. No use of playtest saves, remote assets or real storage.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap,span} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {buildCastle} from './dist/castle.js'
import {outerChestSpot} from './dist/outer-chests.js'
import {outerChestViews} from './dist/outer-chest-view.js'

const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
globalThis.document={querySelector:()=>null}
const {createJourney}=await import('./dist/rpg.js'),{fieldEvents}=await import('./dist/field.js')
const world=JSON.parse(read('rules/world-map.json')),kit=solidKit(JSON.parse(read('sculta.json')))
const memory={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const texture=new T.Texture(),tex=new Proxy({},{get:()=>texture}),pos=t=>({x:t.x,y:t.h,z:t.z})
function fixture(){
  const map=buildMap(JSON.parse(read('area.json'))),trip=createJourney(world,map,memory,221,'challenge')
  const scenery=new T.Scene();buildCastle(scenery,map,kit,lighting(scenery,{}))
  trip.begin()
  const scene=new T.Scene(),events=fieldEvents(scene,trip,kit,tex)
  const cell=(id,n)=>map.zones.get(id).cells.find(t=>t.cell===n)
  const spot=(id,n)=>outerChestSpot(map,cell(id,n))
  const paint=(p,t=1,yaw=0,view='walk')=>events.update(view,t,p,yaw)
  const enter=(id,n,t=1)=>{const p=pos(cell(id,n));trip.enter(p,0);paint(p,t);return p}
  const group=scene.getObjectByName('Outer wall closed caches')
  function points(){
    if(!group.visible)return []
    const batch=group.children[0]
    return Array.from({length:batch.count},(_,i)=>{
      const m=new T.Matrix4();batch.getMatrixAt(i,m);return m
    })
  }
  const seen=s=>points().some(m=>new T.Vector3().setFromMatrixPosition(m).distanceTo(new T.Vector3(s.x,s.y,s.z))<.0001)
  return {map,trip,scene,cell,spot,paint,enter,group,points,seen}
}
const f=fixture(),{map,trip,cell,spot,scene,group}=f
const chest=spot(2,3),a=f.enter(1,2)
assert(Math.abs(Math.hypot(chest.x-a.x,chest.z-a.z)-10.224)<.015)
assert(f.seen(chest),'should see the closed chest from the actual open 1→2 doorway')
assert.equal(trip.prompt(),'');assert.equal(trip.interact().ok,false)
const saved=JSON.stringify(trip.state),revision=trip.revision
for(const yaw of [0,.8,Math.PI])f.paint(a,1,yaw)
assert.equal(JSON.stringify(trip.state),saved);assert.equal(trip.revision,revision)
assert.equal(group.children.length,3,'one closed batch per original solid material, regardless of cache count')
const art=scene.children[0].children[0],materials=new Set(),shapeUses=new Map()
art.traverse(o=>{
  if(!o.isMesh)return
  materials.add(o.material)
  shapeUses.set(o.geometry,(shapeUses.get(o.geometry)||0)+1)
})
// Rim pair, four lid bands, four upright straps and eight studs share their
// local shapes, not their mesh transforms, draw order or culling.
assert.deepEqual([...shapeUses.values()].filter(n=>n>1).sort((a,b)=>a-b),[2,4,4,8])
assert.equal(materials.size,3)
for(const m of group.children){
  assert(!shapeUses.has(m.geometry),'remote batches own their transformed geometry')
  assert(m.isInstancedMesh&&m.count<=3&&m.frustumCulled)
  assert(m.material.depthTest&&m.material.depthWrite&&!m.material.transparent&&materials.has(m.material))
  assert(m.layers.test(art.children.find(c=>c.isMesh).layers));assert(m.layers.isEnabled(2))
}
assert(!group.getObjectByProperty('isLight',true))
const bodyTransform=f.points().find(m=>Math.hypot(m.elements[12]-chest.x,m.elements[14]-chest.z)<.001)
assert(bodyTransform)
const oldMatrices=f.points().map(m=>m.elements),writes=group.children.map(m=>m.instanceMatrix.version)
f.paint(a,3,Math.PI);assert.deepEqual(f.points().map(m=>m.elements),oldMatrices)
assert.deepEqual(group.children.map(m=>m.instanceMatrix.version),writes,'still frames must not upload matrices')
f.paint(a,4,0,'duel');assert(!group.visible);f.paint(a,5);assert(f.seen(chest))

// Stand on a non-cache cell of a three-cache room. Then switch from scenery
// to the real hinged chest at the *same* anchor, once and without double loot.
f.enter(2,4);assert(f.seen(chest));assert.equal(trip.prompt(),'');assert.equal(trip.interact().ok,false)
assert(f.points().length>=2,'distinct nearby closed caches should coexist')
const p=f.enter(2,3,6),gift=scene.children[0]
assert(!f.seen(chest));assert(trip.prompt()==='开启宝箱'&&gift.visible&&gift.children[0].visible)
assert.deepEqual(gift.position.toArray(),[chest.x,chest.y,chest.z])
assert.equal(gift.children[0].rotation.y,chest.yaw)
// Every remote closed-body vertex and triangle is the corresponding near
// component, under the same material and transform (float32 instance matrix).
art.updateWorldMatrix(true,true)
for(const batch of group.children){
  const bg=batch.geometry,merged=bg.attributes.position
  let v=0,ii=0
  art.traverse(part=>{
    if(!part.isMesh||part.material!==batch.material)return
    const g=part.geometry,a=g.attributes.position,original=new T.Vector3(),remote=new T.Vector3()
    for(let k=0;k<a.count;k++){
      original.fromBufferAttribute(a,k).applyMatrix4(part.matrixWorld)
      remote.fromBufferAttribute(merged,v+k).applyMatrix4(bodyTransform)
      assert(original.distanceTo(remote)<.00004,'remote body moved relative to the playable chest')
    }
    for(let k=0,n=g.index?.count??a.count;k<n;k++)assert.equal(bg.index.getX(ii++),v+(g.index?g.index.getX(k):k))
    v+=a.count
  })
  assert.equal(v,merged.count);assert.equal(ii,bg.index.count)
}
assert(trip.interact().ok);f.paint(p,6.1);f.paint(p,6.5)
assert(gift.children[0].children[0].rotation.x<0,'the original opening animation survives')
assert(!trip.interact().ok&&!trip.unopened(cell(2,3)));f.enter(1,2,8)
assert(!f.seen(chest));assert(f.seen(spot(2,1)),'opening one cache must not consume its neighbour')
const reloaded=fixture();reloaded.enter(1,2)
reloaded.scene.children[0].children[0].traverse(o=>{if(o.isMesh)assert(!shapeUses.has(o.geometry),'new field owns its own chest shapes')})
assert(!reloaded.seen(reloaded.spot(2,3))&&reloaded.seen(reloaded.spot(2,1)))
assert.deepEqual(reloaded.spot(2,1),spot(2,1),'anchor changed on reload')
f.enter(1,3);assert(!group.visible,'adjacent room behind a solid wall, not its real doorway')
const below=f.enter(12,5),upper=spot(22,3)
assert(Math.hypot(upper.x-below.x,upper.z-below.z)<4)
assert(upper.y-below.y>30&&!f.seen(upper),'stacked deck leak')
f.enter(0,1);assert(!group.visible,'outside short field range')

// 泄雨闸 is physically a wall until its authored latch opens; exercise the
// actual interaction on its trigger. No movement required for re-evaluation.
const gate=map.curtain.seals.find(g=>g.trigger.id===886&&g.back.id===897)
assert(gate&&!gate.open)
const near=pos(gate.trigger),target=spot(897,2)
assert.equal(map.at(near.x,near.z,near.y),gate.trigger)
trip.enter(near,0);f.paint(near,10);assert(!f.seen(target))
assert(trip.interact().ok&&gate.open);f.paint(near,10.1)
assert(f.seen(target),'newly opened door should admit this chest through the real aperture')
const side={...near,x:near.x+1.5}
assert(map.clear(side.x,side.z,.43,0,side.y))
assert.equal(map.at(side.x,side.z,side.y),gate.trigger)
f.paint(side,10.3);assert(!f.seen(target),'peeking through the wall beside an open latch')

// The shaders of the first chest are linked ahead, a step at a time, and nothing of it may show.
{
  const {scene,group,paint,cell}=fixture(),view=new T.PerspectiveCamera(),mirror=new T.PerspectiveCamera()
  const compiled=[],uploads=[],read=[],programs=new Map();let ready=false
  const renderer={extensions:{has:()=>true},getContext:()=>({isContextLost:()=>false}),
    compile(o,c,s){assert(c===view&&s===scene);compiled.push(o);programs.set(o.material,{program:{},isReady:()=>ready,getUniforms(){assert(ready);read.push(this)}})},
    properties:{get:m=>({currentProgram:programs.get(m)})},initTexture(t){uploads.push(t)}}
  const idle=T.Object3D.prototype.onAfterRender,frames=n=>{
    for(let i=0;i<n;i++){
      const before=compiled.length+uploads.length+read.length
      scene.onAfterRender(renderer,scene,mirror);scene.onAfterRender(renderer,scene,view)
      assert(compiled.length+uploads.length+read.length-before<=1,'more than one step in a frame')
      assert(!group.visible&&group.children.every(o=>!o.count))
    }
  }
  mirror.layers.set(2)
  assert.equal(scene.onAfterRender,idle);paint(pos(cell(0,1)));assert.notEqual(scene.onAfterRender,idle)
  frames(80)
  assert.deepEqual(compiled.slice(0,3),group.children)
  assert(compiled.length===6&&compiled.slice(3).every(o=>!o.isInstancedMesh&&programs.has(o.material)))
  assert.equal(read.length,0,'must not wait for a program that is still linking')
  assert.equal(uploads.length,0,'an upload can wait for the links still pending: leave it to the first real draw')
  ready=true;frames(40);assert.equal(read.length,6,'every live program is read after, not before, readiness')
  assert.equal(scene.onAfterRender,idle,'the preparation must end')
}
// Without parallel linking nothing may start early: no batch, compile, upload or read, only the
// ordinary draws, and the first chest in sight still gets its batches then.
{
  const {scene,group,paint,cell,enter,seen,spot}=fixture(),view=new T.PerspectiveCamera(),mirror=new T.PerspectiveCamera(),asked=[]
  const no=name=>()=>{throw Error(name+' without parallel linking')}
  const renderer={extensions:{has:k=>{asked.push(k);return false}},getContext:no('context'),compile:no('compile'),initTexture:no('upload'),properties:{get:no('program')}}
  mirror.layers.set(2);paint(pos(cell(0,1)))
  scene.onAfterRender(renderer,scene,mirror);assert.equal(asked.length,0)
  scene.onAfterRender(renderer,scene,view);assert.deepEqual(asked,['KHR_parallel_shader_compile'])
  assert.equal(scene.onAfterRender,T.Object3D.prototype.onAfterRender,'the hook must go with the first colour frame')
  assert.equal(group.children.length,0);enter(1,2);assert.equal(group.children.length,3);assert(seen(spot(2,1)))
  assert.equal(scene.onAfterRender,T.Object3D.prototype.onAfterRender)
}

// These handles are generation-owned, like Three's WebGLProgram. A stale call is
// observable even if optional preparation catches the exception. No real GPU needed here.
for(const mode of ['restore','lost','retire','never-ready','throws']){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(),box=new T.Group()
  for(let i=0;i<3;i++)box.add(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()))
  const ctl=outerChestViews(scene,box),tile=cell(0,1),idle=T.Object3D.prototype.onAfterRender
  let generation=0,lost=false,stale=0,polls=0,reads=0,warnings=0
  const handles=[],cache=new Map(),registry=()=>({get:m=>({currentProgram:cache.get(m)})})
  const gl={isContextLost:()=>lost},renderer={extensions:{has:()=>true},getContext:()=>gl,properties:registry(),initTexture(){},
    compile(o){
      const born=generation,check=handle=>{if(born!==generation||!handle.program){stale++;throw Error('stale program')}}
      const h={program:{},isReady(){check(this);polls++;return mode!=='never-ready'},getUniforms(){
        check(this);reads++;if(mode==='throws')throw Error('test-only optional shader failure')
      }}
      handles.push(h);cache.set(o.material,h)
    }}
  ctl.update(map,tile,pos(tile),trip)
  const draw=n=>{for(let i=0;i<n;i++)scene.onAfterRender(renderer,scene,cam)}
  draw(16);assert.equal(handles.length,3,'interrupt mid-preparation after all three far compiles')
  if(mode==='restore'){generation++;renderer.properties=registry()} // no draw between loss and restoration
  if(mode==='lost')lost=true
  if(mode==='retire')handles[0].program=undefined
  // Capture the deliberately injected failure only. No global warning suppression in other cases.
  const warn=console.warn
  try{
    if(mode==='throws')console.warn=(message,error)=>{assert.match(message,/chest/);assert.match(error.message,/test-only/);warnings++}
    draw(800)
  }finally{console.warn=warn}
  assert.equal(stale,0,mode+': queried an obsolete handle');assert.equal(scene.onAfterRender,idle,mode+': job did not end')
  if(mode==='restore'||mode==='lost'){assert.equal(reads,0);assert.equal(polls,0)}
  if(mode==='retire')assert.equal(reads,5)
  if(mode==='never-ready'){assert.equal(reads,0);assert(polls>0&&polls<=120)}
  if(mode==='throws'){assert.equal(warnings,1);assert.equal(reads,1)}
  assert(!scene.getObjectByName('Outer wall closed caches').visible)
}

if(process.argv.includes('--bench')){
  // Incremental CPU cost of the new renderer only, not GPU, FPS or phone time.
  const run=(name,p,move)=>{
    const art=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),s=new T.Scene(),v=outerChestViews(s,art)
    const tile=map.at(p.x,p.z,p.y);v.update(map,tile,p,trip)
    const n=20000,cpu=process.threadCpuUsage(),start=process.hrtime.bigint()
    for(let i=0;i<n;i++){p.x+=move*(i%2?1:-1);v.update(map,tile,p,trip)}
    const d=process.threadCpuUsage(cpu)
    console.log(JSON.stringify({case:name,updates:n,cpuUsPerUpdate:(d.user+d.system)/n,wallUsPerUpdate:Number(process.hrtime.bigint()-start)/1000/n}))
  }
  run('empty room, walking',pos(cell(0,1)),.5)
  run('cache room, standing',pos(cell(2,4)),0)
  run('cache room, every call moves beyond the .35 m cutoff',pos(cell(2,4)),.5)
}
console.log('01 chest sight: open doorway, solid walls/latch, stacked decks, alternate views, actual pickup and saved state OK')
