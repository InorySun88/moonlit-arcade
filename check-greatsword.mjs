import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
import {saveSlot} from './dist/save-slots.js'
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

  function checkZenithQuote(result,atk){
    const {p,hits}=result
    assert(p.zenithForecast?.length)
    for(const row of p.zenithForecast){
      const actual=hits.filter(h=>h.target===row.id).map(h=>Math.round(100*h.raw/atk))
      // Actual death or evade can cut the quote short.
      assert.deepEqual(actual,row.powers.slice(0,actual.length))
    }
  }
  function moved(s,id,to){
    const b=s.battle,uid=b.hand[index(s,id)]
    b.hand.splice(b.hand.indexOf(uid),1);b[to].push(uid);return uid
  }
  // Common passive: compare landed damage to the same RNG, armor and ability with its pre-use overflow removed.
  for(const family of ['oath','zenith','lastlight']){
    const src=battle(family),d=book[disciplines[family].cards[0]]
    for(const [heat,cap] of [[50,100],[100,100],[160,100],[290,150]]){
      const s=structuredClone(src),b=s.battle;b.heat=heat;b.heatCap=cap
      const other=structuredClone(s),ctx={source:'player',card:d,weaponHit:true}
      G.damageEnemy(s,200,'physical',ctx)
      G.damageEnemy(other,200*(1+Math.max(0,heat-cap)/100),'physical',{})
      const h=b.events.findLast(x=>x.type==='damage')
      assert.equal(h.postDefense,other.battle.events.findLast(x=>x.type==='damage').postDefense)
      assert.equal(h.greatOverflow||0,Math.max(0,heat-cap));assert(!h.pierce)
    }
    for(const overrides of [{borrowed:true},{clone:{}},{shadow:'copy'},{dot:true}]){
      const s=structuredClone(src);s.battle.heat=145
      G.damageEnemy(s,200,'physical',{source:'player',card:d,weaponHit:true,...overrides})
      assert(!s.battle.events.findLast(e=>e.type==='damage').greatOverflow)
    }
  }
  {
    const s=battle('oath',71,2),b=s.battle,e=b.enemies[0]
    b.heat=130
    const up=cast(s,'weapon_greatsword'),ward=up.events.find(x=>x.type==='oath-ward'),n=up.hits[0].hp
    assert.equal(up.hits[0].greatOverflow,30);assert.equal(ward.hp,n)
    assert.equal(b.block,Math.round(n*.35)+Math.round(n*.05))
    const bank=b.block=120
    const plain=structuredClone(s);plain.battle.block=0
    const hp=cast(plain,'tech_greatsword').hits[0].postDefense
    assert.equal(cast(s,'tech_greatsword').hits[0].postDefense-hp,bank/2)
    b.block=10;const three=cast(s,'arts_oath_5')
    assert.equal(three.hits.length,3);assert.equal(e.oathChastise,b.turn)
    b.heatUsed=0;const current=b.block
    b.cadence=[];cast(s,'arts_oath_4');assert.equal(b.block,current+Math.round(G.actorMax(s)*.4))
    b.block=s.hp+1
    const uid=moved(s,'weapon_greatsword','draw'),i=index(s,'arts_oath_3'),d=G.definition(s,b.hand[i])
    const choices=G.combos.great.selection(s,d,[]);assert(choices.options.includes(uid));assert(!G.playCard(s,i,['bogus']).ok)
    assert(G.playCard(s,i,[uid]).ok);assert(b.hand.includes(uid));assert(b.block<s.hp)
    b.cadence=[];b.heat=70;const stair=cast(s,'arts_oath_8')
    assert.equal(new Set(stair.hits.map(h=>h.target)).size,2);assert(b.enemies.every(x=>x.airborne))
  }
  {
    const s=battle('oath',3,2),b=s.battle
    const crest=moved(s,'arts_oath_7','discard')
    const card=G.definition(s,crest)
    b.heat=0;const x=cast(s,'weapon_greatsword')
    assert.equal(x.events.filter(e=>e.type==='damage'&&e.skillId===card.id).length,1)
    assert(b.hand.includes(crest)&&!b.discard.includes(crest))
    const rain=book.arts_zenith_8,uid='qa_rain';b.cardData[uid]={...rain,origin:rain.id,id:uid};b.discard.push(uid)
    b.heat=100;const hot=cast(s,'arts_oath_5')
    assert.equal(hot.events.filter(e=>e.type==='damage'&&e.skillId===uid).length,6);assert(b.excluded.includes(uid))
    const more=cast(s,'weapon_greatsword');assert(!more.events.some(e=>e.skillId===uid))
    const i=index(s,'arts_oath_9'),d=G.definition(s,b.hand[i]),p=G.combos.plan(s,d,i),remaining=b.hand.filter(x=>x!==d.id),count=remaining.filter(x=>G.definition(s,x).schoolId==='oath').length
    assert.equal(p.hits,count+1)
    const res=G.playCard(s,i);assert(res.ok);assert(remaining.every(uid=>!b.hand.includes(uid)||b.cardAcquisition[uid]==='search'))
  }
  {
    const s=battle('zenith',12,2,{node:4,type:'战斗',monsters:['court_thread','court_tide']}),b=s.battle,[a,z]=b.enemies
    for(const e of b.enemies)e.hp=e.maxhp=100000
    b.hp=b.maxhp=100000;assert.equal(b.roomKind,'normal')
    assert.match(G.cardReason(s,index(s,'arts_zenith_6')),/浮空/)
    const g=cast(s,'arts_zenith_2');assert.equal(g.hits.length,2)
    assert(g.hits[0].launch&&!g.hits[1].slam&&a.airborne&&!z.airborne)
    assert(!/砸落 \+/.test(g.p.detail),'a first Twin launch must not promise a slam')
    checkZenithQuote(g,G.actorAtk(s));assert(g.p.zenithForecast[0].powers[1]>g.p.zenithForecast[0].powers[0])
    const twin=cast(s,'arts_zenith_2'),air=twin.hits
    assert.equal(air.length,2);assert(air[1].slam&&!a.airborne);assert.equal(air[1].slamDamage,Math.round(a.maxhp*.05))
    assert(twin.p.detail.includes('砸落 +'+air[1].slamDamage),'airborne Twin quote matches the landed second hit')
    checkZenithQuote(twin,G.actorAtk(s))
    cast(s,'arts_zenith_1');b.heat=69;b.heatUsed=6
    const cloud=cast(s,'arts_zenith_4');assert.equal(cloud.hits.length,4);assert.equal(b.heatUsed,69)
    const boss=battle('zenith',12,1,{node:43,type:'主Boss'}),bossUnit=boss.battle.enemies[0];bossUnit.airborne=true
    assert(['boss','hidden'].includes(bossUnit.kind));const seam=cast(boss,'arts_zenith_6');assert.equal(seam.hits[0].slamDamage,Math.round(bossUnit.maxhp*.01))
    assert(seam.p.detail.includes('砸落 +'+seam.hits[0].slamDamage),'boss seam quote matches its 1% slam')
    checkZenithQuote(seam,G.actorAtk(boss))
    const one=moved(s,'arts_zenith_1','discard'),two=moved(s,'arts_zenith_4','discard')
    b.heat=70;b.heatUsed=0;a.airborne=true
    const i=index(s,'arts_zenith_7'),ray=G.definition(s,b.hand[i]),rayQuote=G.combos.plan(s,ray,i,['recover']),eventStart=b.events.length
    assert(G.playCard(s,i,['recover']).ok)
    const raySlam=b.events.slice(eventStart).find(h=>h.type==='damage'&&h.skillId===ray.id&&h.slam)
    assert(raySlam&&rayQuote.detail.includes('砸落 +'+raySlam.slamDamage),'ray recovery does not change its slam quote')
    checkZenithQuote({p:rayQuote,hits:[raySlam]},G.actorAtk(s))
    assert(['arts_zenith_1','arts_zenith_4'].every(id=>b.hand.some(uid=>G.katana.origin(s,uid)===id&&b.cardAcquisition[uid]==='search')))
    moved(s,'arts_zenith_1','discard');moved(s,'arts_zenith_4','discard')
    assert(cast(s,'arts_zenith_3').p.price.mode==='vent')
    b.heat=69;b.heatUsed=0;a.airborne=false
    const dawnCast=cast(s,'arts_zenith_9'),dawn=dawnCast.hits
    assert.equal(dawn.length,3);assert(dawn[0].launch&&dawn[2].slam&&!a.airborne);assert.equal(b.heat,100)
    assert(dawnCast.p.detail.includes('砸落 +'+dawn[2].slamDamage),'Dawn quotes its own launch and last-hit slam even on a grounded target')
    checkZenithQuote(dawnCast,G.actorAtk(s));assert(dawnCast.p.zenithForecast[0].powers[1]>dawnCast.p.zenithForecast[0].powers[0])
    // All-target rain computes each unit's air state separately, not the
    // selected foe's value multiplied by every enemy.
    a.airborne=true;z.airborne=false;b.heat=75;b.heatUsed=0
    const rain=cast(s,'arts_zenith_8')
    assert.equal(rain.p.zenithForecast.length,2);checkZenithQuote(rain,G.actorAtk(s))
    assert(rain.p.note.includes('目标1')&&rain.p.note.includes('目标2'))
    assert(rain.p.zenithForecast[0].powers[0]>rain.p.zenithForecast[1].powers[0])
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
    const room=j.map.zones.get(26)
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

  {
    const deck=Object.entries({arts_zenith_1:3,arts_zenith_2:2,arts_zenith_5:3,arts_zenith_6:3,arts_zenith_9:2,tech_greatsword:2,weapon_greatsword:3,arts_oath_5:2}).flatMap(([id,n])=>Array(n).fill(id))
    const j=journey(5);openDeck(j,'greatsword',deck);throne(j)
    const s=j.state,b=s.battle,e=b.enemies[0]
    assert.deepEqual([s.lv,s.atk,s.def,b.turn,b.swaps,e.maxhp],[1,19,7,1,0,4529])
    playDrawn(j,'arts_zenith_1');assert(e.airborne)
    const index=held(s,'arts_zenith_6'),d=G.definition(s,b.hand[index]),before=JSON.stringify(s)
    assert(index>=0&&!G.cardReason(s,index))
    const p=G.combos.plan(s,d,index)
    assert.equal(JSON.stringify(s),before,'preview must not change RNG, enemy, heat or physical hand')
    const mark=b.events.length;playDrawn(j,'arts_zenith_6')
    const h=b.events.slice(mark).find(e=>e.type==='damage'&&e.skillId===d.id&&e.slam)
    assert.equal(h.slamDamage,45);assert.match(p.detail,/砸落 \+45(?:\D|$)/)
    assert.equal(h.raw,36.280499999999996)
    assert.match(p.note,/单体191%/)
    checkZenithQuote({p,hits:[h]},G.actorAtk(s))
    assert(!e.airborne);assert.equal(s.rng,687106635);assert.equal(e.hp,4441)
    console.log('Zenith exact natural first boss: quote +45, landed +45, identical RNG and HP.')
    const field=journey(8);openDeck(field,'greatsword',deck)
    const f=field.state,r=field.room(7,1),prior=[...field.area(1).zones.values()].filter(v=>v.id<r.id&&['战斗','精英'].includes(v.type)).length
    const ctx={zone:1,node:r.id,type:r.type,depth:r.depth,fieldCell:G.exploration.endCell(G.exploration.layout(r)),encounterIndex:r.encounterIndex??prior}
    const {monsters}=G.court.encounter(f,{...ctx,waves:[]})
    ok(G.startBattle(f,{...ctx,roaming:true,waves:[],monsters}))
    const fb=f.battle,foe=fb.enemies[fb.enemyIndex]
    assert.deepEqual([fb.roomKind,foe.maxhp,foe.kind,fb.monsterData[foe.monsterId].fieldBoss],['normal',1005,'boss',true])
    playDrawn(field,'arts_zenith_1');assert(foe.airborne)
    const fi=held(f,'arts_zenith_6'),fd=G.definition(f,fb.hand[fi]),pre=JSON.stringify(f),quote=G.combos.plan(f,fd,fi)
    assert.equal(JSON.stringify(f),pre);const start=fb.events.length
    playDrawn(field,'arts_zenith_6')
    const landed=fb.events.slice(start).find(e=>e.type==='damage'&&e.skillId===fd.id&&e.slam)
    assert.equal(landed.slamDamage,50);assert.match(quote.detail,/砸落 \+50(?:\D|$)/)
    checkZenithQuote({p:quote,hits:[landed]},G.actorAtk(f))
    assert.equal(f.rng,3924263699);assert.equal(foe.hp,904)
    const secret=battle('zenith',12,1,{node:43,type:'隐藏Boss',secretIndex:0}),su=secret.battle.enemies[0]
    assert.deepEqual([secret.battle.roomKind,su.kind,su.maxhp],['hidden','hidden',3522])
    su.airborne=true
    const hidden=cast(secret,'arts_zenith_6')
    assert.equal(hidden.hits[0].slamDamage,35);assert.match(hidden.p.detail,/砸落 \+35(?:\D|$)/)
    console.log('Zenith normal field borrowed boss template: quote +50/actual +50, same RNG and HP; hidden boss quote +35/actual +35.')
  }

  for(const initial of [100,150,300]){
    const s=battle('lastlight'),b=s.battle,uid=b.hand[index(s,ember)],d=G.definition(s,uid)
    Object.assign(b,{heatCap:initial,heat:initial-1,heatUsed:0})
    assert(!G.combos.plan(s,d,index(s,ember)).chargeReset)
    cast(s,ember);assert(!b.greatCharges)
    for(let n=1;n<=6;n++){
      if(!b.hand.some(id=>G.katana.origin(s,id)===ember))assert(G.arsenal.seek(s,card=>card.origin===ember,{recover:true}))
      b.heat=b.heatCap+25;b.heatUsed=12
      const x=cast(s,ember)
      assert.equal(x.events.filter(e=>e.type==='great-charge').length,1)
      assert.equal(x.hits[0].greatOverflow,25)
      assert.deepEqual([b.heat,b.heatUsed,b.heatCap,b.greatCharges],[0,0,initial+100*Math.min(5,n),Math.min(5,n)])
    }
    b.arm='hammer';assert(!G.combos.plan(s,d,0).chargeReset)
    const b2=structuredClone(b);G.combos.endRound(b2);assert.equal(b2.heatCap,initial);assert.equal(b2.greatCharges,0)
  }
  {
    // The old true-release finisher still uses its entered-at-cap eligibility. Native
    // charge then resets the two heat counters once instead of charging itself twice.
    const s=battle('lastlight'),b=s.battle;b.heat=2*b.heatCap
    const {p,events}=cast(s,finish)
    assert(p.channel.full&&p.targetMode==='all');assert.equal(events.filter(e=>e.type==='great-charge').length,1)
    assert.deepEqual([b.heat,b.heatUsed,b.greatCharges,b.heatCap],[0,0,1,200])
  }
  {
    // Historical serialized Continue, including earned temporary cap, physical card
    // zones and monster state. Reopening can't re-cast a reaction or stack.
    const memory={getItem(k){return this[k]??null},setItem(k,v){this[k]=v}}
    const j=journey(11,memory),s=j.state;j.begin()
    ok(j.dispatch({type:'armWeapon',family:'greatsword'}));ok(j.dispatch({type:'katanaPreset',family:'greatsword',key:'lastlight'}));throne(j)
    s.battle.heat=110;playDrawn(j,'arts_lastlight_2');j.save()
    const pick=b=>[b.heat,b.heatUsed,b.heatCap,b.greatCharges,b.hand,b.draw,b.discard,b.excluded,b.enemies.map(e=>[e.instanceId,e.hp,e.airborne]),b.events.filter(e=>e.type==='great-charge').length]
    const slot=saveSlot('all-cards');assert(!JSON.parse(memory[slot]).state.battle);memory[slot]=legacyBattleFixture(memory[slot],s)
    const j2=journey(11,memory);j2.begin();assert.deepEqual(structuredClone(pick(j2.state.battle)),structuredClone(pick(s.battle)))
    ok(j2.dispatch({type:'endTurn'}));assert.equal(j2.state.battle.heatCap,100);assert.equal(j2.state.battle.greatCharges,0)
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
    assert.deepEqual([b.heat,b.heatUsed,b.block,G.combos.sunlit(b),G.combos.moonlit(b)],[95,95,48,false,false])
    assert.equal(b.events.filter(e=>e.type==='damage'&&e.skillOrigin===finish).length,1)
  }
  {
    const s=battle('lastlight'),b=s.battle
    Object.assign(b,{heat:520,heatCap:300,heatUsed:0,sun:0,moon:0,sunTurn:b.turn,moonTurn:b.turn})
    const f=read(s,index(s,finish)),r=read(s,index(s,ember))
    assert.deepEqual([f.p.price.mode,f.p.hits,f.p.heat,f.p.heatUsed,f.p.channel.full],['vent',26,0,0,false])
    assert.deepEqual([r.p.price.mode,r.p.hits,r.p.heat,r.p.heatCap],['heat',1,0,400])
    assert.match(r.preview,/真蓄.*热量清零/);assert.equal(cast(s,ember).hits.length,1)
    assert.deepEqual([b.heat,b.heatUsed,G.combos.sunlit(b),G.combos.moonlit(b)],[0,0,true,true])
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
      [60,100,100,25,100,boosted])
    playDrawn(j,coldSwap)
    assert.deepEqual([b.arm,b.sun,b.moon,G.combos.sunlit(b),G.combos.moonlit(b),G.actorAtk(s)],
      ['greatsword',0,0,true,true,boosted])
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
  // Save compatibility: old main 00140f6, seed 1, two genuine Twin Meteors on
  // turn one earned 20% on unit_0. Model just the retired serialized field and
  // migration discriminator here; the original slot is also replayed in author QA.
  {
    const memory={getItem(k){return this[k]??null},setItem(k,v){this[k]=v}}
    const j=journey(1,memory);j.begin()
    ok(j.dispatch({type:'armWeapon',family:'greatsword'}))
    ok(j.dispatch({type:'katanaPreset',family:'greatsword',key:'zenith'}));throne(j)
    const s=j.state,b=s.battle,t=b.enemies[b.enemyIndex]
    const uid=b.hand.find(id=>G.katana.origin(s,id)==='arts_zenith_1')||G.arsenal.seek(s,d=>d.origin==='arts_zenith_1')
    assert(uid&&b.hand.includes(uid));t.airborne=true;t.zenithVulnerability=20
    b.cardData.weapon_greatsword={...b.cardData.weapon_greatsword,move:{...b.cardData.weapon_greatsword.move}}
    delete b.cardData.weapon_greatsword.move.sword
    const sig=s=>JSON.stringify([s.rng,s.battle.hand,s.battle.draw,s.battle.discard,s.battle.excluded,s.loadouts.greatsword,s.battle.enemies.map(e=>[e.instanceId,e.hp,!!e.airborne])])
    const expected=sig(s);j.save()
    const slot=saveSlot('all-cards');assert(!JSON.parse(memory[slot]).state.battle)
    const stored={...memory,[slot]:legacyBattleFixture(memory[slot],s)}
    function reopen(saved){const run=journey(1,{...saved});run.begin();return run}
    const a=reopen(stored),control=reopen(stored),id=t.instanceId
    const enemy=run=>run.state.battle.enemies.find(e=>e.instanceId===id)
    assert.equal(sig(a.state),expected);assert.equal(sig(control.state),expected)
    assert.equal(enemy(a).zenithVulnerability,20);assert.equal(enemy(control).zenithVulnerability,20)
    delete enemy(control).zenithVulnerability
    const actual=run=>{
      const bs=run.state.battle,mark=bs.events.length,idx=bs.hand.indexOf(uid)
      assert(idx>=0);ok(run.dispatch({type:'play',index:idx}))
      return bs.events.slice(mark).find(e=>e.type==='damage'&&e.target===id&&!e.shadow)
    }
    const hit=actual(a),plain=actual(control)
    assert(hit&&plain);assert.equal(hit.vulnerable,20);assert.equal(plain.vulnerable||0,0)
    assert.equal(hit.postDefense,Math.round(plain.postDefense*1.2));assert.equal(a.state.rng,control.state.rng)
    assert.equal(enemy(a).zenithVulnerability,20,'a new Zenith launch cannot grow an old stack')
    assert.equal(enemy(control).zenithVulnerability||0,0,'new fights cannot earn the retired stack')
    a.save();const afterSave=enemy(a)
    ok(a.dispatch({type:'endTurn'}));assert.equal(afterSave.zenithVulnerability||0,0,'landEnemies retires the remaining old benefit')
  }
  {
    // 手牌跨回合保留，回合初热量为 0，0 热量交回合总是我方先动。整手都出不了时，战斗曾经永远停住。
    const origin=(s,id)=>G.katana.origin(s,id),piles=b=>[...b.hand,...b.draw,...b.discard,...b.excluded]
    const ready=s=>s.battle.hand.filter((_,i)=>!G.cardReason(s,i))
    const locked=['zenith_6','zenith_9','lastlight_9','oath_4','lastlight_4'].map(k=>'arts_'+k)
    function stuck(ids,edit,foes=1){
      const s=battle('greatsword',5,foes),b=s.battle,rest=[...b.hand,...b.draw]
      b.hand=ids.map(k=>rest.splice(rest.findIndex(id=>origin(s,id)===k),1)[0]);b.draw=rest
      edit?.(s);assert.equal(ready(s).length,0,ids+' must start locked')
      return s
    }
    const next=s=>{s.hp=s.maxhp;assert(G.endTurn(s).ok);return s.battle}
    for(const foes of [1,2]){
      const s=stuck(locked,null,foes),old=s.battle.hand.slice(),cards=piles(s.battle).sort()
      const copy=G.migrate(JSON.parse(JSON.stringify(s))),from=s.battle.events.length,b=next(s)
      assert(!b.events.slice(from).some(e=>e.type==='enemy-decision'),'recovery itself costs no enemy action')
      assert.deepEqual(ready(s),[b.hand[0]],'a locked hand must receive one playable card')
      assert(G.definition(s,b.hand[0]).move.power,'an attack comes first')
      assert.deepEqual(b.hand.slice(1),old,'the kept hand stays in order')
      assert.deepEqual(piles(b).sort(),cards,'the card comes from the real piles')
      assert.deepEqual(next(copy).hand,b.hand,'a fight saved while locked recovers the same way')
      const hand=b.hand.slice();assert.deepEqual(next(s).hand,hand,'nothing is dealt to a playable hand')
    }
    {
      const full=[...locked,'arts_oath_9','arts_lastlight_8'],s=stuck(full),last=s.battle.hand.at(-1),b=next(s)
      assert.equal(b.hand.length,G.arsenal.ceiling(s));assert.deepEqual(ready(s),[b.hand[0]])
      assert(b.draw.includes(last),'a full hand returns one old card to the deck')
    }
    {
      const s=stuck(locked,s=>{const b=s.battle;b.excluded=b.draw;b.draw=[]}),hand=s.battle.hand.slice()
      const from=s.battle.events.length
      assert.deepEqual(next(s).hand,hand,'no card is invented when the piles are empty')
      assert(s.battle.events.slice(from).some(e=>e.type==='enemy-decision'),'then the enemy acts instead of an endless pass')
    }
    // A dealt training round uses the real deck in *both* opponent health modes.
    // Set up only through the loadout editor and the practice menu; do not edit combat state.
    const trialDecks={
      greatsword:['arts_oath_4','arts_oath_8','arts_oath_9','arts_zenith_3','arts_zenith_4','arts_zenith_6','arts_zenith_7','arts_lastlight_4','arts_lastlight_6','arts_lastlight_8'],
      daggers:['arts_swarm_1','arts_swarm_2','arts_swarm_3','arts_swarm_4','arts_swarm_5','arts_swarm_6','arts_swarm_7','arts_sleight_1','arts_sleight_4','arts_sleight_6'],
      katana:['katana_leap','katana_zanshin','katana_retreat','katana_swallow','katana_lotus_veil','katana_lotus_crown','katana_mirror_split','katana_mirror_keep','katana_mirror_dodge','katana_mirror_shatter']
    }
    for(const [family,ten] of Object.entries(trialDecks)){
      const owner=G.newGame(37,'all-cards'),cards=[...ten,...ten]
      ok(G.dispatch(owner,{type:'armWeapon',family}))
      ok(G.dispatch(owner,{type:'weaponDeck',family,cards}))
      const original=JSON.stringify(owner)
      for(const mode of ['repeat','infinite']){
        const trial=practice(owner,family,cards)
        trial.match('court_frost',mode);trial.deal(true)
        const s=trial.state,b=s.battle
        assert(trial.custom&&trial.trial&&!b.freePractice&&b.sparring===mode)
        assert.deepEqual(piles(b).map(id=>origin(s,id)).sort(),cards.slice().sort())
        for(let end=0;end<3;end++){
          assert.equal(ready(s).length,0)
          const action=trial.dispatch({type:'endTurn'});ok(action)
          assert(action.events.some(e=>e.type==='enemy-decision'),family+' '+mode+': dead dealt hand must yield to opponent')
        }
        // Practice restores HP on a new round; actions, not lasting damage, prove progress.
        assert.equal(s.hp,s.maxhp)
        assert.equal(JSON.stringify(owner),original,'trials must not modify the campaign')
      }
    }
    // With a playable dealt hand, an empty zero-heat turn still grants no enemy action.
    // Fixed free practice keeps its own hand and opponent-button semantics.
    for(const dealt of [false,true]){
      const owner=G.newGame(37,'all-cards'),trial=practice(owner,'greatsword',owner.loadouts.greatsword)
      trial.choose('oath');if(dealt)trial.deal(false)
      const b=trial.state.battle,hand=[...b.hand]
      assert(ready(trial.state).length>0);assert.equal(trial.trial,dealt)
      const action=trial.dispatch({type:'endTurn'});ok(action)
      assert(!action.events.some(e=>e.type==='enemy-decision'))
      assert.deepEqual([...b.hand],hand)
    }
    // Ordinary decks under arbitrary legal play. A fresh turn may be locked only if every pile is.
    let turns=0,x=77
    const roll=n=>(x=(Math.imul(x,1664525)+1013904223)>>>0)%n
    for(const family of ['greatsword','zenith','daggers'])for(let n=0;n<24;n++){
      const s=battle(family,n*7919+1,1+n%2),b=s.battle
      for(let step=0;step<120&&s.battle===b&&b.turn<9;step++){
        const turn=b.turn,legal=b.hand.flatMap((_,i)=>G.cardReason(s,i)?[]:[i]),at=legal[roll(legal.length||1)]
        s.hp=s.maxhp
        if(at==null||!roll(12)||!G.playCard(s,at).ok)assert(G.endTurn(s).ok)
        if(s.battle!==b||b.turn===turn)continue
        turns++
        assert(ready(s).length||[...b.draw,...b.discard].every(id=>G.combos.reason(s,G.definition(s,id))),family+' '+n+' locked on turn '+b.turn)
      }
    }
    assert(turns>300)
  }
  console.log('Greatsword: book faces, overflow, actual damage-to-ward, graves, launch/slam, five temporary charge layers, scoped 日炎/月华, carried buffs, practice gates, save IDs and physical hands passed.')
}
