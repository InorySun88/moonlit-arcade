import * as T from './vendor/three.js'
import {PI,clamp} from './geometry.js'

// Only the body and bones are shared with the playable model. Never take
// the equipped weapons, the first-person overlays or the driver's pose.
export function copyRig(source){
  const root=new T.Group(),bones=new Map()
  function copyBone(node){
    const b=node.clone(false)
    if(b.isBone)bones.set(b.name,b)
    if(!/^(Left|Right)Weapon$/.test(node.name))for(const c of node.children)b.add(copyBone(c))
    return b
  }
  const rig=copyBone(source.getObjectByName('YinlingRig'))
  rig.position.set(0,0,0);rig.quaternion.identity()
  root.add(rig)
  let skeleton
  for(const node of source.children){
    if(!node.isSkinnedMesh||node.userData.firstPersonOnly)continue
    const mesh=node.clone(false),original=node.skeleton
    skeleton??=new T.Skeleton(original.bones.map(b=>bones.get(b.name)),original.boneInverses)
    mesh.bind(skeleton,node.bindMatrix)
    mesh.material=node.material.clone()
    mesh.layers.set(0);mesh.layers.enable(2)
    mesh.visible=true
    mesh.morphTargetInfluences?.fill(0)
    root.add(mesh)
  }
  skeleton.pose()
  return root
}

export function disposeFilm(scene){
  scene.removeFromParent()
  const used=new Set()
  scene.traverse(o=>{
    if(!o.isMesh&&!o.isLine)return
    used.add(o.material)
    used.add(o.isSkinnedMesh?o.skeleton:o.geometry)
    if(o.isInstancedMesh)used.add(o)
  })
  for(const item of used)item.dispose()
}

export function stageFilm(scene,shot,foe,x,court,gallery=false){
  const {root,cam,focus,fixedFacing,target}=shot
  const mark=new T.Group(),offset=new T.Vector3(),size=court?.94:.56
  root.rotation.y=PI
  root.scale.setScalar(size)
  root.position.set(x,.006,court?0:.32)
  // The cut borrows these scene nodes. Wave replacement may release either
  // one before the shot ends; never reattach an object we no longer own.
  function restore(){
    while(mark.children.length)scene.add(mark.children[0])
  }
  function frame(a){
    if(!a||a.root.parent!==scene||a.shadow.parent!==scene)return
    restore()
    foe=a
    const height=shot.height??(a.lordScale?1.92:1.24)
    const scale=height*size/(a.height*a.root.scale.y)
    mark.scale.setScalar(scale)
    mark.position.copy(root.position).addScaledVector(a.home,-scale)
    if(!fixedFacing)mark.position.z-=size*(a.lordScale?.28:0)
    mark.add(a.root,a.shadow)
    mark.updateMatrixWorld(true)
  }
  scene.add(root,mark)
  root.updateMatrixWorld(true)
  frame(foe)
  return {
    mark,frame,
    draw(age,camera,motion,pending){
      // Cancel the combat driver's transform only on the temporary parent.
      // 薄翼 holds the opening pose. 赤练 and 一滴 move the mark with the shot.
      shot.place?.(age*30)
      if(fixedFacing&&foe.root.parent===mark){
        mark.quaternion.copy(foe.root.quaternion).invert().premultiply(fixedFacing).premultiply(root.quaternion)
        mark.position.copy(foe.root.position).applyQuaternion(mark.quaternion).multiplyScalar(-mark.scale.x).add(root.position)
        if(target)mark.position.addScaledVector(offset.copy(target).applyQuaternion(root.quaternion),size)
        mark.updateMatrixWorld(true)
      }
      shot.draw(age*30,motion,gallery)
      let aspect=cam.aspect
      if(!motion){
        const [eye,aim,fov,width]=(gallery&&shot.galleryStill)||shot.still||[[-5.2,3.4,-1.4],[0,1,-1.25],80]
        aspect=width??aspect
        cam.position.fromArray(eye)
        focus.fromArray(aim)
        cam.up.set(0,1,0);cam.lookAt(focus);cam.fov=fov
      }
      shot.drawEchoes?.(age,pending)
      shot.accents?.(age*30,cam)
      camera.position.copy(cam.position).applyMatrix4(root.matrixWorld)
      camera.quaternion.copy(root.quaternion).multiply(cam.quaternion)
      const widen=clamp(aspect/camera.aspect,1,shot.maxWiden??1.6)
      camera.fov=360/PI*Math.atan(Math.tan(cam.fov*PI/360)*widen)
      return size*cam.position.distanceTo(focus)
    },
    dispose(){
      shot.releaseEchoes?.()
      restore()
      mark.removeFromParent()
      shot.dispose()
    }
  }
}
