// Historical pre-ruins map contract; current runtime is separately checked by check-workshop-ruins.mjs.
import './check-observatory-walk.mjs'
import './check-inner-gate-courts.mjs'
import './check-foe-warmup.mjs'
import './test-district-painters.mjs'
import './check-outer-fitting-proxy.mjs'
import assert from 'node:assert/strict'
import {checkFloorWayfinding} from './check-floor-wayfinding.mjs'
import {checkRoyalCircuitGeometry} from './check-royal-floor-circuits.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {buildCastle} from './dist/castle.js'
import {lighting} from './dist/light.js'
import {northWall} from './dist/outer-curtain.js'
import {wallBays} from './dist/outer-belfries.js'
import {buildApproach} from './dist/outer-approach.js'
import {beginWalk} from './check-wall.mjs'
import {enterTower} from './check-castle.mjs'
import {wallDirections,wallLookout} from './dist/outer-wall-plan.js'
import {outerChestSpot} from './dist/outer-chests.js'
import {juzo} from './dist/juzo.js'

const read=name=>fs.readFileSync('dist/'+name,'utf8')
loadTestRules(read)
const {createJourney,restoreCell}=await import('./dist/rpg.js')
const {fieldEvents}=await import('./dist/field.js')
const map=buildMap({...JSON.parse(read('area.json')),ruinedWorkshops:false})
const run=createJourney(JSON.parse(read('rules/world-map.json')),map,null,782347)
const scene=new T.Scene(),kit=solidKit(JSON.parse(read('sculta.json')))
const lights=lighting(scene,{})
const castle=buildCastle(scene,map,kit,lights)
checkRoyalCircuitGeometry(map,restoreCell)
// The rooftop is a walkable bank, not a rectangular wall panel. Probe the
// actual placed mesh against the unchanged character floor in three lanes.
{
  const s=map.steps.find(s=>s.rubble),at=(t,side)=>new T.Vector3(
    s.x-(1-t)*s.length*s.dx-side*s.dz,s.base+(s.h-s.base)*t,s.z-(1-t)*s.length*s.dz+side*s.dx)
  castle.update(at(.5,0))
  const mesh=scene.children.find(o=>o.geometry?.name==='Royal Terrace scree bed')
  assert.equal(mesh?.count,1,'missing debris bank on terrace')
  assert(mesh.layers.isEnabled(1),'bank not drawn in the shadow pass')
  assert(mesh.material!==lights.surfaces.stone,'wall brick texture on walkable debris')
  const flakes=scene.children.find(o=>o.geometry?.name==='Royal Terrace stone flakes')
  assert(flakes?.count>=30,'missing broken fragments from walking surface and shoulders')
  const bed=new T.Mesh(mesh.geometry,mesh.material)
  mesh.getMatrixAt(0,bed.matrix);bed.matrixAutoUpdate=false;bed.updateMatrixWorld(true)
  const ray=new T.Raycaster(),up=new T.Vector3(0,7,0),down=new T.Vector3(0,-1,0)
  const surface=p=>{ray.set(p.clone().add(up),down);return ray.intersectObject(bed)[0]?.point.y}
  for(const offset of [-1.1,0,1.1])for(const dir of [-1,1]){
    const start=at(dir>0?0:1,offset);start.x-=dir*.13*s.dx;start.z-=dir*.13*s.dz
    const end=at(dir>0?1:0,offset);end.x+=dir*.13*s.dx;end.z+=dir*.13*s.dz
    const p=start.clone();map.walk(p,end.x-start.x,end.z-start.z)
    assert(p.distanceTo(end)<.002,'bank changed a traversable ascent/descent')
    for(const t of [.07,.30,.53,.79,.96]){
      const q=at(t,offset),floor=map.floor(q.x,q.z,false,q.y)
      assert(Math.abs(surface(q)-floor)<.082,'bank detaches from feet at '+t+'/'+offset)
    }
  }
  // The shoulders slope down into the roof, unlike the sides of a box.
  for(const side of [-1,1]){
    const q=at(.49,side*(s.width*.5+.42))
    assert(surface(q)<q.y-.35,'flat kerb beside the approach')
  }
}
// The outer wall draws welded copies of the carved kit: the same corners, bit for
// bit, without a separate vertex for every triangle and none that nothing uses.
{
  const corners=g=>{
    const at=g.index?.array??Uint32Array.from({length:g.attributes.position.count},(_,i)=>i),rows=[]
    for(const key of ['position','normal','uv']){
      const {array,itemSize}=g.attributes[key],bits=new Uint32Array(array.buffer,array.byteOffset,array.length)
      for(const i of at)rows.push(...bits.subarray(i*itemSize,(i+1)*itemSize))
    }
    return Buffer.from(Uint32Array.from(rows).buffer)
  }
  const shapes=new Set(scene.children.filter(o=>o.name==='Castle masonry').map(o=>o.geometry))
  const drawn=new Set([...shapes].filter(g=>!g.attributes.color).map(g=>corners(g).toString('base64')))
  for(const key of ['slab','column','rail','spire','star']){
    assert(!shapes.has(kit[key]),key+' is drawn unwelded')
    assert(drawn.has(corners(kit[key]).toString('base64')),key+' changed shape')
  }
  let stored=0,used=0
  for(const g of shapes)if(g.attributes.color){
    stored+=g.attributes.position.count
    used+=new Set(g.index.array).size
  }
  // Only the poles of lathed parts may stay unused.
  assert(stored-used<stored*.01,'The fittings store '+(stored-used)+' vertices that nothing uses')
  assert(stored<1.12e6,'The fittings store '+stored+' vertices again')
}
// In the first district a batch leaves a pass only when that frame can't show any
// of its instances. Check small moves and fast turns against the boxes themselves.
{
  const t=map.zones.get(0).cells[0]
  const batches=scene.children.filter(o=>o.name==='Castle masonry'),full=new Map()
  const camera=new T.PerspectiveCamera(48,16/9,.12,2620),reflected=new T.PerspectiveCamera()
  const box=new T.Box3(),matrix=new T.Matrix4(),gaze=new T.Vector3(),frusta=[new T.Frustum(),new T.Frustum()]
  const project=(f,c)=>f.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,c.matrixWorldInverse))
  castle.update(new T.Vector3(5000,1,5000));for(const o of batches)full.set(o,o.layers.mask)
  camera.rotation.order='YXZ';lights.U.wet.value=1
  // Walls and floors are drawn depth first. Both draws must be the plain surface in everything but
  // one switch each: the same program, buffers and count, for exactly the passes this frame shows.
  const depths=scene.children.filter(o=>o.name==='Castle depth'),{stone,floor}=lights.surfaces
  assert(depths.length>4,'Walls and floors no longer hide what lies behind them')
  const pairs=depths.map(d=>{
    const plain=[stone,floor].find(m=>lights.early.get(m).depth===d.material),{depth,colour}=lights.early.get(plain)
    for(const m of [depth,colour]){
      for(const key of ['defines','vertexShader','fragmentShader','side','vertexColors','transparent','depthTest','depthFunc'])assert.equal(m[key],plain[key],'A masonry draw differs in '+key)
      for(const key in plain.uniforms)if(m!==depth||key!=='depthOnly')assert.equal(m.uniforms[key],plain.uniforms[key],'A masonry draw differs in '+key)
    }
    assert(depth.uniforms.depthOnly.value===1&&plain.uniforms.depthOnly.value===0)
    assert(depth.depthWrite&&!depth.colorWrite&&colour.colorWrite&&!colour.depthWrite,'Depth first, then colour')
    assert(d.renderOrder<lights.sky.renderOrder&&!d.frustumCulled,'Depth comes before the sky')
    assert(lights.surfaces.steps.includes(depth)&&lights.surfaces.steps.includes(colour),'Leaving the district would drop a shared material')
    return [d,batches.find(o=>o.geometry===d.geometry&&o.material===colour)]
  })
  assert.equal(batches.filter(o=>!o.material.depthWrite).length,depths.length,'A colour draw lost its depth')
  let drawn=0
  const checkDepth=()=>{
    for(const [d,o] of pairs){
      assert(d.visible===o.visible&&d.layers.mask===(o.layers.mask&5),'Depth and colour are drawn in different passes')
      assert(d.count===o.count&&d.instanceMatrix===o.instanceMatrix&&d.instanceColor===o.instanceColor,'Depth and colour hold different pieces')
      drawn+=d.visible&&d.layers.mask&1
    }
  }
  let left=0,kept=0
  for(let f=0;f<60;f++){
    camera.position.set(t.x,t.h+1.8,t.z-f*.11)
    camera.rotation.set(Math.sin(f)*.5,f<20?f*.004:f*.7,0);camera.updateMatrixWorld()
    castle.update(camera.position,.016,camera,t.h)
    reflected.position.copy(camera.position);reflected.position.y=2*t.h-camera.position.y;reflected.up.set(0,-1,0)
    camera.getWorldDirection(gaze);gaze.y*=-1
    reflected.lookAt(gaze.add(reflected.position));reflected.updateMatrixWorld()
    project(frusta[0],camera);project(frusta[1],reflected)
    for(const o of batches)if(o.visible)for(const [i,bit] of [[0,1],[1,4]]){
      if(!(full.get(o)&bit))continue
      if(o.layers.mask&bit){kept++;continue}
      left++
      for(let n=0;n<o.count;n++){
        o.getMatrixAt(n,matrix);box.copy(o.geometry.boundingBox).applyMatrix4(matrix)
        assert(!frusta[i].intersectsBox(box)||i&&box.max.y<=t.h,'A visible batch left the '+(i?'mirror':'colour')+' pass')
      }
    }
    for(const o of batches)assert.equal(o.layers.mask&2,full.get(o)&2,'The shadow pass keeps its own list')
    checkDepth()
  }
  assert(kept>0&&left>kept/20,'Batches out of view should leave their pass')
  castle.update(camera.position,.016)
  for(const o of batches)assert.equal(o.layers.mask,full.get(o),'Without a camera every pass is complete')
  checkDepth()
  assert(drawn>61&&drawn<61*20,'Depth draws per frame: '+drawn/61)
}
const camera=new T.PerspectiveCamera(55,1,.12,2620)
function visibleMeshes(p,h){
  castle.update(p,.1,camera,h);scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh&&o.count){o.computeBoundingSphere();meshes.push(o)}})
  return meshes
}
const w=map.curtain,start=map.zones.get(0).cells[0],throne=map.zones.get(43).cells[0]
assert.equal(map.lift.stops.length,0)
checkFloorWayfinding(map,scene,castle,lights,kit)
// Check the installed solids on both sides of the gate at the same world
// coordinates. Three parallel sections distinguish a wall from a line of props.
{
  const front=205.2,gate=11.4,ends=[-136.8,121.6],offset=wallBays*7.6
  const ring=[[234.6,gate],[234.6,-26.6],[248.6,-26.6],...northWall,
    [-299.2,-11.4],[-285.2,-11.4],[-285.2,gate]]
  const avenue=new T.Scene(),day=lighting(avenue,{})
  for(const [stage,world,light,shift] of [[scene,castle,lights,offset],[avenue,buildCastle(avenue,run.area(1),kit,day),day,0]]){
    world.update(new T.Vector3(0,24,-shift))
    const walls=[],caps=[],matrix=new T.Matrix4()
    for(const o of stage.children){
      if(!o.visible||o.name!=='Castle masonry'||o.geometry.type!=='BoxGeometry')continue
      const list=(o.material.userData.plain||o.material)===light.surfaces.stone?walls:o.material===light.surfaces.edge?caps:null
      if(!list)continue
      for(let n=0;n<o.count;n++){
        o.getMatrixAt(n,matrix)
        if([1,2,4,6,8,9].some(i=>matrix.elements[i]!==0))continue
        matrix.elements[14]+=shift
        list.push(o.geometry.boundingBox.clone().applyMatrix4(matrix))
      }
    }
    function solid([x,z],[u,v],height,list=walls,r=3){
      assert(x===u||z===v)
      const [along,across,lo,hi,axis]=x===u?['z','x',Math.min(z,v),Math.max(z,v),x]:['x','z',Math.min(x,u),Math.max(x,u),z]
      for(const at of [axis-r,axis,axis+r]){
        const spans=list.filter(({min,max})=>min.y<=height&&max.y>=height&&min[across]<=at&&max[across]>=at)
          .sort((a,b)=>a.min[along]-b.min[along])
        let edge=lo
        for(const {min,max} of spans)if(min[along]<=edge+.0005)edge=Math.max(edge,max[along])
        assert(edge>=hi-.0005,'curtain gap at '+[along,edge,at,height,shift])
      }
    }
    // The upper east wing crosses the B8 wash channel. The camera can
    // project into 494, so underground clearance must hold without culling.
    for(const t of map.zones.get(456).cells.filter(t=>t.cell===2||t.cell===3)){
      const space=new T.Box3().setFromCenterAndSize(new T.Vector3(t.x,t.h+3.5,t.z+offset),new T.Vector3(7.6,7,7.6))
      assert(!walls.some(b=>b.max.y>=0&&b.intersectsBox(space)),'wall in wash channel 456/'+t.cell)
    }
    const [west,east]=ends
    for(const y of [7,25])solid([west,front],[east,front],y)
    for(const x of ends){
      for(const y of [1,16,30])solid([x,gate],[x,front],y)
      solid([x,19.5],[x,front],31.2,caps)
      const stop=x+Math.sign(x)*4
      assert(!walls.some(b=>b.containsPoint(new T.Vector3(stop,20,front))),'straight extension at '+stop)
    }
    for(const x of [-285.2,234.6])for(const y of [1,16]){
      solid([Math.sign(x)*20.7,gate],[x,gate],y)
      solid([Math.sign(x)*14,gate-1],[x,gate-1],y,walls,2)
    }
    // Close the chain through the arch head, leaving the doorway clear.
    solid([-17.39,gate-3.1],[17.39,gate-3.1],40)
    for(let i=1;i<ring.length;i++)for(const y of [1,34])solid(ring[i-1],ring[i],y)
  }
  // The rear enclosure must actually go around the other districts, not
  // turn back just behind the two foreground towers. Cast east to the rim.
  const uprights=ring.slice(1).map(([x,z],i)=>[x,z,...ring[i]]).filter(([x,,u])=>x===u)
  for(let area=0;area<13;area++)for(const t of run.area(area).tiles.values()){
    const z=t.z+(area?0:offset)
    if(!area&&z>gate)continue
    let hits=0
    for(const [x,a,,b] of uprights)if(t.x<x&&z>=Math.min(a,b)&&z<Math.max(a,b))hits++
    assert.equal(hits%2,1,'outside main curtain '+[area,t.id,t.cell])
  }
  const roof=w.jump.to,tip=map.zones.get(493).cells.at(-1)
  assert.equal(tip.cell,7)
  assert.equal(w.jump.from.drop,roof)
  assert(!wallDirections(map,w.jump.from).has(roof))
  for(const [a,b] of [[roof,tip],[tip,roof]]){
    const path=wallDirections(map,b),p={x:a.x,y:a.h,z:a.z}
    assert.equal(path.get(a).steps,9)
    map.walk(p,b.x-a.x,0)
    assert(map.at(p.x,p.z,p.y)===b,'east parapet walk '+[a.id,b.id])
    if(b===tip){
      map.walk(p,30,0)
      assert(p.x>109&&p.x<110.2&&map.at(p.x,p.z,p.y)===tip)
    }
  }
}
function without(post){
  return {...map,arches:map.arches.filter(e=>e.cell!==post&&e.other!==post),
    at(x,z,h){const t=map.at(x,z,h);return t===post?undefined:t}}
}
// Through the Royal Works door, the two bearings from the west lip of the
// forecourt used to see the sky between scarp stones and under upper floors.
// Exercise the live, culled, textured masonry, not a count of source meshes.
{
  const north=w.tree.edge.z,south=north+3*7.6
  const at=new T.Vector3(-3*7.6,1.5,south+1.4)
  assert.equal(map.at(at.x,at.z,0).id,85)
  const view=new T.PerspectiveCamera(48,884/398,.12,2600),v=new T.Vector3()
  const ray=new T.Raycaster(),meshes=()=>scene.children.filter(o=>o.visible&&o.isInstancedMesh&&(o.layers.mask&1))
  for(const [yaw,targets] of [
    [-.34,[[-.95,-.22],[.17,-.10],[.52,-.11],[.68,-.11]]],
    [-1.07,[[-.24,.035],[-.15,.095],[.13,-.48],[.17,-.24],[.77,-.10]]]
  ]){
    v.set(Math.sin(yaw),0,-Math.cos(yaw))
    view.position.copy(at).addScaledVector(v,-3.4)
    view.lookAt(v.clone().add(view.position));view.updateMatrixWorld()
    castle.update(view.position,.05,view,0);scene.updateMatrixWorld(true)
    const drawn=meshes();for(const o of drawn)o.computeBoundingSphere()
    for(const [x,y] of targets){
      ray.setFromCamera(new T.Vector2(x,y),view);ray.far=112
      assert(ray.intersectObjects(drawn,false).length,'sky through the forecourt at '+[yaw,x,y])
    }
    // The hollow itself must remain deep and unroofed even where direction
    // lines and the sky are now correctly occluded beyond the far bank.
    ray.set(new T.Vector3(-14,.5,(north+south)/2),new T.Vector3(0,-1,0));ray.far=19
    assert.equal(ray.intersectObjects(drawn,false).length,0,'rift gained a false bed at street level')
  }
  // Actual follow cameras after the well-gate exit (884×398, marker 357 m).
  // With the west rampart floating above the rocks, the three low rays in
  // each bearing all reached the sky even though the coarse samples passed.
  for(const [eye,yaw,slit,sky] of [
    [[-10.4025115614,.9856875931,-433.1040229108],1.02,[[810,252],[851,250],[866,251]],[500,28]],
    [[-13.5963357288,.9856875931,-430.4353066060],.23,[[335,250],[379,249],[447,247]],[340,28]]
  ]){
    view.position.fromArray(eye);view.rotation.set(.095,yaw,0,'YXZ');view.updateMatrixWorld()
    castle.update(view.position,.05,view,0);scene.updateMatrixWorld(true)
    const drawn=meshes();for(const o of drawn)o.computeBoundingSphere()
    function pixel(x,y){
      ray.setFromCamera(new T.Vector2(2*(x+.5)/884-1,1-2*(y+.5)/398),view);ray.far=180
      return ray.intersectObjects(drawn,false)[0]
    }
    for(const [x,y] of slit){
      const p=pixel(x,y)?.point
      assert(p&&p.x>-49.7&&p.x<-49.35&&p.z>-612&&p.z<-475&&p.y<-.47,
        'missing west rampart footing at follow-camera pixel '+[yaw,x,y])
    }
    assert.equal(pixel(...sky),undefined,'the rampart masked the open sky')
    if(yaw===1.02){
      const hit=pixel(863,258)
      assert(hit&&Math.abs(hit.distance-41.3)<.1&&Math.abs(hit.point.y+.14)<.01,
        'the near stone in front of the wall was covered')
    }
  }
  assert(!w.tree.open)
  const p={x:at.x,y:0,z:at.z}
  for(let n=0;n<80;n++)map.walk(p,0,-.18,.29)
  assert(map.at(p.x,p.z,0)?.id===85&&p.z>south,'a visual foundation became a walkable shortcut')

  // Probe each forecourt stand from the paving up through the basin joint, near and far.
  const z=w.outer.trigger.z-4.8
  for(const distance of [8,24]){
    view.position.set(0,1,z-distance);view.lookAt(0,1,z);view.updateMatrixWorld()
    castle.update(view.position,.05,view,0);scene.updateMatrixWorld(true)
    const drawn=meshes();for(const o of drawn)o.computeBoundingSphere()
    ray.ray.direction.set(0,0,1);ray.far=1
    for(const x of [-3.29,3.29])for(const y of [.001,.6,1.195,1.197,1.65]){
      ray.ray.origin.set(x,y,z-1)
      assert(ray.intersectObjects(drawn,false).length,'floating gate basin at '+[x,y,distance])
    }
  }
}
const {breach,winch}=w,guard=map.zones.get(5).bossTile
const bricks=scene.getObjectByName('Outer Wall · 裂墙')
const eye=t=>new T.Vector3(t.x,t.h+1.65,t.z)
castle.update(eye(start),.05,camera,start.h)
castle.update(eye(breach.trigger),.05,camera,0)
const centre=new T.Vector3()
bricks.computeBoundingBox()
bricks.boundingBox.getCenter(centre)
assert(bricks.visible&&Math.abs(centre.z-breach.edge.z)<.05&&Math.abs(centre.x-breach.edge.x)<.05&&centre.y>2.6)
assert.equal(wallDirections(map,breach.trigger).get(start).steps,26)
assert.equal(wallDirections(map,winch.trigger).get(start).steps,33)
assert(!wallDirections(without(breach.trigger),winch.trigger).has(start))
assert(!wallDirections(map,w.outer.back).has(start))
const clear=e=>map.clear(e.x,e.z,.29,0,e.h)
const grilles=[winch.edge,winch.exit,winch.west]
assert(!grilles.some(clear)&&!clear(breach.edge))
winch.open=true
assert(grilles.every(clear)&&!clear(breach.edge))
assert(!wallDirections(without(guard),w.outer.back).has(start))
assert.equal(wallDirections(map,w.outer.back).get(winch.trigger).steps,13)
assert.equal(wallDirections(map,breach.trigger).get(w.outer.back).steps,12)
for(const t of [breach.edge.other,w.clock.trigger,w.sluice.trigger,throne])assert(!wallDirections(map,t).has(start))
// Use the fully furnished room. Bare room bounds alone never caught the
// 641 wall, or the tall shelving inside 637's southern edge.
{
  const stand=juzo(new T.Group(),breach),p=breach.trigger
  const heads=[[-1.28,-.74],[2.32,-1.52]].map(([x,z])=>new T.Vector3(p.x+x,1.65,p.z+z))
  for(const aspect of [2048/921,844/390,16/9]){
    camera.aspect=aspect
    for(const party of [false,true]){
      stand.frame(camera,null,party,party)
      assert.equal(map.at(camera.position.x,camera.position.z,0)?.id,637)
      const meshes=visibleMeshes(camera.position,0)
      for(const head of (party?heads:[heads[0]])){
        const ndc=head.clone().project(camera)
        assert(ndc.z>0&&ndc.z<1&&Math.abs(ndc.x)<.86&&Math.abs(ndc.y)<.75,'off-screen Field Post speaker')
        for(let i=0;i<=36;i++){
          const q=camera.position.clone().lerp(head,i/36)
          assert(map.clear(q.x,q.z,.16,q.y,0),'Field Post camera/sightline clips a furnished obstruction')
        }
        const aim=head.clone().sub(camera.position),max=aim.length()-.12
        const ray=new T.Raycaster(camera.position,aim.normalize(),.04,max)
        assert.equal(ray.intersectObjects(meshes,false).length,0,'Field Post speaker obscured by the rendered castle')
      }
    }
  }
}
// Keep the actor request pending for the whole shot. The real wall must show
// an aim mark and a moving bolt before a single impact drops the collision.
{
  const layer=new T.Group(),actor=juzo(layer,breach),p=eye(breach.trigger),fetch=globalThis.fetch
  globalThis.fetch=(_,{signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))
  try{actor.update(true,p,.05)}finally{globalThis.fetch=fetch}
  const stand=layer.children[0],effects=[],blastName='重藏破墙火光与烟尘'
  assert(!stand.visible&&!actor.blocks(stand.position.x,stand.position.z,p))
  const shot=actor.volley({finishBarracks(name){
    assert.equal(name,'breach')
    assert(!breach.open)
    return breach.open=true
  }},effect=>effects.push(effect),false)
  const sight=scene.getObjectByName('Outer Wall · 弩炮瞄点'),bolt=scene.getObjectByName('Outer Wall · 弩炮曳光')
  assert(shot.offscreen)
  for(let i=0;i<34;i++)shot(.12)
  actor.frame(camera,shot,true)
  castle.update(camera.position,.05,camera,0)
  assert(sight.visible&&bolt.visible&&bricks.visible&&!clear(breach.edge))
  assert.deepEqual(effects,['release'])
  shot(.12);shot(.12);shot(.12)
  assert.deepEqual(effects,['release','critical'])
  assert(!breach.aim)
  // Reduced motion keeps the slow dust, without fire, sparks or a light pulse.
  const dust=layer.getObjectByName(blastName)
  assert(dust.visible&&dust.material.uniforms.age.value>=0&&!shot.blaze)
  // GLSL leaves smoothstep undefined unless its first edge is the lower one.
  const {vertexShader,fragmentShader}=dust.material,ramps=(vertexShader+fragmentShader).split('smoothstep(').slice(1)
  assert(ramps.length)
  for(const ramp of ramps){
    const [low,high]=ramp.split(',').map(Number)
    assert(low<high,'smoothstep('+ramp.slice(0,24))
  }
  let freed=0
  for(const resource of [dust.geometry,dust.material])resource.addEventListener('dispose',()=>freed++)
  while(!shot(.12));
  assert(!dust.visible)
  actor.update(false,p,.05)
  assert(!layer.getObjectByName(blastName)&&freed===2,'the burst is released with the shot')
  // A shot that does not open the wall must not light anything.
  const again=actor.volley({finishBarracks:()=>false},()=>assert.fail('second impact'),true)
  const full=layer.getObjectByName(blastName)
  assert(full.geometry.instanceCount>dust.geometry.instanceCount)
  again.t=4.3;again(.05)
  assert(full.material.uniforms.age.value<0&&!again.blaze)
  actor.volley({},()=>{},true)
  assert.equal(layer.children.filter(o=>o.name===blastName).length,1)
  actor.update(false,p,.05)
  // Reuse this actor across OS preference changes, as happens after boot/Continue.
  // Keeping Camera sway checked must never override a newly enabled OS reduction.
  const previous=Object.getOwnPropertyDescriptor(globalThis,'matchMedia')
  let reduced=false
  Object.defineProperty(globalThis,'matchMedia',{configurable:true,value:query=>{
    assert.equal(query,'(prefers-reduced-motion: reduce)')
    return {get matches(){return reduced}}
  }})
  try{
    for(const [reduce,sway,full] of [[false,true,true],[true,true,false],[true,false,false],[false,false,false],[false,true,true]]){
      reduced=reduce
      const hits=[],ride=actor.volley({finishBarracks:name=>{hits.push(name);return true}},()=>{},sway)
      const burst=layer.getObjectByName(blastName),g=burst.geometry,kinds=[0,0,0,0]
      for(let i=0;i<g.instanceCount;i++)kinds[g.attributes.life.getW(i)]++
      assert.deepEqual(kinds,full?[20,10,1,26]:[20,0,0,0])
      assert.equal(ride.motion,full)
      let peak=0,done
      do{done=ride(.03);peak=Math.max(peak,ride.blaze)}while(!done)
      assert.deepEqual(hits,['breach'])
      assert.equal(full?peak>.9:peak===0,true,'wrong light pulse for the current motion settings')
      actor.update(false,p,.05)
      assert(!layer.getObjectByName(blastName))
    }
  }finally{
    if(previous)Object.defineProperty(globalThis,'matchMedia',previous)
    else delete globalThis.matchMedia
  }
  layer.clear()
}
assert(clear(breach.edge))
castle.update(eye(breach.trigger),.05,camera,0)
assert(bricks.visible&&!scene.getObjectByName('Outer Wall · 裂缝').visible)
for(let n=0;n<32;n++)castle.update(eye(breach.trigger),.05,camera,0)
assert(!bricks.visible)
const royalSpan=()=>wallDirections(map,map.zones.get(22).cells[0]).get(map.zones.get(38).cells[0]).steps
const royalDelta=()=>royalSpan()-32 // 1F–4F on the original main route
assert.equal(royalSpan(),124)
// Pin the approach to the roof separately from the first Observatory descent.
const firstDescent=wallDirections(map,w.clock.trigger).get(w.jump.to).steps
assert.equal(firstDescent,147)
assert.equal(wallDirections(map,w.clock.trigger).get(start).steps-firstDescent-royalDelta(),105-35)
assert(!wallDirections(map,throne).has(start))
assert(!wallDirections(map,w.jump.from).has(w.jump.to))
assert(wallDirections(map,w.sluice.trigger).has(start))
const nominal=wallDirections(map,throne,false)
assert.equal(nominal.get(start).steps-firstDescent-royalDelta(),112-35)
assert.equal(nominal.get(breach.trigger).steps+58-firstDescent-royalDelta(),144-35)
const first=new Set()
for(let t=start;t;t=nominal.get(t).to)first.add(t)
for(const t of [breach.trigger,w.jump.from,w.jump.to,w.clock.trigger,...[840,37].map(id=>map.zones.get(id).bossTile)])assert(first.has(t))
const gatePlinths=[]
// The pines and hills outside the gate stay outdoors. The road keeps its woods.
{
  const planted=[],shape=new T.BoxGeometry(),nothing=()=>{}
  buildApproach({scene:new T.Scene(),layout:{...map,block:()=>({})},kit,cube:shape,rock:shape,drum:shape,plane:shape,
    m:new Proxy({},{get:(_,name)=>name}),stage:{},box:nothing,candles:nothing,
    put:(g,mat,x,y,z,w,h,d,tint,yaw)=>{
      if(mat==='plain')planted.push({g,x,y,z,w,h,d,yaw})
      if(g===kit.plinth&&mat==='stone'&&h>map.curtain.jump.from.h){
        const stone=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
        stone.position.set(x,y,z);stone.rotation.y=yaw;stone.scale.set(w,h,d)
        stone.updateMatrixWorld();gatePlinths.push(stone)
      }
    }})
  const rooms=new Set(),p=new T.Vector3(),q=new T.Vector3(),turn=new T.Euler()
  for(const {g,x,y,z,w,h,d,yaw} of planted){
    const at=g.attributes.position,index=g.index
    const corner=(i,v)=>v.fromBufferAttribute(at,index?index.getX(i):i)
    for(let i=0,n=index?index.count:at.count;i<n;i+=3)for(let k=0;k<3;k++){
      // Corners and the middle of every edge.
      for(const mid of [0,.5]){
        corner(i+k,p).lerp(corner(i+(k+1)%3,q),mid)
        p.set(p.x*w,p.y*h,p.z*d).applyEuler(turn.set(0,yaw||0,0)).add(q.set(x,y,z))
        const t=map.at(p.x,p.z,p.y)
        if(t?.zone.inside&&p.y>t.h&&p.y<t.h+8)rooms.add(t.id)
      }
    }
  }
  assert.deepEqual([...rooms].sort(),[],'outdoor scenery inside rooms')
  assert(planted.filter(o=>o.x>0).length>=62*6)
}
// Test the actual assembled door from both sides. Collision alone would miss
// the old lancet overlay projecting into the player's head and shoulders.
{
  const g=w.mailReturn,{x,z}=g.edge,p=new T.Vector3(x,0,z+.98),ray=new T.Raycaster()
  const bars=scene.getObjectByName('Outer Wall · '+g.name)
  const drawn=()=>scene.children.filter(o=>o.visible&&(o.name==='Castle masonry'||o===bars))
  const hit=(meshes,u,y,sign)=>{
    ray.set(new T.Vector3(x+u,y,z+.72*sign),new T.Vector3(0,0,-sign))
    ray.near=0;ray.far=1.44;return ray.intersectObjects(meshes,false).length>0
  }
  for(const open of [false,true]){
    g.open=open;castle.update(p);scene.updateMatrixWorld(true)
    assert.equal(bars.visible,!open)
    const meshes=drawn()
    for(const sign of [-1,1]){
      assert.equal(hit(meshes,.03,1.18,sign),!open,'live bolt at chest height')
      if(open)for(const [u,h] of [[-.30,.45],[.28,1.65],[-.24,2.12]])
        assert(!hit(meshes,u,h,sign),'opaque overlay left in the open mail passage')
      assert(hit(meshes,1.08,1.35,sign)&&hit(meshes,0,2.65,sign),'missing jamb or lintel')
    }
  }
  g.open=false;castle.update(p)
}
// The other two guards remain compulsory even with every side door open.
for(const g of w.seals)g.open=g!==w.tree
for(const id of [840,37]){
  const blocked=without(map.zones.get(id).bossTile)
  for(const goal of [throne,w.tree.trigger,w.sluice.trigger])
    assert(!wallDirections(blocked,goal).has(start),'bypassed '+id+' to '+goal.id)
}
for(const g of w.seals)g.open=false
for(const t of map.tiles.values())if(t.log){
  assert(!restoreCell(map,{x:t.x,y:t.h,z:t.z}))
  assert(!map.clear(t.x,t.z,.29,0,t.h))
}
w.royal.open=w.outer.open=true
assert(!wallDirections(map,throne).has(start))
w.clock.open=true
assert.equal(wallDirections(map,throne).get(start).steps-firstDescent-royalDelta(),112-35)
w.tree.open=true
assert.equal(wallDirections(map,throne).get(start).steps,40)
const wallDirectionsToStart=wallDirections(map,start)
assert.deepEqual([...map.tiles.values()].filter(t=>!wallDirectionsToStart.has(t)).map(t=>t.id).sort(),[502,508])
w.royal.open=w.outer.open=w.clock.open=w.tree.open=false

// Dead ends pay off, face a landmark, offer a drop or lead out of the area.
assert.equal(map.zones.size,516)
const ends=new Set([0,...map.ports.map(p=>p.room),...w.devices.map(d=>d.trigger.id),...w.seals.flatMap(g=>[g.edge.cell.id,g.edge.other.id])])
for(const r of map.zones.values()){
  if(ends.has(r.id)||wallLookout(r)||['宝箱','隐藏Boss'].includes(r.type))continue
  const links=map.arches.filter(a=>a.cell.id===r.id||a.other.id===r.id)
  assert(links.length>=2,r.name+' has no reward or return')
}
for(const g of w.seals){
  g.open=true
  const directions=wallDirections(map,g.back)
  assert([...directions].some(([t,e])=>e.steps<=(g===w.tree?6:4)&&t.zone.cells[0]===t&&['入口','休息'].includes(t.zone.type)),g.name+' has no nearby shrine')
  g.open=false
}

w.royal.open=w.outer.open=w.clock.open=w.tree.open=true
for(const t of map.tiles.values()){
  const goal={x:t.x,y:t.h,z:t.z,yaw:.67}
  assert(restoreCell(map,goal)===t,t.zone.name)
  assert.equal(goal.yaw,.67)
}
// The unopened and fully unlocked maps must both offer a stable flat spot in
// every accessible event cell; the approach stays in the original cell/layer.
function inspectSpots(){
  const cells=wallDirections(map,start)
  for(const tile of cells.keys()){
    if(tile.zone.type!=='宝箱')continue
    const s=outerChestSpot(map,tile),label=tile.id+'/'+tile.cell
    assert(s,label+' has no reachable chest pocket')
    assert.deepEqual(s,outerChestSpot(map,tile),label+' moved')
    assert(map.clear(s.x,s.z,.70,0,tile.h))
    for(const a of [-.63,0,.63])for(const b of [-.63,0,.63]){
      assert(map.at(s.x+a,s.z+b,tile.h)===tile,label)
      assert(Math.abs(map.floor(s.x+a,s.z+b,true,tile.h)-tile.h)<.002,label+' on a tread')
    }
    assert(Math.hypot(s.x-tile.x,s.z-tile.z)>2,label+' blocks the middle')
  }
  return cells.size
}
assert.equal(inspectSpots(),map.tiles.size-2)
for(const gate of map.curtain.devices)gate.open=true
// Include the automatic return grilles before measuring the UNLOCKED stair apertures.
for(const circuit of map.curtain.observatory)for(const shutter of circuit.shutters)shutter.open=true
castle.update(eye(map.zones.get(912).cells[0]),0,camera,0)
assert.equal(inspectSpots(),map.tiles.size)

// An overhead pipe, pendant or arch can clip the follow camera without
// touching a floor collider. Trace the actual meshes above the stair treads.
const up=new T.Vector3(0,1,0)
for(const {cell,other,x,z,nx,nz} of map.arches){
  if(!cell.steps&&!other.steps)continue
  for(const k of [-2.8,-1.4,0,1.4,2.8]){
    const u=x+k*nx,v=z+k*nz,h=map.floor(u,v,false,k===0?(cell.h+other.h)/2:k<0?cell.h:other.h)
    const p=new T.Vector3(u,h+.41,v)
    camera.position.copy(p);camera.lookAt(u,h+3,v);camera.updateMatrixWorld()
    const ray=new T.Raycaster(p,up,0,2.65)
    assert.equal(ray.intersectObjects(visibleMeshes(p,h),false).length,0,'low headroom '+cell.id+'–'+other.id+' at '+k)
  }
}
// The headroom ray runs along a wall that fills the doorway. Look through each
// flight as well, at waist and eye height, on the way up and on the way down.
{
  const blocked=new Set()
  for(const {cell,other,x,z,nx,nz,stair} of map.arches)if(stair)for(const [t,s] of [[cell,1],[other,-1]]){
    const meshes=visibleMeshes(eye(t),t.h)
    const at=(k,u,h)=>{const a=x+k*nx+u*nz,b=z+k*nz+u*nx;return new T.Vector3(a,map.floor(a,b,false,h),b)}
    for(const u of [-.9,0,.9])for(const y of [.9,1.5]){
      const from=at(-1.5*s,u,t.h),to=at(1.5*s,u,t===cell?other.h:cell.h).sub(from),far=to.length()
      from.y+=y
      if(new T.Raycaster(from,to.normalize(),0,far).intersectObjects(meshes,false).length)blocked.add(cell.id+'–'+other.id)
    }
  }
  assert.deepEqual([...blocked],[],'masonry or a window stands in the doorway of a flight')
}
// Rooms under a landing: closed towards it, and free of the rails overhead.
{
  const bare=buildMap({...JSON.parse(read('area.json')),ruinedWorkshops:false}),holes=[],rails=[]
  const edges=new Set([...bare.walls,...bare.arches].flatMap(e=>[e.cell,e.other].map(t=>t&&[t.id,t.cell,t.x,t.z,t.h,e.x.toFixed(1),e.z.toFixed(1)].join())))
  for(const {cells} of bare.zones.values())for(const t of cells)for(const [a,b] of [[0,-1],[1,0],[0,1],[-1,0]])
    if(bare.at(t.x+7.6*a,t.z+7.6*b,t.h)?.id!==t.id&&!edges.has([t.id,t.cell,t.x,t.z,t.h,(t.x+3.8*a).toFixed(1),(t.z+3.8*b).toFixed(1)].join()))holes.push(t.id)
  for(const s of bare.steps)if(s.large)for(const side of [-1,1])for(let k=.3;k<s.length;k+=.3){
    const x=s.x-k*s.dx+side*s.dz*s.width/2,z=s.z-k*s.dz+side*s.dx*s.width/2,y=s.base-4.48,t=bare.at(x,z,y)
    if(t&&!t.steps&&Math.abs(t.h-y)<.01&&Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<3.1&&!bare.clear(x,z,.29,0,t.h))rails.push(t.id)
  }
  assert.deepEqual(holes,[],'no wall between a room and the landing beside it')
  assert.deepEqual([...new Set(rails)],[],'rails of the flight overhead stop the player')
  // A save made in the open gap can stand inside the new wall or its furniture.
  for(const [id,x,z] of [[888,34.5,-418],[888,35.5,-418],[900,34.5,-387.6],[900,35.5,-387.6],[909,34.5,-395.2],[909,35.5,-395.2]]){
    const y=map.zones.get(id).height,p={x,y,z}
    assert(!map.clear(x,z,.29,0,y),'new wall or fitting '+id)
    map.walk(p,3,0)
    assert(Math.abs(p.x-x-3)<.01&&p.y===y,'old save stuck in '+id)
    map.walk(p,-6,0)
    assert(p.x>35.5,'walked back into the wall of '+id)
  }
}

// Each view must hit its landmark, not a nearer merlon or a missing skyline.
for(const id of [488,491,493,494]){
  const zone=map.zones.get(id)
  const {x,focus,z,eye}=wallLookout(zone).target
  camera.position.copy(eye);camera.lookAt(x,focus,z);camera.updateMatrixWorld()
  const aim=new T.Vector3(x,focus,z).sub(camera.position),distance=aim.length()
  const ray=new T.Raycaster(camera.position,aim.normalize())
  const hit=ray.intersectObjects(visibleMeshes(camera.position,zone.cells[0].h),false)[0]
  assert(hit&&Math.abs(hit.distance-distance)<60,'obstructed lookout '+id)
}

// Turning north inside the nave or vault must not submit the distant towers.
for(const id of [0,518]){
  const {x,h,z}=map.zones.get(id).cells[0]
  camera.position.set(x,h+1.68,z);camera.lookAt(x,h+30,z-100);camera.updateMatrixWorld()
  for(const o of visibleMeshes(camera.position,h))for(let i=0;i<o.count;i++)
    assert(o.instanceMatrix.array[16*i+13]<200,'outdoor spire submitted indoors '+id)
}

// The arms reserve lies under three barracks rooms. Its vault stays below their floor.
for(const id of [600,601,631])for(const c of map.zones.get(id).cells){
  const m=new T.Matrix4(),p=new T.Vector3()
  for(const o of visibleMeshes(eye(c),c.h))for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m)
    if(m.elements[13]>c.h-2||Math.hypot(m.elements[12]-c.x,m.elements[14]-c.z)>12)continue
    const g=o.geometry.attributes.position
    for(let k=0;k<g.count;k++){
      p.fromBufferAttribute(g,k).applyMatrix4(m)
      assert(p.y<c.h+.003||p.y>c.h+1.7||Math.abs(p.x-c.x)>3.4||Math.abs(p.z-c.z)>3.4,'the vault below pierces the floor of '+id+' at '+p.toArray())
    }
  }
}
// Match the full local-space triangle stream, not BufferGeometry identity: area 01
// welds an exact copy of the kit, while far fitting proxies omit triangles.
// Cache by actual geometry and include attribute widths and raw Float32 bits (UV
// seams and normals matter as well as positions).
const lockShape=g=>{
  const attrs=['position','normal','uv'].map(key=>g.attributes[key])
  if(attrs.some(a=>!a||!(a.array instanceof Float32Array)))return null
  const count=g.index?.count??g.attributes.position.count
  const hash=createHash('sha256').update(JSON.stringify([count,...attrs.map(a=>a.itemSize)]))
  for(const {array,itemSize} of attrs){
    const bits=new Uint32Array(array.buffer,array.byteOffset,array.length)
    const expanded=new Uint32Array(count*itemSize)
    for(let i=0;i<count;i++){
      const src=g.index?g.index.getX(i):i
      expanded.set(bits.subarray(src*itemSize,(src+1)*itemSize),i*itemSize)
    }
    hash.update(Buffer.from(expanded.buffer))
  }
  return hash.digest('hex')
}
const lockKit=[kit.escutcheon,kit.eyelet,kit.garnet,kit.clusteredPier]
const lockKeys=lockKit.map(lockShape)
assert(lockKeys.every(Boolean)&&new Set(lockKeys).size===lockKit.length,'lock kit shapes must be distinct')
const lockCounts=new Set(lockKit.map(g=>g.index?.count??g.attributes.position.count))
const lockCache=new WeakMap()
function lockType(g){
  if(!lockCache.has(g)){
    const count=g.index?.count??g.attributes.position.count
    lockCache.set(g,lockCounts.has(count)?lockKeys.indexOf(lockShape(g)):-1)
  }
  return lockCache.get(g)
}

// Every lock hangs on masonry, the open-air outer gate included: ring on plate, plate on pier.
{
  const m=new T.Matrix4(),scale=new T.Vector3(),two=new T.MeshBasicMaterial({side:T.DoubleSide}),locks=new Set()
  for(const g of map.curtain.devices){
    if(!g.edge||g===breach||g===w.tree)continue
    const from=eye(g.trigger),plates=[],piers=[],rings=[]
    for(const o of visibleMeshes(from,g.trigger.h))for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m)
      if(Math.hypot(m.elements[12]-from.x,m.elements[14]-from.z)>14)continue
      const part=new T.Mesh(o.geometry,two)
      part.matrixWorld.copy(m)
      const ringWidth=scale.setFromMatrixScale(m).x
      if(lockType(o.geometry)===1&&(Math.abs(ringWidth-1.33)<.001||g===w.outer&&Math.abs(ringWidth-1.33*.68)<.001))rings.push(m.clone())
      else if(lockType(o.geometry)===0)plates.push(part)
      else if(lockType(o.geometry)===3)piers.push(part)
    }
    for(const q of rings){
      const at=new T.Vector3().setFromMatrixPosition(q),back=new T.Vector3(0,0,-1).transformDirection(q)
      const gap=parts=>new T.Raycaster(at,back,0,2).intersectObjects(parts,false)[0]?.distance
      assert(gap(plates)<.06,'the lock ring floats off its plate at '+g.name)
      assert(gap(piers)<.4,'the lock hangs in the air at '+g.name+' '+at.toArray())
      locks.add(at.toArray().join())
    }
  }
  assert(locks.size>=20,'locks checked: '+locks.size)
}

// The edge of a plate can be visible even when its centre is behind the shaft.
// Test the whole fitted silhouette against real opaque world triangles, not a centre ray or a box.
{
  const gate=w.outer,{edge,back,trigger}=gate,pillarX=edge.x+3.39,mid=new T.Vector3(pillarX+.03,back.h+1.94,edge.z-.62)
  const names=['plate','ring','gem']
  const views=[
    ['Fujino',back,1.65,-1.35],['gate centre',back,0,0,true],
    ['walking left',back,-2,-2.6],['walking straight',back,0,-2.6],['walking right',back,1.5,-3.1],
    ['forecourt',trigger,0,0],['forecourt approach',trigger,1.3,.4]
  ]
  const wasOpen=gate.open
  for(const open of [false,true])for(const [label,t,dx,dz,straight] of views){
    gate.open=open
    const from=eye(t);from.x+=dx;from.z+=dz
    assert(map.clear(from.x,from.z,.29,0,t.h),label+' is not a walkable eye')
    const width=440,height=248,view=new T.PerspectiveCamera(65,width/height,.12,80)
    view.position.copy(from);view.lookAt(straight?new T.Vector3(edge.x,from.y,edge.z):mid);view.updateMatrixWorld()
    castle.update(from,0,view,t.h);scene.updateMatrixWorld(true)
    const targets=[],world=[],mx=new T.Matrix4(),wp=new T.Vector3(),ndc=new T.Vector3()
    const pixels=new T.Box2(),tmp=new T.Vector2()
    scene.traverseVisible(o=>{
      if(!o.isInstancedMesh||!(o.layers.mask&1))return
      const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox()
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,mx);mx.premultiply(o.matrixWorld)
        const box=g.boundingBox.clone().applyMatrix4(mx)
        if(box.distanceToPoint(mid)>8.5)continue
        const mesh=new T.Mesh(g,o.material);mesh.matrixWorld.copy(mx)
        wp.setFromMatrixPosition(mx)
        const k=lockType(g)
        if(k>=0&&k<names.length&&Math.abs(wp.x-pillarX)<.65&&Math.abs(wp.z-edge.z)<.9&&wp.y>t.h+1&&wp.y<t.h+2.6){
          targets.push({mesh,k})
          // Eight projected corners bound every triangle: include even a one-pixel exposed edge.
          for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
            ndc.set(x,y,z).project(view);pixels.expandByPoint(tmp.set((1+ndc.x)*width/2,(1-ndc.y)*height/2))
          }
        }else world.push({mesh,box})
      }
    })
    assert.deepEqual(targets.map(e=>e.k).sort(),[0,1,2],label+' must exercise all three fittings on the tall jamb')
    if(label==='forecourt'){
      const plate=targets.find(o=>o.k===0).mesh,shaft=world.find(({mesh,box})=>lockType(mesh.geometry)===3&&
        Math.abs(mesh.matrixWorld.elements[12]-pillarX)<.04&&box.max.y>t.h+8)?.mesh
      assert(shaft,'no tall jamb behind the lock')
      const face=plate.matrixWorld,normal=new T.Vector3(0,0,1).transformDirection(face),q=new T.Vector3()
      const probe=new T.Raycaster(q,normal.clone().negate(),0,1),vertex=plate.geometry.attributes.position
      function toStone(local){
        q.copy(local).applyMatrix4(face).addScaledVector(normal,.4)
        return (probe.intersectObject(shaft,false)[0]?.distance??Infinity)-.4
      }
      for(const y of [.25,.5,.75]){
        const gap=toStone(new T.Vector3(0,y,0)),depth=new T.Vector3().setFromMatrixScale(face).z
        assert(gap>0&&gap<depth+.002,'the back of the outer lock must seat on the jamb, not float')
      }
      for(let i=0;i<vertex.count;i++){
        const p=new T.Vector3().fromBufferAttribute(vertex,i)
        if(Math.abs(p.z)<.0001)assert(toStone(p)>.002,'the shaft clips the front of the lock')
      }
      for(const {mesh,k} of targets.filter(t=>t.k!==0)){
        const a=mesh.geometry.attributes.position,centre=new T.Vector3().setFromMatrixPosition(face)
        let nearest=Infinity
        for(let i=0;i<a.count;i++)nearest=Math.min(nearest,q.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).sub(centre).dot(normal))
        assert(nearest>=-.001&&nearest<.005,names[k]+' must touch the face of the plate')
      }
    }
    const ray=new T.Raycaster(),seen=[0,0,0],all=[0,0,0],hits=[]
    for(let y=Math.max(0,Math.floor(pixels.min.y));y<Math.min(height,Math.ceil(pixels.max.y));y++)
      for(let x=Math.max(0,Math.floor(pixels.min.x));x<Math.min(width,Math.ceil(pixels.max.x));x++){
        ray.setFromCamera(tmp.set(2*(x+.5)/width-1,1-2*(y+.5)/height),view);ray.far=Infinity
        let closest=Infinity,part=-1
        for(const {mesh,k} of targets){
          hits.length=0;ray.intersectObject(mesh,false,hits)
          if(hits.length&&hits[0].distance<closest){closest=hits[0].distance;part=k}
        }
        if(part<0)continue
        all[part]++;ray.far=closest-.0001
        if(!world.some(({mesh,box})=>{
          if(!ray.ray.intersectsBox(box))return false
          hits.length=0;ray.intersectObject(mesh,false,hits);return hits.length>0
        }))seen[part]++
      }
    assert(all.reduce((a,b)=>a+b,0)>18,label+' did not sample the lock silhouette')
    if(t===trigger)for(let i=0;i<3;i++)assert(seen[i]>2,label+' cannot see the '+names[i]+': '+seen)
    else assert.deepEqual(seen,[0,0,0],label+' sees the back of the outer lock: '+seen)
  }
  gate.open=wasOpen
}

// The following geometry and placement sweep covers the whole late-game map.
for(const g of w.tideSeals)g.open=true
// Keep the whole axis through each open gateway passable, including ramps.
for(const {cell,other,nx,nz,x,z} of map.arches){
  for(let k=-38;k<=38;k++){
    const u=x+k*.1*nx,v=z+k*.1*nz,h=map.floor(u,v,false,k===0?(cell.h+other.h)/2:k<0?cell.h:other.h)
    assert(map.clear(u,v,.29,0,h),'blocked gateway '+cell.id+'–'+other.id+' at '+k)
  }
}
for(const z of map.zones.values())for(const c of z.cells){
  if(!c.cut&&!c.steps)assert(map.clear(c.x,c.z,.29,0,c.h),'blocked centre '+c.id+'/'+c.cell)
}

// The gate buttresses stand on the road and pierce the wall walk above. Nobody
// walks into the stone. A save made inside it still loads and can only leave.
{
  const z=w.outer.trigger.z,at=(x,z,y)=>({x,y,z}),reach=(p,dx,dz)=>{map.walk(p,dx,dz);return p}
  let faces=0
  for(const h of [0,w.jump.from.h])for(const s of [-1,1])for(const x of [-6.3,6.3]){
    const near=h?0:8,saved=h?2.6:4.9,out=h?-s:s
    if(!map.at(x,z+s*near,h))continue // the street ends before the east pier
    faces++
    const p=reach(at(x,z+s*near,h),0,-out*8),face=h?2.19:6.45
    assert(Math.abs(p.z-z-s*(h?face-.29:face+.29))<.13,'walked into the gate buttress '+[x,h,s])
    for(const side of [-1,1]){
      const q=reach(at(x+side*4,z+s*(h?2.9:5.6),h),-side*8,0)
      if(map.clear(x+side*4,z+s*(h?2.9:5.6),.29,0,h))assert(Math.abs(q.x-x)>2,'walked into the gate buttress from its side '+[x,h,s])
    }
    const old=at(x,z+s*saved,h)
    assert(restoreCell(map,old),'an old save inside the buttress was refused')
    reach(old,0,out*3);reach(old,0,-out*3)
    assert(Math.abs(old.z-p.z)<.13,'a restored player can walk back into the stone')
  }
  assert.equal(faces,7)
  // Walk diagonally from the cut-away corner of the rendered mesh. An enclosing
  // rectangle would reject the starting point; crossed rectangles let the eye in.
  const corners=[0,0],ray=new T.Raycaster()
  for(const stone of gatePlinths)for(const y of [0,w.jump.from.h])for(const sx of [-1,1])for(const sz of [-1,1]){
    const {x,z}=stone.position,{x:rx,z:rz}=stone.scale
    const p=at(x+sx*(rx-.10),z+sz*(rz+.04),y)
    if(!map.at(p.x,p.z,y)||map.floor(p.x,p.z,false,y)!==y||!map.clear(p.x,p.z,.29,0,y))continue
    corners[Number(y>0)]++
    reach(p,-sx*.42,-sz*.42)
    ray.ray.origin.set(p.x,y+1.65,p.z)
    ray.ray.direction.set(sx/rx,0,sz/rz).normalize()
    assert(!ray.intersectObject(stone,false).length,'eye inside the bevel: '+[x,z,y,sx,sz])
    ray.ray.direction.negate()
    const gap=ray.intersectObject(stone,false)[0]?.distance
    assert(gap>=.29-1e-5&&gap<.55,'wrong player clearance at bevel: '+[x,z,y,sx,sz,gap])
  }
  assert.deepEqual(corners,[6,8])
  assert(!map.clear(3.29,z+4.8,.29,0,0)&&map.clear(2,z+4.8,.29,0,0),'gate basin')
}

// Check actual placement for authored chests, not just the position calculator.
run.begin()
for(const [id,cell,item] of [[2,1,'苔原猎装'],[2,2,'旅鸦软帽'],[12,1,'麻绳缠腕'],[50,7,'止水'],[55,1,'雾隐']]){
  const tile=map.zones.get(id).cells.find(t=>t.cell===cell)
  run.enter(tile,0)
  assert.equal(run.prompt(),'开启宝箱')
  const expected=outerChestSpot(map,tile)
  for(const yaw of [0,Math.PI]){
    const stage=new T.Scene(),field=fieldEvents(stage,run,kit,{brocade:new T.Texture()})
    field.update('walk',1,{x:tile.x,y:tile.h,z:tile.z},yaw)
    const gift=stage.children[0]
    assert(gift.visible)
    assert.deepEqual(gift.position.toArray(),[expected.x,expected.y,expected.z])
    assert.equal(gift.children[0].rotation.y,expected.yaw)
  }
  assert.equal(run.interact().loot.items[0].name,item)
  assert(!run.interact().ok,'double reward')
}
const caches=[...map.zones.values()].flatMap(z=>z.caches||[])
assert.equal(caches.length,67)
assert.equal(new Set(caches).size,67)
assert.equal(caches.filter(run.unopened).length,62)
for(const t of caches.filter(run.unopened)){
  run.enter({x:t.x,y:t.h,z:t.z},0)
  assert.equal(run.prompt(),'开启宝箱',t.zone.name)
  assert(run.interact().loot.items.length&&!run.unopened(t),t.zone.name)
  assert(!run.interact().loot?.items?.length,t.zone.name+' repeated loot')
}
// The room graph does not see the live boss. Start at birth and keep both
// furniture and field collisions active all the way through the throne room.
globalThis.document={querySelector:()=>null}
for(const mode of ['all-cards','challenge']){
  const hall=buildMap({...JSON.parse(read('area.json')),ruinedWorkshops:false}),stage=new T.Scene()
  const j=createJourney(JSON.parse(read('rules/world-map.json')),hall,null,782347,mode)
  buildCastle(stage,hall,kit,lighting(stage,{}))
  const texture=new T.Texture(),actors=fieldEvents(stage,j,kit,new Proxy({},{get:()=>texture}))
  const p={...beginWalk(j)},z=hall.zones.get(43).cells[1].z,gate=hall.curtain.gate
  let time=0,heard=0
  function walk(x,north){
    const dx=x-p.x,dz=north-p.z,n=Math.ceil(Math.hypot(dx,dz)*12)
    for(let i=0;i<n;i++){
      const a=p.x,b=p.z
      hall.walk(p,dx/n,dz/n,.29,actors.blocks)
      if(j.enter(p,0)?.mutter)heard++
      if(!j.state.battle)j.walkRisk(p,0,Math.hypot(p.x-a,p.z-b))
      if(!j.state.battle)j.fieldContact(p,0,time)
      actors.update(j.state.battle?'duel':'walk',time+=.05,p,0)
      if(j.state.battle){
        assert(!j.state.battle.roomBossId)
        while(j.state.battle)assert(j.dispatch({type:'auto'}).ok)
        assert.equal(j.receipt.outcome,'win')
        j.leave();j.enter(p,0)
      }
    }
    assert(Math.hypot(p.x-x,p.z-north)<.01,'blocked at '+[p.x,p.z])
  }
  const {jump,clock,winch,breach,outer}=hall.curtain
  let t=hall.at(p.x,p.z,p.y)
  const rooms=new Set([t.id])
  function reach(goal){
    const route=wallDirections(hall,goal)
    while(t!==goal){
      const next=route.get(t).to
      if(t===jump.from){
        assert.equal(j.interact().drop,next)
        Object.assign(p,{x:next.x,y:next.h,z:next.z})
        assert(j.enter(p,0).ok)
      }else walk(next.x,next.z)
      t=next
      rooms.add(t.id)
      if(j.prompt().includes('祈祷'))assert(j.interact().rest)
    }
  }
  reach(breach.trigger)
  assert.equal(heard,1)
  assert.equal(j.interact().talk,'listen')
  assert(!j.finishBarracks('breach'))
  reach(winch.trigger)
  assert(j.interact().cut&&winch.open)
  reach(outer.back)
  assert(j.clearedBoss(hall.zones.get(5).bossTile))
  assert.equal(j.interact().talk,'gate')
  assert(!j.finishBarracks('breach')&&j.finishBarracks('gate'))
  const risk=structuredClone(j.state.roomExploration.fieldRisk)
  reach(breach.trigger)
  assert.deepEqual(j.state.roomExploration.fieldRisk,risk,'no extra roaming roll on the way back to Juzo')
  assert.equal(heard,1)
  assert.equal(j.interact().talk,'breach')
  assert(!breach.open&&j.finishBarracks('breach')&&!j.finishBarracks('breach'))
  reach(clock.trigger)
  assert(j.interact().cut)
  const court=hall.zones.get(26).bossTile
  reach(court)
  assert(actors.blocks(court.x-3.35,court.z-2.84,p),'living lord in Crescent Court')
  reach(hall.zones.get(33).cells[0])
  assert(clock.open)
  for(const id of [84,637,642,648,5,38,840,22,489,491,495,37,92,26])assert(rooms.has(id))
  for(const id of [5,840,37])assert(j.clearedBoss(hall.zones.get(id).bossTile))
  assert(!rooms.has(445))
  assert.equal(j.state.node,33)
  walk(0,z+7.6)
  assert.equal(j.state.node,43)
  assert(!actors.blocks(0,z+2.87,p),'the throne aisle is clear')
  // Both side approaches to the gate remain clear.
  const x=-2.34+(mode==='challenge'?.32:-.32)
  walk(x,z+5.37);walk(x,z+.37);walk(0,z-1.97)
  walk(gate.trigger.x,gate.trigger.z)
  assert.equal(j.state.node,56)
  assert(!j.state.bosses['0:26']&&!gate.open)
  if(mode==='challenge'){
    assert.match(j.prompt(),/裂城兽/)
    assert(!j.interact().ok&&!gate.open&&!j.passage())
  }
  else assert(j.interact().ok&&gate.open&&j.passage()?.to===1)
}
delete globalThis.document

// Mirror travel uses the real host scene's doorway. Early visitors may
// collect the cache and turn back, but only the host can release the bolt.
const point=t=>({x:t.x,y:t.h,z:t.z})
for(const mode of ['challenge','all-cards']){
  const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
  const open=()=>createJourney(JSON.parse(read('rules/world-map.json')),buildMap({...JSON.parse(read('area.json')),ruinedWorkshops:false}),storage,221,mode)
  const j=open(),wall=j.map.curtain
  j.begin()
  const enter=t=>assert(j.enter(point(t),0)?.ok,t.zone.name)
  function through(t){
    const p=j.passage()
    assert(p?.end===t,t.zone.name+' missing passage')
    assert(j.travel(p.to,point(t),p.yaw).ok)
  }
  for(const g of wall.mirrors){
    const host=j.area(g.area)
    assert(wallDirections(j.map,g.landing).has(j.map.zones.get(g.reward).caches.find(j.unopened)))
    assert.equal(g.trigger.u+wallBays,g.lock.u+1)
    assert.equal(g.trigger.v,g.lock.v)
    assert.equal(g.trigger.h,g.lock.h)
    assert.equal(host.rear,g)
    assert(j.travelReason(0,point(g.landing)))
    enter(g.origin);through(g.landing)
    assert(j.travelReason(0,point(wall.gate.trigger)))
    enter(g.lock)
    assert(j.interact().loot.items.length)
    assert(!j.passage()&&!j.interact().ok&&!g.open)
    assert(!j.travel(g.area,point(g.trigger),0).ok)
    const early=open()
    early.enter(early.begin(),0)
    assert(!early.passage()&&!early.interact().ok)
    enter(g.landing);through(g.origin)
  }
  if(mode==='challenge')continue
  enter(wall.gate.trigger);assert(j.interact().ok)
  assert(j.travel(1,point(j.area(1).ports[0].cell),0).ok)
  for(const g of wall.mirrors){
    const host=j.area(g.area),t=g.trigger
    assert(!j.travel(g.area,point(t),0).ok)
    enterTower(j,g.area)
    const stage=new T.Scene()
    buildCastle(stage,host,kit,lighting(stage,{}))
    assert(host.clear(t.x,t.z,.29,0,t.h))
    enter(t)
    assert(!j.passage()&&j.interact().cut&&g.open)
    through(g.lock);through(t);through(g.lock)
    enter(g.landing);through(g.origin)
    assert(!j.travel(0,point(g.lock),0).ok,'map must not skip the mirror')
  }
  const restored=open()
  assert(restored.saved&&restored.map.curtain.mirrors.every(g=>g.open))
}
console.log('01 verified',map.zones.size,'rooms,',map.tiles.size,'cells,',map.steps.length,'stairs and five named rewards.')
await import('./check-way-signs.mjs')
await import('./check-workshop-pacing.mjs')
