import assert from 'node:assert/strict'

export function checkLotus({G,battle,disciplines,verifyPiles,forecast}){
  const A=G.arsenal,{cards}=G.getContent(),id=name=>'katana_lotus_'+name
  const dew=id('dew'),school=disciplines.lotus.cards
  assert.deepEqual(school,['spark','rain','graft','veil','link','pluck','blaze','crown'].map(id))
  for(const book of [cards,G.SOULS,G.RED])assert(!book[dew])
  for(const key of school)assert.doesNotMatch(cards[key].desc,/莲印|并蒂|凝露|护盾优先|持盾|利用热量/)
  function setup(names,seeds=[0],heat=0){
    const monsters=['court_ember','court_frost','court_drake'].slice(0,seeds.length)
    const s=battle('lotus',71,1,{node:1,type:'战斗',monsters}),b=s.battle
    s.hp=s.maxhp=1000;s.atk=300;s.crit=0
    b.hp=b.maxhp=100000
    b.enemies.forEach((e,i)=>Object.assign(e,{hp:b.hp,maxhp:b.hp,lotusSeeds:seeds[i]}))
    b.heat=heat
    b.draw.push(...b.hand.splice(0))
    for(const name of names)assert(A.seek(s,c=>c.origin===id(name)))
    return {s,b,hand:[...b.hand],foe:b.enemies[0]}
  }
  const seeds=b=>Array.from(b.enemies,e=>e.lotusSeeds||0)
  const layers=b=>Array.from(b.enemies,e=>e.lotusLayers||0)
  function cast(s,uid){
    const b=s.battle,i=b.hand.indexOf(uid),d=G.definition(s,uid),from=b.events.length
    assert(i>=0,uid)
    const p=G.combos.plan(s,d,i),result=G.playCard(s,i)
    assert(result.ok,d.name+' '+result.reason)
    assert.deepEqual([b.heat,b.heatUsed,b.heatCap],[p.heat,p.heatUsed,p.heatCap],d.name)
    assert.equal(b.hand.includes(uid),!!p.returns,d.name)
    const hits=Array.from(b.events.slice(from)).filter(e=>e.type==='damage'&&e.skillId===uid)
    for(const h of hits){
      const power=h.hit>1&&p.hotPower||h.hit===p.hits&&p.coldPower||p.power
      assert(Math.abs(h.raw-power*G.actorAtk(s)/100-(h.ignition||0))<1e-6,d.name)
    }
    return {p,hits}
  }
  // Earned shadows can travel, but cannot rewrite either type of Katana fee.
  for(const n of [0,3]){
    const {s,b,hand:[uid]}=setup(['spark'],[n],40)
    b.sunTurn=b.moonTurn=b.turn
    assert(G.combos.sunlit(b)&&G.combos.moonlit(b))
    const {p}=cast(s,uid)
    assert.equal(p.price.mode,n?'vent':'heat')
    assert.deepEqual([b.heat,b.heatUsed],n?[40,13]:[53,0])
    assert(!p.payment)
  }
  // At three target seeds the same physical face becomes a vent, not an HP-
  // funded overheat return. Each cast moves its physical UID exactly once.
  for(const n of [0,1,2,3,4,5]){
    const {s,b,hand:[uid],foe}=setup(['spark'],[n],40)
    s.hp=450
    const {p}=cast(s,uid)
    assert.equal(p.vent,n>=3);assert.equal(s.hp,450+(n>=3?n*50:0))
    assert.deepEqual([foe.lotusSeeds,b.heat,b.heatUsed],[n>=3?0:n+2,n>=3?40:53,n>=3?13:0])
    assert(b.discard.includes(uid)&&!p.returns)
  }
  {
    const {s,b,hand:[uid]}=setup(['spark'],[3],0)
    b.bladeGauge=100
    const {p}=cast(s,uid)
    assert(!p.vent&&!p.blade.open,'a full dry blade can still build heat, but cannot open for free')
    assert.deepEqual([b.heat,b.heatUsed,b.bladeRank,b.bladeGauge],[13,0,0,100])
  }
  {
    const {s,b,hand:[uid]}=setup(['spark'],[0],100)
    const before=JSON.stringify(s)
    assert.match(G.cardReason(s,0),/过热/);assert(!G.playCard(s,0).ok)
    assert.equal(JSON.stringify(s),before)
    b.enemies[0].lotusSeeds=3;b.heatUsed=88
    assert.match(G.cardReason(s,0),/差1%/);b.heatUsed--
    cast(s,uid);assert.equal(b.heatUsed,100)
  }
  {
    const {s,b,hand:[uid]}=setup(['rain'],[3,2],60)
    const {p,hits}=cast(s,uid);assert.deepEqual([p.casts,hits.length,b.heatUsed],[4,8,60])
    assert.deepEqual(seeds(b),[0,0]);assert.equal(b.cardsPlayed,1)
  }
  {
    const {s,b,hand:[uid]}=setup(['rain'],[4,1],60)
    b.bladeGauge=100
    const {p,hits}=cast(s,uid);assert(p.blade.open)
    assert.deepEqual([p.casts,hits.length,b.heat,b.heatUsed,b.heatCap,b.bladeGauge],[1,2,0,0,200,50])
    assert.deepEqual(seeds(b),[0,0]);assert.equal(s.hp,960)
  }
  for(const n of [1,3,5]){
    const {s,b,hand:[uid]}=setup(['link'],[n],50),r=cast(s,uid)
    assert.equal(r.hits.length,n<3?1+n:1)
    assert.equal(r.p.base,n<3?75:75+n*100)
    assert.deepEqual(seeds(b),[n<3?n:0])
  }
  for(const n of [0,2,4]){
    const {s,b,hand:[uid]}=setup(['graft'],[n],50),r=cast(s,uid)
    if(n<3)assert.deepEqual(seeds(b),[Math.max(1,2*n)])
    else{assert.deepEqual(seeds(b),[0]);assert.equal(r.p.draw,n)}
  }
  {
    const {s,b,hand:[uid]}=setup(['veil'],[2,4],15)
    const {p,hits}=cast(s,uid)
    assert.deepEqual([p.sow,hits.length,b.heatUsed],[3,0,15]);assert.deepEqual(seeds(b),[5,5])
  }
  {
    const {s,b,hand:[uid],foe}=setup(['pluck'],[4],50)
    cast(s,uid);assert(foe.airborne);assert.equal(foe.lotusSeeds,0);assert.equal(b.block,360)
  }
  {
    const {s,b,hand:[uid]}=setup(['blaze'],[3,2],50)
    const {p}=cast(s,uid);assert.deepEqual([p.base,b.lotusCap,b.heatCap],[105,150,250])
    assert.deepEqual(seeds(b),[0,0]);b.sparring='infinite';assert(G.endTurn(s).ok)
    assert.deepEqual([b.lotusCap,b.heatCap],[0,100])
  }
  {
    const {s,b,hand:[uid]}=setup(['crown'],[0],0)
    b.heatCap=200;b.swaps=1
    const {p,hits}=cast(s,uid);assert.equal(p.casts,2);assert.equal(hits.length,2)
    assert.deepEqual(seeds(b),[1]);assert.equal(b.heat,200);assert(!p.returns)
  }
  {
    const {s,b,hand:[a,c]}=setup(['crown','rain'],[4,2],100)
    cast(s,a);assert.deepEqual(layers(b),[4,2]);assert.deepEqual(seeds(b),[0,0])
    b.heatCap=200;b.swaps=1
    const {hits}=cast(s,c);assert.deepEqual(hits.map(h=>h.ignition),[360,180])
    b.sparring='infinite';assert(G.endTurn(s).ok);assert.deepEqual(layers(b),[0,0])
  }
  {
    const {s,b}=setup([])
    s.hp=15;b.block=25
    assert.equal(G.effect(s,{op:'life_cost',amount:40}),false)
    assert.deepEqual([s.hp,b.block],[15,25])
    G.forms.enter(s,{mantle:'lord_8'})
    b.block=25
    const uid='aspect_8_0'
    if(!b.hand.includes(uid))assert(A.seek(s,c=>c.id===uid))
    assert(!G.playCard(s,b.hand.indexOf(uid)).ok)
    assert.deepEqual([s.hp,b.block,b.morph.charges],[15,25,0])
    b.block++
    cast(s,uid)
    assert.deepEqual([s.hp,b.block,b.morph.charges],[1,0,1])
  }
  // Sample every slot in 残心's cross-school pool, including returned temporary cards.
  {
    const gifts=new Set(),pool=[...school,...disciplines.mirror.cards]
    for(let i=0;i<pool.length;i++){
      const s=battle('oboro',71),b=s.battle
      b.draw.push(...b.hand.splice(0))
      assert(A.seek(s,d=>d.origin==='katana_zanshin'))
      b.heat=10
      const rng=G.rng
      try{
        G.rng=()=>(i+.5)/pool.length
        assert(G.playCard(s,0).ok)
      }finally{G.rng=rng}
      const uid=b.hand.find(uid=>G.definition(s,uid).temporary),d=G.definition(s,uid)
      assert(d.excludeAfterUse)
      gifts.add(d.origin)
      if(d.origin===id('crown')){
        cast(s,uid)
        assert(b.excluded.includes(uid))
        verifyPiles(s)
      }
    }
    assert.deepEqual(gifts,new Set(pool))
  }
  // v27 stored full card definitions in battle, even for unplayed cards.
  {
    const {s,b,hand:[a,c,t],foe}=setup(['veil','graft','crown'],[0],120)
    b.heatCap=200;b.swaps=1;b.heatUsed=20
    delete b.lotusCap;delete b.lotusReturns
    Object.assign(foe,{lotusMarks:3,oboroMarks:17,airborne:true})
    s.souls.red[dew]=3
    b.cardData[dew]={...cards[id('veil')],id:dew,name:'凝露'}
    for(const uid of [a,c]){
      const d=b.cardData[uid]
      s.loadouts.katana[s.loadouts.katana.lastIndexOf(d.origin)]=dew
      d.origin=dew
    }
    s.deck=s.loadouts.katana.slice()
    G.effect(s,{op:'generate',id:dew,overrides:{excludeAfterUse:true}})
    b.cardData[t].gate=65
    const load=s=>G.migrate(JSON.parse(JSON.stringify(s)))
    const restored=load(s),f=restored.battle
    assert.deepEqual([...f.hand],[...b.hand])
    assert.equal(A.preset(restored,'katana'),'lotus')
    assert(!restored.souls.red[dew]&&!f.cardData[dew])
    assert.equal(f.cardData[t].gate,0)
    assert(f.cardData[f.hand.at(-1)].excludeAfterUse)
    assert.deepEqual([f.heat,f.heatUsed,f.heatCap,f.enemies[0].lotusSeeds,f.enemies[0].oboroMarks,f.enemies[0].airborne],[120,20,200,3,17,true])
    verifyPiles(restored)
    assert(cast(restored,t).p.vent)
    const again=load(restored)
    assert(again.battle.discard.includes(t))
    assert.deepEqual(layers(again.battle),[3])
    verifyPiles(again)
  }
  console.log('All 8 Lotus techniques, shared life costs, cross-school draws, seed pricing and save migration passed.')
}
