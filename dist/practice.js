import {G,catalog} from './rpg.js'
import {regions} from './regions.js'
import {vesperlich} from './rules/vesperlich.js'
import {practiceRaidZones,isPracticeRaid} from './rules/practice-raids.js'
import {disciplines} from './combos.js'
export {disciplines}

export const opponents=regions.filter(r=>catalog.monsters['lord_'+r.id]).map(({id})=>[
  'lord_'+id,...(id?Array.from({length:10},(_,i)=>'mob_'+id+'_'+i):['secret_0_3',...G.court.roster]),
  ...[0,1,2].map(i=>'secret_'+id+'_'+i)
])
opponents[8].splice(1,0,'secret_8_3')
// The cellar has a single optional opponent and no lord or trials.
opponents[9]=['secret_9_0']
for(const [id,zone] of Object.entries(practiceRaidZones))opponents[zone].splice(1,0,id)

// Keep the optional duelist out of player-facing previews until the campaign has met them.
function revealed(player,id){
  if(id!=='secret_8_3')return true
  const entry=player?.bestiary?.[id]
  return !!(entry?.seen||entry?.kills)
}
export const availableOpponents=(player,zone)=>(opponents[zone]||[]).filter(id=>revealed(player,id))

// The curated butterfly demonstration sets up its two prerequisites each round.
const seedButterfly=b=>Object.assign(b,{sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn})

// Run a single real opponent on a disposable copy. Never enter a campaign room.
export function practice(player,family=G.arsenal.equipped(player),draft=player.loadouts[family],actor=null,campaign=player){
  let state,style,opening,reserve,customTrial=false,target='court_frost',mode='infinite',stage=0
  let bookHand,receipt
  function start(free,custom=false){
    const copy=structuredClone(player),k=disciplines[style].family
    receipt=null
    customTrial=custom
    if(G.chapterOne.active(copy))throw Error('闯关档的演武场在击败裂城兽后开放')
    if(copy.campaignMode===G.arsenal.chapter.mode){
      // The unlocked training room is a disposable all-card demonstration.
      // It never changes campaign inventory or save data.
      delete copy.campaignMode;delete copy.loadouts;delete copy.checkpoint
      G.arsenal.migrate(copy)
    }
    copy.hp=copy.maxhp
    if(!G.arsenal.legal(copy,draft,family))copy.loadouts[family]=draft.slice()
    if(!custom)copy.loadouts[k]=G.arsenal.presets[style].slice()
    // A guest demonstrates one weapon. Keep real cards and costs, omit switch cards
    // from the dealt hand. Free practice already has the school's fixed hand.
    if(actor&&!free)copy.loadouts[k]=copy.loadouts[k].filter(id=>!catalog.cards[id].link)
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
    if(free&&style==='mirror')b.mirrorPractice=true
    if(free&&k==='daggers')b.sunPractice=true
    if(free&&style==='swarm')seedButterfly(b)
    if(free&&style==='sleight')b.heat=75
    // The fixed hand stands in for one copy of every move. 盈袖 can draw the second copies.
    reserve=[]
    if(free&&style==='sleight'){
      const pool=new Map()
      for(const uid of [...b.hand,...b.draw]){
        const d=G.definition(copy,uid)
        if(d.move?.school===style)pool.set(d.origin,uid)
      }
      reserve=[...pool.values()]
    }
    bookHand=null
    if(free&&['oboro','lotus','mirror'].includes(style)){
      // One real card per technique is the repeatable demonstration key. The
      // remaining school cards are the actual draw pile; never copy a UID.
      reserve=[...b.hand,...b.draw,...b.discard].filter(id=>G.definition(copy,id).move?.school===style)
      bookHand=disciplines[style].cards.map(key=>{
        const at=reserve.findIndex(id=>G.definition(copy,id).origin===key)
        if(at<0)throw Error('演武牌组缺少招式：'+key)
        return reserve.splice(at,1)[0]
      })
      resetBookHand()
    }else if(free)restore()
  }
  function resetBookHand(){
    const b=state.battle,live=id=>!b.excluded.includes(id)
    // The next round restores a fixed opening, not cards exiled for the battle.
    b.hand=bookHand.filter(live);b.draw=reserve.filter(live)
    b.discard=[];b.spent=[];b.events=[]
  }
  function restoreBookPlay(action,played){
    const b=state.battle
    // Only the manually played demo key returns for another drill. Keep all
    // draws, explicit sends, returns, shuffles and pursuits where they landed.
    if(action.type==='play'&&bookHand.includes(played)){
      const at=b.discard.indexOf(played)
      if(at!==-1){
        b.discard.splice(at,1);b.spent=b.spent.filter(id=>id!==played)
        b.hand.splice(Math.min(action.index,b.hand.length),0,played)
      }
    }
    b.events=[]
  }
  function restore(discard=[]){
    const b=state.battle
    const cards=disciplines[style].cards
    // 金篱 needs a shield. Offer 月门 after the ten fixed keys, at its normal heat cost.
    const hand=actor&&style==='twilight'?[...cards,'arts_sleight_2']:cards
    b.hand=[...hand.filter(id=>!discard.includes(id)),...b.hand.filter(id=>G.definition(state,id).link?.water)]
    b.draw=reserve.slice();b.discard=discard;b.spent=discard.slice();b.events=[]
  }
  function choose(key){
    if(!Object.hasOwn(disciplines,key)||actor&&disciplines[key].family!==family)return
    if(mode==='raid')mode='repeat'
    style=key
    start(true)
  }
  function match(id=target,health=mode,phase=stage){
    if(!revealed(campaign,id)||!opponents.some(group=>group.includes(id))||![0,1,2,3,4,5].includes(phase))return
    if(!['infinite','repeat','raid'].includes(health))return
    if(health==='raid'&&(!isPracticeRaid(id)||actor?.freeOnly))health='repeat'
    target=id;mode=health;stage=phase
    start(mode!=='raid'&&state.battle?.freePractice,customTrial)
  }
  function dispatch(action){
    if(receipt||!state.battle||!['play','endTurn','selectEnemy'].includes(action.type))return {ok:false}
    const b=state.battle,from=b.events.length,turn=b.turn,played=b.hand[action.index]
    const res=G.dispatch(state,action)
    if(!res.ok)return res
    const events=b.events.slice(from)
    // The animation owns the full action batch. In disposable trials retain a
    // recent diagnostic tail; free practice already clears its buffer in restore().
    if(!b.freePractice&&b.events.length>128)b.events=b.events.slice(-64)
    if(mode==='raid'){
      if(!state.hp||!b.hp)receipt={raid:true,outcome:state.hp?'win':'lose',monster:b.name,zone:b.zone,turns:b.turn,
        damageDealt:b.damageDealt,damageTaken:b.damageTaken,breaks:b.challengeStats.breaks}
    }else if(b.turn!==turn){
      state.hp=state.maxhp
      if(b.freePractice&&style==='swarm')seedButterfly(b)
      if(b.freePractice&&style==='sleight')b.heat=75
    }
    if(b.freePractice&&bookHand){
      if(b.turn!==turn)resetBookHand();else restoreBookPlay(action,played)
    }else if(b.freePractice)restore(b.sunPractice&&turn===b.turn?b.discard.filter(id=>id!==played):[])
    return {ok:true,events}
  }
  const preset=G.arsenal.preset(player,family,draft)
  choose(disciplines[preset]?preset:Object.keys(disciplines).find(k=>disciplines[k].family===family))
  return {actor,get state(){return state},dispatch,choose,match,deal(custom=customTrial){start(false,custom)},get style(){return style},
    get mode(){return mode},get receipt(){return receipt},get trial(){return !state.battle?.freePractice},get custom(){return customTrial},get opening(){return opening},get startPhase(){return stage},
    // The library duel and bell warden use the offset lord stage; the dragon has its own bridge.
    current:()=>({type:target.startsWith('lord_')||target===vesperlich.id||target==='raid_bellwarden'?'主Boss':isPracticeRaid(target)?'讨伐Boss':target.startsWith('secret_')?'隐藏Boss':'战斗'})}
}

// Rebuild a clean round from the hero's deck draft or a guest's real school.
// Keep the editor's origin and opponent, never a prior character's HP, heat or hand.
export function practiceRound(player,session,fighter,previous=null,seed){
  const {actor,avatar,id}=fighter
  const source=actor?G.newGame(seed??(crypto.getRandomValues(new Uint32Array(1))[0]||178),'all-cards'):player
  const family=actor?.family||session.family
  const draft=actor?(actor.style?G.arsenal.presets[actor.style]:undefined):session.draft
  const round=practice(source,family,draft,actor,player)
  if(actor?.style&&round.style!==actor.style)round.choose(actor.style)
  if(previous){
    const b=previous.state.battle
    if(id===session.fighter.id){
      round.choose(previous.style)
      if(previous.trial)round.deal(previous.custom)
    }
    const target=b.enemies[0].monsterId
    if(target!=='court_frost'||b.sparring!=='infinite'||previous.startPhase)
      round.match(target,b.sparring,previous.startPhase)
  }
  round.avatar=avatar
  return round
}
