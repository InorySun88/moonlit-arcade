import * as T from './vendor/three.js'
import {fade} from './geometry.js'
import {resident} from './fujino.js'

// Volley contains the change of grip, recoil and quarrel flight. Run the
// wall, sound and clip from the same clock, even if the rig loads mid-shot.
export function juzo(layer,wall){
  const post=wall.trigger
  let mixer,clips,active
  const {stand,prepare,blocks}=resident(layer,'juzo',(model,rig)=>{
    mixer=rig
    clips=model.animations.map(clip=>mixer.clipAction(clip))
    clips[1].setLoop(T.LoopOnce,1).clampWhenFinished=true
  },()=>{mixer=clips=active=null})
  stand.position.set(post.x-1.28,0,post.z-.74)
  function update(here,player,dt,shot){
    stand.visible=here&&Math.abs(player.y)<4&&Math.hypot(player.x-post.x,player.z-post.z)<43
    if(!stand.visible)return
    prepare()
    if(!mixer)return
    const next=clips[shot?1:wall.open?2:0]
    if(active!==next){
      active?.stop()
      active=next.reset().play()
    }
    if(shot)mixer.setTime(shot.t)
    else mixer.update(dt)
    stand.rotation.y=shot?2.48-.66*fade(shot.t,0,1.7):wall.open?1.06:2.48
  }
  function frame(cam,shot,showWall){
    const t=shot?.t||0,wide=shot?.motion?fade(t,.65,3.78):+showWall
    const impact=shot?.motion?fade(t,4.32,4.35)*fade(t,4.72,4.35):0
    cam.position.set(post.x+1.25+wide*.88,1.78+.36*wide+.047*impact*Math.sin(61*t),post.z-1.57+wide*4.46)
    cam.lookAt(post.x-1.29+1.32*wide,1.24+.05*wide,post.z-.89-wide*1.13)
    cam.updateMatrixWorld()
  }
  function volley(trip,effect,motion){
    function shot(dt){
      const prev=shot.t
      shot.t+=Math.min(dt,.12)
      if(prev<4.235&&shot.t>=4.235)effect('release')
      if(prev<4.32&&shot.t>=4.32&&trip.finishBarracks('breach'))effect('critical')
      return shot.t>=6.6
    }
    shot.t=0
    shot.volley=true
    shot.motion=motion
    return shot
  }
  return {blocks,update,frame,volley}
}
