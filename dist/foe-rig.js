import * as T from './vendor/three.js'

const world=new T.Matrix4(),ball=new T.Sphere(),merged=new T.Sphere()
// The key light covers little more than the player. Its frustum from the previous frame
// tells which bodies are close enough to put a shadow there.
let keyFrustum=null
export const castWithin=frustum=>keyFrustum=frustum
// Every joint is a bone and every vertex follows exactly one, so there is nothing to
// invert or blend. A hidden joint collapses its vertices instead of leaving the draw list.
class Rig extends T.Skeleton{
  update(){
    const out=this.boneMatrices
    for(let i=0;i<this.bones.length;i++){
      let shown=true
      for(let o=this.bones[i];o&&shown;o=o.parent)shown=o.visible
      if(shown)this.bones[i].matrixWorld.toArray(out,16*i)
      else out.fill(0,16*i,16*i+16)
    }
    if(this.boneTexture)this.boneTexture.needsUpdate=true
  }
}
class Shell extends T.SkinnedMesh{
  constructor(...args){
    super(...args)
    // The unseen jointed meshes answer rays, far more cheaply than skinning every triangle.
    this.raycast=T.Object3D.prototype.raycast
    this.spans=[]
  }
  // Cull against the joints as posed. The stock sphere is measured once and never moves.
  updateMatrixWorld(force){
    super.updateMatrixWorld(force)
    if(!this.spans.length)return
    merged.makeEmpty()
    let near=!keyFrustum
    for(const [joint,sphere] of this.spans){
      merged.union(ball.copy(sphere).applyMatrix4(joint.matrixWorld))
      near||=keyFrustum.intersectsSphere(ball)
    }
    this.castShadow=near&&!!this.solid
    this.boundingSphere.copy(merged).applyMatrix4(world.copy(this.matrixWorld).invert())
  }
}
// Draw all joints that share a surface together. The jointed meshes stay in place, unseen,
// for picking, for the armour's resting height and for the weapon's outline.
function blend(set,joints){
  const total=set.reduce((n,{mesh:{geometry:g}})=>n+g.attributes.position.count,0)
  const length=set.reduce((n,{mesh:{geometry:g}})=>n+(g.index?.count??g.attributes.position.count),0)
  const g=new T.BufferGeometry(),index=new (total>65535?Uint32Array:Uint16Array)(length)
  const bone=new Uint8Array(4*total),weight=new Uint8Array(4*total),spans=[]
  for(const [name,a] of Object.entries(set[0].mesh.geometry.attributes))
    g.setAttribute(name,new T.BufferAttribute(new Float32Array(total*a.itemSize),a.itemSize))
  let start=0,offset=0
  for(const {part,mesh} of set){
    const src=mesh.geometry,n=src.attributes.position.count,flip=part.matrixWorld.determinant()<0,j=joints.indexOf(part)
    for(const [name,a] of Object.entries(src.attributes))g.attributes[name].array.set(a.array,start*a.itemSize)
    for(let i=start;i<start+n;i++){bone[4*i]=j;weight[4*i]=255}
    const count=src.index?.count??n,at=i=>start+(src.index?src.index.array[i]:i)
    for(let i=0;i<count;i+=3){
      index[offset++]=at(i);index[offset++]=at(i+(flip?2:1));index[offset++]=at(i+(flip?1:2))
    }
    src.computeBoundingSphere()
    spans.push([j,src.boundingSphere])
    // Picking and measuring only need positions: share them with the fused buffer.
    const proxy=new T.BufferGeometry()
    proxy.setAttribute('position',new T.BufferAttribute(g.attributes.position.array.subarray(3*start,3*(start+n)),3))
    proxy.setIndex(src.index);proxy.boundingSphere=src.boundingSphere
    src.userData.live?.(g.attributes.position,g.attributes.normal,3*start)
    mesh.geometry=proxy
    start+=n
  }
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('skinIndex',new T.BufferAttribute(bone,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weight,4,true))
  return {geometry:g,spans}
}
const jointsOf=entries=>[...new Set(entries.map(e=>e.part))]
const live=e=>!!e.mesh.geometry.userData.live
function sort(entries,key){
  const sets=new Map()
  for(const e of entries){
    const k=key(e)
    if(!sets.has(k))sets.set(k,[])
    sets.get(k).push(e)
  }
  return sets.values()
}
// `weld` makes the surfaces, `hang` puts them on a body. The surfaces do not refer to the
// body they were made on, so any later body with the same identity can wear them.
export function weld(root,entries,materials){
  const joints=jointsOf(entries),shells=[]
  root.updateMatrixWorld(true)
  // Blended surfaces depend on the order of their joints.
  const solid=entries.filter(e=>!e.mesh.material.transparent&&!live(e))
  for(const set of sort(solid,e=>materials.indexOf(e.mesh.material)+':'+Object.keys(e.mesh.geometry.attributes).sort()))
    if(set.length>1)shells.push({...blend(set,joints),members:set.map(e=>entries.indexOf(e))})
  return {surfaces:entries.map(e=>live(e)?null:e.mesh.geometry),shells}
}
export function hang(root,entries,{surfaces,shells}){
  const joints=jointsOf(entries),rig=new Rig(joints,joints.map(()=>new T.Matrix4()))
  const layer=new T.Group(),own=[]
  layer.name='shell'
  root.updateMatrixWorld(true)
  function cover({geometry,spans},set){
    for(const {mesh} of set)mesh.visible=mesh.castShadow=false
    const {material}=set[0].mesh,shell=new Shell(geometry,material)
    shell.bind(rig,new T.Matrix4());shell.boundingSphere=new T.Sphere()
    shell.spans=spans.map(([j,sphere])=>[joints[j],sphere])
    shell.layers.enable(2);shell.solid=!material.isMeshBasicMaterial;shell.receiveShadow=true
    layer.add(shell)
  }
  for(const [i,g] of surfaces.entries())if(g)entries[i].mesh.geometry=g
  for(const s of shells)cover(s,s.members.map(i=>entries[i]))
  // Surfaces that bend by hand belong to this body alone.
  for(const set of sort(entries.filter(live),e=>e.mesh.material)){
    const made=blend(set,joints)
    cover(made,set);own.push(made.geometry)
  }
  // Last under the root, so the joints are already posed when the shells are measured.
  root.add(layer)
  return {layer,rig,own}
}
// Stock skinning turns normals with the joint matrix, which only suits rigid bones. Kneeling
// squashes cloth and hair, so use its cofactors: the same answer as a mesh's normalMatrix.
export const skinNormals=source=>source.replace('#include <skinnormal_vertex>',`
  #ifdef USE_SKINNING
    vec3 jointX=boneMatX[0].xyz,jointY=boneMatX[1].xyz,jointZ=boneMatX[2].xyz;
    vec3 turned=mat3(cross(jointY,jointZ),cross(jointZ,jointX),cross(jointX,jointY))*objectNormal*sign(dot(jointX,cross(jointY,jointZ)));
  #endif
  #include <skinnormal_vertex>
  #ifdef USE_SKINNING
    objectNormal=mat3(bindMatrixInverse)*turned;
  #endif`)
