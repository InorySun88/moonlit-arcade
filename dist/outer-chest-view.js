// Nearby, closed caches are scenery only. The original field prop still handles
// the occupied event cell, its spark, lid, light and opening animation.
import * as T from './vendor/three.js'
import {join} from './geometry.js'
import {span} from './area.js'
import {outerChestSpot} from './outer-chests.js'
import {installChestColourHook} from './ground-reflection.js'

const range=2*span,capacity=3
export function outerChestViews(scene,box){
  const group=new T.Group()
  group.name='Outer wall closed caches';group.visible=false;scene.add(group)
  // Snapshot the closed lid once, before the interactive prop can move/open.
  const parts=[],props=[]
  box.updateMatrixWorld(true)
  box.traverse(o=>{
    if(!o.isMesh)return
    if(!props.some(p=>p.material===o.material))props.push(o)
    parts.push([o.material,o.geometry,o.matrixWorld.clone()])
  })
  function prepare(){
    const byMaterial=new Map()
    for(const [m,g,matrix] of parts){
      if(!byMaterial.has(m))byMaterial.set(m,[])
      // These temporary surfaces need the buffers, not a rebuilt primitive mesh.
      byMaterial.get(m).push(new T.BufferGeometry().copy(g).applyMatrix4(matrix))
    }
    for(const [m,geos] of byMaterial){
      const mesh=new T.InstancedMesh(join(geos),m,capacity)
      mesh.layers.enable(2);mesh.count=0;group.add(mesh)
    }
    parts.length=0
  }
  // The first chest in sight must not stop the frame to link its shaders. Get the batches and the
  // interactive prop ready beforehand, one small step at a time. This runs at the end of the scene's
  // own colour pass, where the lights and the target are the ones the chests will be drawn with.
  // Textures are left to the first real draw: an upload may wait for every link still pending.
  function *ahead(renderer,camera){
    if(!group.children.length){prepare();yield}
    const meshes=[...group.children,...props],programs=new Set()
    for(const o of meshes){
      renderer.compile(o,camera,scene)
      programs.add(renderer.properties.get(o.material).currentProgram)
      yield
    }
    // A renderer can retire an individual variant (for example after a quality change).
    // Skip destroyed handles; never keep polling a link that cannot make progress.
    let pollsLeft=120
    for(const p of programs){
      while(p?.program&&!p.isReady()){
        if(--pollsLeft===0)return
        yield
      }
      if(p?.program){p.getUniforms();yield}
    }
  }
  let warmed=false
  function warm(){
    warmed=true
    let steps,registry,frame=0
    // Three replaces its material/program registry on restore, even when getContext()
    // returns the same JS object. Discard the old job: normal visible draws will rebuild
    // what they need. No canvas listener retains an abandoned field or renderer.
    function stop(){steps=registry=undefined;remove()}
    const remove=installChestColourHook(scene,(renderer,camera)=>{
      // Without this extension a link can only be waited for, so preparing early would just move the
      // long frame to players who may never see a chest. Leave everything to the first real draw.
      if(!renderer.extensions.has('KHR_parallel_shader_compile')){stop();return}
      if(steps&&registry!==renderer.properties){stop();return}
      if(++frame%4)return
      try{
        if(renderer.getContext().isContextLost()){stop();return}
        if(!steps){registry=renderer.properties;steps=ahead(renderer,camera)}
        if(steps.next().done)stop()
      }catch(error){
        // Only optional preparation is guarded, never the regular scene draw.
        stop();console.warn('Skipped outer chest shader preparation:',error)
      }
    })
  }
  const transform=new T.Object3D()
  let lastMap,lastTile,epoch,revision,x,z,candidates=[],shown=[],spots=new WeakMap(),doors=new WeakMap()
  function hide(){if(lastTile){group.visible=false;lastTile=null;shown=[]}}
  function doorway(map,a,b){
    let links=doors.get(a)
    if(!links)doors.set(a,links=new Map())
    if(!links.has(b)){
      const pair=e=>e.cell===a&&e.other===b||e.cell===b&&e.other===a
      // Curtain shortcuts are solid walls until their specific latch opens.
      const edge=map.arches.find(pair)||map.curtain.seals.find(s=>pair(s.edge))?.edge
      links.set(b,edge||null)
    }
    const e=links.get(b),gate=e?.seal||e?.gate
    return e&&(!gate||gate.open)
  }
  function visible(map,player,from,to,s){
    const dx=s.x-player.x,dz=s.z-player.z,d2=dx*dx+dz*dz
    if(d2>range*range)return false
    const steps=Math.max(1,Math.ceil(Math.sqrt(d2)/.32))
    let prev=from,crossed=false
    for(let i=0;i<=steps;i++){
      const f=i/steps,x=player.x+dx*f,z=player.z+dz*f,h=from.h
      const t=map.at(x,z,h),eye=player.y+1.38+(s.y+.57-player.y-1.38)*f-h
      if(!t||t.h!==h||t.zone!==from.zone&&t.zone!==to.zone||!map.clear(x,z,.07,eye,h))return false
      if(t.zone!==prev.zone){
        if(crossed||!doorway(map,prev,t))return false
        crossed=true
      }
      prev=t
    }
    return true
  }
  function update(map,tile,player,trip){
    if(map.area.id!==0){if(lastTile)hide();return}
    if(!warmed)warm()
    const changed=map!==lastMap||epoch!==map.curtain.revision
    if(changed){spots=new WeakMap();doors=new WeakMap();epoch=map.curtain.revision}
    if(changed||lastTile!==tile){
      candidates=[]
      // Search only the current 5×5 neighbourhood on this physical floor.
      for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
        const t=map.at(tile.x+a*span,tile.z+b*span,tile.h)
        if(t&&t!==tile&&t.h===tile.h&&t.zone?.caches?.includes(t))candidates.push(t)
      }
    }else if(revision===trip.revision&&(!candidates.length||
        (x-player.x)**2+(z-player.z)**2<.35**2))return
    lastMap=map;lastTile=tile;revision=trip.revision;x=player.x;z=player.z
    const next=[]
    for(const t of candidates){
      if(!trip.unopened(t))continue
      if(!spots.has(t))spots.set(t,outerChestSpot(map,t)||null)
      const s=spots.get(t)
      if(s&&visible(map,player,tile,t,s))next.push(s)
    }
    // Fixed-size batches, no extra lights or new texture. Current 01 rooms
    // contain up to three caches; prefer the nearest if a future room has more.
    if(next.length>capacity){
      const distance=s=>(s.x-x)**2+(s.z-z)**2
      next.sort((a,b)=>distance(a)-distance(b));next.length=capacity
    }
    if(shown.length===next.length&&shown.every((s,i)=>s===next[i]))return
    shown=next
    group.visible=next.length>0
    if(!group.visible)return
    if(!group.children.length)prepare()
    for(const mesh of group.children){
      mesh.count=next.length
      for(const [i,s] of next.entries()){
        transform.position.set(s.x,s.y,s.z);transform.rotation.y=s.yaw;transform.updateMatrix()
        mesh.setMatrixAt(i,transform.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
      mesh.boundingSphere=null
    }
  }
  return {update,hide}
}
