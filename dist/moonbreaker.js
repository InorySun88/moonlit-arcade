import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {ellipsoid,tube,join,fade} from './geometry.js'

// Absolute paw / horn contacts in the exported clips. The battle clock also
// drives hit stop, so a slow frame still shows the pose that landed the blow.
const swipe=['Swipe',1.067,.367],rake=['DoubleRake',1.467,.367,.427]
const gore=['Gore',1.3,.612],slam=['Sunder',2.4,1.233]
const attacks={
  minor_strike:swipe,minor_combo:rake,minor_guard:['Guard',1.067,.319],
  lord_0_pursuit:gore,phase_1:gore,phase_2:rake,phase_3:slam,burst_ultimate:slam
}
function score(clip){
  const [move,span,impact,cadence=.206]=attacks[clip.id]||swipe
  for(const h of clip.hits)h.at=impact+Math.round((h.at-clip.impact)/.206)*cadence
  Object.assign(clip,{move,impact,cadence,last:clip.hits.at(-1)?.at??impact,span})
}

// A lightweight horned silhouette remains playable if both model requests fail.
function silhouette(){
  const hull=[ellipsoid(0,1.6,0,.87,.89,1.57),ellipsoid(0,1.86,1.03,1.03,1.14,.87),
    ellipsoid(0,1.81,1.66,.71,.72,.72)]
  for(const s of [-1,1]){
    for(const z of [-1,1])hull.push(ellipsoid(.63*s,.83,z,.39,.84,.46,10))
    hull.push(tube([[.42*s,2,1.7],[1.12*s,2.41,1.74],[1*s,2.98,1.33],[.6*s,3.12,.85]],.21))
  }
  const mesh=new T.Mesh(join(hull),new T.MeshStandardMaterial({color:0x302c51,emissive:0x201525}))
  mesh.layers.enable(2)
  return mesh
}

export function moonbreaker(root,room,read,coat,pulse,ash,temper){
  let gem,arrived,hurt=-10,prior=0,wasLow=0,rising=false
  const proxy=silhouette(),court=room.role==='field'&&room.trip.map.curtain?.court
  root.add(proxy)
  const skin=characterModel('moonbreaker',root,on=>{proxy.visible=!on},mat=>{
    coat(mat)
    if(mat.name==='Heart')gem=mat
  },read)
  skin.start()
  function fieldPose(t,inView,effect){
    if(inView&&court?.intact&&skin.scene)arrived??={t,yaw:root.rotation.y}
    if(arrived){
      // Plant the hind feet through impact even if the player circles the ring.
      const elapsed=t-arrived.t,turn=root.rotation.y-arrived.yaw
      root.rotation.y=arrived.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*fade(elapsed,1.62,slam[1])
      if(elapsed>=slam[2]&&court.intact){
        court.strike()
        effect?.('collapse')
      }
      if(elapsed<slam[1])return display(t,slam[0],elapsed/slam[1])
      arrived=null
    }
    display(t,'Idle',null)
  }
  function pose(t,prep=0,lunge=0,hit=0,dead=0,stun=0,dissolve=0,move='',beat,aim,stage=0,low=0,shatter,frame,q=null){
    if(hit>prior)hurt=t
    prior=hit
    pulse.value=hit*hit
    ash.value=Math.max(dissolve,fade(dead,.67,1))
    if(low>wasLow)rising=false
    if(low<wasLow)rising=true
    wasLow=low
    if(dead){move='Fall';q=Math.min(1,dead*1.26)}
    else if(low>0&&!move){move='Recover';q=(rising?2.35-1.08*low:.84*low)/2.35}
    else if(!move&&t-hurt<.667){move='Hurt';q=(t-hurt)/.667}
    if(proxy.visible)proxy.rotation.x=.08*prep-.13*lunge+.24*dead
    display(t,move||'Idle',q,stage,dead)
  }
  function display(t,move,q,stage=0,dead=0){
    const energy=move==='Sunder'?fade(q,0,.37)*(1-fade(q,.53,.82)):move==='Roar'?.72*Math.sin(Math.PI*q):0
    temper.value=(stage>=2?.31:0)+energy*.66
    if(gem)gem.emissiveIntensity=(1.2+.23*Math.cos(t*4)+energy*6)*(1-dead)
    skin.sample(move,t,q==null?null:Math.min(.99999,q))
  }
  return {root,pose,fieldPose,score,height:3.63,lift:0,shade:1.27,lordScale:1.72,energy:0xffae48,
    eyes(point){
      const head=skin.scene?.getObjectByName('Head')
      return head?head.localToWorld(point.set(0,.112,.65)):root.localToWorld(point.set(0,2.48,2))
    },
    style:{key:'moonbreaker',heavy:true,ranged:false},get filmSkin(){return skin},refreshSkin:skin.refresh,
    release(){
      skin.stop();gem=null
      proxy.geometry.dispose();proxy.material.dispose()
      root.removeFromParent()
    }}
}
