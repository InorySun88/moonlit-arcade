import assert from 'node:assert/strict'
import {readdirSync,readFileSync,statSync} from 'node:fs'
import {tracks} from './dist/music/tracks.js'
import {songOrder} from './dist/music-box.js'
import * as T from './dist/vendor/three.js'
import {buildMap,span} from './dist/area.js'
import {cellarFloor} from './dist/cellar-floor.js'
import {floorAt} from './dist/atlas.js'
import {rise} from './dist/tower.js'
import {buildCastle,worldMaps} from './dist/castle.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import {lighting} from './dist/light.js'
import {solidKit} from './dist/geometry.js'
import data from './dist/area.json' with {type:'json'}
import parts from './dist/sculta.json' with {type:'json'}
const manifest=JSON.parse(readFileSync('dist/game.webmanifest','utf8'))
assert.deepEqual(readdirSync('dist/music').filter(s=>s.endsWith('.mp3')).sort(),tracks.map(t=>t.id+'.mp3').sort())
assert.equal(new Set(tracks.map(t=>t.id)).size,tracks.length)
assert.equal(new Set(tracks.map(t=>t.cover)).size,tracks.length)
assert.equal(tracks.filter(t=>t.id.startsWith('C')).length,55)
assert.deepEqual(tracks.filter(t=>!t.id.startsWith('C')).map(t=>t.id),['B02','B04','B05','B06','B12','B14','B22','B24'])
for(const t of tracks)assert(t.duration>0&&statSync('dist/'+t.cover).size>0,t.id)
const shuffled=songOrder(tracks,tracks[5],true)
assert.equal(shuffled[0],tracks[5])
assert.deepEqual(new Set(shuffled),new Set(tracks))
assert.deepEqual(songOrder(tracks.slice(0,1),tracks[5],true),[tracks[0]])
assert.deepEqual([manifest.display,manifest.orientation],['fullscreen','any'])
for(const {src,sizes} of manifest.icons){
  const png=readFileSync('dist/'+src)
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes)
}
const area=buildMap(data),kit=solidKit(parts),scene=new T.Scene()
const textures=[...portraitMaps,...worldMaps]
// The original fox face study is preserved in artwork.json and in the shipped
// art archive, but court faces use faces/muses. Do not fetch it before play.
assert.deepEqual(readdirSync('dist/textures').filter(s=>s.endsWith('.webp')).sort(),[...textures,'fox'].map(k=>k+'.webp').sort())
assert.equal(new Set(textures.map(k=>k.split('-').pop())).size,textures.length)
const castle=buildCastle(scene,area,kit,lighting(scene,{}))
assert.deepEqual([area.zones.size,area.tiles.size,area.arches.length],[510,5160,593])
area.curtain.cup.open=area.curtain.hoist.open=true
const visited=new Set(),queue=[area.at(0,0)]
let routes=0
while(queue.length){
  const c=queue.pop()
  if(visited.has(c))continue
  visited.add(c)
  assert(c.zone.en&&area.clear(c.x,c.z,.29,0,c.h),c.zone.name)
  for(const [dx,dz] of [[span,0],[-span,0],[0,span],[0,-span]]){
    const next=area.at(c.x+dx,c.z+dz,c.h)
    const p={x:c.x,z:c.z,y:c.h}
    const door=area.arches.some(a=>a.cell===c&&a.other===next||a.cell===next&&a.other===c)
    const allowed=next&&(c.id===next.id||door)
    for(let i=0;i<100;i++){
      const y=p.y
      area.walk(p,dx/100,dz/100)
      assert(Math.abs(y-p.y)<.075,'discontinuous step')
    }
    const exit=area.walls.find(w=>w.cell===c&&w.exit&&dx===span*w.nx&&dz===span*w.nz)
    if(exit){assert(area.at(p.x,p.z,p.y)?.tower);continue}
    assert(area.at(p.x,p.z,p.y)===(allowed?next:c),'Traversal from '+c.id+' to '+next?.id+' at '+[c.x,c.z]+' via '+[dx,dz])
    if(door)routes++
    if(allowed)queue.push(next)
  }
}
assert.equal(visited.size,5160)
assert.equal(routes,1186)
assert.equal(area.walls.filter(w=>w.exit).length,4)
assert.equal(area.steps.filter(s=>s.large).length,261)
// The first rendered slab already rises one step above the lower landing.
const keep=cellarFloor({id:10,floors:[]})
assert.equal(keep.steps.length,20)
assert.equal(keep.steps.reduce((n,s)=>n+s.count,0),3360)
for(const map of [cellarFloor(),keep])for(const s of map.steps)for(let i=0;i<s.count;i++){
  const d=s.length*(i+.5)/s.count,x=s.x-d*s.dx,z=s.z-d*s.dz,top=s.h-i*.16
  assert(Math.abs(map.floor(x,z,true,top)-top)<.002,'survey tread below slab')
  assert(Math.abs(map.floor(x,z,false,top)-(top-.08))<.002,'survey walking slope')
  assert.equal(floorAt(map,map.at(x,z,top),x,z,top),1+Math.round((top-.08)/rise),'survey minimap floor')
}
assert.equal(new Set(Array.from(area.zones.values(),z=>z.level)).size,40)
function walkTo(p,x,z){
  const dx=x-p.x,dz=z-p.z,steps=Math.ceil(Math.hypot(dx,dz)/.072)
  for(let i=0;i<steps;i++){
    const old=p.y
    area.walk(p,dx/steps,dz/steps)
    assert(Math.abs(p.y-old)<.071,'vertical step on a landing')
  }
  assert(Math.hypot(x-p.x,z-p.z)<.01,'blocked on way to '+[x,z]+' at '+[p.x,p.y,p.z])
}
const path=[[0,7.6],[0,21.42]]
const player={x:0,y:0,z:7.6}
walkTo(player,0,21.42)
for(let floor=1;floor<4;floor++){
  const land=[[10.5,21.42],[10.5,15.2],[0,15.2]]
  for(const point of land)walkTo(player,...point)
  path.push(...land)
  assert(Math.abs(player.y-floor*rise)<.001)
  const p={...player}
  const way=floor<3?[[floor===1?-15.2:-30.4,15.2]]:[[-38,15.2],[-38,28.6],[-53.2,28.6],[-53.2,15.2]]
  for(const point of way)walkTo(p,...point)
  assert.equal(area.at(p.x,p.z,p.y).id,58-floor)
  for(const point of [...way.reverse(),[0,15.2]])walkTo(p,...point)
  if(floor!==3){walkTo(player,0,21.42);path.push([0,21.42])}
}
const upper={x:0,y:rise*3,z:21.42}
area.walk(upper,6,0)
assert(upper.x<1.9,'top floor must leave the stairs open')
for(const point of path.reverse())walkTo(player,...point)
assert.equal(player.y,0)
console.log('Walked up and down four stacked galleries and crossed all three bridges in both directions.')
castle.update(new T.Vector3(0,1,0))
const batches=scene.children.filter(o=>o.isInstancedMesh&&o.name==='Castle masonry')
const visible=batches.filter(o=>o.visible)
assert(visible.length>0&&visible.length<batches.length)
for(const o of visible){
  assert(o.count>0&&o.count<=o.instanceMatrix.count)
  for(const a of [o.instanceMatrix,o.instanceColor])assert.equal(a.updateRanges[0].count,o.count*a.itemSize)
}
castle.update(new T.Vector3(5000,1,5000))
assert(batches.every(o=>!o.visible&&!o.count),'distant geometry still submitted')
const tex=Object.fromEntries(portraitMaps.map(key=>[key.split('-').at(-1),new T.Texture()]))
const y=createYinling(tex,kit)
scene.add(y.root)
y.root.updateMatrixWorld(true)
let triangles=0,chin=Infinity,crown=-Infinity
const soles=[],v=new T.Vector3()
y.root.traverse(obj=>{
  if(!obj.isMesh)return
  const g=obj.geometry
  for(const [name,attr] of Object.entries(g.attributes)){
    assert.equal(attr.count,g.attributes.position.count,name)
    assert(attr.array.every(Number.isFinite),name)
  }
  for(let i=0;i<g.index.count;i++)assert(g.index.array[i]<g.attributes.position.count)
  const {skinWeight:weight,skinIndex:idx,position:p}=g.attributes
  for(let i=0;i<p.count;i++){
    const h=p.getY(i)
    crown=Math.max(crown,h)
    if(obj.material.map===tex.anime){
      chin=Math.min(chin,h)
      if(h<157){
        // Stay inside the painted V of the chin, even on the underside seen from below.
        const {uv}=g.attributes,u=uv.getX(i),v=uv.getY(i)
        assert(v<.18&&Math.abs(u-.5)+.008<1.26*v,'chin UV outside the painted jaw')
      }
    }
    if(h<8.5)soles.push([obj,i,p.getX(i)<0?0:1])
    let sum=0
    for(let j=0;j<4;j++){
      assert(idx.array[i*4+j]<obj.skeleton.bones.length)
      const w=weight.array[i*4+j]
      assert(w>=0&&w<=1)
      sum+=w
    }
    assert(Math.abs(sum-1)<1e-6,'skin weights')
  }
  triangles+=g.index.count/3
})
// The reference spans about eight heads. Check the bind pose independently of camera perspective.
const heads=crown/(crown-chin)
assert(heads>7.83&&heads<8.32,'head to body ratio '+heads)
function contacts(map){
  const low=[Infinity,Infinity]
  for(const [mesh,i,side] of soles){
    mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
    const floor=map?map.floor(v.x,v.z,true,y.root.position.y):0
    low[side]=Math.min(low[side],v.y-floor)
  }
  return low
}
assert(contacts().every(h=>Math.abs(h)<.0015),'boot soles in idle pose')
let time=0
for(const speed of [.41,1.69,4.15]){
  const dt=speed>2?1/47:1/30
  let flight=false
  for(let k=0;k<96;k++){
    y.root.position.z+=speed*dt
    y.pose(time+=dt,dt,speed,0,0,0,()=>0)
    if(k<48)continue
    y.root.updateMatrixWorld(true)
    const low=Math.min(...contacts())
    assert(low>=-.002&&low<.06,'boot contact at '+speed+' m/s')
    if(speed<2)assert(low<.002,'support foot off floor during walk')
    if(low>.015)flight=true
  }
  assert.equal(flight,speed>2,'only the run has an airborne beat')
}
// The same flight of 28 treads in both directions, sampled at heel and toe.
const stair=area.steps.find(s=>s.large&&s.dz===-1)
const feet=['left foot','right foot'].map(n=>y.root.getObjectByName(n))
for(const sign of [-1,1]){
  const p=y.root.position,dt=1/60
  p.set(stair.x,sign>0?stair.h:stair.base,stair.z+(sign>0?-1:stair.length+1))
  y.root.rotation.y=sign>0?0:Math.PI
  for(let i=0;i<295;i++){
    area.walk(p,0,sign*1.69*dt)
    y.pose(time+=dt,dt,1.69,0,0,0,(x,z,tread=true)=>100*(area.floor(p.x+sign*x*.01,p.z+sign*z*.01,tread,p.y)-p.y))
    let low=Infinity
    for(const foot of feet)for(const [z,h] of [[-1.7,11],[21.73,10.61],[23.5,9.93]]){
      foot.localToWorld(v.set(0,-h,z))
      low=Math.min(low,v.y-area.floor(v.x,v.z,true,p.y))
    }
    assert(low>-.017&&low<.041,'step contact '+low)
  }
}
// Check the skinned heel edges on a turn and the knees on a sprint.
const west=area.steps.find(s=>s.dx===-1&&s.base===0)
function stairPose(dt,speed,turn=0,map=area){
  const p=y.root.position,a=y.root.rotation.y,c=Math.cos(a),s=Math.sin(a)
  y.pose(time+=dt,dt,speed,turn,0,0,(x,z,tread=true)=>
    100*(map.floor(p.x+(x*c+z*s)*.01,p.z+(z*c-x*s)*.01,tread,p.y)-p.y))
  y.root.updateMatrixWorld(true)
  assert(feet.every(f=>Math.abs(f.parent.rotation.x)<145*Math.PI/180),'knee folded on stairs')
  const low=contacts(map)
  assert(Math.min(...low)>-.02,'boot through stair '+low)
  if(!speed&&dt===1)assert(Math.max(...low)<.01,'boot above stair '+low)
}
for(let i=0;i<24;i++){
  const p=y.root.position
  p.set(west.x+west.length*14.5/west.count,0,west.z)
  p.y=area.floor(p.x,p.z,false,west.base)
  y.root.rotation.y=i*Math.PI/12
  stairPose(1,0)
}
for(let i=0;i<45;i++){
  if(i<15){
    y.root.rotation.y+=Math.PI/15
    area.walk(y.root.position,Math.sin(y.root.rotation.y)*.36/60,Math.cos(y.root.rotation.y)*.36/60)
    stairPose(1/60,.36,1)
  }else stairPose(1/60,0)
}
assert(Math.max(...contacts(area))<.01,'boot above stair after stopping')
for(const sign of [1,-1]){
  const p=y.root.position
  p.set(sign>0?1.28:9.52,sign>0?0:rise,21.42)
  y.root.rotation.y=sign*Math.PI/2
  stairPose(1,0)
  for(let i=0;i<110;i++){
    const speed=4.15*(1-Math.exp(-13*(i+1)/60))
    area.walk(p,sign*speed/60,0)
    stairPose(1/60,speed)
  }
}
// Stop and turn on all twenty keep flights, including the stacked burial stairs.
for(const s of keep.steps){
  const d=s.length*(s.count/2+.5)/s.count
  const p=y.root.position
  p.set(s.x-d*s.dx,s.h-.16*(s.count/2+.5),s.z-d*s.dz)
  for(let k=0;k<8;k++){
    y.root.rotation.y=s.angle+k*Math.PI/4
    stairPose(1,0,0,keep)
  }
}
console.log('Grounded boots during stair turns and stops, bounded knee flexion on tower sprints.')
y.root.position.setScalar(0);y.root.rotation.y=0
for(const pose of [{},{draw:1},{guard:1},{wind:1},{swing:1,charge:1},{follow:1},{hit:1},{dodge:1},{fall:1},{win:1},{cast:1}]){
  y.combat(2.7,pose)
  y.root.updateMatrixWorld(true)
  assert(Math.abs(Math.min(...contacts()))<.002,'combat foot contact '+JSON.stringify(pose))
  assert(y.grip.getWorldPosition(v).y>.38,'combat hand height')
  if(pose.fall)assert(y.head.getWorldPosition(v).y<1.13,'defeat pose')
}
// Brake into a reversal, accelerate out, then interrupt a stop. The supporting
// leg must shorten its step without pulling the torso down in a single frame.
y.pose(0,1,0)
const dt=1/60
let speed=0,previousHead
const lastStep=feet.map(foot=>foot.getWorldPosition(new T.Vector3()))
for(const [frames,wish,turn] of [[47,1.69,0],[15,.36,1],[51,4.15,0],[7,0,0],[39,1.69,0],[45,0,0]]){
  for(let i=0;i<frames;i++){
    speed+=(wish-speed)*(1-Math.exp(-13*dt))
    const heading=y.root.rotation.y+=turn*Math.PI/15
    y.root.position.x+=Math.sin(heading)*speed*dt
    y.root.position.z+=Math.cos(heading)*speed*dt
    y.pose(time+=dt,dt,speed,turn,0,0,()=>0,wish)
    const head=y.head.getWorldPosition(v).y
    if(previousHead!=null)assert(Math.abs(head-previousHead)<.025,'head height discontinuity')
    previousHead=head
    for(const [i,foot] of feet.entries()){
      foot.getWorldPosition(v)
      assert(lastStep[i].distanceTo(v)<.221,'foot position discontinuity')
      lastStep[i].copy(v)
    }
    assert(lastStep[0].distanceTo(lastStep[1])>.068,'boots crossed during turn')
  }
}
y.root.updateMatrixWorld(true)
assert(contacts().every(h=>Math.abs(h)<.0015),'both heels settle after braking')
console.log(heads.toFixed(2)+' heads, unit skin weights, grounded boots, '+textures.length+' local textures.')
console.log('All 5160 cells reachable, 1186 door directions tested, intact walls, '+triangles+' character triangles.')
