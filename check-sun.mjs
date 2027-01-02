import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
import assert from 'node:assert/strict'
import {daggerTools} from './dagger-check-tools.mjs'
export function checkSun(ctx){
  const {G,cards,names,arena}=daggerTools(ctx),day=ctx.disciplines.twilight.cards
  assert.deepEqual(Array.from(day,id=>cards[id].name),['双曙','祭晨','裂昼','日海','金篱','曦轮','反刃','曜石','日影·赤练','蓄阳'])
  for(const id of day)assert(cards[id].move.heat>0&&!cards[id].move.use,id)
  for(const [name,base] of [['双曙',1],['裂昼',1],['日海',5],['曦轮',3],['曜石',1]]){
    for(const bright of [false,true]){
      const q=arena([name],{sun:bright?100:10,heat:0,moon:100}),{p,hits}=q.cast(q.hand[0]),m=cards[names[name]].move
      assert.equal(p.hits,base*(bright?2:1),name);assert.equal(hits.length,p.hits*(p.targetMode==='all'?2:1))
      assert.deepEqual([p.price.mode,q.b.heat,q.b.moon,q.b.sun],['heat',m.heat,100,bright?100:10+m.heat])
    }
  }
  {
    const q=arena(['曦轮'],{sun:75,heat:0}),{hits}=q.cast(q.hand[0])
    assert.equal(hits.length,6);assert(hits.every(e=>e.critical));assert(G.combos.sunlit(q.b));assert.equal(q.b.heat,25)
  }
  {
    const q=arena(['日海'],{sun:80,heat:35});q.b.sunAttack={percent:100,until:q.b.turn}
    const {p,hits}=q.cast(q.hand[0]);assert.equal(p.hits,10);assert(p.channel.powers.every(n=>n===280));assert.equal(hits.length,20)
  }
  {
    const q=arena(['日影·赤练'],{heat:60,used:15,sun:90,moon:90}),{p,hits}=q.cast(q.hand[0])
    assert.equal(hits.length,20);assert.equal(p.channel.frames.length,21);assert.equal(p.channel.copies,2)
    assert.deepEqual([q.b.sun,q.b.moon,q.b.heat,q.b.heatUsed],[100,90,0,0])
    assert(G.combos.sunlit(q.b)&&!G.combos.moonlit(q.b))
  }
  for(const bright of [false,true]){
    const q=arena(['日影·赤练'],{sun:25,moon:50})
    if(bright)q.b.sunTurn=q.b.turn // same-turn perk retained after an earlier weapon switch
    const {p,hits,events}=q.cast(q.hand[0]),copies=bright?2:1
    assert.deepEqual([p.hits,hits.length,p.channel.copies],[4*copies,4*copies,copies])
    assert(p.channel.frames.every(f=>f.sun===35&&f.moon===50))
    assert.equal(events.find(e=>e.type==='school-combo').channel.copies,copies)
  }
  {
    const q=arena(['金篱','蓄阳'],{sun:75,heat:15});q.b.block=25
    const {p}=q.cast(q.hand[0]);assert.deepEqual([q.b.block,q.b.sun,p.healPercent,q.s.hp],[0,100,10,700])
    q.cast(q.hand[1]);assert.equal(q.b.sun,100);assert.equal(G.combos.sunAttack(q.b),100)
  }
  {
    const q=arena(['祭晨','月牙'],{heat:0}),[o,c]=q.hand
    const before=JSON.stringify(q.s);assert(!G.playCard(q.s,0,[o]).ok);assert.equal(JSON.stringify(q.s),before)
    q.cast(o,[c]);assert(q.b.discard.includes(c)&&q.b.spent.includes(c));assert.deepEqual([q.b.sun,q.b.moon,q.b.heat],[35,0,10])
  }
  {
    const q=arena(['映轮','双曙','月牙'],{heat:0});q.cast(q.hand[0])
    assert.deepEqual([q.b.sun,q.b.moon,q.b.shadowDouble],[25,25,true]);q.cast(q.hand[1])
    assert.deepEqual([q.b.sun,q.b.moon,q.b.shadowDouble],[75,25,false]);q.cast(q.hand[2])
    assert.deepEqual([q.b.sun,q.b.moon,q.b.heat,q.b.heatUsed],[75,50,25,25])
  }
  {
    const q=arena(['反刃'],{sun:90,heat:100});for(const e of q.b.enemies){
      const d=q.b.monsterData[e.monsterId];(d.demoStats||d).randomSkills=[{id:'attack',name:'试招',power:1}];e.atb=1000;delete e.plannedIntent
    }q.b.atb=1000;delete q.b.plannedIntent
    const {hits,events}=q.cast(q.hand[0]);assert(events.some(e=>e.type==='parry'));assert.equal(hits.length,4);assert(hits.every(e=>e.critical));assert.equal(q.b.sun,100);assert(!G.combos.sunlit(q.b)&&!G.combos.moonlit(q.b))
  }
  {
    const q=arena(['映轮','link_random_hot'],{sun:100,moon:100,heat:0})
    assert(G.endTurn(q.s).ok);assert.deepEqual([q.b.sun,q.b.moon],[100,100]);assert(!G.combos.sunlit(q.b)&&!G.combos.moonlit(q.b))
    const at=id=>q.b.hand.findIndex(k=>G.katana.origin(q.s,k)===id)
    function find(id){if(at(id)<0)assert(G.arsenal.seek(q.s,d=>d.origin===id,{recover:true}));return at(id)}
    assert(G.playCard(q.s,find(names['映轮'])).ok);assert(G.combos.sunlit(q.b)&&G.combos.moonlit(q.b))
    assert(G.playCard(q.s,find('link_random_hot')).ok);assert.notEqual(q.b.arm,'daggers');assert.deepEqual([q.b.sun,q.b.moon,q.b.sunTurn,q.b.moonTurn,q.b.shadowDouble],[0,0,q.b.turn,q.b.turn,false])
  }
  function challengeDuel(){
    const A=G.arsenal,s=G.newGame(71,A.chapter.mode),type=G.getContent().arsenal.groups.daggers[0]
    s.bosses[A.chapter.boss]=true;A.chapter.win(s);s.zone=1
    const gear=G.makeGear(s,1,'weapon','common',type,G.gearTemplate(1,'weapon',type).id)
    s.lv=gear.levelRequired;G.giveGear(s,gear);assert(A.arm(s,'daggers').ok)
    // Keep an ordinary, owned 20-card Challenge deck. The sandbox preset's
    // Greatsword switch is not a legal card in this unlicensed save.
    const wing=names['翼展']
    assert(G.grantCard(s,wing).ok)
    const deck=[...s.loadouts.daggers.slice(0,-2),wing,'link_weapon_katana']
    assert(G.dispatch(s,{type:'weaponDeck',family:'daggers',cards:deck}).ok)
    A.unlock(s)
    assert(G.startBattle(s,{zone:0,node:16,type:'战斗',monsters:['court_bull','court_drake']}).ok)
    const b=s.battle
    Object.assign(b,{sun:75,moon:75})
    b.draw.push(...b.hand.splice(0))
    const hand=[names['双曙'],wing].map(id=>A.seek(s,d=>d.origin===id));assert(hand.every(Boolean))
    return {s,hand}
  }
  // A mid-battle pre-unification save: keep physical IDs, card order, selected deck and possessions.
  for(const mode of ['all-cards','challenge']){
    const q=mode==='challenge'?challengeDuel():arena(['双曙','翼展'],{sun:75,moon:75}),snap=JSON.parse(JSON.stringify(q.s)),b=snap.battle
    snap.campaignMode=mode;delete b.daggerCycle
    const [c]=q.hand;b.cardData[c].move={school:'twilight',use:35,heat:0};b.dawnFees[c]='vent'
    b.wingGuard={card:{...b.cardData[q.hand[1]],move:{school:'swarm',metric:'dodge',counter:40}},mult:.4,hits:6,forceCrit:true}
    const hand=[...b.hand],deck=[...snap.loadouts.daggers],owned=JSON.stringify(snap.souls.red)
    assert.equal(G.arsenal.legal(snap,deck,'daggers'),'')
    const raw=JSON.stringify(snap),live=G.migrate(JSON.parse(raw)),again=G.migrate(JSON.parse(JSON.stringify(live)))
    assert.equal(JSON.stringify(snap),raw);assert.deepEqual([...live.battle.hand],hand);assert.deepEqual([...live.loadouts.daggers],deck)
    assert.equal(JSON.stringify(live.souls.red),owned);assert.equal(G.definition(live,c).move.heat,25);assert(!live.battle.dawnFees[c]);assert.equal(JSON.stringify(live.battle.wingGuard),JSON.stringify(b.wingGuard))
    assert.deepEqual([again.battle.sun,again.battle.moon,again.battle.daggerCycle],[75,75,3])
  }
  {
    const q=arena(['双曙','月牙']),old=JSON.parse(JSON.stringify(q.s)),b=old.battle
    const [d,c]=q.hand,hand=[...b.hand]
    delete b.sun;delete b.daggerCycle;delete b.cardData.arts_sleight_10
    b.phase='retired';b.cardData[c]={...b.cardData[c],name:'旧月牌',move:{school:'sleight',when:'left'}}
    const live=G.migrate(old);assert.deepEqual([...live.battle.hand],hand);assert(!('phase' in live.battle))
    assert.equal(G.definition(live,c).name,'月牙');assert.equal(G.definition(live,d).name,'双曙');ctx.verifyPiles(live)
  }
  console.log('日影：费用、双倍实击、反击、计段不转槽、双槽到期与换武通过')
}

// Real seed-2 decks and save envelopes: pay from native meters, carry earned
// statuses, and retain eligible physical cards without rebuilding a parked bar.
export function checkShadowSwitch({G,fresh,slot,verifyPiles}){
  const makeStore=()=>{const memory=new Map();return {getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}}
  let store=makeStore(),j=fresh(store,2)
  const repeat=(ids,n)=>ids.flatMap(id=>Array(n).fill(id))
  const keep='katana_mirror_keep',wheel='arts_swarm_11',dawn='weapon_daggers',edge='arts_twilight_3',stone='arts_twilight_8'
  const tooth='arts_sleight_1',gate='arts_sleight_2',daggers='link_weapon_daggers',greatsword='link_weapon_greatsword',hammer='link_weapon_hammer'
  const decks={
    katana:[...repeat([keep,daggers],3),...repeat(['katana_basic'],14)],
    daggers:[...repeat([wheel,dawn,greatsword,edge,stone,tooth],3),...repeat([gate],2)],
    greatsword:[...repeat([hammer,'weapon_greatsword','tech_greatsword','arts_oath_3','arts_oath_5','arts_oath_7'],3),...repeat(['arts_oath_8'],2)]
  }
  const battle=()=>j.state.battle
  const tuple=b=>[b.arm,b.sun,b.moon,b.sunTurn,b.moonTurn,b.shadowDouble]
  const draw=id=>battle().hand.find(uid=>G.katana.origin(j.state,uid)===id)
  const play=(id,choice)=>{
    const s=j.state,b=battle(),i=b.hand.findIndex((uid,k)=>G.katana.origin(s,uid)===id&&!G.cardReason(s,k))
    assert(i>=0,'Missing playable natural draw: '+id+' · '+b.hand.map(uid=>G.definition(s,uid).name).join('、'))
    const r=j.dispatch({type:'play',index:i,choice});assert(r.ok,r.reason);return r.events
  }
  function reload(expect){
    const durable=store.getItem(slot);assert(j.save());assert.equal(store.getItem(slot),durable,'new combat actions never write')
    const raw=legacyBattleFixture(durable,j.state);store.setItem(slot,raw) // exercise the historical v8 reader at this legally reached hand
    assert.deepEqual(tuple(JSON.parse(raw).state.battle),expect)
    const prev=battle();j.suspend()
    j=fresh(store,2)
    assert(j.saved&&!j.incompatible&&battle()!==prev)
    assert.equal(store.getItem(slot),raw,'Reading a valid save must not overwrite its bytes')
    j.begin();assert.deepEqual(tuple(battle()),expect)
    assert.equal(battle().roomBossId,'lord_0');assert.equal(battle().turn,1)
    for(const [k,list] of Object.entries(decks))assert.deepEqual([...j.state.loadouts[k]],list)
    verifyPiles(j.state)
  }
  j.begin()
  for(const [family,cards] of Object.entries(decks)){
    assert.equal(cards.length,20);assert.equal(G.arsenal.legal(j.state,cards,family),'')
    assert(j.dispatch({type:'weaponDeck',family,cards}).ok)
  }
  const z=j.map.zones.get(26)
  assert(j.enter(z.bossTile||z.cells[0],0).ok);assert(j.interact().ok)
  // 月牙 and 月门 build moon shadow natively; the unopened health/energy and the
  // dealt/refilled hand all come from the game, not a synthetic test state.
  // Old saves treated each held 留影 as retained before switching. Preserve that
  // exact historical input to verify a migrated save; new 留影 never marks it.
  for(const uid of battle().hand)if(G.katana.origin(j.state,uid)===keep)(battle().kept??={})[uid]=true
  for(const id of [daggers,edge,dawn,stone,tooth,gate,dawn,dawn])play(id)
  const preWheel=legacyBattleFixture(store.getItem(slot),j.state)
  play(wheel)
  assert.deepEqual(tuple(battle()),['daggers',100,100,1,1,true])
  const held=draw(tooth);assert(held)
  // Model the actual persisted retention flags from a pre-mirror-update save.
  ;(battle().kept??={})[held]=true;assert(G.mirror.held(battle(),held))
  play(greatsword)
  reload(['greatsword',0,0,1,1,false])
  let b=battle(),s=j.state
  assert(b.hand.includes(held)&&G.mirror.held(b,held))
  assert.equal(b.carried[held],'daggers')
  const before=JSON.stringify(s)
  assert(!G.arsenal.swap(s,{link:{family:'greatsword'}},{}).ok)
  assert.equal(JSON.stringify(s),before)
  assert(j.dispatch({type:'selectEnemy',index:0}).ok)
  const i=b.hand.indexOf(held),p=G.combos.plan(s,G.definition(s,held),i)
  assert.deepEqual([p.price.mode,p.price.amount,p.hits,p.sun,p.moon],['cool',25,1,0,0])
  const heat=b.heat,damage=play(tooth).filter(e=>e.type==='damage'&&e.skillId===held&&!e.shadow)
  assert.equal(damage.length,1)
  assert.equal(b.heat,heat-25);assert.equal(b.obsidian,25)
  assert(b.piles.daggers.discard.includes(held)&&!b.carried[held])
  reload(['greatsword',0,0,1,1,false])
  const events=play(hammer)
  assert(events.some(e=>e.type==='weapon-swap'&&e.from==='greatsword'&&e.to==='hammer'&&!e.hot))
  reload(['hammer',0,0,1,1,false])
  assert(j.dispatch({type:'endTurn'}).ok)
  assert.deepEqual(tuple(battle()),['hammer',0,0,null,null,false])
  assert.equal(battle().obsidian,0)

  // Branch from the real pre-映轮 save: the user may carry the physical support,
  // but another weapon cannot use it to rebuild either meter.
  j.suspend();store=makeStore();store.setItem(slot,preWheel);j=fresh(store,2)
  assert(j.saved&&!j.incompatible);j.begin()
  const support=draw(wheel);assert(support);(battle().kept??={})[support]=true;play(greatsword)
  reload(['greatsword',0,0,1,null,false])
  b=battle();s=j.state
  assert(G.mirror.held(b,support)&&b.carried[support]==='daggers')
  const locked=b.hand.indexOf(support),raw=store.getItem(slot),capture=JSON.stringify(s)
  assert.match(G.cardReason(s,locked),/需要装备双刀的武器槽/)
  assert(!j.dispatch({type:'play',index:locked}).ok)
  assert.equal(JSON.stringify(s),capture);assert.equal(store.getItem(slot),raw)
  play(hammer)
  assert.deepEqual(tuple(battle()),['hammer',0,0,1,null,false])
  console.log('自然种子2／真实存档：双槽与映轮清零，实得日炎、月华跨换武至原截止；旧档已保留的月牙仍降温，映轮不能给外武器充槽')
}
