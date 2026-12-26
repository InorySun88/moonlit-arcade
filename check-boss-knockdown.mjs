// Knock every boss down and measure the finished figure: knees together, weight on the
// floor, head low, weapon lowered, and no limb snapping on the way.
// A rebuilt boss is covered as soon as createFoe returns her, with these joint names:
// hip/knee/ankle and shoulder/elbow/wrist (-1 is her right, 1 her left), "prop" for a held
// weapon, and the returned face.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {createFoe} from './dist/foes.js'
import {castellans} from './dist/rules/castellans.js'

const roster=['lord_0','secret_0_0','secret_0_1','secret_0_2','secret_0_3','secret_9_0',
  ...'ember thread tide frost raven moth bull gear grove drake'.split(' ').map(k=>'court_'+k),
  ...Object.keys(castellans).filter(id=>!/^secret_/.test(id)),
  ...Object.keys(castellans).filter(id=>/^secret_[1-8]_0$/.test(id)).flatMap(id=>[0,1,2].map(i=>id.slice(0,-1)+i))]
const same=(a,b)=>a.every((m,i)=>m.every((n,j)=>Math.abs(n-b[i][j])<1e-4))
const V=()=>new T.Vector3(),only=process.argv[2]?.split(',')
const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
const limbs=['knee -1','knee 1','ankle -1','ankle 1','elbow -1','elbow 1','wrist -1','wrist 1']
const falls=new Map()
const p=V()
let seated=0,armed=0
for(const id of only||roster){
  const boss=createFoe(id,tex),{root}=boss
  const joints=new Map()
  root.traverse(o=>{if(limbs.includes(o.name)||/^hip -?1$/.test(o.name))joints.set(o.name,o)})
  const at=()=>{
    root.updateMatrixWorld(true)
    const r={face:boss.face.localToWorld(V().set(0,163,3))}
    for(const [k,o] of joints)r[k]=o.getWorldPosition(V())
    return r
  }
  // Every part, standing and half way down, before she has ever fallen.
  const parts=[];root.traverse(o=>parts.push(o))
  const frame=low=>{
    boss.pose(3.1,0,0,0,0,low,0,'',0,null,0,low);root.updateMatrixWorld(true)
    return parts.map(o=>o.matrixWorld.elements.slice())
  }
  frame(0);const stood=frame(0),half=frame(.5)
  boss.pose(3.1);const up=at()
  boss.pose(3.1,0,0,0,0,1,0,'',0,null,0,1);const down=at()
  const legs=joints.has('knee 1')
  // Scarlet Briar drops into the pose of her own illustration, wide knee and all.
  // Her hand also settles over a few frames, so it is not compared part by part.
  const painted=id==='secret_0_0'
  assert(down.face.y>.3&&down.face.y<up.face.y*(legs?.72:.85),id+' is still up: '+down.face.y.toFixed(2)+' of '+up.face.y.toFixed(2))
  for(const [k,p] of Object.entries(down))assert(Number.isFinite(p.x+p.y+p.z)&&p.y>.015,id+' '+k+' under the floor')
  if(legs&&!painted){
    seated++
    const [a,b]=[down['knee -1'],down['knee 1']]
    // Bearing of both thighs and the gap across them, as seen from above.
    const thigh=s=>down['knee '+s].clone().sub(down['hip '+s]).setY(0).normalize()
    assert(thigh(-1).dot(thigh(1))>.78,id+' legs splayed')
    const ahead=thigh(-1).add(thigh(1)).normalize(),gap=Math.abs((b.x-a.x)*ahead.z-(b.z-a.z)*ahead.x)
    assert(gap<.34,id+' knees apart '+gap.toFixed(2))
    for(const s of [-1,1])assert(Math.min(down['knee '+s].y,down['ankle '+s].y)<.11,id+' leg in the air')
  }
  // Both hands stay below the crown. Nobody waves from the floor.
  for(const s of [-1,1])assert(down['wrist '+s].y<down.face.y+.12,id+' raised hand '+down['wrist '+s].y.toFixed(2))
  // A held weapon ends on the floor: lying there, standing on its heel, or driven in.
  const weapon=root.getObjectByName('prop')
  if(weapon){
    let low=Infinity
    weapon.traverse(o=>{
      const a=o.geometry?.attributes.position
      if(a)for(let i=0;i<a.count;i++)low=Math.min(low,p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).y)
    })
    const driven=V().set(0,1,0).transformDirection(weapon.matrixWorld).y<-.8
    assert(low<.05,id+' weapon in the air '+low.toFixed(2))
    assert(driven||low>-.05,id+' weapon through the floor '+low.toFixed(2))
    armed++
  }
  const mark=[...joints.keys()].flatMap(k=>down[k].toArray()).map(n=>Math.round(n*25)).join()
  assert(!falls.has(mark),id+' falls exactly like '+falls.get(mark));falls.set(mark,id)
  // The whole fall and the return, at the pace of the duel.
  const steps=25;let last=up
  for(const way of [1,-1])for(let i=0;i<=steps;i++){
    const u=i/steps,low=(way>0?u:1-u)**2*(3-2*(way>0?u:1-u))
    boss.pose(3.1,0,0,0,0,low,0,'',0,null,0,low)
    const now=at()
    for(const k of limbs)if(now[k]){
      const jump=now[k].distanceTo(last[k])
      assert(jump<.16,id+' '+k+' snaps '+jump.toFixed(2)+' m at '+(way>0?'':'-')+u)
      assert(now[k].y>.01,id+' '+k+' through the floor at '+u)
    }
    last=now
  }
  // Back on her feet nothing may be left over from the fall.
  if(!painted){
    frame(1);const again=frame(.5),back=(frame(.25),frame(0))
    assert(same(stood,back),id+' does not return to her stance')
    assert(same(half,again),id+' falls and rises through different poses')
  }
  // Defeat lowers the head from the same seat.
  boss.pose(3.1,0,0,0,.49);const beaten=at()
  if(legs)for(const k of ['knee -1','knee 1'])assert(beaten[k].distanceTo(down[k])<.04,id+' slides in defeat')
  assert(beaten.face.y<down.face.y+.03,id+' lifts her head in defeat')
  boss.release()
}
console.log(`${falls.size} bosses knocked down, ${seated+1} on their knees or hips, ${armed} weapons on the floor. Weight on the floor, legs together, hands lowered, no snapping.`)
// A new boss needs no pose of her own.
const {landingFor}=await import('./dist/knockdown.js')
assert.equal(landingFor('unknown',0).base,'side')
// The skin behind the knees is reshaped in every pose. What bends must be what is drawn.
for(const id of ['court_moth','lord_1','secret_1_0','court_ember']){
  const boss=createFoe(id,tex),shown=new Map()
  boss.pose(1)
  boss.root.traverseVisible(o=>{if(o.isMesh)shown.set(o.geometry.attributes.position,o.geometry.attributes.position.array.slice())})
  boss.pose(2,0,0,0,0,1)
  assert([...shown].some(([a,before])=>a.array.some((x,i)=>x!==before[i])),id+' knees do not bend')
  boss.release()
}
// Hair shades its own locks: the normals must equal those of three.js byte for byte, signed zeros included.
const {dressHair}=await import('./dist/hair.js'),{random}=await import('./dist/geometry.js')
const bytes=a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)
let combed=0
for(const [i,cut] of ['long','curls','waves','bob','braids','updo','ponytail'].entries()){
  const joint=()=>new T.Group(),color=new T.Color(0x5b3524)
  dressHair({tex,head:joint(),hair:joint(),front:joint(),rand:random(i),court:{color,accent:color,hair:cut,part:i%2?1:-1,length:20,fringe:i%6,wind:i%2===0},add(g){
    const plain=g.clone();plain.computeVertexNormals()
    assert(bytes(g.attributes.normal).equals(bytes(plain.attributes.normal)),cut+' hair normals');combed++
  }})
}
assert(combed>1000)
// Clothes, boots and ornaments use shorter routes to the same shapes. Three.js stays the reference, byte for byte.
const {tube,grid,sample,Spline}=await import('./dist/geometry.js')
const equal=(a,b,what)=>{
  for(const k of ['position','normal','uv','index']){
    const x=k==='index'?a.index:a.attributes[k],y=k==='index'?b.index:b.attributes[k]
    assert.equal(x.array.constructor,y.array.constructor,what+' '+k);assert(bytes(x).equals(bytes(y)),what+' '+k)
  }
}
const helix=Array.from({length:9},(_,i)=>[Math.sin(i),i*.3,Math.cos(i*1.7)])
const paths=[[[0,0,0],[0,1,0]],[[0,0,-.5],[0,-.06,0],[0,0,.5]],[[1,0,0],[1,0,0],[2,0,0]],[[0,0,0],[-1,0,0],[1,0,0]],helix]
// Keep the original helper's implicit radius (Three defaults undefined to 1).
// Explicit zero and negative radii are valid and must not be replaced by 1.
const probe=paths[1],referenceTube=r=>new T.TubeGeometry(new T.CatmullRomCurve3(probe.map(p=>new T.Vector3(...p))),probe.length*2,r,6)
for(const [label,actual,expected] of [
  ['omitted',tube(probe),referenceTube()],['undefined',tube(probe,undefined),referenceTube()],
  ['zero',tube(probe,0),referenceTube(0)],['negative',tube(probe,-.125),referenceTube(-.125)],
]){
  assert(actual.attributes.position.array.every(Number.isFinite),label+' tube positions')
  equal(actual,expected,'tube radius '+label);actual.dispose();expected.dispose()
}
for(const [i,path] of paths.entries())for(const loop of path.length>2?[false,true]:[false]){
  const points=()=>path.map(p=>new T.Vector3(...p)),what=`tube ${i} ${loop}`
  equal(tube(path,.03,7,path.length*2,loop),new T.TubeGeometry(new T.CatmullRomCurve3(points(),loop),path.length*2,.03,7,loop),what)
  for(const [type,tension] of [['centripetal'],['chordal'],['catmullrom',.44]]){
    const ours=new Spline(points(),loop,type,tension),three=new T.CatmullRomCurve3(points(),loop,type,tension)
    for(let k=0;k<=60;k++){const a=ours.getPoint(k/60),b=three.getPoint(k/60);assert(['x','y','z'].every(e=>Object.is(a[e],b[e])),what+' '+type)}
  }
}
for(const [cols,rows,wrap,reverse] of [[8,5,true,false],[7,6,false,true],[255,255,false,false],[3,2,true,true]]){
  const fn=(u,v)=>[rows===2?0:Math.sin(u*6.283),v*2,rows===2?u:Math.cos(u*6.283)*(1-v*v)]
  const g=grid(cols,rows,fn,wrap,reverse),plain=new T.BufferGeometry(),p=[],index=[]
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
    p.push(...fn(x/cols,y/rows))
    const a=y*(cols+1)+x,b=a+cols+1
    if(x<cols&&y<rows)index.push(...(reverse?[a,b,a+1,b,b+1,a+1]:[a,a+1,b,b,a+1,b+1]))
  }
  plain.setAttribute('position',new T.Float32BufferAttribute(p,3));plain.setAttribute('uv',g.attributes.uv);plain.setIndex(index);plain.computeVertexNormals()
  const n=plain.attributes.normal
  if(wrap)for(let y=0;y<=rows;y++){
    const a=y*(cols+1),seam=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,a+cols)).normalize()
    for(const i of [a,a+cols])n.setXYZ(i,seam.x,seam.y,seam.z)
  }
  equal(g,plain,`grid ${cols}x${rows}`)
}
assert.deepEqual(sample([[0,1,5],[1,3,4],[3,2,-1]],1),[3,4])
await import('./check-foe-casts.mjs')
