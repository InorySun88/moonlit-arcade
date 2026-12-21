import assert from 'node:assert/strict'

export function checkSun({G,battle,disciplines,verifyPiles,forecast,player,practice}){
  const A=G.arsenal,{cards}=G.getContent(),school=disciplines.twilight.cards
  const [dawn,offering,eclipse,sea,fence,sunwheel,blade,obsidian,chilian,sunStrike]=school
  const double=disciplines.swarm.cards.at(-1),tooth=disciplines.sleight.cards[0]
  assert.deepEqual(Array.from(school,id=>cards[id].name),['双曙','祭晨','裂昼','日海','金篱','曦轮','反刃','曜石','日影·赤练','蓄阳'])
  function setup(ids,heat=0,heatUsed=0,sun=0,moon=0){
    const s=battle('twilight',71,2,null,s=>{
      for(const id of new Set(ids))while(s.loadouts.daggers.filter(c=>c===id).length<ids.filter(c=>c===id).length)s.loadouts.daggers.push(id)
    }),b=s.battle
    s.hp=s.maxhp=1000;s.atk=100;s.crit=0
    Object.assign(b,{heat,heatUsed,sun,moon,sunTurn:sun===100?b.turn:null,moonTurn:moon===100?b.turn:null})
    b.draw.push(...b.hand.splice(0))
    const hand=ids.map(id=>A.seek(s,d=>d.origin===id))
    assert(hand.every(Boolean))
    return {s,b,hand}
  }
  const balance=b=>[b.heat,b.heatUsed,b.sun,b.moon]
  function cast(s,uid,choice){
    const b=s.battle,i=b.hand.indexOf(uid),d=G.definition(s,uid),from=b.events.length
    assert(i>=0,uid)
    assert.equal(G.cardReason(s,i),'',d.name)
    const fullSea=d.move?.sea&&G.combos.sunlit(b)&&b.sunAttack?.percent===100&&b.sunAttack.until>=b.turn
    const p=G.combos.plan(s,d,i,choice)
    assert(!p.invalid,p.invalid)
    assert(forecast(b,d,p))
    const result=G.dispatch(s,{type:'play',index:i,choice})
    assert(result.ok,d.name+' '+result.reason)
    if(!d.link)assert.deepEqual(balance(b),balance(p),d.name)
    assert.equal(b.heatCap,p.heatCap)
    const hits=Array.from(b.events.slice(from)).filter(e=>e.type==='damage'&&e.skillId===uid&&!e.shadow)
    if(d.move?.power){
      assert.equal(hits.length,p.hits*(p.targetMode==='all'?2:1),d.name)
      for(const h of hits){
        const share=d.move.sea&&!fullSea&&h.hit>1?.25:1
        assert(Math.abs(h.raw-G.actorAtk(s)*p.power/100*share)<1e-6,d.name)
      }
    }
    return {p,hits}
  }
  {
    const {s,b,hand:[first,next,stone,end]}=setup([dawn,dawn,obsidian,sea])
    assert.equal(cast(s,first).hits.length,2)
    assert.deepEqual(balance(b),[25,0,50,0])
    assert.equal(cast(s,next).hits.length,1)
    assert.deepEqual(balance(b),[50,0,75,0])
    cast(s,stone)
    assert.deepEqual(balance(b),[50,25,100,0])
    const {p}=cast(s,end)
    assert.deepEqual([p.base,p.hits,b.lastBase,b.strikes,b.heatCap],[220,23,1430,4,100])
    assert.deepEqual(balance(b),[500,25,100,0])
    assert(G.combos.sunlit(b))
    assert(b.enemies.every(e=>e.airborne))
    assert.match(G.combos.reason(s,cards[obsidian]),/500/)
    verifyPiles(s)
  }
  for(const [h,u,n,base,hits,end,used,left] of [
    [100,0,100,220,20,500,0,100],[40,20,80,90,24,500,40,100],
    [500,491,80,90,1,500,500,100],[51,10,75,90,3,51,51,95]
  ]){
    const {s,b,hand:[id]}=setup([sea],h,u,n,100)
    const {p}=cast(s,id)
    assert.deepEqual([p.base,p.hits,...balance(b)],[base,hits,end,used,left,100])
    if(n===80)assert.deepEqual(balance(p.channel.frames[1]),[h,used,100,100])
  }
  // Both conditions are payoffs for player setup, not for gauge gained by this card.
  for(const [gauge,stored,expires,base,full] of [
    [100,100,0,280,true],[100,99,1,220,false],
    [100,100,-1,220,false],[80,100,1,90,false]
  ]){
    const {s,b,hand:[id]}=setup([sea],400,0,gauge)
    b.sunAttack={percent:stored,until:b.turn+expires}
    const {p}=cast(s,id)
    assert.deepEqual([p.base,p.channel.full,b.heat,b.sun],[base,full,500,100])
    assert.equal(b.lastBase,base*(1+(p.hits-1)*(full?1:.25)))
  }
  for(const n of [74,75]){
    const {s,b,hand:[id]}=setup([eclipse],50,20,n,40)
    s.hp=200
    const {p}=cast(s,id)
    assert.deepEqual([p.base,b.enemies.filter(e=>e.airborne).length,s.hp,...balance(b)],n===75?
      [150,2,200,50,45,100,40]:[100,1,200,50,45,99,40])
  }
  for(const h of [74,75]){
    const {s,b,hand:[stone,id]}=setup([obsidian,dawn],h,30,100,100)
    cast(s,stone)
    assert.deepEqual(balance(b),[h+50,30,100,100])
    cast(s,id)
    assert.deepEqual(balance(b),[h+25,30,100,100])
    assert.equal(G.combos.overheated(b),h===75)
  }
  {
    const {s,b,hand:[id]}=setup([dawn])
    s.souls.gray.gray_blood=1;s.graySlots=['gray_blood']
    cast(s,id)
    assert.deepEqual(balance(b),[22,0,50,0]) // Charge uses the printed cost.
  }
  {
    const {s,b,hand:[id]}=setup([chilian],60,50,50,80)
    const {p,hits}=cast(s,id)
    assert.deepEqual(p.channel.frames.slice(1).map(balance),[
      [70,50,40,90],[80,50,30,100],[60,40,20,100],[40,30,10,100],[20,20,0,100]])
    assert.deepEqual([p.base,hits.length,b.lastBase,b.strikes],[60,5,300,1])
    assert(hits.every(h=>h.target===b.enemies[0].instanceId))
    assert(G.combos.reason(s,cards[chilian]))
  }
  for(const [n,hits,heat,used] of [[7,1,43,0],[25,3,5,0],[100,10,0,0]]){
    const {s,b,hand:[id]}=setup([chilian],60,4,n,100)
    assert.equal(cast(s,id).hits.length,hits)
    assert.deepEqual(balance(b),[heat,used,0,100])
  }
  assert.match(cards[obsidian].desc,/本次每新产生1个百分点过热/)
  for(const [heat,cap,sun,after,gain] of [
    [50,100,100,100,0], [75,100,100,125,25], [120,100,100,170,50],
    [120,200,100,170,0], [190,200,100,240,40], [480,400,100,500,20],
    [75,100,75,75,0]
  ]){
    const {s,b,hand:[stone]}=setup([obsidian],heat,0,sun)
    b.heatCap=cap
    const {p}=cast(s,stone)
    assert.deepEqual([p.heat,p.attackGain||0,b.obsidian,G.actorAtk(s)],[after,gain,gain,100+gain])
    if(sun===75)assert(G.combos.sunlit(b),'This card can charge 烈日 but cannot retroactively gain 曜石')
    if(after===500&&sun===100)assert.match(G.combos.reason(s,cards[obsidian]),/500/)
  }
  {
    const {s,b,hand:[first,second,third]}=setup([obsidian,obsidian,obsidian],75,0,100)
    cast(s,first)
    assert.equal(G.actorAtk(s),125)
    cast(s,second)
    assert.deepEqual([b.heat,b.obsidian,G.actorAtk(s)],[175,50,150],'A second 曜石 replaces +25% with +50%, not +75%')
    b.heat=480
    cast(s,third)
    assert.deepEqual([b.heat,b.obsidian,G.actorAtk(s)],[500,20,120],'A weaker refreshed 曜石 replaces the previous value too')
  }
  for(const h of [100,480]){
    const {s,b,hand:[stone,counter]}=setup([obsidian,blade],h,50,100,100)
    for(const e of b.enemies){
      const data=b.monsterData[e.monsterId]
      ;(data.demoStats||data).randomSkills=[{id:'attack',name:'试招',power:1,hits:3}]
      e.atb=1000;delete e.plannedIntent
    }
    b.atb=1000;delete b.plannedIntent
    cast(s,stone)
    const heat=h===100?150:500,atk=h===100?150:120
    assert.deepEqual([...balance(b),G.actorAtk(s)],[heat,50,100,100,atk])
    if(heat===500)for(const id of [sea,eclipse,obsidian])assert.match(G.combos.reason(s,cards[id]),/500/)
    const {p,hits}=cast(s,counter)
    assert.equal(p.returnPower,heat)
    assert(p.forceCrit&&hits.length===2&&hits.every(e=>e.critical&&e.raw===atk*heat/100))
    assert(b.events.some(e=>e.type==='parry'))
    assert.deepEqual([...balance(b),b.turn,b.obsidian,G.actorAtk(s)],[0,0,0,100,2,0,100])
  }
  for(const [n,shield,end,hp] of [[80,50,100,500],[100,50,100,700],[20,50,70,200],[80,1000,100,1000]]){
    const {s,b,hand:[id]}=setup([fence],150,35,n,40)
    s.hp=200
    assert.match(G.cardReason(s,0),/护盾/)
    b.physicalBlocks=2
    b.block=shield
    cast(s,id)
    assert.deepEqual([...balance(b),b.block,b.physicalBlocks,s.hp],[150,35,end,40,0,2,hp])
    assert(G.combos.reason(s,cards[fence]))
  }
  {
    const {s,b,hand:[id]}=setup([fence],0,0,100)
    b.sunTurn=null;b.block=25;s.hp=200
    cast(s,id)
    assert.equal(s.hp,450)
    assert(!G.combos.sunlit(b),'A pure heal cannot refresh an expired full gauge')
  }
  {
    const {s,b,hand:[id]}=setup([fence],30,2,0,0)
    s.atk=150;b.block=50
    cast(s,id)
    assert.deepEqual([...balance(b),b.block],[30,2,33,0,0])
  }
  {
    const {s,b,hand:[offer,first,second]}=setup([offering,obsidian,obsidian])
    for(const path of [[offer],[first,second],['missing'],[]])assert(!G.playCard(s,0,path).ok)
    assert.deepEqual([...b.hand],[offer,first,second])
    cast(s,offer,[second])
    assert.deepEqual(Object.keys(b.dawnFees),[second])
    assert(G.cardReason(s,b.hand.indexOf(first)))
    cast(s,second)
    assert.deepEqual(balance(b),[25,0,25,0])
    assert(A.seek(s,d=>d.id===second,{recover:true}))
    cast(s,second)
    assert.deepEqual(balance(b),[25,25,50,0])
    verifyPiles(s)
  }
  for(const [h,u,n,m,hits,end] of [[0,0,0,0,5,100],[75,30,100,100,3,30],[50,50,100,100,1,50]]){
    const {s,b,hand:[offer,id]}=setup([offering,sea],h,u,n,m)
    cast(s,offer) // No UID supplied by the automatic player.
    assert.deepEqual(balance(b),[h,u,n,m])
    const {p}=cast(s,id)
    assert(p.price.changed)
    assert.deepEqual([p.hits,...balance(b)],[hits,end,u,n?100:20,m])
  }
  {
    const {s,b,hand:[offer,id]}=setup([offering,dawn])
    cast(s,offer,id)
    assert(b.discard.includes(id)&&b.spent.includes(id))
    assert.deepEqual(balance(b),[0,0,25,0])
    verifyPiles(s)
  }
  for(const [sun,moon,heat,mode,count,crit,after] of [
    [0,0,0,'heat',3,false,25],[75,0,0,'heat',3,false,100],[100,0,20,'heat',5,true,100],[100,100,40,'cool',5,true,100]
  ]){
    const {s,b,hand:[id]}=setup([sunwheel],heat,0,sun,moon)
    const {p,hits}=cast(s,id)
    assert.deepEqual([p.base,p.price.amount,p.price.mode,hits.length,hits.every(h=>h.critical),b.sun],[35,25,mode,count,crit,after])
    assert.equal(b.heat,mode==='cool'?heat-25:heat+25)
  }
  for(const [id,key] of [[dawn,'sun'],[tooth,'moon']]){
    const {s,b,hand:[a,z,starter]}=setup([double,double,id])
    cast(s,a)
    cast(s,z)
    assert(b.shadowDouble)
    const {p}=cast(s,starter)
    assert(p.consumeDouble)
    assert(!b.shadowDouble)
    assert.equal(b[key],100)
    assert(key==='sun'?G.combos.sunlit(b):G.combos.moonlit(b))
  }
  {
    const {s,b,hand:[a,stone]}=setup([double,obsidian],475,0,100)
    // Arming from lower heat is required; test that the orphaned full-slot gain never doubles the overflow.
    b.heat=25
    cast(s,a)
    b.heat=75
    cast(s,stone)
    assert.equal(b.obsidian,25)
    assert(!b.shadowDouble)
  }
  {
    const {s,b,hand:[starter,second]}=setup([tooth,tooth],0,0,0,100)
    b.moonTurn=null
    const {p}=cast(s,starter)
    assert.equal(p.price.mode,'heat')
    assert(G.combos.moonlit(b))
    assert.equal(cast(s,second).p.price.mode,'cool')
  }
  {
    const {s,b,hand:[a,stone,buff]}=setup([double,obsidian,sunStrike],0,0,100)
    cast(s,a)
    b.heat=500
    // The gain forecast at 500 would not authorize a blocked cast or consume the pending charge.
    assert.match(G.cardReason(s,b.hand.indexOf(stone)),/500/)
    assert(b.shadowDouble)
    b.heat=50
    cast(s,buff)
    assert(b.shadowDouble)
    assert.equal(b.sun,0)
    assert(G.endTurn(s).ok)
    assert(!b.shadowDouble)
  }
  {
    const {s,b,hand:[buff,stone,buff2,wheel]}=setup([sunStrike,obsidian,sunStrike,sunwheel],30,0,70)
    cast(s,buff)
    assert.deepEqual([b.sun,G.actorAtk(s)],[0,170])
    // A +49 turn-only gain and +70 stored boost are additive.
    Object.assign(b,{heat:99,sun:100,sunTurn:b.turn})
    cast(s,stone)
    assert.equal(b.obsidian,49)
    assert.equal(G.actorAtk(s),219)
    assert(G.endTurn(s).ok)
    assert.deepEqual([b.sun,G.combos.sunlit(b),b.obsidian,G.actorAtk(s)],[100,false,0,170])
    assert(b.hand.includes(wheel)||A.seek(s,d=>d.id===wheel,{recover:true}))
    assert.equal(cast(s,wheel).hits.length,3)
    assert(G.combos.sunlit(b),'A native, positive charge relights an expired full gauge after paying its cost')
    assert(G.endTurn(s).ok)
    assert.equal(G.actorAtk(s),170)
    assert(G.endTurn(s).ok)
    assert.equal(G.actorAtk(s),100)
    assert(b.hand.includes(buff2)||A.seek(s,d=>d.id===buff2,{recover:true}))
    cast(s,buff2)
    assert.deepEqual([b.sun,G.actorAtk(s)],[0,200])
  }
  {
    const {s,b,hand:[stored,amp]}=setup([sunStrike,double],0,0,70)
    cast(s,stored)
    const [firstTurn,originalEnemyAction]=[b.turn,G.katana.enemyAction]
    const observed=[]
    G.katana.enemyAction=(state,act)=>{
      if(state===s)observed.push([b.turn,b.sun,b.moon,G.combos.sunlit(b),G.combos.moonlit(b),b.shadowDouble,G.actorAtk(s),b.block])
      return originalEnemyAction(state,act)
    }
    try{
      for(let i=0;i<3;i++){
        b.sun=b.moon=100;b.sunTurn=b.moonTurn=b.turn
        if(!i)cast(s,amp);else b.shadowDouble=true
        assert(G.combos.sunlit(b)&&G.combos.moonlit(b)&&b.shadowDouble)
        assert.equal(G.actorAtk(s),170)
        b.block=0
        if(i===2){
          // The last player-owned turn_end effect must still benefit from 蓄阳.
          s.souls.gray.gray_blood=1;s.graySlots=['gray_blood']
          b.cardData.gray_blood={id:'gray_blood',kind:'gray',triggers:[{on:'turn_end',effects:[{op:'shield',ratio:1}]}]}
        }
        const at=observed.length
        b.heat=25;b.atb=b.enemies[b.enemyIndex].atb=1000
        assert(G.dispatch(s,{type:'endTurn'}).ok)
        assert(observed.length>at,'An actual enemy action must have occurred before the next turn')
        assert.deepEqual(observed[at],[firstTurn+i,100,100,false,false,false,i===2?100:170,i===2?170:0])
        assert.equal(b.turn,firstTurn+i+1)
        assert.equal(G.actorAtk(s),i===2?100:170)
      }
    }finally{G.katana.enemyAction=originalEnemyAction}
  }
  {
    const {s,b,hand:[stored,amp,starter,wheel]}=setup([sunStrike,double,dawn,sunwheel],0,0,100)
    cast(s,stored)
    assert(!G.combos.sunlit(b)&&!b.sun)
    cast(s,amp)
    cast(s,starter)
    assert(G.combos.sunlit(b)&&b.sun===100)
    assert.equal(cast(s,wheel).hits.length,5)
  }
  {
    const {s,b,hand:[id]}=setup([chilian],10,0,7,100)
    b.moonTurn=null
    cast(s,id)
    assert.equal(b.moon,100)
    assert(!G.combos.moonlit(b),'Overflow from another gauge cannot relight a full expired gauge')
  }
  {
    const {s,b,hand:[buff,next,wheel]}=setup([sunStrike,sunStrike,sunwheel],0,0,75,100)
    cast(s,buff)
    cast(s,wheel)
    assert.equal(b.sun,25)
    cast(s,next)
    assert.equal(G.actorAtk(s),125,'Same-name buff replaces rather than stacks')
    assert(G.endTurn(s).ok)
    assert.equal(b.moon,100)
    assert(!G.combos.moonlit(b))
  }
  for(const link of ['link_weapon_greatsword','link_style_forge']){
    const {s,b,hand:[id]}=setup([link],74,30,100,100)
    cast(s,id)
    const used=cards[link].link.keep?30:0
    assert.deepEqual([...balance(b),b.heatCap],[74,used,0,0,200])
    const aid=b.hand.find(k=>G.definition(s,k).move?.use)
    const amount=G.definition(s,aid).move.use
    cast(s,aid)
    assert.deepEqual(balance(b),[74,used+amount,0,0])
    const attack=b.hand.find(k=>A.starter(G.definition(s,k)))
    cast(s,attack)
    assert.deepEqual(balance(b),[74+G.definition(s,attack).move.heat,used+amount,0,0])
    assert(G.combos.sunlit(b)&&G.combos.moonlit(b))
    assert(G.endTurn(s).ok)
    assert.deepEqual(balance(b),[0,0,0,0])
    assert(!G.combos.sunlit(b)&&!G.combos.moonlit(b))
    verifyPiles(s)
  }
  {
    const {s,b,hand:[first,next]}=setup([dawn,dawn])
    G.mirror.summon(s)
    cast(s,first);cast(s,next)
    assert(b.events.some(e=>e.type==='damage'&&e.shadow))
    assert.deepEqual(balance(b),[50,0,75,0])
  }
  {
    const s=battle('twilight',2,1,null,s=>s.loadouts.daggers=[...s.loadouts.daggers.filter(id=>id!==dawn&&id!==sunwheel),eclipse,sea])
    const b=s.battle
    const open=b.hand.find(id=>G.definition(s,id).move?.offering)||A.seek(s,d=>d.origin===offering)
    assert(open&&G.playCard(s,b.hand.indexOf(open)).ok)
    assert(b.hand.some((id,i)=>G.definition(s,id).move?.power&&!G.cardReason(s,i)))
    verifyPiles(s)
  }
  {
    const s=battle('coil'),b=s.battle
    b.moon=100;b.moonTurn=b.turn
    b.draw.push(...b.hand.splice(0))
    for(const id of disciplines.coil.cards.slice(0,2))assert(A.seek(s,d=>d.origin===id))
    b.cadence=[{k:'coil',name:disciplines.coil.cards[1],n:1}]
    for(const id of b.hand)b.played[G.katana.origin(s,id)]=true
    assert.equal(G.cardReason(s,0),'')
    assert.equal(G.combos.plan(s,G.definition(s,b.hand[0])).price.mode,'heat','寒月 cannot make another weapon’s 回环 free')
  }
  {
    const {s,b,hand:[id,offer,stone]}=setup([dawn,offering,obsidian],30,10)
    delete b.sun;delete b.moon;delete b.sunTurn;delete b.moonTurn;delete b.dawnFees
    b.phase=-1;b.cadence=[{k:'twilight'}]
    b.cardData[id]={...b.cardData[id],name:'旧牌',move:{school:'twilight',phase:1}}
    const loaded=G.migrate(JSON.parse(JSON.stringify(s))),active=loaded.battle
    assert.deepEqual(balance(active),[30,10,0,0])
    assert.equal(G.definition(loaded,id).name,'双曙')
    assert(!('phase' in active)&&!active.cadence.length)
    assert.deepEqual([...active.hand],[id,offer,stone])
    cast(loaded,offer,stone)
    const restored=G.migrate(JSON.parse(JSON.stringify(loaded)))
    assert(restored.battle.dawnFees[stone])
    assert(G.endTurn(restored).ok)
    assert(!restored.battle.dawnFees[stone])
    verifyPiles(restored)
  }
  {
    const {s,b,hand:[id]}=setup([sunwheel],0,0,100,100)
    delete b.sunTurn;delete b.moonTurn
    b.cardData[id]={...b.cardData[id],name:'急火令',move:{school:'twilight',edict:true}}
    const loaded=G.migrate(JSON.parse(JSON.stringify(s))),active=loaded.battle
    assert(active.hand.includes(id))
    assert(loaded.loadouts.daggers.includes(sunwheel))
    assert.equal(G.definition(loaded,id).name,'曦轮')
    assert(G.combos.sunlit(active)&&G.combos.moonlit(active))
    assert(G.endTurn(loaded).ok)
    const saved=G.migrate(JSON.parse(JSON.stringify(loaded)))
    assert(!G.combos.sunlit(saved.battle)&&!G.combos.moonlit(saved.battle))
    assert.deepEqual([saved.battle.sun,saved.battle.moon],[100,100])
    verifyPiles(saved)
  }
  {
    const saved=JSON.stringify(player),p=practice(player,'daggers')
    p.choose('twilight')
    for(const index of [0,0,7,3])assert(p.dispatch({type:'play',index}).ok)
    const b=p.state.battle
    assert.deepEqual([b.heat,b.sun,G.combos.sunlit(b)],[500,100,true])
    assert(p.dispatch({type:'endTurn'}).ok)
    assert.deepEqual([b.heat,b.sun,G.combos.sunlit(b)],[0,100,false])
    p.choose('swarm')
    assert(G.combos.sunlit(p.state.battle)&&G.combos.moonlit(p.state.battle))
    assert(p.dispatch({type:'endTurn'}).ok)
    assert(G.combos.sunlit(p.state.battle)&&G.combos.moonlit(p.state.battle),'fixed-hand demonstration restores its explicit setup')
    p.deal(false)
    assert.deepEqual([p.state.battle.sun,p.state.battle.moon],[0,0],'trial is not the seeded demonstration')
    assert.equal(JSON.stringify(player),saved)
  }
  console.log('日影10张：裂昼、日海、金篱、曦轮、绯蝶映轮联动、蓄阳、双影到期及旧卡迁移通过')
}
