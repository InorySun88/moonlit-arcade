// Replays on the shipped rules. Only normal player actions are sent; no forced
// hand, replacement RNG, adjusted combat stats, dummy enemies or potions.
// Optional argument: another checkout's dist directory for an A/B comparison.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const dist=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('./dist/',import.meta.url)
const read=file=>fs.readFileSync(new URL(file,dist),'utf8'),box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {G,createJourney}=await import(new URL('rpg.js',dist)),{buildMap}=await import(new URL('area.js',dist))
const world=JSON.parse(read('rules/world-map.json')),entry=JSON.parse(read('area.json'))
const cards={copy:'mirror_copy',split:'mirror_split',thousand:'mirror_thousand',shatter:'mirror_shatter',reflect:'mirror_reflect',rain:'lotus_rain',spark:'lotus_spark'}
const id=name=>'katana_'+cards[name]
// Exactly 20 cards in one legal deck; both targets use this order.
const deck=['reflect','copy','split','thousand','shatter','rain','spark'].flatMap(name=>Array(name==='spark'?2:3).fill(id(name)))
const runs=[
  // "copy:split" = 照影, with 叠影 selected in the actual hand. @1 = aim
  // at the ordinary escort. A "|" hands the turn to the real enemy AI.
  [5,'pair','copy:rain copy:split reflect@1 shatter copy:split spark@0 shatter'],
  [7,'pair','rain copy:split reflect@1 copy:shatter thousand split split shatter'],
  [8,'pair','copy:thousand split copy:shatter copy:split rain shatter thousand split spark@1 spark@1 spark@1 spark@1 rain rain rain'],
  [8,'fox','reflect@0 reflect@0 split rain copy:shatter thousand split spark@0 shatter'],
  [7,'fox','copy:split copy:reflect@0 shatter thousand shatter | thousand split split shatter'],
]
function journey(seed,mode){
  const j=createJourney(world,buildMap(entry),null,seed,mode);j.begin();return j
}
const starter=journey(8,'challenge').state
assert(!starter.souls.red[id('shatter')])
assert(!starter.loadouts.katana.some(k=>k===id('shatter')))
assert.notEqual(G.arsenal.legal(starter,deck,'katana'),'','chapter-locked starter must not gain this full-library deck')
let failures=0
for(const [seed,kind,inputs] of runs){
  const j=journey(seed,'all-cards'),s=j.state,pair=kind==='pair',zone=pair?1:0,node=pair?7:43,r=j.room(node,zone)
  assert.deepEqual([s.lv,s.atk,s.def,s.hp,s.maxhp,s.graySlots.length,s.weaponMastery['刀'].xp],[1,19,7,220,220,0,0])
  assert.deepEqual(Array.from(s.items,k=>[k.templateId,k.upgrade]),[['corridor_armor',0],['solo_katana_01',0]])
  assert.equal(G.arsenal.legal(s,deck,'katana'),'')
  assert(G.dispatch(s,{type:'weaponDeck',family:'katana',cards:deck}).ok)
  // Let the shipped room/patrol selector choose its own monsters, levels, shields
  // and threshold scripts (not two copies of an easy training-room enemy).
  const ctx={zone,node,type:r.type}
  if(pair)Object.assign(ctx,{roaming:true,fieldCell:G.exploration.endCell(G.exploration.layout(r)),
    encounterIndex:r.encounterIndex??Array.from({length:node},(_,i)=>j.room(i,zone)).filter(v=>['战斗','精英'].includes(v?.type)).length})
  assert(G.startBattle(s,ctx).ok)
  const b=s.battle,ids=()=>Array.from(b.enemies,e=>[e.monsterId,e.maxhp,e.level,e.rewardKind||e.kind,!!e.escort])
  assert.deepEqual([b.arm,b.turn,b.heat,b.heatCap,b.heatUsed,b.energy,b.hand.length],['katana',1,0,100,0,0,5])
  assert.deepEqual(ids(),pair?[['mob_1_1',1005,1,'normal',false],['mob_1_9',1090,1,'normal',true]]:[['lord_0',2646,7,'boss',false]])
  let reason
  for(const token of inputs.split(' ')){
    if(!s.battle)break
    assert.equal(b.arm,'katana')
    let result
    if(token==='|')result=G.endTurn(s)
    else{
      const [card,target]=token.split('@'),[play,choice]=card.split(':')
      if(target!=null)G.selectEnemy(s,Number(target))
      const find=(name,exclude)=>b.hand.find(uid=>uid!==exclude&&G.definition(s,uid).origin===id(name))
      const uid=find(play),other=choice&&find(choice,uid)
      if(!uid||choice&&!other){reason='card not in natural hand: '+token;break}
      result=G.dispatch(s,{type:'play',index:b.hand.indexOf(uid),...(choice?{choice:[other]}:{})})
    }
    if(!result.ok){reason=result.reason;break}
  }
  const won=!s.battle&&s.lastBattle?.outcome==='win'&&b.turn<=(pair?1:2)
  assert.equal(b.swaps,0)
  const damageLeft=Array.from(b.enemies).filter(e=>!e.reflectionOf).map(e=>[e.hp,e.violet||0])
  console.log(JSON.stringify({seed,encounter:kind,turn:b.turn,won,remainingHpAndViolet:damageLeft,...(reason?{reason}:{})}))
  if(!won)failures++
}
assert.equal(failures,0,'one opening and deck for both real encounters; see natural-hand replay results above')
