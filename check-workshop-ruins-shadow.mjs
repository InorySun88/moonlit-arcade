import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'

// Use the real district and renderer callback. The independent oracle uses all
// eight world AABB corners; it does not rely on the runtime's center/extents.
export function checkWorkshopShadow(scene,castle,map){
  const fragments=[],geometries=new Set()
  scene.traverse(o=>{
    if(o.isInstancedMesh&&o.geometry.name.startsWith('Fracture · ')){
      fragments.push(o);geometries.add(o.geometry)
    }
  })
  for(const g of geometries){
    const src=g.indexedDepth,p=g.getAttribute('position'),q=src.getAttribute('position')
    assert(src.index&&src.index.count===p.count&&q.count<p.count,g.name)
    for(let i=0;i<p.count;i++){
      const j=src.index.getX(i)
      for(let k=0;k<3;k++)assert.equal(q.array[3*j+k],p.array[3*i+k],g.name+' changed a facet')
    }
  }
  const eye=new T.PerspectiveCamera(48,16/9,.12,2620)
  const sun=new T.OrthographicCamera(-13,13,13,-13,.1,74);sun.layers.set(1)
  const moon=new T.Vector3(.67,.83,-.63).normalize()
  const focus=new T.Vector3(),dir=new T.Vector3(),mx=new T.Matrix4(),box=new T.Box3()
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide}),cutout=new T.MeshDepthMaterial({alphaMap:new T.Texture()})
  const before=scene.overrideMaterial,abort=Error('synthetic draw failure')
  let removed=0,used=0
  try{
    for(const t of [map.curtain.ruins.lookout,map.curtain.ruins.galleryGlimpse,map.curtain.ruins.starView]){
      const p=new T.Vector3(t.x,t.h+1.48,t.z)
      for(const yaw of [0,.65,1.8,-2.2]){
        eye.position.set(p.x+2.1*Math.sin(yaw),p.y+.58,p.z+2.1*Math.cos(yaw))
        eye.lookAt(p);eye.updateMatrixWorld();castle.update(p,.016,eye,t.h);scene.updateMatrixWorld()
        focus.copy(eye.position).addScaledVector(eye.getWorldDirection(dir),4)
        sun.position.copy(focus).addScaledVector(moon,33);sun.lookAt(focus);sun.updateMatrixWorld()
        const fr=new T.Frustum().setFromProjectionMatrix(mx.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse))
        const snapshot=fragments.map(o=>{
          o.computeBoundingSphere()
          const full=o.boundingSphere.clone()
          o.boundingSphere=null // First shadow draw must not poison the other passes' sort key.
          return [o,o.geometry,o.count,o.visible,full]
        })
        scene.overrideMaterial=depth
        assert.throws(()=>castle.renderMasonrySun(sun,()=>{
          for(const [o,g,n,wasVisible,full] of snapshot){
            if(!wasVisible||!o.layers.test(sun.layers))continue
            if(!g.boundingBox)g.computeBoundingBox()
            let last=-1
            for(let i=0;i<n;i++){
              o.getMatrixAt(i,mx);mx.premultiply(o.matrixWorld)
              if(fr.intersectsBox(box.copy(g.boundingBox).applyMatrix4(mx).expandByScalar(.025)))last=i
            }
            assert(last<0||o.visible&&o.count>last,g.name+' lost a possible caster')
            if(o.visible){
              assert.equal(o.geometry,g.indexedDepth);assert(o.count<=n)
              assert(o.boundingSphere?.equals(full),g.name+' changed the colour sort key')
              used+=o.count;removed+=n-o.count
            }
          }
          throw abort
        }),err=>err===abort)
        for(const [o,g,n,v] of snapshot){assert.equal(o.geometry,g);assert.equal(o.count,n);assert.equal(o.visible,v)}
        // Do not substitute positions alone when a different/alpha-cut shader
        // needs attributes; the normal whole-batch visibility test can still run.
        scene.overrideMaterial=yaw===0?null:cutout
        castle.renderMasonrySun(sun,()=>{for(const [o,g,n] of snapshot){assert.equal(o.geometry,g);assert.equal(o.count,n)}})
      }
    }
  }finally{scene.overrideMaterial=before;depth.dispose();cutout.alphaMap.dispose();cutout.dispose()}
  assert(removed>0&&used>0)
  const g=[...geometries][0];let disposed=0
  g.indexedDepth.addEventListener('dispose',()=>disposed++);g.dispose();assert.equal(disposed,1)
  console.log('workshop sun: identical indexed triangles; kept every potentially visible caster; normal and throwing draws restore the full colour/mirror batches;',removed,'offscreen tail instances omitted in probes')
}
