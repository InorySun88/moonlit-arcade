// Exercise the actual castle interactions, inventory rules and saved slots.
// node check-friendships.mjs
import assert from 'node:assert/strict'
import './check-card-thumbs.mjs'
import './check-satchel-gear.mjs'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {passForge} from './test-royal-forge.mjs'
import {fujinoPost,wallDirections} from './dist/outer-wall-plan.js'
import './check-satchel-finds.mjs'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,catalog,createJourney,X,saveSlot}=await import('./dist/rpg.js')
const {deckLibrary}=await import('./dist/deck-editor.js')
const {trainRankedCrown}=await import('./test-checkpoint-loss.mjs')
const {showFriendship}=await import('./dist/friendship-dialog.js')
const {covenants,status,collectSeals,registerCovenant}=await import('./dist/friendships.js')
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
  const from=j.map.at(j.place.x,j.place.z,j.place.y)
  const cart=j.map.curtain?.ruins?.forge
  if(t.id===50&&cart&&!cart.open){
    assert(wallDirections(j.map,cart.watch,false).has(from))
    passForge(j,(cell,p)=>p?j.enter(p,0):visit(j,cell))
  }
  assert(wallDirections(j.map,t,false).has(from),'no lawful nominal route for covenant source '+index+' '+from?.id+'→'+t.id)
  visit(j,t)
  assert.equal(status(s,'fujino').held,count)
  assert.equal(j.prompt(),'开启宝箱')
  const r=j.interact();assert(r.ok);assert.deepEqual(r.loot.seals,['fujino'])
  const receipt=s.worldState.receipts[def.sources[index].event]
  assert.equal(receipt.status,'done');assert.equal(receipt.type,'chest')
  assert(r.loot.items.length||r.loot.gold||r.loot.materials||def.sources[index].event==='wing_1_55','Original loot retained')
  assert.equal(status(s,'fujino').held,count+1)
  assert(!j.interact().loot?.seals);assert.equal(status(s,'fujino').held,count+1)
}
const meet=j=>visit(j,fujinoPost(j.map,j.state))
const owned=(s,k)=>s.souls.red[k]||0
const sig=s=>JSON.stringify([s.items.map(g=>g.uid),s.souls.red,s.loadouts,s.weaponTypesOwned,s.friendships,s.gold,s.materials,s.potions])
function beatScarlet(j,restAt){
  const s=j.state
  // The other two fixed wall chests above already gave the helm and mist blade.
  for(const [id,cell] of [[13,1],[22,3]]){
    const at=j.map.zones.get(id).cells.find(t=>t.cell===cell);visit(j,at)
    assert(j.interact().ok)
  }
  restAt?visit(j,restAt):meet(j)
  assert(j.dispatch({type:'autoBuild'}).ok)
  const deck=[]
  for(const [key,limit] of [['swallow',3],['leap',3],['thunder',3],['combo',3],['retreat',2],['isshin',1],['basic',20]]){
    const id='katana_'+key
    deck.push(...Array(Math.min(s.souls.red[id]||0,limit,20-deck.length)).fill(id))
  }
  assert(j.dispatch({type:'weaponDeck',family:'katana',cards:deck}).ok)
  for(const uid of Object.values(s.equipment))while(j.dispatch({type:'upgrade',uid}).ok){}
  assert(j.interact().rest)
  trainRankedCrown({j,home:restAt||fujinoPost(j.map,s),go:t=>visit(j,t)})
  visit(j,j.map.zones.get(43).bossTile);assert(j.interact().ok);assert(s.battle)
  // 托管打绯月有输有赢（高热量交回合会被连打）。这里查的是胜利之后的誓约流程，所以固定随机数。
  s.rng=1
  for(let i=0;s.battle&&i<150;i++)assert(j.dispatch({type:'auto'}).ok)
  assert.equal(j.receipt?.outcome,'win','Actual Scarlet Moon victory required');j.leave();assert(s.chapterOneCleared)
}
function collectLater(j,party){
  const s=j.state,through=(to,n)=>{
    const port=j.map.ports.find(p=>p.to===to&&p.room===n)
    visit(j,port.cell)
    if(!j.passage())assert(j.interact().ok)
    const gate=j.passage(),back=j.area(to).ports.find(p=>p.to===s.zone&&p.room===gate.dest&&p.dest===gate.room)
    assert(back);assert(j.travel(to,{x:back.cell.x,y:back.cell.h,z:back.cell.z},0).ok)
  }
  through(1,56)
  for(let i=5;i<12;i++){collect(j,i);party?.(i+1)}
  // The friendship-only late-area fixture originally had lawful Atlas/door
  // access after opening the front gate (and a real Scarlet Moon win in
  // Challenge). A fresh new route must NOW refuse this direct chapel entry.
  assert(j.area(0).curtain.gate.open)
  assert(s.campaignMode!=='challenge'||s.chapterOneCleared)
  visit(j,j.map.ports.find(p=>p.to===2&&p.room===43).cell)
  assert(!j.passage(),'fresh route may not enter the chapel without the new route')
  // Isolate the old authorized rear-area access for the same existing gift,
  // NPC, battle and rank assertions; no lord, route win or seal is supplied.
  s.roomExploration.chapterTwoSealRoute.legacyChapel=true
  through(2,43)
  for(let i=12;i<20;i++){collect(j,i);party?.(i+1)}
  if(party)return
  function returnTo(to){
    const gate=j.map.ports.find(p=>p.to===to)
    through(to,gate.room)
  }
  returnTo(1);returnTo(0);meet(j)
}
// Exact, unedited native save-slot strings from the original three-rank game
// (main 96aa831). Its actual first chest + hand-in generated both firstLesson
// cases; the extra Challenge checkpoint followed its real Scarlet Moon victory.
const legacy=gunzipSync(readFileSync(new URL('./design/qa/oath-rank-one-v1.ndjson.gz',import.meta.url))).toString()
  .trim().split('\n').map(line=>JSON.parse(line))
const protectedProgress=s=>JSON.stringify([s.items,s.equipment,s.souls.red,s.deck,s.loadouts,s.weaponMastery,s.gold,s.materials,s.potions])
for(const {mode,key,raw} of legacy){
  const db=storage(),prior=JSON.parse(raw).state,limited=mode==='challenge'
  assert.equal(prior.friendships.fujino.rank,1);assert(!prior.friendships.fujino.version);assert(prior.souls.red.arts_oath_8)
  db.setItem(key,raw)
  const j=create(mode,db)
  assert(j.incompatible&&!j.saved)
  j.begin();j.save()
  assert(!j.active);assert.equal(db.getItem(key),raw);assert.equal(db.getItem(saveSlot(mode)),null)
  // Test the original card rules in isolation. The journey cannot import v4.
  const s=structuredClone(prior)
  for(let round=0;round<2;round++){
    G.arsenal.migrate(s)
    assert.equal(protectedProgress(s),protectedProgress(prior))
    assert.equal(status(s,'fujino').rank,1)
    assert(G.chapterOne.cardAllowed(s,catalog.cards.arts_oath_8))
    const library=deckLibrary(s,'greatsword',s.loadouts.greatsword)
    assert(library.includes('arts_oath_8'),'The real editor must still list the earned lesson')
    assert.equal(library.includes('arts_oath_9'),!limited)
    assert.equal(G.friendships.familyAllowed(s,'greatsword'),!limited)
    const test=structuredClone(s);assert.equal(!!G.arsenal.arm(test,'greatsword').ok,!limited)
    if(limited){
      assert(!s.weaponTypesOwned.includes('大剑')&&!s.items.some(g=>g.weaponType==='大剑')&&!s.loadouts.greatsword.length)
      assert(!G.dispatch(test,{type:'weaponDeck',family:'greatsword',cards:G.arsenal.mixed.greatsword}).ok)
      assert(G.startBattle(test,{zone:0,node:1,type:'战斗',monsters:['court_ember']}).ok)
      assert.equal(G.arsenal.targets(test.battle,{family:'greatsword'}).length,0)
      assert.equal(G.combos.reason(test,catalog.cards.arts_oath_8),G.friendships.lockText)
    }
  }
}
console.log('Retired rank-one slots protected. Isolated lesson, deck-library, family lock and inventory checks passed.')
const browser=process.argv.includes('--browser'),cases=[]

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
  const initialArts=s.souls.red.arts_oath_8||0,potions=s.potions
  assert(j.offer('fujino',0).ok);assert.equal(s.potions,potions+1)
  assert.equal(status(s,'fujino').held,0);assert(!j.offer('fujino',0).ok)
  for(const i of [1,3,2,4])collect(j,i)
  meet(j)
  for(const level of [2,3,4]){
    const item=def.ranks[level-1],key={material:'materials',potion:'potions'}[item.resource],balance=s[key]
    assert(j.offer('fujino',level-1).ok);assert.equal(s[key],balance+item.amount)
    assert.equal(owned(s,'arts_oath_8'),initialArts)
    if(limited){assert(!s.weaponTypesOwned.includes('大剑'));assert.equal(s.loadouts.greatsword.length,0)}
  }
  if(limited){
    assert.equal(j.offer('fujino',4).reason,'chapter');assert.equal(status(s,'fujino').held,1)
    beatScarlet(j);meet(j)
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
  visit(j,j.map.zones.get(0).cells[0]);assert(!j.offer('fujino',4).ok);meet(j)
  assert.equal(s.node,5)
  // A full equipment bag never takes the token, and the same physical NPC in
  // zone zero can grant the promised blade when there is space.
  function checkFull(level){
    const n=s.items.length,held=status(s,'fujino').held
    while(s.items.length<G.gearCapacity)s.items.push({...s.items[0],uid:'test_'+s.items.length})
    assert.equal(j.offer('fujino',level-1).reason,'full');assert.equal(status(s,'fujino').held,held)
    s.items.length=n
  }
  checkFull(5)
  assert(j.offer('fujino',4).ok);assert.equal(s.zone,0)
  const blade=s.items.find(g=>g.templateId==='weapon_greatsword')
  assert(blade&&s.weaponTypesOwned.includes('大剑'));assert.equal(blade.levelRequired,1)
  assert(!G.arsenal.legal(s,s.loadouts.greatsword,'greatsword'))
  assert(G.arsenal.arm(s,'greatsword').ok);assert.equal(s.equipment.weapon,blade.uid)
  const signature='relic_greatsword_1'
  assert(!s.items.some(g=>g.templateId===signature))
  if(limited){
    assert.equal(s.loadouts.greatsword.length,20)
    assert(s.loadouts.greatsword.every(id=>{const d=catalog.cards[id];return d.link?d.rarity==='R'&&!d.link.keep&&!d.link.reset&&(!d.link.family||d.link.family==='katana'):d.rarity==='C'&&['basic','skill'].includes(d.role)}))
    assert(!owned(s,'arts_oath_8')&&!owned(s,'arts_oath_9'))
    const album=deckLibrary(s,'greatsword',s.loadouts.greatsword)
    assert(!album.includes('arts_oath_8')&&!album.includes('arts_oath_9'),'New level 5 does not reveal later lessons')
    assert(!G.grantCard(s,'arts_oath_8').ok)
    const test=structuredClone(s);Object.assign(test,{zone:2,safe:true,lv:60,gold:99999})
    assert(!G.dispatch(test,{type:'buyEquipment',id:signature}).ok);assert.equal(test.gold,99999)
    const n=test.items.length;G.giveGear(test,G.makeGear(test,2,'weapon','rare','大剑',signature));assert.equal(test.items.length,n)
    for(let i=0;i<160;i++)assert.notEqual(G.makeGear(test,1,'weapon',undefined,'大剑').templateId,signature)
    assert(G.dispatch(test,{type:'buyEquipment',id:'relic_greatsword_2'}).ok)
  }
  // Ordinary campaign portals, physical chest cells, original world receipts,
  // then the real trip back to the NPC. No rank, token or castle flag injection.
  collectLater(j)
  assert.equal(status(s,'fujino').held,15)
  for(let level=6;level<=20;level++){
    const rank=level-1,prize=def.ranks[rank],before=prize.card?owned(s,prize.card):null
    if(level===20)checkFull(20)
    const result=j.offer('fujino',rank);assert(result.ok);assert.equal(result.rank,level)
    assert(!j.offer('fujino',rank).ok)
    if(prize.card){
      assert.equal(owned(s,prize.card),Math.max(1,before));assert(deckLibrary(s,'greatsword',s.loadouts.greatsword).includes(prize.card))
    }
    if(level<20)assert(!s.items.some(g=>g.templateId===signature))
    assert.equal(status(s,'fujino').held,20-level)
  }
  const unique=s.items.filter(g=>g.templateId===signature);assert.equal(unique.length,1);assert.equal(unique[0].covenantGift,'fujino')
  assert(!j.offer('fujino',20).ok);const end=sig(s);s=(j=reload(mode,db)).state
  assert.equal(sig(s),end);assert.equal(status(s,'fujino').rank,20);assert(!j.offer('fujino',19).ok)
  // 固定发牌，别让前面自动战斗用掉多少随机数决定起手牌。
  const play=structuredClone(s);play.rng=1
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
  assert.equal(status(rollback,'fujino').rank,limited?4:0)
  assert.equal(rollback.items.some(g=>g.templateId==='relic_greatsword_1'),false)
  if(limited){
    const sanctuary=j.map.zones.get(0).cells[0];visit(j,sanctuary);assert(s.safe)
    const cycle=structuredClone(s);assert(G.dispatch(cycle,{type:'newCycle'}).ok)
    assert.equal(status(cycle,'fujino').rank,20);assert.equal(status(cycle,'fujino').held,0)
    // Even if a new castle cycle legitimately reopens this exact chest,
    // its persistent origin has already paid for one level on this save.
    const id=def.sources[0].event
    cycle.worldState??={};cycle.worldState.receipts??={}
    cycle.worldState.receipts[id]=structuredClone(s.worldState.receipts[id])
    assert.deepEqual(collectSeals(cycle),[]);assert.equal(status(cycle,'fujino').held,0)
    assert(G.arsenal.arm(cycle,'greatsword').ok);assert(cycle.weaponTypesOwned.includes('大剑'))
  }
  // The former chest cannot farm more seals after reload or in a new cycle.
  visit(j,source(j,0));assert(!j.interact().ok);assert.equal(status(s,'fujino').held,0)
  if(limited){
    // Historical three-rank saves used these exact fields and effects. The
    // physical instance, upgrades, mastery and custom deck are not reconstructed.
    const key=saveSlot(mode),final=JSON.parse(db.getItem(key))
    for(const rank of [1,2,3]){
      const record=structuredClone(final),v=record.state
      v.friendships.fujino={rank,found:Object.fromEntries(def.sources.slice(0,3).map(x=>[x.event,true]))}
      v.worldState.receipts=Object.fromEntries(Object.entries(v.worldState.receipts).filter(([id])=>!def.sources.slice(3).some(x=>x.event===id)))
      v.items=v.items.filter(g=>g.templateId!=='weapon_greatsword'&&(rank>=2||g.templateId!==signature))
      v.equipment.weapon=v.items.find(g=>rank>=2?g.templateId===signature:g.weaponType==='刀').uid
      const earned=v.items.find(g=>g.templateId===signature)
      if(earned){earned.upgrade=3;v.loadouts.greatsword.reverse();v.weaponMastery['大剑'].xp=7}
      else{v.weaponTypesOwned=v.weaponTypesOwned.filter(t=>t!=='大剑');v.loadouts.greatsword=[]}
      if(rank<3)delete v.souls.red.arts_oath_9
      const keep=x=>JSON.stringify([x.items,x.equipment,x.souls.red,x.weaponMastery,x.loadouts,x.gold,x.materials,x.potions])
      const before=keep(v);db.setItem(key,JSON.stringify(record))
      let restored=reload(mode,db),v2=restored.state
      assert.equal(keep(v2),before);assert.equal(status(v2,'fujino').rank,rank)
      assert.equal(status(v2,'fujino').held,3-rank);assert.equal(status(v2,'fujino').veteran,rank>=2)
      assert.equal(G.friendships.familyAllowed(v2,'greatsword'),rank>=2)
      assert(v2.souls.red.arts_oath_8);assert.equal(!!v2.souls.red.arts_oath_9,rank===3)
      restored.save();v2=reload(mode,db).state;assert.equal(keep(v2),before)
      if(earned){
        assert(G.arsenal.arm(v2,'greatsword').ok)
        // A previously claimed and subsequently salvaged old gift is not
        // silently recreated by migration or offered again as a second copy.
        v2.items=v2.items.filter(g=>g.uid!==earned.uid)
        v2.friendships.fujino.rank=19
        for(const {event} of def.sources)v2.friendships.fujino.found[event]=true
        assert.equal(status(v2,'fujino').needsGear,false)
      }
    }
    db.setItem(key,JSON.stringify(final))
    const old=JSON.parse(db.getItem(saveSlot(mode)));delete old.state.friendships;delete old.state.checkpoint.friendships
    const original=JSON.stringify([old.state.items,old.state.loadouts,old.state.souls.red])
    db.setItem(saveSlot(mode),JSON.stringify(old))
    const legacy=reload(mode,db).state,info=status(legacy,'fujino')
    assert(info.veteran);assert.equal(info.held,20);assert.equal(info.rank,0)
    assert.equal(JSON.stringify([legacy.items,legacy.loadouts,legacy.souls.red]),original)
    const pristine=G.newGame(122,mode);delete pristine.friendships
    pristine.souls.red.soul_lord_1=1 // This lawful boss soul alone is not a weapon licence.
    pristine.worldState={receipts:Object.fromEntries(def.sources.map(({event})=>[event,{status:'done'}]))}
    G.arsenal.migrate(pristine);G.arsenal.migrate(pristine)
    assert.equal(status(pristine,'fujino').held,20);assert(!status(pristine,'fujino').veteran);assert(!G.arsenal.arm(pristine,'greatsword').ok)
  }
  console.log(mode+': 20 real chests; in-person levels 1–20; reload, old receipts and no duplicate spending')
}

// Real 02 token, later-area sources, rank gates and save slots. Test the
// party entry in the district that actually has each seal, not a fake gate NPC.
const storyCases=(await import('./test-fujino-guidance.mjs')).makeFujinoAssistCases()
for(const {mode,key,assistReady} of storyCases){
  const db=storage();db.setItem(key,assistReady)
  const j=reload(mode,db),s=j.state,A=G.partyAssists,ally=A.roster(s).find(x=>x.id==='fujino')
  assert(ally&&j.canPartyTalk);assert.equal(fujinoPost(j.map,s),null)
  const claim=level=>{
    assert(j.canPartyTalk);assert.equal(j.offer('fujino',level-1).reason,'away','old world origin does not become a shop')
    assert.equal(j.offer('fujino',level-1,true).rank,level);assert(!j.offer('fujino',level-1,true).ok)
    if([10,15].includes(level)){const id=level===10?'arts_oath_8':'arts_oath_9'
      assert(s.souls.red[id]>0&&A.choices(s,ally).flat().includes(id),'real rank and learned art')}
  }
  for(const [n,i] of [0,1,3,2,4].entries()){collect(j,i);if(n<4)claim(n+1)}
  if(mode==='challenge'){assert.equal(j.offer('fujino',4,true).reason,'chapter');beatScarlet(j,j.map.zones.get(0).cells[0]);visit(j,j.map.zones.get(0).cells[0])}
  claim(5);assert(s.items.some(g=>g.templateId==='weapon_greatsword'&&!g.loan))
  collectLater(j,level=>{assert.equal(s.zone,level<=12?1:2);claim(level)})
  assert.equal(s.items.filter(g=>g.templateId==='relic_greatsword_1').length,1)
  const sigBefore=sig(s),returned=reload(mode,db);assert.equal(sig(returned.state),sigBefore);assert(returned.canPartyTalk);assert(!returned.offer('fujino',19,true).ok)
  console.log(mode+': field party/oath through Avenue and Chapel, 20 real seals, gated starter/arts/signature, Continue without duplicates.')
}
if(browser){
  for(const mode of ['challenge','all-cards']){
    // A second legitimate field route banks all twenty unopened offerings, so
    // the browser can start from Continue and hand them in on one live game.
    const db=storage(),j=create(mode,db);j.begin()
    for(const i of [0,1,3,2,4])collect(j,i)
    if(mode==='challenge')beatScarlet(j)
    collectLater(j);j.save()
    const key=saveSlot(mode)
    assert.equal(status(j.state,'fujino').rank,0);assert.equal(status(j.state,'fujino').held,20)
    cases.push({mode,key,raw:db.getItem(key)})
  }
  await (await import('./check-friendships-browser.mjs')).browserCheck(cases)
}

// Isolated contract example, registered only in this test process after all real
// scenarios. It is not an NPC, item, or rule in any shipped game or save.
{
  assert.deepEqual(Object.keys(covenants),['fujino'])
  const npc='test_contract_only',post=(map,s)=>s.zone===0&&s.node===0
  const sources=Array.from({length:20},(_,i)=>({event:'test_mark_'+i,where:['test','测试']}))
  const deck=[...Array(6).fill('weapon_spear'),...Array(3).fill('arts_gale_4'),
    ...Array(3).fill('arts_relay_4'),...Array(3).fill('arts_banner_4'),
    ...Array(3).fill('link_weapon_katana'),...Array(2).fill('link_random_cold')]
  const spec={npc:['Test','测试'],family:'spear',familyName:['spear','枪'],name:['Test','测试'],token:['Mark','印记'],
    at:post,earned:(s,id)=>!!s.worldState.flags[id],sources,
    starter:{weapon:'weapon_spear',gift:['Test starter','测试基础'],deck},
    signature:{weapon:'relic_spear_1',gift:['Test signature','测试专属']},
    rewards:Object.fromEntries(Array.from({length:20},(_,i)=>[i+1,{kind:'supply',resource:'gold',amount:1}]))}
  const db=storage(),first=create('challenge',db)
  first.begin()
  for(const i of [0,1,3,2,4])collect(first,i)
  meet(first);assert(first.offer('fujino',0).ok)
  beatScarlet(first);first.save()
  let j=reload('challenge',db),s=j.state
  const common=JSON.stringify(s.friendships.fujino),wallet=s.gold
  assert(!j.offer(npc,0).ok);assert(!j.offer('unregistered',0).ok)
  assert.equal(status(s,'unregistered'),null);assert.deepEqual(collectSeals(s,'unregistered'),[])
  assert.equal(showFriendship(j,'unregistered',()=>''),false)
  assert.throws(()=>registerCovenant('invalid_test_only',{...spec,starter:{...spec.starter,deck:[...deck.slice(0,-1),'arts_gale_9']}}))
  assert(!covenants.invalid_test_only);registerCovenant(npc,spec)
  assert.equal(status(s,npc).held,0);assert(!j.offer(npc,0).ok,'Lion seals never pay for the other character')
  for(const v of sources)s.worldState.flags[v.event]=true
  visit(j,j.map.curtain.outer.back);assert.equal(j.offer(npc,0).reason,'away')
  visit(j,j.map.zones.get(0).cells[0]);assert.equal(j.offer('fujino',1).reason,'away')
  for(let n=1;n<=20;n++){
    assert(j.offer(npc,n-1).ok);assert(!j.offer(npc,n-1).ok)
    if(n===1){assert.equal(status(s,npc).held,19);assert.deepEqual(collectSeals(s,npc),[])}
    if(n<=4)assert(!s.weaponTypesOwned.includes('枪')&&!s.items.some(g=>g.templateId==='weapon_spear'))
    if(n===5){
      assert.equal(s.gold,wallet+4);assert.deepEqual([...s.loadouts.spear],deck)
      assert(!G.arsenal.legal(s,s.loadouts.spear,'spear'));assert(G.arsenal.arm(s,'spear').ok)
      assert(s.items.some(g=>g.templateId==='weapon_spear'&&g.covenantGift===npc))
    }
    assert.equal(s.items.filter(g=>g.templateId==='relic_spear_1').length,n===20?1:0)
    assert.equal(JSON.stringify(s.friendships.fujino),common);assert(!G.friendships.familyAllowed(s,'greatsword'))
  }
  j.save();s=(j=reload('challenge',db)).state;assert.equal(status(s,npc).rank,20)
  assert.equal(status(s,'fujino').rank,1);assert.equal(JSON.stringify(s.friendships.fujino),common)
  console.log('Non-live contract: independent NPC post, offering evidence, Lv5 recipe and Lv20 private weapon; unknown NPCs reject.')
}
