import assert from 'node:assert/strict'
import {pendingCharge} from './dist/combos.js'
import {practice} from './dist/practice.js'

const katana=k=>'katana_'+k
const deck=Object.entries({basic:3,combo:3,retreat:2,leap:3,thunder:3,mirror_dodge:3,mirror_reflect:3}).flatMap(([k,n])=>Array(n).fill(katana(k)))
const ok=r=>assert(r?.ok,r?.reason)

// Go through the same free-practice controller as the deck menu. Never call
// a card effect directly or inject a card into the grave as the setup.
export function checkPracticeBook(G){
  for(const seed of [221,821]){
    const player=G.newGame(seed,'all-cards'),save=JSON.stringify(player),drill=practice(player)
    const zones=()=>['hand','draw','discard','excluded'].flatMap(k=>drill.state.battle[k])
    const pool=()=>zones().sort()
    const uid=k=>drill.state.battle.hand.find(id=>G.definition(drill.state,id).move?.book===k)
    const index=k=>drill.state.battle.hand.indexOf(uid(k))
    const use=(k,choice)=>{
      const indexOfCard=index(k);assert(indexOfCard>=0,k)
      const res=drill.dispatch({type:'play',index:indexOfCard,choice:choice?[choice]:undefined})
      ok(res);return res.events
    }
    const samePool=initial=>{
      const current=pool()
      assert.equal(new Set(current).size,current.length,'each actual card is in exactly one pile')
      assert.deepEqual(current,initial,'same physical cards survive a practice action')
    }
    drill.choose('oboro')
    let b=drill.state.battle
    const oboro=pool(),isshin=uid('isshin'),thunder=uid('thunder')
    assert.match(G.cardReason(drill.state,index('sheathe')),/墓地没有一闪/)
    use('basic');samePool(oboro)
    assert(b.excluded.includes(thunder)&&!b.hand.includes(thunder),'pursuing Thunder stays exiled')
    assert(use('vortex',isshin).some(e=>e.type==='book-send'&&e.id===isshin&&e.from==='hand'))
    assert(b.discard.includes(isshin)&&!b.hand.includes(isshin))
    assert.equal(b.heat,26)
    ok(drill.dispatch({type:'selectEnemy',index:0}));samePool(oboro)
    assert(b.discard.includes(isshin),'changing target does not reset the grave')
    assert(use('sheathe').some(e=>e.type==='card-start'&&e.bookTrigger==='归刃'&&e.instanceId===isshin))
    assert.equal(b.turn,2);assert.equal(b.discard.length,0)
    assert(b.hand.includes(isshin)&&b.excluded.includes(thunder));samePool(oboro)
    drill.choose('lotus');b=drill.state.battle
    const lotus=pool()
    assert(!b.excluded.length&&!b.discard.length)
    assert.match(G.cardReason(drill.state,index('link')),/墓地没有可洗回的牌/)
    let sends=0
    for(let n=0;n<4&&(!b.discard.length||b.heat-b.heatUsed<15);n++)
      sends+=use('spark').filter(e=>e.type==='book-send'&&e.from==='draw').length
    assert(sends&&b.discard.length&&b.heat-b.heatUsed>=15)
    const grave=b.discard.slice()
    assert(use('link').some(e=>e.type==='damage'&&e.skillOrigin==='katana_lotus_link'))
    assert(grave.some(id=>b.draw.includes(id)),'Lotus returns a real grave card to the deck')
    samePool(lotus)
    ok(drill.dispatch({type:'endTurn'}));samePool(lotus)
    assert(!b.discard.length&&b.hand.length===8)
    drill.choose('oboro');assert(uid('thunder')&&uid('isshin'))
    for(const custom of [false,true]){
      drill.deal(custom);assert(drill.trial&&!drill.state.battle.freePractice)
      assert.equal(drill.state.battle.hand.length,5)
      assert(zones().some(id=>G.definition(drill.state,id).link),'normal trials keep their real deck')
    }
    assert.equal(JSON.stringify(player),save)
  }
}

export function checkBookGuards({G,journey,battle}){
  const encounter=(phantom,step,kind='fox',seed=2000003,active=false)=>{
    const j=journey(seed),s=j.state;j.begin({newGame:true})
    assert.deepEqual([s.lv,s.atk,s.def,s.hp,s.maxhp],[1,19,7,220,220])
    assert.deepEqual(Array.from(s.items,g=>[g.templateId,g.upgrade]),[['corridor_armor',0],['solo_katana_01',0]])
    const cards=deck.slice();if(active)cards[2]=katana('isshin')
    assert.equal(G.arsenal.legal(s,cards,'katana'),'')
    ok(j.dispatch({type:'weaponDeck',family:'katana',cards}))
    const pos=t=>({x:t.x,y:t.h??t.y,z:t.z})
    if(kind==='fox'){
      const z=j.map.zones.get(43);ok(j.enter(pos(z.bossTile||z.cells[0]),0));assert(j.prompt().startsWith('挑战'));ok(j.interact())
    }else{
      ok(j.enter(pos(j.map.curtain.gate.trigger),0));ok(j.interact())
      ok(j.travel(1,pos(j.area(1).ports[0].cell),0))
      const p=pos(j.map.zones.get(7).cells.at(-1));ok(j.enter(p,0))
      for(let n=0;!s.battle&&n<300;n++){
        const here={...p,x:p.x+n%2};j.enter(here,0);j.walkRisk(here,0,1)
      }
      assert(s.battle?.encounterContext.roaming)
    }
    const b=s.battle
    assert.deepEqual([b.arm,b.turn,b.swaps,b.heat,b.heatUsed,b.heatCap,b.hand.length],['katana',1,0,0,0,100,5])
    assert.deepEqual(Array.from(b.enemies,u=>[u.monsterId,u.maxhp]),kind==='fox'?[['lord_0',2646]]:[['mob_1_3',985],['mob_1_9',1090]])
    // Keep the independent control reproducible with actual physical cards;
    // high HP isolates guard ordering from death, not weapon balance.
    b.draw.push(...b.hand.splice(0))
    const seek=k=>assert(G.arsenal.seek(s,d=>d.origin===katana(k)),k)
    // Only historical saves can contain a previously earned whole-attack phantom guard.
    if(step){seek('retreat');seek('basic')}
    if(!active){b.heat=55;s.hp=s.maxhp=1000;s.dodge=s.block=0}
    const id=k=>b.hand.find(uid=>G.katana.origin(s,uid)===katana(k))
    const play=(k,other)=>{const uid=id(k);assert(uid,k);const choice=other&&id(other);assert(!other||choice,other);ok(j.dispatch({type:'play',index:b.hand.indexOf(uid),choice:choice?[choice]:undefined}))}
    if(phantom)b.phantomEvades=1
    if(step)play('retreat','basic')
    assert.deepEqual([b.phantomEvades||0,b.bookEvades||0],[+phantom,+step])
    return {s,b,seek,play,act:()=>j.dispatch({type:'endTurn'})}
  }
  const cfg=(b,u)=>b.monsterData[u.monsterId].demoStats
  const charge=(s,u,t)=>{
    const b=s.battle
    G.court.charge(u,structuredClone(t));u.violet=G.court.shieldSize(u);u.atb=1000
    b.shieldTurn=b.turn;b.shieldCarry=false
    if(u===b.enemies[b.enemyIndex])G.loadEnemy(s,b.enemyIndex)
  }
  const capture=({s,b,act})=>{
    const before=s.hp,mark=b.events.length,frozen=JSON.stringify(s),forecast=pendingCharge(s)
    assert.equal(JSON.stringify(s),frozen,'forecast is observational: no target, gauge, guard or RNG mutation')
    ok(act())
    const events=Array.from(b.events.slice(mark)),loss=events.filter(e=>e.target==='player'&&e.type==='damage').reduce((n,e)=>n+e.hp,0)
    assert.equal(before-s.hp,loss)
    return {forecast,events,loss}
  }
  const evade=(events,u)=>events.filter(e=>e.type==='evade'&&e.source===u.instanceId).length
  const damage=(events,u)=>events.filter(e=>e.type==='damage'&&e.source===u.instanceId&&e.target==='player')
  const copies=events=>events.filter(e=>e.type==='mirror-born').length
  const guardState=b=>[b.phantomEvades||0,b.bookEvades||0,b.physicalBlocks||0,b.evades||0]

  // Independent review's exact Fox wave plus both isolated guards and no guard.
  // Phase 2 is charged before its real Fury rise, which changes the threat.
  for(const second of [false,true])for(const [phantom,step] of [[false,false],[false,true],[true,false],[true,true]]){
    const q=encounter(phantom,step),{s,b}=q,u=b.enemies[0]
    const t=cfg(b,u).thresholds.find(x=>second?x.id==='phase_2':x.hits>1)
    if(!second)assert.deepEqual([t.name,t.hits],['狐火·双响',2])
    charge(s,u,t)
    if(second)b.extraTurns=1
    const follow=phantom?0:G.followThreat(s,u),expected=phantom?0:G.chargeThreat(s,u,b.heat,+step)+follow
    assert.equal(follow>0,!phantom,'a charge that lands is followed by the pursuit')
    const {forecast,loss,events}=capture(q)
    assert.equal(forecast,expected);assert.equal(loss,expected)
    assert.equal(damage(events,u).length,phantom?0:t.hits+1-Number(step))
    assert.equal(evade(events,u),Number(phantom||step))
    assert.equal(copies(events),+phantom)
    assert.deepEqual(guardState(b),[0,+(phantom&&step),0,0])
    if(second){assert.equal(u.stage.form,'fury');assert(!u.stage.onRise);assert(events.findIndex(e=>e.type==='boss-rise')<events.findIndex(e=>e.charged))}
  }

  // Original independent two-charge reproduction: a genuine zone-1 pair
  // with different charge budgets, selected unit1 but settlement starts at 0.
  for(const [phantom,step,loss] of [[true,false,77],[false,true,100],[true,true,46]]){
    const q=encounter(phantom,step,'pair'),{s,b}=q,[a,z]=b.enemies
    for(const [i,u] of b.enemies.entries()){
      const t=cfg(b,u).thresholds.find(x=>x.hits===2);assert.equal(t.id,'phase_'+(i+1))
      charge(s,u,t)
    }
    G.selectEnemy(s,1)
    const {forecast,loss:actual,events}=capture(q)
    assert.deepEqual([forecast,actual,b.enemyIndex],[loss,loss,1])
    assert.deepEqual(events.filter(e=>e.charged).map(e=>e.actor),[a.instanceId,z.instanceId])
    assert.deepEqual([damage(events,a).length,damage(events,z).length,evade(events,a),evade(events,z),copies(events)],
      [phantom?0:2,phantom&&step?2:3,1,+(phantom&&step),+phantom])
    assert.deepEqual(guardState(b),[0,0,0,0])
  }

  // Use one of the Fox's actual ordinary multi-hit skills with Fury already
  // active. Guarding it prevents pursuit and effects for both legacy runs.
  for(const [phantom,step,random] of [[false,false,false],[false,true,false],[true,false,false],[true,true,false],[false,true,true]]){
    const q=encounter(phantom,step),{s,b}=q,u=b.enemies[0],c=cfg(b,u)
    if(random)s.dodge=1
    const whole=phantom||random
    const t=c.thresholds.find(x=>x.id==='phase_2');G.court.charge(u,structuredClone(t));G.court.rise(u,false)
    G.loadEnemy(s,0)
    const skill=c.randomSkills.find(x=>x.enabled!==false&&x.power>0&&x.hits>1)
    assert(skill?.hits>1)
    const key=(b.actionCount||0)+':'+G.bossPhase(s)+':'+b.armorBroken
    b.plannedIntent={key,type:skill.id,name:skill.name,mult:skill.power,phaseAttack:1,customSkill:structuredClone(skill)}
    u.atb=1000
    assert.equal(G.intent(s).customSkill.id,skill.id)
    const at=b.events.length;ok(q.act())
    const result=b.events.slice(at),finish=result.findIndex(e=>e.type==='enemy-decision')
    assert(finish>=0);const first=result.slice(0,finish)
    assert(first.some(e=>e.skillId===skill.id&&e.type==='enemy-windup'))
    const landed=damage(first,u).filter(e=>e.skillId===skill.id).length
    assert.equal(landed,whole?0:skill.hits-Number(step))
    assert.equal(evade(first,u),Number(whole||step));assert.equal(copies(first),+phantom)
    if(whole){
      assert(!first.some(e=>e.type==='monster-skill-effect'||e.type==='enemy-windup'&&e.skillId!==skill.id))
      assert.deepEqual(guardState(b),[0,+step,0,0])
    }
  }

  // Native .02 passive evade really succeeds for two of these fresh seeds.
  // Neither that roll nor the ordinary miss control may eat paid Book 一闪.
  for(const [seed,rng,total] of [[2000003,1591294997,85],[2000054,3184915616,99],[2000079,4218747329,97]]){
    const {s,b,seek,play}=encounter(false,false,'fox',seed,true),u=b.enemies[0]
    seek('isshin')
    b.refined=2;b.bookGauge=25;u.atb=1000
    const skill=cfg(b,u).randomSkills.find(x=>x.id==='minor_combo')
    assert.deepEqual([skill.name,skill.hits],['狐火连袭',2])
    const key=(b.actionCount||0)+':'+G.bossPhase(s)+':'+b.armorBroken
    b.plannedIntent={key,type:skill.id,name:skill.name,mult:skill.power,phaseAttack:1,customSkill:structuredClone(skill)}
    assert.equal(G.intent(s).customSkill.id,skill.id)
    assert.deepEqual([s.rng,s.dodge,s.hp,b.bookGauge,b.refined],[rng,.02,220,25,2])
    const at=b.events.length;play('isshin')
    const events=b.events.slice(at),dec=events.findIndex(e=>e.type==='enemy-decision')
    assert(dec>=0);const first=events.slice(0,dec)
    assert.deepEqual([evade(first,u),damage(first,u).length,s.hp,b.turn,b.bookGauge,b.refined],[2,0,220,2,50,0])
    assert.equal(first.filter(e=>e.type==='card-start'&&e.id==='katana_isshin'&&e.name==='一闪反击').length,2)
    assert.equal(first.filter(e=>e.type==='damage'&&e.target===u.instanceId&&e.skillOrigin==='katana_isshin').reduce((n,e)=>n+e.hp,0),total)
  }

  // Physical, phantom, and normal legacy evasion use their old priorities.
  // Drive one real physical boss charge, keeping unused effects for next turn.
  const cards=G.getContent().cards
  const boss=Object.values(G.getContent().monsters).find(d=>d.bossRules&&d.thresholds.some(t=>G.katana.physical(t.element)&&t.hits>1))
  assert(boss)
  for(const step of [0,1])for(const guard of ['physicalBlocks','phantomEvades','evades','wingGuard','isshin']){
    const s=battle('katana',398,1,{type:'战斗',monsters:[boss.id]}),b=s.battle,u=b.enemies[0]
    s.maxhp=s.hp=1000;s.dodge=s.block=0;b.heat=55;b.extraTurns=1;b.bookEvades=step
    if(guard==='physicalBlocks'){b.phantomEvades=1;b.evades=1}
    if(guard==='phantomEvades')b.evades=1
    const thin=Object.values(cards).find(d=>d.family==='daggers'&&d.move?.metric==='dodge')
    assert(thin)
    if(['wingGuard','isshin'].includes(guard))b[guard]={card:thin,mult:1,hits:1,boost:0}
    else b[guard]=1
    charge(s,u,cfg(b,u).thresholds.find(t=>G.katana.physical(t.element)&&t.hits>1))
    const {forecast,loss,events}=capture({s,b,act:()=>G.endTurn(s)})
    assert.deepEqual([forecast,loss,b.bookEvades],[0,0,step],guard)
    assert(!b[guard],guard)
    assert.equal(b.evades||0,guard==='physicalBlocks'||guard==='phantomEvades'?1:0,guard)
    assert.equal(copies(events),guard==='phantomEvades'?1:0,guard)
    assert.equal(events.filter(e=>e.type==='parry'&&e.physical).length,guard==='physicalBlocks'?1:0,guard)
    if(['wingGuard','isshin'].includes(guard))
      assert.equal(events.filter(e=>e.type==='card-start'&&e.id===thin.id&&e.name.endsWith('反击')).length,1,guard)
  }
  // A live Book 一闪 is never interpreted as a legacy stance. If a carried
  // wing takes the full charge it may react once, without paying refinement.
  for(const wing of [false,true]){
    const q=encounter(false,false),{s,b}=q,u=b.enemies[0]
    const thin=Object.values(cards).find(d=>d.family==='daggers'&&d.move?.metric==='dodge'),one=cards.katana_isshin
    if(wing)b.wingGuard={card:thin,mult:1,hits:1,boost:0}
    b.isshin={book:true,firstAction:true,card:one,mult:2.35};b.refined=2;b.bookGauge=25;b.extraTurns=1
    charge(s,u,cfg(b,u).thresholds.find(x=>x.hits===2))
    const {forecast,loss,events}=capture(q)
    assert.deepEqual([forecast,loss],[0,0])
    assert.equal(evade(events,u),wing?1:3,'the pursuit is dodged like the two hits before it')
    assert.equal(events.filter(e=>e.type==='card-start'&&e.id===one.id&&e.name.endsWith('反击')).length,wing?0:2)
    assert.equal(events.filter(e=>e.type==='card-start'&&e.id===thin.id&&e.name.endsWith('反击')).length,wing?1:0)
  }
  console.log('Book/legacy guard precedence: actual Fox charges, Fury and normal multi-hit, two-target forecast order/non-mutation, physical/phantom/wing/stance parity and native .02 active 一闪 passed.')
}
