import * as T from './vendor/three.js'
import {V,clamp} from './geometry.js'
import {contact} from './magic.js'

export function fujino(scene,button){
  const stand=new T.Group(),mark=V()
  stand.visible=false
  scene.add(stand)
  const p=stand.position
  let loading=false,mixer,head,turn=0,site
  async function prepare(){
    if(loading)return
    loading=true
    try{
      const r=await fetch('./art/awakening/fujino.bin')
      if(!r.ok)throw Error(r.status)
      const json=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
      const model=await new T.ObjectLoader().parseAsync(json)
      model.traverse(o=>{
        if(!o.isMesh)return
        o.layers.enable(2)
        o.frustumCulled=false
      })
      head=model.getObjectByName('head')
      mixer=new T.AnimationMixer(model)
      mixer.clipAction(model.animations[0]).play()
      const shadow=contact()
      shadow.scale.set(1.9,1.21,1)
      shadow.position.y=.016
      stand.add(model,shadow)
    }catch(error){
      // A failed download never takes away the talk button or blocks the path.
      console.warn('藤乃模型载入失败',error)
    }
  }
  function update(post,near,player,camera,dt){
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
  function blocks(x,z,from){
    if(!stand.visible)return false
    const d=(x-p.x)**2+(z-p.z)**2
    return d<.55**2&&d<(from.x-p.x)**2+(from.z-p.z)**2
  }
  return {prepare,update,blocks}
}
