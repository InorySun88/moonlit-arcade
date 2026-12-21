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
    assert.equal(b.block,Math.round(s.atk*.35)+Math.round(ward.hp*.05))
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
    assert.equal(ws[0].shield,Math.round(ws[0].hp*.05));assert.equal(b.block,ws[0].shield)
  }
  {
    const s=battle('zenith',12,2),b=s.battle,[a,z]=b.enemies
    const first=cast(s,'arts_zenith_1').hits[0]
    assert.deepEqual([first.vulnerable||0,first.zenithVulnerability,a.zenithVulnerability,z.zenithVulnerability||0],[0,10,10,0])
    const double=cast(s,'arts_zenith_2').hits
    assert.deepEqual(double.map(h=>[!!h.launch,h.vulnerable,h.zenithVulnerability||0]),[[true,10,20],[false,20,0]])
    b.heat=55
    const rain=cast(s,'arts_zenith_8').hits
    assert.equal(rain.length,6);assert(rain.every(h=>!h.launch&&(h.vulnerable||0)===(h.target===a.instanceId?20:0)))
    G.selectEnemy(s,1);cast(s,'arts_zenith_4')
    assert.deepEqual([a.zenithVulnerability,z.zenithVulnerability],[20,10])
    z.states.push({id:'evasion',source:'test',chance:1,remaining:1,clock:'enemy-action'})
    assert.equal(cast(s,'arts_zenith_1').hits.length,0);assert.equal(z.zenithVulnerability,10)
    assert(G.endTurn(s).ok)
    assert(b.enemies.every(e=>!e.airborne&&!e.zenithVulnerability))
  }
  {
    const s=battle('lastlight'),b=s.battle
    // heatCap remains the nominal threshold, including future turn modifiers.
    for(const cap of [100,150,500]){
      b.heatCap=cap;b.heatUsed=0;b.heat=cap
      for(const id of ['arts_zenith_1','weapon_greatsword'])assert.equal(G.combos.reason(s,book[id]),G.combos.heatLock)
      const build=book.arts_lastlight_1,full=2*cap
      assert.equal(G.combos.reason(s,build),'')
      b.heat=full-1
      assert.equal(G.combos.plan(s,build,0).heat,full)
      cast(s,build.id)
      assert.deepEqual([b.heat,b.heatCap,b.heatUsed],[full,cap,0])
      assert.match(G.combos.reason(s,build),/真蓄已满/)
      const nest=cast(s,'arts_lastlight_4')
      assert.equal(nest.p.chargeFocus,100);assert.equal(b.focus,100)
      assert.deepEqual([b.heat,b.heatUsed],[full,20])
      const end=G.combos.plan(s,book.arts_lastlight_9,0)
      assert(end.channel.full&&end.targetMode==='all'&&end.hits===Math.ceil((full-20)/20))
      b.heat=full-1
      assert(!G.combos.plan(s,book.arts_lastlight_9,0).channel.full)
      b.arm='katana'
      assert(!G.combos.swordBody(b));assert(!G.combos.plan(s,book.arts_lastlight_9,0).channel.full)
      b.arm='greatsword'
      // Restore the same two physical cards for the next isolated fixture.
      for(const uid of b.discard.splice(0)){b.spent=b.spent.filter(id=>id!==uid);b.draw.push(uid)}
    }
  }
  {
    const s=battle('lastlight'),b=s.battle
    b.heatCap=150;b.heat=299;b.sun=100;b.sunTurn=b.turn
    const d=book.arts_lastlight_4
    assert.equal(G.combos.plan(s,d,0).heat,300)
    b.heat=300
    assert.match(G.combos.reason(s,d),/真蓄已满/)
    b.sun=0
    assert.equal(G.combos.reason(s,d),'')
  }
  const finish=disciplines.lastlight.hero,link='link_style_lastlight'
  const [dawn,,,sea]=disciplines.twilight.cards
  function solarPreview(s,i,limit,hits){
    const b=s.battle,d=G.definition(s,b.hand[i]),p=G.combos.plan(s,d,i)
    const text=forecast(b,d,p)
    assert.equal(G.cardReason(s,i),'')
    assert.deepEqual([p.price.mode,p.price.amount,p.heat,p.hits],['solar',20,limit,hits])
    assert(cardRule(d,p).label.includes('每击升温20%至'+limit+'%'))
    assert(text.includes(hits+'击')&&text.includes('热量 '+b.heat+'% → '+limit+'%')&&text.includes('真蓄极限 '+limit+'%'),text)
    return p
  }
  {
    // A shuffled legal deck, real weapon transfer and the actual throne.
    const j=journey(),s=j.state,ok=r=>assert(r.ok,r.reason)
    j.begin();ok(j.dispatch({type:'armWeapon',family:'daggers'}))
    const deck=[...disciplines.twilight.cards.slice(0,9).flatMap(id=>[id,id]),dawn,link]
    ok(j.dispatch({type:'weaponDeck',family:'daggers',cards:deck}))
    ok(j.dispatch({type:'katanaPreset',family:'greatsword',key:'lastlight'}))
    const throne=j.map.zones.get(43)
    ok(j.enter(throne.bossTile||throne.cells[0],0));ok(j.interact())
    const b=s.battle,held=id=>b.hand.findIndex(uid=>G.definition(s,uid).origin===id)
    assert.equal(b.roomBossId,'lord_0')
    for(const id of [dawn,dawn,dawn,link])ok(j.dispatch({type:'play',index:held(id)}))
    assert.deepEqual([b.heat,b.heatCap,b.sun,b.arm],[75,200,100,'greatsword'])
    const i=held(finish)
    solarPreview(s,i,400,17)
    ok(j.dispatch({type:'play',index:i}))
    assert.equal(b.heat,400)
    assert.equal(b.events.filter(e=>e.type==='damage'&&e.skillOrigin===finish).length,17)
  }
  {
    const s=battle('lastlight'),b=s.battle,i=index(s,finish),d=G.definition(s,b.hand[i])
    Object.assign(b,{heat:520,heatCap:300,sun:100,sunTurn:b.turn})
    solarPreview(s,i,600,4)
    const atLimit=structuredClone(s);atLimit.battle.heat=600
    const lock=G.cardReason(atLimit,i)
    assert.match(lock,/真蓄已满.*600%/)
    assert.equal(forecast(atLimit.battle,d,G.combos.plan(atLimit,d,i)),lock)
    assert.equal(G.playCard(atLimit,i).reason,lock)
    atLimit.battle.sun=0
    assert.equal(G.cardReason(atLimit,i),'','A full stack can still be vented without 烈日')
    assert.equal(cast(s,finish).hits.length,4)
    assert.equal(b.heat,600)
  }
  {
    const s=battle('twilight'),b=s.battle,i=index(s,sea),d=G.definition(s,b.hand[i])
    Object.assign(b,{heat:480,heatCap:300,sun:100,sunTurn:b.turn})
    const p=G.combos.plan(s,d,i)
    assert.match(cardRule(d,p).label,/至500%/)
    assert.match(forecast(b,d,p),/480% → 500%/)
    b.heat=520
    assert.match(G.cardReason(s,i),/500%/)
    assert.equal(forecast(b,d,G.combos.plan(s,d,i)),'热量已达500%')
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
  console.log('Greatsword: actual armor, damage-to-ward, launch segments, true charge/solar previews, practice gates, save IDs and physical hands passed.')
}
