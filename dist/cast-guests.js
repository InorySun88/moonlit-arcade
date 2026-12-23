import * as T from './vendor/three.js'
import {characterModel,cardClip,gaitClip} from './character-model.js'

// Guests without a historical game-body use the existing player's movement, weapon, camera
// and card engine. The imported skin supplies only the third-person performance.
export const newGuests={
  sosuke:{name:'宗介',english:'Sosuke',weapon:'长枪 · 裁风',family:'spear',style:'gale'},
  yayoi:{name:'弥生',english:'Yayoi',weapon:'秘械 · 逆砂',family:'special',style:'clock'},
  yae:{name:'八重',english:'Yae',weapon:'战锤 · 晚钟',family:'hammer'}
}
export async function castGuest(hero,id){
  const meta=newGuests[id],holder=new T.Group()
  let live=false
  const skin=characterModel(id,holder,on=>{if(live)hero.rig.visible=!on})
  // Prepare off-scene before the roster replaces the current round. A failed load leaves it intact.
  if(!await skin.start()){skin.stop();throw Error('Guest model unavailable: '+id)}
  const actor={...meta,freeOnly:true,portrait:'./art/card_weapon_'+meta.family+'.webp',
    show(){live=true;hero.root.add(holder);skin.visible(true);hero.rig.visible=!skin.scene;skin.start()},
    hide(){live=false;skin.stop();holder.removeFromParent();hero.rig.visible=true},
    walk(t,dt,speed){skin.visible(true);skin.sample(gaitClip(speed),t)},
    drawCast(t,p){
      skin.visible(!p.eyeView)
      const c=p.castAction
      skin.sample(c?cardClip(c.id,c.move,id):'Idle',t,c?.progress??null)
    }}
  return {id,avatar:hero,actor}
}
