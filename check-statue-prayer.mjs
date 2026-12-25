// Controller and save regressions for the real white-winged statues. Run modes in
// separate processes: each loaded journey owns four large map instances.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {votiveAt} from './dist/votive.js'
const groups=['all-cards','challenge','legacy','events'],group=process.argv[2]
if(!group){
  for(const name of groups){
    const child=spawnSync(process.execPath,[...process.execArgv,process.argv[1],name],{stdio:'inherit'})
    if(child.error)throw child.error
    if(child.status!==0)process.exit(child.status??1)
  }
  const rewards=spawnSync(process.execPath,['check-win-receipt.mjs'],{cwd:new URL('.',import.meta.url),stdio:'inherit'})
  process.exit(rewards.status??1)
}
assert(groups.includes(group))
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,W,X,createJourney,saveSlot}=await import('./dist/rpg.js')
const source=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const mode=group==='challenge'?'challenge':'all-cards',slot=saveSlot(mode),other=saveSlot(mode==='challenge'?'all-cards':'challenge')
const saved=new Map([[other,'other mode must not change']])
const storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
const open=()=>createJourney(source,buildMap(layout),storage,221,mode)
let j=open(),s=j.state
const t=id=>j.map.zones.get(id).cells[0],point=t=>({x:t.x,y:t.h,z:t.z})
const enter=t=>j.enter(point(t),0),raw=()=>JSON.parse(saved.get(slot))
const revive=()=>{j=open();assert(j.saved&&!j.incompatible);s=j.state;j.enter(j.begin(),0)}
const crystal=s=>s.materials,sites=s=>Array.from(s.permanent.prayerShrines||[])
function pray(tile){
  enter(tile);assert.match(j.prompt(),/祈祷/)
  const before=crystal(s),gold=s.gold,r=j.interact()
  assert(r.ok&&r.rest);assert.deepEqual(r.prayer,votiveAt(tile.zone))
  assert.equal(s.hp,s.maxhp);assert.equal(s.checkpoint.hp,s.maxhp)
  assert.equal(s.checkpoint.node,tile.id);assert.equal(crystal(s.checkpoint),crystal(s))
  assert.equal(s.gold,gold);assert.deepEqual(sites(s),sites(s.checkpoint))
  assert.equal(crystal(s)-before,r.blessing?.crystals||0)
  return r.blessing||{crystals:0,archive:false}
}
j.begin()
if(group==='all-cards'||group==='challenge'){
  // Follow existing traversable room edges, including the actual Candle Altar fight.
  // No destination warp, invented shrine, granted item, pre-seeded checkpoint or fake victory.
  let p={...j.place};j.enter(p,0)
  const walk=target=>{
    const tree=wallDirections(j.map,target)
    let at=j.map.at(p.x,p.z,p.y),n=0;assert(tree.has(at))
    while(at!==target){
      assert(++n<100);const next=tree.get(at).to,dx=next.x-p.x,dz=next.z-p.z
      const steps=Math.ceil(Math.hypot(dx,dz)/.14)
      for(let i=0;i<steps;i++){
        j.map.walk(p,dx/steps,dz/steps,.29,(x,z,from)=>j.guardBoundary(x,z,from))
        j.enter(p,0);if(!s.battle)j.fieldContact(p,0,n+i/steps)
        if(s.battle){
          const before=sites(s)
          for(let turns=0;s.battle&&turns<140;turns++)assert(j.dispatch({type:'auto'}).ok)
          assert.equal(j.receipt?.outcome,'win','natural fight on statue route')
          assert.deepEqual(sites(s),before,'a victory must not count as prayer')
          j.leave();j.enter(p,0)
        }
      }
      at=j.map.at(p.x,p.z,p.y);assert.equal(at,next)
    }
  }
  assert.deepEqual(sites(s),[]);const firstMat=crystal(s)
  assert(G.rest(s).ok);assert.equal(crystal(s),firstMat);assert.deepEqual(sites(s),[])
  assert.deepEqual({...pray(t(0))},{crystals:2,archive:false})
  assert.deepEqual(sites(s),['0:0']);assert.equal(pray(t(0)).crystals,0)
  assert.equal(crystal(s),firstMat+2);revive();p={...j.place}
  assert.deepEqual(sites(s),['0:0']);assert.equal(pray(t(0)).crystals,0)
  const firstGold=s.gold
  // The old B1 oak post is now a late return. The mess shrine is on the accessible camp side.
  walk(t(632));assert.deepEqual({...pray(t(632))},{crystals:0,archive:false})
  assert.equal(s.questProgress.altars,2);assert.equal(s.souls.gray.gray_archive||0,0)
  walk(t(18));assert.deepEqual({...pray(t(18))},{crystals:0,archive:true})
  assert.equal(s.questProgress.altars,3);assert.equal(s.souls.gray.gray_archive,1);assert(s.grayUnlockedSlots>=3)
  assert.deepEqual(sites(s),['0:0','0:632','0:18']);assert.equal(pray(t(18)).archive,false)
  assert(s.gold>=firstGold);const after=crystal(s);revive()
  // Exercise the normal defeat/retry path against its real, last statue checkpoint.
  const battle=G.startBattle(s,{zone:0,node:18,type:'战斗',monsters:[{id:'court_ember'}]})
  assert(battle.ok&&s.battle);G.defeat(s);assert(s.gameOver);j.leave();assert(!s.gameOver)
  assert.equal(s.node,18);assert.equal(crystal(s),after);assert.equal(pray(t(18)).crystals,0)
  // Isolated NG+ eligibility boundary: no replay of the full endgame is needed.
  s.demoComplete=true;assert(j.dispatch({type:'newCycle'}).ok);assert.equal(s.ngPlus,2)
  revive()
  assert.equal(s.node,0);assert.equal(s.checkpoint.node,0)
  assert.deepEqual(sites(s),['0:0','0:632','0:18'])
  assert.equal(pray(t(0)).crystals,0);assert.equal(s.souls.gray.gray_archive,1);assert.equal(crystal(s),after)
  enter(t(18))
  assert(j.dispatch({type:'loadCheckpoint'}).ok);revive()
  assert.equal(s.node,0)
  assert.equal(s.ngPlus,2);assert.equal(pray(t(0)).crystals,0);assert.equal(crystal(s),after)
  assert.equal(saved.get(other),'other mode must not change')
  console.log(mode+': walked to 沉钟葬堂 / 退伍者食堂 / 军营门房; +2/0/0; card on third only, no crystal from combat, ordinary rest, reload, defeat or NG+.')
}
if(group==='legacy'){
  // An old, already-used healing checkpoint has no first-prayer receipt.
  // Retain its material balance, old credit and earned gear; do not pay on load.
  const fixture=raw()
  for(const v of [fixture.state,fixture.state.checkpoint]){
    v.materials=17;v.questProgress.altars=2;v.permanent['altar_0:7']=v.permanent['altar_0:8']=true
    const p=v.roomExploration.rooms['0:0']
    if(p&&typeof p==='object')p.rewardClaimed=true
    v.cleared['0:7']=true
  }
  saved.set(slot,JSON.stringify(fixture))
  revive();assert.equal(crystal(s),17);assert.deepEqual(sites(s),[])
  assert(G.grantCard(s,'katana_basic').ok)
  const unrelated=structuredClone(s.cardRewards)
  assert(unrelated.some(r=>r.id==='katana_basic'))
  assert.deepEqual({...pray(t(0))},{crystals:2,archive:true})
  assert.deepEqual(JSON.parse(JSON.stringify(s.cardRewards)),unrelated)
  assert.equal(crystal(s),19);assert.equal(s.permanent['altar_0:7'],true);assert.equal(s.cleared['0:7'],true)
  assert.equal(s.questProgress.altars,3);assert.equal(s.souls.gray.gray_archive,1)
  revive();assert.equal(pray(t(0)).crystals,0);assert.equal(crystal(s),19)
  // A veteran who already owns the card/slot keeps them without another receipt.
  const veteran=raw()
  for(const v of [veteran.state,veteran.state.checkpoint]){
    delete v.permanent.prayerShrines;v.grayUnlockedSlots=4
  }
  saved.set(slot,JSON.stringify(veteran));revive();assert.deepEqual({...pray(t(0))},{crystals:2,archive:false})
  assert.equal(s.souls.gray.gray_archive,1);assert.equal(s.grayUnlockedSlots,4)
  console.log('Legacy checkpoint: no grant on load; old 2/3 becomes 3/3, once-only gift; earned balances, clear flags, gray card and higher slots are preserved.')
}
if(group==='events'){
  // Generated terminal cells in a legacy altar must become inert even when
  // configured to always roll a random treasure. Other room types still pay.
  const room=(id,type)=>({id,type,width:1,height:1,defaultEvents:true,events:[]})
  const altar=room(70001,'祭坛'),oldGold=s.gold,oldMat=crystal(s)
  const p=X.record(s,altar);p.rules.encounterChance=0;p.rules.treasureChance=1
  const seed=s.rng
  for(const automatic of [true,false]){
    assert(X.inspect(s,altar,{automatic}).ok);assert(!W.presentation(s));assert(!X.investigable(s,altar,p))
  }
  G.roomEvent(s,altar);W.presentGenerated(s,{kind:'altar',position:1})
  assert(!W.presentation(s));assert.equal(s.rng,seed);assert.equal(s.gold,oldGold);assert.equal(crystal(s),oldMat)
  assert(!s.cleared['0:70001']);assert(!s.questProgress.altars)
  const inscription=room(70002,'事件'),chest=room(70003,'宝箱')
  for(const [r,gold,material] of [[inscription,15,0],[chest,30,1]]){
    const g=s.gold,m=crystal(s);const result=X.inspect(s,r)
    assert(result.ok);assert.equal(s.gold-g,gold);assert.equal(crystal(s)-m,material)
    const scene=W.presentation(s);assert(scene);assert(W.advancePresentation(s,scene.receiptId).ok)
    assert(X.inspect(s,r).repeated);assert.equal(s.gold-g,gold)
  }
  // Real map: the authored equipment chest in a room classified as 祭坛 stays.
  const r=j.room(3,2),e=r.events.find(x=>x.id==='gear_chest_solo_offhand_04')
  assert(e&&r.type==='祭坛');s.zone=2;s.node=r.id;const pos=X.record(s,r);pos.position=e.cell
  const n=s.items.length;assert(X.inspect(s,r).ok);assert.equal(W.presentation(s).eventId,e.id);assert.equal(s.items.length,n+1)
  assert.equal(s.items.at(-1).templateId,'solo_offhand_04')
  // Old scene IDs contain only coordinates. Remove only the known receipt;
  // leave the authored chest, same-ID generated inscription and unrelated flags.
  const keep=JSON.parse(JSON.stringify(W.presentation(s)))
  s.checkpoint=structuredClone({...s,checkpoint:undefined})
  for(const v of [s,s.checkpoint]){
    const a=v.roomExploration.rooms['0:70001']
    a.events[a.total]={kind:'altar',status:'pending',position:a.total};a.last={...a.events[a.total]};a.rewardClaimed=true
    const gone={...keep,eventId:'generated_0_70001_1',title:'祭坛回响',lines:[{text:'祭坛留下2份魂晶。'}]}
    v.worldState.presentations=[gone,{...keep,eventId:'generated_0_70001_1',title:'调查铭文'},keep]
    v.worldState.flags.untouched=true
  }
  const migrated=G.migrate(structuredClone(s))
  for(const v of [migrated,migrated.checkpoint]){
    assert.deepEqual(Array.from(v.worldState.presentations,x=>x.title),['调查铭文',keep.title])
    assert(v.worldState.flags.untouched&&v.roomExploration.rooms['0:70001'].rewardClaimed)
    assert.equal(v.roomExploration.rooms['0:70001'].events[1].kind,'quiet')
    assert.deepEqual(v.worldState.receipts[e.id],s.worldState.receipts[e.id])
    assert.equal(v.gold,s.gold);assert.equal(crystal(v),crystal(s))
  }
  console.log('Legacy generated altars: no action, reroll or reward. Generated inscriptions/chests, authored altar-room equipment and both save copies preserved.')
}
