// The one-way leaps of the Outer Wall on the shipped Yinling model and the real masonry: the five
// broken floors of the observatory workshop and the jump from the gatehouse to its roof.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {readSkeleton} from './dist/locomotion.js'
import {playableYinling} from './dist/yinling-model.js'
import {buildMap} from './dist/area.js'
import {buildCastle} from './dist/castle.js'
import {solidKit,fade,lerp,clamp} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {fallPose,fallProx,unsupported} from './dist/workshop-ruins-paths.js'
import {leapRide} from './dist/leap.js'

globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
const at=f=>new URL('./dist/'+f,import.meta.url),V=()=>new T.Vector3(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const glb=readFileSync(at('art/yinling/Yinling-Field.glb'))
const hero=playableYinling(await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),''))
const joints=['pelvis','head','right hand','left hand','right foot','left foot']
const {bones}=readSkeleton(hero.root.getObjectByName('Yinling playable model'))
const map=buildMap(JSON.parse(readFileSync(at('area.json')))),scene=new T.Scene()
const world=buildCastle(scene,map,solidKit(JSON.parse(readFileSync(at('sculta.json')))),lighting(scene,{}))
const {jump,ruins}=map.curtain,camera=new T.PerspectiveCamera(48,16/9,.035,180),player=V()
// Heel and ball of the approved boot in the ankle's frame.
const point=V(),sole=[V().set(0,-.1212,-.0197),V().set(0,-.117,.218),V().set(0,-.1129,.2358)]

// What is drawn around a place, as a tree of triangles. Asks whether any stands between two points.
function masonry(centre,far){
  // Keep indexed positions shared by all faces of this instance, in world-space doubles.
  // Each camera still snapshots exactly the first appearance of an opaque mesh/instance.
  const meshes=[],seen=new Set(),m=new T.Matrix4(),s=new T.Sphere(),a=V(),eye=new T.PerspectiveCamera(80,1.6,.035,180)
  let coordinateCount=0,indexCount=0
  for(const y of [2,-3,-7])for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
    eye.position.set(centre.x-dx*3,centre.y+y,centre.z-dz*3);eye.lookAt(centre.x+dx*2,centre.y+y-1,centre.z+dz*2);eye.updateMatrixWorld()
    world.update(eye.position,.1,eye,centre.y);scene.updateMatrixWorld()
    scene.traverseVisible(o=>{
      if(!o.isMesh||o.material.transparent||!o.layers.test(eye.layers))return
      const g=o.geometry,p=g.attributes.position,index=g.index
      if(!g.boundingSphere)g.computeBoundingSphere()
      for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
        m.copy(o.matrixWorld);if(o.isInstancedMesh)m.multiply(new T.Matrix4().fromArray(o.instanceMatrix.array,i*16))
        if(s.copy(g.boundingSphere).applyMatrix4(m).center.distanceTo(centre)-s.radius>far)continue
        const key=g.uuid+m.elements.map(x=>x.toFixed(2));if(seen.has(key))continue
        seen.add(key)
        const pos=new Float64Array(p.count*3)
        for(let j=0;j<p.count;j++)a.fromBufferAttribute(p,j).applyMatrix4(m).toArray(pos,3*j)
        const corners=new Uint32Array(index?index.count:p.count)
        for(let j=0;j<corners.length;j++)corners[j]=coordinateCount+3*(index?index.getX(j):j)
        meshes.push([pos,corners]);coordinateCount+=pos.length;indexCount+=corners.length
      }
    })
  }
  const pos=new Float64Array(coordinateCount),face=new Uint32Array(indexCount)
  let start=0,head=0
  for(const [v,c] of meshes){pos.set(v,start);start+=v.length;face.set(c,head);head+=c.length}
  meshes.length=0
  const tree=list=>{
    const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
    for(const t of list)for(let j=0;j<3;j++){
      const offset=face[t+j]
      for(let k=0;k<3;k++){const x=pos[offset+k];b[k]=Math.min(b[k],x);b[k+3]=Math.max(b[k+3],x)}
    }
    if(list.length<9)return {b,list}
    const k=[0,1,2].sort((x,y)=>b[y+3]-b[y]-b[x+3]+b[x])[0],mid=t=>pos[face[t]+k]+pos[face[t+1]+k]+pos[face[t+2]+k]
    list.sort((x,y)=>mid(x)-mid(y));const half=list.length>>1
    return {b,parts:[tree(list.subarray(0,half)),tree(list.subarray(half))]}
  }
  const order=new Uint32Array(face.length/3)
  for(let i=0;i<order.length;i++)order[i]=i*3
  const root=tree(order),ray=new T.Ray(),corner=[V(),V(),V()],hit=V()
  return (from,to)=>{
    const length=from.distanceTo(to),o=from.toArray(),d=to.clone().sub(from).divideScalar(length),e=d.toArray(),open=[root]
    ray.set(from,d)
    while(open.length){
      const {b,list,parts}=open.pop();let lo=0,hi=length
      for(let k=0;k<3;k++){const u=(b[k]-o[k])/e[k],v=(b[k+3]-o[k])/e[k];lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))}
      if(lo>hi)continue
      if(parts){open.push(...parts);continue}
      for(const t of list){corner.forEach((c,i)=>c.fromArray(pos,face[t+i]));if(ray.intersectTriangle(...corner,false,hit)&&hit.distanceTo(from)<length-.02)return true}
    }
    return false
  }
}
const quarries=new Map(ruins.drops.concat(null).map(ruin=>{
  const lip=ruin?fallPose(ruin,0):{x:jump.edge.x-.7,z:jump.from.z}
  return [ruin,masonry(V().set(lip.x,ruin?ruin.high.h-4:jump.from.h-1,lip.z),ruin?11:14)]
}))
const upper=V(),lower=V()
// Is there stone within a hand's breadth of the height a boot or her weight rests at?
// Three close rays, since one can slip through the seam of two slabs.
const stoneUnder=(ruin,p,y)=>[0,.013,-.017].some(d=>quarries.get(ruin||null)(upper.set(p.x+d,y+.25,p.z-d),lower.set(p.x+d,y-.2,p.z-d)))

function leap(name,{ruin,start,heading,hz=60,view}){
  player.copy(start)
  camera.position.set(start.x-Math.sin(heading)*3.6,start.y+1.6,start.z-Math.cos(heading)*3.6)
  camera.lookAt(start.x,start.y+1.1,start.z);camera.updateMatrixWorld()
  const to=ruin?ruin.low:jump.to,ride=leapRide({player,heading,camera,to,ruin,edge:jump.edge.x,map}),{approach,off,touch,spring,down,end,cut}=ride.marks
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
        // The player may park her with a heel over the brink; give her one step to leave it.
        // At a run the toes may already reach past the lip as she takes off.
        if(t>.15&&(ruin||t<off-.06||t>=down))for(const p of pads)if(p.y<floor+.012)assert(stoneUnder(ruin,p,floor),`${name}: her ${side} boot stands on nothing at ${t.toFixed(3)} s`)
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
  // From beside the hole, where the straight way to the lip crosses the gap.
  if(ruin.high.id===987)leap(name+' round the hole',{ruin,start:V().set(86.15,26.88,-431.58),heading:0})
  leap(name+' from afar',{ruin,start:from(.8,inward),heading:inward,hz:24})
}
for(const [name,x,hz,view] of [['roof',31.9,60,true],['roof from the west',27.4,60],['roof at the edge',33.4,60],['roof, slow phone',30.4,20]])
  leap(name,{start:V().set(x,jump.from.h,jump.from.z),heading:Math.PI/2,hz,view})
// Reduced motion lands at once.
for(const ruin of [ruins.drops[0],null]){
  player.set(ruin?fallPose(ruin,0).x:31,(ruin?ruin.high:jump.from).h,ruin?fallPose(ruin,0).z:jump.from.z)
  const ride=leapRide({player,heading:0,camera,to:ruin?ruin.low:jump.to,ruin,edge:jump.edge.x,map}),land=ruin?fallPose(ruin,1):jump.to
  assert(ride(Infinity));assert(Math.hypot(player.x-land.x,player.z-land.z)<1e-6&&Object.values(camera.position).every(v=>typeof v!=='number'||Number.isFinite(v)))
}

// She must never vanish behind stone: not while the camera leaves the player's own view, not in
// the leap, not while it hands back. The collision map does not know every stone, so ask the
// drawn triangles, on every frame, from every side the player may have been looking.
// The walking camera of game.js: distance, shoulder, height and the shorter arm at a wall.
function walkingView(yaw,dist,pitch=.095){
  const base=lerp(lerp(1.603,1.249,clamp((dist-.67)/1.1)),.914,fade(dist,1.66,3.07)),lift=.32*fade(dist,.68,1.57),side=.384*Math.min(1,dist/1.33),arm=Math.min(pitch,.046)
  const pivot=V().set(player.x,player.y+base+lift,player.z),path=V().set(-Math.sin(yaw)*Math.cos(arm)*dist+Math.cos(yaw)*side,-Math.sin(arm)*dist,Math.cos(yaw)*Math.cos(arm)*dist+Math.sin(yaw)*side),q=V()
  let amount=1
  for(let j=1;j<=44&&amount===1;j++){
    q.copy(pivot).addScaledVector(path,j/44)
    if(!map.clear(q.x,q.z,.24,q.y-player.y-.78*(1-j/44),player.y)||map.at(q.x,q.z,player.y)&&q.y<map.floor(q.x,q.z,false,player.y)+.24)amount=Math.min(.9999,Math.max((j-1)/44,3.55/dist))
  }
  camera.position.copy(pivot).addScaledVector(path,Math.min(1,amount));camera.position.y-=lift*(1-fade(dist*amount,3.55,5.4))
  camera.rotation.set(pitch,-yaw,0,'YXZ');camera.updateMatrixWorld()
}
const marks=[1.55,1.2,.9,.45,.12],spot=V()
function lostFrames(hidden,{ruin,start,yaw,dist,hz,pitch,ground=map}){
  const seen=()=>marks.filter(h=>!hidden(camera.position,spot.set(player.x,player.y+h,player.z))).length,lost=[]
  player.copy(start);walkingView(yaw,dist,pitch)
  const ride=leapRide({player,heading:Math.PI-yaw,camera,to:ruin?ruin.low:jump.to,ruin,edge:jump.edge.x,map:ground})
  for(let done=false,t=0;!done;){done=ride(1/hz);t+=1/hz;if(seen()<2)lost.push(t.toFixed(3))}
  const last=camera.position.clone()
  for(let t=1/hz;t<.75;t+=1/hz){walkingView(ride.view,dist,-.068);camera.position.lerp(last,1-fade(t,0,.71));if(seen()<2)lost.push('+'+t.toFixed(3))}
  return lost
}
// Every place she may start from: until she leaves the lip, there is floor under her.
function lostFooting(ruin,start,ground=map){
  player.copy(start);walkingView(0,3.4)
  const ride=leapRide({player,heading:Math.PI,camera,to:ruin?ruin.low:jump.to,ruin,edge:jump.edge.x,map:ground}),{approach,off,end}=ride.marks
  let lost=0
  for(let t=1/60;t<off-.12;t+=1/60){ride(1/60);if(unsupported(map.at(player.x,player.z,start.y),player.x,player.z,start.y)||!stoneUnder(ruin,player,start.y))lost++}
  return {lost,approach,end}
}
let rides=0,places=0,slowest=0
for(const ruin of [...ruins.drops,null]){
  const tile=ruin?.high||jump.from,lip=ruin?fallPose(ruin,0):{x:jump.edge.x-.7,z:jump.from.z},hidden=quarries.get(ruin)
  const legal=(x,z)=>(!ruin||fallProx(ruin,x,z))&&map.at(x,z,tile.h)===tile&&!unsupported(tile,x,z,tile.h)&&map.clear(x,z,.29,0,tile.h)
  // The lip, the way to it, and the outermost legal places around it.
  const starts=[[lip.x,lip.z],[(lip.x+tile.x)/2,(lip.z+tile.z)/2],[tile.x,tile.z]].filter(p=>legal(...p))
  for(let a=0;a<8;a++)for(let d=ruin?1.8:4.6;d>.4;d-=.1){const p=[lip.x+Math.sin(a*Math.PI/4)*d,lip.z+Math.cos(a*Math.PI/4)*d];if(legal(...p)){starts.push(p);break}}
  assert(starts.length>5)
  const centre=ruin?.clockFrame?lip:tile
  for(let x=-3.7;x<3.75;x+=.1)for(let z=-3.7;z<3.75;z+=.1)if(legal(centre.x+x,centre.z+z)){
    const at=V().set(centre.x+x,tile.h,centre.z+z),{lost,end}=lostFooting(ruin,at)
    places++;if(ruin)slowest=Math.max(slowest,end)
    assert(!lost,`${ruin?tile.id:'roof'}: she walks on air for ${lost} frames from (${at.x.toFixed(2)}, ${at.z.toFixed(2)})`)
  }
  if(ruin?.high.id===987){
    // The view that once swung through the wall. With no walls to ask, it still would.
    const bad={ruin,start:V().set(85.15,26.88,-433.08),yaw:.2,dist:3.4,hz:24}
    assert(lostFrames(hidden,{...bad,ground:Object.assign(Object.create(map),{clear:()=>true})}).length>4,'the known blind swing is no longer blind')
    assert.deepEqual(lostFrames(hidden,bad),[])
    // Walked round the gap by hand: x + 0.5 m, then x + 1 m and z + 0.5 m, then z + 1.5 m.
    const beside=V().set(86.15,26.88,-431.58),q=V().set(85.15,26.88,-433.08)
    for(const [x,z] of [[85.65,-433.08],[86.15,-432.58],[86.15,-431.58]])for(let i=0;i<60;i++){const dx=x-q.x,dz=z-q.z,f=Math.min(1,.1/(Math.hypot(dx,dz)||1));map.walk(q,dx*f,dz*f,.29)}
    assert(q.distanceTo(beside)<.02&&legal(q.x,q.z),'the place beside the hole can be walked to')
    assert(lostFooting(ruin,beside,Object.assign(Object.create(map),{clear:()=>true})).lost>4,'the straight way over the gap is no longer caught')
  }
  for(const [n,[x,z]] of starts.entries())for(let side=0;side<8;side++)for(const [k,dist] of [.54,1.62,3.4,5.4].entries()){
    if((n+side+k)%2&&!process.argv.includes('--full'))continue
    const hz=[60,24,20][(n+side+k)%3],yaw=side*Math.PI/4+.2,lost=lostFrames(hidden,{ruin,start:V().set(x,tile.h,z),yaw,dist,hz,pitch:side%3?.095:-.5})
    rides++
    assert(!lost.length,`${ruin?tile.id:'roof'}: stone hides her from (${x.toFixed(2)}, ${z.toFixed(2)}), yaw ${yaw.toFixed(2)}, ${dist} m, ${hz} Hz at ${lost}`)
  }
}
// A chest-return shot must frame the real character, not just a floating chest
// point. The 30° minimum lens in Settings used to crop both feet at impact;
// testing only that a ray can reach the torso missed the regression.
{
  const ruin=ruins.clockFrame.drop,f=ruins.clockFrame,lip=fallPose(ruin,0),hidden=quarries.get(ruin)
  const starts=[[0,0]]
  for(let a=0;a<8;a++)for(let d=1.8;d>.2;d-=.1){
    const x=Math.sin(a*Math.PI/4)*d,z=Math.cos(a*Math.PI/4)*d,u=lip.x+x,v=lip.z+z
    if(fallProx(ruin,u,v)&&map.at(u,v,lip.y)===ruin.high&&map.clear(u,v,.29,0,lip.y)){starts.push([x,z]);break}
  }
  assert(starts.length>=8,'sample the full supported rim, not just the clear centre')
  const skins=[];hero.root.traverse(o=>{if(o.isSkinnedMesh&&o.visible&&o.layers.isEnabled(0))skins.push(o)})
  assert(skins.length,'the shipped field meshes must be tested')
  const narrow=new T.PerspectiveCamera(30,9/16,.035,180),projected=V(),v=V(),p=V()
  let frames=0,vertices=0,contacts=0
  for(const [i,[x,z]] of starts.entries()){
    const hz=[60,24,30,20][i%4],lens=[30,48,74][i%3]
    camera.aspect=i%2?9/16:16/9;camera.fov=lens;camera.updateProjectionMatrix()
    player.set(lip.x+x,lip.y,lip.z+z)
    const heading=i*Math.PI/4
    camera.position.copy(player).add(V().set(0,1.6,3.6));camera.lookAt(player.x,player.y+1.1,player.z);camera.updateMatrixWorld()
    const ride=leapRide({player,heading,camera,to:ruin.low,ruin,edge:jump.edge.x,map}),marks=ride.marks
    for(let n=-40;n<0;n++){
      hero.root.position.copy(player);hero.root.rotation.y=heading
      hero.pose(9+n/hz,1/hz,0,0,0,0,null,0)
    }
    for(let t=0,done=false,n=0;!done;n++){
      done=ride(1/hz);t=Math.min(marks.end,t+1/hz);frames++
      assert.equal(camera.fov,lens,'do not override the selected lens')
      narrow.position.copy(camera.position);narrow.quaternion.copy(camera.quaternion);narrow.updateMatrixWorld()
      hero.root.position.copy(player);hero.root.rotation.y=ride.heading
      hero.pose(9+t,1/hz,ride.speed,0,0,0,null,ride.speed);hero.leap(ride.pose);hero.root.updateMatrixWorld(true)
      const frame=q=>{
        projected.copy(q).project(narrow)
        assert(projected.z>-1&&projected.z<1&&Math.abs(projected.x)<.98&&Math.abs(projected.y)<.98,
          '930 clockframe clips actor or landing at '+t.toFixed(3)+'s, '+hz+'Hz, '+lens+'°: '+projected.toArray())
      }
      for(const j of joints)frame(bones[j].getWorldPosition(v))
      // At the difficult landing frames and the whole trajectory, check the
      // actual skinned silhouette incl. hair, sleeves, both boots and cape.
      // The narrowest permitted lens+portrait width encloses these positions;
      // widening that lens or aspect mathematically cannot crop them.
      if(n%4===0||Math.abs(t-marks.touch)<.055||Math.abs(t-marks.down)<.055){
        for(const skin of skins)for(let k=0;k<skin.geometry.attributes.position.count;k++){
          frame(skin.getVertexPosition(k,v).applyMatrix4(skin.matrixWorld));vertices++
        }
      }
      const pads=['right','left'].map(side=>sole.map(s=>s.clone().applyMatrix4(bones[side+' foot'].matrixWorld)))
      for(const band of pads)for(const q of band)frame(q)
      const one= pads.some(band=>band.some(q=>!hidden(camera.position,q)))
      assert(one,'both boots hidden during the actual fall at '+t.toFixed(3))
      if(t>=marks.touch-.11&&t<marks.spring-.11||t>=marks.down-.11){
        const y=t<marks.spring?f.shelf.h:f.lower.h
        for(const band of pads)for(const q of band){
          p.copy(q);p.y=y+.035
          if(!f.at(p.x,p.z,y))continue
          frame(p);assert(!hidden(camera.position,p),'clockframe hides the landing beneath her boots');contacts++
        }
      }
    }
  }
  camera.aspect=16/9;camera.fov=48;camera.updateProjectionMatrix()
  assert(contacts>500,'inspect both contacts, including the old failing first landing')
  console.log('Clockframe full GLB/frustum:',starts.length,'legal rim starts,',frames,'frames,',vertices,'skinned vertices,',contacts,'visible landing samples; 30/48/74°; 20/24/30/60 Hz; unchanged lens and real boots in frame.')
}

console.log(places+' places to start from, floor under every step, longest drop '+slowest.toFixed(2)+' s')
console.log(rides+' views of the leaps, no frame with her behind stone')
console.log('Yinling leaps down '+ruins.drops.length+' broken floors and onto the observatory roof with planted boots and a clear view.')
