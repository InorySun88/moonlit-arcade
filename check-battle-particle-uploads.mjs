// CPU-only. Mirror Three's initial full upload and later update ranges;
// compare every matrix and colour a particle draw can read, including after a context reset.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {magic} from './dist/magic.js'

function receiver(){
  const buffers=new Map()
  let bytes=0,fullBytes=0,initial=0,writes=0
  return {
    draw(mesh){
      for(const a of [mesh.instanceMatrix,mesh.instanceColor])if(a){
        let buffer=buffers.get(a)
        if(!buffer){
          // New context or attribute: WebGLAttributes uses bufferData with the whole array.
          buffer={data:a.array.slice(),version:a.version};buffers.set(a,buffer);initial++
        }else if(buffer.version<a.version){
          const ranges=a.updateRanges
          fullBytes+=a.array.byteLength;writes++
          if(!ranges.length){
            buffer.data.set(a.array);bytes+=a.array.byteLength
          }else{
            for(const {start,count} of ranges){
              assert(start>=0&&count>0&&start+count<=a.array.length)
              buffer.data.set(a.array.subarray(start,start+count),start)
              bytes+=count*a.array.BYTES_PER_ELEMENT
            }
            a.clearUpdateRanges()
          }
          buffer.version=a.version
        }
        const n=mesh.count*a.itemSize
        assert.deepEqual(buffer.data.subarray(0,n),a.array.subarray(0,n),'stale drawn instance')
      }
    },
    stats:()=>({bytes,fullBytes,initial,writes})
  }
}
function run(every){
  const v=()=>new T.Vector3(),effect=magic(new T.Scene(),{family:'katana',start:v(),end:v()})
  const meshes=[82,72].map(n=>effect.effects.children.find(o=>o.isInstancedMesh&&o.instanceMatrix.count===n))
  assert(meshes.every(Boolean));assert.equal(meshes[0].geometry,meshes[1].geometry)
  assert.notEqual(meshes[0].instanceMatrix,meshes[1].instanceMatrix)
  const geom=meshes[0].geometry,sharedVersion=geom.attributes.position.version
  const actors=Array.from({length:3},()=>({root:new T.Group(),kneel:0,releaseAt:-99,sealed:false,height:1.8}))
  const camera=new T.PerspectiveCamera(),p=v(),secondary=receiver(),primary=[receiver()]
  const seen=meshes.map(()=>new Set()),ranges=new Map()
  effect.clear()
  for(let f=0;f<368;f++){
    const j=f%92
    // Switch strengths, overflow capacity, let all sparks expire and grow again.
    if(j===1||j===17)effect.bang(p.set(.1,.8,.1),0xff6464,false,'click')
    if(j===3||j===40)effect.bang(p,0x80bffe)
    if(j===5||j===6){effect.bang(p,0xffe5b2,true,'floor');effect.bang(p,0xcc8eff,true,'ward')}
    const form=Math.floor(j/13)
    for(const [i,a] of actors.entries()){
      a.condition=form===1||form===2?'fury':form===3||form===4?'dying':null
      a.root.visible=i===0||form===2||form===4
    }
    effect.barrier(actors,f/60)
    effect.update(j===7?0:1/60,camera,0,0xffffff)
    if(j===81)effect.clear()
    for(const [i,m] of meshes.entries()){
      seen[i].add(m.count)
      for(const a of [m.instanceMatrix,m.instanceColor])if(a&&m.count){
        assert.equal(a.updateRanges.length,1,'live prefix missing or duplicate pending ranges')
        const r=a.updateRanges[0]
        assert.equal(r.start,0);assert.equal(r.count,m.count*a.itemSize)
        if(ranges.has(a))assert.equal(r,ranges.get(a),'allocated a range for another frame')
        else ranges.set(a,r)
      }
    }
    if(f===114||f===247)primary.push(receiver())
    if(f%every===0){
      for(const m of meshes)primary.at(-1).draw(m)
      // A second renderer may see no ranges after the first one consumed them. It must still be correct.
      if(f%(every*3)===0)for(const m of meshes)secondary.draw(m)
    }
  }
  effect.clear()
  assert(meshes.every(m=>m.count===0))
  assert.equal(geom.attributes.position.version,sharedVersion)
  assert.notEqual(meshes[0].instanceColor,meshes[1].instanceColor)
  assert(seen[0].has(0)&&seen[0].has(82)&&seen[0].size>20)
  for(const n of [0,13,24,39,72])assert(seen[1].has(n))
  const total={bytes:0,fullBytes:0,initial:0,writes:0}
  for(const context of primary){
    const stats=context.stats()
    for(const key of Object.keys(total))total[key]+=stats[key]
  }
  assert(total.initial>=8&&total.writes>0&&total.bytes<total.fullBytes*.8)
  return total
}
for(const every of [1,3,12])console.log('PASS, draw every '+every+' tick(s)',run(every))

// The authored rescue uses a half-float instanced writer distinct from the ordinary battle effects.
await import('./test-fujino-oath-packets.mjs')
