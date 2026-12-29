// The one-way leaps of the Outer Wall on the shipped Yinling model and the real masonry: the five
// broken floors of the observatory workshop and the jump from the gatehouse to its roof.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {playableYinling} from './dist/yinling-model.js'
import {buildMap} from './dist/area.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {fallPose} from './dist/workshop-ruins-paths.js'
import {leapRide} from './dist/leap.js'

globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
const at=f=>new URL('./dist/'+f,import.meta.url),V=()=>new T.Vector3(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const glb=readFileSync(at('art/yinling/Yinling-Field.glb'))
const hero=playableYinling(await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),''))
const bones={},joints=['pelvis','head','right hand','left hand','right foot','left foot']
hero.root.getObjectByName('Yinling playable model').children[0].traverse(o=>{if(o.isBone)bones[o.userData.name||o.name]=o})
const map=buildMap(JSON.parse(readFileSync(at('area.json')))),scene=new T.Scene()
const world=buildCastle(scene,map,solidKit(JSON.parse(readFileSync(at('sculta.json')))),lighting(scene,{}))
const {jump,ruins}=map.curtain,camera=new T.PerspectiveCamera(48,16/9,.035,180),player=V()
// Heel and ball of the approved boot in the ankle's frame.
const point=V(),sole=[V().set(0,-.11,-.017),V().set(0,-.106,.218)]

function leap(name,{ruin,start,heading,hz=60,view}){
  player.copy(start)
  camera.position.set(start.x-Math.sin(heading)*3.6,start.y+1.6,start.z-Math.cos(heading)*3.6)
  camera.lookAt(start.x,start.y+1.1,start.z);camera.updateMatrixWorld()
  const to=ruin?ruin.low:jump.to,ride=leapRide({player,heading,camera,to,ruin,edge:jump.edge.x}),{approach,off,touch,spring,down,end,cut}=ride.marks
  const standing=t=>{hero.root.position.copy(player);hero.root.rotation.y=ride.heading;hero.pose(t,1/hz,ride.speed,0,0,0,null,ride.speed)}
  for(let i=-40;i<0;i++)standing(i/hz+9)
  const prints=[[],[]],crouch=[],report={sink:0,slide:0,hover:0,twitch:0,turn:0,hidden:0,trail:0}
  const cloth=view&&(!ruin||ruin===ruins.drops[0])
  let last,facing=heading,lands=0,done=false,t=0
  for(let n=0;!done;n++){
    assert(n<hz*5,name+' never ends')
    done=ride(1/hz);t=Math.min(end,t+1/hz);if(ride.landed)lands++
    standing(9+t);hero.leap(ride.pose);hero.root.updateMatrixWorld(true)
    report.turn=Math.max(report.turn,Math.abs(wrap(ride.heading-facing))*hz);facing=ride.heading
    const now=joints.map(j=>hero.root.worldToLocal(bones[j].getWorldPosition(V())))
    if(last)report.twitch=Math.max(report.twitch,...now.map((p,i)=>p.distanceTo(last[i])*hz))
    last=now
    // The floor under each boot: the upper deck, then the hanging ledge, then the landing.
    const floor=t<off?start.y:ruin&&t>=touch&&t<spring?ruin.path[1][2]:t>=down?to.h:null
    if(floor!==null){const k=t<off?0:t<spring?1:2;crouch[k]=Math.min(crouch[k]??2,now[0].y)}
    for(const [i,side] of ['right','left'].entries()){
      const pads=sole.map(s=>s.clone().applyMatrix4(bones[side+' foot'].matrixWorld)),low=Math.min(...pads.map(p=>p.y))
      if(floor!==null){
        report.sink=Math.max(report.sink,floor-low)
        // Both boots carry her on the ledge until the left steps out, and again on the floor.
        const planted=ruin&&t>=touch+.06&&t<touch+.10?1:t>=down+.06&&t<end-.02?2:0
        if(planted&&!(i&&planted===2&&t>=down+.20)){
          report.hover=Math.max(report.hover,low-floor)
          const first=prints[i][planted]??=pads[1].clone()
          report.slide=Math.max(report.slide,Math.hypot(pads[1].x-first.x,pads[1].z-first.z))
        }
      }
    }
    if(t>off&&t<touch-1/hz)assert(player.y>(ruin?ruin.path[1][2]:to.h)-.001,name+' falls through')
    if(cloth&&floor!==null&&t>down&&n%3===0)hero.root.traverse(o=>{
      if(!o.isSkinnedMesh||!o.visible||!o.layers.isEnabled(0))return
      for(let i=0;i<o.geometry.attributes.position.count;i+=2)report.trail=Math.max(report.trail,floor-o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld).y)
    })
    if(view&&n%5===0){
      const chest=player.clone();chest.y+=1.05
      world.update(camera.position,1/12,camera,player.y);scene.updateMatrixWorld()
      const solid=[];scene.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent&&o.layers.test(camera.layers)){if(o.isInstancedMesh)o.computeBoundingSphere();solid.push(o)}})
      const far=camera.position.distanceTo(chest),hit=new T.Raycaster(camera.position,chest.clone().sub(camera.position).normalize(),.03,far-.3).intersectObjects(solid,false)[0]
      if(hit)report.hidden++
      const screen=chest.project(camera)
      assert(Math.abs(screen.x)<.75&&Math.abs(screen.y)<.75&&screen.z<1,`${name}: she leaves the picture at ${t.toFixed(2)} s`)
    }
  }
  const land=ruin?fallPose(ruin,1):{x:to.x,y:to.h,z:to.z}
  assert(Math.hypot(player.x-land.x,player.y-land.y,player.z-land.z)<1e-6,name+' misses the landing')
  assert.equal(ride.pose.weight,0,name+' keeps a pose after control returns')
  assert.equal(lands,ruin?2:1,name+' landing sounds')
  assert(end-approach<3.1,name+' holds the player too long: '+end)
  // She gathers before a standing leap and takes every landing with her knees.
  if(!ruin)crouch.splice(0,2)
  assert(crouch.every((y,i)=>y<(ruin&&!i?.87:.72)),name+' lands with straight legs '+crouch)
  const cm=Object.fromEntries(Object.entries(report).map(([k,v])=>[k,+v.toFixed(3)]))
  if(process.argv.includes('--report'))console.log(name,hz+' Hz',cm)
  assert(report.sink<.03,name+': a boot goes through the floor '+report.sink)
  assert(report.hover<.03&&report.slide<.03,name+`: planted boots hover ${report.hover} or slide ${report.slide}`)
  assert(report.twitch<11,name+': the pose jumps between frames '+report.twitch)
  assert(report.turn<13,name+': she spins '+report.turn)
  assert(report.trail<.04,name+': her coat goes through the floor '+report.trail)
  assert(!report.hidden,name+': masonry hides her in '+report.hidden+' pictures')
}
for(const ruin of ruins.drops){
  const lip=fallPose(ruin,0),name=ruin.high.id+'→'+ruin.low.id,inward=Math.atan2(lip.x-ruin.high.x,lip.z-ruin.high.z)
  const from=(d,a)=>V().set(lip.x-Math.sin(a)*d,ruin.high.h,lip.z-Math.cos(a)*d)
  leap(name,{ruin,start:from(.35,inward),heading:inward,view:true})
  leap(name+' at the lip',{ruin,start:from(0,inward),heading:inward+2.4})
  leap(name+' from afar',{ruin,start:from(.8,inward),heading:inward,hz:24})
}
for(const [name,x,hz,view] of [['roof',31.9,60,true],['roof from the west',27.4,60],['roof at the edge',33.4,60],['roof, slow phone',30.4,20]])
  leap(name,{start:V().set(x,jump.from.h,jump.from.z),heading:Math.PI/2,hz,view})
// Reduced motion lands at once.
for(const ruin of [ruins.drops[0],null]){
  player.set(ruin?fallPose(ruin,0).x:31,(ruin?ruin.high:jump.from).h,ruin?fallPose(ruin,0).z:jump.from.z)
  const ride=leapRide({player,heading:0,camera,to:ruin?ruin.low:jump.to,ruin,edge:jump.edge.x}),land=ruin?fallPose(ruin,1):jump.to
  assert(ride(Infinity));assert(Math.hypot(player.x-land.x,player.z-land.z)<1e-6&&Object.values(camera.position).every(v=>typeof v!=='number'||Number.isFinite(v)))
}
console.log('Yinling leaps down '+ruins.drops.length+' broken floors and onto the observatory roof with planted boots and a clear view.')
