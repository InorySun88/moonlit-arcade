// Real field and throne interactions; legal editor decks, no battle/hand/RNG/stat writes.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json')))
const entry=name=>'katana_'+name
const ok=r=>assert(r?.ok,r?.reason)
const pos=t=>({x:t.x,y:t.h??t.y,z:t.z})
function start(kind,seed,list){
  const j=createJourney(world,map,null,seed,'all-cards')
  const s=j.state;j.begin()
  assert.equal(list.length,20)
  const links=list.filter(id=>G.definition(s,id)?.link)
  assert.deepEqual(links,[])
  assert(list.every(id=>links.includes(id)||G.definition(s,id)?.family==='katana'))
  assert.equal(G.arsenal.legal(s,list,'katana'),'');ok(j.dispatch({type:'weaponDeck',family:'katana',cards:list}))
  assert.deepEqual(Array.from(s.items,g=>[g.templateId,g.upgrade]),[['corridor_armor',0],['solo_katana_01',0]])
  if(kind==='fox'){
    const z=j.map.zones.get(43)
    ok(j.enter(pos(z.bossTile||z.cells[0]),0));assert(j.prompt().startsWith('挑战'));ok(j.interact())
  }else{
    ok(j.enter(pos(j.map.curtain.gate.trigger),0));ok(j.interact())
    ok(j.travel(1,pos(j.area(1).ports[0].cell),0))
    const hall=j.map.zones.get(7),p=pos(hall.cells.at(-1))
    ok(j.enter(p,0))
    // Pace one metre back and forth in an eligible tile. The game picks the
    // encounter threshold, post and party. Do not request a specific roster.
    for(let n=0;!s.battle&&n<300;n++){
      const here={...p,x:p.x+(n%2?0:1)};j.enter(here,0);j.walkRisk(here,0,1)
    }
    assert(s.battle?.encounterContext.roaming)
  }
  const b=s.battle
  assert.deepEqual([s.lv,s.atk,s.def,s.hp,s.maxhp,s.graySlots.length,s.relics.length,s.weaponMastery['刀'].xp],[1,19,7,220,220,0,0,0])
  assert.deepEqual([s.equipment.armor,s.equipment.weapon].map(uid=>{const g=s.items.find(g=>g.uid===uid);return [g.templateId,g.upgrade]}),[['corridor_armor',0],['solo_katana_01',0]])
  assert.deepEqual([b.arm,b.swaps,b.turn,b.bladeGauge,b.bladeRank,b.heat,b.heatUsed,b.heatCap,b.hand.length],['katana',0,1,0,0,0,0,100,5])
  if(kind==='fox')assert.deepEqual(Array.from(b.enemies,e=>[e.monsterId,e.maxhp,e.level]),[['lord_0',2646,7]])
  else assert(b.enemies.every(e=>e.rewardKind==='normal'&&!e.reflectionOf))
  return {j,s,b}
}
const profiles={
 oboro:{basic:3,combo:3,leap:3,thunder:3,swallow:3,retreat:3,zanshin:2},
 lotus:{lotus_spark:3,lotus_rain:3,lotus_graft:3,lotus_veil:2,lotus_link:2,lotus_pluck:2,lotus_blaze:3,lotus_crown:2}}
profiles.mixed={combo:2,thunder:2,leap:2,swallow:2,lotus_spark:2,lotus_rain:3,lotus_graft:2,lotus_link:1,lotus_blaze:2,lotus_crown:2}
profiles.mirror={mirror_reflect:3,mirror_copy:3,mirror_split:3,mirror_pass:2,mirror_dodge:2,mirror_shatter:3,mirror_thousand:3,mirror_keep:1}
profiles.mirrorLotus={mirror_reflect:2,mirror_split:3,mirror_copy:2,mirror_dodge:1,mirror_thousand:2,lotus_rain:3,lotus_spark:2,lotus_blaze:3,lotus_crown:2}
const list=k=>Object.entries(profiles[k]).flatMap(([id,n])=>Array(n).fill(entry(id)))
function select(s,k,i){
 const b=s.battle,d=G.definition(s,b.hand[i]),m=d.move,key=m.book,p=G.combos.plan(s,d,i)
 const ids=b.hand.filter(id=>id!==d.id),face=id=>G.definition(s,id).move.book
 const has=k=>ids.some(id=>face(id)===k)
 const n=b.enemies.filter(e=>e.hp>0).length,air=b.enemies[b.enemyIndex].airborne,hot=b.heat,rank=b.bookRank||0
 const want=ids.map(uid=>({uid,key:face(uid)})).sort((a,c)=>(({isshin:0,sheathe:1,step:2,zanshin:3,vortex:5,basic:6,leap:7,swallow:9,thunder:10})[a.key]??8)-(({isshin:0,sheathe:1,step:2,zanshin:3,vortex:5,basic:6,leap:7,swallow:9,thunder:10})[c.key]??8))[0]?.uid
 const style=(k==='mixed'||k==='mirrorLotus')?m.school:k
 if(style==='mirror'){
   const val={split:65,copy:36,reflect:58,dodge:25,keep:12,pass:20,shatter:5,thousand:2}
   const active=b.clones?.length||0,k=m.mirror
   if(k==='dodge')val[k]+=Math.min(3,b.discard.filter(x=>G.definition(s,x).move?.school==='mirror').length)*18
   if(k==='thousand')val[k]+=n*12+active*20+(hot>65?26:0)
   if(k==='shatter')val[k]+=active*(n>1?21:14)
   if(k==='copy'&&ids.some(uid=>G.definition(s,uid).move.book==='rain'))val[k]+=70
   if(k==='pass'&&active>1&&b.draw.some(x=>G.definition(s,x).move.mirror==='thousand'))val[k]+=30
   let path=[],q=G.mirror.selection(s,d,path)
   for(let depth=0;q.options&&depth++<8;q=G.mirror.selection(s,d,path)){
     const opt=q.options.filter(x=>x!==G.mirror.done)
     const priority=uid=>{const a=G.definition(s,uid).move;return (q.zone==='手牌'&&k==='copy'&&a.book==='rain'?110:0)+(q.zone==='牌堆'&&k==='pass'&&a.mirror==='thousand'?60:0)+({reflect:30,split:40,thousand:16,shatter:12,pass:10,copy:8,keep:7,dodge:6,rain:20}[a.mirror||a.book]||1)}
     path.push(opt.sort((a,c)=>priority(c)-priority(a))[0]||G.mirror.done)
   }
   return {index:i,score:val[k]+(p.blade?.open?260:0),choice:path.length?path:undefined}
 }
 const score= style==='lotus'?(p.blade?.open?300:0)+({spark:60,rain:n>1?72:38,graft:40,veil:rank<2?8:2,link:b.discard.length&&b.heat-b.heatUsed>=30?39:4,pluck:37,blaze:has('crown')?160:has('rain')?120:has('graft')?107:70,crown:0})[key]
  :({basic:has('thunder')&&air?111:65,leap:air?97:121,vortex:air?105:85,thunder:air&&!has('thunder')?92:25,swallow:(!has('leap')||b.heat>=75||rank>=1)&&b.oboroStacks>=3?298:128,step:15,zanshin:18,isshin:b.refined?16:3,sheathe:7})[key]+(p.blade?.open&&rank<1&&hot<58?270:p.blade?.open&&rank<3&&hot<40?154:0)
 return {index:i,score,choice:style==='oboro'&&['step','vortex'].includes(key)&&want?[want]:undefined}}
function trial(k,kind,seed,debug=false){
 const {j,s,b}=start(kind,seed,list(k));assert(s.loadouts.katana.every(id=>k==='mixed'?['oboro','lotus'].includes(G.definition(s,id).move.school):k==='mirrorLotus'?['mirror','lotus'].includes(G.definition(s,id).move.school):G.definition(s,id).move.school===k));const limit=kind==='fox'?2:1,roster=Array.from(b.enemies,e=>[e.monsterId,e.maxhp])
 if(kind==='pair'&&roster.length!==2)return null
 let swallow=0,maxStacks=0,maxRank=0;const hist={};let maxBuff=0,crowns=0,maxC=0,single=0,capped=0,returns=0;let steps=0,maxsteps=0,cap=0,seen=0,trace=[],passes=0,term='turn-limit',t1=0,t2=0
 while(s.battle===b&&b.turn<=limit&&steps++<100){
   const alive=b.enemies.map((e,i)=>[e,i]).filter(([e])=>e.hp>0&&!e.reflectionOf).sort(([a],[c])=>(!!c.violet)-(!!a.violet)||a.hp-c.hp)
   if(alive.length)G.selectEnemy(s,alive[0][1])
   let opts=b.hand.map((id,i)=>G.cardReason(s,i)?null:select(s,k,i)).filter(Boolean).sort((a,b)=>b.score-a.score)
   let a=opts[0],turn=b.turn,at=b.events.length
   if(!a){passes++;trace.push('|');ok(j.dispatch({type:'endTurn'}))}
   else {let d=G.definition(s,b.hand[a.index]);trace.push(d.name);ok(j.dispatch({type:'play',index:a.index,choice:a.choice}))}
   maxBuff=Math.max(maxBuff,b.lotusAttack||0);maxStacks=Math.max(maxStacks,b.oboroStacks||0);maxRank=Math.max(maxRank,b.bookRank||0);let events=b.events.slice(at);swallow+=events.filter(e=>e.type==='card-start'&&e.id==='katana_swallow').length;crowns+=events.filter(e=>e.type==='card-start'&&e.bookTrigger==='焚苑送墓').length;maxC=Math.max(maxC,events.filter(e=>e.type==='card-start'&&e.bookTrigger==='焚苑送墓').length);for(const e of events.filter(e=>e.type==='book-crown')){hist[e.returned]=(hist[e.returned]||0)+1;single=Math.max(single,e.returned);capped+=+(e.after===200);returns++;}let dm=events.filter(e=>e.type==='damage'&&e.target!=='player'&&Number.isFinite(e.final)&&!e.shadow).reduce((a,e)=>a+e.final,0)
   if(turn===1)t1+=dm;else t2+=dm
   maxsteps=Math.max(maxsteps,events.filter(e=>e.type==='book-effect').length);cap+=events.filter(e=>e.type==='book-chain-limit').length
 }
 assert(steps<100,'no action-budget exhaustion');assert.equal(b.swaps,0);const won=s.lastBattle?.outcome==='win'&&b.turn<=limit
 return {seed,hist,swallow,maxStacks,maxRank,ko:s.gameOver||false,maxBuff,single,capped,returns,crowns,maxC,won:!!won,turn:b.turn,t1,t2,left:b.enemies.map(e=>[e.hp,e.violet||0]),roster,steps,maxsteps,cap,...(debug?{trace,ex:b.events.filter(e=>e.type==='book-effect').length,rank:b.bookRank,heat:b.heat,stack:b.oboroStacks}:{} )}
}
const count=Number(process.argv[2]||32),debug=process.argv.includes('--debug'),scope=process.argv[3]||'both'
const seeds=Array.from({length:count},(_,i)=>2000003+104729*i)
for(const k of (scope==='both'?['oboro','lotus']:[scope])){
 const qualifies={};for(const t of ['pair','fox']){
 const rs=seeds.map(seed=>trial(k,t,seed,debug)).filter(Boolean)
 if(process.argv.includes('--records'))for(const record of rs)console.log(JSON.stringify({record:true,k,t,...record}))
 qualifies[t]=rs.filter(r=>r.won).map(r=>r.seed)
 const rx=key=>rs.length?[Math.min(...rs.map(x=>x[key])),Math.max(...rs.map(x=>x[key]))]:[]
 console.log(JSON.stringify({k,t,n:rs.length,won:rs.filter(r=>r.won).length,one:rs.filter(r=>r.won&&r.turn===1).length,t1:rx('t1'),t2:rx('t2'),swallow:rx('swallow'),stacks:rx('maxStacks'),rank:rx('maxRank'),KOs:rs.filter(x=>x.ko).length,singleReturns:rx('single'),returnedHistogram:rs.reduce((o,x)=>{for(const [n,k] of Object.entries(x.hist))o[n]=(o[n]||0)+k;return o},{}),activationCount:rs.reduce((n,x)=>n+x.returns,0),capActivationCount:rs.reduce((n,x)=>n+x.capped,0),capRuns:rs.filter(x=>x.capped).length,maxBuff:rx('maxBuff'),maxOneBuff:Math.max(0,...rs.filter(x=>x.won&&x.turn===1).map(x=>x.maxBuff)),oneWithoutCrown:rs.filter(x=>x.won&&x.turn===1&&!x.crowns).length,crowns:rx('crowns'),steps:rx('steps'),triggers:rx('maxsteps'),guards:rs.reduce((s,r)=>s+r.cap,0),examples:debug?rs.slice(0,2):rs.filter(r=>r.won).slice(0,1)}))
 }
 const both=qualifies.pair.filter(seed=>qualifies.fox.includes(seed));console.log(k,'same-seed T1 pair + T≤2 Fox:',both.length,both)
 if(k==='lotus'&&count>=32||['mirror','mirrorLotus'].includes(k)&&count>=12)assert(both.length,'at least one legal level-one single-Katana deck must clear both real encounters')
}
