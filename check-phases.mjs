import assert from 'node:assert/strict'

// A forecast is read-only. Freeze only our private clone, never the live fight;
// immutable nested state may be shared by independent heat/summon views.
function freezeFixture(o){
  if(!o||typeof o!=='object'||Object.isFrozen(o))return o
  assert(Array.isArray(o)||Object.getPrototypeOf(o)===Object.prototype,'expected plain battle snapshot data')
  Object.freeze(o)
  for(const v of Object.values(o))freezeFixture(v)
  return o
}

export function checkPhases(G,battle,play,cards,counters,pendingCharge,pendingAnswer){
  const {monsters}=G.getContent()
  for(const defs of [monsters,G.MONSTERS]){
    assert.equal(defs.secret_0_3.bossCard,'boss_lord_0')
    assert.equal(defs.secret_0_3.growthCap,3)
    assert.deepEqual(Object.getOwnPropertyNames(defs).filter(id=>defs[id].bossCard==='boss_lord_0'),['secret_0_3'])
    for(const field of ['bossCard','growthCap'])
      assert(!Object.hasOwn(defs.secret_8_3,field),"Makoto must not inherit Feiyue's "+field)
  }
  for(const field of ['bossCard','growthCap'])
    assert(!Object.hasOwn(G.MONSTERS.secret_8_3.demoStats,field),'Makoto demo stats must not own '+field)
  const bosses=Object.values(monsters).filter(d=>d.bossRules)
  assert.equal(bosses.length,129)
  assert.equal(new Set(bosses.map(d=>JSON.stringify(d.thresholds.map(t=>t.buff)))).size,bosses.length)
  const hit=(s,n,ctx={})=>G.damageEnemy(s,n,'neutral',{guaranteedHit:true,...ctx})
  const fight=(id='lord_0',key='oboro')=>battle(key,398,1,{type:'战斗',monsters:[{id}]})
  function cross(s,line){
    const b=s.battle,e=b.enemies[0],turn=b.turn
    const at=Math.round(e.maxhp*line)
    b.hp=e.hp=at+1;b.enemyBlock=e.enemyBlock=0
    e.airborne=true
    G.effect(s,{op:'damage',mult:1,hits:3},{source:'player',card:cards.katana_basic,guaranteedHit:true})
    if(line===.5)assert.equal(b.hp,at)
    else assert(b.hp<at&&b.hp>0)
    Object.assign(b,{heat:73,heatCap:400,heatUsed:19,scale:128,energy:2})
    const ongoing=()=>structuredClone([b.hand,b.draw,b.discard,b.heat,b.heatCap,b.heatUsed,b.scale,b.energy,b.comboHits,b.cardsPlayed,b.challengeStats.turns])
    const before=ongoing()
    // 任何一次转阶都不打断玩家：手牌、热量、连段和回合数都不变。
    assert(!G.afterAction(s).forcedTurn)
    // 三条线都一样：同回合开盾，被挑空的首领留在空中，演出也不落地。
    assert(b.events.findLast(v=>v.type==='boss-phase').continuesTurn&&e.airborne)
    assert.deepEqual(ongoing(),before)
    assert.equal(b.turn,turn)
    assert.equal(e.stage.hp,line)
    assert.equal(e.violet,Math.ceil(e.maxhp/2))
    assert.equal(b.shieldTurn,b.turn)
    assert.equal(e.atb,0)
    assert.equal(G.intent(s).type,'charged')
  }
  for(const d of bosses){
    const s=fight(d.id),b=s.battle,e=b.enemies[0]
    assert.equal(e.maxhp,d.hp*(d.fieldBoss?5:d.id.startsWith('secret_')?6:7))
    assert.equal(new Set(d.thresholds.map(t=>t.title)).size,3)
    s.maxhp=s.hp=10000
    const middle=d.winged?.5:.4
    for(const line of [.9,middle,.1]){
      cross(s,line)
      const t=e.stage
      const rng=s.rng
      const quote=freezeFixture(structuredClone(s))
      const conditional=(heat,summon=null)=>{
        const eb=Object.freeze({...quote.battle,heat,summon:freezeFixture(summon)})
        const sample=Object.freeze({...quote,battle:eb})
        return G.nextBlow(sample,eb.enemies[0]).description
      }
      assert.match(conditional(0),/不附带追击/)
      assert.match(conditional(73,{}),/不附带追击/)
      assert.match(conditional(73),/未被打断时可追加追击/)
      assert.equal(s.rng,rng)
      assert(t.bonus&&t.name&&t.power>0&&t.hits>=1&&!t.lock)
      assert.equal(G.enemySpeed(s,e),e.speed*(1+(t.buff.speed||0)/100))
      assert(e.airborne)
      assert.equal(G.bossDefense(s),Math.round(e.def*(1+(t.buff.def||0)/100))/2)
      assert.equal(G.enemyAttackStat(e),e.atk*(1+(t.buff.atk||0)/100))
      if(line<.9){
        const save=structuredClone(s),alt=save.battle,u=alt.enemies[0]
        if(line===middle){
          assert(!u.stage.form&&u.stage.onRise)
          assert.equal(G.enemySpeed(save,u),u.speed)
          assert.equal(G.enemyAttackStat(u),u.atk)
        }else{
          assert.equal(u.stage.buff.def,d.thresholds[1].buff.def)
          u.states.push({id:'attack_up',attackFactor:1.32},{id:'haste',speedFactor:1.12},{id:'slow',speedFactor:.8})
        }
        u.violet=1
        hit(save,1)
        assert(u.shattered&&!u.violet&&!u.stage.form)
        // Rise reselects its ordinary attack. Both surfaces must avoid promising a discarded move.
        const beforePreview=save.rng
        assert.equal(G.nextBlow(save,u).name,'起身后重新选招')
        assert.equal(save.rng,beforePreview)
        assert(!G.afterAction(save).forcedTurn)
        alt.enemyBlock=u.enemyBlock=61
        const n=alt.events.length
        assert(G.endTurn(save).ok)
        const moves=alt.events.slice(n)
        assert(!moves.some(v=>v.charged||v.answer),'a shield broken in its opening turn cancels both blows')
        assert.equal(moves.filter(v=>v.type==='boss-rise').length,1)
        assert(!u.shattered&&!u.violet&&!alt.enemyBlock&&!u.enemyBlock)
        assert.equal(u.stage.form,line===middle?'fury':'dying')
        assert(G.bossDefense(save)<=Math.round(u.def*.55))
        if(line===middle){
          assert(G.enemyAttackStat(u)>u.atk&&G.enemySpeed(save,u)>u.speed)
        }else{
          assert.equal(G.enemyAttackStat(u),u.atk)
          assert.equal(G.enemySpeed(save,u),u.speed*.8)
          assert.deepEqual(Object.keys(u.stage.buff),['def'])
          for(let i=0;i<6;i++)G._internals.finishBossAction(save)
          assert.equal(alt.rage,0)
          assert.equal(alt.bossMode,'normal')
        }
        for(let i=0;i<7;i++){
          delete alt.plannedIntent
          const skill=G.intent(save).customSkill
          assert(!skill.effects?.some(a=>a.op==='shield'||line===.1&&a.op==='attack_up'))
        }
      }
      // 开盾的那个回合交出去，首领抢攻一次：伤害与按钮预估一致，紫盾少四分之一，蓄力还在，玩家再得一整个回合。
      {
        const continued=b.turn,carryStart=b.events.length,held=s.hp,forecast=pendingCharge(s)
        s.dodge=s.block=0
        assert(pendingAnswer(b)&&forecast>0)
        assert(G.endTurn(s).ok)
        const blows=b.events.slice(carryStart)
        assert.equal(b.turn,continued+1);assert.equal(held-s.hp,forecast)
        assert.equal(blows.filter(x=>x.answer).length,1);assert.equal(blows.find(x=>x.answer).skillId,(d.winged&&line<=middle?d.winged:d).randomSkills[0].id)
        assert(blows.findIndex(x=>x.answer)<blows.findIndex(x=>x.type==='cooling'))
        assert.equal(e.violet,Math.ceil(e.maxhp/2)-Math.floor(Math.ceil(e.maxhp/2)/4))
        assert(b.shieldTurn===b.turn&&!b.shieldCarry&&!pendingAnswer(b))
        assert(!blows.some(x=>x.charged))
        b.states=[]
      }
      // The deadline fires before an extra turn or a single tick of cooling.
      b.heat=37;b.heatUsed=16;b.block=4;b.extraTurns=1
      const start=s.hp,expected=G.setThreat(s,e),n=b.events.length
      assert.equal(pendingCharge(s),expected)
      assert(G.endTurn(s).ok)
      const events=b.events.slice(n)
      assert.equal(events.filter(x=>x.charged).length,1)
      assert.equal(events.filter(x=>x.type==='damage'&&x.target==='player').length,t.hits+1,'the charge is followed by one pursuit')
      assert(!events.some(x=>x.answer))
      assert(events.findIndex(x=>x.charged)<events.findIndex(x=>x.type==='cooling'))
      assert.equal(start-s.hp,expected-4)
      if(line!==.9){
        assert.equal(e.stage.form,line===middle?'fury':'last')
        assert(!b.enemyBlock&&!e.enemyBlock)
        assert(events.findIndex(x=>x.type==='boss-rise')>=0&&events.findIndex(x=>x.type==='boss-rise')<events.findIndex(x=>x.charged))
      }
      assert(!e.violet&&!e.shattered&&b.shieldTurn===undefined)
    }
    assert.equal(G.court.limit(b,e),undefined)
    assert.equal(b.events.filter(x=>x.type==='boss-phase').length,3)
    assert.equal(b.events.filter(x=>x.type==='damage'&&x.source==='player').length,9)
  }
  {
    const s=fight(),b=s.battle
    const turn=b.turn
    Object.assign(b,{sun:100,moon:100,sunTurn:turn,moonTurn:turn,shadowDouble:true,sunAttack:{percent:70,until:turn}})
    const active=()=>[G.combos.sunlit(b),G.combos.moonlit(b),b.shadowDouble,G.combos.sunAttack(b)]
    cross(s,.9)
    assert.deepEqual(active(),[true,true,true,70],'The first purple shield is not a player turn boundary')
    assert(G.dispatch(s,{type:'endTurn'}).ok)
    assert.equal(b.turn,turn+1)
    assert.deepEqual(active(),[false,false,false,0])
    assert.deepEqual([b.sun,b.moon],[100,100])
    assert.equal(b.shieldTurn,b.turn,'The normal full shield window still opens after ending the triggering hand')
  }
  // Lethal follow-up damage cannot create a recovery for a dead opponent.
  for(const line of [.4,.1]){
    const s=fight(),b=s.battle,e=b.enemies[0]
    cross(s,line)
    e.violet=1
    hit(s,1)
    assert(e.shattered)
    hit(s,e.maxhp*2)
    G.afterAction(s)
    assert(!s.battle&&!b.events.some(v=>v.type==='boss-rise'))
  }
  // Old saves retain the current window and any queued crossings, without charging twice.
  for(const broken of [false,true]){
    const s=fight('court_frost'),b=s.battle,e=b.enemies[0]
    cross(s,.4)
    const hp=e.hp,turn=b.turn
    if(broken){e.violet=1;hit(s,1)}
    // 改动前的存档：40% 开盾时已经换过回合，没有抢攻记号，蓄力就在本回合末。
    delete b.shieldCarry;delete e.answer
    assert(!pendingAnswer(b))
    b.phaseVersion=1
    b.enemyBlock=e.enemyBlock=41
    e.stage={...e.stage,buff:{def:65,ward:85}}
    b.monsterData[e.monsterId].demoStats.thresholds[1]=e.stage
    G.court.migrate(s)
    assert.equal(b.turn,turn)
    assert.equal(e.hp,hp)
    assert.equal(!!e.shattered,broken)
    assert.equal(!!e.violet,!broken)
    assert(!e.enemyBlock&&!b.enemyBlock)
    const from=b.events.length
    assert(G.endTurn(s).ok&&e.stage.form==='fury')
    assert.equal(b.events.slice(from).filter(v=>v.charged).length,+!broken);assert(!b.events.slice(from).some(v=>v.answer))
    assert(G.enemyAttackStat(e)>e.atk&&G.bossDefense(s)<e.def)
  }
  // A save made after a 10% break must not rebuild a shield or the old bonuses.
  {
    const s=fight(),b=s.battle,e=b.enemies[0]
    cross(s,.1)
    e.violet=1
    hit(s,1)
    assert(G.endTurn(s).ok)
    const def=e.stage.buff.def
    b.phaseVersion=1
    e.stage={...e.stage,buff:{atk:45,ward:80}}
    e.enemyBlock=b.enemyBlock=42
    G.court.migrate(s)
    assert.equal(e.stage.form,'dying')
    assert.equal(e.stage.buff.def,def)
    assert.equal(G.enemyAttackStat(e),e.atk)
    assert(!e.enemyBlock&&!b.enemyBlock&&!e.violet)
  }
  // One decisive hit still kills. A nonlethal hit can queue all three thresholds.
  {
    const s=fight(),b=s.battle
    hit(s,b.maxhp*2)
    G.afterAction(s)
    assert(!s.battle&&!b.events.some(x=>x.type==='boss-phase'))
  }
  {
    const s=fight(),b=s.battle,e=b.enemies[0]
    const rng=G.rng
    try{G.rng=()=>.5;hit(s,e.maxhp*.95+e.def*.5)}finally{G.rng=rng}
    const left=b.hp
    assert(left>0&&left<.1*b.maxhp)
    assert(!G.afterAction(s).forcedTurn)
    for(const line of [.9,.4,.1]){
      assert.equal(e.stage.hp,line)
      assert.equal(e.hp,left)
      assert.equal(e.violet,Math.ceil(b.maxhp/2)-(line===.9?0:Math.floor(Math.ceil(b.maxhp/2)/4)))
      e.violet=1
      hit(s,1)
      const turn=b.turn
      assert(!G.afterAction(s).forcedTurn)
      assert(e.shattered&&b.turn===turn)
      // 破盾后已跨过下一线：先还手一次，再开下一面少四分之一的盾。每条线只还手一次。
      s.hp=s.maxhp;s.dodge=s.block=0;b.heat=20;b.states=[]
      const mark=b.events.length,forecast=pendingCharge(s),told=G.nextBlow(s,e)
      assert.equal(pendingAnswer(b),line!==.1);assert.equal(forecast>0,line!==.1)
      assert(G.endTurn(s).ok)
      if(line!==.1){
        const es=b.events.slice(mark),opened=es.findIndex(v=>v.type==='boss-phase')
        assert.equal(s.maxhp-s.hp,forecast);assert.equal(es.filter(v=>v.answer&&v.type==='enemy-windup').length,1)
        assert.equal(told.name,'抢攻 · '+es.find(v=>v.type==='enemy-windup').name,'the shown next move is the strike')
        assert.equal(G.nextBlow(s,e).name,'蓄力 · '+es[opened].name)
        assert(es.findIndex(v=>v.answer)<opened&&!es[opened].answer&&!pendingAnswer(b)&&pendingCharge(s)>0)
      }
      assert(!e.shattered)
    }
    assert(!e.violet&&!e.thresholdQueue.length)
    assert.equal(b.challengeStats.breaks,3)
  }
  {
    const s=fight(),b=s.battle,e=b.enemies[0]
    cross(s,.9)
    const turn=b.turn,initial=b.hp
    e.violet=5
    const fin=Object.values(cards).find(d=>d.move?.finish)
    hit(s,40,{card:fin,weaponHit:true})
    const event=b.events.findLast(v=>v.type==='damage')
    assert.equal(event.violet,5)
    assert.equal(initial-b.hp,event.postDefense-2)
    assert(e.shattered&&!e.violet)
    const normal=structuredClone(s)
    delete normal.battle.enemies[0].shattered
    assert.equal(hit(s,30),Math.round(hit(normal,30)*1.5))
    assert(!G.afterAction(s).forcedTurn&&b.turn===turn)
    assert(G.endTurn(s).ok)
    assert(!b.events.some(v=>v.charged))
  }
  // 助战打过转阶线同样不打断回合，也会引来抢攻。
  {
    const s=fight(),b=s.battle,e=b.enemies[0],hand=[...b.hand],turn=b.turn
    b.hp=e.hp=Math.round(e.maxhp*.9)+1
    hit(s,60,{assist:true,source:'assist:fujino',hits:1})
    const settled=G.settleGuestCard(s)
    assert(settled.ok&&!settled.forcedTurn&&e.violet&&b.turn===turn)
    assert.deepEqual([...b.hand],hand);assert(pendingAnswer(b))
  }
  for(const id of counters){
    const s=fight('lord_0',cards[id].move.school),b=s.battle
    cross(s,.9)
    assert(G.endTurn(s).ok&&!b.shieldCarry&&b.shieldTurn===b.turn)
    b.states=[]
    b.heat=48;b.heatUsed=20
    const dodge=cards[id].move.metric==='dodge'
    if(dodge){b.sun=b.moon=100;b.sunTurn=b.moonTurn=b.turn}
    const hp=s.hp
    play(s,id)
    assert(!b.enemies[0].violet&&!b.enemies[0].shattered)
    assert.equal(s.hp,hp)
    assert.equal(b.heat,cards[id].move.book==='isshin'||['over','moon'].includes(cards[id].move.metric)?0:48)
    assert.equal(b.riposte,cards[id].move.boost)
  }
  // 开盾当回合打出反击牌，接住的是抢攻：不掉血、不提前引出蓄力，防反照常抢回下一回合。
  for(const id of counters){
    const s=fight('lord_0',cards[id].move.school),b=s.battle,e=b.enemies[0]
    cross(s,.9)
    b.heat=48;b.heatUsed=20
    const m=cards[id].move
    if(m.metric==='dodge'){b.sun=b.moon=100;b.sunTurn=b.moonTurn=b.turn}
    const turn=b.turn,n=b.events.length,hp=s.hp
    play(s,id)
    const es=b.events.slice(n)
    assert.equal(es.filter(v=>v.answer).length,1,id);assert(!es.some(v=>v.charged),id)
    assert.equal(s.hp,hp,id);assert(es.some(v=>['parry','evade'].includes(v.type)),id)
    assert.equal(es.some(v=>v.type==='counter-turn'),!m.book,id)
    assert((e.violet||e.shattered)&&!b.isshin&&!b.wingGuard&&!b.awaitingCounter&&b.turn===turn+1&&b.shieldTurn===b.turn,id)
    const ordinary=b.hand.findIndex((uid,i)=>!G.cardReason(s,i)&&!G.definition(s,uid).move?.counter)
    assert(ordinary>=0,id+' must have an ordinary playable card')
    assert(G.playCard(s,ordinary).ok);assert.equal(b.turn,turn+1,id+' must leave the new hand open')
  }
  // 双首领同时开盾：各抢攻一次；接住第一位的攻击就抢回回合，第二位不再出手。
  for(const parry of [false,true]){
    const s=battle('oath',398,1,{type:'战斗',monsters:[{id:'court_thread'},{id:'court_tide'}]}),b=s.battle
    s.maxhp=s.hp=5000;s.dodge=s.block=0
    for(const [i,e] of b.enemies.entries()){G.selectEnemy(s,i);b.hp=e.hp=Math.round(e.maxhp*.9)+1;hit(s,60);assert(e.hp>0)}
    assert(!G.afterAction(s).forcedTurn);assert(b.enemies.every(e=>e.violet&&G.willAnswer(b,e)))
    b.heat=60;const hp=s.hp,n=b.events.length,forecast=pendingCharge(s)
    if(parry)play(s,'arts_oath_6');else assert(G.endTurn(s).ok)
    const es=b.events.slice(n)
    assert.equal(es.filter(v=>v.answer).length,parry?1:2);assert.equal(hp-s.hp,parry?0:forecast)
    assert(!es.some(v=>v.charged));assert.equal(b.shieldTurn,b.turn)
  }
  // 召唤兽在场时，抢攻打在它身上，本体不掉血；没有余热也就没有追击。
  {
    const s=fight('court_ember'),b=s.battle
    cross(s,.4);b.summon={id:'boss_lord_0',name:'绯月',hp:500,maxhp:500,atk:10,def:0,speed:100,remaining:3,frozen:{}}
    const hp=s.hp,forecast=pendingCharge(s),n=b.events.length
    assert(forecast>0);assert(G.endTurn(s).ok)
    assert.equal(s.hp,hp);assert.equal(500-b.summon.hp,forecast)
    assert.equal(b.events.slice(n).filter(v=>v.type==='enemy-windup').length,1)
  }
  // A held enemy charge is not immunity to an independent end-of-turn status.
  // Keep both ordinary shield absorption and an explicitly bypassing effect.
  for(const bypassShield of [false,true]){
    const s=fight('lord_0','oath'),b=s.battle
    cross(s,.9);s.hp=100;b.block=30
    b.states.push({id:'bleed',clock:'player-turn',remaining:1,damage:7,source:'bleed-control',bypassShield})
    const at=b.events.length
    play(s,'arts_oath_6')
    const events=b.events.slice(at)
    assert.equal(s.hp,bypassShield?93:100);assert(!events.some(e=>e.charged))
    assert.deepEqual(Array.from(events.filter(e=>e.type==='damage'&&e.target==='player'),e=>[e.source,e.hp,e.shield]),[['bleed-control',bypassShield?7:0,bypassShield?0:7]])
    assert(b.block>0&&b.enemies[0].violet)
  }
  console.log('All '+bosses.length*3+' boss phases, shield deadlines, counters, overflow, vulnerability and lethal hits passed.')
}
