import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,X,createJourney,saveSlot}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const memory=()=>{const m=new Map;return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
const feet=t=>({x:t.x,y:t.h,z:t.z})
const ok=r=>assert(r?.ok,r?.reason)
const near=(n,v)=>assert(Math.abs(n-v)<1e-8, n+' vs '+v)
function fresh(mode,seed,storage){return createJourney(world,buildMap(layout),storage,seed,mode)}
// Real room-22 reward, actual equip operation, independent save/reload and live room-69 encounter.
function chestSave(mode,seed){
  const storage=memory(),j=fresh(mode,seed,storage);j.begin({newGame:true})
  const cell=X.endCell(X.layout(j.room(22)))
  j.enter(feet(j.map.zones.get(22).cells.find(t=>t.cell===cell)),0);ok(j.interact())
  const ring=j.state.items.find(g=>g.templateId==='solo_accessory_01');near(ring.stats.card,.025)
  j.save();return {mode,seed,ring:ring.uid,original:storage.getItem(saveSlot(mode))}
}
function reload(f,wear){
  const store=memory(),slot=saveSlot(f.mode);store.setItem(slot,f.original)
  const j=fresh(f.mode,f.seed,store);j.begin()
  if(wear)ok(j.dispatch({type:'equip',uid:f.ring}))
  j.save();const r=fresh(f.mode,f.seed,store);r.begin();return r
}
function field(j){
  const hatch=j.map.curtain.postern;j.enter(feet(hatch.trigger),0);ok(j.interact())
  const link=j.passage(),dest=j.area(1).ports.find(o=>o.room===link.dest&&o.dest===link.room&&o.to===0)
  ok(j.travel(1,feet(dest.cell),dest.yaw+Math.PI));assert(j.state.visited['1:68'])
  const guard=j.patrol(1,j.map.zones.get(69));j.enter(feet(guard),0)
  const at=j.guardPose(guard),face={...at,z:at.z+.2}
  assert(j.fieldContact(face,0,0).alert);ok(j.fieldContact(face,0,.2))
  const s=j.state,b=s.battle
  const expected=s.campaignMode==='challenge'?'katana_basic':'katana_mirror_shatter'
  for(let step=0;step<8&&s.battle===b;step++){
    const hand=b.hand.map((id,i)=>({i,d:G.definition(s,id)})).filter(({i})=>!G.cardReason(s,i))
    const choice=hand.find(({d})=>d?.move&&d.action==='attack')||hand.find(({d})=>d?.move?.power>0)||hand.find(({d})=>d?.move)||hand[0]
    if(!choice){ok(j.dispatch({type:'endTurn'}));continue}
    const {i,d}=choice,rng=s.rng,p=G.combos.plan(s,d,i);assert.equal(s.rng,rng)
    const result=j.dispatch({type:'play',index:i});ok(result)
    if(d.origin!==expected)continue
    const hits=result.events.filter(e=>e.type==='damage'&&e.source==='player'&&e.skillId===d.id&&!e.shadow)
    assert(hits.length);near(hits[0].raw,s.atk*p.power/100)
    const dealt=result.events.filter(e=>e.type==='damage'&&e.target!=='player').reduce((n,e)=>n+e.hp,0)
    assert(dealt>0&&s.logs.some(line=>line.startsWith(d.name)&&line.endsWith(' · '+dealt+'伤害')),JSON.stringify([d.name,dealt,s.logs.slice(0,4)]))
    return {id:d.origin,raw:hits[0].raw,final:hits[0].final,rng,after:s.rng,preview:p.detail}
  }
  assert.fail('live route did not deal '+expected)
}
for(const [mode,seed,base] of [['challenge',1,14.82],['all-cards',1838034107,49.02]]){
  const fixture=chestSave(mode,seed),j=reload(fixture,false),k=reload(fixture,true)
  near(j.state.card,.012);near(k.state.card,.037);assert.equal(j.state.atk,19);assert.equal(k.state.atk,19)
  assert.deepEqual([j.state.maxhp,k.state.maxhp],[220,228])
  const a=field(j),b=field(k);assert.equal(a.id,b.id);assert.equal(a.rng,b.rng);assert.equal(a.after,b.after)
  near(a.raw,base*1.012);near(b.raw,base*1.037);assert.notEqual(a.preview,b.preview)
  console.log(mode,a.id,'raw',a.raw,b.raw,'final',a.final,b.final)
}
// Focused mechanics fixtures below. Keep targets alive and RNG equal to isolate per-hit scope.
const f=chestSave('all-cards',1838034107),freshBattles=new Map
function battle(family,wear){
  const key=family+':'+wear;if(freshBattles.has(key))return structuredClone(freshBattles.get(key))
  const j=reload(f,wear),s=j.state;ok(j.dispatch({type:'armWeapon',family}))
  ok(G.startBattle(s,{zone:0,node:16,type:'战斗',monsters:['court_bull','court_drake']}))
  for(const e of s.battle.enemies)e.hp=e.maxhp=10000
  G.loadEnemy(s,0);freshBattles.set(key,structuredClone(s));return s
}
function play(s,id){
  G.effect(s,{op:'generate',id});const b=s.battle,i=b.hand.length-1,d=G.definition(s,b.hand[i]);assert.equal(d.origin,id)
  const from=b.events.length,r=G.playCard(s,i);ok(r)
  return b.events.slice(from).filter(e=>e.type==='damage'&&e.target!=='player')
}
const pair=(fn)=>[false,true].map(fn)
for(const [id,count] of [['arts_swarm_6',10],['arts_swarm_2',8]]){
  const [a,b]=pair(wear=>{
    const s=battle('daggers',wear),pack=s.battle
    Object.assign(pack,{sun:100,moon:100,sunTurn:pack.turn,moonTurn:pack.turn})
    const hits=play(s,id);return {hits,card:s.card,rng:s.rng}
  })
  assert.equal(a.hits.length,count);assert.equal(b.hits.length,count)
  assert.equal(a.rng,b.rng);assert.deepEqual(a.hits.map(h=>[h.hit,h.target,h.critical]),b.hits.map(h=>[h.hit,h.target,h.critical]))
  assert.equal(new Set(b.hits.map(h=>h.target)).size,2)
  a.hits.forEach((h,i)=>near(b.hits[i].raw,h.raw*(1+b.card)/(1+a.card)))
}
const [left,right]=pair(wear=>{
  const s=battle('katana',wear),b=s.battle;b.heat=25
  const hits=play(s,'katana_mirror_split');assert.equal(hits.length,4)
  for(let i=0;i<hits.length;i+=2){const [body,image]=hits.slice(i,i+2);assert(!body.shadow&&image.shadow);assert.equal(image.final,Math.round(body.final*.8))}
  return hits
})
near(right[0].raw,left[0].raw*1.037/1.012)
// Real set accessories roll one of three stats. Test the lowest and highest
// native card roll, additive stacking with 流泉, and its true upgrade formula.
for(const [tier,value] of [[1,.04],[8,.075]]){
  const j=reload(f,false),s=j.state;let item
  for(let i=0;i<128&&!item;i++){
    const g=G.makeGear(s,tier,'accessory','common')
    if(g?.stats.card&&g.collection!=='independent')item=g
  }
  assert(item);near(G.gearStats(item).card,value)
  // Outside combat, fund this isolated smithing fixture; the live equip and
  // all five normal upgrades must preserve the item percentage.
  s.safe=true;s.gold=100000;s.materials=500;G.awardXP(s,G.xpThreshold(item.levelRequired))
  G.giveGear(s,item);ok(G.equip(s,item.uid));near(s.card,.012+value)
  for(let rank=1;rank<=5;rank++){ok(G.upgrade(s,item.uid));assert.equal(item.upgrade,rank);near(G.gearStats(item).card,value);near(s.card,.012+value)}
  ok(G.startBattle(s,{zone:0,node:16,type:'战斗',monsters:['court_bull']}))
  const [hit]=play(s,'katana_basic');near(hit.raw,s.atk*.78*(1+s.card))
}
const [none,worn]=pair(wear=>{
  const s=battle('katana',wear),b=s.battle,from=b.events.length
  // Deferred counter is fired by receiving an enemy hit, NOT by playing a damage card.
  G.effect(s,{op:'counter',mult:1.6});G.receiveDamage(s,10,b.enemies[0].instanceId,{attack:true})
  // Native post-office assistance: caught-up readiness is a fixture, the call and damage code are real.
  b.encounterContext.fieldPostAmbush=true;G.partyAssists.beginPost(s)
  ok(G.dispatch(s,{type:'partyAssist',id:'juzo'}))
  G.effect(s,{op:'state',id:'bleed',duration:2,clock:'enemy-action',data:{damage:8}},{source:'test-bleed'})
  b.heat=40;b.enemies[0].atb=1000;ok(G.endTurn(s))
  const raw=src=>b.events.slice(from).find(e=>e.type==='damage'&&e.source===src)?.raw
  const dot=raw('test-bleed');near(dot,8)
  return [raw('counter'),raw('assist:juzo'),raw(b.enemies[0].instanceId),dot]
})
assert(none.every(v=>v>0));assert.deepEqual(worn,none)
console.log('Equipment card damage: real saves, native single/area/random hits, random affix range, one mirror copy, DoT, delayed counter and Juzo assist passed.')
