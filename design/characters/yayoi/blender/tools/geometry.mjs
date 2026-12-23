// The original document remains the source of UVs, weights, rest pivots and character acting.
import {glb,file,V,Q} from './source.mjs'
import {writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {role,sculpt} from './shape.mjs'
export function geometry(dir){
  const {id,name}=role
  const {g,data,view,skeleton,parents,motion}=glb(file('design/characters/'+id+'/model/'+name+'.glb'))
  const bones=[{name:'Origin',parent:null,head:[0,0,0]}],parts=[],defaults={}
  const materials=g.materials.map((m,i)=>{
    const p=m.pbrMetallicRoughness,k=p.baseColorTexture?.index
    let tex
    if(k!=null){
      const im=g.images[g.textures[k].source]
      tex=im.name+(im.mimeType==='image/png'?'.png':'.jpg')
      write(join(dir,tex),view(im.bufferView))
    }
    return {name:m.name,color:p.baseColorFactor?.slice(0,3)||[1,1,1],rough:p.roughnessFactor??1,metal:p.metallicFactor??1,tex}
  })
  const index={}
  for(const [i,o] of g.nodes.entries()){
    if(o.mesh!=null)continue
    const parent=g.nodes[parents[i]]?.name||'Origin'
    const rel=V().fromArray(o.translation||[0,0,0])
    const head=skeleton[o.name]??rel.add(skeleton[parent]||V())
    skeleton[o.name]=head
    index[o.name]=bones.length
    bones.push({name:o.name,parent,head:head.toArray()})
  }
  for(const [i,o] of g.nodes.entries()){
    if(o.mesh==null)continue
    const mesh=g.meshes[o.mesh],p=mesh.primitives[0],a=p.attributes
    const xyz=data(a.POSITION).slice(),count=xyz.length/3,tri=Uint32Array.from(data(p.indices))
    const names=mesh.extras?.targetNames||[],shapes={}
    if(names.length)defaults[o.name]=mesh.weights.slice()
    for(const [k,n] of names.entries())shapes[n]=data(p.targets[k].POSITION).slice()
    let joints,weights
    if(o.skin!=null){
      const ids=g.skins[o.skin].joints.map(i=>index[g.nodes[i].name])
      joints=Uint16Array.from(data(a.JOINTS_0),n=>ids[n])
      weights=data(a.WEIGHTS_0).slice()
    }else{
      const parent=g.nodes[parents[i]].name,at=skeleton[parent].toArray()
      joints=new Uint16Array(4*count);weights=new Float32Array(4*count)
      for(let k=0;k<count;k++){
        joints[4*k]=index[parent];weights[4*k]=1
        for(let j=0;j<3;j++)xyz[k*3+j]+=at[j]
      }
    }
    const part={name:o.name,mat:p.material,xyz,tri,joints,weights,shapes}
    if(a.TEXCOORD_0!=null)part.uv=data(a.TEXCOORD_0)
    if(a.COLOR_0!=null){
      const c=data(a.COLOR_0)
      part.rgb=c.length===count*3?c.slice():c.filter((v,i)=>i%4!==3)
    }
    parts.push(part)
  }
  const original=g.animations.map(a=>({name:a.name,duration:Math.max(...a.samplers.map(s=>g.accessors[s.input].max[0])),apply:motion(a.name)}))
  sculpt(parts,bones,materials)
  function reset(b,values){
    for(const j of Object.values(b)){j.position.copy(j.rest);j.quaternion.identity()}
    for(const o of g.nodes)if(b[o.name]&&o.rotation)b[o.name].quaternion.fromArray(o.rotation)
    for(const [k,v] of Object.entries(defaults))values[k]=v.slice()
    original[0].apply(0,b,values)
  }
  return {bones,parts,materials,original,reset}
}
