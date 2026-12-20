import assert from 'node:assert/strict'

export function checkSwarm({G,battle,disciplines,verifyPiles,forecast,index}){
  const A=G.arsenal,{cards}=G.getContent(),ids=disciplines.swarm.cards
  const [ramp,scatter,counter,breaker,sky,wings,chase,retrieve,burial,lights,double]=ids
  const [dawn,,,,,,,stone]=disciplines.twilight.cards
  const [tooth,,flood,,,,,,,drop]=disciplines.sleight.cards
  assert.deepEqual(Array.from(ids,id=>cards[id].name),['绯翅','蝶阵','薄翼','破茧','天际','翼展','逐影','归蝶','蝶葬','绯蝶·万灯','映轮'])
  const balance=b=>[b.sun,b.moon,b.heat,b.heatUsed]
  function setup(sun=100,moon=0,heat=0,extra=[]){
    const s=battle('swarm',71,2,null,s=>s.loadouts.daggers.push(...extra)),b=s.battle
    Object.assign(s,{atk:100,crit:0,dodge:0,hp:500,maxhp:2000})
    Object.assign(b,{sun,moon,heat,sunTurn:sun===100?b.turn:null,moonTurn:moon===100?b.turn:null})
    b.draw.push(...b.hand.splice(0))
    const [a,z]=b.enemies
    function cast(id){
      const i=index(s,id),uid=b.hand[i],d=G.definition(s,uid),from=b.events.length
      assert.equal(G.cardReason(s,i),'',d.name)
      const state=JSON.stringify([s.rng,b.hand,b.discard,b.lastHits,balance(b)])
      const p=G.combos.plan(s,d,i)
      assert(forecast(b,d,p))
      assert.equal(JSON.stringify([s.rng,b.hand,b.discard,b.lastHits,balance(b)]),state)
      const res=G.dispatch(s,{type:'play',index:i})
      assert(res.ok,d.name+' '+res.reason)
      assert.deepEqual(balance(b),balance(p),d.name)
      verifyPiles(s)
      const events=Array.from(b.events.slice(from))
      return {p,uid,events,hits:events.filter(e=>e.type==='damage'&&e.skillId===uid)}
    }
    return {s,b,a,z,cast}
  }
  {
    const {s,b}=setup(99,99,50)
    for(const id of ids.filter(id=>id!==double)){
      const i=index(s,id)
      assert.match(G.cardReason(s,i),/烈日或寒月/)
      assert(!G.playCard(s,i).ok)
      b.draw.push(...b.hand.splice(i,1))
    }
    assert.deepEqual(balance(b),[99,99,50,0])
  }
  {
    const {s,b,cast}=setup(100,100,60)
    assert.match(G.combos.reason(s,cards[chase]),/上一张攻击牌/)
    assert.deepEqual(cast(ramp).hits.map(h=>Math.round(h.raw)),[60,72,84,96])
    assert.equal(b.heat,50)
    assert.equal(cast(chase).hits.length,8)
    assert.equal(b.heat,65)
    assert.equal(cast(burial).hits.length,16)
    assert.deepEqual(balance(b),[100,100,85,0])
  }
  {
    const {a,cast}=setup()
    a.states.push({id:'evasion',remaining:1,chance:.5})
    const rng=G.rng
    let n=0
    try{
      G.rng=()=>++n===4?0:.6
      assert.deepEqual(cast(ramp).hits.map(h=>h.raw),[50,50,60])
    }finally{G.rng=rng}
  }
  {
    const {s,b,cast}=setup()
    const {hits}=cast(scatter)
    assert.equal(hits.length,8)
    assert.equal(new Set(hits.map(h=>h.target)).size,2)
    assert(hits.some((h,i)=>i&&h.target===hits[i-1].target))
    for(const [i,h] of hits.entries())assert.equal(h.critical,i>0&&h.target!==hits[i-1].target)
    for(const [i,e] of b.enemies.entries()){
      G.selectEnemy(s,i)
      assert.equal(G.combos.plan(s,cards[chase]).hits,2*hits.filter(h=>h.target===e.instanceId).length)
    }
    const {hits:next}=cast(chase)
    assert(next.every(h=>h.target===b.enemies[1].instanceId))
    G.selectEnemy(s,0)
    assert.match(G.combos.reason(s,cards[chase]),/未命中/)
  }
  for(const sun of [0,100]){
    const {b,s,z,cast}=setup(sun,100,60)
    for(const e of b.enemies){
      const data=b.monsterData[e.monsterId]
      ;(data.demoStats||data).randomSkills=[{id:'attack',name:'试招',power:1,hits:3}]
      e.atb=e===z?1000:0
      delete e.plannedIntent
    }
    b.atb=0
    const {hits,events}=cast(counter)
    assert(events.some(e=>e.type==='evade'&&e.source===z.instanceId))
    assert.equal(hits.length,sun?6:3)
    assert(hits.every(h=>h.target===z.instanceId&&h.critical))
    assert.deepEqual([s.hp,b.turn,b.comboHits,b.lastHits[z.instanceId]],[500,2,hits.length,hits.length])
  }
  {
    // A guard action before the attack must not consume 薄翼.
    const {s,b,a,z}=setup(100,100,40)
    b.heatUsed=b.heat
    for(const e of [a,z]){
      const data=b.monsterData[e.monsterId]
      ;(data.demoStats||data).randomSkills=[e===a?{id:'guard',name:'格挡',power:0}:{id:'attack',name:'试招',power:1}]
      e.atb=e===a?1000:890
      delete e.plannedIntent
    }
    b.atb=1000
    delete b.plannedIntent
    assert(G.playCard(s,index(s,counter)).ok)
    assert(b.events.some(e=>e.type==='enemy-support'&&e.actor===a.instanceId))
    assert.deepEqual([s.hp,b.lastHits[z.instanceId],b.heatUsed],[500,6,b.heat])
    assert(!b.wingGuard&&!b.isshin&&Number.isInteger(b.heat)&&b.heat<40)
    verifyPiles(s)
  }
  {
    const {a,cast}=setup()
    a.violet=135;a.stage={id:'test',buff:{}}
    const {hits}=cast(breaker)
    assert.equal(hits[0].violet,hits[0].postDefense*3)
    assert.equal(hits[1].violetLeft,0)
    assert.deepEqual(hits.map(h=>h.critical),[false,false,true,true,true,true,true,true])
  }
  for(const [sun,moon,heat,used] of [[100,0,80,0],[0,100,60,10],[100,100,70,0]]){
    const {s,b,cast}=setup(sun,moon,60)
    const {hits}=cast(sky)
    assert.equal(hits.length,sun?2:1)
    assert(hits.every(h=>h.critical===!!sun))
    assert.deepEqual(balance(b),[sun,moon,heat,used])
    assert.equal(s.hp,500+(moon?hits.reduce((n,h)=>n+Math.round(h.hp*.2),0):0))
  }
  {
    const {b,cast}=setup(50,100,60)
    assert.equal(cast(wings).hits.length,2)
    assert.deepEqual(balance(b),[100,100,50,0])
    assert.equal(cast(sky).hits.length,2)
    assert.equal(b.heat,60)
  }
  {
    const {b,cast}=setup(0,100,100,[drop])
    assert.equal(cast(drop).hits.length,10)
    assert.deepEqual(balance(b),[100,0,100,100])
    assert.equal(cast(chase).hits.length,20)
  }
  {
    const {b,s,cast}=setup(100,0,0,[chase,chase])
    for(const [id,n] of [[burial,16],[chase,32],[chase,64],[chase,128]])assert.equal(cast(id).hits.length,n)
    assert(G.endTurn(s).ok)
    assert.match(G.combos.reason(s,cards[chase]),/需要烈日或寒月/)
    assert.equal(b.sun,100)
    assert.deepEqual(b.lastHits,{})
  }
  // Recover the original instances, even when the hand started full.
  for(const [sun,moon] of [[100,0],[0,100],[100,100]]){
    const {b,s,cast}=setup(sun,moon,50)
    const spent=[dawn,stone,tooth,flood].map(id=>{
      const uid=b.hand.splice(index(s,id),1)[0]
      b.spent.push(uid);b.discard.push(uid)
      return uid
    })
    index(s,retrieve)
    b.hand.push(...b.draw.splice(0,A.ceiling(s)-1))
    const rng=G.rng
    let returned
    try{
      G.rng=()=>.9
      returned=cast(retrieve).events.filter(e=>e.type==='card-recovered').map(e=>e.id)
    }finally{G.rng=rng}
    assert.deepEqual(returned,[sun&&spent[3],moon&&spent[1]].filter(Boolean))
    for(const id of returned)assert(b.hand.includes(id)&&!b.discard.includes(id)&&!b.spent.includes(id))
  }
  for(const hp of [1,310,100000]){
    const {b,s,a,z,cast}=setup()
    a.hp=b.hp=hp
    if(hp===310)a.maxhp=b.maxhp=1000
    b.hand.push(...b.draw.filter(uid=>G.katana.origin(s,uid)!==burial).slice(0,A.ceiling(s)-1))
    b.draw=b.draw.filter(id=>!b.hand.includes(id))
    const {hits,uid}=cast(burial)
    assert(hits.every(h=>h.target===a.instanceId))
    assert.equal(z.hp,z.maxhp)
    assert.equal(b.hand.includes(uid),!a.hp)
    if(hp===310){
      assert.equal(hits[0].raw,20)
      assert(hits.length>1&&hits.length<16&&hits.slice(1).every(h=>h.raw===40))
    }else assert.equal(hits.length,hp===1?1:16)
  }
  {
    // With the same rolls, set the target's HP to exactly the damage of eight low-HP hits.
    const trial=setup(0,100,40),real=setup(0,100,40)
    for(const {a,b} of [trial,real])a.maxhp=b.maxhp=1000000
    real.a.hp=real.b.hp=trial.cast(burial).hits.reduce((n,h)=>n+h.hp,0)
    const {uid,hits}=real.cast(burial)
    assert.equal(hits.length,8)
    assert(!real.a.hp&&real.b.hand.includes(uid))
  }
  for(const [sun,moon] of [[100,60],[40,100],[100,100]]){
    const {b,s,cast}=setup(sun,moon,100)
    b.heatUsed=50
    const before=JSON.stringify(s.loadouts)
    const {events}=cast(lights)
    const {order}=events.find(e=>e.type==='lanterns')
    assert.equal(order.length,sun+moon===200?10:5)
    assert.deepEqual(events.filter(e=>e.type==='card-start').map(e=>e.id),[lights,...order])
    for(const [i,id] of order.entries()){
      const family=sun===100&&i<5?'hammer':'greatsword'
      assert.equal(cards[id].family,family)
      assert(s.loadouts[family].includes(id)&&cards[id].move.power)
      assert(events.some(e=>e.type==='damage'&&e.skillOrigin===id))
    }
    assert.deepEqual(balance(b),[sun===100?0:sun,moon===100?0:moon,100,50])
    assert.equal(b.arm,'daggers')
    assert.equal(JSON.stringify(s.loadouts),before)
  }
  {
    const {s,b,cast}=setup(100,0)
    // Three gated techniques, with fewer than five physical attacks and no usable heat.
    const gated=disciplines.forge.hero
    s.loadouts.hammer=[gated,gated,gated,...A.base.filter(id=>cards[id].link&&cards[id].link.family!=='hammer').slice(0,17)]
    assert(!A.legal(s,s.loadouts.hammer,'hammer'))
    const {events}=cast(lights)
    assert.equal(events.filter(e=>e.type==='card-start'&&e.id===gated).length,5)
    assert(events.some(e=>e.type==='damage'&&e.skillOrigin===gated))
    assert.deepEqual(balance(b),[0,0,0,0])
  }
  {
    const {s,cast}=setup()
    s.loadouts.hammer=A.base.filter(id=>cards[id].link&&cards[id].link.family!=='hammer').slice(0,20)
    assert(!A.legal(s,s.loadouts.hammer,'hammer'))
    const {order}=cast(lights).events.find(e=>e.type==='lanterns')
    assert.equal(order.length,5)
    assert(order.every(id=>A.mixed.hammer.includes(id)&&cards[id].move.power))
  }
  {
    const s=battle('swarm',71,1,null,s=>{
      s.loadouts.daggers=s.loadouts.daggers.map(id=>id==='link_weapon_greatsword'?'link_weapon_katana':id)
      s.loadouts.katana=['katana_mirror_shatter',...A.base.filter(id=>cards[id].link&&cards[id].link.family!=='katana').slice(0,19)]
    }),b=s.battle
    b.moon=100;b.moonTurn=b.turn
    assert(G.playCard(s,index(s,lights)).ok)
    assert.equal(b.events.filter(e=>e.type==='damage'&&e.skillOrigin==='katana_mirror_shatter').length,5)
    assert.equal(b.lastBase,300)
    verifyPiles(s)
  }
  {
    const old=ids.filter(id=>id!==burial&&id!==double)
    const s=battle('swarm',71,1,null,s=>{
      s.loadouts.daggers=[...old,...old,...old.slice(0,2),...A.presets.swarm.slice(-4)]
    }),b=s.battle
    delete s.souls.red[burial]
    delete b.cardData[burial]
    b.sun=35;b.moon=80
    const oldIds=Object.keys(b.cardData).filter(id=>id.startsWith('art_instance_'))
    for(const uid of oldIds)if(b.cardData[uid].move?.school==='swarm')b.cardData[uid].name='旧牌'
    const loaded=G.migrate(JSON.parse(JSON.stringify(s)))
    assert.equal(loaded.souls.red[burial],3)
    assert.equal(A.preset(loaded,'daggers'),'swarm')
    assert.deepEqual(balance(loaded.battle),[35,80,0,0])
    assert(oldIds.every(uid=>G.definition(loaded,uid).name!=='旧牌'))
    verifyPiles(loaded)
    verifyPiles(G.migrate(JSON.parse(JSON.stringify(loaded))))
  }
  console.log('绯蝶十一式，双槽锁定、逐目标命中、随机取牌、击杀回手、万灯与旧档通过')
}
