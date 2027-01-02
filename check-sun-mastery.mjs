import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {fujinoPost} from './dist/outer-wall-plan.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
if(!globalThis.SoulGame?.arsenal)loadTestRules(read)
const {G,createJourney,catalog,saveSlot}=await import('./dist/rpg.js')
const {sunStrike,shadowDouble}=await import('./dist/rules/katana-schools.js')
const {prepareRankedCrown}=await import('./test-checkpoint-loss.mjs')
const {deckDraft,deckLibrary}=await import('./dist/deck-editor.js')
const {cardSource}=await import('./dist/card-view.js')
const {feats}=await import('./dist/satchel.js')
const world=JSON.parse(read('rules/world-map.json')),area=JSON.parse(read('area.json'))
const clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>assert.deepEqual(clone(a),clone(b))
const own=s=>s.souls.red[sunStrike]||0
const ids=['relic_daggers_1','relic_daggers_4','relic_daggers_7']
const names=['残月双钩','双城烛','昼夜书签']
const oldThird=['arts_twilight_3','arts_twilight_6','arts_twilight_9']
const key=saveSlot('challenge'),mem=new Map()
const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)}
const open=(mode='challenge',db=storage)=>createJourney(world,buildMap(area),db,221,mode)
const ok=r=>assert(r.ok,r.reason)
const go=(j,t)=>{const r=j.enter({x:t.x,y:t.h,z:t.z},0);assert.notEqual(r?.ok,false,r?.reason)}
const act=(j,a)=>ok(j.dispatch(a))
assert.deepEqual(Array.from(catalog.progression.acquisition.masteryThresholds),[12,25,45])
const finish=j=>{
  for(let i=0;j.state.battle&&i<150;i++)act(j,{type:'auto'})
  assert.equal(j.receipt?.outcome,'win')
  const r=clone(j.receipt);j.leave();return r
}
for(let i=0;i<ids.length;i++){
  const t=catalog.equipment[ids[i]]
  assert.equal(t.name,names[i]);assert.equal(t.mastery.shifts[2],oldThird[i]);assert(cardSource(sunStrike).includes(t.name))
}
assert(cardSource(shadowDouble).includes('收藏直接解锁'))
assert(!G.canAcquireCardDrop(open('challenge',null).state,sunStrike))
const j=open(),s=j.state;j.begin()
assert.equal(own(s),0);assert(!j.dispatch({type:'armWeapon',family:'daggers'}).ok)
const home=fujinoPost(j.map,s)
const chest=(r,c)=>{go(j,j.map.zones.get(r).cells.find(t=>t.cell===c));ok(j.interact())}
prepareRankedCrown({G,j,home,go:t=>go(j,t),chest})
go(j,j.map.zones.get(26).bossTile);ok(j.interact());finish(j)
assert(s.chapterOneCleared);assert.equal(own(s),0)
const port=j.map.ports.find(p=>p.to===1&&p.room===56)
go(j,port.cell);if(!j.passage())ok(j.interact())
const passage=j.passage(),target=j.area(1).ports.find(p=>p.to===0&&p.room===passage.dest&&p.dest===passage.room)
ok(j.travel(1,{x:target.cell.x,y:target.cell.h,z:target.cell.z},0))
console.log('legitimate arrival',s.lv,s.gold,s.zone)
const rest=j.map.zones.get(0).cells[0]
go(j,rest)
assert(G.shopAvailable(s));assert(s.safe)
act(j,{type:'buyEquipment',id:ids[0]})
const item=s.items.find(g=>g.templateId===ids[0]);assert(item)
act(j,{type:'equip',uid:item.uid})
assert.equal(own(s),0);assert.equal(s.souls.red[shadowDouble],3)
assert.equal(s.loadouts.daggers.length,20)
assert(deckDraft(s,'daggers').addReason(sunStrike))
console.log('legal first purchase',item.name,s.gold,s.lv)
// Each source must be obtained through the shop or real loot, rather than
// enabling a new family through teaching/loan equipment.
const keys=Object.keys(s.loadouts)
const initial=clone(s.loadouts)
function repose(j,t){go(j,t);assert(j.interact().rest)}
function moveTo(j,zone,t){const r=j.travel(zone,{x:t.x,y:t.h,z:t.z},0);assert.notEqual(r?.ok,false,r?.reason)}
function train(j,weapon,targetLevel=0){
  const st=j.state;let total=0
  for(let n=0;n<170&&(st.equipmentMastery[weapon]?.stage<3||!st.equipmentMastery[weapon]||st.lv<targetLevel);n++){
    repose(j,home)
    const tile=j.map.zones.get(875).cells[0],pos={x:tile.x,y:tile.h,z:tile.z};go(j,tile)
    for(let m=0;m<3000&&!st.battle;m++){
      const {x,z}=pos;j.map.walk(pos,(m%20<10?1:-1)*.125,0);j.enter(pos,0)
      j.walkRisk(pos,0,Math.hypot(pos.x-x,pos.z-z))
    }
    assert(st.battle?.encounterContext.roaming)
    const p=clone(st.equipmentMastery[weapon]||{stage:0,xp:0})
    const before=own(st),last=finish(j),after=st.equipmentMastery[weapon]
    if(p.stage<3){
      assert.equal(last.mastery.equipmentId,weapon)
      total+=last.mastery.xp
      if(after.stage===3){
        assert.equal(last.mastery.steps.at(-1).id,catalog.equipment[weapon].mastery.shifts[2])
        assert(total>=82&&total-last.mastery.xp<82)
        assert.equal(last.mastery.steps.at(-1).bonus,sunStrike)
        assert.equal(own(st),before+1)
        assert(last.drops.some(v=>v.id===sunStrike&&v.amount===1&&v.sources.some(o=>o.equipmentId===weapon&&o.stage===3)))
        assert.match(feats(last),/额外习得.*蓄阳/)
      } else {assert.equal(own(st),before)}
      console.log('mastery',weapon,after.stage,after.xp,st.lv,own(st))
    } else assert.equal(own(st),before)
  }
  assert(st.equipmentMastery[weapon].stage===3&&st.lv>=targetLevel)
}
act(j,{type:'buyEquipment',id:ids[1]})
assert.equal(own(s),0)
moveTo(j,0,home)
repose(j,home)
train(j,ids[0])
assert.equal(own(s),1)
assert.equal(s.souls.red[shadowDouble],3)
eq(s.loadouts,initial)
const firstDraft=deckDraft(s,'daggers')
assert(!firstDraft.addReason(sunStrike))
firstDraft.add(sunStrike)
assert(firstDraft.addReason(sunStrike))
act(j,{type:'weaponDeck',family:'daggers',cards:firstDraft.list})
const firstDeck=clone(s.loadouts.daggers)
repose(j,home)
const second=s.items.find(g=>g.templateId===ids[1]);assert(second)
act(j,{type:'equip',uid:second.uid});train(j,ids[1],10)
assert.equal(own(s),2);eq(s.loadouts.daggers,firstDeck)
repose(j,home)
moveTo(j,1,rest)
go(j,rest)
act(j,{type:'buyEquipment',id:ids[2]})
const third=s.items.find(g=>g.templateId===ids[2]);assert(third)
assert.equal(own(s),2)
act(j,{type:'equip',uid:third.uid})
moveTo(j,0,home)
train(j,ids[2])
assert.equal(own(s),3)
assert.equal(s.souls.red[shadowDouble],3)
for(const family of keys.filter(k=>k!=='daggers'))eq(s.loadouts[family],initial[family])
repose(j,home)
const custom=clone(initial.daggers).reverse()
act(j,{type:'weaponDeck',family:'daggers',cards:custom})
repose(j,home);j.save()
const legitimate=mem.get(key);assert(legitimate)
const activeCopy=clone(s)
// A partially complete old save is entitled to just its completed weapon.
const partial=clone(activeCopy);delete partial.checkpoint;delete partial.souls.red[sunStrike];
partial.equipmentMastery[ids[1]]={version:2,stage:1,xp:10,claimed:false};
partial.equipmentMastery[ids[2]]={version:2,stage:2,xp:44,claimed:false};
G.restoreSunMastery(partial);assert.equal(own(partial),1);G.restoreSunMastery(partial);assert.equal(own(partial),1)
function oldSnapshot(n){
  const raw=JSON.parse(legitimate)
  for(const state of [raw.state,raw.state.checkpoint]){
    if(n)state.souls.red[sunStrike]=n;else delete state.souls.red[sunStrike]
    state.cardRewards=state.cardRewards.filter(r=>r.id!==sunStrike)
    state.newCards=(state.newCards||[]).filter(id=>id!==sunStrike)
  }
  return raw
}
for(const n of [0,1,2,3,5]){
  const raw=oldSnapshot(n)
  mem.set(key,JSON.stringify(raw))
  let again=open();assert(again.saved&&!again.incompatible);again.begin()
  for(const state of [again.state,again.state.checkpoint]){
    assert.equal(own(state),Math.max(3,n))
    eq(state.loadouts,raw.state.loadouts)
    assert.equal(state.souls.red[shadowDouble],3)
  }
  eq(again.state.equipmentMastery,raw.state.equipmentMastery)
  const rewardCount=again.state.cardRewards.length
  again.save();again=open();again.begin()
  assert.equal(own(again.state),Math.max(3,n));assert.equal(again.state.cardRewards.length,rewardCount)
}
for(const invalid of ['locked','unowned','old-track','partial']){
  const probe=clone(activeCopy)
  delete probe.souls.red[sunStrike]
  delete probe.checkpoint
  if(invalid==='locked'){probe.chapterOneCleared=false;delete probe.bosses['0:26']}
  if(invalid==='unowned'){probe.weaponTypesOwned=['刀'];probe.loadouts.daggers=[]}
  if(invalid==='old-track')for(const id of ids)probe.equipmentMastery[id]={claimed:true,xp:0}
  if(invalid==='partial')for(const id of ids)probe.equipmentMastery[id]={version:2,stage:2,xp:44,claimed:false}
  G.restoreSunMastery(probe)
  assert.equal(own(probe),0,invalid)
}
// Full-cards retains its pre-existing collection and original mastery behavior.
const all=open('all-cards',null);all.begin()
assert.equal(own(all.state),3)
for(const id of ids)assert(!G.equipmentMasteryInfo(all.state,catalog.equipment[id])?.bonusCard)
for(const id of Object.keys(catalog.equipment).filter(k=>catalog.equipment[k].mastery&&!ids.includes(k)))assert(!G.equipmentMasteryInfo(s,catalog.equipment[id])?.bonusCard)
const draft=deckDraft(s,'daggers')
for(let i=0;i<3;i++){assert(!draft.addReason(sunStrike));draft.add(sunStrike)}
assert(draft.addReason(sunStrike))
assert(deckLibrary(s,'daggers',draft.list,{query:'蓄阳'}).includes(sunStrike))
assert(!draft.error)
act(j,{type:'weaponDeck',family:'daggers',cards:draft.list})
assert.equal(s.loadouts.daggers.filter(id=>id===sunStrike).length,3)
console.log('PASS legacy v7 copies 0/1/2/3/5, idempotence, custom decks, entitlement guards, all-cards, legal deck editor')
// A third-stage receipt survives another purchase, and all earned copies can
// be used in a real hand drawn from the edited deck.
repose(j,home)
moveTo(j,1,rest);go(j,rest)
const repeat=s.items.filter(g=>g.templateId===ids[0]).length
act(j,{type:'buyEquipment',id:ids[0]})
assert.equal(s.items.filter(g=>g.templateId===ids[0]).length,repeat+1)
assert.equal(own(s),3)
moveTo(j,0,home)
let played=false
function roam(j){
  repose(j,home)
  const tile=j.map.zones.get(875).cells[0],pos={x:tile.x,y:tile.h,z:tile.z};go(j,tile)
  for(let n=0;n<3000&&!j.state.battle;n++){
    const {x,z}=pos;j.map.walk(pos,(n%20<10?1:-1)*.125,0);j.enter(pos,0)
    j.walkRisk(pos,0,Math.hypot(pos.x-x,pos.z-z))
  }
  assert(j.state.battle?.encounterContext.roaming)
}
for(let round=0;round<12&&!played;round++){
  roam(j)
  for(let n=0;n<15&&s.battle;n++){
    const b=s.battle,i=b.hand.findIndex(uid=>G.definition(s,uid).move?.sunStrike&&!G.cardReason(s,b.hand.indexOf(uid)))
    if(i>=0){
      const sun=b.sun,moon=b.moon,turn=b.turn,bright=b.sunTurn
      const d=G.definition(s,b.hand[i])
      assert(sun>0&&d.move.heat>0)
      const charged=Math.min(100,sun+d.move.heat*(b.shadowDouble?2:1))
      act(j,{type:'play',index:i});played=true
      // Earned 蓄阳 first adds its printed heat to Sunshadow, then derives
      // the proportional three-turn attack bonus without spending that slot.
      assert.deepEqual([b.sun,b.moon,b.sunTurn],[charged,moon,charged===100?turn:bright])
      assert.deepEqual(b.sunAttack,{percent:charged,until:turn+2})
      assert.equal(G.combos.sunAttack(b),charged)
      break
    }
    act(j,{type:'auto'})
  }
  if(s.battle)finish(j);else {assert.equal(j.receipt.outcome,'win');j.leave()}
}
assert(played,'earned card played from the actual edited deck')
assert.equal(own(s),3)
// A live mid-combat old save: only the collection needs migration; the
// physical hand, draw/discard, spent and stored weapon piles must remain.
repose(j,home)
act(j,{type:'weaponDeck',family:'daggers',cards:custom})
roam(j)
j.save()
assert.equal(JSON.parse(mem.get(key)).state.battle,null)
const battleOld=JSON.parse(legacyBattleFixture(mem.get(key),j.state))
const b=battleOld.state.battle
assert(b)
for(const state of [battleOld.state,battleOld.state.checkpoint]){
  delete state.souls.red[sunStrike]
  state.cardRewards=state.cardRewards.filter(r=>r.id!==sunStrike)
  state.newCards=(state.newCards||[]).filter(id=>id!==sunStrike)
}
delete b.rewardStart.counts['red:'+sunStrike]
mem.set(key,JSON.stringify(battleOld))
const inCombat=open();assert(inCombat.saved&&!inCombat.incompatible);inCombat.begin()
const after=inCombat.state.battle
for(const k of ['hand','draw','discard','excluded','spent','piles'])if(k in b)eq(after[k],b[k])
assert.equal(after.rewardStart.counts['red:'+sunStrike],3)
assert.equal(own(inCombat.state),3)
const receipt=finish(inCombat)
assert(!receipt.drops.some(v=>v.id===sunStrike),'migration is not a new battle reward')
console.log('PASS repeat buy, natural physical cast, active v7 Continue without payout or pile changes')
