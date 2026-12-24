import assert from 'node:assert/strict'

// Focused mechanics fixtures. Natural decks/rooms/stats are checked separately
// in check-greatsword-level1.mjs; these cases deliberately isolate boundaries.
export async function checkGreatsword({G,battle,disciplines,index,player,journey}){
  const {cardRule,forecast,practiceGateHint}=await import('./dist/combos.js')
  const {practice}=await import('./dist/practice.js')
  const book=G.getContent().cards
  function cast(s,id){
    const b=s.battle,i=index(s,id),d=G.definition(s,b.hand[i]),from=b.events.length
    const p=G.combos.plan(s,d,i),res=G.playCard(s,i)
    assert(res.ok,d.name+': '+res.reason)
    const events=Array.from(b.events.slice(from))
    return {p,events,hits:events.filter(e=>e.type==='damage'&&e.skillId===d.id)}
  }

  // Compare actual damage to a same-RNG no-penetration control. Adjust only
  // the control raw power by the armor term the attack is meant to bypass.
  for(const school of ['oath','zenith','lastlight']){
    const src=battle(school),d=book[disciplines[school].cards[0]]
    for(const heat of [0,9,10,19,99,100,149,200,1201])for(const aerial of [false,true]){
      const s=structuredClone(src),b=s.battle,e=b.enemies[0],pierce=Math.floor(heat/10)
      e.airborne=aerial;b.heat=heat;e.def=b.def=200
      const plain=structuredClone(s),defense=G.bossDefense(s),ctx={source:'player',card:d,weaponHit:true}
      G.damageEnemy(s,280,'physical',ctx)
      G.damageEnemy(plain,280+defense*.5*Math.min(100,pierce)/100,'physical',{})
      const h=b.events.findLast(v=>v.type==='damage'),control=plain.battle.events.findLast(v=>v.type==='damage')
      assert.equal(h.pierce||0,pierce);assert.equal(h.postDefense,control.postDefense)
      assert.equal(e.def,200)
    }
    for(const overrides of [{borrowed:true},{clone:{}},{shadow:'clone'},{dot:true}]){
      const s=structuredClone(src),b=s.battle;b.heat=100
      G.damageEnemy(s,280,'physical',{source:'player',card:d,weaponHit:true,...overrides})
      assert(!b.events.findLast(e=>e.type==='damage').pierce)
    }
  }

  {
    const s=battle('oath',71,2),b=s.battle
    const up=cast(s,'weapon_greatsword'),ward=up.events.find(e=>e.type==='oath-ward')
    assert.equal(ward.hp,up.hits.reduce((n,h)=>n+h.hp,0))
    assert.equal(b.block,Math.round(s.atk*.35)+Math.round(ward.hp*.1))
    assert.equal(up.hits[0].pierce,1,'16 heat is paid before hit')
    assert(cast(s,'arts_oath_5').p.boosted)
    const before=b.block
    assert.equal(cast(s,'tech_greatsword').p.spent,Math.floor(before/2))
  }
  {
    const s=battle('oath',13,2),b=s.battle,[a,z]=b.enemies
    // A guarded enemy and a near-dead escort: overkill, violet and block
    // cannot feed the ward. Round once for the whole attack, not per hit/foe.
    a.enemyBlock=b.enemyBlock=17;a.stage=b.monsterData[a.monsterId].thresholds[0];a.violet=10;z.hp=2
    const from=b.events.length,id='arts_oath_8'
    G.effect(s,{op:'damage',mult:12,hits:2,targetMode:'all'},{card:book[id],source:'player',weaponHit:true})
    const ev=Array.from(b.events.slice(from)),hs=ev.filter(x=>x.type==='damage'),ws=ev.filter(x=>x.type==='oath-ward')
    assert.equal(ws.length,1);assert(hs.some(x=>x.shield&&x.violet));assert(hs.some(x=>x.target===z.instanceId&&x.hp===2))
    assert.equal(ws[0].hp,hs.reduce((n,h)=>n+h.hp,0))
    assert.equal(ws[0].shield,Math.round(ws[0].hp*.1));assert.equal(b.block,ws[0].shield)
  }
  {
    const s=battle('zenith',12,2),b=s.battle,[a,z]=b.enemies
    const first=cast(s,'arts_zenith_1').hits
    assert.equal(first.length,1,'a grounded target is struck alone')
    assert.deepEqual([first[0].vulnerable||0,first[0].zenithVulnerability,a.zenithVulnerability,z.zenithVulnerability||0],[0,40,40,0])
    const double=cast(s,'arts_zenith_2').hits
    assert.deepEqual(double.map(h=>[h.target,!!h.launch,h.vulnerable||0,h.zenithVulnerability||0]),
      [[a.instanceId,true,40,80],[z.instanceId,true,0,40],[a.instanceId,false,80,0],[z.instanceId,false,40,0]])
    b.heat=55
    const rain=cast(s,'arts_zenith_8').hits
    assert.equal(rain.length,6);assert(rain.every(h=>!h.launch&&h.vulnerable===(h.target===a.instanceId?80:40)))
    G.selectEnemy(s,1);cast(s,'arts_zenith_4')
    assert.deepEqual([a.zenithVulnerability,z.zenithVulnerability],[80,80])
    z.states.push({id:'evasion',source:'test',chance:1,remaining:1,clock:'enemy-action'})
    assert.deepEqual(cast(s,'arts_zenith_1').hits.map(h=>h.target),[a.instanceId]);assert.equal(z.zenithVulnerability,80)
    assert(G.endTurn(s).ok)
    assert(b.enemies.every(e=>!e.airborne&&!e.zenithVulnerability))
  }
  {
    // Shield is power: 5% per 10% of attack held, and a spent shield counts three times.
    const s=battle('oath',13,2),b=s.battle,id='arts_oath_9'
    b.heat=70
    const quote=(block,pick)=>{b.block=block;return G.combos.plan(s,book[id],0,pick)}
    const bare=quote(0),half=quote(Math.round(s.atk*5)),deep=quote(s.atk*1000)
    assert.equal(bare.targetMode,'all')
    assert.equal(bare.base,460+(bare.bond?.power||0))
    assert.equal(half.base-bare.base,Math.min(1500,Math.round(300*half.spent/s.atk)))
    assert(Math.abs(half.power/half.base/(bare.power/bare.base)-(1+5*Math.floor(10*half.spent/s.atk)/100))<1e-8)
    assert.equal(deep.base-bare.base,1500);assert(Math.abs(deep.power/deep.base/(bare.power/bare.base)-4)<1e-8)
    // Another weapon swinging the same card keeps the plain conversion and gains no pride.
    b.arm='katana'
    const other=quote(s.atk*1000)
    assert.equal(other.base-bare.base,300);assert(Math.abs(other.power/other.base-bare.power/bare.base)<1e-8)
    b.arm='greatsword';quote(s.atk*2)
    const swing=cast(s,id)
    assert.equal(new Set(swing.hits.map(h=>h.target)).size,2)
    assert.equal(swing.p.spent,s.atk*2)
  }
  {
    // The fall reads the launches on its target, stops at five, and hits everyone.
    const s=battle('zenith',12,2),b=s.battle,[a,z]=b.enemies,id='arts_zenith_9'
    b.heat=68
    const quote=()=>G.combos.plan(s,book[id],0)
    assert.equal(quote().targetMode,'single')
    a.airborne=true
    const plain=quote()
    assert.equal(plain.targetMode,'all')
    for(const [layers,bonus] of [[1,600],[3,1800],[5,3000],[8,3000]]){
      a.zenithVulnerability=40*layers
      assert.equal(quote().base-plain.base,bonus)
    }
    b.arm='katana';assert.equal(quote().targetMode,'single');b.arm='greatsword'
    a.zenithVulnerability=80;b.sparring='infinite'
    const fall=cast(s,id)
    assert(fall.hits.some(h=>h.target===z.instanceId));assert(!a.airborne)
  }
  const [dawn,,,sea,,wheel,,stone,,bank]=disciplines.twilight.cards
  const [crescent,gate]=disciplines.sleight.cards
  const toggle=disciplines.swarm.cards.at(-1)
  const [ember,,,nest]=disciplines.lastlight.cards
  const finish=disciplines.lastlight.hero,hotSwap='link_style_lastlight',coldSwap='link_weapon_greatsword'
  const ok=r=>{assert(r?.ok,r?.reason);return r}
  const held=(s,id)=>s.battle.hand.findIndex(uid=>G.katana.origin(s,uid)===id)
  const openDeck=(j,family,deck)=>{
    j.begin()
    ok(j.dispatch({type:'armWeapon',family}))
    ok(j.dispatch({type:'weaponDeck',family,cards:deck}))
  }
  const throne=j=>{
    const room=j.map.zones.get(43)
    ok(j.enter(room.bossTile||room.cells[0],0));ok(j.interact())
    assert.equal(j.state.battle.roomBossId,'lord_0')
  }
  function playDrawn(j,id){
    const i=held(j.state,id)
    assert(i>=0,id+' should be in the real hand')
    return ok(j.dispatch({type:'play',index:i}))
  }
  function read(s,i){
    const b=s.battle,d=G.definition(s,b.hand[i]),p=G.combos.plan(s,d,i)
    return {d,p,preview:forecast(b,d,p),label:cardRule(d,p).label}
  }

  // Deliberately isolate the nominal threshold, including a non-integer
  // multiple of the starting cap. The ordinary Lv1 deck is tested separately.
  for(const cap of [100,150,300,500]){
    const s=battle('lastlight'),b=s.battle,full=2*cap
    Object.assign(b,{heatCap:cap,heat:cap,heatUsed:0})
    assert(!G.combos.sunlit(b)&&!G.combos.moonlit(b))
    for(const id of ['arts_zenith_1','weapon_greatsword'])assert.equal(G.combos.reason(s,book[id]),G.combos.heatLock)
    assert.equal(G.combos.reason(s,book[ember]),'')
    b.heat=full-1
    const {p,preview}=read(s,index(s,ember))
    assert.deepEqual([p.price.mode,p.hits,p.heat,p.heatCap,p.chargeLimit],['heat',1,full,cap,full])
    assert.match(preview,new RegExp((full-1)+'% → '+full+'% / '+cap+'%.*真蓄极限 '+full+'%'))
    assert(!read(s,index(s,finish)).p.channel.full)
    const heat=cast(s,ember)
    assert.equal(heat.hits[0].pierce,Math.floor(full/10),'the clamped heat applies to this hit')
    assert.deepEqual([b.heat,b.heatCap,b.heatUsed],[full,cap,0])
    const i=index(s,ember),lock=G.cardReason(s,i)
    assert.match(lock,new RegExp('真蓄已满.*'+full+'%'))
    assert.equal(read(s,i).preview,lock)
    assert.equal(G.playCard(s,i).reason,lock)
    const focus=cast(s,nest)
    assert.deepEqual([focus.p.price.mode,focus.p.chargeFocus,b.focus,b.heat,b.heatUsed],['vent',100,100,full,20])
    const n=Math.ceil((full-20)/20),d=book[finish],end=read(s,index(s,finish)).p
    assert.deepEqual([end.price.mode,end.channel.full,end.targetMode,end.hits,end.heatUsed],
      ['vent',true,'all',n,full])
    b.arm='katana'
    assert(!G.combos.swordBody(b));assert(!G.combos.plan(s,d,0).channel.full)
    b.arm='greatsword'
    assert.equal(cast(s,finish).hits.length,n)
    assert.deepEqual([b.heat,b.heatCap,b.heatUsed],[full,cap,full])
    assert.match(G.cardReason(s,index(s,finish)),/用尽/)
  }
  {
    // Real Lv1 seed-2 throne and ordinary draws. Earn both current dual-blade
    // statuses, attack, and a shield, then spend exactly one remaining step.
    const j=journey(2),s=j.state
    openDeck(j,'daggers',[gate,gate,stone,stone,stone,hotSwap,hotSwap,hotSwap,bank,bank,sea,sea,crescent,toggle,toggle,toggle,dawn,dawn,dawn,gate])
    ok(j.dispatch({type:'katanaPreset',family:'greatsword',key:'lastlight'}))
    throne(j)
    assert.deepEqual([s.lv,s.atk],[1,19])
    for(const id of [stone,stone,gate,sea,gate,toggle,dawn,gate])playDrawn(j,id)
    const b=s.battle
    assert.deepEqual([b.heat,b.heatUsed,b.sun,b.moon,b.block,b.obsidian],[95,75,100,100,48,25])
    assert(G.combos.sunlit(b)&&G.combos.moonlit(b))
    playDrawn(j,hotSwap)
    assert.deepEqual([b.heat,b.heatCap,b.heatUsed,b.sun,b.moon,b.shadowDouble,b.arm,b.block,G.actorAtk(s)],
      [95,200,75,0,0,false,'greatsword',48,24])
    assert.match(G.combos.count(b),/日炎.*月华/)
    const i=held(s,finish),{p,label,preview}=read(s,i)
    assert.equal(G.cardReason(s,i),'')
    assert.deepEqual([p.price.mode,p.price.amount,p.heat,p.heatUsed,p.hits,p.chargeLimit,p.channel.full,p.targetMode],
      ['vent',20,95,95,1,400,false,'single'])
    assert.match(label,/每击排热20%至用尽/)
    assert.doesNotMatch(label,/日炎|月华|每击升温/)
    assert.match(preview,/1击.*热量 95% 不变.*20% → 0%/)
    const plain=structuredClone(s)
    plain.battle.sunTurn=plain.battle.moonTurn=null
    const action=q=>[q.price,q.heat,q.heatUsed,q.hits,q.chargeLimit,q.channel.full,q.targetMode]
    assert.deepEqual(action(read(plain,i).p),action(p))
    playDrawn(j,finish)
    assert.deepEqual([b.heat,b.heatUsed,b.block,G.combos.sunlit(b),G.combos.moonlit(b)],[95,95,48,true,true])
    assert.equal(b.events.filter(e=>e.type==='damage'&&e.skillOrigin===finish).length,1)
  }
  {
    // Isolate the high-cap boundary even when both old weapon statuses remain.
    const s=battle('lastlight'),b=s.battle
    Object.assign(b,{heat:520,heatCap:300,heatUsed:0,sun:0,moon:0,sunTurn:b.turn,moonTurn:b.turn})
    const f=read(s,index(s,finish)),r=read(s,index(s,ember))
    assert.deepEqual([f.p.price.mode,f.p.hits,f.p.heat,f.p.heatUsed,f.p.channel.full],
      ['vent',26,520,520,false])
    assert.deepEqual([r.p.price.mode,r.p.hits,r.p.heat,r.p.chargeLimit],['heat',1,555,600])
    assert.match(r.preview,/520% → 555%.*真蓄极限 600%/)
    assert.doesNotMatch(r.label,/日炎|月华/)
    assert.equal(cast(s,ember).hits.length,1)
    assert.deepEqual([b.heat,b.heatUsed,G.combos.sunlit(b),G.combos.moonlit(b)],[555,0,true,true])
  }
  {
    // Earn the two independent attack buffs with actual seed-37 cards and
    // keep the test target alive to check their different expiry rules.
    const j=journey(37),s=j.state
    openDeck(j,'daggers',[toggle,toggle,toggle,dawn,dawn,crescent,crescent,stone,stone,stone,gate,gate,gate,bank,bank,bank,coldSwap,coldSwap,coldSwap,wheel])
    s.rng=37
    ok(G.startBattle(s,{zone:0,node:1,type:'战斗',encounterIndex:0,monsters:['court_bull']}))
    const b=s.battle,atk=s.atk,boosted=Math.round(atk*2.25)
    b.sparring='infinite'
    for(const id of [toggle,dawn,toggle,gate,stone,bank])playDrawn(j,id)
    assert.deepEqual([b.heat,b.sun,b.moon,b.obsidian,b.sunAttack.percent,G.actorAtk(s)],
      [60,0,100,25,100,boosted])
    playDrawn(j,coldSwap)
    assert.deepEqual([b.arm,b.sun,b.moon,G.combos.sunlit(b),G.combos.moonlit(b),G.actorAtk(s)],
      ['greatsword',0,0,false,true,boosted])
    const i=b.hand.findIndex((uid,k)=>{
      if(G.cardReason(s,k))return false
      const {d,p}=read(s,k)
      return d.family==='greatsword'&&d.move?.power&&p.price.mode==='heat'&&p.hits===1
    })
    assert(i>=0)
    const {d}=read(s,i),from=b.events.length
    const control=structuredClone(s);control.battle.obsidian=0;control.battle.sunAttack=null
    ok(G.playCard(control,i));ok(j.dispatch({type:'play',index:i}))
    const hits=b=>b.events.slice(from).filter(e=>e.type==='damage'&&e.skillId===d.id)
    const before=hits(control.battle),after=hits(b)
    assert.equal(before.length,1);assert.equal(after.length,1)
    assert(Math.abs(after[0].raw/before[0].raw-boosted/atk)<1e-8)
    for(const n of [2,2,1]){
      ok(j.dispatch({type:'endTurn'}))
      assert.equal(G.actorAtk(s),atk*n)
    }
  }
  {
    const trial=practice(player)
    for(const [school,gate] of [['oath',70],['zenith',68],['lastlight',70]]){
      trial.choose(school)
      const {state:s}=trial,b=s.battle,i=b.hand.indexOf(disciplines[school].hero)
      assert.equal(b.heat,0)
      assert.match(practiceGateHint(b),/仍需满足牌面热量门槛/)
      assert.equal(G.cardReason(s,i),'需'+gate+'%热量，差'+gate+'%')
      assert.equal(trial.dispatch({type:'play',index:i}).ok,false)
      b.heat=gate
      assert.equal(G.cardReason(s,i),'')
    }
    trial.choose('forge')
    assert.match(practiceGateHint(trial.state.battle),/忽略起手门槛/)
    assert.equal(G.cardReason(trial.state,trial.state.battle.hand.indexOf(disciplines.forge.cards[1])),'')
  }
  {
    const s=battle('lastlight'),b=s.battle
    const uid=b.hand.find(id=>b.cardData[id].origin.startsWith('arts_lastlight'))
    assert(uid);const d=b.cardData[uid],hand=[...b.hand],decks=structuredClone(s.loadouts)
    b.cardData.arts_lastlight_9={...b.cardData.arts_lastlight_9,move:{school:'lastlight',finish:'use'}}
    d.school='残烬流';d.desc='旧文本';b.cardData.link_style_lastlight.name='转式·残烬'
    G.arsenal.migrate(s)
    assert.deepEqual([...b.hand],hand);assert.deepEqual(s.loadouts,decks)
    assert.equal(d.school,'真蓄流');assert.equal(d.desc,book[d.origin].desc)
    assert.equal(b.cardData.link_style_lastlight.name,'热切·真蓄')
    assert.equal(b.cardData.arts_lastlight_9.move.trueRelease,true)
  }
  console.log('Greatsword: actual armor, damage-to-ward, launch segments, native true charge, scoped 日炎/月华, carried buffs, practice gates, save IDs and physical hands passed.')
}
