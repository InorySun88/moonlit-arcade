import * as T from './vendor/three.js'

// Film only the meshes actually mounted on the selected combatant. Geometry and
// maps stay shared and immutable; hierarchy, bones, materials and sampler belong
// to this one shot. No field actor, arena proxy, mixer or gameplay pose is moved.
export function partnerOpponent(actor,unit,film){
  if(!actor||!unit||actor.key!==unit.instanceId||actor.id!==unit.monsterId||
    !unit.hp||unit.hp<0||actor.gone||!actor.root?.parent||!actor.root.visible||
    !!unit.reflectionOf!==!!actor.image)throw Error('选中的敌人已不在场')
  const key=unit.instanceId
  const skin=actor.filmSkin??actor.skin
  let source=skin?skin.scene:actor.root
  if(!source?.parent||!source.visible)throw Error('请等待当前敌人的模型就绪')
  // A mirror has its own geometry hierarchy/pose/colour; never borrow its
  // owner's skin. If a dressed body is visible use only that exact mirror body.
  if(actor.image){
    let cast
    actor.root.traverseVisible(o=>{if(o.userData.cast)cast??=o})
    source=cast||actor.root
  }
  if(!actor.root.getObjectById(source.id))throw Error('目标模型已更换')
  const scene=new T.Group(),holder=new T.Group(),jolt=new T.Group(),fit=new T.Group()
  holder.add(scene);scene.add(jolt);jolt.add(fit)
  const pairs=new Map(),skeletons=new Map()
  let meshes=0,mixer,idle,hurt,closed=false
  function copy(from,show){
    // No water, ground projection, shot particles, illumination, camera or
    // selection decal is part of a combatant's body.
    if(from.isLight||from.isCamera||from.isSprite||from.isPoints||from.isLine)return
    const visible=show&&from.visible
    if(!visible&&from.isMesh)return
    let to
    if(from.isMesh){
      if(from.isInstancedMesh||!from.geometry?.attributes?.position||
        ![].concat(from.material).every(m=>m?.color?.isColor&&!m.isShaderMaterial))
        throw Error('无法安全取用当前敌人材质')
      to=from.isSkinnedMesh?new T.SkinnedMesh(from.geometry,from.material):new T.Mesh(from.geometry,from.material)
      if(to.isSkinnedMesh){
        to.bindMode=from.bindMode;to.bindMatrix.copy(from.bindMatrix);to.bindMatrixInverse.copy(from.bindMatrixInverse)
      }
      if(from.morphTargetInfluences&&to.morphTargetInfluences)to.morphTargetInfluences.splice(0,Infinity,...from.morphTargetInfluences)
      to.frustumCulled=false;to.castShadow=from.castShadow;to.receiveShadow=from.receiveShadow
      to.renderOrder=from.renderOrder;meshes++
    }else to=from.isBone?new T.Bone():new T.Group()
    to.name=from.name;to.visible=visible;to.position.copy(from.position)
    to.quaternion.copy(from.quaternion);to.scale.copy(from.scale)
    if(!from.matrixAutoUpdate){to.matrix.copy(from.matrix);to.matrixAutoUpdate=false}
    pairs.set(from,to)
    for(const child of from.children){const c=copy(child,visible);if(c)to.add(c)}
    return to
  }
  function dispose(){
    if(closed)return
    closed=true
    if(mixer){mixer.stopAllAction();mixer.uncacheRoot(mixer.getRoot())}
    for(const skeleton of skeletons.values())skeleton.dispose()
    pairs.clear();skeletons.clear();holder.clear();scene.clear()
  }
  try{
    const body=copy(source,true);if(!body||!meshes)throw Error('缺少实际目标的网格')
    if(source===actor.root){
      // Battle position/yaw and group/raid scale aren't model-space transforms.
      body.position.set(0,0,0);body.quaternion.identity();body.scale.setScalar(1)
      body.matrixAutoUpdate=true
    }
    fit.add(body)
    for(const [from,to] of pairs)if(to.isSkinnedMesh){
      const src=from.skeleton
      if(!skeletons.has(src)){
        const bones=src.bones.map(b=>pairs.get(b))
        if(bones.some(b=>!b))throw Error('无法安全复制当前敌方骨骼')
        skeletons.set(src,new T.Skeleton(bones,src.boneInverses))
      }
      to.skeleton=skeletons.get(src)
    }
    const clips=skin?.partnerReactions?.(actor.stage)||{}
    if(clips.idle||clips.hurt){
      mixer=new T.AnimationMixer(body)
      if(clips.idle)idle=mixer.clipAction(clips.idle)
      if(clips.hurt)hurt=mixer.clipAction(clips.hurt)
    }
    function track(action,time,weight){
      if(!action)return
      action.play();action.paused=true;action.time=time;action.weight=weight
    }
    let now=0
    function sample(_,time){
      now=time;jolt.rotation.set(0,0,0)
      if(idle)track(idle,time%(idle.getClip().duration||1),1)
      if(hurt)track(hurt,0,0)
      mixer?.update(0)
    }
    function reel(back,side,twist){
      const amount=Math.min(1,Math.max(Math.abs(back)/.41,Math.abs(side)/.19,Math.abs(twist)/.35))
      if(hurt){
        if(idle)track(idle,now%(idle.getClip().duration||1),1-amount)
        track(hurt,Math.min(hurt.getClip().duration*.5,.16)*amount,amount)
        mixer.update(0)
      }else{
        // No independent Hurt take: retain the actual captured pose. Apply
        // only the existing film's recoil signal atop its authored launch path.
        jolt.rotation.set(-back,twist,-side,'YXZ')
      }
    }
    sample('Idle',0);holder.updateMatrixWorld(true)
    const box=new T.Box3()
    for(const [,o] of pairs)if(o.isMesh){
      // getVertexPosition samples this detached copy's skin and morph only;
      // avoid cached bounds, hidden proxies or floor effects on huge bosses.
      o.skeleton?.update()
      const v=new T.Vector3()
      for(let i=0;i<o.geometry.attributes.position.count;i++)box.expandByPoint(o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld))
    }
    const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
    if(![size.x,size.y,size.z,center.x,center.y,center.z].every(Number.isFinite)||size.y<.01)throw Error('实际目标轮廓无效')
    const h=film==='fujino'?1.8:2.35,k=Math.min(h/size.y,3.65/Math.max(.01,size.x),3.15/Math.max(.01,size.z))
    fit.scale.setScalar(k)
    fit.position.set(-center.x*k,-box.min.y*k,-center.z*k)
    return {combatBody:true,skin:{scene,sample,reel},height:h,unit,key,source,dimensions:size,dispose,
      same(a,u){return !closed&&a===actor&&u===unit&&a.key===key&&a.root.visible&&
        (skin?skin.scene===source:a.root.getObjectById(source.id)===source)}}
  }catch(error){dispose();throw error}
}
