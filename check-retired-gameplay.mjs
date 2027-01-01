import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
// Run the shipped rules/loader rather than constructing a replacement model.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {runInContext} from 'node:vm'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const file=n=>fs.readFileSync(new URL('./dist/'+n,import.meta.url),'utf8')
// The catalogue is installed once, after every rule hook is in place.
const {box}=loadTestRules(n=>file(n)+(n==='rules/combat-rules.js'?`
{const own=EclipseCombat.withoutMana
globalThis.catalogInstalls=0
EclipseCombat.withoutMana=data=>{globalThis.catalogInstalls++;return own(data)}}`:''))
assert.equal(box.catalogInstalls,1,'catalogue installs at startup')
// withoutMana owns a full JSON copy: scrub active branches without constructing
// another catalog, while history, caller data, and stripMana's public copies stay independent.
{
  const R=box.EclipseCombat, realmJSON=runInContext('JSON',box), parse=realmJSON.parse
  const nested={mp:1,kept:[{maxmp:1,mana:2,maxMana:3,mpCost:4,manaCost:5,MP:6}]}
  const unusual=JSON.parse('{"__proto__":{"mpCost":1,"ok":7},"constructor":{"mana":2,"ok":8}}')
  const source={cards:{a:{nested,unusual},b:nested},equipment:{held:nested},changeLog:[nested],other:nested}
  const before=JSON.stringify(source)
  let owned, out
  try {
    realmJSON.parse=function(...args){
      const x=Reflect.apply(parse,this,args)
      if(x?.cards?.a?.unusual)owned=[x.cards,x.cards.a.nested,x.equipment,x.equipment.held]
      return x
    }
    out=R.withoutMana(source)
  }finally{realmJSON.parse=parse}
  // If the normalizer takes a private JSON copy, it must reuse the already-owned branches.
  if(owned){
    for(const [i,item] of [out.cards,out.cards.a.nested,out.equipment,out.equipment.held].entries()){
      assert.equal(item,owned[i],'do not rebuild an already-owned catalog branch')
    }
  }
  assert.equal(JSON.stringify(out.cards.a.nested),'{"kept":[{"MP":6}]}')
  assert.equal(JSON.stringify(out.cards.a.unusual),'{"__proto__":{"ok":7},"constructor":{"ok":8}}')
  assert.equal(out.resourceRulesVersion,'no-mana-v1')
  assert.equal(out.changeLog[0].kept[0].manaCost,5)
  assert.equal(out.other.mp,1)
  out.cards.a.nested.kept[0].MP=-1
  assert.equal(out.equipment.held.kept[0].MP,6)
  assert.equal(out.cards.b.kept[0].MP,6)
  const next=R.withoutMana(source),externalCopy=R.stripMana(source.cards)
  externalCopy.a.nested.kept[0].MP=-2
  assert.equal(next.cards.a.nested.kept[0].MP,6)
  assert.equal(JSON.stringify(source),before)
}
const {G,catalog,createJourney,saveSlot}=await import('./dist/rpg.js')
const world=JSON.parse(file('rules/world-map.json')),area=JSON.parse(file('area.json'))
const clone=x=>JSON.parse(JSON.stringify(x))
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
const make=(mode,store=storage())=>createJourney(world,buildMap(area),store,221,mode)
const gone=['green_common','green_charm'],kept=['green_steal','green_lord_0','gold_trophy']
assert(gone.every(id=>!catalog.cards[id]))
assert(kept.every(id=>catalog.cards[id]))
assert(!catalog.progression.skills.charm&&catalog.progression.skills.steal)
assert(!G.relics.forge&&!G.relics.requirement)
for(const monster of Object.values(catalog.monsters)){
 for(const k of ['firstRewards','victoryRewards','stealRewards','drops','shop']){
  for(const r of monster[k]||[])assert(!gone.includes(r.id)&&!gone.includes(r.card),monster.id+':'+k)
 }
}
const receipt=(id,name)=>({id,name,kind:'material',amount:1})
const oldCards=[receipt('green_common','通用绿卡'),receipt('green_charm','魅惑突破素材'),receipt('green_steal','偷盗突破素材')]
function inject(at){
 at.permanent.charmUnlocked=true;at.skillGrowth.charm={level:4,xp:8}
 at.charmUnlockVersion=1
 for(const id of gone){at.souls.green[id]=12;at.resourceCardsSeen[id]=true}
}
const fixtures=[]
for(const mode of ['all-cards','challenge']){
 const key=saveSlot(mode),store=storage(),j=make(mode,store);j.begin()
 const s=j.state,weapon=s.items.find(g=>g.uid===s.equipment.weapon)
 s.gold=900;s.materials=8;s.fragments.lord_0=12;s.permanent.stealUnlocked=true
 s.skillGrowth.steal={level:1,xp:5};s.souls.green.green_steal=4;s.souls.green.green_lord_0=3;s.souls.gold.gold_trophy=2
 // An equipment UID of a previously crafted item has exactly the same shape
 // as a found weapon. Its source must not change its stats or mastery.
 const oldGear=G.makeGear(s,0,'weapon','common','刀','corridor_stillwater_blade')
 G.giveGear(s,oldGear);oldGear.upgrade=3;s.equipmentMastery[oldGear.templateId]={version:2,stage:1,xp:4,claimed:false}
 s.cardRewards=[];assert(G.saveCheckpoint(s).ok);j.save()
 const saved=JSON.parse(store.getItem(key));inject(saved.state);inject(saved.state.checkpoint)
 saved.state.cardRewards=clone(oldCards)
 saved.receipt=null
 const expectedDeck=clone(s.loadouts),items=clone(s.items),mastery=clone(s.equipmentMastery)
 const raw=JSON.stringify(saved);fixtures.push({mode,key,raw,weapon:weapon.uid,battle:false})
 store.setItem(key,raw)
 const resumed=make(mode,store);assert(resumed.saved&&!resumed.incompatible&&!resumed.blocked);resumed.begin()
 const r=resumed.state
 for(const at of [r,r.checkpoint]){
  assert(!at.permanent.charmUnlocked&&!at.skillGrowth.charm)
  assert(gone.every(id=>!at.souls.green[id]&&!at.resourceCardsSeen[id]))
  assert.equal(at.souls.green.green_steal,4)
  assert.deepEqual(clone(at.loadouts),expectedDeck);assert.deepEqual(clone(at.items),items)
  assert.deepEqual(clone(at.equipmentMastery),mastery)
 }
 assert.equal(r.materials,8);assert.equal(r.fragments.lord_0,12)
 const funds=()=>JSON.stringify([r.gold,r.materials,r.fragments,r.items,r.skillGrowth,r.souls])
 for(const a of [{type:'forge',id:'solo_katana_01'},{type:'charm'},{type:'upgradeSkill',id:'charm'},{type:'exchange',bossId:'lord_0',id:'common'}]){
  const before=funds();assert(!resumed.dispatch(a).ok);assert.equal(funds(),before)
 }
 for(const id of gone){
  assert(!G.grantCard(r,id).ok);assert.equal(G.world.grant(r,{kind:'card',id,amount:1}),false)
  assert(!G.arsenal.edit(r,{family:'katana',cards:[...r.deck.slice(1),id]}).ok)
 }
 assert(resumed.dispatch({type:'upgrade',uid:weapon.uid}).ok)
 assert.equal(r.materials,7);assert.equal(r.gold,870)
 assert(resumed.dispatch({type:'upgradeSkill',id:'steal'}).ok)
 assert.equal(r.skillGrowth.steal.level,2);assert.equal(r.souls.green.green_steal,3)
 assert(resumed.dispatch({type:'exchange',bossId:'lord_0',id:'material'}).ok)
 assert.equal(r.souls.green.green_lord_0,4);assert.equal(r.fragments.lord_0,9)
 assert(resumed.dispatch({type:'sellGold',id:'gold_trophy'}).ok);assert.equal(r.gold,894)
 const shop=clone(r);Object.assign(shop,{zone:1,lv:40,safe:true,chapterOneCleared:true})
 const equipmentId='relic_bow_1',before=shop.gold
 assert(G.dispatch(shop,{type:'buyEquipment',id:equipmentId}).ok)
 assert.equal(shop.items.at(-1).templateId,equipmentId);assert.equal(shop.gold,before-catalog.equipment[equipmentId].price)
 // Resume an actual field battle, including old non-playable catalog snapshots.
 resumed.enter(resumed.map.zones.get(1).cells.find(t=>t.cell===1),0)
 assert(r.battle);resumed.save()
 assert.equal(JSON.parse(store.getItem(key)).state.battle,null)
 const old=JSON.parse(legacyBattleFixture(store.getItem(key),r));inject(old.state);inject(old.state.checkpoint)
 const b=old.state.battle;b.aux??={};b.aux.charm=true;b.charmCooldown=3;b.challengeStats.charmKills=1
 b.rulesData.skills.charm={maxLevel:5}
 for(const id of gone)b.cardData[id]={id,kind:'material',type:'green'}
 for(const mon of Object.values(b.monsterData))if(mon.demoStats?.victoryRewards)mon.demoStats.victoryRewards.unshift({id:'green_common',amount:1})
 const piles=clone([b.hand,b.draw,b.discard,b.excluded]);const oldRaw=JSON.stringify(old)
 // One UI fixture is pre-break, one is in the legal shattered interval.
 if(mode==='challenge')old.state.battle.enemies[b.enemyIndex].shattered=true
 fixtures.push({mode,key,raw:JSON.stringify(old),battle:true})
 store.setItem(key,oldRaw)
 const fight=make(mode,store);assert(fight.saved&&!fight.blocked);fight.begin()
 const f=fight.state;assert.deepEqual(clone([f.battle.hand,f.battle.draw,f.battle.discard,f.battle.excluded]),piles)
 for(const id of gone)assert(!G.definition(f,id)&&!G.canAcquireCardDrop(f,id))
 const health=[f.hp,f.battle.hp,f.battle.turn,f.rng]
 assert(!G.useSkill(f,'charm').ok&&!fight.dispatch({type:'charm'}).ok)
 assert.deepEqual([f.hp,f.battle.hp,f.battle.turn,f.rng],health)
 for(let i=0;f.battle&&i<100;i++)assert(fight.dispatch({type:'auto'}).ok)
 assert(!f.battle&&fight.receipt?.outcome==='win')
 assert(!(fight.receipt.cards||[]).some(v=>gone.includes(v.id))&&!(fight.receipt.drops||[]).some(v=>gone.includes(v.id)))
 const sheet=G.cleanRewardReceipt({cards:clone(oldCards),drops:clone(oldCards),unlocks:['技能 · 魅惑','技能 · 偷盗']})
 assert.deepEqual(sheet.cards.map(c=>c.id),['green_steal']);assert.deepEqual(sheet.drops.map(c=>c.id),['green_steal']);assert.deepEqual(sheet.unlocks,['技能 · 偷盗'])
 assert(G.loadCheckpoint(f).ok);assert(!f.permanent.charmUnlocked&&!f.skillGrowth.charm)
}
console.log('All Cards + Challenge: fresh catalog, compatible live/checkpoint/battle saves, gear & mastery, real battle victory, wallet, exchanges, buying, selling, Steal and enhancement passed.')
await import('./check-boss-goals.mjs')
if(process.argv.includes('--browser'))await (await import('./check-retired-gameplay-browser.mjs')).checkBrowser(fixtures)
