import {G,catalog,chainSeconds} from './rpg.js'

const {styles}=catalog.arsenal
const sword=['basic','combo','leap','thunder','swallow','retreat','sheathe','isshin','zanshin'].map(k=>'katana_'+k)
const school=key=>Object.values(catalog.cards).filter(c=>c.schoolId===key).map(c=>c.id)
export const disciplines={
  oboro:{name:'朧月流',cards:sword},lotus:{name:'红莲流',cards:school('lotus')},
  mirror:{name:'镜华流',cards:school('mirror')},...styles
}

// Only the clone enters combat. No storage, rewards, equipment grants or movement.
export function practice(player){
  const state=structuredClone(player)
  state.deck=catalog.katanaPresets.oboro.slice()
  const res=G.startBattle(state,{zone:0,type:'战斗',node:1,encounterIndex:0,monsters:['mob_0_2']})
  if(!res.ok)throw Error(res.reason)
  const b=state.battle,foe=b.enemies[0]
  b.name='演武场'
  // A training partner has no charged spell for the second hit to interrupt.
  b.plannedIntent=foe.plannedIntent={...b.plannedIntent,type:'attack',name:'试招',mult:1}
  b.hp=b.maxhp=foe.hp=foe.maxhp=999999
  const chain={remaining:0,get count(){return b.comboHits||0}}
  let style='oboro'
  function endChain(){
    chain.remaining=0
    G.katana.endChain(b)
  }
  function restore(){
    b.energy=9
    b.hand=disciplines[style].cards.slice()
    b.cardAcquisition.katana_zanshin='effect'
    b.draw=['katana_isshin','katana_sheathe','katana_zanshin']
    b.discard.length=0
    if(b.arts)b.arts.free={}
    delete b.mirrorTurnUsed
    b.hp=foe.hp=b.maxhp
    b.events=[]
  }
  function choose(key){
    if(!Object.hasOwn(disciplines,key))return
    style=key
    restore()
  }
  function dispatch(action){
    if(action.type!=='play')return {ok:false}
    const res=G.dispatch(state,action)
    if(!res.ok)return res
    if(b.isshin){
      // The training partner always answers the stance with a telegraphed attack.
      b.isshin.sureDodge=true
      b.events.push({type:'enemy-windup',actor:foe.instanceId,name:'试招',target:'player'})
      G.katana.enemyAction(state,()=>G.katana.enemyAttack(state,foe.instanceId,()=>{}))
    }
    const events=b.events
    restore()
    if(b.chainCard)chain.remaining=chainSeconds
    else endChain()
    return {ok:true,events}
  }
  choose(style)
  return {state,chain,dispatch,choose,endChain,get style(){return style},
    current:()=>({type:'战斗'}),elapse(dt){if((chain.remaining-=dt)<=1e-7)endChain()}}
}
