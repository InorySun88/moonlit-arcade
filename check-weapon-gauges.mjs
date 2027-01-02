import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
// Exercise production dispatch and save slots: gear UIDs choose a starting family;
// the battle family, not a retained physical card or style, owns a weapon meter.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {fujinoPost} from './dist/outer-wall-plan.js'
import './check-deck-draft.mjs'
import './check-battle-keys.mjs'
const text=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(text)
const {G,catalog,createJourney,saveSlot}=await import('./dist/rpg.js')
// Free katana drills and normal battles must agree on which physical cards are in the grave.
const {checkPracticeBook}=await import('./check-katana-book-guards.mjs')
checkPracticeBook(G)
const world=JSON.parse(text('rules/world-map.json')), map=buildMap(JSON.parse(text('area.json')))
const A=G.arsenal, families=Object.keys(A.mixed), modes=['all-cards','challenge']
const [dawn,,,,fence,wheel,,stone,chilian,bank]=G.getContent().arsenal.styles.twilight.cards
const [crescent,gate]=catalog.arsenal.styles.sleight.cards,drop=catalog.arsenal.styles.sleight.cards.at(-1)
const [ramp,,,,,,,,,lantern,double]=catalog.arsenal.styles.swarm.cards
const ok=r=>{assert(r?.ok,r?.reason);return r}
const clone=x=>JSON.parse(JSON.stringify(x))
const meters=b=>[b.sun,b.moon,b.shadowDouble]
const buffs=b=>[G.combos.sunlit(b),G.combos.moonlit(b)]
const give=(s,id)=>{G.effect(s,{op:'generate',id,mirrorReward:id==='link_mirror_water'});const uid=s.battle.hand.at(-1);assert.equal(G.katana.origin(s,uid),id);return uid}
const cast=(s,uid,choice)=>{const index=s.battle.hand.indexOf(uid);assert(index>=0,uid);return G.dispatch(s,{type:'play',index,choice})}
const castId=(s,id,choice)=>ok(cast(s,give(s,id),choice))
const plan=(s,uid)=>G.combos.plan(s,G.definition(s,uid),s.battle.hand.indexOf(uid))
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
const journey=(mode,storage)=>createJourney(world,map,storage,221,mode)
function unlock(j){
  const s=j.state,challenge=s.campaignMode==='challenge'
  // Post-lord fixture; award later families through their usual gear path,
  // except Challenge Greatsword, earned in person from Fujino.
  s.lv=99;s.bosses['0:43']=true;A.chapter.win(s);s.zone=1
  for(const f of families.filter(f=>f!=='katana'&&(!challenge||f!=='greatsword'))){
    const type=catalog.arsenal.groups[f][0], gear=G.makeGear(s,1,'weapon','common',type,G.gearTemplate(1,'weapon',type).id)
    G.giveGear(s,gear);ok(G.dispatch(s,{type:'equip',uid:gear.uid}))
  }
  s.zone=0
  if(challenge){
    const visit=t=>j.enter({x:t.x,y:t.h,z:t.z},0)
    for(const [room,cell] of [[2,1],[2,2],[12,1],[50,7],[55,1]]){
      visit(j.map.zones.get(room).cells.find(t=>t.cell===cell))
      assert.deepEqual(ok(j.interact()).loot.seals,['fujino'])
    }
    visit(fujinoPost(j.map,s));for(let rank=0;rank<5;rank++)ok(j.offer('fujino',rank))
    const blade=s.items.find(g=>g.templateId==='weapon_greatsword')
    assert(blade);ok(G.dispatch(s,{type:'equip',uid:blade.uid}))
  }
}
function start(s,f){
  ok(G.dispatch(s,{type:'armWeapon',family:f}))
  ok(G.startBattle(s,{zone:0,node:1,type:'战斗',encounterIndex:0,monsters:['court_bull']}))
  assert.equal(s.battle.arm,f)
  s.battle.sparring='infinite'
  return s.battle
}
let pairs=0
const fixtures=[],chainFixtures=[]
for(const mode of modes){
  const storage=store(),j=journey(mode,storage);j.begin()
  if(mode==='challenge'){
    const locked=clone(j.state),b=start(locked,'katana'),rng=locked.rng
    assert(!G.dispatch(locked,{type:'armWeapon',family:'daggers'}).ok)
    assert(!A.swap(locked,{link:{family:'daggers'}},{}).ok)
    assert.equal(locked.rng,rng);assert.equal(b.arm,'katana')
  }
  unlock(j)
  const base=clone(j.state)
  // Both campaigns: use a legal owned deck, real physical UIDs and production
  // dispatch. The forks differ only in the action following the double-full state.
  {
    const s=clone(base)
    ok(G.dispatch(s,{type:'armWeapon',family:'daggers'}))
    const wing='arts_swarm_6',offer=catalog.arsenal.styles.twilight.cards[1],link='link_weapon_katana'
    const deck=[double,double,double,dawn,dawn,crescent,crescent,wing,wing,ramp,ramp,stone,stone,offer,offer,link,link,gate,gate,gate]
    if(mode==='challenge')for(const id of new Set(deck)){const missing=deck.filter(n=>n===id).length-(s.souls.red[id]||0);if(missing>0)ok(G.grantCard(s,id,missing))}
    ok(G.dispatch(s,{type:'weaponDeck',family:'daggers',cards:deck}))
    // Model legally owned extra cards and use the actual deck editor/validator.
    const contract='boss_lord_0',summon='boss_secret_0_0'
    for(const id of [contract,summon]){
      if(!s.bossCopies[id])ok(G.grantCard(s,id))
      if(!s.extraDeck.includes(id))ok(G.dispatch(s,{type:'extraDeck',id,delta:1}))
    }
    for(const [id,n] of Object.entries(G.definition(s,summon).startingOwned)){
      const missing=n-(s.summonOwned[summon]?.[id]||0)
      if(missing>0)ok(G.grantCard(s,id,missing))
    }
    ok(G.dispatch(s,{type:'fillSummon',bossId:summon}))
    const b=start(s,'daggers')
    const held=(s,id)=>s.battle.hand.find(u=>G.katana.origin(s,u)===id)||A.seek(s,d=>d.origin===id,{recover:true})
    const use=(s,id)=>ok(cast(s,held(s,id)))
    for(const id of [double,double,double,dawn,crescent])use(s,id)
    assert.deepEqual([b.sun,b.moon,...buffs(b),!!b.butterflyChain],[100,100,true,true,false])
    if(process.argv.includes('--browser')){
      const preview=clone(s)
      for(const id of [ramp,wing,double])assert(held(preview,id))
      const raw=legacyBattleFixture(storage.getItem(saveSlot(mode)),preview)
      chainFixtures.push({mode,key:saveSlot(mode),raw})
    }
    for(const id of [null,link]){
      const x=clone(s)
      if(id)use(x,id);else ok(G.endTurn(x))
      assert.deepEqual([x.battle.sun,x.battle.moon,...buffs(x.battle),!!x.battle.butterflyChain],
        id?[0,0,true,true,false]:[100,100,false,false,false],mode+' before chain')
    }
    const ordinary=clone(s)
    use(s,ramp);use(s,wing)
    assert.deepEqual([b.sun,b.moon,...buffs(b),b.heat,b.heatUsed,!!b.butterflyChain],[100,100,true,true,25,25,true])
    // Non-hand extra cards must commit the same break; inspection and all
    // admission failures leave the entire active battle unchanged.
    const shadow=v=>[v.sun,v.moon,...buffs(v),!!v.butterflyChain]
    const full=[100,100,true,true,true],empty=[0,0,false,false,false]
    const attempted=(state,id)=>G.dispatch(state,{type:'bossCard',id})
    const denied=(mutate,id)=>{
      const x=clone(s);mutate(x);const before=JSON.stringify(x)
      assert(G.extraReason(x,id));assert(!attempted(x,id).ok)
      assert.equal(JSON.stringify(x),before)
      assert.deepEqual(shadow(x.battle),full)
    }
    denied(x=>{x.extraDeck=x.extraDeck.filter(k=>k!==contract)},contract)
    denied(x=>{x.battle.cardsPlayed=0},contract)
    denied(x=>{x.battle.bossUsed={[contract]:x.extraDeck.filter(k=>k===contract).length}},contract)
    denied(x=>{x.battle.heat=x.battle.heatCap},contract)
    denied(x=>{x.battle.resolving=true},contract)
    denied(x=>{x.battle.enemies.forEach(e=>e.hp=0)},contract)
    denied(x=>{x.summonDecks[summon]=[]},summon)
    for(const id of [contract,summon]){
      const x=clone(s),v=x.battle;const before=JSON.stringify(x),turn=v.turn
      assert.equal(G.extraReason(x,id),'')
      assert.equal(JSON.stringify(x),before,'extra preview is not a commit')
      const at=v.events.length
      // A real physical extra card commits immediately before its receipt.
      ok(attempted(x,id))
      assert.deepEqual(shadow(v),empty,mode+' '+id)
      assert.equal(v.turn,turn)
      const events=v.events.slice(at),ctx=events.find(e=>e.type==='card-start'&&e.id===id)
      assert(ctx&&ctx.instanceId===id)
      if(id===contract){
        assert(events.some(e=>e.type==='damage'&&e.source===id&&e.final>0))
        assert(v.excluded.includes(id))
      }else{
        assert.equal(v.summon.id,id);assert(v.summon.frozen.excluded.includes(id))
        assert(events.some(e=>e.type==='summon'&&e.id===id))
        ok(G.dispatch(x,{type:'dismissSummon'}))
        assert(!v.summon);assert.deepEqual(shadow(v),empty)
        assert.equal(v.turn,turn);assert(v.excluded.includes(id))
      }
      const locked=held(x,wing)
      assert(G.cardReason(x,x.battle.hand.indexOf(locked)),mode+' old full-slot admission must not survive extra card')
      const used=JSON.stringify(x)
      assert(!attempted(x,id).ok);assert.equal(JSON.stringify(x),used)
    }
    // Before any real Butterfly has been used, an extra card is not a turn
    // end and must retain both of the naturally earned ordinary school buffs.
    ok(attempted(ordinary,contract));assert.deepEqual(shadow(ordinary.battle),[100,100,true,true,false])
    // Ordinary non-card menu actions are not a next card.
    const potion=clone(s);potion.hp=Math.max(1,potion.maxhp-100);potion.potions=1
    ok(G.dispatch(potion,{type:'potion'}));assert.deepEqual(shadow(potion.battle),full)
    console.log(mode+': real extra-deck contract and summon, dismissal, unavailable/overheated/invalid input, ordinary pre-chain and non-card potion.')
    const invalid=held(s,crescent),raw=JSON.stringify(s)
    assert.match(G.cardReason(s,b.hand.indexOf(invalid)),/排热/);assert(!cast(s,invalid).ok);assert.equal(JSON.stringify(s),raw)
    const offering=held(s,offer),before=JSON.stringify(s)
    assert(!cast(s,offering,[offering]).ok);assert.equal(JSON.stringify(s),before,'invalid discard keeps chain')
    for(const [id,expected] of [[dawn,[50,0]],[double,[25,25]],[link,[0,0]],[null,[0,0]]]){
      const x=clone(s)
      if(id){const uid=held(x,id),before=JSON.stringify(x),p=plan(x,uid);assert.equal(JSON.stringify(x),before,'lookahead is not a commit')
        if(id!==link)assert.deepEqual([p.sun,p.moon],expected)
        ok(cast(x,uid))
      }else ok(G.endTurn(x))
      assert.deepEqual([x.battle.sun,x.battle.moon,...buffs(x.battle),!!x.battle.butterflyChain],[...expected,false,false,false],mode+': '+id)
    }
  }

  for(const from of families)for(const to of families){
    if(from===to)continue
    const s=clone(base),b=start(s,from)
    Object.assign(b,{heat:55,heatUsed:12,gems:2,sand:1,focus:22,block:34})
    b.enemies[0].oboroMarks=3
    if(from==='daggers')Object.assign(b,{sun:85,moon:100,moonTurn:b.turn,shadowDouble:true})
    const weapon=s.equipment.weapon, stats=JSON.stringify([s.atk,s.def,s.items])
    const before=JSON.stringify([meters(b),buffs(b),b.arm,b.hand,b.entered,s.rng])
    assert(!G.dispatch(s,{type:'equip',uid:weapon}).ok)
    assert(!A.swap(s,{link:{family:from}},{}).ok)
    assert.equal(JSON.stringify([meters(b),buffs(b),b.arm,b.hand,b.entered,s.rng]),before)
    castId(s,'link_weapon_'+to)
    assert.equal(b.arm,to);assert.deepEqual(meters(b),[0,0,false])
    assert.deepEqual(buffs(b),[false,from==='daggers'])
    assert.deepEqual([b.heat,b.heatUsed,b.heatCap,b.gems,b.sand,b.focus,b.block,b.enemies[0].oboroMarks],[55,0,200,2,1,22,34,3])
    assert.equal(s.equipment.weapon,weapon);assert.equal(JSON.stringify([s.atk,s.def,s.items]),stats)
    castId(s,'link_weapon_'+from)
    assert.deepEqual([b.arm,...meters(b)],[from,0,0,false])
    pairs++
  }
  // The one-time historical battle reader must preserve a legacy partial bar,
  // discard an old inactive balance and retain an already-earned turn stamp.
  const s=j.state,b=start(s,'daggers')
  Object.assign(b,{heat:55,heatUsed:10,sun:75,moon:100,moonTurn:b.turn,shadowDouble:true})
  b.draw.push(...b.hand.splice(0));const link=give(s,'link_weapon_greatsword')
  j.save()
  const key=saveSlot(mode),pre=storage.getItem(key);assert(!JSON.parse(pre).state.battle)
  const raw=legacyBattleFixture(pre,s);storage.setItem(key,raw)
  fixtures.push({mode,key,raw})
  const loaded=journey(mode,storage);assert(loaded.saved&&!loaded.blocked);loaded.begin()
  const r=loaded.state,lb=r.battle
  assert.deepEqual(meters(lb),[75,100,true]);assert(lb.hand.includes(link))
  ok(cast(r,link));loaded.save()
  assert.equal(storage.getItem(key),raw,'legacy original remains untouched during play');storage.setItem(key,legacyBattleFixture(pre,r))
  const swapped=journey(mode,storage);assert(swapped.saved&&!swapped.blocked);swapped.begin()
  assert.deepEqual([swapped.state.battle.arm,...meters(swapped.state.battle),...buffs(swapped.state.battle)],['greatsword',0,0,false,false,true])
  const legacy=JSON.parse(storage.getItem(key))
  Object.assign(legacy.state.battle,{sun:100,moon:65,sunTurn:null,moonTurn:null,shadowDouble:true})
  storage.setItem(key,JSON.stringify(legacy))
  const restored=journey(mode,storage);assert(restored.saved&&!restored.blocked)
  assert.deepEqual([...meters(restored.state.battle),...buffs(restored.state.battle)],[0,0,false,false,false])
}
// Katana plugs into the same actual swap without treating its earned
// round cap as a meter. Save an active, naturally earned rank in both modes.
for(const mode of modes){
  const storage=store(),j=journey(mode,storage);j.begin();unlock(j)
  const s=j.state,b=start(s,'katana')
  for(let n=0;n<6&&b.bookGauge<100;n++)castId(s,'katana_basic')
  assert.equal(b.bookGauge,100)
  castId(s,'katana_retreat')
  castId(s,'katana_basic')
  const snapshot=x=>[x.arm,x.bookRank,x.bookGauge,x.bladeCap,x.heat,x.heatUsed,x.heatCap]
  const active=snapshot(b)
  assert.deepEqual(active.slice(0,4),['katana',1,50,100])
  const before=JSON.stringify(b)
  assert(!A.swap(s,{link:{family:'katana'}},{}).ok)
  assert.equal(JSON.stringify(b),before)
  const uid=give(s,'link_style_oath')
  j.save();const pre=storage.getItem(saveSlot(mode));assert(!JSON.parse(pre).state.battle);storage.setItem(saveSlot(mode),legacyBattleFixture(pre,s))
  const loaded=journey(mode,storage);assert(loaded.saved&&!loaded.blocked);loaded.begin()
  assert.deepEqual(snapshot(loaded.state.battle),active)
  ok(cast(loaded.state,uid))
  assert.deepEqual(snapshot(loaded.state.battle),['greatsword',0,0,100,active[4],active[5],active[6]+100])
  loaded.save()
  const key=saveSlot(mode),old=JSON.parse(legacyBattleFixture(pre,loaded.state))
  old.state.battle.bookRank=3;old.state.battle.bookGauge=100
  storage.setItem(key,JSON.stringify(old))
  const restored=journey(mode,storage);assert(restored.saved&&!restored.blocked)
  assert.deepEqual(snapshot(restored.state.battle),snapshot(loaded.state.battle))
  restored.begin()
  castId(restored.state,'link_weapon_katana')
  assert.deepEqual(snapshot(restored.state.battle).slice(0,4),['katana',0,0,100])
  ok(G.endTurn(restored.state))
  assert.equal(restored.state.battle.bladeCap,0)
}
console.log('Katana gauge: same-family refusal and battle save, genuine hot swaps, inactive legacy load, and earned cap expiry in both modes passed.')
const seed=journey('all-cards',store());seed.begin();unlock(seed)
function battle(f='daggers'){const s=clone(seed.state);start(s,f);return s}
for(const id of ['link_random_cold','link_random_hot','link_style_forge','link_reset','link_mirror_water']){
  const s=battle(),b=s.battle
  Object.assign(b,{heat:50,heatUsed:10,sun:100,moon:90,sunTurn:b.turn,shadowDouble:true})
  if(id==='link_reset')b.entered=['katana']
  const uid=give(s,id)
  ok(cast(s,uid))
  assert.notEqual(b.arm,'daggers',id);assert.deepEqual(meters(b),[0,0,false],id)
  assert.deepEqual(buffs(b),[true,false])
  assert.deepEqual([b.heatCap,b.heat,b.heatUsed],[200,50,catalog.cards[id].link.keep?10:0])
}
{
  const s=battle(),b=s.battle
  Object.assign(b,{heat:40,sun:60,moon:100,moonTurn:b.turn,shadowDouble:true})
  const copy=give(s,'katana_mirror_copy');(b.kept??={})[copy]=true
  const link=give(s,'link_weapon_greatsword');ok(cast(s,copy,[link]))
  assert.deepEqual([b.arm,...meters(b),...buffs(b)],['daggers',60,100,true,false,true]);assert(b.discard.includes(link))
}
{
  // A previously earned retention saved before the mirror rewrite still works. Only eligible 日影/月影 moves may act off-weapon.
  for(const [id,expectedHits] of [[dawn,2],[wheel,6],[crescent,1],[gate,1],[ramp,0],[lantern,0],[fence,0],[double,0],[chilian,0],[drop,0],[bank,0]]){
    const s=battle(),b=s.battle
    Object.assign(b,{heat:55,sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn,block:10})
    const uid=give(s,id);(b.kept??={})[uid]=true
    castId(s,'link_weapon_greatsword');assert(b.hand.includes(uid)&&b.carried[uid]==='daggers')
    const held=JSON.stringify([b.sun,b.moon,b.sunTurn,b.moonTurn,b.heat,b.heatUsed,b.block,s.rng])
    if(!expectedHits){
      assert(!cast(s,uid).ok,id);assert.equal(JSON.stringify([b.sun,b.moon,b.sunTurn,b.moonTurn,b.heat,b.heatUsed,b.block,s.rng]),held)
      continue
    }
    const p=plan(s,uid);assert.equal(p.hits,expectedHits,id);assert.equal(p.price.mode,catalog.cards[id].move.school==='sleight'?'cool':'heat',id)
    ok(cast(s,uid));assert.deepEqual(meters(b),[0,0,false]);assert.deepEqual(buffs(b),[true,true])
    assert(!b.hand.includes(uid));assert(b.piles.daggers.discard.includes(uid)||b.piles.daggers.excluded.includes(uid))
    castId(s,'link_weapon_daggers')
    assert.deepEqual(meters(b),[0,0,false]);assert.deepEqual(buffs(b),[true,true])
    castId(s,dawn);assert.equal(b.sun,50);assert(G.combos.sunlit(b))
    ok(G.endTurn(s));assert.equal(b.sun,50);assert.deepEqual(buffs(b),[false,false])
  }
}
{
  // A legal twenty-card deck and its ordinary seed-37 draws. No created, sought or forced cards.
  const s=clone(seed.state),link='link_weapon_greatsword'
  ok(G.dispatch(s,{type:'armWeapon',family:'daggers'}))
  const deck=[double,double,double,dawn,dawn,crescent,crescent,stone,stone,stone,gate,gate,gate,bank,bank,bank,link,link,link,wheel]
  ok(G.dispatch(s,{type:'weaponDeck',family:'daggers',cards:deck}))
  s.rng=37
  ok(G.startBattle(s,{zone:0,node:1,type:'战斗',encounterIndex:0,monsters:['court_bull']}))
  const b=s.battle
  b.sparring='infinite';Object.assign(s,{atk:100,crit:0})
  const drawn=id=>{const at=b.hand.findIndex(uid=>G.katana.origin(s,uid)===id);assert(at>=0,id);ok(G.dispatch(s,{type:'play',index:at}))}
  for(const id of [double,dawn,double,gate,stone,bank])drawn(id)
  assert.deepEqual([b.heat,b.sun,b.moon,b.obsidian,b.sunAttack.percent,G.actorAtk(s)],[60,100,100,25,100,225])
  drawn(link);assert.deepEqual(meters(b),[0,0,false])
  assert.equal(G.actorAtk(s),225)
  const uid=b.hand.find((id,i)=>{
    const d=G.definition(s,id)
    return d.family==='greatsword'&&d.move?.power&&!G.cardReason(s,i)&&plan(s,id).hits===1
  });assert(uid)
  const p=plan(s,uid),before=b.events.length
  const control=clone(s)
  control.battle.obsidian=0;control.battle.sunAttack=null
  const hit=state=>{ok(cast(state,uid));const h=state.battle.events.slice(before).filter(e=>e.type==='damage'&&e.skillId===uid);assert.equal(h.length,1);return h[0]}
  assert.deepEqual([p.price.mode,p.hits],['heat',1])
  const plain=hit(control),boosted=hit(s)
  assert(Math.abs(boosted.raw-225*p.power/100)<1e-6)
  assert(Math.abs(boosted.raw/plain.raw-2.25)<1e-8)
  for(const attack of [200,200,100]){ok(G.endTurn(s));assert.equal(G.actorAtk(s),attack)}
  console.log('曜石 + 蓄阳 → 大剑:',JSON.stringify({atk:225,baseRaw:plain.raw,raw:boosted.raw,baseFinal:plain.final,final:boosted.final,hits:1}),'(same roll, not a universal final-damage multiplier)')

}
{
  // With a foreign native guard on the source card, a borrowed face must not
  // create a parked dagger gauge or awaken a gated attack. Neither the choice
  // nor an unsuccessful activation can transfer its card into another deck.
  for(const id of [ramp,lantern]){
    const s=battle('katana'),b=s.battle
    Object.assign(b,{heat:55,sun:0,moon:0,sunTurn:b.turn,moonTurn:b.turn})
    const victim=give(s,id),keep=give(s,'katana_mirror_keep')
    ok(cast(s,keep,[victim]));assert(b.hand.includes(victim)&&b.hand.includes(keep))
    const at=b.events.length;assert(G.combos.plan(s,G.definition(s,keep),b.hand.indexOf(keep)).fizzle)
    ok(cast(s,keep))
    assert.equal(b.arm,'katana');assert(!b.events.slice(at).some(e=>e.type==='damage'||e.type==='lanterns'||e.type==='stance-start'))
    assert.deepEqual([...meters(b),...buffs(b)],[0,0,false,true,true])
  }
}
{
  // A retained sleeve with 月华 may cool even at zero. Queued cards must still
  // meet their own pre-cast resource gates instead of spending carried stamps.
  const s=battle(),b=s.battle,sleeve=catalog.arsenal.styles.sleight.cards[6],counter=catalog.arsenal.styles.sleight.cards[4]
  Object.assign(b,{heat:0,heatUsed:0,sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn})
  const [batch,finisher,guard,ward]=[sleeve,drop,counter,gate].map(id=>give(s,id))
  b.kept=Object.fromEntries([batch,finisher,guard,ward].map(id=>[id,true]))
  castId(s,'link_weapon_greatsword')
  assert.deepEqual([b.arm,...meters(b),...buffs(b)],['greatsword',0,0,false,true,true])
  assert([batch,finisher,guard,ward].every(id=>b.carried[id]==='daggers'&&b.hand.includes(id)))
  const at=b.events.length,turn=b.turn
  const r=ok(cast(s,batch,[finisher,guard,ward]));assert(!r.forcedTurn)
  const events=b.events.slice(at)
  assert.equal(events.filter(e=>e.fizzle&&e.sleeve).length,2)
  assert.deepEqual([...new Set(events.filter(e=>e.type==='damage').map(e=>e.skillId))],[ward])
  assert(!b.isshin&&!b.counterReady);assert.equal(b.turn,turn)
  assert.deepEqual([b.heat,b.heatUsed,...meters(b),...buffs(b)],[0,0,0,0,false,true,true])
  assert.equal(b.block,G.actorAtk(s));assert([finisher,guard,ward].every(id=>b.piles.daggers.discard.includes(id)))
}
console.log('Gauges:',pairs,'campaign / ordered weapon pairs; rejected gear and no-op swaps, hot/cold/random/reset transfers, legacy retained cards and current mirror restrictions, both save slots and attack expiry passed.')
// Optional: serve dist/ on loopback, then run with --browser http://127.0.0.1:8000.
if(process.argv[2]==='--browser'){
  const origin=new URL(process.argv[3])
  assert(['localhost','127.0.0.1','[::1]'].includes(origin.hostname))
  const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-zygote','--disable-audio-output','--mute-audio','--js-flags=--max-old-space-size=448','--renderer-process-limit=1','--disable-background-networking','--disk-cache-size=0','--disable-gpu-shader-disk-cache','--num-raster-threads=1','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  try{
    const selected=process.argv[4]
    for(const f of chainFixtures.filter(f=>!selected||selected===f.mode)){
      const page=await browser.newPage({viewport:{width:768,height:432},deviceScaleFactor:.65,serviceWorkers:'block',reducedMotion:'reduce'})
      await page.route('**/*',r=>r.request().resourceType()==='media'||/\/(?:audio|music)\/(?!tracks\.js(?:$|\?))/.test(r.request().url())?r.abort():r.continue())
      await page.addInitScript(({key,raw})=>{
        if(!localStorage.getItem(key))localStorage.setItem(key,raw)
        for(const C of [window.OscillatorNode,window.AudioBufferSourceNode])if(C)C.prototype.start=function(){}
      },f)
      try{
        page.setDefaultTimeout(90000)
        await page.goto(new URL('/?mode='+f.mode,origin).href,{waitUntil:'domcontentloaded'})
        await page.locator('body.ready #play').waitFor()
        await page.locator('#configBtn').click();await page.selectOption('#quality','0');await page.locator('#motion').setChecked(false);await page.locator('#resume').click()
        await page.locator('#play').click()
        const bars=page.locator('#resources .shadowGauges [role=meter]')
        const read=()=>bars.evaluateAll(a=>a.map(e=>Number(e.getAttribute('aria-valuenow'))))
        await bars.first().waitFor();assert.deepEqual(await read(),[100,100])
        for(const [name,expected,extra] of [['绯翅',[100,100]],['翼展',[100,100]],['Boss契约',[0,0],true],['映轮',[25,25]]]){
          const selector=extra?'#remedies [data-act="bossCard boss_lord_0"]':'#hand [data-name="'+name+'"]'
          const card=page.locator(selector).first()
          await page.waitForFunction(()=>!document.querySelector('#battle')?.classList.contains('busy'),null,{timeout:90000})
          console.log(f.mode,'before',name,await read())
          assert.notEqual(await card.getAttribute('aria-disabled'),'true')
          assert.notEqual(await card.getAttribute(extra?'data-act':'data-i'),null)
          await card.click()
          await page.waitForFunction(selector=>{
            const b=document.querySelector('#battle')
            return b?.classList.contains('busy')||!document.querySelector(selector)||
              [...document.querySelectorAll('#resources .shadowGauges [role=meter]')].some(e=>Number(e.getAttribute('aria-valuenow'))<100)
          },selector,{timeout:15000})
          await page.waitForFunction(()=>!document.querySelector('#battle')?.classList.contains('busy'),null,{timeout:90000})
          assert.deepEqual(await read(),expected,f.mode+' '+name)
          if(process.env.SHADOW_QA_DIR){
            const file=process.env.SHADOW_QA_DIR+'/'+f.mode+'-'+name
            const hud=await page.locator('#resources').innerText()
            fs.writeFileSync(file+'.json',JSON.stringify({name,slots:await read(),hud}))
            await page.screenshot({path:file+'.jpg',type:'jpeg',quality:68,timeout:45000})
          }
        }
        assert.equal(await page.evaluate(key=>localStorage.getItem(key),f.key),f.raw,'no mid-battle storage write')
        console.log(f.mode+': played real 绯翅 → 翼展 → Boss契约 → 映轮 on the HUD: 100/100 → 100/100 → 0/0 → 25/25; unchanged checkpoint.')
      }finally{await page.close()}
    }
    for(const f of selected?[]:fixtures){
      const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:.65,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
      page.setDefaultTimeout(90000)
      const errors=[];page.on('pageerror',e=>errors.push(e.message))
      await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw)},f)
      await page.goto(new URL('/?mode='+f.mode,origin).href,{waitUntil:'domcontentloaded'})
      const begin=async()=>{await page.waitForFunction(()=>document.body.classList.contains('ready'));await page.locator('#play').tap()}
      await begin()
      const bars=page.locator('#resources .shadowGauges [role=meter]')
      await bars.first().waitFor();assert.deepEqual(await bars.evaluateAll(a=>a.map(e=>e.getAttribute('aria-valuenow'))),['75','100'])
      const card=page.locator('#hand [data-i="0"]');assert.equal(await card.getAttribute('data-name'),'冷切·大剑')
      await card.tap();await card.tap()
      await bars.first().waitFor({state:'detached'})
      assert.equal(await page.locator('#resources [role=meter][aria-label="武器热量"]').getAttribute('aria-valuenow'),'55')
      await page.reload({waitUntil:'domcontentloaded'});await begin();await page.locator('#hand [data-i]').first().waitFor()
      await bars.first().waitFor();assert.deepEqual(await bars.evaluateAll(a=>a.map(e=>e.getAttribute('aria-valuenow'))),['75','100'])
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),f.key),f.raw)
      assert.deepEqual(errors,[])
      console.log(f.mode+': landscape touch, 75/100 → no shadow bars; active switch reached greatsword; reload restored original legacy daggers, heat and gauges.')
      await page.close()
    }
  }finally{await browser.close()}
}
