// Rebuild the shared hard-surface pieces. Sculta uses Z up. The scene uses Y up.
import { evalPipe, exportMesh } from 'sculta-3d'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const lathe = (rings, n=16) => 'revolve([' + rings.map(r => '('+r+')').join() + '],segs='+n+')'
const plate = (points,d) => 'extrude2d([' + points.map(p=>'('+p+')').join()+'], z0='+(-d/2)+', z1='+d+') | rot(90,0,0)'
const star = Array.from({length:16}, (_,i)=>{
  const a=i*Math.PI/8, r=i%2 ? .15 : i%4 ? .48 : 1
  return [r*Math.sin(a),r*Math.cos(a)]
})
const pieces = {
  // Wardrobe dimensions in centimetres.
  buckle:'box(3.35,0.5,3.1) | bevel(all,0.14,2) | cut(box(2.6,1.2,2.35) | bevel(vertical,0.13,2))',
  link:'torus(0.54,0.115,segs=12) | scale(0.74,1.17,1) | rot(90,0,0)',
  jewel:lathe([[.02,-.58],[.75,-.14],[.78,.04],[.46,.36],[.24,.42]],8)+' | rot(90,0,0) | scale(1,1,1.55)',
  heel:lathe([[.78,0],[.81,.34],[.73,.44],[.69,3],[.84,5.2],[1.08,6.3],[1.56,7.25],[2.68,8.12],[2.76,9.16]],14),
  // Castle kit in metres. Put the same star in Yinling's fittings and in the architecture.
  star:plate(star,.045),
  moon:'cyl(1,0.13,segs=80) | cut(cyl(0.92,0.5,segs=80,at=(0.37,0.31,0))) | rot(90,0,0)',
  slab:'box(1,1,1) | bevel(all,0.032,1)',
  column:lathe([[.69,0],[.69,.12],[.61,.18],[.61,.22],[.55,.25],[.55,.38],[.49,.44],[.46,.46],[.45,.53],[.52,.55],[.52,.61],[.43,.66],[.405,.72],[.385,3.72],[.41,3.76],[.465,3.78],[.465,3.86],[.415,3.9],[.52,4],[.61,4.24],[.64,4.245],[.64,4.3],[.68,4.34],[.68,4.4]],16),
  rail:lathe([[.17,0],[.17,.065],[.13,.09],[.12,.165],[.086,.21],[.069,.31],[.09,.42],[.143,.51],[.14,.56],[.09,.63],[.077,.69],[.085,.74],[.157,.79],[.157,.825]],8),
  spire:lathe([[.38,0],[.38,.18],[.28,.22],[.31,.35],[.31,.48],[.22,.52],[.18,.7],[.25,.76],[.20,.84],[.045,1.57],[.062,1.62],[.01,1.82]],8),
  altar:lathe([[.78,0],[.78,.115],[.675,.14],[.67,.22],[.53,.29],[.49,.34],[.45,.79],[.49,.85],[.62,.91],[.62,.98],[.75,1.015],[.75,1.115],[.69,1.147]],12),
  cup:lathe([[.155,0],[.155,.025],[.125,.036],[.122,.07],[.077,.083],[.055,.168],[.07,.211],[.045,.28],[.042,.48],[.082,.50],[.055,.58],[.12,.605],[.175,.63],[.17,.676],[.14,.679],[.14,.655]],12),
  reredos:plate([[-.68,0],[.68,0],[.68,1.94],[.51,2.26],[.21,2.53],[0,2.85],[-.21,2.53],[-.51,2.26],[-.68,1.94]],.21),
  basin:lathe([[.01,.01],[.95,.01],[.95,.1],[.83,.16],[.65,.18],[.51,.26],[.4,.35],[.38,.48],[.63,.52],[.93,.58],[1.08,.72],[1.19,.81],[1.21,.89],[1.12,.92],[1.05,.83],[.85,.73],[.59,.68],[.01,.68]],24),
  urn:lathe([[.004,0],[.19,0],[.19,.03],[.13,.06],[.15,.1],[.24,.17],[.25,.23],[.15,.36],[.125,.52],[.17,.56],[.165,.58],[.13,.58],[.106,.49],[.08,.44],[.004,.43]],12),
  chain:'torus(0.072,0.014,segs=10) | scale(0.77,1.5,1) | rot(90,0,0)'
}
const shapes={}
for(const [name,code] of Object.entries(pieces)){
  const script='part = '+code
  const result=await evalPipe(script, {strict:true})
  const stats=result.parts?.part
  assert(result.ok && stats?.watertight && stats.consistent_winding && !stats.degenerate_faces, name+' '+result.text)
  const stl = Buffer.from(await exportMesh(script,'stl',{strict:true}))
  const vertices=[], indices=[], ids=new Map()
  for(let i=0;i<stl.readUInt32LE(80);i++) for(let j=0;j<3;j++){
    const k=96+i*50+j*12
    const p=[stl.readFloatLE(k),stl.readFloatLE(k+8),-stl.readFloatLE(k+4)].map(n=>+n.toFixed(6))
    const key=p.join()
    if(!ids.has(key)){ ids.set(key,vertices.length/3); vertices.push(...p) }
    indices.push(ids.get(key))
  }
  console.log(name,stats.tris,'triangles')
  shapes[name]=[vertices,indices]
}
writeFileSync('dist/sculta.json',JSON.stringify(shapes))
