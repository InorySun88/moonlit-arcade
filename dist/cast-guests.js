import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {cardMotion,motions} from './card-motions.js'
import {fade} from './geometry.js'

// Sosuke's split coat has two independent panels. Follow the posed limbs in
// their parents' space, leaving the shared gait, grip and card clips alone.
function sosukeCloth(scene){
  const v=new T.Vector3(),panels=[]
  const sides=['Left','Right'].map((side,i)=>{
    const bone=part=>scene.getObjectByName(side+part),sign=i?-1:1
    const arm=bone('Arm'),elbow=bone('Elbow'),hand=bone('Hand'),mantle=bone('Mantle'),cuff=bone('Cuff')
    const thigh=bone('Thigh'),shin=bone('Shin'),skirt=bone('Skirt'),gusset=bone('Gusset'),hem=bone('Hem')
    panels.push(skirt,gusset,hem)
    return walking=>{
      // The embroidered edge lifts with the upper arm. A bent wrist pushes
      // the rigid end of the bracer up the forearm instead of twisting it.
      v.copy(elbow.position).applyQuaternion(arm.quaternion).normalize()
      const lift=fade(v.y+.15*Math.abs(v.z)-.12*sign*v.x,-.1,.48)
      mantle.position.set(-.06*sign,.074,-.035*v.z).multiplyScalar(lift)
      cuff.position.copy(hand.position).normalize().multiplyScalar(-.029*fade(1-hand.quaternion.w**2,.055,.63))
      if(!walking)return
      // Only open the panel where the knee overtakes its animated fold.
      v.copy(shin.position).applyQuaternion(thigh.quaternion).add(thigh.position)
      const ahead=Math.max(0,Math.min(.095,v.z-.055,v.z-skirt.position.z-.03))
      const gap=sign*ahead*fade(sign*v.x,.015,.14)*fade(v.y,-.45,-.425)
      // Tuck the upper fold under the passing hand until the thigh rises or swings forward.
      const open=Math.max(fade(v.y,-.44,-.4),fade(v.z,.15,.2))
      skirt.position.x+=gap
      gusset.position.x+=gap*(open*(.4+.8*fade(v.y,-.435,-.29))-.2)
      gusset.rotation.z+=gap*(3*open-1)
      hem.position.x+=gap*.5
    }
  })
  return {scene,
    // skin.stride restores the six panel joints before the next mixer update or card.
    track(body){if(body&&!body.driven.includes(panels[0]))body.driven.push(...panels)},
    fit(walking){for(const side of sides)side(walking)}
  }
}

// Guests without a historical game-body use the existing player's movement, weapon, camera
// and card engine. The imported skin supplies only the third-person performance.
export const newGuests={
  sosuke:{name:'宗介',english:'Sosuke',weapon:'长枪 · 裁风',family:'spear',style:'gale'},
  yayoi:{name:'弥生',english:'Yayoi',weapon:'秘械 · 逆砂',family:'special',style:'clock'},
  yae:{name:'八重',english:'Yae',weapon:'战锤 · 晚钟',family:'hammer'}
}
export function castGuest(hero,id){
  const meta=newGuests[id],holder=new T.Group()
  let live=false,unclaimed=true,stride,newStride,cloth
  const skin=characterModel(id,holder,on=>{
    if(live)hero.rig.visible=!on
    if(id==='sosuke'&&cloth?.scene!==skin.scene)
      cloth=skin.scene?.getObjectByName('LeftMantle')&&sosukeCloth(skin.scene)
  })
  const actor={...meta,freeOnly:true,portrait:'./art/card_weapon_'+meta.family+'.webp',
    show(){unclaimed=false;live=true;hero.root.add(holder);skin.visible(true);hero.rig.visible=!skin.scene;skin.start()},
    hide(){live=false;skin.stop();stride.stop();holder.removeFromParent();hero.rig.visible=true},
    walk(t,dt,speed){
      skin.visible(true)
      const body=cloth&&stride.body
      cloth?.track(body)
      stride.walk(t,dt,speed)
      cloth?.fit(!!body)
    },
    drawCast(t,p){
      skin.visible(!p.eyeView)
      const c=p.castAction
      skin.play(t,c?cardMotion(id,c,skin.has):null,motions[id].grip)
      cloth?.fit(false)
    }}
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
