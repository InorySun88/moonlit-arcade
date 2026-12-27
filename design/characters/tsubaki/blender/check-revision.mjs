// Compare the shipped pair against an unpacked pre-#303 pair. No authoring assets required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {modelFile,shippedFiles} from '../../../../dist/character-assets.js'

const baseline=process.argv[2]
assert(baseline,'Pass the directory containing the two original Tsubaki GLBs')
function inspect(bytes){
  const end=20+bytes.readUInt32LE(12),g=JSON.parse(bytes.toString('utf8',20,end))
  function digest(i){
    const v=g.bufferViews[i],start=end+8+(v.byteOffset||0)
    return createHash('sha256').update(bytes.subarray(start,start+v.byteLength)).digest('hex')
  }
  function values(i){
    const {bufferView,...accessor}=g.accessors[i]
    return [accessor,digest(bufferView)]
  }
  // Buffer sharing and material batching may change indices. Compare the named targets and actual samples.
  const clips=g.animations.map(a=>[a.name,a.extras,a.channels.map(({target,sampler})=>{
    const s=a.samplers[sampler]
    return [g.nodes[target.node].name,target.path,s.interpolation,values(s.input),values(s.output)]
  })])
  const pieces=[],shapes=[],contacts={}
  let triangles=0,vertices=0
  for(const m of g.meshes){
    const [p]=m.primitives
    assert.equal(m.primitives.length,1)
    for(const [name] of m.extras.pieces)pieces.push([name,g.materials[p.material].name])
    if(p.targets)shapes.push([m.name,m.extras.targetNames,m.weights])
    if(/^(RightGrip_|LeftCup_|Kaeritoge_Gilt$)/.test(m.name)){
      contacts[m.name]=[values(p.indices),Object.entries(p.attributes).map(([k,i])=>[k,values(i)]),
        ...(p.targets||[]).map(t=>values(t.POSITION))]
    }
    triangles+=g.accessors[p.indices].count/3
    vertices+=g.accessors[p.attributes.POSITION].count
  }
  const rig=g.skins[0]
  return {fixed:{clips,contacts,shapes,pieces:pieces.sort(),materials:g.materials,textures:g.textures,samplers:g.samplers,
    bones:rig.joints.map(i=>g.nodes[i]),bind:values(rig.inverseBindMatrices),
    images:g.images.map(im=>[im.name,digest(im.bufferView)])},
    stats:{vertices,triangles,primitives:g.meshes.length,bytes:bytes.length}}
}
for(const tier of ['full','lite']){
  const old=inspect(readFileSync(join(baseline,modelFile('tsubaki',tier))))
  const parts=shippedFiles('tsubaki',tier).map(f=>readFileSync(new URL('../../../../dist/art/cast/'+f,import.meta.url)))
  const current=inspect(parts.length===1?parts[0]:gunzipSync(Buffer.concat(parts)))
  for(const k of Object.keys(old.fixed))assert.deepEqual(current.fixed[k],old.fixed[k],tier+' '+k)
  assert(current.stats.primitives<old.stats.primitives&&current.stats.bytes<old.stats.bytes)
  if(tier==='lite')assert(current.stats.vertices<old.stats.vertices&&current.stats.triangles<old.stats.triangles)
  console.log(tier,old.stats,'→',current.stats)
}
