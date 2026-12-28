import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {cardMotion,motions} from './card-motions.js'
import {fade,lerp} from './geometry.js'

// Sample only the moving panel in wrist space. Seven small spheres (millimetres)
// follow the relaxed thumb, fingertips, palm and bracer. Limit the whole fold so
// its lining and embroidered piping stay attached to the same three bones.
function sosukeClearance(mesh,hand,panel){
  const probes=[[-64,-102,40,16],[-10,-152,16,33],[-10,-138,-19,36],[0,-58,17,44],
    [0,-40,-19,44],[-16,27,-20,64],[-21,113,-29,69]].map(([x,y,z,r])=>[new T.Vector3(x,y,z).multiplyScalar(.001),r*.001])
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  const inverse=new T.Matrix4(),point=new T.Vector3(),vertices=[]
  const {bones}=mesh.skeleton
  for(let i=0;i<position.count;i++){
    if(position.getY(i)<.52)continue
    for(let k=0;k<4;k++)if(skinWeight.getComponent(i,k)&&panel.includes(bones[skinIndex.getComponent(i,k)])){
      vertices.push(i);break
    }
  }
  return ()=>{
    hand.updateWorldMatrix(true,false)
    for(const bone of panel[0].parent.children)if(bone.isBone)bone.updateWorldMatrix(false,false)
    mesh.updateMatrixWorld(true)
    inverse.copy(hand.matrixWorld).invert().multiply(mesh.matrixWorld)
    let gap=.020
    for(const i of vertices){
      mesh.getVertexPosition(i,point).applyMatrix4(inverse)
      for(const [centre,radius] of probes){
        const distance=point.distanceToSquared(centre)
        if(distance<(radius+gap)**2)gap=Math.sqrt(distance)-radius
        if(gap<.011)return 1
      }
    }
    return fade(gap,.020,.011)
  }
}

// Sosuke's split coat has two independent panels. Follow the posed limbs in
// their parents' space, leaving the shared gait, grip and card clips alone.
function sosukeCloth(scene){
  const v=new T.Vector3(),panels=[]
  const sides=['Left','Right'].map((side,i)=>{
    const bone=part=>scene.getObjectByName(side+part),sign=i?-1:1
    const arm=bone('Arm'),elbow=bone('Elbow'),hand=bone('Hand'),mantle=bone('Mantle'),cuff=bone('Cuff')
    const thigh=bone('Thigh'),shin=bone('Shin'),skirt=bone('Skirt'),gusset=bone('Gusset'),hem=bone('Hem')
    const clearance=i===0?sosukeClearance(scene.getObjectByName('Jinbaori'),hand,[skirt,gusset,hem]):null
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
      if(!gap)return
      const reach=v.z+skirt.position.z
      // Roll the left seam forward as the knee lowers beside the free hand.
      const roll=clearance?fade(Math.abs(v.z-.28),.075,.04)*fade(Math.abs(v.x-.151),.07,.043)
        *fade(Math.abs(skirt.position.z-.085),.075,.038):0
      const spread=open*(.4+.8*fade(v.y,-.435,-.29))-.2
      const fit=amount=>{
        skirt.position.x+=amount*(1-.9*roll)
        skirt.position.z+=amount*.65*roll
        if(roll)skirt.rotateY(6*amount*roll)
        gusset.position.x+=amount*lerp(spread,.38,roll)
        gusset.rotation.z+=amount*(3*open-1)
        hem.position.x+=amount*.5
      }
      fit(gap)
      if(clearance&&reach>.158)fit(-gap*fade(reach,.158,.18)*clearance())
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
