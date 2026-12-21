import * as T from './vendor/three.js'
export function moving(scene,g,mat,tint,name,count=1){
  const obj=new T.InstancedMesh(g,mat,count)
  obj.name='Outer Wall · '+name
  obj.layers.enable(2)
  const color=new T.Color(tint)
  for(let i=0;i<count;i++)obj.setColorAt(i,color)
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(obj)
  return obj
}
export function place(obj,matrix){
  obj.setMatrixAt(0,matrix)
  obj.instanceMatrix.needsUpdate=true
  obj.computeBoundingSphere()
}
