import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {cellarFloor} from '../../dist/cellar-floor.js'
import {sites} from '../../dist/chapel-plan.js'

const read=file=>readFileSync(new URL(file,import.meta.url))
const prompts=JSON.parse(read('prompts.json'))
const rooms=JSON.parse(read('index.html').toString().match(/^const rooms=(.*)$/m)[1])
const designs=new Set()
const {zones}=cellarFloor({id:2,floors:[]})
assert.equal(rooms.length,sites.length)
assert.equal(prompts.length,sites.length)
for(const {id,name,b} of sites){
  const [label,floor,props,title,base,stairs,doors,marks,i,j]=rooms[id]
  const zone=zones.get(id)
  assert(title.startsWith(name)&&marks.length,name)
  assert.deepEqual(base,zone.footprint)
  assert.deepEqual([i,j],[zone.i,zone.j])
  assert.equal(stairs.length,zone.cells.filter(t=>t.step).length)
  assert.equal(doors.length,zone.cells.flatMap(t=>t.links.filter(l=>l.to.id!==id)).length+Number(id===1||id===20))
  for(const [x,y] of marks)assert(base.some(([a,b,u,v])=>x>=a-.5&&x<=u+.5&&y>=b-.5&&y<=v+.5),name)
  assert.equal(label,name)
  assert.equal(floor,1-b)
  assert(props&&prompts[id].includes('"'+name+'"'),name)
  for(const view of ['','before','hall','top','north','east','south','west']){
    const file=view?'views/'+id+'-'+view+'.jpg':id+'.jpg'
    const jpg=read(file)
    assert(jpg.length>10000&&jpg.readUInt16BE(0)===0xffd8&&jpg.readUInt16BE(jpg.length-2)===0xffd9,file)
    if(!view)designs.add(createHash('sha256').update(jpg).digest('hex'))
  }
  assert(!read('views/'+id+'-before.jpg').equals(read('views/'+id+'-hall.jpg')),name)
}
assert.equal(designs.size,sites.length)
console.log(rooms.length,'rooms,',designs.size,'designs,',rooms.length*7,'in-engine views')
