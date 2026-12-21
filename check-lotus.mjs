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
  // The earned shadow statuses can travel, but cannot rewrite a Katana fee.
  {
    const {s,b,hand:[uid],foe}=setup(['spark'],[0],100)
    b.sunTurn=b.turn
    assert(cast(s,uid).p.returns)
    assert.deepEqual([s.hp,b.heat,foe.lotusSeeds],[870,113,2])
    assert.equal(cast(s,uid).p.heal,100)
    assert.deepEqual([s.hp,b.heat,b.heatUsed,foe.lotusSeeds],[970,113,13,0])
  }
  {
    const {s,b,hand:[uid]}=setup(['rain'],[4],465)
    b.sunTurn=b.turn
    assert(cast(s,uid).p.returns)
    assert.equal(cast(s,uid).hits.length,6)
    assert.deepEqual([b.heat,b.heatUsed],[480,90])
  }
  for(const h of [0,125]){
    const {s,b,hand:[uid]}=setup(['crown'],[0],h)
    b.moonTurn=b.turn
    if(h){
      assert.match(G.cardReason(s,b.hand.indexOf(uid)),/支付/)
      b.block=1000
    }
    const {p,hits}=cast(s,uid)
    assert.deepEqual([s.hp,b.heat,b.heatUsed,hits.length],[1000,h+100,0,1])
    assert.equal(p.price.mode,'heat')
    assert.equal(!!p.payment,!!h)
  }
  // Same-name cards return independently. Reclaiming an already used UID cannot restart it.
  {
    const {s,b,hand,foe}=setup(['spark','spark','spark','veil','rain','link','pluck'],[4],120)
    for(const uid of hand.slice(0,3)){
      assert.equal(cast(s,uid).p.base,78)
      assert.equal(foe.lotusSeeds,5)
      assert.equal(b.hand.length,7)
    }
    assert.deepEqual([s.hp,b.heat,b.heatUsed],[610,159,0])
    assert.equal(b.comboHits,3)
    assert.equal(cast(s,hand[0]).p.heal,250)
    assert.deepEqual([s.hp,foe.lotusSeeds,b.heat,b.heatUsed],[860,0,159,13])
    assert(A.seek(s,c=>c.id===hand[0],{recover:true}))
    assert(!cast(s,hand[0]).p.returns)
    assert(b.discard.includes(hand[0]))
    assert(cast(s,hand[1]).p.vent&&cast(s,hand[2]).p.vent)
    verifyPiles(s)
  }
  for(let n=0;n<=5;n++){
    const {s,b,hand:[uid],foe}=setup(['link'],[n],120)
    const warm=cast(s,uid)
    assert.deepEqual([s.hp,b.heat,b.heatUsed,foe.lotusSeeds,warm.p.base,warm.hits.length],[750,145,0,n,75,n+1])
    const vent=cast(s,uid)
    assert.deepEqual([s.hp,b.heat,b.heatUsed,foe.lotusSeeds,vent.p.base,vent.hits.length],[750,145,25,0,75+n*100,1])
  }
  for(const [n,end,max] of [[0,1,7],[2,4,7],[3,5,8]]){
    const {s,b,hand:[uid],foe}=setup(['graft'],[n],100)
    if(max===8){s.souls.gray.gray_archive=1;s.graySlots=['gray_archive']}
    const warm=cast(s,uid)
    assert.deepEqual([warm.p.base,warm.p.draw,foe.lotusSeeds],[91,undefined,end])
    const vent=cast(s,uid)
    assert(vent.p.detail.includes('手牌上限'+max+'张'))
    assert.deepEqual([vent.p.draw,foe.lotusSeeds,b.hand.length],[end,0,Math.min(max,5+end)])
    verifyPiles(s)
  }
  for(const [hp,n] of [[700,0],[950,2],[1000,3]]){
    const {s,b,hand:[uid]}=setup(['veil'],[0,1,4],15)
    s.hp=hp
    const {p,hits}=cast(s,uid)
    assert.deepEqual([hits.length,b.strikes,b.coolingBuff,b.heat,b.heatUsed,b.block,s.hp,p.sow],[0,0,0,15,15,0,Math.min(hp+180,1000),n])
    assert.deepEqual(seeds(b),[n,n+1,Math.min(4+n,5)])
  }
  // The initial 15% is mandatory, all seeds are consumed at once, and each repeat pays again.
  for(const [counts,free,casts] of [[[0],15,1],[[4,2],14,0],[[4,2],15,1],[[4,2],60,4],[[4,2],105,7],[[5,5,5],240,16]]){
    const {s,b,hand:[uid]}=setup(['rain'],counts,250)
    b.lotusReturns[uid]='vent';b.heatUsed=250-free
    if(!casts){
      assert.match(G.cardReason(s,0),/差1%/)
      assert(!G.playCard(s,0).ok)
      assert.deepEqual(seeds(b),counts)
      assert.deepEqual([b.heatUsed,b.hand[0],b.lotusReturns[uid]],[236,uid,'vent'])
      continue
    }
    const {p,hits}=cast(s,uid)
    assert.deepEqual([p.base,p.hits,b.heat,b.heatUsed,b.strikes,b.cardsPlayed],[61,casts,250,250-free+15*casts,1,1])
    assert.deepEqual(seeds(b),counts.map(()=>0))
    for(const e of b.enemies)assert.deepEqual(hits.filter(h=>h.target===e.instanceId).map(h=>h.hit),Array.from({length:casts},(_,i)=>i+1))
  }
  {
    const {s,b,hand:[a,c],foe}=setup(['pluck','pluck'],[3])
    assert.equal(cast(s,a).p.base,115)
    assert(foe.airborne&&foe.lotusSeeds===4)
    b.heat=100
    cast(s,c)
    assert(foe.airborne&&foe.lotusSeeds===5)
    cast(s,c)
    assert.deepEqual([foe.airborne,foe.lotusSeeds,b.block,b.heatUsed],[true,0,450,18])
  }
  {
    const {s,b,hand:[a,c]}=setup(['blaze','blaze'],[1,0],41)
    assert(!G.playCard(s,0).ok)
    b.heat=42
    const one=cast(s,a)
    assert.deepEqual([one.p.base,one.hits.length,b.heat,s.hp,b.discard.includes(a)],[155,2,100,1000,true])
    b.enemies[1].lotusSeeds=4
    const two=cast(s,c)
    assert.deepEqual([two.p.base,b.heat,s.hp,b.heatCap],[355,298,770,100])
    assert.deepEqual(seeds(b),[1,4])
    assert.equal(cast(s,c).p.base,105)
    assert.deepEqual([b.heat,b.heatUsed,b.heatCap,b.lotusCap],[298,23,250,150])
    assert.deepEqual(seeds(b),[0,0])
    verifyPiles(s)
    b.sparring='infinite'
    assert(G.endTurn(s).ok)
    assert.deepEqual([b.heatCap,b.lotusCap,b.heat,b.heatUsed],[100,0,0,0])
  }
  {
    const {s,b,hand:[t,r,l]}=setup(['crown','rain','link'],[4,1,0])
    b.heatCap=200;b.swaps=1
    const warm=cast(s,t)
    assert.deepEqual([warm.p.base,b.heat,s.hp,...warm.hits.map(h=>h.raw)],[225,200,1000,675,810])
    assert.deepEqual(seeds(b),[5,2,1])
    assert(!cast(s,t).hits[0].ignition)
    assert.deepEqual([b.heat,b.heatUsed],[200,100])
    assert.deepEqual(seeds(b),[0,0,0])
    assert.deepEqual(layers(b),[5,2,1])
    assert.equal(b.comboHits,3)
    const rain=cast(s,r)
    assert.deepEqual(rain.hits.map(h=>h.ignition),[450,180,90])
    assert.deepEqual(seeds(b),[1,1,1])
    assert.deepEqual(cast(s,l).hits.map(h=>h.ignition),[450,450])
    assert.equal(b.comboHits,8)
    assert.deepEqual(cast(s,r).hits.map(h=>h.ignition),Array(4).fill([450,180,90]).flat())
    assert.deepEqual(layers(b),[5,2,1])
    b.sparring='infinite'
    assert(G.endTurn(s).ok)
    assert.deepEqual(layers(b),[0,0,0])
    assert(!G.combos.venting(b,G.definition(s,l)))
  }
  // Physical payment includes a one-HP reserve and is atomic for every source.
  for(const [shield,life,left] of [[0,1000,0],[1,1,0],[300,300,0],[1200,1000,200]]){
    const {s,b,hand:[uid]}=setup(['crown'],[0],100)
    b.block=shield
    const d=G.definition(s,uid),before=JSON.stringify(b)
    const p=G.combos.plan(s,d,0)
    assert.match(forecast(b,d,p),/支付 1000/)
    assert.equal(JSON.stringify(b),before)
    if(shield){
      assert(cast(s,uid).p.returns)
      assert.deepEqual([b.heat,b.heatUsed],[200,0])
      cast(s,uid)
      assert.equal(b.events.filter(e=>e.type==='life-cost').length,1)
    }else{
      assert(!G.playCard(s,0).ok)
      assert.equal(JSON.stringify(b),before)
    }
    assert.deepEqual([s.hp,b.block],[life,left])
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
  {
    const {s,b,hand:[a,c],foe}=setup(['crown','crown'],[5])
    cast(s,a);cast(s,a)
    b.block=1000;foe.lotusSeeds=4
    cast(s,c);cast(s,c)
    assert.deepEqual([s.hp,b.block,foe.lotusLayers,b.comboHits],[1000,0,9,4])
    foe.states.push({id:'evasion',remaining:1,chance:1})
    const rain=b.hand.find(uid=>G.definition(s,uid).origin===id('rain'))||A.seek(s,d=>d.origin===id('rain'))
    assert.equal(cast(s,rain).hits.length,0)
    assert.deepEqual([foe.lotusSeeds,foe.lotusLayers,b.comboHits],[0,9,4])
  }
  {
    const {s,b,hand:[uid],foe}=setup(['crown'])
    b.heatCap=300;b.swaps=2;b.hp=foe.hp=1
    assert(G.playCard(s,0).victory)
    assert.equal(b.heat,100)
    assert(!b.lotusReturns[uid]&&!b.events.some(e=>e.type==='overheat'))
  }
  {
    const {s,b,hand:[uid],foe}=setup(['crown'],[0,0])
    b.heatCap=300;b.swaps=2;b.hp=foe.hp=1
    const {hits}=cast(s,uid)
    assert.deepEqual(hits.map(h=>h.target),[foe.instanceId,b.enemies[1].instanceId,b.enemies[1].instanceId])
    assert.deepEqual(seeds(b),[0,2])
  }
  {
    const {s,b,foe}=setup(['spark'],[0],100)
    s.maxhp=s.hp=220
    assert.equal(G.combos.plan(s,G.definition(s,b.hand[0]),0).payment.amount,29)
    assert.equal(G.combos.hint(s),0)
    assert.equal(G.combos.hint(s,true),-1)
    foe.violet=400;foe.stage=b.monsterData[foe.monsterId].thresholds[0]
    assert.equal(G.combos.hint(s,true),0)
    s.hp=29+Math.ceil(.2*s.maxhp)+G.chargeThreat(s,foe,113)
    assert.equal(G.combos.hint(s,true),-1)
    assert.equal(G.cardReason(s,0),'')
  }
  // A copied card has its own cost and return. Discounts only affect heat gain.
  {
    const {s,b,hand:[uid]}=setup(['spark'],[0],100)
    s.graySlots=['gray_breath'];s.souls.gray.gray_breath=9;b.cardsPlayed=2
    cast(s,uid)
    assert.deepEqual([b.heat,s.hp],[103,870])
    const copy=b.hand.find(key=>G.definition(s,key).copied)
    assert(copy&&!b.lotusReturns[copy])
    assert(cast(s,copy).p.returns)
    cast(s,copy);cast(s,uid)
    assert.deepEqual([b.heat,b.heatUsed],[116,26])
    verifyPiles(s)
  }
  {
    const {s,b,hand:[f,r]}=setup(['blaze','rain'],[0,0,0],100)
    cast(s,f);cast(s,r);cast(s,f)
    assert.deepEqual([b.heat,b.heatUsed,b.heatCap],[138,23,190])
    s.loadouts.greatsword.push('link_style_lotus')
    for(const link of ['link_style_oath','link_style_lotus']){
      const uid=b.hand.find(uid=>G.definition(s,uid).origin===link)||A.seek(s,d=>d.origin===link)
      cast(s,uid)
      verifyPiles(s)
    }
    assert.deepEqual([b.heat,b.heatUsed,b.heatCap],[138,23,390])
    assert(cast(s,r).p.vent)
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
        cast(s,uid);cast(s,uid)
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
    cast(restored,t)
    const again=load(restored)
    assert(cast(again,t).p.vent)
    assert.deepEqual(layers(again.battle),[3])
    verifyPiles(again)
  }
  console.log('All 8 Lotus techniques, shared life costs, cross-school draws, physical returns and save migration passed.')
}
