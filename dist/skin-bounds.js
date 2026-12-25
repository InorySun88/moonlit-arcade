import * as T from './vendor/three.js'

const world=new T.Matrix4(),ball=new T.Sphere(),merged=new T.Sphere()
// A skinned vertex never leaves the hull of its bones' spheres, so shipped models can be
// culled by mesh instead of being submitted to every pass.
export function boundSkin(mesh){
  const {skeleton,geometry:g}=mesh,p=g.attributes.position,bone=g.attributes.skinIndex,weight=g.attributes.skinWeight
  const boxes=new Map(),v=new T.Vector3(),m=new T.Matrix4()
  for(let i=0;i<p.count;i++)for(let k=0;k<4;k++)if(weight.getComponent(i,k)>0){
    const j=bone.getComponent(i,k)
    if(!boxes.has(j))boxes.set(j,[new T.Box3(),m.clone().multiplyMatrices(skeleton.boneInverses[j],mesh.bindMatrix)])
    const [box,bind]=boxes.get(j)
    box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(bind))
  }
  const spans=[...boxes].map(([j,[box]])=>[skeleton.bones[j],box.getBoundingSphere(new T.Sphere())])
  mesh.boundingSphere=new T.Sphere();mesh.frustumCulled=true
  mesh.updateMatrixWorld=function(force){
    T.SkinnedMesh.prototype.updateMatrixWorld.call(this,force)
    merged.makeEmpty()
    for(const [joint,sphere] of spans)merged.union(ball.copy(sphere).applyMatrix4(joint.matrixWorld))
    this.boundingSphere.copy(merged).applyMatrix4(world.copy(this.matrixWorld).invert())
  }
}

// Exported bodies arrive as one mesh per garment piece. Join those that share a surface and a
// skeleton; faces with morph targets stay on their own.
export function joinSkins(scene){
  const sets=new Map()
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if(!o.isSkinnedMesh||o.morphTargetInfluences||!o.visible||!o.geometry.index)return
    const key=[o.material.uuid,o.skeleton.uuid,o.bindMatrix.elements,...Object.entries(o.geometry.attributes)
      .map(([k,a])=>k+a.itemSize+a.normalized+a.array.constructor.name+!!a.isInterleavedBufferAttribute).sort()].join()
    if(!sets.has(key))sets.set(key,[])
    sets.get(key).push(o)
  })
  for(const set of sets.values()){
    if(set.length<2||set.some(o=>Object.values(o.geometry.attributes).some(a=>a.isInterleavedBufferAttribute)))continue
    const [first]=set,g=new T.BufferGeometry()
    for(const [name,a] of Object.entries(first.geometry.attributes)){
      const n=set.reduce((sum,o)=>sum+o.geometry.attributes[name].array.length,0),data=new a.array.constructor(n)
      let at=0
      for(const o of set){data.set(o.geometry.attributes[name].array,at);at+=o.geometry.attributes[name].array.length}
      g.setAttribute(name,new T.BufferAttribute(data,a.itemSize,a.normalized))
    }
    const count=g.attributes.position.count,index=new (count>65535?Uint32Array:Uint16Array)(set.reduce((n,o)=>n+o.geometry.index.count,0))
    let start=0,k=0
    for(const o of set){
      for(const i of o.geometry.index.array)index[k++]=start+i
      start+=o.geometry.attributes.position.count
    }
    g.setIndex(new T.BufferAttribute(index,1))
    for(const o of set)o.geometry.dispose()
    first.geometry=g
    for(const o of set.slice(1))o.removeFromParent()
  }
}
