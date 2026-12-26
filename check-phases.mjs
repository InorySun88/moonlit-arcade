import assert from 'node:assert/strict'

export function checkPhases(G,battle,play,cards,counters,pendingCharge){
  const bosses=Object.values(G.getContent().monsters).filter(d=>d.bossRules)
  assert.equal(bosses.length,128)
  assert.equal(new Set(bosses.map(d=>JSON.stringify(d.thresholds.map(t=>t.buff)))).size,bosses.length)
  const hit=(s,n,ctx={})=>G.damageEnemy(s,n,'neutral',{guaranteedHit:true,...ctx})
  const fight=(id='lord_0',key='oboro')=>battle(key,398,1,{type:'战斗',monsters:[{id}]})
  function cross(s,line){
    const b=s.battle,e=b.enemies[0],turn=b.turn
    const at=Math.round(e.maxhp*line)
    b.hp=e.hp=at+1;b.enemyBlock=e.enemyBlock=0
    e.airborne=true
    G.effect(s,{op:'damage',mult:1,hits:3},{source:'player',card:cards.katana_basic,guaranteedHit:true})
    assert(b.hp<at&&b.hp>0)
    Object.assign(b,{heat:73,heatCap:400,heatUsed:19,scale:128,energy:2})
    const ongoing=()=>structuredClone([b.hand,b.draw,b.discard,b.heat,b.heatCap,b.heatUsed,b.scale,b.energy,b.comboHits,b.cardsPlayed,b.challengeStats.turns])
    const before=ongoing()
    const continues=line===.9
    assert.equal(!!G.afterAction(s).forcedTurn,!continues)
    if(continues)assert.deepEqual(ongoing(),before)
    assert.equal(b.turn,turn+(continues?0:1))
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
    for(const line of [.9,.4,.1]){
      cross(s,line)
      const t=e.stage
      assert(t.bonus&&t.name&&t.power>0&&t.hits>=1&&!t.lock)
      assert.equal(G.enemySpeed(s,e),e.speed*(1+(t.buff.speed||0)/100))
      assert.equal(!!e.airborne,line===.9)
      assert.equal(G.bossDefense(s),Math.round(e.def*(1+(t.buff.def||0)/100))/(line===.9?2:1))
      assert.equal(G.enemyAttackStat(e),e.atk*(1+(t.buff.atk||0)/100))
      if(line<.9){
        const save=structuredClone(s),alt=save.battle,u=alt.enemies[0]
        if(line===.4){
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
        assert(!G.afterAction(save).forcedTurn)
        alt.enemyBlock=u.enemyBlock=61
        for(let i=0;i<6;i++){
          delete alt.plannedIntent
          assert(line===.4||!G.intent(save).customSkill.effects?.some(a=>a.op==='attack_up'),'垂死不再强化攻击，虚弱时也不预告')
        }
        const told=G.intent(save),chase=G.court.pursuit(u,alt.turn)
        assert.equal(G.foretell(u,told).name,told.name)
        const n=alt.events.length
        assert(G.endTurn(save).ok)
        const moves=alt.events.slice(n)
        assert(!moves.some(v=>v.charged))
        assert.equal(moves.filter(v=>v.type==='boss-rise').length,1)
        // 虚弱回合预告的招和追击，起身后照样兑现。
        const acted=moves.find(v=>v.actor===u.instanceId&&['enemy-windup','enemy-support'].includes(v.type))
        const next=G.intent(save)
        assert.deepEqual(acted?[acted.name,acted.skillId]:[next.name,next.type],[told.name,told.type],d.id)
        assert.deepEqual({...G.court.pursuit(u,-1),heat:0},{...chase,heat:0},d.id)
        assert.equal(G.court.pursuit(u,-1).heat,chase.heat,d.id)
        assert(!u.shattered&&!u.violet&&!alt.enemyBlock&&!u.enemyBlock)
        assert.equal(u.stage.form,line===.4?'fury':'dying')
        assert(G.bossDefense(save)<=Math.round(u.def*.55))
        if(line===.4){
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
      // The triggering hand can end without firing the charge or losing its normal full shield window.
      if(line===.9){
        const continued=b.turn,carryStart=b.events.length,held=s.hp
        // The end-turn button must not threaten a blow that this turn cannot trigger.
        assert(pendingCharge(s)===0&&G.chargeThreat(s,e)>0)
        assert(G.endTurn(s).ok)
        assert.equal(b.turn,continued+1);assert.equal(s.hp,held)
        assert(b.shieldTurn===b.turn&&e.violet&&!b.shieldCarry)
        assert(!b.events.slice(carryStart).some(x=>x.charged))
      }
      // The deadline fires before an extra turn or a single tick of cooling.
      b.heat=37;b.heatUsed=16;b.block=4;b.extraTurns=1
      const start=s.hp,expected=G.chargeThreat(s,e),n=b.events.length
      assert.equal(pendingCharge(s),expected)
      assert(G.endTurn(s).ok)
      const events=b.events.slice(n)
      assert.equal(events.filter(x=>x.charged).length,1)
      assert.equal(events.filter(x=>x.type==='damage'&&x.target==='player').length,t.hits)
      assert(events.findIndex(x=>x.charged)<events.findIndex(x=>x.type==='cooling'))
      assert.equal(start-s.hp,expected-4)
      if(line!==.9){
        assert.equal(e.stage.form,line===.4?'fury':'last')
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
  // 破盾后继续追击越过下一条血线：预告的是转阶蓄力，不是那一招普通攻击。
  for(const pair of [false,true]){
    const s=pair?battle('oboro',398,1,{type:'战斗',monsters:[{id:'court_bull'},{id:'lord_0'}]}):fight()
    const b=s.battle,e=b.enemies.find(u=>u.monsterId==='lord_0')
    s.maxhp=s.hp=10000
    if(pair){
      cross(s,.9)
      G.selectEnemy(s,b.enemies.indexOf(e))
    }else{
      cross(s,.9)
      e.violet=1;hit(s,1)
      assert.equal(G.foretell(e,G.intent(s)).name,G.intent(s).name)
    }
    const line=pair?.9:.4
    b.hp=e.hp=Math.round(e.maxhp*line)+1
    hit(s,60)
    assert(!G.afterAction(s).forcedTurn&&e.thresholdQueue.length===1&&!e.violet)
    const told=G.foretell(e,G.intent(s)),n=b.events.length
    assert.equal(told.name,'即将蓄力 · '+e.thresholdQueue[0].name)
    // 另一名敌人的紫盾还开着时，要多等一个玩家回合，但中间不会出别的招。
    for(let i=0;i<3&&!e.violet;i++)assert(G.endTurn(s).ok)
    const own=b.events.slice(n).filter(v=>v.actor===e.instanceId)
    assert.equal(own[0].type,'boss-phase')
    assert.equal(own[0].id,told.turning)
    assert(e.violet&&!own.some(v=>v.type==='enemy-windup'))
  }
  // 普通招式附带的状态要写进说明。
  const words={bleed:'流血',slow:'减速',shield:'护盾',heal:'回复',attack_up:'提升'}
  for(const d of bosses)for(const skill of [...d.randomSkills,d.burstSkill])for(const v of skill.effects||[])
    assert(skill.description.includes(words[v.op]),d.id+' '+skill.name+' '+v.op)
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
    assert(G.endTurn(s).ok&&e.stage.form==='fury')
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
      assert(e.violet>0)
      e.violet=1
      hit(s,1)
      const turn=b.turn
      assert(!G.afterAction(s).forcedTurn)
      assert(e.shattered&&b.turn===turn)
      assert(G.endTurn(s).ok)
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
  for(const id of counters){
    const s=fight('lord_0',cards[id].move.school),b=s.battle
    cross(s,.9)
    assert(G.endTurn(s).ok&&!b.shieldCarry&&b.shieldTurn===b.turn)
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
  // The 90% handoff is not an enemy attack. None of the five cards can cause
  // an early charge, fake a counter, or surrender the next player hand.
  for(const id of counters){
    const s=fight('lord_0',cards[id].move.school),b=s.battle,e=b.enemies[0]
    cross(s,.9)
    b.heat=48;b.heatUsed=20
    const m=cards[id].move
    if(m.metric==='dodge'){b.sun=b.moon=100;b.sunTurn=b.moonTurn=b.turn}
    const turn=b.turn,n=b.events.length
    play(s,id)
    const es=b.events.slice(n)
    assert(!es.some(v=>v.charged||v.type==='enemy-windup'||v.type==='counter-turn'),id)
    assert(e.violet&&!e.shattered&&!b.isshin&&b.turn===turn+1,id)
    assert.equal(!!b.wingGuard,m.metric==='dodge',id)
    assert.equal(!!b.awaitingCounter,!m.book&&m.metric!=='dodge',id)
    const ordinary=b.hand.findIndex((uid,i)=>!G.cardReason(s,i)&&!G.definition(s,uid).move?.counter)
    assert(ordinary>=0,id+' must have an ordinary playable card')
    assert(G.playCard(s,ordinary).ok);assert.equal(b.turn,turn+1,id+' must leave the new hand open')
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
    assert.equal(s.hp,bypassShield?93:100);assert(!events.some(e=>e.charged||e.type==='enemy-decision'))
    assert.deepEqual(Array.from(events.filter(e=>e.type==='damage'&&e.target==='player'),e=>[e.source,e.hp,e.shield]),[['bleed-control',bypassShield?7:0,bypassShield?0:7]])
    assert(b.block>0&&b.enemies[0].violet)
  }
  console.log('All '+bosses.length*3+' boss phases, shield deadlines, counters, overflow, vulnerability and lethal hits passed.')
}
