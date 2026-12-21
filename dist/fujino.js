import * as T from './vendor/three.js'
import {V,clamp} from './geometry.js'
import {contact} from './magic.js'

export function fujino(layer,button){
  const stand=new T.Group(),mark=V()
  stand.visible=false
  const p=stand.position
  let loading,mixer,head,swordArm,turn=0,site,backswing=0,sweep=0
  // The district layer frees the geometry and materials. Its only rigged
  // resident also owns a bone texture and its portrait maps.
  stand.addEventListener('removed',()=>{
    loading.abort()
    const owned=new Set()
    stand.traverse(o=>{
      if(o.skeleton)owned.add(o.skeleton)
      if(o.material)for(const v of Object.values(o.material))if(v?.isTexture)owned.add(v)
    })
    for(const r of owned)r.dispose()
    stand.clear()
    stand.visible=false
    button.hidden=true
    loading=mixer=head=swordArm=site=null;backswing=sweep=0
    turn=0
  })
  async function prepare(){
    if(loading)return
    loading=new AbortController()
    const {signal}=loading
    layer.add(stand)
    try{
      const r=await fetch('./art/awakening/fujino.bin',{signal})
      if(!r.ok)throw Error(r.status)
      const json=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
      const model=await new T.ObjectLoader().parseAsync(json)
      if(signal.aborted)return
      model.traverse(o=>{
        if(!o.isMesh)return
        o.layers.enable(2)
        o.frustumCulled=false
      })
      head=model.getObjectByName('head');swordArm=model.getObjectByName('right arm')
      mixer=new T.AnimationMixer(model)
      mixer.clipAction(model.animations[0]).play()
      const shadow=contact()
      shadow.scale.set(1.9,1.21,1)
      shadow.position.y=.016
      stand.add(model,shadow)
    }catch(error){
      // A failed download never takes away the talk button or blocks the path.
      if(!signal.aborted)console.warn('藤乃模型载入失败',error)
    }
  }
  function update(post,near,player,camera,dt){
    if(swordArm){swordArm.rotation.x-=backswing;swordArm.rotation.z-=sweep;backswing=sweep=0}
    stand.visible=!!post&&!!mixer
    if(!post){
      if(!button.hidden)button.hidden=true
      return
    }
    if(post!==site){
      site=post
      const gate=post.id===5
      p.set(post.x+(gate?1.65:1.39),post.h,post.z-(gate?1.35:2.55))
      stand.rotation.y=gate?-.76:-.50
    }
    prepare()
    const x=player.x-p.x,z=player.z-p.z
    if(mixer){
      head.rotation.y-=turn
      mixer.update(dt)
      const target=clamp(Math.atan2(x,z)-stand.rotation.y,-.55,.55)
      turn=T.MathUtils.damp(turn,near?target:0,4,dt)
      head.rotation.y+=turn
    }
    mark.copy(p);mark.y+=2.03
    mark.project(camera)
    const hidden=!near||x*x+z*z>20||mark.z< -1||mark.z>1||Math.abs(mark.x)>.97||mark.y>.72||mark.y<-.91
    if(button.hidden!==hidden)button.hidden=hidden
    if(!hidden){
      button.style.setProperty('--x',(mark.x+1)*50+'%')
      button.style.setProperty('--y',(1-mark.y)*50+'%')
    }
  }
  // Reuse her actual rig and the Lionheart greatsword already in her hand.
  // On a direct Continue the illustrated card beat works while the rig loads.
  function assist(target,t,hits,dt){
    prepare()
    if(!mixer||!swordArm)return
    site=null;button.hidden=true;stand.visible=true
    head.rotation.y-=turn;turn=0;mixer.update(dt)
    const impact=hits.find(h=>h.at>=t-.12)?.at??.34
    const slice=Math.max(0,1-Math.abs(t-impact)/.25)
    p.set(target.x-1.34+.31*slice,target.y,target.z+.94-.21*slice)
    stand.rotation.y=Math.atan2(target.x-p.x,target.z-p.z)
    backswing=-.34-.77*slice;sweep=.16+Math.sin((t-impact)*8)*slice*.63
    swordArm.rotation.x+=backswing;swordArm.rotation.z+=sweep
  }
  function blocks(x,z,from){
    if(!stand.visible)return false
    const d=(x-p.x)**2+(z-p.z)**2
    return d<.55**2&&d<(from.x-p.x)**2+(from.z-p.z)**2
  }
  return {prepare,update,blocks,assist}
}
