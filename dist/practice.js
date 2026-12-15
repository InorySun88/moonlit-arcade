import {G,chainSeconds} from './rpg.js'
import {disciplines} from './combos.js'
export {disciplines}

// Both the nine-card sandbox and the live-deck trial use the real combat engine.
export function practice(player,family=G.arsenal.equipped(player),draft=player.loadouts[family]){
  let state,style,customTrial=false
  const chain={remaining:0,get count(){return state.battle.comboHits||0}}
  function endChain(){chain.remaining=0}
  function start(free,custom=false){
    const copy=structuredClone(player),k=disciplines[style].family
    customTrial=custom
    copy.hp=copy.maxhp
    if(!G.arsenal.legal(copy,draft,family))copy.loadouts[family]=draft.slice()
    if(!custom)copy.loadouts[k]=G.arsenal.presets[style].slice()
    copy.rng=state?.rng??player.rng
    const res=G.startBattle(copy,{practiceFamily:k,zone:0,type:'战斗',node:1,encounterIndex:0,monsters:['court_frost']})
    if(!res.ok)throw Error(res.reason)
    state=copy
    const b=copy.battle,foe=b.enemies[0]
    b.name='演武场'
    const enemy=b.monsterData[foe.monsterId],rules=enemy.demoStats||enemy
    rules.thresholds=[];delete rules.burstSkill
    rules.randomSkills=[{id:'attack',name:'试招',power:1,targetMode:'single'}]
    delete foe.plannedIntent
    delete b.plannedIntent
    b.hp=b.maxhp=foe.hp=foe.maxhp=999999
    b.freePractice=free
    endChain()
    if(free)restore()
  }
  function restore(){
    const b=state.battle
    b.hand=disciplines[style].cards.slice()
    b.draw=[];b.discard=[];b.spent=[];b.events=[]
    b.hp=b.enemies[0].hp=b.maxhp
  }
  function choose(key){
    if(!Object.hasOwn(disciplines,key))return
    style=key
    start(true)
  }
  function dispatch(action){
    if(action.type!=='play'&&action.type!=='endTurn')return {ok:false}
    const b=state.battle,from=b.events.length
    const res=G.dispatch(state,action)
    if(!res.ok)return res
    const events=b.events.slice(from)
    state.hp=state.maxhp
    if(b.freePractice)restore()
    chain.remaining=b.chainCard?chainSeconds:0
    return {ok:true,events}
  }
  const preset=G.arsenal.preset(player,family,draft)
  choose(disciplines[preset]?preset:Object.keys(disciplines).find(k=>disciplines[k].family===family))
  return {get state(){return state},chain,dispatch,choose,deal(custom=customTrial){start(false,custom)},endChain,get style(){return style},
    get trial(){return !state.battle.freePractice},
    current:()=>({type:'战斗'}),elapse(dt){chain.remaining=Math.max(0,chain.remaining-dt)}}
}
