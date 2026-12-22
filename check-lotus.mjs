import assert from 'node:assert/strict'

export function checkLotus({G,battle,disciplines,verifyPiles,forecast}){
  const A=G.arsenal,{cards}=G.getContent(),id=name=>'katana_lotus_'+name
  const dew=id('dew'),school=disciplines.lotus.cards
  assert.deepEqual(school,['spark','rain','graft','veil','link','pluck','blaze','crown'].map(id))
  for(const book of [cards,G.SOULS,G.RED])assert(!book[dew])
  for(const key of school)assert.doesNotMatch(cards[key].desc,/莲印|并蒂|凝露|护盾优先|持盾|利用热量/)
  const setup=()=>{const s=battle('lotus',71),b=s.battle;s.maxhp=s.hp=1000;return {s,b}}
  // Non-katana incarnations still pay their native life costs through shield.
  const cast=(s,uid)=>{const r=G.playCard(s,s.battle.hand.indexOf(uid));assert(r.ok,r.reason)}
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
  // Legacy 凝露 replacement preserves the deck, physical instances and saved heat.
  {
    const {s,b}=setup(),foe=b.enemies[0];b.heat=120;b.heatCap=200;b.heatUsed=20;b.swaps=1
    b.draw.push(...b.hand.splice(0));
    const ids=['veil','graft','crown'].map(k=>A.seek(s,c=>c.origin===id(k)))
    assert(ids.every(Boolean));const [a,c,t]=ids
    delete b.lotusReturns;delete b.bookVersion;delete b.lotusCap
    Object.assign(foe,{lotusMarks:3,oboroMarks:17,airborne:true});s.souls.red[dew]=3
    b.cardData[dew]={...cards[id('veil')],id:dew,name:'凝露'}
    for(const uid of [a,c]){const d=b.cardData[uid];s.loadouts.katana[s.loadouts.katana.lastIndexOf(d.origin)]=dew;d.origin=dew}
    s.deck=s.loadouts.katana.slice();G.effect(s,{op:'generate',id:dew,overrides:{excludeAfterUse:true}})
    b.cardData[t].gate=65
    const load=s=>G.migrate(JSON.parse(JSON.stringify(s))),restored=load(s),f=restored.battle
    assert.deepEqual([...f.hand],[...b.hand]);assert.equal(A.preset(restored,'katana'),'lotus')
    assert(!restored.souls.red[dew]&&!f.cardData[dew]);assert.equal(f.cardData[t].gate,0)
    assert(f.cardData[f.hand.at(-1)].excludeAfterUse)
    assert.deepEqual([f.heat,f.heatUsed,f.heatCap,f.enemies[0].oboroMarks,f.enemies[0].airborne],[120,20,200,17,true])
    assert.match(G.cardReason(restored,f.hand.indexOf(t)),/焚苑/)
    verifyPiles(restored);verifyPiles(load(restored))
  }
  console.log('Lotus catalogue, shared life costs and legacy physical-save migration passed.')
}
