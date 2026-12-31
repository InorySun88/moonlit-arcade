import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {cardMotion,motions} from './card-motions.js'

// Guests without a historical game-body use the existing player's movement, weapon, camera
// and card engine. The imported skin supplies only the third-person performance.
export const newGuests={
  sosuke:{name:'宗介',english:'Sosuke',weapon:'长枪 · 裁风',family:'spear',style:'gale'},
  yayoi:{name:'弥生',english:'Yayoi',weapon:'秘械 · 逆砂',family:'special',style:'clock'},
  yae:{name:'八重',english:'Yae',weapon:'战锤 · 晚钟',family:'hammer'}
}
export function castGuest(hero,id){
  const meta=newGuests[id],holder=new T.Group()
  let live=false,unclaimed=true,stride,newStride
  const skin=characterModel(id,holder,on=>{if(live)hero.rig.visible=!on})
  const actor={...meta,freeOnly:true,portrait:'./art/card_weapon_'+meta.family+'.webp',
    show(){unclaimed=false;live=true;hero.root.add(holder);skin.visible(true);hero.rig.visible=!skin.scene;skin.start()},
    hide(){live=false;skin.stop();stride.stop();holder.removeFromParent();hero.rig.visible=true},
    walk(t,dt,speed){skin.visible(true);stride.walk(t,dt,speed)},
    drawCast(t,p){
      skin.visible(!p.eyeView)
      const c=p.castAction
      skin.play(t,c?cardMotion(id,c,skin.has):null,motions[id].grip)
    }}
  if(id==='sosuke')actor.prepareBurst=async signal=>(await import('./sosuke-gale.js')).galeBurst(skin,signal)
  if(id==='yayoi'){
    const rewind=skin.enablePracticeRetry()
    actor.retryPracticeVisual=()=>{
      if(!live||holder.parent!==hero.root||skin.scene?.parent!==holder||!rewind())return false
      stride.stop();stride=newStride() // a fitted walk also remembers the old step
      skin.visible(true);hero.rig.visible=false
      return true
    }
  }
  // Before show(), the picker alone owns this off-scene preview. On cancel,
  // unsubscribe immediately; characterModel also disposes a late GLTF parse.
  const ready=Promise.all([skin.start(),import('./locomotion.js')]).then(([ok,{dress,gaits}])=>{
    newStride=()=>dress(skin,hero,gaits[id]);stride=newStride()
    if(!ok){if(unclaimed)skin.stop();throw Error('Guest model unavailable: '+id)}
    return {id,avatar:hero,actor}
  })
  return {ready,discard(){
    if(!unclaimed)return false
    unclaimed=false;skin.stop();return true
  }}
}
