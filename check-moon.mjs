import assert from 'node:assert/strict'

export function checkMoon({G,battle,disciplines,verifyPiles,forecast,pendingCharge}){
  const A=G.arsenal,{cards}=G.getContent(),school=disciplines.sleight.cards
  const [tooth,gate,flood,surge,counter,tide,sleeve,eclipse,dusk,drop]=school
  const [dawn,offer,sunEclipse,,,,,stone,chilian]=disciplines.twilight.cards
  assert.deepEqual(Array.from(school,id=>cards[id].name),['月牙','月门','破闸','月涌','反弦','闻潮','盈袖','月蚀','祭暮','月影·一滴'])
  const balance=b=>[b.heat,b.heatUsed,b.sun,b.moon]
  function setup(ids,heat=0,heatUsed=0,sun=0,moon=0,draw=[]){
    const s=battle('sleight',71,2,null,s=>{
      for(const id of [...ids,...draw])if(!s.loadouts.daggers.includes(id))s.loadouts.daggers.push(id)
    }),b=s.battle
    s.hp=s.maxhp=2000;s.atk=100;s.crit=s.dodge=0
    Object.assign(b,{heat,heatUsed,sun,moon,sunTurn:sun===100?b.turn:null,moonTurn:moon===100?b.turn:null})
    b.draw.push(...b.hand.splice(0))
    const hand=ids.map(id=>A.seek(s,d=>d.origin===id))
    const next=draw.map(id=>A.seek(s,d=>d.origin===id))
    assert([...hand,...next].every(Boolean))
    b.draw.push(...b.hand.splice(hand.length).reverse())
    function cast(uid,choice){
      const i=b.hand.indexOf(uid),d=G.definition(s,uid),from=b.events.length
      assert(i>=0,uid)
      assert.equal(G.cardReason(s,i),'',d.name)
      const p=G.combos.plan(s,d,i,choice)
      assert(!p.invalid,p.invalid)
      assert(forecast(b,d,p))
      const result=G.dispatch(s,{type:'play',index:i,choice})
      assert(result.ok,d.name+' '+result.reason)
      if(!d.move.sleeve)assert.deepEqual(balance(b),balance(p),d.name)
      assert.equal(b.heatCap,p.heatCap,d.name)
      const events=Array.from(b.events.slice(from)),hits=events.filter(e=>e.type==='damage'&&e.skillId===uid)
      if(d.move.power)assert.equal(hits.length,p.hits*(p.targetMode==='all'?2:1),d.name)
      verifyPiles(s)
      return {p,hits,events,result}
    }
    return {s,b,hand,next,cast}
  }
  {
    const {b,hand:[a,f,u,t],cast}=setup([tooth,flood,surge,tide])
    assert.equal(cast(a).hits.length,2)
    assert.deepEqual(balance(b),[25,0,0,50])
    assert.equal(cast(f).hits.length,1)
    assert.deepEqual(balance(b),[25,20,0,70])
    assert.deepEqual(cast(u).p.channel.powers,[80,40])
    assert.deepEqual(balance(b),[45,0,0,100])
    assert.equal(cast(t).hits.length,12)
    assert.deepEqual(balance(b),[45,40,0,100])
  }
  for(const [moon,hits,left,end] of [[0,4,0,50],[50,4,0,100],[70,2,40,100],[80,1,60,100],[100,1,60,100]]){
    const {b,hand:[id],cast}=setup([surge],70,60,0,moon)
    assert.equal(cast(id).hits.length,hits)
    assert.deepEqual(balance(b),[moon===100?60:90,left,0,end])
    assert.equal(b.lastBase,80+(hits-1)*40)
  }
  {
    const {b,hand:[id],cast}=setup([flood],60,10,0,80)
    const {hits,p}=cast(id)
    assert.deepEqual(hits.map(h=>h.raw/hits[0].raw),[1,.25,.25])
    assert.deepEqual(p.channel.frames.map(f=>f.heatUsed),[10,30,50,60])
    assert.deepEqual([b.lastBase,...balance(b)],[157.5,60,60,0,100])
  }
  {
    const {b,hand:[id],cast}=setup([flood],451,20,100,90)
    assert.equal(cast(id).hits.length,3)
    assert.deepEqual(balance(b),[500,20,100,100])
  }
  for(const [heat,used,sun,moon,end,reserved] of [[100,75,0,85,115,100],[75,0,100,100,115,0],[480,0,100,100,500,0],[500,0,100,100,500,0]]){
    const {b,hand:[id],cast}=setup([tide],heat,used,sun,moon)
    const {p,hits}=cast(id)
    assert.deepEqual(p.channel.powers,[65,25,25,25,25,25])
    assert.deepEqual(balance(b),[end,reserved,sun,100])
    assert.equal(b.lastBase,190)
    for(const e of b.enemies){
      assert(e.airborne)
      assert.deepEqual(hits.filter(h=>h.target===e.instanceId).map(h=>Math.round(h.raw*65/hits[0].raw)),p.channel.powers)
    }
  }
  for(const [sun,moon,heat,used,expected,end] of [
    [80,50,60,20,[60,60,120,120,120],[90,40,100,0]],
    [95,25,60,20,[90,120,90],[80,30,100,0]],
    [100,100,495,35,Array(10).fill(120),[500,35,100,0]],
    [10,35,15,0,[60,60,60,60],[40,15,45,0]]
  ]){
    const {b,hand:[id],cast}=setup([drop],heat,used,sun,moon)
    const {hits,p}=cast(id)
    assert.deepEqual(p.channel.powers,expected)
    assert.deepEqual(hits.map(h=>Math.round(h.raw/(heat>=50?1.2:1))),expected)
    assert.equal(b.lastBase,expected.reduce((a,n)=>a+n))
    assert.deepEqual(balance(b),end)
  }
  {
    const {s,b,hand:[first,second],cast}=setup([gate,gate],0,0,0,50)
    cast(first)
    assert.equal(b.block,50)
    cast(second)
    assert.deepEqual([b.physicalBlocks,b.block],[1,50])
    for(const [i,foe] of b.enemies.entries()){
      foe.violet=100
      foe.stage={element:i?'physical':'fire',hits:3,power:1,buff:{}}
    }
    assert.equal(pendingCharge(s),G.chargeThreat(s,b.enemies[0]))
    let hits=0
    const attack=element=>G.katana.enemyAttack(s,b.enemies[0].instanceId,()=>hits++,element)
    assert(!attack('fire')&&attack('physical')&&!attack('physical'))
    assert.deepEqual([hits,b.physicalBlocks,b.block,b.turn],[2,0,50,1])
  }
  for(const discard of [false,true]){
    const {s,b,hand:[a,t,f],cast}=setup([dusk,gate,flood],50,10,100,75)
    assert(!G.playCard(s,0,[a]).ok)
    cast(a,[discard?f:t])
    if(discard){
      assert(b.spent.includes(f)&&b.discard.includes(f))
      assert.equal(b.moon,100)
    }else assert.equal(b.dawnFees[t],'vent')
    cast(t)
    assert(!b.dawnFees[t])
    assert.deepEqual([b.physicalBlocks,...balance(b)],[1,discard?25:75,10,100,100])
  }
  {
    const {b,hand:[a,id],cast}=setup([dusk,chilian],60,10,30,0)
    cast(a,[id])
    cast(id)
    assert.deepEqual(balance(b),[60,40,0,30])
  }
  {
    const {b,hand:[a,id],cast}=setup([offer,drop],80,0,40,30)
    cast(a,[id])
    cast(id)
    assert.deepEqual(balance(b),[100,0,70,0])
  }
  {
    const {b,hand:[a,id],cast}=setup([offer,flood],20,0,80,0)
    cast(a,[id])
    cast(id)
    assert.deepEqual(balance(b),[40,0,80,20])
  }
  function nextAttack(b){
    for(const e of b.enemies){
      const data=b.monsterData[e.monsterId]
      ;(data.demoStats||data).randomSkills=[{id:'attack',name:'试招',power:1,hits:3}]
      e.atb=1000
      delete e.plannedIntent
    }
    b.atb=1000;delete b.plannedIntent
  }
  for(const moon of [70,100]){
    const {s,b,hand:[id],cast}=setup([counter],150,30,100,moon)
    nextAttack(b)
    const {events,result}=cast(id)
    assert(result.forcedTurn&&events.some(e=>e.type==='parry'))
    assert.equal(events.filter(e=>e.type==='damage'&&e.skillId===id&&e.raw===100).length,2)
    assert.deepEqual([...balance(b),b.turn,b.heatCap,b.comboHits],[0,0,100,0,2,100+moon,2])
    if(moon===70){
      for(const family of ['greatsword','hammer','spear','katana']){
        G.effect(s,{op:'generate',id:'link_weapon_'+family})
        assert(G.playCard(s,b.hand.length-1).ok)
        verifyPiles(s)
      }
      assert.deepEqual([b.heatCap,b.moonCap],[500,0])
    }
    assert(G.endTurn(s).ok)
    assert.deepEqual([...balance(b),b.heatCap],[0,0,moon===70?0:100,0,100])
  }
  {
    const {s,b}=setup([],25,10,40,70)
    assert(G.endTurn(s).ok)
    assert.deepEqual(balance(b),[0,0,40,70])
  }
  {
    const {b,hand:[a,t],cast}=setup([tide,eclipse],50,0,40,60)
    cast(a)
    const [foe,other]=b.enemies
    foe.oboroMarks=5
    const {p,hits:[hit]}=cast(t)
    assert.deepEqual([p.base,hit.slamDamage,hit.detonated,b.comboHits,...balance(b)],[500,7500,5,3,75,15,100,0])
    assert(!foe.airborne&&!foe.oboroMarks&&other.airborne)
  }
  {
    const {b,hand:[a,t],cast}=setup([sunEclipse,eclipse],80,0,75,40)
    cast(a)
    assert.deepEqual(balance(b),[80,25,100,40])
    const {hits:[hit]}=cast(t)
    assert.deepEqual([hit.slamDamage,...balance(b)],[5000,100,25,100,0])
  }
  {
    const {s,b,hand:[a,t],cast}=setup([eclipse,eclipse],25,0,100,100)
    const foe=b.enemies[0]
    assert(cast(a).hits[0].launch&&foe.airborne)
    assert.deepEqual(balance(b),[0,0,100,100])
    foe.kind=b.kind='normal'
    foe.maxhp=b.maxhp=2000
    foe.hp=b.hp=2000
    foe.oboroMarks=5;foe.exposed=50;foe.shattered=true
    s.crit=1;b.sparring='infinite'
    const {p,hits:[hit]}=cast(t)
    assert.deepEqual([p.base,hit.critical,hit.slamDamage,hit.detonated,b.comboHits],[1100,true,750,5,2])
    assert(!foe.airborne&&!foe.oboroMarks)
  }
  {
    const {s,b}=setup([eclipse],10,0,70,10)
    const foe=b.enemies[0]
    foe.airborne=true;foe.oboroMarks=6
    foe.states.push({id:'evasion',chance:1,remaining:1})
    assert(G.playCard(s,0).ok)
    assert(foe.airborne&&foe.oboroMarks===6&&!b.comboHits)
    assert.deepEqual(balance(b),[35,0,100,0])
  }
  // Two sleeves, two independently ordered draws. Invalid paths cannot consume cards or reroll the deck.
  for(const nestedFirst of [true,false]){
    const {s,b,hand:[one,two,a,d,o],next:[g,t,u,r],cast}=setup([sleeve,sleeve,tooth,dawn,stone],40,0,0,55,[gate,tide,surge,offer])
    const prompt=choice=>G.combos.plan(s,b.cardData[one],0,choice).prompt
    const snapshot=JSON.stringify(s)
    const first=prompt([])
    assert.deepEqual([...first.drawn],[g,t])
    assert.deepEqual([...first.options],[two,a])
    const prefix=nestedFirst?[two,a]:[a,two]
    const inner=prompt(prefix)
    assert.deepEqual([...inner.drawn],[u,r])
    assert.deepEqual([...inner.options],[g,t])
    for(const path of [[two],[two,two],[one,a],[...prefix,g,g],[...prefix,g,t,u]]){
      assert(!G.playCard(s,0,path).ok)
    }
    assert.equal(JSON.stringify(s),snapshot)
    const {events}=cast(one,[...prefix,g,t])
    assert.deepEqual(events.filter(e=>e.type==='sleeve-draw').map(e=>[...e.drawn]),[[g,t],[u,r]])
    assert.deepEqual(events.filter(e=>e.type==='sleeve-end').map(e=>[...e.order]),[[g,t],prefix])
    assert.deepEqual(events.filter(e=>e.type==='card-start').map(e=>e.instanceId),nestedFirst?[one,two,g,t,a]:[one,a,two,g,t])
    assert.deepEqual([...b.hand.slice(0,4)],[d,o,u,r])
    for(const id of [one,two,a,g,t])assert(b.discard.includes(id)&&b.spent.includes(id))
    assert.equal(b.physicalBlocks,1)
    assert.equal(b.comboHits,nestedFirst?15:14)
    assert.deepEqual(balance(b),[nestedFirst?85:55,25,0,0])
  }
  {
    const {s,b,hand:[one,a,t,f],cast}=setup([sleeve,drop,drop,tooth],80,0,0,70)
    const {events}=cast(one,[a,t,f])
    assert.equal(events.filter(e=>e.type==='damage'&&e.skillId===a).length,9)
    assert.equal(events.filter(e=>e.type==='school-combo'&&e.fizzle).length,1)
    assert.deepEqual(balance(b),[140,0,85,0])
    assert.equal(b.comboHits,11)
    assert(!G.cardReason(s,b.hand.findIndex(id=>G.definition(s,id).move?.use)))
  }
  {
    const {s,b,hand:[one,a],next:[t],cast}=setup([sleeve,dusk],0,0,0,0,[gate])
    const pick=G.combos.plan(s,b.cardData[one],0,[a]).prompt
    assert(pick.target&&pick.options.includes(t))
    assert.equal(pick.prices[pick.options.indexOf(t)].reserve,false)
    cast(one,[a,t])
    assert.equal(b.dawnFees[t],'vent')
    assert.deepEqual(balance(b),[30,0,0,0])
  }
  {
    const {b,hand:[one,a,t],cast}=setup([sleeve,gate,tooth],0,0,0,100)
    cast(one,[a,t])
    assert.deepEqual([b.physicalBlocks,b.comboHits,...balance(b)],[1,2,0,0,0,0])
  }
  {
    const {b,hand:[one,a,t],cast}=setup([sleeve,counter,tooth],55,10,40,10)
    nextAttack(b)
    const {events}=cast(one,[a,t])
    assert(events.findIndex(e=>e.type==='parry')>events.findIndex(e=>e.type==='sleeve-end'))
    assert.deepEqual([b.turn,b.heatCap,...balance(b)],[2,100,100,10,40,0])
  }
  {
    const {s,b,hand:[id]}=setup([tooth],34,12,26,37)
    const old=[...b.hand]
    delete s.souls.red[dusk];delete b.cardData[dusk]
    b.cardData[id]={...b.cardData[id],name:'左翎',move:{school:'sleight',when:'left'}}
    b.cardData.katana_swallow.move={finalCut:150,detonate:30}
    const loaded=G.migrate(JSON.parse(JSON.stringify(s))),live=loaded.battle
    assert.deepEqual([...live.hand],old)
    assert.deepEqual(balance(live),[34,12,26,37])
    assert.equal(G.definition(loaded,id).name,'月牙')
    assert(G.definition(loaded,'katana_swallow').move.slam)
    assert.equal(loaded.souls.red[dusk],3)
    verifyPiles(loaded)
  }
  console.log('月影 10 张，跨回合双槽、逐击转槽、物理格挡、通用砸落、盈袖选序与旧档通过')
}
