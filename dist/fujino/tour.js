import {dress,gaits} from '../locomotion.js'
import {fade} from '../geometry.js'

const moves=[['Draw',1.6],['Guard',2],['Cleave',1.5],['Sweep',43/30],['Rise',43/30],['Recover',52/30]]

export function fujinoTour(skin,hero,renderer,labels,sound){
  const gait=dress(skin,hero,gaits.fujino)
  let request,shot,age=0,next=0,move
  function cancel(){
    request?.abort();request=null
    shot?.dispose();shot=null
    move=null;gait.stop()
    labels()
  }
  async function perform(){
    const stop=shot||request
    cancel()
    if(stop)return
    const job=request=new AbortController()
    labels()
    try{
      const {lionOath}=await import('./film.js')
      job.signal.throwIfAborted()
      const ready=await lionOath(renderer,job.signal)
      if(job.signal.aborted){ready.dispose();return}
      shot=ready;age=0
    }catch(error){
      if(!job.signal.aborted)throw error
    }finally{
      if(job===request){request=null;labels()}
    }
  }
  return {perform,cancel,stop:cancel,
    get busy(){return !!(request||shot||move)},
    get playing(){return !!shot},
    get loading(){return !!request},
    get number(){return move?next||moves.length:next+1},
    attack(){
      cancel()
      move=moves[next];next=(next+1)%moves.length;age=0
      labels()
    },
    film(dt){
      if(!shot)return false
      if(shot.draw(skin,age,sound())){age+=dt;return true}
      cancel()
      return false
    },
    pose(t,dt,speed){
      if(move){
        const [name,span]=move
        const weight=1-fade(age,0,.09)*(1-fade(age,span-.15,span))
        skin.sample(name,age,age/span,{name:'Lion Oath',at:t%5/5,weight})
        age+=dt
        if(age>=span)cancel()
      }else if(speed||gait.gait>.005)gait.walk(t,dt,speed)
      else skin.sample('Lion Oath',t)
      return true
    }
  }
}
