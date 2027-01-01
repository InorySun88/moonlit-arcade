import {Group} from './vendor/three.js'
import {characterModel,modelTier} from './character-model.js'
import {partnerMark,partnerPermit} from './rules/partner-ultimates.js'
import {partnerOpponent} from './partner-opponent.js'

// Only an explicit, still-current player action can reserve an exact enemy.
// No borrowed field companion, proxy, deferred second dispatch, or cue-based
// damage. The live duel is not modified while the resources load.
export function partnerStage({renderer,state,actor,eligible,changed,motion,
  cast=id=>characterModel(id,new Group()),opponent=partnerOpponent,tier=()=>modelTier,
  film=async(...args)=>(await import('./partner-films.js')).loadPartnerFilm(...args)}){
  let job=null,failed=''
  function drop(j=job){
    if(!j||j.disposed)return
    j.disposed=true
    if(job===j)job=null
    j.controller.abort()
    try{j.take?.dispose()}finally{
      try{j.foe?.dispose()}finally{j.hero?.stop()}
    }
  }
  const present=j=>job===j&&!j.disposed&&j.tier===tier()&&
    !renderer.getContext?.()?.isContextLost?.()
  const valid=j=>present(j)&&eligible(j.id)&&j.mark.live(state())&&actor(j.mark.e.instanceId)===j.actor&&
    (!j.foe||j.foe.same(j.actor,j.mark.e))
  async function prepare(id){
    if(job||!eligible(id))return
    const mark=partnerMark(state(),id),foe=mark&&actor(mark.e.instanceId)
    if(!mark||!foe){failed=id;changed();return}
    const j=job={id,mark,actor:foe,tier:tier(),controller:new AbortController()}
    failed='';changed()
    try{
      j.hero=cast(mark.p.film)
      const skin=foe.filmSkin??foe.skin
      const ready=await j.hero.start()
      if(skin&&!skin.scene&&valid(j))await (skin.pending||foe.refreshSkin?.())
      if(!ready||j.hero.tier!==j.tier||!valid(j))throw Error('演员未就绪或目标已更换')
      j.foe=opponent(foe,mark.e,mark.p.film)
      const take=await film(mark.p.film,3,renderer,j.hero,j.controller.signal,j.foe,true)
      if(!valid(j)){take.dispose();throw Error('目标已更换')}
      j.take=take
      // Fail closed before touching the meter, rewards, RNG or save.
      if(!take.draw(0,motion())||!valid(j)||!(j.permit=partnerPermit(mark,take)))throw Error('伙伴演出不可用')
      return j.permit
    }catch(error){
      if(!j.disposed){failed=id;console.warn('伙伴技准备失败',error)}
      drop(j);changed()
    }
  }
  function play(permit,events){
    const j=job
    if(!j||j.permit!==permit||j.playing)return false
    j.playing=true;j.clock=0;j.next=0
    j.hits=events.filter(e=>e.partnerAt!=null&&e.target===j.mark.e.instanceId)
    return true
  }
  function draw(elapsed,hit){
    const j=job
    if(!j?.playing)return false
    try{
      if(!present(j))return false
      j.clock+=Math.max(0,elapsed)
      // Sample every paid contact even over slow frames. A late RAF may show
      // it late, but never credits a different victim or reruns game logic.
      const next=j.hits[j.next],t=next?Math.min(j.clock,next.partnerAt):j.clock
      if(!j.take.draw(t,motion()))return false
      if(next&&t>=next.partnerAt){j.next++;hit(next)}
      return true
    }catch(error){console.warn('伙伴技演出中断',error);return false}
  }
  return {prepare,play,draw,drop,status:id=>job?.id===id&&!job.playing?'loading':failed===id?'failed':'ready',
    ready:permit=>!!permit&&job?.permit===permit&&valid(job),
    cancelPrepared(){if(job&&!job.playing){drop();changed()}}}
}
