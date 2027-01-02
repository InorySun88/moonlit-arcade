import {dress,gaits} from './locomotion.js'
import {fade} from './geometry.js'

// The non-saving tour shares the field driver. All cuts, grips and hits live on the equipped skin.
export function sakuyaTour(skin,hero,renderer,stage,labels){
  const stride=dress(skin,hero,gaits.sakuya)
  let next=0,cut=null,age=0,shot=null,pending=null,playing=false
  function cancel(){
    pending?.abort();pending=null
    shot?.dispose();shot=null
    if(cut)skin.scene.getObjectByName('SakuyaKatana').material.emissive.setHex(0)
    cut=null;playing=false;stride.stop()
    labels()
  }
  function attack(){
    cancel()
    const attacks=skin.scene.userData.attacks,names=Object.keys(attacks)
    const name=names[next]
    cut={name,...attacks[name]}
    next=(next+1)%names.length;age=0
    labels()
  }
  async function perform(){
    const stop=playing||pending
    cancel()
    if(stop)return
    const request=pending=new AbortController()
    labels()
    try{
      const {thousandLeaves}=await import('./sakuya-film.js')
      if(request.signal.aborted)return
      const ready=await thousandLeaves(renderer,stage,request.signal)
      // The promise may have settled just before a cancel or a new generation.
      if(request!==pending){ready.dispose();return}
      shot=ready;playing=true;age=0
    }catch(error){
      if(!request.signal.aborted)throw error
    }finally{
      if(request===pending){pending=null;labels()}
    }
  }
  return {
    attack,perform,cancel,
    get busy(){return !!(cut||pending||playing)},
    get playing(){return playing},
    get loading(){return !!pending},
    get number(){return cut?next||5:next+1},
    film(dt){
      if(!playing)return false
      if(shot.draw(skin,age)){age+=dt;return true}
      cancel()
      return false
    },
    pose(t,dt,speed){
      if(cut){
        const {name,duration,beats}=cut
        if(age>duration){cancel();return false}
        const weight=1-fade(age,0,.09)*(1-fade(age,duration-.15,duration))
        skin.sample(name,age,age/duration,{name:'Idle',at:t%4.8/4.8,weight})
        const glow=Math.max(...beats.map(at=>1-fade(Math.abs(at-age),.01,.105)))
        skin.scene.getObjectByName('SakuyaKatana').material.emissive.setRGB(.39*glow,.74*glow,glow)
        age+=dt
        return true
      }
      if(speed||stride.gait>.005){stride.walk(t,dt,speed);return true}
      return false
    },
    stop:cancel
  }
}
