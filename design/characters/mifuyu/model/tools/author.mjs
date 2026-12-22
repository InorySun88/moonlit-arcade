// Feed the design lattices (before join, triangulation for display or animation)
// directly to Blender. The old GLB is never a source for the master.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fade} from '../../../../../dist/geometry.js'
import {scene,bones,groups,paint,assemble,silver,torso} from '../mesh.mjs'
import {portrait} from '../portrait.mjs'
import {costume,form,buckle} from '../costume.mjs'
import {hands} from '../hands.mjs'
import {equipment} from '../equipment.mjs'
import {skeleton,animate,fps,substeps} from './takes.mjs'

const dir=path.resolve(process.argv[2])
fs.mkdirSync(dir)
portrait()
costume()
// V03's back adjuster follows the same ribs and tape as the shoulder strap.
buckle('Adjuster',(x,y)=>{
  const a=Math.PI-.48-x/14
  return form(a,129.115+y+.91*Math.cos(a),.614,.8)
},silver,torso,1.32,1.21,.129)
hands()
equipment()
const buffer=fs.openSync(path.join(dir,'cages.bin'),'wx')
const surfaces=[],materials={}
for(const {name,m,parts,parent} of groups.values()){
  const [section]=name.split('_')
  const texture=paint.get(m)
  materials[m.name]={color:m.color.toArray(),rough:m.roughness,metal:m.metalness,texture}
  if(['Neckline','Umanori'].includes(section))continue
  for(const [n,g] of parts.entries()){
    const {position,skinIndex,skinWeight,color,uv}=g.attributes
    // Shape both boots before fitting the gait. The controller must sample
    // these exact soles when solving the ankle and toe-off heights.
    if(section==='Boots')for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      const center=Math.sign(x)*9.8,toe=fade(z,3.92,17.82)
      const width=.906-.174*toe-.073*fade(y,10,16)-.062*fade(z,6,-5)
      const cap=.57*fade(y,.94,3.67)*fade(y,6.7,4.29)*toe
      const leather=fade(y,.49,1.05)*fade(y,3.05,1.64)*toe
      const u=(x-center)*width,turn=-Math.sign(x)*.206*fade(y,5,8.5)*fade(z,-1,4)
      position.setXYZ(i,center+u*Math.cos(turn)+z*Math.sin(turn),y-.41*leather+cap,
        z*Math.cos(turn)-u*Math.sin(turn)-.47*toe)
    }
    const shapes=g.morphAttributes.position||[]
    const idx=g.index.array
    const cols=Math.max(idx[1],idx[2])
    const grid=cols>2&&position.count%cols===0&&idx.length===6*(cols-1)*(position.count/cols-1)
    // Grid topology is reconstructed before welding UV seams. Sculta solids
    // and the poles of the small beads retain their original tessellation.
    const spec={section,n,material:m.name,parent:parent.name,size:position.count,
      width:grid?cols:0,reverse:idx[1]>idx[2],count:grid?0:idx.length,
      painted:!!color,uv:!!uv,skin:!!skinIndex,keys:shapes.map(a=>a.name)}
    surfaces.push(spec)
    for(const a of [position,uv,color,skinIndex,skinWeight,...shapes]){
      if(a)fs.writeSync(buffer,Float32Array.from(a.array))
    }
    if(!grid)fs.writeSync(buffer,Uint32Array.from(idx))
  }
}
fs.closeSync(buffer)
// Sample just the original rib envelope. Arm sockets, shoulders and throat
// are cut and lofted as one continuous control cage by master.py.
const heights=[109,112,115,118,120,122,124,125.3,126.55,128,129.5,131.3,133,134.7,136.4,138,139.3,140.43,141.31,142.31,143.57,144.8,145.8,146.65,147.4,148.35,149.59,151,152.4,154]
const chest=heights.map(y=>Array.from({length:64},(_,i)=>form(i*Math.PI/32,y)))
assemble()
const records=skeleton(scene,bones)
const {channels,motion}=animate(scene,records)
const takes=fs.openSync(path.join(dir,'takes.bin'),'wx')
const clips=[]
let first=1
for(const [name,frames] of Object.entries(motion)){
  const rows=frames.flatMap(f=>[...f.pose.flat(),...f.shapes])
  assert(rows.every(Number.isFinite))
  fs.writeSync(takes,new Float32Array(rows))
  const last=first+(frames.length-1)/(substeps[name]||1)
  clips.push([name,first,last])
  first=last+10
}
fs.closeSync(takes)
fs.writeFileSync(path.join(dir,'design.json'),JSON.stringify({
  records,clips,substeps,channels,fps,chest,surfaces,materials,order:bones.map(b=>b.name)
}))
console.log(dir,surfaces.length,'source patches,',records.length,'joints')
