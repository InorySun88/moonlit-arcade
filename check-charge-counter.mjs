import assert from 'node:assert/strict'

// Actual first-area map encounter. Replay physical hand slots in the same seed;
// no altered HP, card search, injected opponent, shield, heat, or synthetic attack.
export function checkChargeCounter(G,createJourney,world,map,slot,pendingCharge){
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
  j.save();const raw=st.getItem(slot)
  const shields=b=>Array.from(b.enemies,e=>e.violet||0)
  const act=(j,id)=>{
    const s=j.state,b=s.battle,n=b.events.length
    if(id){const i=b.hand.findIndex((uid,i)=>G.definition(s,uid).origin===id&&!G.cardReason(s,i));assert(i>=0,id);assert(j.dispatch({type:'play',index:i}).ok)}
    else assert(j.dispatch({type:'endTurn'}).ok)
    return Array.from(b.events.slice(n))
  }
  const idle=es=>assert(!es.some(e=>e.charged||e.type==='enemy-decision'||e.type==='counter-turn'||e.type==='enemy-windup'))
  assert.deepEqual([s.lv,s.hp,s.battle.turn,pendingCharge(s),shields(s.battle)],[1,220,2,0,[305,419]])
  const [direct]=start(raw),sb=direct.state,bb=sb.battle
  idle(act(direct));assert.deepEqual([sb.hp,bb.turn,shields(bb)],[220,3,[305,419]])
  const expected=Math.max(0,pendingCharge(sb)-bb.block),es=act(direct)
  assert.deepEqual(es.filter(e=>e.charged).map(e=>e.actor),Array.from(bb.enemies,e=>e.instanceId))
  assert(expected>0);assert.equal(220-sb.hp,expected)
  for(const early of [false,true]){
    const [guarded,gs]=start(raw),sg=guarded.state,bg=sg.battle,card='arts_oath_6'
    if(early){
      idle(act(guarded,card));assert.deepEqual([sg.hp,bg.turn,shields(bg)],[220,3,[289,419]])
      assert.equal(pendingCharge(sg),0)
      guarded.save()
    }else idle(act(guarded))
    const [resumed]=start(gs.getItem(slot)),sr=resumed.state,br=sr.battle
    if(early){
      idle(act(resumed,'arts_oath_7'))
      assert.equal(br.turn,3,'the next ordinary card must not hand the turn away')
    }
    const prior=br.turn,combat=act(resumed,early?undefined:card)
    const [a,z]=br.enemies
    assert.deepEqual(combat.filter(e=>e.charged).map(e=>e.actor),[a.instanceId])
    assert(combat.some(e=>e.type==='parry'&&e.source===a.instanceId))
    assert(combat.some(e=>e.type==='card-start'&&e.forced&&e.id===card&&e.targets.includes(a.instanceId)&&e.targets.includes(z.instanceId)))
    assert(!combat.some(e=>e.type==='damage'&&e.target==='player'))
    assert(combat.some(e=>e.type==='counter-turn'))
    assert.deepEqual([sr.hp,br.turn,br.shieldTurn,a.violet],[220,prior+1,prior+1,0]);assert(z.violet>0)
    const later=act(resumed)
    assert.deepEqual(later.filter(e=>e.charged).map(e=>e.actor),[z.instanceId])
    assert.equal(z.violet,0)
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
    q.save();const [r]=start(qs.getItem(slot)),b=r.state.battle
    assert.deepEqual(shields(b),[330,0]);idle(act(r,'arts_oath_6'))
    const startTurn=b.turn,ev=act(r),reclaimed=ev.findIndex(e=>e.type==='counter-turn')
    assert(reclaimed>=0)
    assert.deepEqual(ev.slice(0,reclaimed).filter(e=>e.type==='enemy-decision').map(e=>e.intent),['charged'])
    assert.deepEqual(ev.slice(reclaimed).filter(e=>e.type==='enemy-decision').map(e=>e.intent),['phase'])
    assert.equal(b.turn,startTurn+1);assert.equal(b.shieldTurn,b.turn)
    assert(b.enemies[1].violet>0&&!b.shieldCarry)
  }

}
