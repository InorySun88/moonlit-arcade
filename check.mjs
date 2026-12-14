import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {buildMap,span} from './dist/area.js'
import {buildCastle,worldMaps} from './dist/castle.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import {lighting} from './dist/light.js'
import {solidKit} from './dist/geometry.js'
import data from './dist/area.json' with {type:'json'}
import parts from './dist/sculta.json' with {type:'json'}
const area=buildMap(data),kit=solidKit(parts),scene=new T.Scene()
const textures=[...portraitMaps,...worldMaps]
assert.deepEqual(readdirSync('dist/textures').filter(s=>s.endsWith('.webp')).sort(),textures.map(k=>k+'.webp').sort())
assert.equal(new Set(textures.map(k=>k.split('-').pop())).size,textures.length)
const castle=buildCastle(scene,area,kit,lighting(scene,{}))
assert.deepEqual([area.zones.size,area.tiles.size,area.arches.length],[52,205,63])
const visited=new Set(),queue=[area.at(0,0)]
let routes=0
while(queue.length){
  const c=queue.pop()
  if(visited.has(c))continue
  visited.add(c)
  assert(c.zone.en&&area.clear(c.x,c.z,.29),c.zone.name)
  for(const [dx,dz] of [[span,0],[-span,0],[0,span],[0,-span]]){
    const next=area.at(c.x+dx,c.z+dz)
    const p={x:c.x,z:c.z,y:c.h}
    const door=area.arches.some(a=>a.cell===c&&a.other===next||a.cell===next&&a.other===c)
    const allowed=next&&(c.id===next.id||door)
    for(let i=0;i<100;i++){
      const y=p.y
      area.walk(p,dx/100,dz/100)
      assert(Math.abs(y-p.y)<.075,'discontinuous step')
    }
    assert.equal(area.at(p.x,p.z),allowed?next:c,'Traversal from '+c.id+' to '+next?.id+' at '+[c.x,c.z]+' via '+[dx,dz])
    if(door)routes++
    if(allowed)queue.push(next)
  }
}
assert.equal(visited.size,205)
assert.equal(routes,126)
castle.update(new T.Vector3(0,1,0))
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
    if(obj.material.map===tex.anime)chin=Math.min(chin,h)
    if(h<1.55||h<6&&p.getZ(i)>18)soles.push([obj,i,p.getX(i)<0?0:1])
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
function contacts(){
  const low=[Infinity,Infinity]
  for(const [mesh,i,side] of soles){
    mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
    low[side]=Math.min(low[side],v.y)
  }
  return low
}
assert(contacts().every(h=>Math.abs(h)<.0015),'boot soles in idle pose')
let time=0
for(const speed of [1.69,4.15]){
  const dt=(speed>2?2.35:1.41)/speed/32
  for(let k=0;k<96;k++){
    y.pose(time+=dt,dt,speed)
    if(k<64)continue
    y.root.updateMatrixWorld(true)
    const low=Math.min(...contacts())
    assert(low>=-.002&&low<.06,'boot contact at '+speed+' m/s')
    if(speed<2)assert(low<.002,'support foot off floor during walk')
  }
}
for(const pose of [{},{draw:1},{guard:1},{wind:1},{swing:1,charge:1},{follow:1},{hit:1},{dodge:1},{fall:1},{win:1},{cast:1}]){
  y.combat(2.7,pose)
  y.root.updateMatrixWorld(true)
  assert(Math.abs(Math.min(...contacts()))<.002,'combat foot contact '+JSON.stringify(pose))
  assert(y.grip.getWorldPosition(v).y>.38,'combat hand height')
  if(pose.fall)assert(y.head.getWorldPosition(v).y<1.13,'defeat pose')
}
console.log(heads.toFixed(2)+' heads, unit skin weights, grounded boots, '+textures.length+' local textures.')
console.log('All 205 cells reachable, 126 door directions tested, intact walls, '+triangles+' character triangles.')
