// Ray-test both real surfaces at a reproduced flicker point. A floor-only ray
// would also pass if the lining were deleted and the shaft exposed.
import assert from 'node:assert/strict'
import * as T from '../dist/vendor/three.js'

export function checkPavedWallCap(scene,castle,{floor,stone},x,h,z,bottom){
  const point=new T.Vector3(x,h+1.68,z),mat=new T.Matrix4()
  castle.update(point,0,undefined,h)
  scene.updateMatrixWorld(true)
  const meshes=scene.children.filter(o=>o.visible&&o.isInstancedMesh&&o.count&&
    (o.material===floor||o.material===stone))
  for(const o of meshes)o.computeBoundingSphere()
  const hits=new T.Raycaster(point,new T.Vector3(0,-1,0),1.67,1.81).intersectObjects(meshes,false)
  assert(hits.some(r=>r.object.material===floor&&Math.abs(r.point.y-h)<.001),'paving moved at '+[x,z])
  const wall=hits.find(({object,instanceId})=>{
    if(object.material!==stone||object.geometry.type!=='BoxGeometry')return false
    object.getMatrixAt(instanceId,mat)
    return Math.abs(mat.elements[13]-mat.elements[5]/2-bottom)<.001
  })
  assert(wall,'missing retaining wall at '+[x,z])
  const gap=h-wall.point.y
  assert(gap>=.025&&gap<=.06,'wall cap should sit just below the paving, gap='+gap+' at '+[x,z])
}
