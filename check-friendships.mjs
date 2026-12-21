// Exercise the actual castle interactions, inventory rules and saved slots.
// node check-friendships.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {fujinoPost,wallDirections} from './dist/outer-wall-plan.js'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,catalog,createJourney,X,saveSlot}=await import('./dist/rpg.js')
const {covenants,status}=await import('./dist/friendships.js')
const def=covenants.fujino,world=JSON.parse(read('rules/world-map.json')),plan=JSON.parse(read('area.json'))
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
const create=(mode,db)=>createJourney(world,buildMap(plan),db,221,mode)
const visit=(j,t)=>j.enter({x:t.x,y:t.h,z:t.z},0)
function source(j,index){
  const event=def.sources[index].event
  for(const z of j.map.zones.values()){
    const e=j.room(z.id)?.events?.find(e=>e.id===event)
    if(e)return z.cells.find(t=>t.cell===e.cell)
  }
  assert.fail('Missing castle source: '+event)
}
const collect=(j,index)=>{
  const t=source(j,index),s=j.state,count=status(s,'fujino').held
  assert(wallDirections(j.map,j.map.at(j.place.x,j.place.z,j.place.y),false).has(t))
  visit(j,t)
  assert.equal(status(s,'fujino').held,count)
  assert.equal(j.prompt(),'开启宝箱')
  const r=j.interact();assert(r.ok);assert.deepEqual(r.loot.seals,['fujino'])
  assert(r.loot.items.length>0,'Original gear still awarded')
  assert.equal(status(s,'fujino').held,count+1)
  assert(!j.interact().ok);assert.equal(status(s,'fujino').held,count+1)
}
const meet=j=>visit(j,fujinoPost(j.map,j.state))
const owned=(s,k)=>s.souls.red[k]||0
const sig=s=>JSON.stringify([s.items.map(g=>g.uid),s.souls.red,s.loadouts,s.weaponTypesOwned,s.friendships])
const browser=process.argv.includes('--browser'),cases=[]
const capture=(mode,stage,db)=>{if(browser){const key=saveSlot(mode);cases.push({mode,stage,key,raw:db.getItem(key)})}}
const reload=(mode,db)=>{const j=create(mode,db);assert(j.saved&&!j.incompatible);j.begin();return j}
for(const mode of ['challenge','all-cards']){
  const limited=mode==='challenge',db=storage();let j=create(mode,db),s=j.state
  assert.equal(j.awakening,true);j.begin()
  assert.equal(s.items.find(i=>i.uid===s.equipment.weapon).templateId,'solo_katana_01')
  assert.equal(status(s,'fujino').rank,0);assert.equal(status(s,'fujino').held,0)
  assert.equal(j.offer('fujino',0).ok,false)
  assert.equal(!!G.arsenal.arm(s,'greatsword').ok,!limited)
  if(!limited)G.arsenal.arm(s,'katana')
  if(limited){
    assert.equal(s.loadouts.greatsword.length,0)
    assert.equal(owned(s,'arts_oath_8'),0)
    assert(!G.grantCard(s,'arts_oath_8').ok)
  }
  collect(j,0)
  assert(!j.offer('fujino',0).ok,'Must visit the NPC; not a remote shop')
  s=(j=reload(mode,db)).state
  meet(j)
  capture(mode,0,db)
  const before=owned(s,'arts_oath_8')
  assert(j.offer('fujino',0).ok)
  assert.equal(owned(s,'arts_oath_8'),Math.max(1,before))
  assert.equal(status(s,'fujino').held,0);assert(!j.offer('fujino',0).ok)
  collect(j,1);collect(j,2);meet(j)
  if(limited){
    assert.equal(j.offer('fujino',1).reason,'chapter')
    assert.equal(status(s,'fujino').held,2)
    assert.equal(s.weaponTypesOwned.includes('大剑'),false)
    // Outfit the actual party with gear/skills from the fixed wall chests and
    // the normal statue service; never change enemy HP or forge a boss flag.
    for(const [id,cell] of [[2,2],[55,1],[13,1],[22,3]]){
      const at=j.map.zones.get(id).cells.find(t=>t.cell===cell);visit(j,at)
      assert(j.interact().ok)
    }
    meet(j)
    assert(j.dispatch({type:'autoBuild'}).ok)
    const deck=[]
    for(const [key,limit] of [['swallow',3],['leap',3],['thunder',3],['combo',3],['retreat',2],['isshin',1],['basic',20]]){
      const id='katana_'+key
      deck.push(...Array(Math.min(s.souls.red[id]||0,limit,20-deck.length)).fill(id))
    }
    assert(j.dispatch({type:'weaponDeck',family:'katana',cards:deck}).ok)
    for(const uid of Object.values(s.equipment))while(j.dispatch({type:'upgrade',uid}).ok){}
    assert(j.interact().rest)
    visit(j,j.map.zones.get(43).bossTile);assert(j.interact().ok);assert(s.battle)
    for(let i=0;s.battle&&i<150;i++)assert(j.dispatch({type:'auto'}).ok)
    assert.equal(j.receipt?.outcome,'win','Actual Scarlet Moon victory required');j.leave();assert(s.chapterOneCleared)
    meet(j)
    // A large stock of gold and direct source calls still cannot unlock the family.
    const test=structuredClone(s);Object.assign(test,{zone:2,safe:true,lv:60,gold:99999})
    const gear=G.makeGear(test,2,'weapon','rare','大剑','relic_greatsword_2')
    const n=test.items.length,balance=test.gold
    G.arsenal.regionGift(test);G.giveGear(test,gear)
    assert.equal(test.items.length,n);assert(!test.weaponTypesOwned.includes('大剑'));assert(!test.loadouts.greatsword.length)
    assert(!G.unlockWeapon(test,'大剑').ok)
    for(const a of [{type:'buyEquipment',id:'relic_greatsword_2'},{type:'buyWeapon',id:'weapon_greatsword'}])assert(!G.dispatch(test,a).ok)
    assert.equal(test.gold,balance)
    test.items.push(gear) // Simulate stale/foreign unequipped stock: equip/autobuild cannot activate it.
    assert(!G.dispatch(test,{type:'equip',uid:gear.uid}).ok)
    G.dispatch(test,{type:'autoBuild'});assert.notEqual(test.equipment.weapon,gear.uid)
    test.loadouts.greatsword=G.arsenal.mixed.greatsword.slice()
    assert(!G.arsenal.arm(test,'greatsword').ok);assert(G.arsenal.legal(test,test.loadouts.greatsword,'greatsword'))
    test.loadouts.daggers=['link_weapon_greatsword']
    for(let i=0;i<30;i++)assert(G.arsenal.borrow(test,'cold').every(id=>catalog.cards[id].family!=='greatsword'))
    // Direct and school switches remain locked in deck editing, battle validation
    // and the native generation path before an actual blade is earned.
    const unlicensed=structuredClone(s)
    assert(G.startBattle(unlicensed,{zone:0,node:1,type:'战斗',monsters:['court_ember']}).ok)
    assert(!unlicensed.battle.unlockedArms.includes('greatsword'))
    for(const id of ['link_weapon_greatsword','link_style_oath']){
      const deck=[...s.loadouts.katana.slice(0,-1),id]
      assert.equal(G.arsenal.legal(s,deck,'katana'),G.friendships.lockText)
      assert.equal(G.combos.reason(unlicensed,catalog.cards[id]),G.friendships.lockText)
      const before=JSON.stringify(unlicensed)
      G.effect(unlicensed,{op:'generate',id})
      assert.equal(JSON.stringify(unlicensed),before)
    }
    assert(!G.grantCard(test,'arts_oath_9').ok)
    const vaulted=j.area(2).zones.values()
    const v=[...vaulted].map(z=>j.room(z.id,2)).find(r=>catalog.equipment[r?.vault]?.family==='greatsword')
    assert(v);test.node=v.id;test.safe=false
    const p=X.record(test,v);p.position=X.endCell(p);assert(X.inspect(test,v,{automatic:true}).ok)
    const oldGold=test.gold;assert(!X.inspect(test,v).ok);assert.equal(test.gold,oldGold);assert(!p.rewardClaimed)
  }
  // When she moves to the outer gate, walking back to the old chapel is no longer a hand-in.
  visit(j,j.map.curtain.outer.back);assert.equal(fujinoPost(j.map,s).id,5)
  visit(j,j.map.zones.get(0).cells[0]);assert(!j.offer('fujino',1).ok);meet(j)
  assert.equal(s.node,5)
  // A full equipment bag never takes the token, and the same physical NPC in
  // zone zero can grant the promised blade when there is space.
  capture(mode,1,db)
  const previous=s.items.length
  while(s.items.length<G.gearCapacity)s.items.push({...s.items[0],uid:'test_'+s.items.length})
  assert.equal(j.offer('fujino',1).reason,'full');assert.equal(status(s,'fujino').held,2)
  s.items.length=previous
  assert(j.offer('fujino',1).ok);assert.equal(s.zone,0)
  const blade=s.items.find(g=>g.templateId==='relic_greatsword_1')
  assert(blade&&s.weaponTypesOwned.includes('大剑'));assert.equal(blade.levelRequired,1)
  assert(!G.arsenal.legal(s,s.loadouts.greatsword,'greatsword'))
  assert(G.arsenal.arm(s,'greatsword').ok);assert.equal(s.equipment.weapon,blade.uid)
  j.save();capture(mode,2,db)
  const beforeFinal=owned(s,'arts_oath_9');assert(j.offer('fujino',2).ok)
  assert.equal(owned(s,'arts_oath_9'),Math.max(1,beforeFinal));assert.equal(status(s,'fujino').held,0)
  assert(!j.offer('fujino',3).ok);const end=sig(s);s=(j=reload(mode,db)).state
  assert.equal(sig(s),end);assert.equal(status(s,'fujino').rank,3);assert(!j.offer('fujino',2).ok)
  const play=structuredClone(s)
  assert(G.startBattle(play,{zone:0,node:1,type:'战斗',monsters:[{id:'court_ember'}]}).ok)
  assert.equal(play.battle.arm,'greatsword')
  // An index from an earlier hand is a normal rejected action, not a fault.
  const staleIndex=play.battle.hand.length,beforeStale=JSON.stringify(play)
  const rejection='这张牌不在当前武器牌组中'
  assert.equal(G.cardReason(play,staleIndex),rejection)
  const refused=G.dispatch(play,{type:'play',index:staleIndex})
  assert.equal(refused.ok,false);assert.equal(refused.reason,rejection)
  assert.equal(JSON.stringify(play),beforeStale)
  const first=play.battle.hand.findIndex((uid,i)=>G.definition(play,uid).family==='greatsword'&&G.definition(play,uid).move?.power&&!G.cardReason(play,i))
  assert(first>=0);assert(G.dispatch(play,{type:'play',index:first}).ok)
  const rollback=structuredClone(s)
  assert(G.loadCheckpoint(rollback).ok)
  assert.equal(status(rollback,'fujino').rank,limited?1:0)
  assert.equal(rollback.items.some(g=>g.templateId==='relic_greatsword_1'),false)
  if(limited){
    const sanctuary=j.map.zones.get(0).cells[0];visit(j,sanctuary);assert(s.safe)
    const cycle=structuredClone(s);assert(G.dispatch(cycle,{type:'newCycle'}).ok)
    assert.equal(status(cycle,'fujino').rank,3);assert.equal(status(cycle,'fujino').held,0)
    assert(G.arsenal.arm(cycle,'greatsword').ok);assert(cycle.weaponTypesOwned.includes('大剑'))
  }
  // The former chest cannot farm more seals after reload or in a new cycle.
  visit(j,source(j,0));assert(!j.interact().ok);assert.equal(status(s,'fujino').held,0)
  if(limited){
    const old=JSON.parse(db.getItem(saveSlot(mode)));delete old.state.friendships;delete old.state.checkpoint.friendships
    const original=JSON.stringify([old.state.items,old.state.loadouts,old.state.souls.red])
    db.setItem(saveSlot(mode),JSON.stringify(old))
    const legacy=reload(mode,db).state,info=status(legacy,'fujino')
    assert(info.veteran);assert.equal(info.held,3);assert.equal(info.rank,0)
    assert.equal(JSON.stringify([legacy.items,legacy.loadouts,legacy.souls.red]),original)
    const pristine=G.newGame(122,mode);delete pristine.friendships
    pristine.souls.red.soul_lord_1=1 // This lawful boss soul alone is not a weapon licence.
    pristine.worldState={receipts:Object.fromEntries(def.sources.map(({event})=>[event,{status:'done'}]))}
    G.arsenal.migrate(pristine);G.arsenal.migrate(pristine)
    assert.equal(status(pristine,'fujino').held,3);assert(!status(pristine,'fujino').veteran);assert(!G.arsenal.arm(pristine,'greatsword').ok)
  }
  console.log(mode+': three real chests; in-person ranked gifts; reload, old receipts and no duplicate spending')
}

if(browser)await (await import('./check-friendships-browser.mjs')).browserCheck(cases)
