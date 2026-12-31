import * as T from './vendor/three.js'
import {V,clamp,fade} from './geometry.js'
import {characterModel} from './character-model.js'
import {flatRun,gaits} from './locomotion.js'

// Field inserts only. Dialogue, save/load, changing phase, encounters and the
// choice to watch the duel all belong to the chapter, *not* to this renderer.
const cues={
 'royal-tremor':[2.8,'fujino'],
 'juzo-under-rubble':[2,'juzo'], 'cooperative-rescue':[4.2,'juzo','fujino'],
 'show-collapsed-gate':[1.9], 'show-rubble-exit':[2.05],
 'plaza-view':[2.45], 'moonbreaker-view':[2.4,'moonbreaker','sosuke'],
 'show-first-impact':[3.2,'moonbreaker','sosuke'], 'distant-duel':[2.45,'moonbreaker','sosuke'],
 'distant-warning':[1.45,'sosuke','moonbreaker'],
 'diverge':[3.9,'moonbreaker','juzo','fujino'], 'crater-separation':[2,'juzo','fujino'],
 'eastward-departure':[0,'juzo'], 'front-gate-impact':[3.35,'moonbreaker'],
 'point-actual-slope':[2.8,'fujino'],
 'watch-sosuke':[1.7,'moonbreaker','sosuke'], 'gale-burst':[11,'moonbreaker','sosuke'],
 'moonbreaker-resists':[1.9,'moonbreaker','sosuke']
}
const impactCues=new Set(['royal-tremor','show-first-impact','diverge','front-gate-impact'])
const watchCues=new Set(['watch-sosuke','gale-burst','moonbreaker-resists'])
const ground=(map,x,z,h=0)=>V(x,map.floor(x,z,false,h),z)
const cell=(map,id,n=0)=>{
 const tile=map.zones.get(id)?.cells[n]
 if(!tile)throw Error('Missing workshop story room '+id+':'+(n+1))
 return ground(map,tile.x,tile.z,tile.h)
}
const face=(root,p)=>{root.rotation.y=Math.atan2(p.x-root.position.x,p.z-root.position.z)}
const aimAt=(cam,p,at,lens)=>{
 cam.position.copy(p);cam.lookAt(at);if(cam.fov!==lens){cam.fov=lens;cam.updateProjectionMatrix()}
 cam.updateMatrixWorld()
}
const offset=(p,x,y,z)=>V(p.x+x,p.y+y,p.z+z)
const gap=(a,b)=>Math.hypot(a.x-b[0],a.z-b[1])
const westWay=[[-7,-421.5],[-12,-421]],aroundRock=[...westWay,[-12,-419]]
// These marks bend around the three real heaps in the newly exposed east
// apron. Walking follows the current map, never an animation root teleport.
const eastWay=[[8,-427],[8,-432],[8.5,-438],[8.5,-442.8],[5,-444.3],
 [5,-447.8],[8.7,-448.7],[8.7,-453.9],[8.6,-456],[15.2,-456]]
function groundPath(map,position,route,speed,dt,index){
 let travel=speed*dt,metres=0,direction
 while(index<route.length&&travel>1e-6){
  const mark=route[index],dx=mark[0]-position.x,dz=mark[1]-position.z,d=Math.hypot(dx,dz)
  if(d<.017){index++;continue}
  const step=Math.min(travel,d,.16),x=position.x,z=position.z
  map.walk(position,dx*step/d,dz*step/d,.29)
  const advanced=Math.hypot(position.x-x,position.z-z)
  travel-=step;metres+=advanced
  if(advanced<1e-6)break
  direction=Math.atan2(position.x-x,position.z-z)
 }
 if(index<route.length&&gap(position,route[index])<.017)index++
 return {index,metres,direction,done:index===route.length}
}
function aimedRock(stage,position,tex){
 const geometry=new T.DodecahedronGeometry(1,0),m=new T.MeshStandardMaterial({
  color:0x81786d,roughness:.97,flatShading:true,...tex?.slate&&{map:tex.slate}
 })
 stage.garbage.push(geometry,m)
 const bits=[[0,.68,0,.88,.49,.54,.46],[-.72,.30,.13,.45,.31,.46,1.1],[.56,.24,.31,.29,.24,.46,2.6],
  [.9,.15,-.25,.25,.17,.22,.17],[-.17,.12,.79,.20,.15,.30,.31]]
 return bits.map(([x,y,z,sx,sy,sz,r])=>{
  const mesh=new T.Mesh(geometry,m);mesh.layers.enable(2);mesh.position.copy(position).add(V(x,y,z))
  mesh.rotation.set(r*.51,r,-r*.42);mesh.scale.set(sx,sy,sz);stage.prop.add(mesh)
  return {mesh,home:mesh.position.clone(),angle:mesh.rotation.z}
 })
}
function projectile(stage){
 const shapes=[new T.SphereGeometry(1,10,7),new T.IcosahedronGeometry(1,0)]
 const colors=[new T.MeshBasicMaterial({color:0xffcf82}),new T.MeshBasicMaterial({
  color:0xff802d,transparent:true,opacity:.47,depthWrite:false,blending:T.AdditiveBlending
 }),new T.MeshStandardMaterial({color:0x84796b,roughness:1,flatShading:true})]
 stage.garbage.push(...shapes,...colors)
 const orb=new T.Group(),core=new T.Mesh(shapes[0],colors[0]),halo=new T.Mesh(shapes[0],colors[1])
 core.scale.setScalar(.24);halo.scale.set(.43,.43,1.26);orb.add(core,halo);orb.visible=false;stage.prop.add(orb)
 const chunks=new T.InstancedMesh(shapes[1],colors[2],11),place=new T.Object3D()
 chunks.visible=false;chunks.frustumCulled=false;stage.prop.add(chunks)
 stage.disposers.push(()=>chunks.dispose())
 return {fly(source,target,u){
  orb.visible=true;chunks.visible=false;orb.position.lerpVectors(source,target,u)
  orb.position.y+=Math.sin(Math.PI*u)*Math.min(4.6,.047*source.distanceTo(target))
  orb.lookAt(target);orb.scale.setScalar(.84+.27*Math.sin(Math.PI*u))
 },land(target,t,reduced){
  orb.visible=false;chunks.visible=!reduced&&t<.88
  if(!chunks.visible)return
  for(let i=0;i<chunks.count;i++){
   const a=i*2.39996,dist=t*(1.5+(i%4)*1.2)
   place.position.set(target.x+Math.cos(a)*dist,target.y+.14+Math.max(0,(2.7+i%4)*t-7*t*t),target.z+Math.sin(a)*dist)
   place.rotation.set(i*.6+t*5,a+t*3,i*.41+t*2);place.scale.setScalar((.08+i%3*.075)*(1-fade(t,.5,.88)))
   place.updateMatrix();chunks.setMatrixAt(i,place.matrix)
  }chunks.instanceMatrix.needsUpdate=true
 }}
}
function stonePassage(map,exit){
 const r=map.curtain?.royal
 const e=r?.edge||r?.doorway
 if(!e)throw Error('Royal Works outside gate unavailable')
 const mark=exit?map.curtain.storyRoyalExit:map.curtain.storyRoyalGate
 return mark?V(mark.x,mark.y,mark.z):ground(map,e.x,e.z+(exit?1.6:0),e.base||0)
}
function slope(map){
 const step=map.arches.find(e=>e.stair?.rubble&&e.other.id===489)?.stair
 if(!step)throw Error('No ascended Royal rubble stair')
 // The first-hit points on the exposed physical face (not the occluded
 // top tread). Tie them to its measured span so a translated stair tracks.
 const x0=step.x-step.dx*step.length,mark=(u,d,lip)=>V(x0+step.dx*step.length*u,step.base+(step.h-step.base)*u-lip,step.z-d)
 return [mark(.00457,5.59,1.47),mark(.54116,5.44,1.344),mark(.96951,5.49,.373)]
}
function boneBy(model,key){
 const clean=s=>String(s||'').toLowerCase().replace(/[^a-z]/g,'')
 let hit
 model?.traverse(o=>{if(!hit&&o.isBone&&clean(o.userData.name||o.name)===key)hit=o})
 return hit
}
function bend(a,key,x,y,z){
 if(a.jointScene!==a.skin.scene){a.jointScene=a.skin.scene;a.bones=new Map()}
 if(!a.bones.has(key))a.bones.set(key,boneBy(a.jointScene,key))
 const b=a.bones.get(key)
 if(!b)return
 a.joints.push([b,b.quaternion.clone()])
 b.rotateX(x);b.rotateY(y);b.rotateZ(z)
}
function unbend(a){for(const [b,q]of a.joints)b.quaternion.copy(q);a.joints.length=0}
function pose(a,clip,age,progress){
 unbend(a)
 if(!a.skin.has(clip))throw Error('Missing story clip '+a.id+'/'+clip)
 a.skin.sample(clip,age,progress)
}

// Reuses the reviewed GaleBurst implementation and its real emitter pack.
// Its arena implementation also places an insert camera. Isolate that camera:
// once it computes a shot, the particle-facing camera remains the actual
// rampart view. Neither the arena camera nor an enemy hit receiver enters play.
function spectatorFx(gale,camera){
 const plate=new T.PerspectiveCamera(camera.fov,camera.aspect,camera.near,camera.far)
 plate.lookAt=()=>{plate.position.copy(camera.position);plate.quaternion.copy(camera.quaternion)}
 const dummyShadow=new T.Object3D()
 return (age,at)=>{
  plate.aspect=camera.aspect
  gale.draw(age,plate,dummyShadow,at,false)
 }
}
function makeCast(id,factory){
 const root=new T.Group(),model=new T.Group();root.name='Workshop story '+id;root.add(model)
 if(id==='moonbreaker')model.scale.setScalar(1.72)
 const skin=factory(id,model)
 return {id,root,model,skin,joints:[],distance:0,run:null,loaded:null,ready:null}
}
export function createWorkshopCinematics({scene,camera,hero,tex,getMap,isFirstPerson,
 modelFactory=characterModel,loadGale=async(skin,signal)=>(await import('./sosuke-gale.js')).galeBurst(skin,signal)}){
 let current=null,held=new Map(),release=null
 const mapFor=s=>getMap?.()||s.ctx.map
 function drop(id){const a=held.get(id);if(a){unbend(a);a.skin.stop();a.root.removeFromParent();held.delete(id)}}
 function clear(){clearTimeout(release);release=null;for(const id of [...held.keys()])drop(id)}
 function actor(s,id){
  if(!held.has(id))held.set(id,makeCast(id,modelFactory))
  const a=held.get(id);a.root.visible=false;s.prop.add(a.root)
  a.root.rotation.set(0,0,0);a.model.rotation.set(0,0,0);a.model.position.set(0,0,0)
  a.distance=0;unbend(a);s.actors[id]=a
  // Refresh an upgraded actor only before a take; running state is scoped to
  // the mounted body, so a quality-tier swap cannot animate a disposed mesh.
  if(!a.ready)a.ready=Promise.resolve(a.skin.start()).then(ok=>{
   if(!ok||!a.skin.scene)throw Error('Unavailable story cast '+id)
   return true
  })
  return a.ready
 }
 function startMarks(s){
  const {cue,actors:a,ctx:c}=s,m=mapFor(s),p=c.player,w=m.curtain
  if(!w)throw Error('Workshop shot outside the Outer Wall')
  const at=(id,x,z,h=0)=>{if(a[id])a[id].root.position.copy(ground(m,x,z,h))}
  if(a.moonbreaker||a.sosuke){
   const court=m.zones.get(26),middle=court.center||court.cells[4]
   // Keep both fighters on the real western half of the court. The
   // standing oak stays between the forecourt and the duel without
   // covering Sosuke or Moonbreaker's face from the wall lookout.
   at('moonbreaker',middle.x-4.9,middle.z-2.8,middle.h)
   at('sosuke',middle.x-4.15,middle.z+2.65,middle.h)
   if(a.moonbreaker&&a.sosuke){face(a.moonbreaker.root,a.sosuke.root.position);face(a.sosuke.root,a.moonbreaker.root.position)}
   s.target=V(middle.x-4.55,middle.h+2.15,middle.z-.55)
  }
  if(cue==='royal-tremor'){at('fujino',p.x+.86,p.z-.74,p.y);face(a.fujino.root,p)}
  if(cue==='juzo-under-rubble'||cue==='cooperative-rescue'){
   const tile=cell(m,752)
   s.pin=offset(tile,.28,0,-.68);at('juzo',s.pin.x+.05,s.pin.z-.45)
   s.stones=aimedRock(s,offset(s.pin,0,0,.16),tex)
   at('fujino',s.pin.x+.87,s.pin.z+.90);if(a.fujino)face(a.fujino.root,s.pin)
   s.help=[s.pin.x-.53,s.pin.z+.93];s.cameraFrom=offset(s.pin,-1.86,1.67,2.51)
  }
  if(cue==='distant-warning'||cue==='moonbreaker-view')s.firstEye=offset(p,0,1.68,0)
  if(cue==='show-first-impact'||cue==='diverge'||cue==='front-gate-impact'){
   const door=w.storyEntrance,road=w.tree.edge
   s.strike=cue==='show-first-impact'?ground(m,road.x,road.z+.80):cue==='front-gate-impact'?ground(m,door.x,door.z):ground(m,2,-420.5)
   s.strike.y+=cue==='front-gate-impact'?2:.24;s.fire=projectile(s);face(a.moonbreaker.root,s.strike)
  }
  if(cue==='diverge'&&!c.impactApplied){at('fujino',p.x+.52,p.z+.43,p.y);at('juzo',p.x+.78,p.z-.7,p.y)}
  if(cue==='crater-separation'||cue==='diverge'&&c.impactApplied){at('juzo',11,-419);at('fujino',-12,-419)}
  if(cue==='eastward-departure'){const pos=c.juzoArrived?eastWay.at(-1):[11,-419];at('juzo',...pos);s.arrived=!!c.juzoArrived}
  if(cue==='point-actual-slope'){s.slope=slope(m);at('fujino',p.x-.75,p.z+.35,p.y);face(a.fujino.root,s.slope[1])}
  if(watchCues.has(cue))s.eye=V(-24.6,32.98,-375)
  for(const who of Object.values(a)){who.root.visible=true}
 }
 function cleanup(s,success,error){
  if(current!==s)return
  current=null
  s.ctx.signal?.removeEventListener('abort',s.abort)
  s.controller.abort()
  s.gale?.dispose();s.gale=null
  for(const a of Object.values(s.actors)){
   unbend(a);a.root.visible=false;a.root.removeFromParent();a.model.position.set(0,0,0);a.model.rotation.set(0,0,0)
  }
  for(const fn of s.disposers)fn()
  for(const g of s.garbage)g.dispose()
  s.prop.removeFromParent()
  // Changing the world at impact is final; cancellation *before* that point
  // rolls back uncommitted staging. Never return the player to an open pit.
  if(!success&&!s.applied&&!s.ctx.impactApplied&&(s.cue==='diverge'||s.cue==='cooperative-rescue'))s.ctx.player.copy(s.start)
  hero.root.visible=s.heroVisible;hero.root.position.copy(s.ctx.player);hero.root.quaternion.copy(s.heroFacing)
  hero.firstPerson?.(s.first)
  hero.pose?.(0,0,0)
  camera.position.copy(s.camPos);camera.quaternion.copy(s.camRot);camera.fov=s.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  // Ordinary exploration need not keep ticking the insert merely to retire
  // a large rig after the last page. Release on quality/room teardown too.
  if(held.size){clearTimeout(release);release=setTimeout(()=>{if(!current)clear()},8000);release.unref?.()}
  if(error){clear();s.ctx.onError?.(error)}
  else if(success)s.ctx.onComplete?.(s.cue)
 }
 function fireImpact(s){
  if(s.applied||s.ctx.impactApplied)return
  if(!impactCues.has(s.cue)||!s.ctx.onImpact)throw Error('No story impact receiver: '+s.cue)
  s.applied=true
  try{if(s.ctx.onImpact(s.cue)===false)throw Error('Workshop phase rejected: '+s.cue)}catch(e){s.applied=false;throw e}
 }
 function play(cue,ctx){
  if(!Object.hasOwn(cues,cue)||current||ctx.signal?.aborted)return false
  const [span,...cast]=cues[cue],prop=new T.Group(),first=isFirstPerson?.()??false
  const s=current={ctx,cue,span,cast,prop,actors:{},garbage:[],disposers:[],time:0,ready:false,
   controller:new AbortController(),progress:{},distance:{},blocked:{},start:ctx.player.clone(),heroFacing:hero.root.quaternion.clone(),
   first,heroVisible:hero.root.visible,camPos:camera.position.clone(),camRot:camera.quaternion.clone(),fov:camera.fov,
   reduced:ctx.motion===false||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
  prop.name='Workshop insert: '+cue;scene.add(prop);clearTimeout(release);release=null
  s.abort=()=>cleanup(s,false);ctx.signal?.addEventListener('abort',s.abort,{once:true})
  // Keep shared cast between consecutive pages but release characters no
  // longer used by the current shot, particularly both large distant rigs.
  for(const id of held.keys())if(!cast.includes(id))drop(id)
  try{
   const waiting=cast.map(id=>actor(s,id))
   const loaded=Promise.all(waiting)
   try{startMarks(s);hero.firstPerson?.(false)}catch(e){loaded.catch(()=>{});throw e}
   s.promise=loaded.then(async()=>{
    if(current!==s)return
    if(cue==='gale-burst'){
     const g=await loadGale(s.actors.sosuke.skin,s.controller.signal)
     if(current!==s){g.dispose();return}
     s.gale=g;prop.add(g.layer);s.drawGale=spectatorFx(g,camera);s.span=g.span
    }
    if(current===s)s.ready=true
   }).catch(e=>{if(current===s)cleanup(s,false,e)})
  }catch(e){cleanup(s,false,e)}
  return true
 }
 function step(s,id,route,speed,dt,draw){
  const p=id==='hero'?s.ctx.player:s.actors[id].root.position,m=mapFor(s),root=id==='hero'?hero.root:s.actors[id].root
  const result=groundPath(m,p,route,speed,dt,s.progress[id]||0)
  s.progress[id]=result.index;s.distance[id]=(s.distance[id]||0)+result.metres
  s.blocked[id]=!result.done&&dt&&result.metres<.00001?(s.blocked[id]||0)+dt:0
  if(s.blocked[id]>.38)throw Error('Workshop physical path obstructed: '+s.cue+'/'+id+' at '+p.x.toFixed(2)+','+p.z.toFixed(2))
  if(draw){
   if(result.direction!=null)root.rotation.y=result.direction
   if(id==='hero'){
    root.position.copy(p);root.visible=true;hero.pose?.(s.time,dt,dt?result.metres/dt:0)
   }else{
    const a=s.actors[id],walking=result.metres>1e-6
    pose(a,id==='juzo'?'Unarmed':walking?'Run Free':'Unarmed',s.time)
    if(id==='juzo'&&walking){
     if(a.loaded!==a.skin.scene){a.loaded=a.skin.scene;a.run=flatRun(a.loaded,gaits.juzo)}
     a.run(s.distance[id])
    }
   }
  }
  return result.done
 }
 function strike(s,t,launch,hit,draw){
  if(!draw)return
  const boss=s.actors.moonbreaker
  pose(boss,t<hit?'Roar':'Idle',t, t<hit?clamp((t-(launch-.667))/1.333):null)
  if(t>=launch&&!s.source){
   // Sample the reviewed maximum jaw opening even on a dropped display frame.
   pose(boss,'Roar',.667,.667/1.333);boss.root.updateWorldMatrix(true,true)
   const jaw=boneBy(boss.skin.scene,'jaw');if(!jaw)throw Error('Moonbreaker/Jaw unavailable')
   s.source=jaw.localToWorld(V(0,.04,.25))
  }
  if(t>=hit)s.fire.land(s.strike,t-hit,s.reduced)
  else if(s.source)s.fire.fly(s.source,s.strike,fade(t,launch,hit))
 }
 function drawFrame(s,t,dt,draw){
  const {cue,ctx:c,actors:a}=s,p=c.player,m=mapFor(s),cam=camera
  let end=t>=s.span
  if(draw)hero.root.visible=false
  const lens=(wide=49)=>Math.min(94,2*Math.atan(Math.tan(wide*Math.PI/360)*Math.max(1,1.35/(cam.aspect||1.35)))*180/Math.PI)
  const eye=(v,at,f=49)=>{if(draw)aimAt(cam,v,at,lens(f))}
  if(cue==='royal-tremor'){
   const spring=s.reduced?0:Math.sin(Math.PI*clamp(t/2.75))**1.5
   const eye0=offset(p,Math.sin(t*29)*.145*spring,1.62+Math.sin(t*21)*.105*spring,.06)
   eye(eye0,offset(a.fujino.root.position,0,1.37,-.48),57)
   if(draw){pose(a.fujino,'Guard',t,clamp(t/.9));cam.rotateZ(spring*.046*Math.sin(t*20))}
   if(t>=.82)fireImpact(s)
  }else if(cue==='juzo-under-rubble'||cue==='cooperative-rescue'){
   const work=cue==='cooperative-rescue'
   let helpAge=0,lift=0
   if(work){
    // Approach the actual trapped man, then both helpers brace while the
    // same block visibly tips away. Shared poses until the dedicated #607.
    const done=step(s,'hero',[s.help],3.45,dt,draw)
    if(done&&s.helpReadyAt==null)s.helpReadyAt=t
    helpAge=s.helpReadyAt==null?0:t-s.helpReadyAt;lift=fade(helpAge,.82,2.56)
    end=done&&helpAge>=3.8
    if(draw&&done){face(hero.root,s.pin);hero.pray?.(.35+.71*fade(helpAge,.25,1.2)-.66*fade(helpAge,2.56,3.65))}
   }
   if(draw){
    const j=a.juzo;pose(j,'Unarmed',t)
    bend(j,'spine',.36*(1-lift),0,-.25*(1-lift));bend(j,'head',-.15*(1-lift),.12,0)
    j.model.rotation.z=.22*(1-lift);j.root.rotation.y=.16
    if(a.fujino){
     pose(a.fujino,'Unarmed',t);const force=Math.sin(Math.PI*fade(helpAge,.22,3.40))
     bend(a.fujino,'spine',.26*force,0,0);bend(a.fujino,'rightarm',-.78*force,0,.22*force);bend(a.fujino,'leftarm',-.72*force,0,-.24*force)
    }
    for(const [i,r] of s.stones.entries()){
     r.mesh.position.copy(r.home).add(V(lift*(-1.13-i*.13),.28*Math.sin(lift*Math.PI),lift*(.42+i*.06)))
     r.mesh.rotation.z=r.angle+lift*(.66+i*.12)
    }
   }
   eye(s.cameraFrom,offset(s.pin,0,.94,0),50)
  }else if(cue==='show-collapsed-gate'||cue==='show-rubble-exit'){
   const exit=cue==='show-rubble-exit',to=stonePassage(m,exit)
   // Two reads of the same royal gate: the collapsed centre, then the
   // person-sized gap in its south panel. Keep both in the same eyeline.
   eye(offset(p,0,1.63,exit?.46:.12),offset(to,0,exit?.79:1.44,0),exit?38:50)
  }else if(cue==='plaza-view'){
   eye(offset(p,0,1.74,0),V(1.4,.47,-418.5),57)
  }else if(cue==='moonbreaker-view'||cue==='distant-duel'||cue==='distant-warning'){
   if(draw){
    pose(a.moonbreaker,cue==='distant-duel'?'Swipe':'Idle',t,cue==='distant-duel'?clamp(t/1.067):null)
    pose(a.sosuke,cue==='distant-warning'?'Idle':'gale_01',t,cue==='distant-warning'?null:clamp(t/.705))
   }
   // The oak remains in the wide establishing view. A later, real field
   // camera over the south lip reads their opposing silhouettes more clearly.
   eye(cue==='moonbreaker-view'?s.firstEye:V(-9.8,3.65,-461.8),s.target,cue==='moonbreaker-view'?23:51)
  }else if(cue==='show-first-impact'||cue==='front-gate-impact'){
   const third=cue==='front-gate-impact',mark=third?1.72:1.55
   if(!c.impactApplied){
    strike(s,t,.72,mark,draw)
    if(t>=mark)fireImpact(s)
   }
   if(draw&&a.sosuke)pose(a.sosuke,'gale_03',t,clamp(t/.705))
   const from=third?offset(p,-1,2.22,1.65):V(-4.4,3.9,-450.4)
   const sweep=s.reduced?1:fade(t,.48,mark)
   eye(from,s.target.clone().lerp(offset(s.strike,0,.54,0),sweep),third?59:53)
   if(c.impactApplied)end=t>=.75
  }else if(cue==='diverge'){
   if(!c.impactApplied){
    // Real locomotion is a prerequisite for the second impact, not something
    // performed after the crater has already replaced the walking surface.
    const escaping=t>=.32
    if(escaping&&!s.applied){
     const h=step(s,'hero',westWay,7.1,dt,draw)
     const f=step(s,'fujino',aroundRock,7.55,dt,draw)
     const j=step(s,'juzo',[[11,-419]],6.7,dt,draw)
     if(h&&f&&j&&!s.landTime)s.landTime=Math.max(t,2.55)
    }else if(draw){hero.root.position.copy(p);hero.root.visible=true;hero.pose?.(t,0,0)}
    const hit=s.landTime??Math.max(t+.04,2.55)
    strike(s,t,.77,hit,draw)
    if(s.landTime&&t>=s.landTime)fireImpact(s)
    if(s.applied)end=t>=s.landTime+.62
    else end=false
   }else end=t>.85
   eye(V(2.2,6.85,-407.6),V(.3,.52,-420.25),75)
  }else if(cue==='crater-separation'){
   if(draw){pose(a.juzo,'Ready',t);pose(a.fujino,'Unarmed',t);face(a.juzo.root,p);face(a.fujino.root,a.juzo.root.position)}
   eye(offset(p,-.42,1.97,.45),offset(a.juzo.root.position,0,1.34,0),54)
  }else if(cue==='eastward-departure'){
   end=false
   if(!s.arrived&&step(s,'juzo',eastWay,5.74,dt,draw)){
    const at=a.juzo.root.position,tile=m.at(at.x,at.z,at.y)
    if(tile!==m.zones.get(92).cells[0])throw Error('Juzo did not physically enter 92:1')
    if(!c.onJuzoArrived)throw Error('No receiver for Juzo at the Observatory')
    if(c.onJuzoArrived({zone:0,node:92,cell:1,x:at.x,y:at.y,z:at.z,walk:true})===false)throw Error('Workshop rejected the Juzo arrival receipt')
    s.arrived=true;s.enteredAt=t
   }
   const j=a.juzo.root.position
   eye(V(7.4,2.97,-452.6),offset(j,0,1.15,0),63)
   end=s.arrived&&(c.juzoArrived||t-(s.enteredAt??t)>=.21)
  }else if(cue==='point-actual-slope'){
   if(draw){
    pose(a.fujino,'Salute',t,clamp(t/1.6));const u=fade(t,.18,.79)
    bend(a.fujino,'rightarm',-.83*u,.06,-.13*u)
   }
   // The low, middle and high spines are visible from this real forecourt
   // spot. The pan first indicates the foot, then follows the broken ridge.
   const door=m.curtain.storyEntrance,fixed=V(door.x-3.8,1.62,door.z+3.2)
   const eye0=offset(p,0,1.62,0).lerp(fixed,s.reduced?1:fade(t,.25,.97))
   const [foot,mid,crest]=s.slope
   const at=s.reduced?mid:offset(a.fujino.root.position,0,1.54,0).lerp(foot,fade(t,.26,1.05)).lerp(mid,fade(t,1.05,1.55)).lerp(crest,fade(t,1.85,2.62))
   eye(eye0,at,s.reduced?28:50-22*fade(t,.55,1.60))
  }else if(watchCues.has(cue)){
   eye(s.eye,s.target,18)
   if(draw){
    pose(a.moonbreaker,'Idle',t)
    if(cue==='gale-burst'){s.drawGale(Math.min(t,s.span),s.target)}
    else pose(a.sosuke,'Idle',t)
   }
  }
  if(draw)c.onProgress?.(t)
  return end
 }
 function advance(s,dt,draw){
  try{
   s.time+=dt
   if(drawFrame(s,s.time,dt,draw)&&current===s)cleanup(s,true)
  }catch(e){if(current===s)cleanup(s,false,e)}
 }
 function tick(dt){
  const s=current
  if(!s)return false
  if(s.ready)advance(s,Math.min(.12,Math.max(0,dt)||0),true)
  return true
 }
 function skip(){
  const s=current
  if(!s)return false
  // Advance *the same* collision paths and compulsory receipts, without
  // allocating draw calls or waiting for network. No destination assignment.
  for(let n=0;current===s&&n<2400;n++)advance(s,1/60,false)
  if(current===s)cleanup(s,false,Error('Workshop cue did not finish on skip: '+s.cue))
  return true
 }
 function dispose(){if(current)cleanup(current,false);clear()}
 return {play,tick,skip,dispose,get active(){return current?.cue||null},get ready(){return !!current?.ready}}
}
