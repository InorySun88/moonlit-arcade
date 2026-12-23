// Exercise production dispatch and save slots: gear UIDs choose a starting family;
// the battle family, not a retained physical card or style, owns a weapon meter.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {fujinoPost} from './dist/outer-wall-plan.js'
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
const fixtures=[]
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
  // The real campaign serializer/hydrator must preserve an active partial bar,
  // discard an old inactive balance and retain an already-earned turn stamp.
  const s=j.state,b=start(s,'daggers')
  Object.assign(b,{heat:55,heatUsed:10,sun:75,moon:100,moonTurn:b.turn,shadowDouble:true})
  b.draw.push(...b.hand.splice(0));const link=give(s,'link_weapon_greatsword')
  j.save()
  const key=saveSlot(mode),raw=storage.getItem(key)
  fixtures.push({mode,key,raw})
  const loaded=journey(mode,storage);assert(loaded.saved&&!loaded.blocked);loaded.begin()
  const r=loaded.state,lb=r.battle
  assert.deepEqual(meters(lb),[75,100,true]);assert(lb.hand.includes(link))
  ok(cast(r,link));loaded.save()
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
  j.save()
  const loaded=journey(mode,storage);assert(loaded.saved&&!loaded.blocked);loaded.begin()
  assert.deepEqual(snapshot(loaded.state.battle),active)
  ok(cast(loaded.state,uid))
  assert.deepEqual(snapshot(loaded.state.battle),['greatsword',0,0,100,active[4],active[5],active[6]+100])
  loaded.save()
  const key=saveSlot(mode),old=JSON.parse(storage.getItem(key))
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
for(const id of ['link_random_cold','link_random_hot','link_style_forge','link_reset','link_mirror_water','katana_mirror_pass']){
  const s=battle(),b=s.battle
  Object.assign(b,{heat:50,heatUsed:10,sun:100,moon:90,sunTurn:b.turn,shadowDouble:true})
  if(id==='link_reset')b.entered=['katana']
  const uid=give(s,id)
  if(id==='katana_mirror_pass'){G.mirror.summon(s);(b.kept??={})[uid]=true}
  ok(cast(s,uid))
  assert.notEqual(b.arm,'daggers',id);assert.deepEqual(meters(b),[0,0,false],id)
  assert.deepEqual(buffs(b),[true,false])
  if(id==='katana_mirror_pass')assert.deepEqual([b.heatCap,b.heat,b.heatUsed],[100,50,30])
  else assert.deepEqual([b.heatCap,b.heat,b.heatUsed],[200,50,catalog.cards[id].link.keep?10:0])
}
{
  const s=battle(),b=s.battle
  Object.assign(b,{heat:40,sun:60,moon:100,moonTurn:b.turn,shadowDouble:true})
  const copy=give(s,'katana_mirror_copy');(b.kept??={})[copy]=true
  ok(cast(s,copy,[give(s,'link_weapon_greatsword')]))
  assert.deepEqual([b.arm,...meters(b),...buffs(b)],['greatsword',0,0,false,false,true])
}
{
  // A real 留影, rather than a debug family swap, keeps a physical card. Only eligible 日影/月影 moves may act off-weapon.
  for(const [id,expectedHits] of [[dawn,2],[wheel,6],[crescent,1],[gate,1],[ramp,0],[lantern,0],[fence,0],[double,0],[chilian,0],[drop,0],[bank,0]]){
    const s=battle(),b=s.battle
    Object.assign(b,{heat:55,sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn,block:10})
    const uid=give(s,id),keep=give(s,'katana_mirror_keep')
    ok(cast(s,keep,[uid]))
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
  assert.deepEqual([b.heat,b.sun,b.moon,b.obsidian,b.sunAttack.percent,G.actorAtk(s)],[60,0,100,25,100,225])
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
  // Keep real physical cards through two swaps. 赤练 reaches 0 through its
  // normal doubled sequence; no mutations to heat, slots or turn stamps.
  const copy='katana_mirror_copy',keep='katana_mirror_keep',reflect='katana_mirror_reflect'
  const sunCounter=catalog.arsenal.styles.twilight.cards[6],moonCounter=catalog.arsenal.styles.sleight.cards[4]
  function build(s,family,chosen){
    for(const id of A.mixed[family])if(chosen.length<20&&chosen.filter(k=>k===id).length<3)chosen.push(id)
    assert.equal(chosen.length,20)
    ok(G.dispatch(s,{type:'weaponDeck',family,cards:chosen}))
  }
  const physical=(s,id)=>{
    const uid=s.battle.hand.find(k=>G.katana.origin(s,k)===id)||A.seek(s,d=>d.origin===id)
    assert(uid,id);return uid
  }
  const use=(s,id)=>{const uid=physical(s,id);ok(cast(s,uid));return uid}
  for(const counter of [sunCounter,moonCounter])for(const empty of [true,false]){
    const s=clone(seed.state)
    build(s,'katana',[reflect,reflect,copy,keep,keep,'link_weapon_daggers'])
    build(s,'daggers',[counter,chilian,double,double,dawn,crescent,'link_weapon_greatsword'])
    const b=start(s,'katana')
    s.atk=19;s.crit=0
    use(s,reflect);use(s,reflect)
    const mirror=physical(s,copy)
    ok(cast(s,physical(s,keep),[mirror]))
    const travel=physical(s,keep)
    use(s,'link_weapon_daggers')
    for(const id of [double,crescent,double,dawn])use(s,id)
    assert.deepEqual([...meters(b),...buffs(b)],[100,100,false,true,true])
    const target=physical(s,counter)
    ok(cast(s,travel,[target]))
    if(empty){
      const before=b.events.length,red=use(s,chilian)
      assert.equal(b.events.slice(before).filter(e=>e.type==='damage'&&e.skillId===red&&!e.shadow).length,20)
      assert.deepEqual([b.heat,b.heatUsed,b.sun,b.moon],[0,0,0,100])
    }
    use(s,'link_weapon_greatsword')
    assert.deepEqual([b.arm,b.carried[mirror],b.carried[target],...meters(b)],['greatsword','katana','daggers',0,0,false])
    assert(G.combos.moonlit(b));assert.equal(b.heat===0,empty)
    assert.equal(!!G.cardReason(s,b.hand.indexOf(target)),empty)
    const before=b.events.length,turn=b.turn,d=G.definition(s,mirror)
    if(empty){assert(!cast(s,target).ok);assert.equal(b.events.length,before)}
    const p=G.combos.plan(s,d,b.hand.indexOf(mirror),[target])
    assert.equal(!!p.fizzle,empty,catalog.cards[counter].name+' should use existing heat or the actual slot, not the copy fee')
    const result=ok(cast(s,mirror,[target]))
    assert.equal(!!result.forcedTurn,!empty)
    assert.equal(b.events.slice(before).filter(e=>e.type==='stance-start').length,empty?0:1)
    if(empty){
      assert.deepEqual([b.turn,b.heat,b.heatUsed,b.nextMoonCap||0,...meters(b)],[turn,25,0,0,0,0,false])
      assert(!b.isshin);assert(!b.counterReady)
      assert(b.piles.daggers.discard.includes(target)&&!b.hand.includes(target))
    }
  }
  console.log('Shadow counters: real carried 反刃 / 反弦 and heat reaches 0 through 赤练; zero-heat copy fizzles, existing heat still arms the stance.')
}
{
  // 照影 may pay for a copy, but its fee cannot stand in for a butterfly's dual payment.
  for(const id of [ramp,lantern]){
    const s=battle(),b=s.battle
    Object.assign(b,{sun:0,moon:0,sunTurn:b.turn,moonTurn:b.turn})
    const victim=give(s,id),copy=give(s,'katana_mirror_copy');(b.kept??={})[copy]=true
    const p=G.combos.plan(s,G.definition(s,copy),b.hand.indexOf(copy),[victim])
    assert(p.fizzle&&!p.lanterns)
    const at=b.events.length;ok(cast(s,copy,[victim]))
    assert.deepEqual([...meters(b),...buffs(b)],[0,0,false,true,true])
    assert(!b.events.slice(at).some(e=>e.type==='damage'||e.type==='lanterns'||e.type==='stance-start'))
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
console.log('Gauges:',pairs,'campaign / ordered weapon pairs; rejected gear and no-op swaps, hot/cold/random/reset/mirror transfers, retained cards, both save slots and attack expiry passed.')
// Optional: serve dist/ on loopback, then run with --browser http://127.0.0.1:8000.
if(process.argv[2]==='--browser'){
  const origin=new URL(process.argv[3])
  assert(['localhost','127.0.0.1','[::1]'].includes(origin.hostname))
  const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--js-flags=--max-old-space-size=700','--renderer-process-limit=1','--in-process-gpu','--num-raster-threads=1','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  try{
    for(const f of fixtures){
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
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).state.battle.arm==='greatsword',f.key)
      await bars.first().waitFor({state:'detached'})
      assert.equal(await page.locator('#resources [role=meter][aria-label="武器热量"]').getAttribute('aria-valuenow'),'55')
      await page.reload({waitUntil:'domcontentloaded'});await begin();await page.locator('#hand [data-i]').first().waitFor()
      assert.equal(await bars.count(),0)
      assert.deepEqual(await page.evaluate(key=>{const b=JSON.parse(localStorage.getItem(key)).state.battle;return [b.arm,b.sun,b.moon,b.moonTurn===b.turn]},f.key),['greatsword',0,0,true])
      assert.deepEqual(errors,[])
      console.log(f.mode+': landscape touch, 75/100 → no shadow bars; saved greatsword/heat and earned 月华 survived reload.')
      await page.close()
    }
  }finally{await browser.close()}
}
