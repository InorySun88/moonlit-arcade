import {earnedLensReturn,nearShutter,lensPorchThroat,lensPorchSetback} from './return-shutters.js'
import {extendWorkshopWorld,workshopMapPhase} from './workshop-story-layout.js'
import {formerCourtFoot} from './court-impact.js'
import {dodge} from './workshop-story-terrain.js'
import {nearPlazaMeet,retiredWorkshopStory,workshopBeastLocked,beastWait,newWorkshopStory,readWorkshopStory,workshopPhase,phases,beginWorkshopBeat,completeWorkshopBeat,applyWorkshopImpact,advanceWorkshopPage,juzoEnteredWorkshop} from './workshop-story-state.js'
import {workshopScenes} from './workshop-story-scenes.js'
import {saveSlot,hasLegacySave} from './save-slots.js'
import {openingEnemy,startLesson,nextLesson,lessonAllows,lessonAfterCard} from './first-battle.js'
import {altarPages,altarPageIndex,prayerPage} from './altar-story.js'
import {fujinoCard} from './fujino-assist.js'
export {slot,saveSlot,hasSave,eraseSave} from './save-slots.js'
import './combos.js'
import {active as chapterOne,blocksZone,locked as chapterLocked,claim as chapterChest} from './chapter-one.js'
import {riskBand,advanceRisk,prepareWorkshopPacing,workshopRiskMetres} from './encounter-risk.js'
import {fieldFoeLevel} from './chapter-enemy-levels.js'
import {patrolLane,patrolPose,touchingGuard,inGuardZone} from './field-patrol.js'
import {cellar} from './cellar-plan.js'
import {cellarFloor} from './cellar-floor.js'
import {atNeedleWinch,atNeedleSeal,walkNeedleMark,inspectNeedleWinch,inspectNeedleSeal,needleGuide} from './foundry-plan.js'
import {connectTower} from './avenue-plan.js'
import * as chapterTwo from './chapter-two-route.js'
import {atWindSeal,walkWindMark,windGuide,inspectWindSeal} from './keep-plan.js'
import {areaMap} from './area.js'
import {syncObservatory,retainObservatoryPassage} from './observatory-walk.js'
import {votiveAt,openAisle} from './votive.js'
import {fallPose,unsupported} from './workshop-ruins-paths.js'
import {seesRelease} from './royal-breach.js'
import {covenants,collectSeals,offerSeal,status as bondStatus} from './friendships.js'
import {postChapters,chapterScene} from './field-post-chapters.js'
import {birth,postGuards,operateWall,wallDirections,wallTarget,observatoryTarget,crossed,knowsJuzo,fujinoInParty,depthLock,depthLockEn} from './outer-wall-plan.js'
import {regions,upperGalleries,avenueGuardId} from './regions.js'
import './rules/corridor-bosses.js'
// Original Eclipse rules are loaded, in their native order, by index.html.
export const G=globalThis.SoulGame, W=G.world, X=G.exploration, catalog=G.getContent()
// Read both inventories. Receipt queues describe past events, not what the
// player still owns; a spent seal, sold trophy or salvaged drop is not a loss.

const delta=(a={},b={})=>Object.fromEntries(Object.entries(a).filter(([id,n])=>n>(b[id]||0)).map(([id,n])=>[id,n-(b[id]||0)]))
const over=(a,b)=>Math.max(0,(a||0)-(b||0))
function checkpointLoss(s){
  const c=s.checkpoint,catalog=G.getContent(),cards=[],changes=[],sealCounts=[]
  const cardName=id=>G.definition(s,id)?.name||id
  function cardBook(a,b,owner){
    for(const [id,amount] of Object.entries(delta(a,b)))cards.push({id,name:cardName(id),amount,...(owner&&{owner})})
  }
  for(const [color,book] of Object.entries(s.souls||{}))cardBook(book,c.souls?.[color])
  cardBook(s.bossCopies,c.bossCopies)
  for(const [owner,book] of Object.entries(s.summonOwned||{}))cardBook(book,c.summonOwned?.[owner],owner)
  const line=(en,zh)=>changes.push([en,zh])
  const step=(en,zh,from,to,unit='')=>{
    if(from>to){const suffix=' '+unit+from+' → '+unit+to;line(en+suffix,zh+suffix)}
  }
  for(const [npc,d] of Object.entries(covenants)){
    const a=bondStatus(s,npc),b=bondStatus(c,npc),lost=over(Math.max(0,a.held),Math.max(0,b.held))
    if(lost)sealCounts.push([npc,lost])
    step(d.npc[0]+' bond',d.npc[1]+'好感',a.rank,b.rank)
  }
  const kept=new Map(c.items.map(g=>[g.uid,g])),items=[]
  for(const g of s.items){
    const old=kept.get(g.uid)
    if(!old)items.push(g)
    else step(g.name+' upgrade',g.name+'强化',g.upgrade||0,old.upgrade||0,'+')
  }
  const namedFlags=(now,saved,describe)=>{
    for(const [id,on] of Object.entries(now||{}))if(on&&!saved?.[id])line(...describe(id))
  }
  namedFlags(s.regionMarks,c.regionMarks,id=>['Region mark · '+(G.REGION_MARKS[id]?.name||id),'区域印记 · '+(G.REGION_MARKS[id]?.name||id)])
  step('Gray card slots','灰卡槽位',s.grayUnlockedSlots||0,c.grayUnlockedSlots||0)
  namedFlags(s.explorationAbilities,c.explorationAbilities,id=>({double_jump:['Ability · Double jump','探索能力 · 二段跳'],bat_flight:['Ability · Bat flight','探索能力 · 蝙蝠变身']}[id]||['Ability · '+id,'探索能力 · '+id]))
  if(s.permanent?.stealUnlocked&&!c.permanent?.stealUnlocked)line('Skill · Steal','技能 · 偷盗')
  for(const type of s.weaponTypesOwned||[])if(!c.weaponTypesOwned?.includes(type))line('Weapon family · '+type,'武器解锁 · '+type)
  if(s.chapterOneCleared&&!c.chapterOneCleared)line('Outer Wall cleared','外墙通关')
  // Compare rank and its remaining XP together. Crossing a rank can spend XP,
  // so subtracting only XP would conceal the lost promotion.
  function progress(book,old,field,name,tag,defaults){
    for(const [id,v] of Object.entries(book||{})){
      const p=old?.[id]||{},r=v[field]??defaults,q=p[field]??defaults,x=v.xp||0,y=p.xp||0
      if(r>q||r===q&&x>y){
        const n=name(id),a=r+' ('+x+' XP) → '+q+' ('+y+' XP)'
        line(n+' '+tag[0]+' '+a,n+tag[1]+' '+a)
      }
    }
  }
  const masteryName=id=>catalog.equipment[id]?.name||Object.values(catalog.equipment).find(t=>t.mastery?.key===id)?.name||id
  progress(s.equipmentMastery,c.equipmentMastery,'stage',masteryName,['mastery','熟练段位'],0)
  progress(s.weaponMastery,c.weaponMastery,'stage',id=>id,['mastery','熟练段位'],0)
  progress(s.skillGrowth,c.skillGrowth,'level',id=>catalog.progression?.skills?.[id]?.name||id,['skill','技能等级'],1)
  for(const [id,n] of Object.entries(s.rareGrowth||{}))step(cardName(id)+' upgrade',cardName(id)+'强化',n,c.rareGrowth?.[id]||0,'+')
  for(const [id,v] of Object.entries(s.bossGrowth||{})){
    const p=c.bossGrowth?.[id],name=cardName(id)
    // No retained boss means no level to revert *to*. Its basic form was
    // already counted as a card; mention only extra growth earned with it.
    if(!p){
      if(v.level>1||v.evolution>0)line(name+' · Lv. '+v.level+'/'+v.cap+' · evolution '+v.evolution,name+' · Lv. '+v.level+'/'+v.cap+' · 进化 '+v.evolution)
    }else{
      step(name+' level',name+'等级',v.level||1,p.level||1)
      step(name+' evolution',name+'进化',v.evolution||0,p.evolution||0)
      step(name+' level cap',name+'等级上限',v.cap||0,p.cap||0)
    }
  }
  for(const [id,t] of Object.entries(s.trials||{}))step('Trial · '+id,'试炼 · '+id,t.stage||0,c.trials?.[id]?.stage||0)
  namedFlags(s.grayKnowledge,c.grayKnowledge,id=>['Steal discovery · '+(catalog.monsters[id]?.name||id),'偷盗发现 · '+(catalog.monsters[id]?.name||id)])
  // Map receipts, duplicate deck entries, derived stats and real-world boss
  // cooldowns are not items lost. Cooldowns and saved deck recipes survive.
  return {level:c.lv,xp:over(s.xp,c.xp),loot:{cards,sealCounts,changes,items,
    gold:over(s.gold,c.gold),materials:over(s.materials,c.materials),relics:s.relics.filter(id=>!c.relics.includes(id)),
    fragments:delta(s.fragments,c.fragments),inventory:{...delta(s.worldState?.inventory,c.worldState?.inventory),healing_potion:over(s.potions,c.potions)}}}
}

const win=s=>s.lastBattle?.outcome==='win'&&s.lastBattle?.pendingConfirmation
const requireOK=r=>{if(r&&!r.ok)throw Error(r.reason||'事件暂时无法结算');return r}
const storyVersion=13,wallRevision=5,cellarRevision=4
// The room grid is rebuilt by exploration.record. Persist the rolls, including
// empty cells, so revisiting a quiet spot can never turn it into a chest.
const packed=new WeakMap()
function packRoom(room){
  const {cells,cellOrder,geometrySignature,visited,events,...record}=room
  // Integer cell keys enumerate in order. Save consecutive quiet rolls as
  // inclusive ranges, leaving gaps for unvisited cells and authored events.
  const ranges=[]
  for(const n in events){
    const e=events[n]
    if(visited[n]===true&&e.kind==='quiet'&&e.status==='done'&&Object.keys(e).length===3&&e.position===+n){
      if(ranges.at(-1)===+n-1)ranges[ranges.length-1]=+n
      else ranges.push(+n,+n)
      // A checkpoint deep-copies the last roll, so compare by value too.
      if(record.last===e||record.last?.position===+n&&JSON.stringify(record.last)===JSON.stringify(e))record.last=+n
    }else (record.events??={})[n]=e
  }
  if(ranges.length)record.quietRanges=ranges
  for(const n in visited)if(!events[n]||record.events?.[n])(record.visited??={})[n]=visited[n]
  const {columns,rows,total,rules,cellVersion,spawnPlacementVersion,spawnPlacementCell,shaped,endCell,...progress}=record
  const pattern={columns,rows,total,rules,cellVersion,spawnPlacementVersion,spawnPlacementCell,shaped,endCell}
  return {visit:room.worldVisit,progress,text:JSON.stringify(progress),pattern,signature:JSON.stringify(pattern)}
}
function saveProgress(state,live,patterns=[],lookup=new Map()){
  const log=state?.roomExploration
  if(!log)return state
  const rooms={},saved=new Map(),here=state.zone+':'+state.node
  // Share room templates and unchanged checkpoint records on disk only.
  for(const key in log.rooms){
    // Only the occupied room changes, and every entry advances its visit
    // number. Reuse the others instead of packing the whole castle again.
    const room=log.rooms[key]
    let pack=key===here?null:packed.get(room)
    if(!pack||pack.visit!==room.worldVisit){
      pack=packRoom(room)
      if(key!==here)packed.set(room,pack)
    }
    const {progress,text,pattern,signature}=pack
    if(!lookup.has(signature))lookup.set(signature,patterns.push(pattern)-1)
    const id=lookup.get(signature),same=live?.get(key)
    saved.set(key,{text,id})
    rooms[key]=same&&same.text===text&&same.id===id?0:{...progress,pattern:id}
  }
  if(live)return {...state,roomExploration:{...log,cellarRevision,rooms}}
  return {...state,roomExploration:{...log,cellarRevision,rooms,patterns},checkpoint:saveProgress(state.checkpoint,saved,patterns,lookup)}
}
export const actual=c=>c.origin||c.id
export const equipment=(s,key)=>s.items.find(g=>g.uid===s.equipment[key])
export const enemyId=r=>r.type==='主Boss'?'lord_'+r.region:'secret_'+r.region+'_'+r.secretIndex
export const isLord=r=>r.type.includes('Boss')

export const flowBlade='solo_katana_01'

// Check the saved pose itself. Snapping to a nearby tile can put a player
// across a closed door, or turn a different floor into a valid checkpoint.
export function restoreCell(map,p){
  if(!p||![p.x,p.y,p.z].every(Number.isFinite))return
  const tile=map.at(p.x,p.z,p.y)
  if(!tile||tile.log&&!tile.log.open)return
  // A late obstacle's escape allowance is for someone already moving.
  // Never accept a saved foot position in a hole or across a railing.
  const strict=map.curtain?.ruins&&tile.id>=750&&tile.id<990
  if(Math.abs(map.floor(p.x,p.z,false,p.y)-p.y)<.001&&map.clear(p.x,p.z,.29,0,p.y,strict?undefined:p))return tile
}

// A write failure is not necessarily a quota failure. Only promise an earlier
// save when this attempt actually read one from the current mode's slot.
const saveProblems={
  quotaKept:['Storage is full. Latest progress not saved; your previous save is unchanged.','存储空间不足，无法保存最新进度。原档已保留。'],
  quota:['Storage is full. Latest progress not saved. Keep this page open.','存储空间不足，无法保存最新进度。请先不要关闭页面。'],
  writeKept:['Latest progress could not be saved. Your previous save is unchanged.','本机无法保存最新进度。原档已保留。'],
  write:['Latest progress could not be saved. Keep this page open.','本机无法保存最新进度。请先不要关闭页面。'],
  foreign:['This save belongs to another mode. It has not been overwritten.','存档模式不匹配，未覆盖原档'],
  read:['Could not read the save safely. Nothing was overwritten.','存档无法安全读取，未覆盖原档'],
  changed:['The save changed. Reload before continuing.','存档已变更，请刷新后继续'],
  deleted:['The save was deleted. Reload before continuing.','存档已删除，请刷新后继续']
}
export function createJourney(world,entry,storage,seed,mode='all-cards',onSaveNotice,checkPriorCachePose,workshopFactory,activeStair){
  const legacyEntry=entry
  const key=saveSlot(mode),backup=key+'.backup'
  const cellarMap=cellarFloor(regions[cellar]),chapel=cellarFloor({...regions[2],floors:[]})
  // Outdoor maps 0/1 index their cells directly. Survey map setup only needs counts.
  const zones=W.apply(world,w=>{
    if(!workshopFactory)return upperGalleries(w,entry,cellarMap,chapel)
    const canonical=workshopFactory(7)
    upperGalleries(w,canonical,cellarMap,chapel)
    extendWorkshopWorld(w,canonical,[workshopFactory(0),workshopFactory(1)])
  },id=>id>=2),maps=[]
  zones[0].name=regions[0].name
  for(const [id,zone] of zones.entries()){
    let patrol=0,vault=0
    for(const r of zone.nodes)if(r){
      r.region=id
      if(id===cellar&&cellarMap.zones.get(r.id).vault)r.vault=cellarMap.zones.get(r.id).vault
      if(r.upper!=null&&r.type==='宝箱'){
        const t=G.relics.vault(id,vault++)
        r.vault=t.id
        const site=id===1?r.name.split(' · ').at(-1):r.name.split('·')[0]
        r.name=site+'·藏兵室「'+t.name+'」'
      }
      if(id&&r.type==='战斗'&&r.defaultEvents!==false)r.patrol=patrol++
    }
  }
  let original,incompatible=false,s,place,checkpoint,receipt,revision=0,minimapRevision=0,ready=false,storageError=null,already=false,location=null,foreignSave=false,lastFeet=null
  // An ascent belongs to these exact saved feet, not to the character, the
  // checkpoint or a region. Replacing the pose automatically drops the marker.
  const stairsByPose=new WeakMap()
  // A checkpoint identifies the next action, not an in-progress enemy/hand.
  // Random posts are re-selected from the saved RNG *before* the pool roll.
  let restart=null,legacyBattle=false,terminalDirty=false,shownTerminalBeat=null,deniedStartTile=null
  const restarted='重新开始这场战斗'
  const lockedEncounter={ok:false,reason:'请先从战前检查点开始这场战斗。'}
  let blocked=false,storageReadFailed=false,runGeneration=0,cacheSaveDeletion=false
  function area(id){
    if(!maps[id]){
      const a=maps[id]=areaMap(zones,id,entry,cellarMap,chapel)
      if(a.survey){
        a.avenue=maps[1]
        const post=maps[1]?.avenuePlan.mirrors.find(g=>g.area===id)
        if(post){
          connectTower(a,post)
          connectTower(a,chapel.chapel.mirrors.find(g=>g.area===id))
        }
        const rear=maps[0]?.curtain.mirrors.find(g=>g.area===id)
        if(rear){
          const t=a.zones.get(rear.host).cells.find(t=>t.u===rear.north&&t.v===46+rear.east)
          a.rear=rear
          rear.trigger=t
          t.rear=rear
        }
        const gate=maps[cellar]?.vintage.mirrors.find(g=>g.area===id)
        if(gate){
          const at=(room,u,e)=>a.zones.get(room).cells.find(t=>t.u===u&&t.v===46+e)
          a.cellarRear=gate
          gate.trigger=at(gate.host,gate.u,gate.e)
          gate.trigger.rear=gate
          const high=gate.highCell=at(gate.high,gate.highU,gate.highE)
          const top=gate.ladder.trigger
          high.mirror={to:cellar,end:top,name:top.zone.name,en:'Cellar ladder',yaw:Math.PI,high:true}
          top.mirror={to:id,end:high,name:high.zone.name,en:regions[id].en,yaw:0,high:true}
        }
        if(s)restoreSurvey(a,s)
      }
    }
    return maps[id]
  }
  let map=area(0)
  map.avenue=area(1)
  let wall=map.curtain
  const avenue=map.avenue.avenuePlan
  // The atlas must end on this side of the locked chart cart, like the compass.
  if(wall.ruins)map.routeTarget=()=>wall.breach.open&&!wall.clock.open&&!wall.ruins.cart.open?
    observatoryTarget(wall,s.roomExploration.starBridgeSeen):undefined
  const north=area(cellar)
  area(2)
  // Share just the north-facing profile of the rebuilt outer curtain.
  const rim=new Map()
  for(const t of map.tiles.values()){
    if(t.h<8||t.u<47||t.zone.outpost||Math.abs(t.v-46)<7)continue
    if(!rim.has(t.v)||rim.get(t.v).u<t.u)rim.set(t.v,t)
  }
  map.avenue.rampart=rim
  map.avenue.outerGate=wall.gate
  map.avenue.postern=wall.postern
  // The compass reverse tree uses the same directed gates as collision.
  map.avenue.routeBlocked=(from,to)=>!!chapterTwo.walkReason(s,cellKey(1,from),cellKey(1,to))
  map.avenue.routeRevision=()=>chapterTwo.revision(s)
  // The atlas has no avatar argument; use the occupied Avenue tile, never a tile from another district.
  map.avenue.routeTarget=(at=map.area.id===1?location:null)=>chapterTwo.avenueTarget(s,area(1),at)
  // Six visual bays: the whole broad 56→48 threshold and the three new
  // shared-wall apertures. Route policy remains the collision authority, so
  // the rear of the first ward permits a legitimate retreat.
  const street=map.avenue
  const routeBars=[]
  for(const [a,c,b,d] of [[56,4,48,1],[56,5,48,2],[56,6,48,3],[48,9,49,1],[26,6,158,1],[158,7,40,3]]){
    const from=street.zones.get(a).cells.find(t=>t.cell===c),to=street.zones.get(b).cells.find(t=>t.cell===d)
    const edge=street.arches.find(e=>e.cell===from&&e.other===to||e.cell===to&&e.other===from)
    const gate={from,to,x:(from.x+to.x)/2,z:(from.z+to.z)/2,h:from.h,width:a===56?7.6:4.51,
      angle:from.x===to.x?0:Math.PI/2,get open(){
        // Keep the broad ward's room-based retreat. For a narrow doorway use
        // the occupied side of its plane, even when approaching via a side street.
        // Tile centres stay on one side until a legal crossing; Continue can
        // draw before the first enter(), in which case use the saved feet.
        const p=location||place
        const back=s.zone===1&&(a===56?s.node===b:p&&(p.x-this.x)*(to.x-from.x)+(p.z-this.z)*(to.z-from.z)>0)
        return back?!street.routeBlocked(to,from):!street.routeBlocked(from,to)
      }}
    if(edge)edge.routeGate=gate
    routeBars.push(gate)
  }
  street.routeBars=routeBars
  postGuards(map,zones[0].nodes,G.court)
  const room=(id,z=map.area.id)=>W.resolveRoom(zones[z]?.nodes[id])
  const current=()=>room(s.node), record=()=>X.record(s,current())
  // Some vaults contain several hand-placed items in addition to the
  // ordinary end-of-room reward. A room visit alone says nothing about it.
  function cacheSites(outer){for(const z of outer.zones.values())if(z.type==='宝箱'){
    const r=room(z.id,0)
    const cells=r.events.filter(e=>e.type==='chest').map(e=>e.cell)
    if(r.defaultEvents)cells.push(X.endCell(X.layout(r)))
    z.caches=cells.map(n=>z.cells.find(t=>t.cell===n)).filter(Boolean)
  }}
  cacheSites(entry)
  for(const z of north.zones.values())if(z.type==='宝箱')z.caches=[z.center]
  const openingEvent=room(1,0).events.find(e=>e.id===openingEnemy)
  const openingTile=()=>entry.zones.get(1).cells.find(t=>t.cell===openingEvent.cell)
  const lessonPost=()=>ready&&map===entry&&s.openingLesson?.phase==='approach'&&
    s.worldState?.receipts?.[openingEnemy]?.status!=='done'?entry.zones.get(1).cells.find(t=>t.cell===openingEvent.cell):null
  const storyState=(state=s)=>workshopFactory&&readWorkshopStory(state?.roomExploration)
  // The raw story still owns the exact old geometry and validates live and
  // checkpoint saves; only its unfinished presentation/advance is retired.
  const activeStoryState=()=>{const st=storyState();return retiredWorkshopStory(s)?null:st}
  const layoutPhase=state=>workshopMapPhase(workshopPhase(storyState(state)))
  function workshopMapFor(state){
    const phase=layoutPhase(state)
    if(entry.workshopPhase===phase)return entry
    const a=areaMap(zones,0,phase===undefined?legacyEntry:workshopFactory(phase),cellarMap,chapel)
    postGuards(a,zones[0].nodes,G.court);cacheSites(a)
    if(a.curtain.story?.split&&!a.curtain.story.astrology)a.routeTarget=()=>retiredWorkshopStory(s)?wallTarget(a,s):a.curtain.storyEntrance.cell
    return a
  }
  function selectWorkshop(state,position){
    if(!workshopFactory)return false
    const next=workshopMapFor(state)
    if(next===entry){restoreWallGates(wall,state);return false}
    restoreWallGates(next.curtain,state)
    const previous=entry
    if(position&&map===previous){
      const t=next.at(position.x,position.z,position.y)
      if(!t||t.tower||!Number.isFinite(next.floor(position.x,position.z,false,position.y)))throw Error('剧情切换缺少真实落脚点')
      const y=next.floor(position.x,position.z,false,position.y)
      if(!next.clear(position.x,position.z,.29,0,y))throw Error('剧情切换落脚点被占用')
      position.y=y
    }
    entry=maps[0]=next;wall=entry.curtain
    entry.avenue=street
    if(map===previous)map=entry
    const rim=new Map()
    for(const t of entry.tiles.values()){
      if(t.h<8||t.u<47||t.zone.outpost||Math.abs(t.v-46)<7)continue
      if(!rim.has(t.v)||rim.get(t.v).u<t.u)rim.set(t.v,t)
    }
    street.rampart=rim;street.outerGate=wall.gate;street.postern=wall.postern
    for(const a of maps)if(a?.survey&&a.rear){
      const rear=wall.mirrors.find(g=>g.area===a.area.id)
      if(rear){rear.trigger=a.rear.trigger;rear.trigger.rear=rear;a.rear=rear}
    }
    if(map===entry&&position){
      const t=entry.at(position.x,position.z,position.y)
      location=t;armed=null;alertAt=null;closing=false;lastFeet=null
      state.node=t.id;state.visited['0:'+t.id]=true;state.safe=safeSpot(entry,t,room(t.id,0))
      const p=record();p.position=t.cell;p.visited[t.cell]=true
    }else{location=null;lastFeet=null}
    return true
  }
  function unopened(t){
    if(t.zone===north.zones.get(t.id))return !s.roomExploration?.rooms[cellar+':'+t.id]?.rewardClaimed
    const p=s.roomExploration?.rooms['0:'+t.id]
    const e=room(t.id,0).events.find(e=>e.type==='chest'&&e.cell===t.cell)
    return e?s.worldState?.receipts?.[e.id]?.status!=='done':!p?.rewardClaimed
  }
  function settle(){
    const cards=[]
    // Finish pending room events and rewards before returning control.
    for(let count=0;count<180;count++){
      const q=W.presentation(s),t=W.tutorial(s)
      if(s.cardRewards?.length&&(!q||W.rewardWait(s))){
        // The satchel marks and selects new finds until it has been looked at once.
        for(const r of s.cardRewards){const g=r.kind==='equipment'&&s.items.find(g=>g.uid===r.id);if(g)g.fresh=true}
        // The deck page does the same for a first copy, unless it came inside a ready deck.
        const decks=Object.entries(s.loadouts)
        for(const {id,first} of s.cardRewards)if(first&&s.souls.red[id]&&decks.some(([k])=>G.arsenal.fits(id,k))&&!decks.some(([,d])=>d.includes(id)))
          (s.newCards??=[]).push(id)
        cards.push(...s.cardRewards.splice(0))
        if(q)requireOK(W.resumeRewards(s))
      }else if(q){
        if(q.capacityBlocked)break
        const pick=q.choices?.length&&q.index===q.lines.length-1
        const choice=q.choices?.find(c=>c.id==='nod')||q.choices?.[0]
        requireOK(pick?W.choosePresentation(s,q.receiptId,choice.id):W.advancePresentation(s,q.receiptId))
      }else if(t){
        if(t.step==='equip')requireOK(G.dispatch(s,{type:'equip',uid:t.uid}))
        else requireOK(W.tutorialAction(s,({
          open_equipment:{type:'open'},choose_weapon:{type:'slot',slot:'weapon',choosing:true},
          choose_item:{type:'pick',uid:t.uid}
        })[t.step]||{type:'advance',step:t.step,index:t.index}))
      }else if(W.data(s).flowPending?.mode==='investigate')requireOK(X.inspect(s,current()))
      else return cards
    }
    if(!W.presentation(s)?.capacityBlocked)throw Error('事件未收束')
    return cards
  }
  function fresh(){
    restart=null;legacyBattle=false;terminalDirty=false;shownTerminalBeat=null;deniedStartTile=null
    runGeneration++ // A new character, not a Continue or a checkpoint rollback.
    const start=G.newGame(seed,mode)
    start.assistChoice='partner_tsubaki'
    if(start.checkpoint)start.checkpoint.assistChoice='partner_tsubaki'
    // The HUD and satchel already hold the state if the mounted scene rejects a save.
    if(s){
      for(const key of Object.keys(s))delete s[key]
      Object.assign(s,start)
    }else s=start
    s.storySaveVersion=storyVersion
    chapterTwo.install(s)
    chapterTwo.registerBattleSite(s,()=>location)
    record()
    if(workshopFactory){s.roomExploration.outerWorkshopStory=newWorkshopStory();selectWorkshop(s)}
    place=checkpoint={...birth}
    restoreGates(s)
    receipt=null
  }
  function restoreSurvey(a,state){
    const log=state.roomExploration,key=a.survey.key||(a.chapel?'chapel':'cellar')
    for(const g of a.survey.devices)g.open=!!(log?.[key]&g.bit)
    if(a.vintage){
      for(const g of [...a.vintage.mirrors,...a.vintage.ladders])g.open=!!(log?.cellar&g.bit)
      a.vintage.home.open=!!state.visited?.['9:126']
      a.vintage.crossing.open=!!(log?.outerWall&crossed)
    }
    if(a.chapel)for(const g of [...a.chapel.ladders,...a.chapel.mirrors])g.open=!!(log?.chapel&g.bit)
    const lift=a.keep||a.crown?8:a.clock||a.foundry?7:0
    if(lift)a.survey.liftOpen=!!(log?.towerLifts&1<<lift)
  }
  // The Drowned Bell Lake lord awards this permanent mark on a real victory.
  // The room receipt also recognizes older saves; the mark survives New Game+.
  const depthUnlocked=state=>!!(state.regionMarks?.key_wing||state.bosses?.['5:52'])
  function earnedMailReturn(state,w=wall){
    const log=state.roomExploration,room=log?.rooms?.['0:641'],reward=room?.events?.[w.mailReturn.trigger.cell]
    return !!(log?.wallDoors?.breach&&!log.fieldPostPhase&&room?.rewardClaimed&&reward?.kind==='room-treasure'&&reward.status==='done')
  }
  function restoreWallGates(w,state){
    w.revision++
    const curtain=state.roomExploration?.outerWall||0
    for(const g of [...w.devices,...w.mirrors])
      g.open=g.ruinBlocked?false:g.outward?depthUnlocked(state):g.bit?!!(curtain&g.bit):!!state.roomExploration?.wallDoors?.[g.key]
    w.mailReturn.open=w.mailReturn.open&&earnedMailReturn(state,w)
    if(w.lensReturn)w.lensReturn.open=w.lensReturn.open&&earnedLensReturn(state)
    // Existing journeys that already crossed the threshold keep their route.
    if(w.ruins?.astrology!==false&&w.ruins&&state.visited?.['0:967'])w.ruins.cart.open=true
    const cart=w.ruins?.forge
    if(cart){
      cart.seen=!!state.roomExploration?.forgeStairSeen
      cart.rolling=false
      // A previous release-only save has already earned access. Complete its
      // coupled cart receipt without an extra E or a new clue. An older
      // cart-only receipt remains open, even if the separate door was never opened.
      if(cart.release.open){
        cart.open=true
        ;(state.roomExploration.wallDoors??={})[cart.key]=true
      }
    }
    syncObservatory(w,state)
  }
  function restoreGates(state){
    restoreWallGates(wall,state)
    for(const a of maps)if(a?.survey)restoreSurvey(a,state)
    const mask=state.roomExploration?.avenueGates||0
    for(const g of avenue.devices)g.open=!!(mask&g.bit)
  }
  function safeSpot(target,tile,r){
    return target.avenuePlan?tile===tile.zone.shrine:
      (r.type==='入口'||r.type==='休息')&&(!target.survey||tile===tile.zone.center)
  }
  // A pre-collapse v8 save may have both feet and a checkpoint in lost
  // rooms. Require its exact old cell and visit record. Only retreat along
  // its own history, never grant a room, shutter, fight or reward.
  function retreatFromCollapse(at,p,rollback,originalPlan){
    const id=at.node,key='0:'+id
    if(at.zone!==0||!at.visited?.[key]||!p||![p.x,p.y,p.z,p.yaw].every(Number.isFinite))return
    const zone=entry.zones.get(id),log=at.roomExploration.rooms
    if(zone){
      if(restoreCell(entry,p)||![37,89,90,439,440,493,495].includes(id)&&(id<870||id>=990))return
    }else if(id<870||id>=990)return
    // Some earlier openings are walls in the intact plan. Use its cell
    // mask and stair height here. The destination still has to pass valid().
    const plan=originalPlan(),old=plan.at(p.x,p.z,p.y)
    if(!old||old.id!==id||old.zone.cells.indexOf(old)+1!==log[key]?.position||
       Math.abs(plan.floor(p.x,p.z,false,p.y)-p.y)>.001||
       rollback&&(!at.safe||old.zone.type!=='休息'))return
    if(zone){
      // On the widened turn both flights retain the same horizontal
      // coordinates. The lost end of 89 retreats to its own landing.
      const t=zone.cells.find(t=>t.u===old.u&&t.v===old.v)
      if(!t)return
      if(id===89||id===90||id===493||id===495||id>=870)Object.assign(p,{x:t.x,y:t.h,z:t.z})
      else p.y=entry.floor(p.x,p.z,false,p.y)
      return
    }
    for(const key of Object.keys(at.visited).reverse()){
      const [zone,id]=key.split(':').map(Number)
      if(zone||!at.visited[key]||id!==495&&(id<870||id>=990))continue
      const tile=entry.zones.get(id)?.cells.find(t=>t.cell===log[key]?.position)
      if(!tile)continue
      const safe=safeSpot(entry,tile,room(id,0))
      if(rollback&&!safe)continue
      at.node=id;at.safe=safe
      Object.assign(p,{x:tile.x,y:tile.h,z:tile.z})
      return
    }
  }
  function valid(p,at,rollback=false,targetOverride){
    if(!Number.isInteger(at.zone)||!Number.isInteger(at.node)||!room(at.node,at.zone)||!Number.isFinite(p?.yaw))return false
    const target=targetOverride||(at.zone===0&&workshopFactory?workshopMapFor(at):area(at.zone))
    if(target===entry||at.zone!==0)restoreGates(at)
    else restoreWallGates(target.curtain,at)
    const tile=restoreCell(target,p),lens=target.curtain?.lensReturn
    // R1 could leave a valid foot but the whole visible body inside the closed
    // reverse leaf. Retreat on the same visited porch by the smallest straight
    // displacement; do not change receipts, inventory or a checkpoint.
    if(!rollback&&lens&&tile===lens.back&&tile.id===at.node&&lensPorchThroat(lens,p)&&
      !(lens.open&&p.lensPass===true)){
      const corrected={...p,z:lens.edge.z-lensPorchSetback-.01}
      if(restoreCell(target,corrected)!==tile)return false
      delete corrected.lensPass;delete p.lensPass
      Object.assign(p,corrected)
    }
    return tile?.id===at.node&&(!rollback||at.safe&&safeSpot(target,tile,room(at.node,at.zone)))
  }
  // Only require deletion if these new openings actually invalidated a
  // previously playable pose. A corrupt pose on an old wall or furnishing
  // (even inside the excavation rectangle) keeps the ordinary save warning.
  function lostCacheFloor(p,at){
    if(at.zone!==0||!checkPriorCachePose||![p?.x,p?.y,p?.z,p?.yaw].every(Number.isFinite))return false
    const t=entry.at(p.x,p.z,p.y),drop=t?.ruinDrop
    if(t?.id!==at.node||!drop?.cacheReturn||Math.abs(t.h-p.y)>.001||
      !drop.holes.some(([a,b,c,d])=>p.x-t.x>a+.01&&p.x-t.x<c-.01&&p.z-t.z>b+.01&&p.z-t.z<d-.01)||
      !unsupported(t,p.x,p.z,p.y))return false
    // Build the exact prior route map only for a candidate inside a new gap.
    // The old wall/gate checks are cheap; require real furnished collision too.
    try{
      const prior=areaMap(zones,0,wall.ruins.beforeCacheReturns(),cellarMap,chapel)
      restoreWallGates(prior.curtain,at)
      return restoreCell(prior,p)?.id===at.node&&checkPriorCachePose(prior,p,at.node)===true
    }catch{return false}
  }
  // Only a verified old footprint may move. Reuse the former collision map
  // for the two saved poses, including bend heights, broken slabs and shafts.
  const movedForge=new WeakMap()
  function retainForge(data){
    let old
    const {forge,region,previousForge}=wall.ruins
    for(const [at,p] of [[data.state.checkpoint,data.checkpoint],[data.state,data.place]]){
      const id=at.node,key='0:'+id,log=at.roomExploration
      const crossed=at.visited?.['0:22']
      if(at.zone!==0||!(id>=750&&id<870||id>=86&&id<=88)){
        if(crossed)(log.wallDoors??={})[forge.key]=true
        continue
      }
      old??=previousForge()
      for(const g of old.curtain.devices)if(!g.ruinBlocked)
        g.open=g.bit?!!(log.outerWall&g.bit):!!log.wallDoors?.[g.key]
      const prev=restoreCell(old,p),record=log.rooms[key],rollback=at===data.state.checkpoint
      if(prev?.id!==id||!at.visited?.[key]||prev.zone.cells.indexOf(prev)+1!==record?.position||
        rollback&&(!at.safe||prev.zone.type!=='休息'))throw Error('旧工坊地点无效')
      const last=zone=>zone?.cells.find(t=>t.cell===log.rooms['0:'+zone.id]?.position)
      const zone=entry.zones.get(id)
      let target=zone?.cells.find(t=>t.u===prev.u&&t.v===prev.v)||last(zone)||zone?.cells[0]
      if(!target){
        // Prefer a visited room in the same gallery. A lost prayer point
        // must return to another earned sanctuary, never to an ordinary room.
        let best=-1
        for(const [other,z] of entry.zones){
          const k='0:'+other,r=log.rooms[k]
          if(!at.visited[k]||!r||!(r.worldVisit<record.worldVisit))continue
          if(rollback?!['休息','入口'].includes(z.type):other!==38&&!(other>=750&&other<870))continue
          const priority=r.worldVisit+(region.get(id)===region.get(other)?record.worldVisit:0)
          if(priority>best&&last(z)){best=priority;target=last(z)}
        }
        if(!target)throw Error('旧工坊无可返回的房间')
      }
      at.node=target.id
      at.safe=safeSpot(entry,target,room(target.id,0))
      log.rooms['0:'+target.id].position=target.cell
      restoreGates(at)
      // A Continue on the far side must keep its way back to the entrance.
      if(crossed||!wallDirections(entry,forge.trigger).has(target))(log.wallDoors??={})[forge.key]=true
      if(restoreCell(entry,p)!==target)Object.assign(p,{x:target.x,y:target.h,z:target.z})
      movedForge.set(p,target)
    }
  }
  function checkArrival(mount){
    // Furniture is indexed only when a scene is built. Check both sets of
    // doors before the first Continue writes anything, including a backup.
    if(!already||original==null)return true
    for(const [at,p] of [[s.checkpoint,checkpoint],[s,place]]){
      const target=at.zone===0&&workshopFactory?workshopMapFor(at):area(at.zone)
      if(at.zone===0&&target!==entry)restoreWallGates(target.curtain,at)
      // Do not build a second district only to look at the rollback point.
      const spare=at===s.checkpoint&&at.zone!==s.zone&&openAisle(target,p)
      if(target.baseBlocks==null&&!spare)mount(target)
      if(valid(p,at,at===s.checkpoint,target))continue
      const t=movedForge.get(p)
      if(t){
        Object.assign(p,{x:t.x,y:t.h,z:t.z})
        if(valid(p,at,at===s.checkpoint,target))continue
      }
      cacheSaveDeletion=lostCacheFloor(p,at)
      already=false
      incompatible=awakening=true
      map=area(0)
      fresh()
      return false
    }
    return true
  }
  function read(){
    try{
      original=storage?.getItem(key)??null
      if(original===null){
        incompatible=!!storage&&(hasLegacySave(storage,mode)||storage.getItem(backup)!=null)
        return false
      }
      const data=JSON.parse(original),state=data?.state
      // Validate both snapshots independently before starting play.
      const copies=[state,state?.checkpoint]
      // All Cards omits campaignMode, including on older story versions.
      const expectedMode=mode==='challenge'?'challenge':undefined
      foreignSave=copies.some(at=>at&&typeof at==='object'&&at.campaignMode!==expectedMode)
      if(foreignSave)throw Error('存档模式不匹配')
      // Require this generation and the handover on both snapshots before
      // indexing rooms, restoring gates or decoding a battle.
      if(data?.wallRevision!==wallRevision||data.avenueRevision!==1||data.chapelRevision!==1||
        data.forgeRevision!==undefined&&data.forgeRevision!==1||
        data.observatoryRevision!==undefined&&![1,2].includes(data.observatoryRevision)||
        copies.some(at=>at?.storySaveVersion!==storyVersion||at.worldState?.flags?.awakening_read!==true||
          at.roomExploration?.cellarRevision!==cellarRevision||!at.roomExploration.rooms||!Array.isArray(at.items))){
        incompatible=true
        return false
      }
      const saved=state.checkpoint.roomExploration.rooms
      for(const key in saved)if(saved[key]===0)saved[key]=structuredClone(state.roomExploration.rooms[key])
      const chapterSave=!!storyState(state)
      if(workshopFactory){
        // Validate both saved snapshots, independently of the current layout.
        storyState(state.checkpoint)
        if(chapterSave!==!!storyState(state.checkpoint))throw Error('剧情存档阶段缺失')
        if(chapterSave)selectWorkshop(state)
      }
      let intact
      const originalPlan=()=>intact??=wall.intactPlan()
      if(!chapterSave)for(const [at,pose] of [[state.checkpoint,data.checkpoint],[state,data.place]]){
        // The first collapse left these rooms standing. Migrate only those
        // old positions, using the same original footprint and visit checks.
        const lostInRevision2=data.observatoryRevision===1&&[883,889,890,893,894,920,921,933,937,938,939].includes(at.node)
        if(wall.ruins&&(!Object.hasOwn(data,'observatoryRevision')||lostInRevision2))retreatFromCollapse(at,pose,at===state.checkpoint,originalPlan)
        // Never infer progress from a bad saved location. Limit compatibility
        // strictly to a prior pose in one of the newly gated, flat doorways.
        if(!wall.ruins&&at.zone===0&&at.node>=870&&at.node<990){
          syncObservatory(wall,at)
          retainObservatoryPassage(wall,at,pose)
        }
      }
      // Older court saves used y=0. Re-seat only that surface at the same
      // horizontal position. Normal gate and furnishing validation still follows.
      const foot=data.place
      // The former landing is now buried. Recover old visits in room 85
      // without advancing the scene or changing any door receipts.
      const apron=chapterSave&&data.courtRevision===1&&wall.story.astrology&&foot?.y===0&&
        foot.x>=16.15&&foot.x<25.46&&foot.z>=-398.3&&foot.z<=-389.1
      if(chapterSave&&state.zone===0&&state.node===85&&(apron||data.courtRevision===undefined&&formerCourtFoot(foot,wall.story))){
        const tile=entry.at(foot.x,foot.z,0),record=state.roomExploration.rooms['0:85']
        const road=wall.story.road&&!tile&&Math.abs(foot.x-7.6)<3.8&&Math.abs(foot.z+448.4)<11.4
        const lost=tile?.id===85&&wall.story.split&&(entry.floor(foot.x,foot.z,false,0)<0||apron&&!restoreCell(entry,foot))
        if((lost&&tile.cell===record?.position||road&&[54,55,56].includes(record?.position))&&state.visited?.['0:85']){
          const gate=wall.storyEntrance.cell
          const [x,z]=wall.story.astrology?dodge.apron:storyState(state).pending==='astrology-front-strike'?[gate.x,gate.z]:
            wall.story.split?dodge.yinling:[7.6,-434.7]
          Object.assign(foot,{x,z,y:0})
          record.position=entry.at(x,z,0).cell
        }else if(tile?.id===85)foot.y=entry.floor(foot.x,foot.z,false,0)
      }
      if(!chapterSave&&wall.ruins&&state.zone===0&&foot?.y===0&&
         Number.isFinite(foot.x)&&Number.isFinite(foot.z)&&entry.at(foot.x,foot.z,0)?.id===state.node&&
         (state.node===85||entry.at(foot.x,foot.z,0)?.courtDeck))
        foot.y=entry.floor(foot.x,foot.z,false,0)
      if(!chapterSave&&wall.ruins&&data.forgeRevision===undefined)retainForge(data)
      for(const [at,p] of [[state.checkpoint,data.checkpoint],[state,data.place]]){
        if(valid(p,at,at===state.checkpoint))continue
        cacheSaveDeletion=lostCacheFloor(p,at)
        throw Error('存档地点无效')
      }
      // A saved roll may refer to a non-contiguous editor cell ID. Limit the
      // decoded count to both copies of the castle, independent of those IDs.
      let remaining=2*zones.reduce((n,z)=>n+z.nodes.reduce((k,r)=>k+(r?.cells?.length||0),0),0)
      for(const at of [state,state.checkpoint])for(const p of Object.values(at.roomExploration?.rooms||{})){
        if(p.pattern!=null){
          Object.assign(p,state.roomExploration.patterns[p.pattern])
          p.rules={...p.rules}
          delete p.pattern
        }
        p.visited??={}
        p.events??={}
        const quiet=n=>{
          p.visited[n]=true
          p.events[n]={kind:'quiet',status:'done',position:n}
        }
        for(const n of p.quiet||[])quiet(n)
        delete p.quiet
        const ranges=p.quietRanges||[]
        let prev=0
        for(let i=0;i<ranges.length;i+=2){
          const lo=ranges[i],hi=ranges[i+1]
          remaining-=hi-lo+1
          if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||lo<=prev||hi<lo||remaining<0)
            throw Error('存档格子越界')
          for(let n=lo;n<=hi;n++)quiet(n)
          prev=hi
        }
        delete p.quietRanges
        if(typeof p.last==='number')p.last=p.events[p.last]
        for(const n in p.events)if(p.events[n]===0)p.events[n]={kind:'quiet',status:'done',position:+n}
      }
      if(state.roomExploration)delete state.roomExploration.patterns
      const next=G.migrate(state)
      const marker=data.encounterStart
      if(marker!=null&&(!['post','roaming','fixed'].includes(marker.kind)||
        marker.zone!==next.zone||marker.node!==next.node||!Number.isInteger(marker.cell)||
        marker.cell!==area(next.zone).at(data.place.x,data.place.z,data.place.y)?.cell||
        ![undefined,'enemy','player'].includes(marker.initiative)||next.battle||next.gameOver||data.receipt))
        throw Error('战前检查点无效')
      s=next
      restart=marker??null
      legacyBattle=!!s.battle&&!restart
      terminalDirty=false;shownTerminalBeat=null;deniedStartTile=null
      // Pre-partner saves implicitly selected their first earned legacy ally.
      // Preserve that effective loadout on Continue and checkpoint rollback.
      for(const at of [s,s.checkpoint])if(at&&!at.assistChoice)
        at.assistChoice=G.partyAssists.roster(at)[0]?.id||'partner_tsubaki'
      if(workshopFactory)selectWorkshop(s)
      for(const at of [s,s.checkpoint])chapterTwo.install(at,true)
      chapterTwo.registerBattleSite(s,()=>location)
      restoreGates(s)
      map=area(s.zone)
      W.reconcile(s)
      place=data.place;checkpoint=data.checkpoint;receipt=G.cleanRewardReceipt(data.receipt)
      if(data.stairAscent)stairsByPose.set(place,data.stairAscent)
      if(!restart&&!s.battle&&!s.gameOver&&!win(s))settle()
      already=true
      return true
    }catch(e){
      map=area(0)
      restoreGates({})
      if(original!=null&&!foreignSave){
        incompatible=true
        return false
      }
      blocked=true
      storageReadFailed=original==null&&!foreignSave
      storageError=foreignSave?saveProblems.foreign:saveProblems.read
      console.warn(storageError[1],e)
      return false
    }
  }
  let awakening=!read()
  if(awakening)fresh()
  let pendingSave,lastSave=0
  function suspend(){
    clearTimeout(pendingSave)
    pendingSave=null
    ready=false
  }
  // Old campaign/preview deletion never resets or rewrites the current journey.
  // Refresh only the notice derived from old-slot presence for a new journey.
  function refreshLegacyNotice(){
    if(original===null&&!already&&!blocked)
      incompatible=!!storage&&(hasLegacySave(storage,mode)||storage.getItem(backup)!=null)
  }
  // The phone title stays mounted while a confirmed deletion is displayed.
  // Reuse the HUD's state reference, disarm pending saves, and never write here.
  function afterErase(legacy){
    suspend()
    map=area(0);location=armed=null;alertAt=null;closing=false
    original=null
    if(storageError){storageError=null;onSaveNotice?.(null)}
    already=blocked=foreignSave=storageReadFailed=cacheSaveDeletion=false;incompatible=legacy;awakening=true
    fresh();minimapRevision=++revision
  }
  // Called only after the player's explicit title confirmation. Do not touch
  // backups, another mode or the retired-key allowlist. Fail closed on stale
  // consent, denied removal, a silent failure, or inability to verify removal.
  function deleteCacheSave(){
    if(!cacheSaveDeletion||blocked||original==null)return false
    try{
      if(storage.getItem(key)!==original){
        storageError=saveProblems.changed
      }else{
        const legacy=hasLegacySave(storage,mode)||storage.getItem(backup)!=null
        storage.removeItem(key)
        if(storage.getItem(key)!=null)throw Error('存档仍在')
        afterErase(legacy)
        return true
      }
    }catch{
      storageError=['Could not verify save deletion. Reload to check before starting a new game.','未能确认删除存档，请刷新检查后再开始新游戏。']
    }
    blocked=true
    suspend()
    return false
  }
  // A nearly-full store may accept a smaller ordinary field snapshot even
  // though it rejected this encounter. An idle flush must not overwrite the
  // last good save or falsely dismiss the warning while still at that trigger.
  const failedHere=()=>deniedStartTile&&(location??map.at(place.x,place.z,place.y))===deniedStartTile
  function save(pos,yaw,walking=false,checkpointStart){
    if(!ready)return
    minimapRevision=++revision
    // All saves, including a coalesced walk timer and pagehide, share this gate.
    // Never capture a moving combat foot or mutate the pending durable checkpoint.
    if(s.battle||restart&&!checkpointStart&&!terminalDirty){
      clearTimeout(pendingSave);pendingSave=null
      return true
    }
    if(!checkpointStart&&!terminalDirty&&failedHere()){clearTimeout(pendingSave);pendingSave=null;return false}
    if(pos&&!terminalDirty){
      const y=pos.y??pos.h,tile=map.at(pos.x,pos.z,y)
      if(tile?.tower||tile?.id===s.node){
        place={x:pos.x,y,z:pos.z,yaw}
        const lens=map.curtain?.lensReturn
        // This protected throat is now reachable only on the permitted
        // outward walk. Keep a Continue during that walk exactly in place.
        if(lens?.open&&tile===lens.back&&lensPorchThroat(lens,place))place.lensPass=true
        const stair=activeStair?.(map,pos)
        if(stair)stairsByPose.set(place,stair)
      }
    }
    // Coalesce rapid movements across empty tiles. Interactions, room changes,
    // checkpoints and pagehide always flush the current position immediately.
    if(storage&&walking&&Date.now()-lastSave<500){
      // enter() has already invalidated the minimap for this move. The timer
      // persists that pose; other revision observers keep their original signal.
      pendingSave??=setTimeout(()=>{
        if(!ready)return
        revision++
        writeSave()
      },500)
      return
    }
    return writeSave(checkpointStart)
  }
  function writeSave(checkpointStart){
    clearTimeout(pendingSave)
    pendingSave=null
    if(s.battle||restart&&!checkpointStart&&!terminalDirty)return true
    if(!checkpointStart&&!terminalDirty&&failedHere())return false
    lastSave=Date.now()
    const before=storageError
    let raw
    try{
      if(foreignSave){storageError=saveProblems.foreign;return}
      if(!storage)throw Error()
      // The title and opening can stay open in another tab for a long time.
      raw=storage.getItem(key)??null
      if(original!==undefined&&raw!==original){
        blocked=true
        storageError=saveProblems.changed
        suspend()
        return
      }
      if(already&&raw===null){storageError=saveProblems.deleted;suspend();return}
      // Presentation acknowledgement is committed by *any* successful terminal
      // write (including pagehide), never by advancing/replaying the battle.
      const farewell=terminalDirty&&shownTerminalBeat!==null&&s.openingLesson?.phase==='lastHit'&&s.openingLesson.pending?.step===shownTerminalBeat?{phase:'farewell'}:null
      storage.setItem(key,JSON.stringify({wallRevision,avenueRevision:1,chapelRevision:1,forgeRevision:1,observatoryRevision:wall.ruins?2:undefined,courtRevision:wall.story?2:undefined,state:saveProgress(farewell?{...s,openingLesson:farewell}:s),place,checkpoint,receipt,...(checkpointStart?{encounterStart:checkpointStart}:{}),stairAscent:stairsByPose.get(place)}))
      original=undefined
      already=true;storageError=null
      if(farewell)s.openingLesson=farewell
      if(terminalDirty){terminalDirty=false;legacyBattle=false;restart=null;shownTerminalBeat=null}
      return true
    }catch(error){
      const quota=error?.name==='QuotaExceededError'||error?.name==='NS_ERROR_DOM_QUOTA_REACHED'
      storageError=quota?(raw!=null?saveProblems.quotaKept:saveProblems.quota):(raw!=null?saveProblems.writeKept:saveProblems.write)
      if(original!=null&&!terminalDirty){blocked=true;suspend()}
    }finally{
      // Includes coalesced saves while drawing is parked. Repeated failures
      // neither redraw the HUD nor announce the same warning over and over.
      if(before!==storageError)onSaveNotice?.(storageError)
    }
  }
  function begin({newGame=false,teach=false}={}){
    // An accidental Continue/flush cannot start over a rejected save. Only an
    // explicit start that has reached the prologue handover may do that.
    if(blocked||cacheSaveDeletion||incompatible&&!newGame)return place
    // Both story endings enter play here. Save the equipped blade in the first
    // rollback point too, before any movement or encounter can occur.
    if(awakening){
      const sword=G.makeGear(s,0,'weapon','common','刀',flowBlade)
      G.giveGear(s,sword)
      settle()
      requireOK(G.dispatch(s,{type:'equip',uid:sword.uid}))
      if(teach)s.openingLesson={phase:'approach'} // New handovers only; never enroll an existing save.
      W.data(s).flags.awakening_read=true
      requireOK(G.saveCheckpoint(s))
      awakening=false
      incompatible=false
    }
    // Resume an old pre-card briefing without redealing or enrolling a free turn.
    if(s.openingLesson?.phase==='briefing'&&s.battle?.worldEventId===openingEnemy)s.openingLesson=startLesson()
    ready=true
    location=restart?map.at(place.x,place.z,place.y):null;armed=null;alertAt=null;closing=false
    if(!restart&&!s.battle)save()
    return place
  }
  function forgetLesson(){
    delete s.openingLesson
    if(s.checkpoint)delete s.checkpoint.openingLesson
  }
  // The receipt carries enrollment. A pre-update cleared altar or old victory
  // never opens the chapter on Continue. Its dialogue cannot grant combat loot.
  const waitingPrayer=()=>s.altarPromise?.page===prayerPage&&s.altarPromise.walk===true
  function altarPage(from,step){
    const c=s.altarPromise,i=c?altarPageIndex(c.page):-1
    if(!ready||blocked||s.gameOver||s.battle||receipt||waitingPrayer()||
      i<0||altarPages[i].step!==from||(step!==1&&step!==-1)||step<0&&(i===0||from===prayerPage+1))return false
    if(from===prayerPage&&step===1)c.walk=true // only a real chapel prayer can advance this page
    else if(i+step===altarPages.length){
      W.data(s).flags.fujino_companion=true
      delete s.altarPromise
      // The shrine already saved the completed fight. Do not replay the join
      // if defeated before the next checkpoint; do not copy any other progress.
      if(s.checkpoint?.altarPromise?.page===prayerPage+1){
        W.data(s.checkpoint).flags.fujino_companion=true
        delete s.checkpoint.altarPromise
      }
    }else c.page=altarPages[i+step].step
    save();return true
  }
  function skipOpeningLesson(){
    if(s.openingLesson?.phase!=='approach')return
    forgetLesson();save()
  }
  function finishOpeningLesson(){
    if(terminalDirty&&!retrySettlement())return
    if(s.openingLesson?.phase!=='farewell'||receipt?.outcome!=='win')return
    forgetLesson();save()
  }
  function lessonAdvance(step,skip=false){
    if(!nextLesson(G,s,step,skip))return false
    save();return true
  }
  function clearedBoss(tile,id=map.area.id){
    const z=tile.zone
    if(!z?.bossTile)return false
    // Former ordinary encounters in Crescent Court must not hide its new lord.
    if(z.type==='主Boss')return !!s.bosses[id+':'+z.id]
    // Clearing the old patrol in the hall did not defeat its new challenger.
    if(id===8&&z.id===35)return !!s.bestiary.secret_8_3?.kills
    return z.champion?s.worldState?.receipts?.['wall_guard_'+z.id]?.status==='done':
      !!s.cleared[id+':'+z.id]
  }
  const atTree=()=>location===wall.tree.trigger&&!wall.tree.open
  function bossReason(){
    const r=current()
    if(!isLord(r)||atTree())return ''
    if(s.zone===0&&r.id===26&&workshopBeastLocked(s))return beastWait[1]
    if(s.zone===1&&r.id===44&&!chapterTwo.readyFor44(s))return '请先完成大道沿途的守关战，再挑战本区领主。'
    if(r.gateRelic&&!s.relics.includes(r.gateRelic))return '需要'+r.gateRelic+' · 击败裂城兽'
    const reason=W.legacyGate(s,s.zone,r,zones[s.zone].bossId)
    if(reason)return reason
    const cycle=G.cycleFor(s,enemyId(r))
    return cycle?.defeated?'重生还需 '+Math.max(0,Math.ceil((cycle.readyAt-Date.now()-(s.serverClockOffset||0))/1000))+' 秒':''
  }
  // World receipts/ability guardians, elite rooms, positioned Avenue guards
  // and escorts linked to a mechanism are fixed. Other combat rooms are not.
  function fixedDefault(a,r){
    if(r.defaultEvents===false)return false
    return r.type==='精英'||r.type==='战斗'&&(
      a.area.id===1&&r.id>=67&&r.endCell!=null||
      a.vintage&&[4,14].includes(r.id)||a.chapel&&r.id===50||
      a.survey?.plan?.guard?.room===r.id)
  }
  const scripted=e=>e.type==='encounter'||e.afterVictory
  function fixedPending(r,p){
    if(p?.kind!=='encounter')return false
    if(p.worldEventId)return r.events.some(e=>e.id===p.worldEventId&&scripted(e))
    return r.events.some(e=>e.afterVictory&&e.cell===p.position)||
      fixedDefault(map,r)&&p.position===X.endCell(X.layout(r))
  }
  // Contact posts arm a zone; story events and Lord challenges keep their own entry.
  function physical(r,p){
    if(!fixedPending(r,p)||isLord(r))return false
    if(p.worldEventId)return p.worldEventId==='wall_guard_'+r.id||p.worldEventId===openingEnemy&&location===lessonPost()
    return !(r.events||[]).some(e=>e.afterVictory&&e.cell===p.position)
  }
  const stands=new WeakMap()
  function guardPose(post){
    if(!stands.has(post)){
      const pose=patrolPose(map,post,patrolLane(map,post))
      // Stand beside the carpet, not directly behind Yinling's silhouette.
      if(pose&&post===openingTile()&&map.clear(post.x+1.5,post.z,.45,0,post.h))
        Object.assign(pose,{x:post.x+1.5,yaw:-.18})
      stands.set(post,pose)
    }
    return stands.get(post)
  }
  let armed=null,alertAt=null,closing=false
  function fieldContact(player,cameraYaw,t){
    if(!armed||armed!==location||!ready||s.battle||receipt||s.gameOver||
      map.at(player.x,player.z,player.y)!==armed)return
    const guard=guardPose(armed)
    // This visible creature never lunges on a timer or grants field initiative.
    if(armed===lessonPost())return guard&&Math.hypot(guard.x-player.x,guard.z-player.z)<=2.2&&
      inGuardZone(map,armed,player,guard)?fight(null,player,cameraYaw):undefined
    if(closing&&armed.zone.champion)return fight('enemy',player,cameraYaw)
    if(alertAt!==null&&t-alertAt<.18)return // let even a close arrival see the warning
    if(alertAt!==null&&touchingGuard(map,player,guard))return fight('enemy',player,cameraYaw)
    // Waiting in the zone or trying to cross its edge still starts the fight.
    if(alertAt!==null&&!closing&&t-alertAt<2.5)return
    if(!inGuardZone(map,armed,player,guard))return
    if(alertAt===null){alertAt=t;return {alert:true}}
    return fight('enemy',player,cameraYaw)
  }
  function guardBoundary(x,z,from,onPrayerExit){
    if(restart)return true
    // Only the player's walking resolver calls this. Stop at the last legal
    // point IN this post for one frame, never launch in the next room/deck.
    // The North Court unlock is saved immediately. Keep feet clear of this
    // one stump until its rendered trunk is flat; maps and camera rays still
    // see the ordinary unlocked route, not a different permanent gate.
    const stump=map===entry&&wall.tree.open&&wall.tree.unsettledStump
    if(stump&&from.y===stump.layer){
      const dx=Math.max(0,Math.abs(x-stump.x)-stump.rx),dz=Math.max(0,Math.abs(z-stump.z)-stump.rz)
      if(dx*dx+dz*dz<.29*.29)return true
    }
    const next=map.at(x,z,from.y),prior=map.at(from.x,from.z,from.y)
    if(prior&&next&&prior!==next&&chapterTwo.walkReason(s,cellKey(s.zone,prior),cellKey(s.zone,next)))return true
    if(waitingPrayer()&&map===entry&&next){
      // Call out as the player leaves the combat tile along the altar carpet.
      // The chapel side stays open. Keep the outer arches for pre-change Continues.
      const pastLesson=prior===openingTile()&&next!==prior&&next.zone===openingTile().zone
      if(pastLesson||next.id!==0&&next.id!==openingTile().id){
        onPrayerExit?.(x-from.x,z-from.z) // report the rejected axis, never open a scene inside a collision probe
        return true
      }
    }
    if(!armed||armed!==location)return false
    if(armed===lessonPost()){
      const to=map.at(x,z,from.y)
      return to&&to!==armed&&to.id!==0 // allow retreat to Fujino, not past the lesson
    }
    if(armed.zone.champion&&map.at(x,z,from.y)!==armed)return closing=true
    if(alertAt===null)return false
    if(closing)return true
    if(map.at(x,z,from.y)===armed||
      !inGuardZone(map,armed,from,guardPose(armed)))return false
    closing=true
    return true
  }
  // Walk back from the boundary to the centre of the last legal carpet tile.
  // Use the ordinary resolver (including physical obstacles), never place or heal the player.
  function prayerBackstep(pos,dt,blocked=guardBoundary){
    if(!ready||!waitingPrayer()||map!==entry||!(dt>0))return 0
    const tile=map.at(pos.x,pos.z,pos.y)
    if(tile?.id!==1&&tile?.id!==0)return 0
    const x=pos.x,z=pos.z,dx=tile.x-x,dz=tile.z-z,d=Math.hypot(dx,dz)
    if(d<.02)return 0
    const step=Math.min(d,2.8*Math.min(dt,.07))/d
    map.walk(pos,dx*step,dz*step,.29,blocked)
    return Math.hypot(pos.x-x,pos.z-z)
  }
  function wakePost(r,p){
    if(!physical(r,p))return false
    armed=location
    return true
  }
  // One source of truth for a fixed enemy's field identity and its opening
  // lineup. Use the post, not the player's current record. Rendering is a read.
  function postContext(a,tile,event){
    const zone=a.area.id,node=tile.id,cell=tile.cell,r=room(node,zone)
    const worldEventId=event?.worldEventId,guard=a.survey?.plan?.guard
    let monsters=event?.monsters
    const post=extra=>G.court.patrolId(zone,node,cell,extra)
    if(a.chapel&&node===50||guard?.room===node){
      monsters=[{id:post(0)}]
      if(!a.survey.devices[guard?.device??0].open)monsters.push({id:post(3),escort:true})
    }else if(a.vintage&&!isLord(r)){
      monsters=[{id:post(0)}]
      if(node===4&&!a.vintage.devices[0].open||node===14&&!a.vintage.pressure.open)
        monsters.push({id:post(3),escort:true})
    }
    const fieldLevel=zone===0?fieldFoeLevel(tile,{opening:worldEventId===openingEnemy,hidden:r.type==='隐藏Boss',
      lord:r.type==='主Boss',champion:tile===tile.zone.bossTile&&!!tile.zone.champion&&
        (!worldEventId||worldEventId==='wall_guard_'+node)}):undefined
    // A fixed elite uses the district's ordinary elite level/loot rules, not
    // a lord's chapter unlock, cycle, key or exclusive drop table.
    const type=worldEventId===avenueGuardId?'精英':worldEventId?'战斗':r.type
    return {zone,node,fieldCell:cell,monsters,worldEventId,type,
      ...(fieldLevel===undefined?{}:{fieldLevel}),
      depth:r.depth,secretIndex:r.secretIndex,
      encounterIndex:r.encounterIndex??zones[zone].nodes.slice(0,node).filter(n=>n&&['战斗','精英'].includes(n.type)).length}
  }
  function battleBoundary(kind,initiative,pos,yaw,open){
    if(!ready||blocked||s.battle||s.gameOver||receipt||terminalDirty||!location)
      return {ok:false,reason:storageError?.[1]||'当前无法开战。'}
    const marker={kind,zone:s.zone,node:s.node,cell:location.cell,...(initiative?{initiative}:{})}
    if(restart&&(kind!==restart.kind||marker.cell!==restart.cell||marker.initiative!==restart.initiative))return lockedEncounter
    // All persisted campaigns need a successful write before any combat RNG,
    // stat mutation, hand deal, initiative, HUD or stock consumption.
    if(!restart&&storage&&!save(pos,yaw,false,marker)){
      if(!blocked)deniedStartTile=location
      return {ok:false,reason:storageError?.[1]||'无法保存战前检查点，未开始战斗。'}
    }
    deniedStartTile=null
    const result=open()
    restart=null
    if(!result.ok){if(storage)save();return result} // no encounter was started
    if(!s.battle&&s.gameOver){terminalDirty=!!storage;save()} // lethal opening initiative
    return result
  }
  function fight(initiative,position,cameraYaw){
    const r=current(),p=X.pending(s,r)
    const replay=!p&&location?.zone?.champion&&location===location.zone.bossTile&&clearedBoss(location)
    if(!p&&!isLord(r)&&!replay)return {ok:false,reason:'没有遭遇'}
    const reason=bossReason()
    if(reason)return {ok:false,reason}
    const ctx=postContext(map,location,p)
    // Replays give ordinary battle loot without reopening the first-clear receipt.
    if(replay)Object.assign(ctx,{type:'战斗',roaming:true,waves:[],monsters:[location.zone.champion]})
    return battleBoundary('fixed',initiative,position,cameraYaw,()=>{
      const result=G.startBattle(s,ctx)
      if(!result.ok)return result
      if(p?.worldEventId===openingEnemy&&location===lessonPost()&&s.battle)
        s.openingLesson=startLesson()
      armed=null;receipt=null
      if(initiative&&s.battle){
        const foes=s.battle
        G.fieldOpening(s,initiative)
        if(!s.battle&&s.gameOver)receipt=fallen(foes)
      }
      return result
    })
  }
  // The ordinary path to the drum crosses the same tile as the gate. Seeing
  // the gate means approaching its actual closed aperture, not entering room 18.
  function grilleDiscovery(tile,pos){
    const g=wall.winch
    if(map!==entry||g.open||s.roomExploration.barracksDiscovery)return
    let first
    if(tile===g.trigger)first='mechanism'
    else if(tile===g.exit.cell){
      const e=g.exit,dx=pos.x-e.x,dz=pos.z-e.z
      if(Math.abs(dx*e.nx+dz*e.nz)<=1.45&&Math.abs(dx*e.nz-dz*e.nx)<=2.18)first='grille'
    }
    if(first&&!armed&&!W.actionLockReason(s)){
      s.roomExploration.barracksDiscovery=first
      return first
    }
  }
  // The sighting is earned on foot, with the far star and the walkway in
  // frame. Merely visiting the battlement or using the free camera cannot do it.
  function observeStarBridge(pos,yaw,camera){
    const c=wall.ruins?.cart
    if(!c||c.open||s.roomExploration.starBridgeSeen||location!==c.watch||s.battle||receipt||!ready)return
    if(Math.abs(pos.x-c.watch.x)>2.29||pos.z>c.watch.z+.18||Math.abs(pos.y-c.watch.h)>.1)return
    const b=wall.ruins.crest,point=c.mark.clone()
    const framed=p=>Math.abs(p.x)<.81&&Math.abs(p.y)<.86&&Math.abs(p.z)<1
    if(!framed(point.project(camera))||!framed(point.set(b.x,b.h+b.rise,b.z).project(camera)))return
    s.roomExploration.starBridgeSeen=true
    wall.revision++
    save(pos,yaw)
    return true
  }
  function nearCart(p){
    const c=wall.ruins?.cart
    return c&&!c.open&&s.roomExploration.starBridgeSeen&&p&&Math.abs(p.x-c.x)<1.18&&Math.abs(p.z-c.z)<1.85
  }
  function canObserveForge(pos){
    const c=wall.ruins?.forge
    return !!(c&&!c.seen&&!c.open&&!c.release.open&&map===entry&&location===c.watch&&ready&&!s.battle&&
      !receipt&&!s.gameOver&&!X.pending(s,current())&&!W.presentation(s)&&!W.tutorial(s)&&
      pos&&Math.abs(pos.y-c.watch.h)<.08&&Math.abs(pos.x-c.watch.x)<2.65&&
      pos.z>=c.watch.z-.37&&pos.z<=c.watch.z+2.08)
  }
  function observeForge(pos,yaw,camera){
    const c=wall.ruins?.forge
    if(!canObserveForge(pos)||!seesRelease(c,camera))return false
    c.seen=s.roomExploration.forgeStairSeen=true
    wall.revision++
    save(pos,yaw)
    return true
  }
  function stageStoryBeat(id,pos,yaw,context={}){
    const story=activeStoryState()
    if(!story||!ready||s.battle||s.gameOver||W.presentation(s)||s.roomExploration.fieldPostPhase)return false
    const t=pos&&map.at(pos.x,pos.z,pos.y)
    if(!t||t.tower||s.zone!==0)return false
    if(!beginWorkshopBeat(story,id,{zone:0,node:t.id,cell:t.cell,...context}))return false
    // A scene takes over after the physically reached cell, before any
    // regular encounter rolls there. No visit to a neighbouring room or
    // cinematic preview is manufactured by this record.
    if(location!==t){
      location=t;s.node=t.id;s.visited['0:'+t.id]=true
      s.safe=safeSpot(map,t,room(t.id,0))
      const p=record();p.position=t.cell;p.visited[t.cell]=true
    }
    armed=null;alertAt=null;closing=false
    save(pos,yaw)
    return true
  }
  const waitingWorkshopGuard=t=>{
    if(map!==entry||t?.id!==840||t.cell!==1)return false
    const st=storyState()
    return !!st&&(retiredWorkshopStory(s)?workshopPhase(st):st.phase)<phases.frontLost
  }
  function workshopArrival(tile,pos,yaw,walk){
    const st=activeStoryState()
    if(!st||map!==entry||receipt||s.battle||s.gameOver||!s.worldState?.flags?.field_post_juzo_departed)return null
    if(st.pending)return {ok:true,workshop:st.pending}
    if(!walk)return null
    const p=st.phase,near=(x,z,r)=>Math.hypot(pos.x-x,pos.z-z)<r
    let id,approach,victory
    if(p===phases.intact&&tile.id===754&&tile.cell===1)id='royal-fall'
    if(p===phases.royalFall&&tile.id===750&&near(wall.royal.edge.x,wall.royal.edge.z,3.0)){
      id='royal-exit';approach='royal-gate'
    }
    if((p===phases.royalFall||p===phases.royalExit)&&nearPlazaMeet(tile.id,pos)){
      id='plaza-sighting';approach='juzo-plaza'
    }
    // A saved completed sighting can sit between the two scene writes.
    if(p===phases.plazaSeen&&tile.id===85&&stageStoryBeat('direct-road-strike',pos,yaw,{scene:true}))
      return {ok:true,workshop:'direct-road-strike'}
    if(p===phases.roadLost&&nearPlazaMeet(tile.id,pos)){id='party-strike';approach='party-crater'}
    // Enter the warning on the intact apron. The insert runs south before impact.
    const gate=wall.storyEntrance
    if(p===phases.separated&&tile===gate.cell&&pos.x<=gate.x-1.2&&Math.abs(pos.z-gate.z)<3&&near(gate.x,gate.z,4.05)){
      if(!st.juzoArrived)return {ok:false,reason:'等重藏先过去。',workshopWait:true}
      id='astrology-front-strike';approach='astrology-front'
    }
    if(p===phases.frontLost&&tile.id===840&&tile.cell===1)id='wall-guard-before'
    if(p===phases.wallGuard&&tile.id===840&&tile.cell===1&&s.worldState?.receipts?.wall_guard_840?.status==='done'){
      id='wall-guard-dialogue';victory='wall_guard_840'
    }
    if(id&&stageStoryBeat(id,pos,yaw,{walk:true,approach,victory}))return {ok:true,workshop:id}
    return null
  }
  function workshopContinue(id,pos,yaw){
    const st=activeStoryState(),rows=workshopScenes[id]
    if(!st||st.pending!==id||!rows||st.page!==rows.length-1||rows[st.page][3]&&st.cueDone!==st.page||id==='party-strike'&&!st.juzoArrived)return false
    if(['royal-fall','direct-road-strike','party-strike','astrology-front-strike'].includes(id)&&!st.applied)return false
    if(!completeWorkshopBeat(st,id))return false
    location=null;armed=null;alertAt=null;closing=false
    save(pos,yaw)
    // The far-road shot follows the completed sighting. The third shot
    // remains a separate real approach trigger at the central forecourt.
    if(id==='plaza-sighting')stageStoryBeat('direct-road-strike',pos,yaw,{scene:true})
    // New meetings take place at the third shot. Old in-flight scenes may
    // still be at the outer gate: let the player approach on foot there.
    if(id==='direct-road-strike'&&nearPlazaMeet(map.at(pos.x,pos.z,pos.y)?.id,pos))
      stageStoryBeat('party-strike',pos,yaw,{walk:true,approach:'party-crater'})
    return true
  }
  function workshopPage(id,from,to){
    const st=activeStoryState(),rows=workshopScenes[id]
    if(!rows||to>=rows.length||rows[from]?.[3]&&st?.cueDone!==from||!advanceWorkshopPage(st,id,from,to))return false
    save();return true
  }
  function workshopImpact(id,pos,yaw){
    const st=activeStoryState()
    if(!st||st.pending!==id)return false
    if(st.applied)return true
    if(!applyWorkshopImpact(st,id))return false
    try{selectWorkshop(s,pos)}catch(error){delete st.applied;throw error}
    save(pos,yaw)
    return true
  }
  function workshopCueDone(id,page){
    const st=activeStoryState()
    if(!st||st.pending!==id||st.page!==page)return false
    st.cueDone=page;save();return true
  }
  function workshopJuzoArrival(pos,yaw){
    const st=activeStoryState(),t=map===entry&&map.at(pos.x,pos.z,pos.y)
    if(!t||t!==wall.storyEntrance?.other||!restoreCell(map,pos)||!juzoEnteredWorkshop(st,{zone:0,node:t.id,cell:t.cell,walk:true}))return false
    save(undefined,yaw);return true
  }
  function enter(pos,yaw,transferred=false){
    if(restart)return
    const tile=map.at(pos.x,pos.z,pos.y??pos.h)
    if(!ready||!tile||s.battle||receipt||s.gameOver)return
    const scene=workshopArrival(tile,pos,yaw,!transferred&&!!location)
    if(scene)return scene
    if(location===tile){
      const slot=tile.returnShutter
      if(slot&&tile===slot.trigger){
        const near=nearShutter(slot,lastFeet)
        lastFeet.x=pos.x;lastFeet.z=pos.z
        if(near!==nearShutter(slot,lastFeet)){save(pos,yaw,true);return {ok:true}}
      }
      if(tile.ruinDrop||tile===wall.ruins?.cart.trigger){
        const before=!!dropAction()
        const near=nearCart(lastFeet)
        if(lastFeet){lastFeet.x=pos.x;lastFeet.z=pos.z}else lastFeet={x:pos.x,z:pos.z}
        if(near!==nearCart(lastFeet)){save(pos,yaw,true);return {ok:true}}
        if(before!==!!dropAction())return {ok:true,dropPrompt:true}
      }
      // A threshold can be approached without crossing a grid boundary.
      if(map===entry&&!wall.winch.open&&!s.roomExploration.barracksDiscovery&&
          (tile===wall.winch.exit.cell||tile===wall.winch.trigger)){
        const grilleHint=grilleDiscovery(tile,pos)
        if(grilleHint){save(pos,yaw);return {ok:true,grilleHint}}
      }
      return
    }
    if(depthReason(s.zone,tile))return {ok:false,reason:depthLock}
    const previous=location
    const walking=!!previous&&!transferred&&!previous.tower&&!tile.tower
    const beforeKey=cellKey(s.zone,previous),afterKey=cellKey(s.zone,tile)
    if(walking){const gate=chapterTwo.walkReason(s,beforeKey,afterKey);if(gate)return {ok:false,reason:gate}}
    // Physical neighbour only. Atlas, lifts, Continue and camera tours never
    // advance the route receipt. The open broad promenade also has three lanes.
    const routeStep=walking&&s.zone===1&&Math.abs(previous.u-tile.u)+Math.abs(previous.v-tile.v)===1&&chapterTwo.walk(s,beforeKey,afterKey)
    const needleStep=map.foundry&&!transferred&&walkNeedleMark(s.roomExploration,location,tile)
    const sameRoom=location?.zone===tile.zone
    const windStep=map.keep&&!transferred&&walkWindMark(s.roomExploration,location,tile)
    if(deniedStartTile!==tile)deniedStartTile=null // walking away permits normal exploration saves
    location=tile;lastFeet=tile.ruinDrop||tile===tile.returnShutter?.trigger||tile===wall.ruins?.cart.trigger?{x:pos.x,z:pos.z}:null;armed=null;alertAt=null;closing=false
    if(tile.tower){save(pos,yaw);return {ok:true}}
    const r=room(tile.id),key=s.zone+':'+tile.id
    const freshWorkshop=tile.zone.workshopPace&&!s.visited[key]
    s.node=tile.id;s.visited[key]=true
    if(map.vintage&&tile.id===126)map.vintage.home.open=true
    if(map===entry&&!sameRoom&&wall.observatory.some(c=>c.finish===tile.id||c.below===tile.id))syncObservatory(wall,s)
    s.safe=safeSpot(map,tile,r)
    const p=record()
    if(tile.zone.workshopPace)prepareWorkshopPacing(s,tile,p,freshWorkshop)
    p.rules.encounterChance=0 // ordinary battles come from walking, not inspection
    const legacy=p.events[tile.cell]
    if(legacy?.status==='pending'&&legacy.kind==='encounter'&&!fixedPending(r,legacy)){
      // Retire only an armed ordinary post, without awarding its loot.
      // An old fight already in progress still finishes normally.
      if(legacy.worldEventId?.startsWith('wall_guard_'))delete W.data(s).receipts[legacy.worldEventId]
      p.events[tile.cell]={kind:'quiet',status:'done',position:tile.cell}
    }
    if(s.zone<=1||map.survey)p.rules.treasureChance=0
    const mutter=tile===wall.breach.trigger&&!wall.breach.open&&!p.visited[tile.cell]&&!s.roomExploration.gateTalk
    p.position=tile.cell;p.visited[tile.cell]=true
    p.furthest=Math.max(p.furthest,p.position)
    p.worldVisit=++W.data(s).visit
    // Early exploration of 840 is allowed, but its authored fixed guard
    // cannot declare, arm or earn even a pending receipt before the third
    // blast. Do not mark the cell's encounter quiet/done either: entry
    // after the real phase-7 dialogue must still run the original event.
    if(waitingWorkshopGuard(tile)){save(pos,yaw);return {ok:true,workshopRouteWait:true}}
    const start=s.items.length
    G.arsenal.regionGift(s)
    const world=W.data(s)
    // Survey patrols start at the centre. The outer wall uses scripted
    // guard cells only, so its empty centres must not consume a random roll.
    const fixed=['宝箱','事件','精英'].includes(r.type)||fixedDefault(map,r)
    const quiet=(s.zone<=1||map.survey)&&!r.events.some(e=>e.cell===tile.cell)&&!world.flowPending&&!world.victoryPending&&
      !W.presentation(s)&&!W.tutorial(s)&&(!p.events[tile.cell]||p.events[tile.cell].kind==='quiet')&&
      (!r.defaultEvents||tile.cell!==p.endCell||!fixed)
    if(quiet)p.last=p.events[tile.cell]??={kind:'quiet',status:'done',position:tile.cell}
    else{
      requireOK(W.enterCell(s,r,p))
      settle()
    }
    if(!quiet&&!X.pending(s,r)&&!W.unresolved(s,r,p)&&!W.presentation(s)){
      requireOK(X.inspect(s,r,{automatic:true,roaming:!fixedDefault(map,r)}))
      settle()
    }
    const pending=X.pending(s,r)
    const grilleHint=!pending&&grilleDiscovery(tile,pos)
    save(pos,yaw,!routeStep&&!windStep&&!needleStep&&quiet&&sameRoom&&map.survey&&!s.safe&&!map.ports.some(p=>p.cell===tile))
    if(pending){
      if(!wakePost(r,pending))return fight(null,pos,yaw)
      return {ok:true,fieldPost:tile,items:s.items.slice(start)}
    }
    return {ok:true,items:s.items.slice(start),mutter,grilleHint}
  }
  // An unopened front gate still requires the lord on its Outer Wall side.
  // The postern is opened on foot in the cellar; once inside, the front bolt is a real shortcut.
  const earlyAvenuePort=p=>map===entry&&p.to===1&&(p.cell===wall.postern.trigger||
    p.cell===wall.gate.trigger&&wall.gate.open&&!!(s.roomExploration.outerWall&crossed))
  const cellKey=(z,t)=>t&&!t.tower?z+':'+t.id+':'+t.cell:''
  function passageEnd(p){
    if(p.end)return p.end
    return area(p.to).ports.find(q=>q.room===p.dest&&q.to===s.zone&&q.dest===p.room)?.cell
  }
  function routePass(p){
    if(!p||!location)return null
    const end=passageEnd(p)
    if(!end)return null
    const from=cellKey(s.zone,location),to=cellKey(p.to,end)
    return {p,end,from,to,decision:chapterTwo.pair(s,from,to)}
  }
  // Potential actual doorway, even when its old latch is closed. Calling
  // this never mutates a latch, grants a reward, or moves the player.
  function chapterDoor(){
    if(!location||location.tower)return null
    if(location.mirror)return routePass(location.mirror)
    const gate=location.bolt
    if(gate?.base!=null){const inside=location===gate.trigger;return routePass({to:inside?2:gate.area,end:inside?gate.lock:gate.trigger})}
    const post=location.returnMirror
    if(post){area(post.area);return routePass({to:post.area,end:post.returnCell})}
    const p=map.ports.find(p=>p.cell===location)
    // The Avenue's two authored south doors have known endpoint keys. A HUD
    // query on a still-denied door must not construct its entire destination.
    // Granted, legacy and already-built passages still resolve the real pair.
    if(p&&map===street&&!maps[p.to]&&p.dest===0){
      const pair=p.to===10?chapterTwo.doors.keep:p.to===11?chapterTwo.doors.clock:null
      if(pair&&pair[0]===cellKey(s.zone,location)){
        const decision=chapterTwo.pair(s,...pair)
        if(decision==='deny-discovery')return {decision}
      }
    }
    return p?routePass(p):null
  }
  const grant=p=>p?.decision==='south'||p?.decision==='chapel'
  const denial=p=>p?.decision?.startsWith('deny')
  const portLocked=p=>blocksZone(s,p.to)&&!earlyAvenuePort(p)&&!grant(routePass(p))||
    chapterOne(s)&&p.high&&s.zone===1&&p.to===0
  function depthReason(id,target){
    const wing=target?.zone?.tideWing
    return !id&&wing&&!wall.depthSeal.open&&(s.zone!==0||entry.zones.get(s.node)?.tideWing!==wing)?depthLock:''
  }
  function travelReason(id,pos,method='atlas'){
    if(restart)return lockedEncounter.reason
    if(!zones[id])return '当前无法移动'
    const p=passage(),next=area(id),target=next.at(pos.x,pos.z,pos.y??pos.h)
    if(!target)return '落点不可达'
    const exactDoor=p?.to===id&&passageEnd(p)===target
    if(method!=='paired'&&exactDoor&&grant(routePass(p)))return '请从相连的门步行通行'
    const crossing=method==='paired'&&exactDoor
    const local=crossing&&routePass(p)
    const visited=s.roomExploration.rooms?.[id+':'+target.id]?.visited?.[target.cell]
    const currentLocal=id===s.zone&&visited&&location&&chapterTwo.localBattleAllowed(s,{zone:s.zone,node:s.node})
    if(!crossing){const why=chapterTwo.mapReason(s,id,target.id,visited);if(why)return why}
    const blocked=blocksZone(s,id)&&!grant(local)&&!currentLocal
    if(blocked&&!(id===1&&s.zone===0))return chapterLocked
    // Even a visited target cannot stand in for stepping through the paired door.
    if(blocked&&!(p&&earlyAvenuePort(p)))return chapterLocked
    if(depthReason(id,target))return depthLock
    // Discovering the water aisle does not discover the stair across its
    // screen. Earlier v7 climbs keep their upper-floor visit and their returns.
    if(!id&&(target.id===765||target.id===773)&&target.v===41&&!s.visited['0:799']&&
      !s.roomExploration.rooms['0:'+target.id]?.visited[target.cell])return '初访楼梯廊请沿工坊环路步行'
    if(target.log&&!target.log.open)return '先从占星工坊一侧放倒老树'
    if(target.zone?.champion&&!clearedBoss(target)&&!s.roomExploration.rooms['0:'+target.id]?.visited[target.cell])
      return '先步行挑战守关首领'
    if(p?.to===id&&passageEnd(p)===target)return ''
    if(blocked)return chapterLocked
    if(chapterOne(s)&&s.zone===1&&id===0)return '请步行穿过已开启的门'
    // A tower preview belongs to its host district. Neither that visit nor a
    // lowered rope can stand in for reaching the Keep / Clock Tower proper.
    const from=map.zones.get(s.node)?.outpost,to=target.zone?.outpost
    if(from!==to&&(from||to))return '请走对应镜门，南扉只能从塔内开闩'
    if(to&&!s.visited[id+':'+target.id])return '初访塔楼请步行'
    if(target===target.rear?.trigger&&!target.rear.open){
      const seen=target.rear.ladder?s.roomExploration.rooms[id+':'+target.id]?.visited[target.cell]:s.visited[id+':'+target.id]
      if(!seen)return '先到塔内抽开门闩'
    }
    if(target.mirror?.high&&!s.roomExploration.rooms[id+':'+target.id]?.visited[target.cell])return '请从后区高处步行到归镜'
    const ladder=(next.curtain||next.avenuePlan||next.vintage||next.chapel)?.ladders.find(g=>g.trigger===target||target.returnMirror?.ladder===g)
    if(ladder?.ruin&&!ladder.open&&!s.roomExploration.rooms[id+':'+target.id]?.visited[target.cell])return '首次须沿废墟步行，从另一端解锁。'
    if(ladder&&!ladder.open&&!ladder.ruin)return next.vintage||next.chapel?'悬梯只能从后区高处的归镜放下':'悬梯只能从后区七层的归镜放下'
    if(target.bolt&&!target.bolt.open&&target===target.bolt.trigger&&!s.visited[id+':'+target.id])return '须从塔内打开南扉'
    if((id===1||id===10||id===11)&&!s.visited[id+':'+target.id])
      return id===1?'初访请步行':'请先从后区进入塔内'
    if(!id&&target===wall.postern.trigger&&!wall.postern.open&&!s.visited['0:'+target.id])return '运酒暗门要从酒窖内侧打开'
    const inside=s.roomExploration?.outerWall&crossed
    if(id===cellar||s.zone===cellar){
      if(id!==s.zone)return '请步行到沉闸或逆潮闸通行'
      return s.roomExploration.rooms[id+':'+target.id]?.visited[target.cell]?'':'初访北窖请沿箭头步行'
    }
    if(inside&&wall.gate.open&&!chapterOne(s))return ''
    if(id===s.zone)return target.tower||s.visited[id+':'+target.id]?'':'初访请步行，地图只能返回已到过的房间'
    if(inside&&!wall.gate.open)return '在大道南门抽掉内闩，或原路走鹰门桥下'
    if(wall.gate.open||wall.postern.open)return '请步行穿过已开启的门'
    return '沿金线穿过绯月王座，到北面推开内城大门'
  }
  function travel(id,pos,yaw,method='atlas'){
    if(!ready||s.battle||receipt||s.gameOver)return {ok:false,reason:'当前无法移动'}
    const reason=travelReason(id,pos,method)
    if(reason)return {ok:false,reason}
    const next=area(id),p=method==='paired'?passage():null
    const crossing=p?.to===id&&passageEnd(p)===next.at(pos.x,pos.z,pos.y??pos.h)?routePass(p):null
    // The exact valid paired transfer is about to enter a physical cell.
    // Mark it before enter() can start a fixed encounter at the threshold.
    if(crossing)chapterTwo.cross(s,crossing.from,crossing.to)
    if(!s.zone&&id===1&&!passage()?.high){
      s.roomExploration.outerWall|=crossed
      north.vintage.crossing.open=true
    }
    if(s.zone!==id){
      map=next
      s.zone=id;s.node=0;s.safe=false
    }
    if(location===next.at(pos.x,pos.z,pos.y??pos.h))location=null
    return enter(pos,yaw,true)
  }
  // Read-only view for both the scene and atlas. No RNG, no event creation.
  function patrol(id,z){
    const r=room(z.id,id),record=s.roomExploration?.rooms[id+':'+r.id]
    if(isLord(r))return
    for(const e of r.events.filter(scripted)){
      if(s.worldState?.receipts?.[e.id]?.status==='done'||e.afterVictory&&s.explorationAbilities?.[e.ability])continue
      const prior=record?.events[e.cell]
      if(prior?.status==='done'&&prior.kind==='encounter'&&
        (e.id!==avenueGuardId||prior.worldEventId===e.id))continue
      const tile=z.cells.find(c=>c.cell===e.cell)
      if(tile)return tile
    }
    if(!fixedDefault(area(id),r))return
    const last=X.endCell(X.layout(r))
    if(!record?.events[last]||record.events[last].status==='pending')return z.cells.find(c=>c.cell===last)
  }
  function sentryId(tile){
    const r=room(tile.id),e=r.events.find(e=>e.type==='encounter'&&e.cell===tile.cell)
    const saved=s.roomExploration.rooms[s.zone+':'+tile.id]?.events[tile.cell]
    const event=saved?.kind==='encounter'&&(e?.id!==avenueGuardId||saved.worldEventId===e.id)?saved:
      e&&{worldEventId:e.id,monsters:e.monsters}
    return G.court.encounter(s,postContext(map,tile,event)).monsters[0].id
  }
  const pools=new WeakMap()
  function roamingPool(a){
    if(pools.has(a))return pools.get(a)
    // The wall has fewer patrol bays than enemy types. Keep its full solo roster.
    const id=a.area.id
    const pool=id?[]:G.court.roster.map((monster,encounterIndex)=>({
      zone:0,type:'战斗',encounterIndex,monsters:[{id:monster}]
    }))
    if(id)for(const z of a.zones.values()){
      const r=room(z.id,id)
      // 158 now has a unique centre fight. Its pre-existing ordinary formation
      // stays in other rooms' roaming pool, with no named event or victory credit.
      if(r.events.some(e=>scripted(e)&&e.id!==avenueGuardId)||isLord(r)||fixedDefault(a,r))continue
      if(r.type!=='战斗'||r.defaultEvents===false)continue
      const cell=X.endCell(X.layout(r)),t=z.cells.find(c=>c.cell===cell)
      if(t)pool.push(postContext(a,t))
    }
    pools.set(a,pool)
    return pool
  }
  function fieldEligible(){
    if(activeStoryState()?.pending)return false
    if(!ready||!location||location.tower||location.step||location.bridge||location.landing||
      s.battle||receipt||s.gameOver||armed||W.actionLockReason(s))return false
    // Keep the steps and winch clear. The hall stays in play until Fujino
    // sends the player back to Juzo, then resumes after the breach.
    if(location.steps&&location.zone.grotto||map===entry&&
        (location.id===84||location.id===636||location.id===642||
          location.id===635&&s.roomExploration.gateTalk&&!wall.breach.open))return false
    const r=current()
    return !isLord(r)&&!['入口','休息','宝箱','祭坛','事件'].includes(r.type)&&
      !location.rear&&!location.mirror&&!location.ladder&&!(map.vintage&&location.zone.outpost)&&!location.bolt&&!location.returnMirror&&!fixedDefault(map,r)&&!r.events.some(scripted)&&!map.ports.some(p=>p.cell===location)
  }
  function walkRisk(pos,yaw,metres){
    if(restart||!metres||!fieldEligible()||map.at(pos.x,pos.z,pos.y)!==location)return
    const log=s.roomExploration,before=riskBand(log.fieldRisk)
    if(advanceRisk(log,location.workshopPace?workshopRiskMetres(s,location,metres):metres,()=>G.rng(s))){
      return openRoaming(pos,yaw)
    }
    if(before!==riskBand(log.fieldRisk))return {ok:true}
  }
  function openRoaming(pos,yaw){
    const pool=roamingPool(map)
    if(!pool.length)return {ok:false,reason:'没有可进入的遭遇。'}
    return battleBoundary('roaming',null,pos,yaw,()=>{
      const priorRng=s.rng,roll=G.rng(s)*pool.length,index=Math.floor(roll),post=pool[index]
      const {monsters}=G.court.encounter(s,{...post,waves:[]})
      // The sampled team brings its escorts/XP/drop rules, never its room
      // receipt, waves or event. Credit the battle to the actual walking point.
      const ctx={zone:s.zone,node:s.node,depth:current().depth,type:'战斗',roaming:true,waves:[],
        encounterIndex:post.encounterIndex,monsters,
        ...(s.zone===0?{fieldLevel:fieldFoeLevel(location,{roamingRoll:roll-index})}:{})}
      const result=G.startBattle(s,ctx)
      if(result.ok)delete s.roomExploration.fieldRisk
      else s.rng=priorRng
      return result
    })
  }
  // Each car can only be called for the first time from its upper dock.
  function raisedLift(){
    const p=map.ports.find(p=>p.cell===location)
    if(!p)return
    const between=(a,b)=>s.zone===a&&p.to===b||s.zone===b&&p.to===a
    const tower=between(10,8)?8:between(11,7)?7:0
    if(tower&&!(s.roomExploration.towerLifts&1<<tower))return tower
  }
  // At the water gate, E operates the internal 2–95 lever and G takes the
  // district passage. Do not apply the external lock to the local lever
  // when this journey actually entered the lower tower through its south door.
  const lockedExitAction=g=>map.ports.some(p=>p.cell===location&&portLocked(p)&&
    !(map.foundry&&p.to===5&&g&&chapterTwo.localBattleAllowed(s,{zone:s.zone,node:s.node})))
  const atVotive=()=>s.safe&&!!location&&(map.avenuePlan||map.chapel||map.vintage?location===location.zone.shrine:map.curtain&&location===(location.zone.shrine||location.zone.cells[0]))
  // Only the real statue interaction calls this. The first recorded site is
  // the crystal receipt; both it and the old three-site counter survive NG+.
  function blessStatue(){
    const sites=s.permanent.prayerShrines??=[],site=s.zone+':'+s.node
    if(sites.includes(site))return
    const crystals=sites.length?0:2
    sites.push(site)
    if(crystals){s.materials+=crystals;G.log(s,'首次圣像祈祷：魂晶 +'+crystals)}
    // Keep earlier altar credit and any cards/slots already earned.
    s.questProgress.altars=(s.questProgress.altars||0)+1
    let archive=false
    if(s.questProgress.altars===3){
      s.grayUnlockedSlots=Math.max(s.grayUnlockedSlots,3)
      const i=s.cardRewards.length
      archive=G.grantGray(s,'gray_archive').awarded
      // This prayer announces its own new card; leave other queued rewards alone.
      if(archive&&s.cardRewards[i]?.id==='gray_archive')s.cardRewards.splice(i,1)
    }
    return {crystals,archive}
  }
  const atLadder=()=>(map.curtain||map.avenuePlan||map.chapel||map.vintage)?.ladders.find(g=>location===g.trigger||location===g.foot)
  function rearExit(){
    const g=location?.rear
    if(!g?.open||chapterOne(s))return
    if(location===g.trigger)return {to:g.ladder?cellar:0,end:g.lock,name:g.name,en:g.en,yaw:Math.PI}
    area(g.area)
    return {to:g.area,end:g.trigger,name:g.bolt,en:regions[g.area].en,yaw:0}
  }
  function passage(){
    if(restart||!location||location.tower||s.battle||receipt||s.gameOver||X.pending(s,current())||W.presentation(s))return
    const door=chapterDoor()
    if(denial(door))return
    if(door?.decision==='south')return {...door.p,end:door.end,name:door.end.zone.name,en:door.end.zone.en||regions[door.p.to].en}
    const p=oldPassage()
    // Never display a usable high return when the actual travel gate would
    // reject it. The southern physical return stays available independently.
    if(p&&blocksZone(s,p.to)&&[2,10,11].includes(s.zone)&&!grant(routePass(p)))return
    return p
  }
  function oldPassage(){
    // A save on the high landing may precede construction of the rear map.
    if(location===location.ladder?.trigger&&!location.mirror)area(location.ladder.area)
    if(location.mirror)return location.mirror.gate?.open===false?undefined:location.mirror
    if(location.rear)return rearExit()
    const post=location.returnMirror
    if(post){
      const a=area(post.area)
      return {to:post.area,end:post.returnCell,name:post.returnCell.zone.name,en:a.area.en,yaw:0}
    }
    const gate=location.bolt
    if(gate&&!gate.open)return
    if(gate?.base!=null){
      const atTower=location===gate.trigger,to=atTower?2:gate.area
      area(to)
      const end=atTower?gate.lock:gate.trigger
      return {to,end,name:end.zone.name,en:end.zone.en,yaw:atTower?Math.PI:0}
    }
    const p=map.ports.find(p=>p.cell===location)
    if(!p||raisedLift()||portLocked(p))return
    if(map.vintage||p.to===cellar){
      const door=(map.vintage?p.to:s.zone)===0?wall.sluice:north.vintage.tide
      return door.open&&location===p.cell?p:undefined
    }
    if(map.survey||p.to>=2)return location===p.cell?p:undefined
    if(p.high)return p
    if(map.curtain||p.to===0){
      const door=p.room===534||p.room===68?wall.postern:wall.gate
      if(!door.open||location!==p.cell)return
    }
    return p
  }
  function mechanism(){
    if(map.chapel){
      const ladder=atLadder()
      if(ladder&&!ladder.open&&ladder.trigger===location)return ladder
    }
    if(map.survey)return map.survey.devices.find(g=>!g.open&&g.trigger===location)
    if(map.curtain)return wall.devices.find(g=>!g.open&&!g.ruinBlocked&&g!==wall.breach&&!g.outward&&g.trigger===location&&
      (g!==wall.mailReturn||earnedMailReturn(s)&&nearShutter(g,lastFeet))&&
      (g!==wall.lensReturn||earnedLensReturn(s)&&nearShutter(g,lastFeet))&&
      (g!==wall.ruins?.cart||nearCart(lastFeet))&&g!==wall.ruins?.forge)
    if(map.outerGate&&!wall.gate.open&&location===map.ports[0].cell)return wall.gate
    if(map.avenuePlan)return avenue.devices.find(g=>!g.open&&g.trigger===location)
  }
  // A surviving shutter and a new drop can share one floor tile. At its
  // centre keep the original lever; the actual lip has the drop action.
  function dropAction(){
    if(!location?.drop)return
    const d=location.ruinDrop
    // A cache return is deliberately offered at its rim only. The room centre
    // keeps its chest/ordinary interaction, even after reloading.
    if(!d||!d.cacheReturn&&!mechanism())return location.drop
    const p=lastFeet||place||location,q=fallPose(d,0)
    if(Math.hypot(p.x-q.x,p.z-q.z)<.82)return location.drop
  }
  function tideReason(){
    const need=[]
    if(!north.vintage.pressure.open)need.push('到放气室泄压')
    if(!north.vintage.crossing.open)need.push('踏入凯旋大道')
    if(!wall.gate.open)need.push('打开内城大门')
    return need.length?'还需'+need.join('、'):''
  }
  function barracksTalk(){
    if(!ready||map!==entry||blocked||receipt||s.battle||s.gameOver)return
    const phase=s.roomExploration.fieldPostPhase
    if(wall.breach.open)return location===wall.breach.trigger&&chapterScene(phase)?phase:undefined
    if(location===wall.breach.trigger)return phase==='volley'?'volley':s.roomExploration.gateTalk?'breach':'listen'
    // Older gateTalk saves completed a different dialogue. Offer the missing pursuit
    // at the gate itself, unless the return conversation already started the volley.
    if(location===wall.outer.back&&wall.winch.open&&!wall.outer.open&&!phase&&!s.roomExploration.heardGatePursuit&&clearedBoss(location))return 'gate'
  }
  // Persist the exact spoken page. Navigation never performs a battle, pays loot or
  // reenlists an ally. Don't rewind across an action already committed to the save.
  function fieldPostPage(scene,from,to){
    const log=s.roomExploration,rows=postChapters[scene],step=log.fieldPostPage||0
    if(!rows||barracksTalk()!==scene||from!==step||Math.abs(to-from)!==1||to<0||to>=rows.length)return false
    const cue=rows[to][3],flags=W.data(s).flags
    if(to<from&&['depart','grant'].includes(rows[from][3]))return false
    if(cue==='depart')flags.field_post_juzo_departed=true
    if(cue==='grant')flags.fujino_assist_token=true
    log.fieldPostPage=to;save();return true
  }
  function finishBarracks(scene,pos=place,yaw=place?.yaw){
    if(scene==='listen'){
      const here=barracksTalk(),flags=W.data(s).flags
      const key=flags.fujino_companion?'met_juzo_with_fujino':'heard_juzo_at_post'
      if((here!=='listen'&&!(here==='breach'&&flags.fujino_companion))||flags[key])return false
      flags[key]=true
      save();return true
    }
    const here=barracksTalk()
    const log=s.roomExploration
    if((scene==='recovery'||scene==='token')&&scene===here){
      if((log.fieldPostPage||0)!==postChapters[scene].length-1)return false
      delete log.fieldPostPage
      if(scene==='recovery')log.fieldPostPhase='token'
      else delete log.fieldPostPhase
      save();return true
    }
    // Completing the handoff saves only the next scene, not the broken wall.
    // An interrupted shot can now resume; the passage still opens on impact.
    if(scene==='volley'&&here==='breach'){
      s.roomExploration.fieldPostPhase='volley';save();return true
    }
    if(scene==='after'&&here==='after'){
      if((log.fieldPostPage||0)!==postChapters.after.length-1)return false
      // The wall is already open at impact. Only the saved aftermath can start this
      // encounter; an old cleared wall must never ambush a returning player.
      const groups=[['mob_0_0','mob_0_1'],['mob_0_2','mob_0_0','mob_0_1'],
        ['mob_0_0','mob_0_1','mob_0_2','mob_0_0']].map(ids=>ids.map(id=>({id,kind:'normal'})))
      return battleBoundary('post',null,pos,yaw,()=>{
        const opened=G.startBattle(s,{zone:s.zone,node:s.node,fieldCell:location.cell,
        type:'战斗',roaming:true,fieldPostAmbush:true,monsters:groups[0],waves:groups.slice(1)})
        if(opened.ok){
          G.partyAssists.beginPost(s) // the only encounter that offers Juzo's trial
          delete log.fieldPostPhase;delete log.fieldPostPage;armed=null;receipt=null
        }
        return opened
      }).ok
    }
    const latch=scene==='gate'&&here==='gate',impact=scene==='breach'&&(here==='volley'||here==='breach')
    if(!latch&&!impact)return false
    if(scene==='gate'){
      s.roomExploration.gateTalk=true
      s.roomExploration.heardGatePursuit=true
    }else{
      if(here==='volley')s.roomExploration.fieldPostPhase='after'
      operateWall(wall,wall.breach)
      ;(s.roomExploration.wallDoors??={})[wall.breach.key]=true
    }
    save()
    return true
  }
  function prompt(){
    if(restart)return restarted
    if(waitingWorkshopGuard(location))return ''
    if(storyState()?.phase===phases.wallWon&&!storyState().watch&&!s.bosses?.['0:26']&&map===entry&&location?.id===491&&location.cell===2)return '观察战况'
    const r=current(),p=record()
    if(location?.tower||s.battle||receipt||s.gameOver)return ''
    if(W.presentation(s)?.capacityBlocked)return '装备已满 · 请分解装备'
    const pending=X.pending(s,r)
    if(pending)return armed||lessonPost()&&pending.worldEventId===openingEnemy?'':'迎战'
    const talk=barracksTalk()
    if(talk==='gate')return '与藤乃交谈 · 外城门'
    if(talk==='volley')return '看重藏开路'
    if(talk==='token'||talk==='recovery'&&W.data(s).flags.field_post_juzo_departed)return '与藤乃交谈'
    if(talk==='after'||talk==='recovery')return '与重藏交谈'
    if(talk)return !knowsJuzo(s)?'与墙边的人交谈':talk==='breach'?'告诉重藏城门的事':'听重藏自言自语'
    if(atTree())return '砍倒老树 · 搭桥跨过地裂'
    if(location&&clearedBoss(location)&&(!location.zone.champion||location===location.zone.bossTile)){
      if(location!==location.zone.bossTile)return ''
      return '再次挑战 '+catalog.monsters[location.zone.champion?.id||enemyId(r)].name
    }
    if(isLord(r)&&s.zone===0&&r.id===26&&workshopBeastLocked(s))return beastWait[1]
    if(isLord(r))return '挑战 '+catalog.monsters[enemyId(r)].name
    if(location?.ruinDrop&&dropAction())return (location.ruinDrop.clockFrame?'':'沿斜面抵达断口 · ')+location.ruinDrop.name+'（单向）'
    // The clockframe belongs to its host room for discovery and saving, not
    // for remote interaction with the chest behind it.
    if(location?.ruinDrop?.clockFrame&&lastFeet?.z<location.z-3.8)return ''
    if(location?.drop&&dropAction())return '跳下城墙 · 占星工坊天台（单向）'
    if(location?.rear&&!location.rear.open&&location===location.rear.trigger)return '抽开'+location.rear.bolt+'门闩'
    const route=chapterDoor()
    if(route?.decision==='south')return ''
    if(denial(route)&&!(raisedLift()&&!map.foundry&&!map.keep))return route.decision==='deny-seals'?chapterTwo.sealText(s):chapterTwo.discoveryHint[1]
    if(route?.decision==='chapel'&&passage())return ''
    if(chapterOne(s)&&[10,11].includes(s.zone)&&location?.mirror?.to===1)return '可沿原路返回大道南门。'
    const g=mechanism()
    if(lockedExitAction(g))return '先击败外墙的裂城兽'
    if(map.foundry&&atNeedleSeal(location))return '调查金针封纹'
    if(map.foundry&&atNeedleWinch(location)&&!g&&s.roomExploration.clockNeedleStep===4)return '查看西侧配重'
    if(g&&map.survey&&!g.foot)return g.name
    if(g===wall.gate&&!map.curtain)return '抽掉内城大门横闩'
    if(raisedLift())return map.foundry||map.keep?'查看升降井':'放下'+(s.zone===7?'时计塔':'主塔')+'升降梯'
    if(location?.bolt&&!location.bolt.open)return location===location.bolt.lock?'查看南扉':'抽开'+location.bolt.name+'南扉门闩'
    const ladder=atLadder()
    if(ladder&&(ladder.ruin||location===ladder.trigger||p.rewardClaimed)){
      if(ladder.ruin)return ladder.open?(location===ladder.low?'沿检修梯上行':'沿检修梯下行'):location===ladder.trigger?'解开'+ladder.name:'查看锁住的检修梯'
      if(ladder.open)return location===ladder.foot?'沿悬梯上行':'沿悬梯下行'
      return location===ladder.trigger?'放下'+ladder.name:'查看悬梯'
    }
    if(map.keep&&atWindSeal(location))return '调查听风楼铜纹'
    if(s.safe&&!g)return map.curtain||map.avenuePlan||map.chapel||map.vintage?(atVotive()?'向圣像祈祷 · 存档':''):'休息并存档'
    if(map.curtain){
      if(g&&g===wall.lensReturn)return '推开镜匣回程小门'
      if(g===wall.mailReturn)return '抽开邮袋侧闸的内闩'
      if(g===wall.winch||g===wall.royal)return '扳动机关'
      if(g&&g===wall.ruins?.cart)return '移开星图车'
      if(location===wall.royal.doorway&&!wall.royal.open)return '查看工坊正门'
      if(g===wall.sluice)return '提起水脉沉闸'
      if(g===wall.gate)return '推开内城大门'
      if(g===wall.postern)return '拉开运酒暗门'
      if(g===wall.outer||g===wall.clock)return '从内侧打开'+g.name
      if(g)return '解开'+g.name
    }
    if(g)return '抽开门闩 · '+g.name
    if(!X.investigable(s,r,p))return location?.tideSeal&&!location.tideSeal.open?'查看潮纹封印':''
    if((r.events||[]).some(e=>e.cell===p.position&&e.type==='chest')||p.events[p.position]?.status==='unopened')return '开启宝箱'
    return '调查'
  }
  const before=()=>({n:s.items.length,gold:s.gold,materials:s.materials,relics:s.relics.length,potions:s.potions,
    fragments:{...s.fragments},inv:{...W.data(s).inventory},hp:s.hp})
  const diff=(a={},b={})=>Object.fromEntries(Object.entries(a).filter(([k,v])=>v>(b[k]||0)).map(([k,v])=>[k,v-(b[k]||0)]))
  function collect(prev,cards){
    return {items:s.items.slice(prev.n),cards,gold:s.gold-prev.gold,materials:s.materials-prev.materials,
      relics:s.relics.slice(prev.relics),fragments:diff(s.fragments,prev.fragments),inventory:{...diff(W.data(s).inventory,prev.inv),healing_potion:Math.max(0,s.potions-prev.potions)}}
  }
  function unbolt(g,text){
    g.open=true
    const log=s.roomExploration
    const name=g.base!=null||map.chapel?'chapel':'avenueGates'
    log[name]=(log[name]||0)|g.bit
    save()
    return {ok:true,cut:true,event:{text}}
  }
  function interact(pos,yaw){
    if(restart){
      if(restart.kind==='fixed')return fight(restart.initiative,place,place.yaw)
      if(restart.kind==='roaming')return openRoaming(place,place.yaw)
      return finishBarracks('after')?{ok:true}:{ok:false,reason:storageError?.[1]||'请重试这场伏击。'}
    }
    const st=storyState()
    if(st?.phase===phases.wallWon&&!st.watch&&!s.bosses?.['0:26']&&map===entry&&location?.id===491&&location.cell===2){
      if(stageStoryBeat('wall-duel',place,place.yaw,{walk:false}))return {ok:true,workshop:'wall-duel'}
    }
    const r=current()
    if(!prompt())return {ok:false,reason:'这里没有可调查的物品'}
    if(W.presentation(s)?.capacityBlocked)return {ok:false,reason:prompt()}
    const talk=barracksTalk()
    if(talk)return {ok:true,talk}
    if(isLord(r)&&!atTree()||X.pending(s,r)||location?.zone?.champion&&location===location.zone.bossTile&&clearedBoss(location))return fight(null,pos,yaw)
    if(dropAction())return {ok:true,drop:dropAction()}
    const route=chapterDoor()
    if(denial(route)&&!(raisedLift()&&!map.foundry&&!map.keep)){
      if(route.decision!=='deny-seals')return {ok:false,reason:chapterTwo.discoveryHint[1]}
      const one=chapterTwo.discovered(s)&&chapterTwo.oneSeal(s)
      return {ok:true,event:{text:chapterTwo.sealText(s)+(one?'':' · 请分别前往主塔与时计塔下层。'),
        en:one?chapterTwo.sealTextEn(s):'Two seals guard the chapel. Visit the lower Keep and Clock Tower separately.'}}
    }
    if(chapterOne(s)&&[10,11].includes(s.zone)&&location?.mirror?.to===1)return {ok:false,reason:'可沿原路返回大道南门。'}
    const g=mechanism()
    if(lockedExitAction(g))return {ok:false,reason:chapterLocked}
    const post=location?.bolt
    if(post&&!post.open){
      const home=post.base!=null?'礼拜堂':'大道'
      if(location!==post.trigger)return {ok:false,reason:'门闩在'+regions[post.area].name+'内侧。先从镜门返回'+home+'。'}
      return unbolt(post,post.name+'南扉已开。穿门沿直路南行，镜门可回'+home+'。')
    }
    const rear=location?.rear
    if(rear&&location===rear.trigger&&!rear.open){
      rear.open=true
      s.roomExploration[rear.ladder?'cellar':'outerWall']|=rear.bit
      save()
      const back=rear.ladder?'北窖的'+rear.origin.zone.name:'外墙的'+rear.returnName
      return {ok:true,cut:true,event:{text:'门闩落下。穿过镜廊，可传回'+back+'。'}}
    }
    const lift=raisedLift()
    if(lift){
      if(map.foundry||map.keep)return {ok:false,reason:'升降梯停在上层。先经礼拜堂和藏书库登塔。'}
      s.roomExploration.towerLifts=(s.roomExploration.towerLifts||0)|1<<lift
      for(const id of [lift,lift===8?10:11])if(maps[id])maps[id].survey.liftOpen=true
      save()
      return {ok:true,cut:true,event:{text:lift===8?'梯笼已降到主塔下层，可以双向往返。':'升降梯已落到时计塔下层，现在可以双向往返。'}}
    }
    const ladder=atLadder()
    if(ladder?.ruin&&!ladder.open&&location!==ladder.trigger)return {ok:false,reason:'检修梯在另一端锁住了。'}
    if(ladder&&!ladder.open&&location===ladder.foot&&record().rewardClaimed)return {ok:false,reason:'悬梯收在上站，须从后区高处放下。'}
    if(ladder?.open&&(ladder.ruin||location===ladder.trigger||record().rewardClaimed))return {ok:true,ladder:location===ladder.foot?ladder.trigger:ladder.foot}
    if(map.vintage&&ladder&&!ladder.open&&location===ladder.trigger){
      ladder.open=true
      s.roomExploration.cellar|=ladder.bit
      save()
      return {ok:true,cut:true,event:{text:ladder.name+'已放下，可沿梯往返北窖。'}}
    }
    if(map.foundry&&atNeedleSeal(location)){
      const log=s.roomExploration,before=log.clockNeedleSeal,[en,text]=inspectNeedleSeal(log)
      if(before!==log.clockNeedleSeal)save()
      return {ok:true,event:{text,en}}
    }
    // In an old save the winch may already be open. Examining its crank on
    // this walk counts once, without touching the old gate bit or any reward.
    if(map.foundry&&!g&&inspectNeedleWinch(s.roomExploration,location)){
      save()
      const [en,text]=needleGuide(s.roomExploration,location.id)
      return {ok:true,event:{en,text}}
    }
    if(map.keep&&atWindSeal(location)){
      const already=s.roomExploration.keepWindSeal
      const [en,text]=inspectWindSeal(s.roomExploration,chapterOne(s))
      if(s.roomExploration.keepWindSeal!==already)save()
      return {ok:true,event:{en,text}}
    }
    if(g&&map.survey?.plan){
      const {key,plan,devices}=map.survey
      g.open=true
      s.roomExploration[key]=(s.roomExploration[key]||0)|g.bit
      if(map.foundry)inspectNeedleWinch(s.roomExploration,location)
      save()
      const text=g===devices[plan.guard.device]?plan.guard.text:g.name+'，近路已通。'
      // The required 06 winch has a bilingual label and feedback. Other
      // machinery and the 05 Listening Tower keep their existing behavior.
      const en=map.foundry&&atNeedleWinch(location)?'The western counterweight is raised. The shortcut is open.':undefined
      return {ok:true,cut:true,event:en?{text,en}:{text}}
    }
    if(g&&map.chapel){
      return unbolt(g,g.foot?g.name+'已放下，可沿梯返回花窗高廊。':
        g===map.chapel.devices[0]?(patrol(2,map.zones.get(50))?
          '钟索坠入雨池。金环停转，悬钟下的一名守卫离开了。东门已通西耳堂。':
          '钟索坠入雨池。金环停转，东门已通西耳堂。'):g.name+'，近路已通。')
    }
    if(g&&map.vintage){
      const {tide,pressure}=map.vintage
      const reason=g===tide&&tideReason()
      if(reason)return {ok:false,reason:reason+'。南侧蓝灯东边的回水镜可回折桥门。'}
      g.open=true
      s.roomExploration.cellar=(s.roomExploration.cellar||0)|g.bit
      save()
      const text=g===tide?'潮门已开，可以往返地下水脉。':g===pressure?'醒酒器断流，码头撤去一名护卫。'+(tideReason()||'沿蓝灯向北升起逆潮闸。'):
        g.name+'，近路已通。'+(g===map.vintage.devices[0]?'守桥的副手离开了。':'')
      return {ok:true,cut:true,event:{text}}
    }
    if(map.curtain&&location===wall.royal.doorway&&!wall.royal.open)
      return {ok:true,event:{text:'铁门关着。附近应该有能打开它的机关。',en:'The iron gate is shut. There must be a mechanism nearby.'}}
    if(g&&(map.curtain||g===wall.gate)){
      if(g===wall.winch&&!s.roomExploration.rooms['0:637']?.visited[wall.breach.trigger.cell])
        return {ok:false,reason:'先去旧军邮站，听听裂墙边的声音。'}
      const result=operateWall(wall,g,!map.curtain)
      if(result.ok){
        if(g.bit)s.roomExploration.outerWall|=g.bit
        else (s.roomExploration.wallDoors??={})[g.key]=true
        // The one real 773 interaction commits both door receipts atomically.
        if(g===wall.royal&&wall.ruins?.forge?.open)
          (s.roomExploration.wallDoors??={})[wall.ruins.forge.key]=true
        save()
      }
      return result
    }
    if(g)return unbolt(g,g.name+(g.foot?'已放下，可沿梯下到内城墙。':'已开，可直接穿过。'))
    if(location?.tideSeal&&!location.tideSeal.open&&!X.investigable(s,r,record()))
      return {ok:true,event:{text:depthLock,en:depthLockEn}}
    const prior=before()
    if(s.safe){
      requireOK(G.rest(s))
      const prayer=atVotive()?votiveAt(location.zone):null,blessing=prayer?blessStatue():null
      if(waitingPrayer()&&map===entry&&prayer&&location===entry.zones.get(0).cells[0])
        s.altarPromise={page:prayerPage+1} // save the continuation with the actual heal and location
      requireOK(G.saveCheckpoint(s))
      checkpoint={...place}
      save()
      return {ok:true,rest:true,prayer,blessing}
    }
    const cell=record().position
    const res=X.inspect(s,r,{roaming:!fixedDefault(map,r)})
    if(!res.ok)return res
    const cards=settle()
    if(chapterChest(s,r,cell,res.event))cards.push(...settle())
    const loot=collect(prior,cards)
    const seals=collectSeals(s)
    if(seals.length)loot.seals=seals
    if(X.pending(s,r)){
      if(!wakePost(r,X.pending(s,r)))return fight(null,pos,yaw)
      save();return {ok:true,fieldPost:location}
    }
    save()
    return {ok:true,loot,event:res.event}
  }
  // Menus cannot interrupt an encounter, a reward or an in-progress chapter.
  // The gate's mandatory dialogue remains a world action, never a party command.
  function partyTalkAvailable(){
    return !!(ready&&!blocked&&!awakening&&!receipt&&!s.battle&&!s.gameOver&&fujinoInParty(s)&&
      !s.altarPromise&&!s.roomExploration?.fieldPostPhase&&!W.presentation(s)&&!X.pending(s,current()))
  }
  function offer(npc,expectedRank,party=false){
    if(!ready||blocked||awakening||receipt||s.battle||s.gameOver||
      !(party?npc==='fujino'&&partyTalkAvailable():covenants[npc]?.at(map,s))||
      W.presentation(s)||X.pending(s,current()))return {ok:false,reason:'away'}
    collectSeals(s,npc)
    const res=offerSeal(s,npc,expectedRank)
    if(res.ok){settle();save()}
    return res
  }
  function settleBattle(prev,battle){
    terminalDirty=!!storage
    if(win(s)){
      if(!wall.depthSeal.open&&depthUnlocked(s)){
        for(const ward of wall.tideSeals)ward.open=true
        wall.revision++
      }
      s.lastBattle.pendingConfirmation=false
      delete s.lastBattle.aftermath
      requireOK(W.resumeAfterVictory(s))
      const loot=collect(prev,settle()),m=s.lastBattle.mastery
      // The boss or a story reward can unlock the next prize after kill mastery was paid.
      // Freeze only the explanation now; never repeat the award when showing or loading it.
      if(m?.next)Object.assign(m,G.nextMasteryPrize(s,m.next))
      receipt={...s.lastBattle,...loot}
      // Enrol only a victory over this particular ambush. The result screen/loot
      // still owns the foreground. Prior cleared walls and unrelated wins are inert.
      if(battle.encounterContext?.fieldPostAmbush){
        s.roomExploration.fieldPostPhase='recovery'
        delete s.roomExploration.fieldPostPage
      }
      if(battle.worldEventId===openingEnemy&&!W.data(s).flags.fujino_companion)
        receipt.altarPromise=true
    }else if(s.gameOver)receipt=fallen(battle)
  }
  // Name the last move only when the log proves it: a card's life cost can also end a fight.
  function fallen({events:log,enemies}){
    const last=log.findLast(e=>e.type==='life-cost'||e.type==='damage'&&e.target==='player'&&e.hp>0)
    const foe=enemies.find(e=>e.instanceId===last?.source)
    const cast=log.findLast(e=>e.type==='enemy-windup'&&e.actor===last?.source)
    const blow=foe&&cast?.skillId===last.skillId&&{foe:foe.name,name:cast.name,charged:!!cast.charged,heat:last.vulnerability||0,
      damage:log.reduce((n,e)=>n+(e.type==='damage'&&e.target==='player'&&e.turn===last.turn?e.hp:0),0)}
    return {...s.lastBattle,outcome:'lose',...(blow&&{blow})}
  }
  // What returning to the checkpoint takes back, in the shape of a reward.
  function setback(){
    const c=s.checkpoint
    return {...checkpointLoss(s),zone:area(c.zone).zones.get(c.node),region:c.zone===s.zone?null:regions[c.zone]}
  }
  function introduceAssist(){
    const l=s.openingLesson
    if(l?.phase!=='assist'||s.battle?.worldEventId!==openingEnemy||l.introduced)return
    l.introduced=true;save()
  }
  function assistBeat(step){
    const l=s.openingLesson,b=s.battle
    if(l?.phase!=='assist'||!l.introduced||step!==l.step||l.pending||b?.worldEventId!==openingEnemy)return
    // T1 can create and select hostile mirror images. Her only real opponent
    // is still the authored spirit; an NPC move does not consume a player image.
    const foe=b.enemies.find(e=>!e.reflectionOf)
    if(foe?.monsterId!=='court_ember'||foe.hp<=0||b.enemies.some(e=>e!==foe&&e.reflectionOf!==foe.instanceId))return
    if(b.enemies[b.enemyIndex]!==foe)G.selectEnemy(s,b.enemies.indexOf(foe))
    const prev=before(),n=b.events.length,move=fujinoCard(G,s,foe,l)
    // In-flight moves are memory-only. The finishing receipt may carry a
    // presentation cursor, never a second payment, damage or altar settlement.
    const events=b.events.slice(n).filter(e=>e.type==='card-start'||e.type==='damage'&&e.source==='fujino'||
      ['enemy-death','boss-phase','shield-break','down'].includes(e.type))
    const pending={...move,events}
    if(!s.battle){
      settleBattle(prev,b)
      if(receipt?.outcome==='win'){
        forgetLesson()
        s.openingLesson={phase:'lastHit',pending}
      }else delete s.openingLesson
    }else Object.assign(l,{step:move.step,pending})
    save()
    return pending
  }
  function finishBeat(step){
    if(terminalDirty&&!retrySettlement())return
    const l=s.openingLesson
    if(!l?.pending||l.pending.step!==step)return
    if(l.phase==='lastHit'&&receipt?.outcome==='win')s.openingLesson={phase:'farewell'}
    else if(l.phase==='assist')delete l.pending
    else return
    save()
  }
  function resumeCheckpoint(){
    if(workshopFactory)selectWorkshop(s)
    map=area(s.zone)
    restoreGates(s)
    place={...checkpoint}
    receipt=location=armed=null;alertAt=null;closing=false
    settle()
  }
  function dispatch(a){
    if(restart)return lockedEncounter
    if(terminalDirty&&!retrySettlement())return {ok:false,reason:storageError?.[1]||'请重试保存结算。'}
    if(!ready||blocked)return {ok:false,reason:storageError?.[1]||'请先进入游戏'}
    if(G.partyAssists.pending(s)&&!['partyAssist','selectEnemy','loadCheckpoint'].includes(a.type))return {ok:false,reason:G.partyAssists.prompt}
    const b=s.battle,n=b?.events?.length||0,prev=before()
    const lesson=b?.worldEventId===openingEnemy&&s.openingLesson
    if(lesson&&(lesson.phase==='guide'?!lessonAllows(G,s,a):lesson.phase!=='player'))
      return {ok:false,reason:'请按当前战斗指引操作，或选择跳过教学。'}
    // The editor promises to save, not just to change the deck for this session.
    // Arsenal.edit replaces these two arrays; keep their original references until
    // the synchronous storage write succeeds. Storage-less rule simulations stay usable.
    const deckKey=a.type==='weaponDeck'&&(storage||a.persist)&&(a.family||G.arsenal.equipped(s))
    const oldList=deckKey&&s.loadouts[deckKey],oldDeck=s.deck
    const editingAssist=a.type==='assistConfig'&&(storage||a.persist),oldChoice=s.assistChoice,oldBuilds=s.assistBuilds
    // Combat actions spend against the live encounter. Only its complete
    // outcome is committed; an unsuccessful terminal write must not re-cast.
    const res=a.type==='auto'?G.autoTurn(s):G.dispatch(s,a)
    if(!res.ok)return res
    // Rules restore the character. Keep the 3D position and door state in
    // sync before the first autosave, even if the next action is a reload.
    if(a.type==='newCycle'||a.type==='loadCheckpoint'){
      if(a.type==='newCycle'){checkpoint={...birth};chapterTwo.install(s);chapterTwo.install(s.checkpoint);if(workshopFactory)for(const at of [s,s.checkpoint]){at.roomExploration??={};at.roomExploration.outerWorkshopStory=newWorkshopStory()}}
      chapterTwo.registerBattleSite(s,()=>location)
      resumeCheckpoint()
      save()
      return {ok:true,events:[]}
    }
    const events=(b?.events||[]).slice(n)
    if(b&&s.battle===b){
      if(a.type==='selectEnemy')b.focusId=b.enemies[b.enemyIndex].instanceId
      if(b.focusId){
        const i=b.enemies.findIndex(e=>e.instanceId===b.focusId&&e.hp>0)
        if(i<0)b.focusId=b.enemies[b.enemyIndex]?.instanceId
        else if(i!==b.enemyIndex)G.selectEnemy(s,i)
      }
    }
    if(lesson&&s.battle===b){
      if(b.turn===2&&['player','guide'].includes(lesson.phase))s.openingLesson={phase:'assist',step:0}
      else if(a.type==='play'&&b.turn===1)lessonAfterCard(G,s,lesson)
    }
    if(b&&!s.battle){
      if(lesson){
        if(s.gameOver)delete s.openingLesson // normal defeat restores the handover checkpoint
        else forgetLesson()
      }
      settleBattle(prev,b)
    }else if(!b&&(s.cardRewards?.length||a.type==='salvage'))settle()
    if(b&&a.type==='potion'&&s.hp>prev.hp)events.push({type:'heal',target:'player',amount:s.hp-prev.hp,source:'player'})
    if(!save()&&(deckKey||editingAssist)){
      if(editingAssist){
        if(oldChoice===undefined)delete s.assistChoice;else s.assistChoice=oldChoice
        if(oldBuilds===undefined)delete s.assistBuilds;else s.assistBuilds=oldBuilds
        return {ok:false,reason:storageError?.[1]||'助战配置未写入存档，请重试。'}
      }
      s.loadouts[deckKey]=oldList
      s.deck=oldDeck
      return {ok:false,reason:storageError?.[1]||'牌组未写入存档，请重试。'}
    }
    return {ok:true,events}
  }
  function acknowledgeTerminalPresentation(step){
    const l=s.openingLesson
    if(terminalDirty&&Number.isInteger(step)&&l?.phase==='lastHit'&&l.pending?.step===step&&receipt?.outcome==='win')shownTerminalBeat=step
  }
  function retrySettlement(finishedBeat){
    acknowledgeTerminalPresentation(finishedBeat)
    return !terminalDirty||save()===true
  }
  function leave(){
    if(!retrySettlement())return place
    if(!ready||blocked||['lastHit','farewell'].includes(s.openingLesson?.phase))return place
    if(s.gameOver){
      requireOK(G.loadCheckpoint(s))
      resumeCheckpoint()
    }
    if(receipt?.altarPromise&&receipt.outcome==='win')s.altarPromise={page:0}
    receipt=null;location=null;save()
    return place
  }
  return {get runGeneration(){return runGeneration},get revision(){return revision},get minimapRevision(){return minimapRevision},get state(){return s},get receipt(){return receipt},get encounterReady(){return !!restart},get legacyBattle(){return legacyBattle},get pendingSettlement(){return terminalDirty},acknowledgeTerminalPresentation,retrySettlement,get saved(){return already},get incompatible(){return incompatible},get awakening(){return awakening},
    get cacheSaveDeletion(){return cacheSaveDeletion},deleteCacheSave,get replacing(){return incompatible&&original!=null},get blocked(){return blocked},get readFailed(){return storageReadFailed},get error(){return storageError?.[1]||''},get saveNotice(){return storageError},area,travel,travelReason,depthReason,passage,tideReason,patrol,clearedBoss,get map(){return map},get landing(){return location?.landing?location.level:0},
    get bridge(){return map.area.id&&(location?.landing||location?.bridge)?map.lift.stops[location.level-1]:null},get tower(){return !!location?.tower},get place(){return place},get stairAscent(){return stairsByPose.get(place)},get active(){return ready},
    get needleGuide(){return map.foundry&&needleGuide(s.roomExploration,s.node)},
    get windGuide(){return map.keep&&windGuide(s.roomExploration,s.node,chapterOne(s))},
    get risk(){return fieldEligible()?riskBand(s.roomExploration.fieldRisk):'safe'},walkRisk,sentryId,observeStarBridge,canObserveForge,observeForge,
    get lessonPost(){return lessonPost()},skipOpeningLesson,lessonAdvance,finishOpeningLesson,introduceAssist,assistBeat,finishBeat,
    get canPartyTalk(){return partyTalkAvailable()},get waitingPrayer(){return waitingPrayer()},altarPage,get barracksTalk(){return barracksTalk()},finishBarracks,fieldPostPage,
    get workshopPending(){return activeStoryState()?.pending},get workshopStory(){return storyState()},
    workshopPage,workshopImpact,workshopContinue,workshopCueDone,workshopJuzoArrival,
    get guardAlerted(){return !!armed&&armed===location&&alertAt!==null},
    atTree,get guardPost(){return armed},guardPose,guardBoundary,prayerBackstep,fieldContact,current,room,record,unopened,begin,enter,save,suspend,afterErase,refreshLegacyNotice,checkArrival,prompt,bossReason,interact,offer,dispatch,setback,leave}
}
