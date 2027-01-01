import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
import assert from 'node:assert/strict'

// Render the shipped battle details for the selected enemy without loading its images.
function details(createSatchel,trip){
  const previous=globalThis.document,feedback={}
  const panel={open:false,addEventListener(){},replaceChildren(){},showModal(){},querySelector:q=>q==='#feedback'?feedback:null,classList:{toggle(){}}}
  try{
    globalThis.document={getElementById:()=>panel}
    createSatchel(trip,()=>{},()=>{})('details')
    return panel.innerHTML.match(/<p class="wardInfo">([^<]+)<\/p>/)?.[1]
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
}


// Actual first-area map encounter. Replay physical hand slots in the same seed;
// no altered HP, card search, injected opponent, shield, heat, or synthetic attack.
export function checkChargeCounter(G,createJourney,world,map,slot,pendingCharge,createSatchel){
  // Keep legacy direct-level-seven and All Cards fixtures at their original values; field crown stats are covered by check-area01-foe-levels.
  for(const [mode,hp,atk] of [['challenge',1512,15],['all-cards',2646,24]]){
    const fresh=createJourney(world,map,null,398,mode);fresh.begin()
    assert(G.startBattle(fresh.state,{zone:0,node:43,type:'主Boss',encounterIndex:0}).ok)
    const e=fresh.state.battle.enemies[0]
    assert.deepEqual([e.monsterId,e.level,e.maxhp,e.atk],['lord_0',7,hp,atk])
  }
  const seed=1,ctx={zone:0,node:7,fieldCell:10,encounterIndex:1,type:'战斗'}
  const store=raw=>{const values={...(raw?{[slot]:raw}:{})};return {getItem:k=>values[k]??null,setItem:(k,v)=>{values[k]=v}}}
  const start=(raw,st=store(raw))=>{const j=createJourney(world,map,st,seed);j.begin();assert(!j.blocked);return [j,st]}
  const [j,st]=start(),s=j.state
  for(const a of [{type:'armWeapon',family:'greatsword'},{type:'katanaPreset',key:'oath',family:'greatsword'}])assert(G.dispatch(s,a).ok)
  assert.deepEqual(Array.from(G.court.encounter(s,ctx).monsters,x=>x.id),['court_thread','court_tide'])
  assert(G.startBattle(s,ctx).ok)
  const actions='11 01 10 15 13 10 15 06 00 03 00 - 15 00 00 04 03 11 02 04 10 04 02 00'.split(' ')
  for(const a of actions){
    if(a==='-'){assert(G.dispatch(s,{type:'endTurn'}).ok);continue}
    const [target,index]=[...a].map(Number)
    if(target!==s.battle.enemyIndex)assert(G.dispatch(s,{type:'selectEnemy',index:target}).ok)
    assert.equal(G.cardReason(s,index),'');assert(G.dispatch(s,{type:'play',index}).ok)
  }
  j.save();const disk=st.getItem(slot),raw=legacyBattleFixture(disk,s);assert(!JSON.parse(disk).state.battle)
  const shields=b=>Array.from(b.enemies,e=>e.violet||0)
  const act=(j,id)=>{
    const s=j.state,b=s.battle,n=b.events.length
    if(id){const i=b.hand.findIndex((uid,i)=>G.definition(s,uid).origin===id&&!G.cardReason(s,i));assert(i>=0,id);assert(j.dispatch({type:'play',index:i}).ok)}
    else assert(j.dispatch({type:'endTurn'}).ok)
    return Array.from(b.events.slice(n))
  }
  const answers=es=>es.filter(e=>e.answer).map(e=>e.actor),ids=b=>Array.from(b.enemies,e=>e.instanceId)
  const threat=pendingCharge(s)
  assert.deepEqual([s.lv,s.hp,s.battle.turn,shields(s.battle)],[1,220,2,[305,419]]);assert(threat>0)
  // 两面盾刚开就交回合：两位各抢攻一次，紫盾各少四分之一；下回合末两位再放蓄力。
  const [direct]=start(raw),sb=direct.state,bb=sb.battle
  sb.dodge=sb.block=0;bb.block=0
  const cost=Array.from(bb.enemies,e=>G.court.answerCost(e))
  const previews=(journey,kind)=>{
    const {state}=journey,b=state.battle,selected=b.enemyIndex
    const views=Array.from(b.enemies,(e,i)=>{
      if(i!==b.enemyIndex)assert(G.dispatch(state,{type:'selectEnemy',index:i}).ok)
      const own=pendingCharge(state,b.heat,e)
      const text=details(createSatchel,journey)
      assert(text?.includes(kind==='answer'?'「'+G.answerSkill(state,e).name+'」抢攻':e.stage.name+'蓄力中'))
      assert(text.includes('这名首领'+(kind==='answer'?'':'的蓄力连段')+'预计造成 '+own+' 点伤害'))
      return own
    })
    if(b.enemyIndex!==selected)assert(G.dispatch(state,{type:'selectEnemy',index:selected}).ok)
    assert.equal(views.reduce((sum,n)=>sum+n,0),pendingCharge(state))
    return views
  }
  const damagedBy=(events,source)=>events.filter(ev=>ev.type==='damage'&&ev.source===source&&ev.target==='player').reduce((sum,ev)=>sum+ev.hp+ev.shield,0)
  const shown=previews(direct,'answer')
  assert.deepEqual(shown,[48,42]) // not the combined 90 on both enemy cards
  const first=act(direct)
  assert.deepEqual(shown,ids(bb).map(id=>damagedBy(first,id)))
  assert.deepEqual(answers(first),ids(bb));assert(!first.some(e=>e.charged))
  assert.equal(220-sb.hp,threat)
  assert.deepEqual([bb.turn,shields(bb)],[3,[305-cost[0],419-cost[1]]])
  bb.states=[]
  const chargedShown=previews(direct,'charge')
  const left=sb.hp,expected=Math.max(0,pendingCharge(sb)-bb.block),es=act(direct)
  assert.deepEqual(chargedShown,ids(bb).map(id=>damagedBy(es,id)))
  assert.deepEqual(es.filter(e=>e.charged).map(e=>e.actor),ids(bb));assert.deepEqual(answers(es),[])
  assert(expected>0);assert.equal(left-sb.hp,expected)
  for(const early of [false,true]){
    const [guarded,gs]=start(raw),sg=guarded.state,bg=sg.battle,card='arts_oath_6'
    sg.dodge=sg.block=0
    if(!early){act(guarded);bg.states=[]}
    guarded.save()
    assert.equal(gs.getItem(slot),raw);const [resumed]=start(legacyBattleFixture(raw,sg)),sr=resumed.state,br=sr.battle
    const [a,z]=br.enemies,hp=sr.hp,prior=br.turn,held=shields(br),combat=act(resumed,card)
    // 早出接住抢攻，晚出接住蓄力。两种都抢回回合，第二位来不及出手。
    if(early){assert.deepEqual(answers(combat),[a.instanceId]);assert(!combat.some(e=>e.charged))}
    else{assert.deepEqual(combat.filter(e=>e.charged).map(e=>e.actor),[a.instanceId]);assert.equal(a.violet,0)}
    assert(combat.some(e=>e.type==='parry'&&e.source===a.instanceId))
    assert(combat.some(e=>e.type==='card-start'&&e.forced&&e.id===card&&e.targets.includes(a.instanceId)&&e.targets.includes(z.instanceId)))
    assert(!combat.some(e=>e.type==='damage'&&e.target==='player'))
    assert(combat.some(e=>e.type==='counter-turn'))
    assert.deepEqual([sr.hp,br.turn,br.shieldTurn],[hp,prior+1,prior+1]);assert(z.violet>0&&z.violet<held[1])
    assert(!answers(act(resumed)).length)
    if(!early)assert.equal(z.violet,0)
  }
  // The counter itself can push the *other* foe through 90%. Opening its
  // shield is a real non-attack: give control back first, and open it without
  // advancing the player a second time. Same native map, different legal deck.
  {
    const [q,qs]=start(),t=q.state
    const list=[['arts_oath_6',3],['weapon_greatsword',5],['arts_oath_3',3],['arts_oath_4',3],['arts_oath_7',3],['arts_oath_5',3]].flatMap(([id,count])=>Array(count).fill(id))
    assert(G.dispatch(t,{type:'armWeapon',family:'greatsword'}).ok)
    assert(G.dispatch(t,{type:'weaponDeck',family:'greatsword',cards:list}).ok)
    assert(G.startBattle(t,ctx).ok)
    for(const index of [3,2,1,2,0,1,4,3,2,0,3,0,1,4])assert(G.dispatch(t,{type:'play',index}).ok)
    q.save();const clean=qs.getItem(slot);assert(!JSON.parse(clean).state.battle);const [r]=start(legacyBattleFixture(clean,t)),b=r.state.battle
    // 直接到蓄力到期的那个回合，再用同一张反击牌接。
    assert.deepEqual(shields(b),[330,0]);delete b.shieldCarry;delete b.enemies[0].answer
    const startTurn=b.turn,ev=act(r,'arts_oath_6'),reclaimed=ev.findIndex(e=>e.type==='counter-turn')
    assert(reclaimed>=0)
    assert.deepEqual(ev.slice(0,reclaimed).filter(e=>e.type==='enemy-decision').map(e=>e.intent),['charged'])
    assert.deepEqual(ev.slice(reclaimed).filter(e=>e.type==='enemy-decision').map(e=>e.intent),['phase'])
    assert.equal(b.turn,startTurn+1);assert.equal(b.shieldTurn,b.turn)
    assert(b.enemies[1].violet>0&&!b.shieldCarry)
  }

}
