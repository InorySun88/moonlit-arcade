import {G,catalog,chainSeconds} from './rpg.js'
import {regions} from './regions.js'
import {disciplines} from './combos.js'
export {disciplines}

export const opponents=regions.map(({id})=>[
  'lord_'+id,...(id?Array.from({length:10},(_,i)=>'mob_'+id+'_'+i):G.court.roster),
  ...[0,1,2].map(i=>'secret_'+id+'_'+i),
  ...id?[]:['secret_0_3']
])

// Run a single real opponent on a disposable copy. Never enter a campaign room.
export function practice(player,family=G.arsenal.equipped(player),draft=player.loadouts[family]){
  let state,style,opening,customTrial=false,target='court_frost',mode='infinite',stage=0
  const chain={remaining:0,get count(){return state.battle.comboHits||0}}
  function endChain(){chain.remaining=0}
  function start(free,custom=false){
    const copy=structuredClone(player),k=disciplines[style].family
    customTrial=custom
    copy.hp=copy.maxhp
    if(!G.arsenal.legal(copy,draft,family))copy.loadouts[family]=draft.slice()
    if(!custom)copy.loadouts[k]=G.arsenal.presets[style].slice()
    copy.rng=state?.rng??player.rng
    const res=G.startBattle(copy,{practiceFamily:custom?family:k,zone:catalog.monsters[target].zone,
      type:'战斗',node:1,encounterIndex:0,waves:[],monsters:[{id:target,kind:'boss'}]})
    if(!res.ok)throw Error(res.reason)
    state=copy
    const b=copy.battle,foe=b.enemies[0]
    b.sparring=mode
    opening=null
    if(stage){
      // Starting at a threshold uses the same shield, buff and telegraph as a normal crossing.
      const direct=stage>=4
      const thresholds=catalog.monsters[target].thresholds.slice(0,direct?stage-2:stage)
      const phase=thresholds.at(-1)
      foe.hp=b.hp=Math.round(foe.maxhp*phase.hp)
      foe.thresholdDone=thresholds.map(t=>t.id)
      foe.thresholdQueue.push(structuredClone(phase))
      G.afterAction(copy,true)
      if(direct){
        // Begin with the shield already broken, then play the normal end-of-turn recovery.
        foe.violet=0;foe.shattered=true
        G.endTurn(copy)
      }
      opening=b.events.find(e=>e.type===(direct?'boss-rise':'boss-phase'))
    }
    b.freePractice=free
    endChain()
    if(free)restore()
  }
  function restore(){
    const b=state.battle
    b.hand=disciplines[style].cards.slice()
    b.draw=[];b.discard=[];b.spent=[];b.events=[]
  }
  function choose(key){
    if(!Object.hasOwn(disciplines,key))return
    style=key
    start(true)
  }
  function match(id=target,health=mode,phase=stage){
    if(!opponents.some(group=>group.includes(id))||!['infinite','repeat'].includes(health)||![0,1,2,3,4,5].includes(phase))return
    target=id;mode=health;stage=phase
    start(state.battle.freePractice,customTrial)
  }
  function dispatch(action){
    if(action.type!=='play'&&action.type!=='endTurn')return {ok:false}
    const b=state.battle,from=b.events.length
    const res=G.dispatch(state,action)
    if(!res.ok)return res
    const events=b.events.slice(from)
    state.hp=state.maxhp
    if(b.freePractice)restore()
    chain.remaining=b.hp>0&&b.chainCard?chainSeconds:0
    return {ok:true,events}
  }
  const preset=G.arsenal.preset(player,family,draft)
  choose(disciplines[preset]?preset:Object.keys(disciplines).find(k=>disciplines[k].family===family))
  return {get state(){return state},chain,dispatch,choose,match,deal(custom=customTrial){start(false,custom)},endChain,get style(){return style},
    get trial(){return !state.battle.freePractice},get opening(){return opening},get startPhase(){return stage},
    current:()=>({type:target.startsWith('lord_')?'主Boss':target.startsWith('secret_')?'隐藏Boss':'战斗'}),
    elapse(dt){chain.remaining=Math.max(0,chain.remaining-dt)}}
}
