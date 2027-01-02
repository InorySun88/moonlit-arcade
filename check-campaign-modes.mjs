// node check-campaign-modes.mjs
// Optional production page check: CHROMIUM_PATH=/path/to/chromium
// npm install --no-save --package-lock=false playwright
// node check-campaign-modes.mjs --browser
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {checkRetiredSlots,checkRetiredGateController,checkRetiredSaveEntry} from './check-retired-saves.mjs'
import {gunzipSync} from 'node:zlib'
import {loadTestRules} from './load-test-rules.mjs'
import {birth,fujinoPost,wallDirections,wallTarget} from './dist/outer-wall-plan.js'
import {buildMap} from './dist/area.js'

checkRetiredSlots()
await checkRetiredGateController()
const read=file=>fs.readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney,slot,saveSlot,hasSave,eraseSave}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),data=JSON.parse(read('area.json'))
const challenge='challenge',all='all-cards',other=saveSlot(challenge)
assert.equal(saveSlot(all),slot)
assert.equal(slot,'eclipse.moonlit.rpg.v8')
assert.equal(other,slot+'.challenge')
const memory=new Map(),writes=[]
const storage={getItem:k=>memory.get(k)??null,setItem(k,v){writes.push(k);memory.set(k,v)},removeItem(k){writes.push(k);memory.delete(k)}}
const run=(mode,seed=221,store=storage)=>createJourney(world,buildMap(data),store,seed,mode)
const blade='solo_katana_01',rust='corridor_weapon'
assert.equal(G.gearTemplate(0,'weapon').id,blade)
assert(!G.getContent().equipment[rust])
function equipped(s){
  for(const at of [s,s.checkpoint]){
    assert.equal(at.items.filter(g=>g.templateId===blade).length,1)
    assert.equal(at.items.find(g=>g.uid===at.equipment.weapon).templateId,blade)
  }
}
function rest(j,id,yaw){
  const tile=j.map.zones.get(id).cells[0]
  j.enter({x:tile.x,y:tile.h,z:tile.z},yaw)
  assert.match(j.prompt(),/祈祷/)
  assert(j.interact().rest)
}
const fresh=run()
assert(!fresh.incompatible&&!fresh.saved)
fresh.begin();rest(fresh,0,.15)
const allSave=memory.get(slot)
assert.equal(JSON.parse(allSave).state.campaignMode,undefined)
storage.setItem(slot+'.backup',allSave)
const limited=run(challenge,421)
assert(!limited.saved&&!limited.incompatible)
assert.equal(limited.state.campaignMode,challenge)
limited.begin()
assert.equal(memory.get(slot),allSave)
const first=memory.get(other)
assert(first)
rest(limited,0,.45)
assert.equal(memory.get(slot),allSave)
const current=memory.get(other)
assert.notEqual(first,current)
assert.equal(JSON.parse(allSave).state.checkpoint.node,0)
assert.equal(JSON.parse(current).state.checkpoint.node,0)
assert.equal(JSON.parse(allSave).checkpoint.yaw,.15)
assert.equal(JSON.parse(current).checkpoint.yaw,.45)
const restoredAll=run(all),restoredLimited=run(challenge)
assert(restoredAll.saved&&restoredLimited.saved)
assert(!restoredAll.awakening&&!restoredLimited.awakening&&!restoredAll.incompatible&&!restoredLimited.incompatible)
equipped(restoredAll.state)
equipped(restoredLimited.state)
assert.deepEqual(restoredAll.place,JSON.parse(allSave).place)
assert.deepEqual(restoredLimited.place,JSON.parse(current).place)
assert.equal(restoredAll.state.campaignMode,undefined)
assert.equal(restoredLimited.state.campaignMode,challenge)
assert.equal(restoredLimited.state.checkpoint.campaignMode,challenge)

// Raw v3 strings from #68 (4d3e8f7) check-campaign-modes.mjs after the
// first prayers, seeds 221 and 421. Keep both snapshots and their bytes intact.
const v3='eclipse.moonlit.rpg.v3'
const fixture=new URL('./design/qa/campaign-v3.ndjson.gz',import.meta.url)
const [legacyAll,legacyChallenge]=gunzipSync(fs.readFileSync(fixture)).toString().split('\n')
// Actual 290ff122 saves, already on the new map. Each mode has a post-breach
// live save and a mid-guard backup, both with a gatehouse checkpoint.
const v4='eclipse.moonlit.rpg.v4'
const prior=gunzipSync(fs.readFileSync(new URL('./design/qa/campaign-v4.ndjson.gz',import.meta.url))).toString().trimEnd().split('\n')
const oldKeys={[v3]:legacyAll,[v3+'.challenge']:legacyChallenge,
  [v4]:prior[0],[v4+'.backup']:prior[1],[v4+'.challenge']:prior[2],[v4+'.challenge.backup']:prior[3]}
for(const [mode,key,legacy] of [[all,slot,v4],[challenge,other,v4+'.challenge']]){
  for(const oldKey of [legacy,legacy+'.backup']){
    const bytes=oldKeys[oldKey]
    const data=JSON.parse(bytes)
    assert.equal(data.wallRevision,3)
    assert.equal(data.state.checkpoint.node,18)
    assert.equal(!!data.state.battle,oldKey.endsWith('.backup'))
    for(const storeKey of [oldKey,key]){
      const before=new Map([[storeKey,bytes]])
      const rejected=run(mode,221,{getItem:k=>before.get(k),setItem:()=>assert.fail('legacy write')})
      assert(rejected.incompatible&&!rejected.active&&!rejected.saved&&rejected.awakening)
      assert(!rejected.state.battle&&!rejected.map.curtain.winch.open&&!rejected.map.curtain.breach.open)
      rejected.begin();rejected.save();rejected.leave()
      assert(!rejected.dispatch({type:'loadCheckpoint'}).ok)
      assert(!rejected.active&&rejected.state.node===0)
    }
  }
}

// Neither an old live state nor just an old checkpoint may enter the decoder.
for(const [key,mode,raw] of [[slot,all,allSave],[other,challenge,current]]){
  for(const v of ['v1','v2'])oldKeys[key.replace('v8',v)]='untouched '+v
  assert.equal(JSON.parse(raw).wallRevision,5)
  for(const variant of ['live','checkpoint','wall','chapel','avenue','handover']){
    const data=JSON.parse(raw)
    const at=variant==='checkpoint'?data.state.checkpoint:data.state
    if(variant==='wall')data.wallRevision=3
    else if(variant==='chapel')delete data.chapelRevision
    else if(variant==='avenue')delete data.avenueRevision
    else if(variant==='handover')delete at.worldState.flags.awakening_read
    else at.storySaveVersion=11
    at.lv=37
    const before=JSON.stringify(data)
    memory.set(key,before)
    const blocked=run(mode)
    assert(blocked.incompatible&&!blocked.saved&&blocked.awakening&&!blocked.active,variant)
    assert.equal(blocked.state.lv,1)
    assert.deepEqual(blocked.place,birth)
    blocked.save()
    assert.equal(memory.get(key),before)
  }
  // The same mode's v3 in a v8 slot still allows an explicit restart.
  const legacy=oldKeys[key.replace('.v8','.v3')]
  const {state}=JSON.parse(legacy)
  assert.deepEqual([state.storySaveVersion,state.checkpoint.storySaveVersion],[10,10])
  memory.set(key,legacy)
  const restart=run(mode)
  assert(restart.replacing&&!restart.blocked)
  restart.begin()
  assert.equal(memory.get(key),legacy)
  restart.begin({newGame:true})
  assert(restart.active&&restart.saved)
  memory.set(key,'null')
  const invalidSlot=run(mode)
  invalidSlot.begin()
  assert(invalidSlot.incompatible&&!invalidSlot.blocked&&memory.get(key)==='null')
  memory.set(key,raw)
  // The live journey can cross the felled tree while its earlier checkpoint cannot.
  const journey=run(mode),tree=journey.map.curtain.tree
  const point=t=>({x:t.x,y:t.h,z:t.z})
  journey.begin()
  journey.enter(point(tree.trigger),0)
  assert(journey.interact().cut)
  const log=journey.map.zones.get(85).cells.find(t=>t.log)
  journey.enter(point(log),.2)
  journey.save(point(log),.2)
  const resumed=run(mode)
  assert(resumed.saved&&resumed.map.curtain.tree.open)
  assert.deepEqual(resumed.place,{...point(log),yaw:.2})
  const unsafe=JSON.parse(memory.get(key))
  unsafe.state.checkpoint.node=log.id
  unsafe.checkpoint=unsafe.place
  const invalid=JSON.stringify(unsafe)
  memory.set(key,invalid)
  assert(!run(mode).saved)
  assert.equal(memory.get(key),invalid)
  memory.set(key,raw)
}

// An unsupported story must not offer to replace the other mode's save.
for(const [key,mode,valid,legacy] of [[other,challenge,allSave,legacyAll],[slot,all,current,legacyChallenge]]){
  const proper=memory.get(key)
  const unknown=JSON.parse(proper)
  unknown.state.checkpoint.campaignMode='unsupported'
  for(const raw of [valid,legacy,JSON.stringify(unknown)]){
    memory.set(key,raw)
    const before=new Map(memory)
    writes.length=0
    const crossed=run(mode)
    assert(crossed.blocked&&!crossed.saved&&!crossed.replacing)
    crossed.begin()
    crossed.begin({newGame:true})
    crossed.save()
    assert.deepEqual(writes,[])
    assert.deepEqual(memory,before)
  }
  memory.set(key,proper)
}
storage.setItem(other+'.backup',current)
eraseSave(storage,challenge)
assert(!hasSave(storage,challenge)&&hasSave(storage,all))
assert.equal(memory.get(slot),allSave)
assert.equal(memory.get(slot+'.backup'),allSave)
limited.save() // Stale open run may not recreate the deleted slot.
assert(!hasSave(storage,challenge))
assert(!run(challenge).saved)
// A mounted phone title resets in place only after a confirmed deletion. The
// HUD retains its state reference, and neither a stale timer nor the reset writes.
const boundState=restoredLimited.state,untouched=new Map(memory)
for(const legacy of [false,true]){
  writes.length=0
  const beforeErase=restoredLimited.minimapRevision
  restoredLimited.afterErase(legacy)
  assert(restoredLimited.minimapRevision>beforeErase)
  assert.equal(restoredLimited.state,boundState)
  assert.equal(restoredLimited.incompatible,legacy)
  assert(restoredLimited.awakening&&!restoredLimited.active&&!restoredLimited.saved&&!restoredLimited.blocked)
  assert.equal(restoredLimited.state.campaignMode,challenge)
  assert.deepEqual(restoredLimited.place,birth)
  restoredLimited.save()
  assert.deepEqual(writes,[])
  assert.deepEqual(memory,untouched)
}

// Only a current pair may resume. Exercise a live pose distinct from its checkpoint.
const samples={}
for(const [key,mode,alternate] of [[slot,all,other],[other,challenge,slot]]){
  memory.clear()
  const j=run(mode)
  j.begin();rest(j,18,.7)
  const tile=j.map.zones.get(33).cells[0]
  j.enter(tile,-.35)
  const old=JSON.parse(memory.get(key))
  assert.equal(old.state.checkpoint.node,18)
  assert.equal(old.state.node,33)
  assert.notEqual(old.place.z,birth.z)
  for(const s of [old.state,old.state.checkpoint])assert.equal(s.storySaveVersion,13)
  const raw=JSON.stringify(old),backup=key+'.backup'
  // A quiet move notifies the minimap on entry, not when its storage timer fires.
  j.save()
  const previousMap=j.minimapRevision
  j.save(tile,.8,true)
  const mapRevision=j.minimapRevision,revision=j.revision,writeCount=writes.length
  assert(mapRevision>previousMap)
  await new Promise(resolve=>setTimeout(resolve,550))
  assert.equal(writes.length,writeCount+1);assert.equal(j.revision,revision+1)
  assert.equal(j.minimapRevision,mapRevision)
  j.save()
  assert(j.minimapRevision>mapRevision,'an ordinary argumentless save still invalidates the minimap')

  // A queued write from an empty tile must not leak into the free camera.
  j.save(tile,.8,true)
  j.suspend()
  writes.length=0
  await new Promise(resolve=>setTimeout(resolve,550))
  assert.deepEqual(writes,[])
  memory.delete(key)
  memory.set(backup,raw)
  const only=run(mode)
  assert(only.incompatible&&!only.saved&&!only.replacing)
  only.begin();only.save()
  assert.deepEqual(writes,[])
  memory.set(alternate,'other mode')
  memory.set(backup,'previous backup')
  memory.set(key,raw)
  writes.length=0
  const resumed=run(mode)
  assert(resumed.saved&&!resumed.incompatible&&!resumed.awakening)
  assert.deepEqual(writes,[])
  assert.deepEqual(resumed.begin(),old.place)
  assert.deepEqual(writes,[key])
  const now=JSON.parse(memory.get(key))
  assert.deepEqual(now.checkpoint,old.checkpoint)
  for(const [s,t] of [[old.state,now.state],[old.state.checkpoint,now.state.checkpoint]]){
    assert.equal(t.roomExploration.cellarRevision,4)
    for(const k of ['zone','node','lv','items','equipment','visited','bosses','relics','roomWins'])
      assert.deepEqual(t[k],s[k])
  }
  assert.deepEqual(run(mode).place,old.place)
  const sample=samples[mode]={valid:raw}
  for(const [variant,change] of Object.entries({
    cellar:s=>s.state.roomExploration.cellarRevision=3,mixed:s=>s.state.checkpoint.roomExploration.cellarRevision=3,
    history:s=>s.state.checkpoint.storySaveVersion=11,oldStory:s=>s.state.storySaveVersion=11,
    oldPair:s=>{for(const a of [s.state,s.state.checkpoint])a.roomExploration.cellarRevision=3},
    noBlade:s=>delete s.state.checkpoint.worldState.flags.awakening_read,
    missing:s=>delete s.state.roomExploration.cellarRevision,unknown:s=>s.state.roomExploration.cellarRevision=5,
    room:s=>s.state.node=18,wrongFloor:s=>s.place.y+=4.48,invalid:s=>s.place.x=1e9,
    yaw:s=>s.place.yaw=null,checkpoint:s=>s.checkpoint.z=1e9,checkpointFloor:s=>s.checkpoint.y+=.2,
    absent:s=>delete s.checkpoint,unsafe:s=>s.state.checkpoint.safe=false
  })){
    const copy=JSON.parse(raw)
    change(copy)
    const content=JSON.stringify(copy)
    if(['history','checkpoint','invalid'].includes(variant))sample[variant]=content
    memory.set(key,content)
    writes.length=0
    const refused=run(mode)
    assert(refused.incompatible&&refused.replacing&&refused.awakening&&!refused.blocked&&!refused.saved,variant)
    refused.begin();refused.save()
    assert(!refused.active)
    assert.deepEqual(writes,[])
    assert.equal(memory.get(key),content)
  }
  // A late collider found after the real renderer mounts either district
  // must also refuse the pair before any write.
  for(const pose of [old.place,old.checkpoint]){
    memory.set(key,raw)
    const covered=run(mode)
    assert(covered.saved)
    assert(!covered.checkArrival(map=>{
      map.block(pose.x,pose.z,.3,.3).layer=pose.y
      map.index()
    }))
    covered.begin();covered.save()
    assert(covered.incompatible&&!covered.saved&&!covered.active)
    assert.deepEqual(writes,[])
  }
  for(const value of [raw,sample.history]){
    memory.set(key,value)
    const denied=run(mode,221,{...storage,setItem(k){writes.push(k);throw Error('quota')}})
    writes.length=0
    denied.begin({newGame:denied.awakening});denied.save()
    assert(denied.error&&!denied.active)
    assert.deepEqual(writes,[key])
    assert.equal(memory.get(key),value)
  }
  writes.length=0
  const stale=run(mode)
  memory.set(key,raw)
  stale.begin({newGame:true})
  assert(stale.error&&!stale.active)
  assert.deepEqual(writes,[])
  assert.equal(memory.get(key),raw)
  memory.set(key,sample.history)
  const manual=run(mode)
  manual.begin({newGame:true})
  assert.deepEqual(writes,[key])
  assert.deepEqual(JSON.parse(memory.get(key)).checkpoint,birth)
  assert.equal(memory.get(backup),'previous backup')
  assert.equal(memory.get(alternate),'other mode')
}

// Continue from the durable *pre-fight* marker, then start the same guard again.
// Use a separate store so the original run can still earn an actual victory.
function loseGuard(mode,cleared,original){
  const key=saveSlot(mode)
  let raw=memory.get(key),saves=0
  const store={getItem:k=>k===key?raw:null,setItem(k,v){assert.equal(k,key);raw=v;saves++}}
  const load=()=>{const j=run(mode,221,store);assert(j.saved);j.begin();return j}
  const anchor=raw,stored=JSON.parse(anchor),target=stored.checkpoint
  assert.equal(stored.state.battle,null)
  assert.equal(stored.receipt,null)
  assert.deepEqual(stored.encounterStart,{kind:'fixed',zone:0,node:5,cell:original.map.zones.get(5).bossTile.cell,
    ...(original.state.battle.fieldInitiative?{initiative:original.state.battle.fieldInitiative}:{})})
  const battle=load()
  assert(battle.encounterReady&&!battle.legacyBattle&&!battle.state.battle)
  assert.deepEqual(battle.place,stored.place)
  assert(battle.interact().ok)
  assert.equal(battle.state.battle.enemies[0].monsterId,'court_bull')
  const opening=b=>[b.turn,b.wave,b.fieldInitiative,b.hand,b.draw,b.enemies.map(e=>[e.monsterId,e.instanceId,e.hp])]
  assert.deepEqual(structuredClone(opening(battle.state.battle)),structuredClone(opening(original.state.battle)))
  assert.equal(raw,anchor)
  assert.equal(saves,0)
  for(let turn=0;turn<100&&battle.state.battle;turn++){
    // A legal low-output turn still passes heat to the foe; do not edit HP or heat.
    const i=battle.state.battle.hand.findIndex((id,i)=>!G.cardReason(battle.state,i)&&G.definition(battle.state,id)?.heat>0)
    if(i>=0)assert(battle.dispatch({type:'play',index:i}).ok)
    if(battle.state.battle)assert(battle.dispatch({type:'endTurn'}).ok)
    if(battle.state.battle){
      assert(battle.save())
      assert.equal(raw,anchor)
      assert.equal(saves,0)
    }
  }
  assert(battle.state.gameOver,'the low-output turn sequence must end in an actual defeat')
  assert.equal(saves,1,'write the defeat once, not a live battle')
  const terminal=JSON.parse(raw)
  assert(!terminal.encounterStart&&!terminal.state.battle&&terminal.state.gameOver)
  assert.equal(terminal.receipt.outcome,'lose')
  const lost=load()
  assert.equal(lost.receipt.outcome,'lose')
  assert.deepEqual(lost.leave(),target)
  const back=load(),w=back.map.curtain
  assert.deepEqual(back.place,target)
  assert.equal(back.state.node,cleared?637:18)
  assert(!back.state.gameOver&&!back.state.battle&&w.winch.open)
  assert.equal(w.breach.open,cleared)
  assert.equal(!!back.state.roomExploration.gateTalk,cleared)
  assert.equal(back.clearedBoss(back.map.zones.get(5).bossTile),cleared)
  assert.equal(back.state.permanent.prayerShrines.filter(id=>id==='0:0').length,1)
}

// Starting over uses a separate generation. No legacy bytes, backups, settings
// or saves belonging to the other mode may change.
memory.clear()
assert.notEqual(slot,v3)
memory.set(v3+'.backup','backup only')
assert(run(all).incompatible&&!run(challenge).incompatible)
Object.assign(oldKeys,{[v3+'.backup']:'backup only',[v3+'.challenge.backup']:'challenge backup','eclipse.moonlit.camera.distance':'2.1'})
for(const [k,v] of Object.entries(oldKeys))memory.set(k,v)
for(const mode of [all,challenge]){
  const j=run(mode),before=new Map(memory)
  assert(j.incompatible&&!j.saved&&!j.active&&j.awakening)
  writes.length=0
  j.begin();j.save()
  assert.deepEqual(writes,[])
  assert.deepEqual(memory,before)
  j.begin({newGame:true})
  j.begin()
  equipped(j.state)
  rest(j,0,.33)
  const resumed=run(mode)
  assert(resumed.saved&&!resumed.incompatible&&!resumed.awakening)
  assert.equal(resumed.place.yaw,.33)
  equipped(resumed.state)
  for(const [key,value] of before)assert.equal(memory.get(key),value)

  const {map,state}=j,gate=map.curtain.outer.back,chapel=map.zones.get(0).cells[0]
  assert.equal(fujinoPost(map,state),chapel)
  const {winch,breach}=map.curtain,guard=map.zones.get(5).bossTile
  assert.equal(wallTarget(map,state),breach.trigger)
  j.enter(winch.trigger,0)
  assert(!j.interact().ok&&!winch.open)
  assert(j.enter(breach.trigger,0).mutter)
  assert.equal(wallTarget(map,state),null,'do not reveal the hidden winch')
  j.enter(winch.trigger,0)
  assert(j.interact().cut&&winch.open)
  assert.equal(wallTarget(map,state),guard)
  rest(j,18,.75)
  j.enter(gate,0)
  assert(!j.finishBarracks('gate'))
  j.enter(guard,0)
  const p=j.guardPose(guard)
  assert(j.fieldContact(p,0,1).alert&&j.fieldContact(p,0,5).ok)
  loseGuard(mode,false,j)
  while(state.battle)assert(j.dispatch({type:'auto'}).ok)
  assert.equal(j.receipt.outcome,'win')
  const terminal=JSON.parse(memory.get(saveSlot(mode)))
  assert.equal(terminal.receipt.outcome,'win')
  assert(!terminal.encounterStart&&!terminal.state.battle)
  j.leave()
  j.enter(gate,0)
  assert.equal(fujinoPost(map,state),gate)
  assert.equal(j.interact().talk,'gate')
  assert.equal(wallTarget(map,state),gate)
  j.enter(breach.trigger,0)
  assert.equal(j.interact().talk,'listen')
  assert(!j.finishBarracks('breach'))
  j.enter(gate,0)
  assert(j.finishBarracks('gate'))
  assert.equal(wallTarget(map,state),breach.trigger)
  assert(!j.enter(breach.trigger,0).mutter)
  const returned=run(mode)
  assert.equal(fujinoPost(returned.map,returned.state),null,'no static gate resident after the pursuit on Continue')
  assert.equal(fujinoPost(map,state.checkpoint),chapel)
  returned.enter(returned.begin(),0)
  assert.equal(returned.interact().talk,'breach')
  assert(!returned.map.curtain.breach.open)
  assert(returned.finishBarracks('breach'))
  const opened=run(mode)
  opened.enter(opened.begin(),0)
  const w=opened.map.curtain
  assert(w.winch.open&&w.breach.open&&!opened.barracksTalk)
  // The newly opened breach leads to the broken Royal Works stair. The
  // opposite roof is a later landing, unreachable until the ore cart moves.
  const forge=w.ruins.forge,entry=w.breach.edge.other
  assert(!forge.seen&&!forge.open&&!opened.state.visited['0:'+w.jump.to.id])
  const goal=wallTarget(opened.map,opened.state)
  assert.equal(goal,forge.watch,'Continue must point at the clue before the cart or the roof')
  assert(wallDirections(opened.map,goal).has(entry),'the clue must be reachable from the breach')
  assert(!wallDirections(opened.map,w.jump.to).has(entry),'no roof bypass while the ore cart is closed')
  opened.enter(entry,0)
  assert.equal(wallTarget(opened.map,opened.state,entry),goal,'crossing the breach must not skip the clue')

  assert.equal(JSON.parse(memory.get(saveSlot(mode))).state.node,w.breach.edge.other.id)
  rest(opened,637,-.42)
  opened.enter(opened.map.zones.get(5).bossTile,0)
  assert(opened.interact().ok)
  loseGuard(mode,true,opened)
  console.log(mode,'v8 · winch → guard defeat → 18, victory → gate → breach → rematch defeat → 637, checkpoint doors and first prayer retained')
  for(const [k,v] of Object.entries(oldKeys))assert.equal(memory.get(k),v)
}
console.log('Campaign saves: v8 only, refused old pairs, untouched prior slots, manual restart, backups, quota and stale tabs passed.')

if(process.argv.includes('--browser')){
  const {default:http}=await import('node:http')
  const {createRequire}=await import('node:module')
  const {resolve,sep,extname}=await import('node:path')
  const {fileURLToPath}=await import('node:url')
  const {chromium}=createRequire(import.meta.url)('playwright')
  const dist=fileURLToPath(new URL('./dist',import.meta.url))
  const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}
  const server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1')
    const file=resolve(dist,'.'+decodeURIComponent(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname))
    if(!file.startsWith(dist+sep))return res.writeHead(404).end()
    const stream=fs.createReadStream(file)
    stream.once('error',()=>res.writeHead(404).end())
    stream.once('ready',()=>{res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');stream.pipe(res)})
  })
  await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
  let browser
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle='+(process.platform==='darwin'?'metal':'swiftshader'),'--disable-dev-shm-usage']})
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1})
    page.setDefaultNavigationTimeout(150_000)
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.addInitScript(()=>{
      window.writes=[]
      for(const method of ['setItem','removeItem','clear']){
        const original=Storage.prototype[method]
        Storage.prototype[method]=function(...args){
          if(this===localStorage){
            writes.push([method,args[0]])
            if(method==='setItem'&&window.deny===args[0])throw new DOMException('Quota','QuotaExceededError')
          }
          return original.apply(this,args)
        }
      }
    })
    // Keep the actual game boot, first rendered frame, and all UI/persistence
    // handlers. The headless software GPU need not continually draw the idle scene.
    await page.route('**/game.js',async route=>{
      const response=await route.fetch(),source=await response.text()
      const finalScheduler='  bindInput()\n  requestAnimationFrame(animate)'
      assert(source.includes(finalScheduler))
      await route.fulfill({response,body:source.replace(finalScheduler,`  bindInput()
        window.starts=0
        const begin=trip.begin
        trip.begin=(...args)=>{starts++;return begin(...args)}
        window.pose=()=>({x:player.x,y:player.y,z:player.z,yaw})`)})
    })
    const url='http://127.0.0.1:'+server.address().port
    await checkRetiredSaveEntry(browser,url,saveSlot,{[all]:allSave,[challenge]:current})
    const ready=async()=>page.waitForFunction(()=>document.body.classList.contains('ready'),null,{timeout:120_000})
    const play=()=>page.locator('#play').innerText()
    const modeDetail=()=>page.locator('#campaignModeDetail').innerText()
    const readSave=k=>page.evaluate(k=>localStorage.getItem(k),k)
    const capture=async name=>{
      if(process.env.BARRACKS_CAPTURES)await page.screenshot({
        path:resolve(process.env.BARRACKS_CAPTURES,name+'.jpg'),quality:91,animations:'disabled'})
    }
    const opening=page.locator('#awakening')
    const view=()=>page.locator('body').getAttribute('data-view')
    const title=async mode=>{
      await page.goto(url+(mode===challenge?'/?mode=challenge':'/'),{waitUntil:'domcontentloaded'})
      await ready()
      assert.equal(await view(),'title')
    }
    const freeRoundTrip=async()=>{
      const walking=await view()==='walk'
      const before=await page.evaluate(()=>{writes.length=0;return [starts,{...localStorage}]})
      await page.locator(walking?'#switch':'#fly').tap()
      assert.equal(await view(),'free')
      assert.equal(await page.evaluate(()=>document.activeElement.id),'game')
      assert.match(await page.locator('#switch').getAttribute('aria-label'),/返回标题|Back to title/)
      for(const key of ['w','Space','t'])await page.keyboard.press(key)
      assert.equal(await view(),'free')
      await page.evaluate(()=>{
        document.dispatchEvent(new Event('visibilitychange'))
        dispatchEvent(new PageTransitionEvent('pagehide'))
      })
      await page.locator('#switch').tap()
      assert.equal(await view(),'title')
      for(const key of ['v','p']){
        await page.keyboard.press('v')
        assert.equal(await view(),'free')
        await page.keyboard.press(key)
        assert.equal(await view(),'title')
      }
      assert(!await opening.isVisible())
      assert.deepEqual(await page.evaluate(()=>writes),[])
      assert.deepEqual(await page.evaluate(()=>[starts,{...localStorage}]),before)
      assert.deepEqual(errors,[])
    }
    await title(all)
    assert.equal(await page.locator('#modeAll').getAttribute('aria-current'),'true')
    assert.match(await play(),/扮演银绫/)
    assert.equal(await modeDetail(),'完整卡库 · 独立存档')
    await page.evaluate(values=>{
      for(const [k,v] of Object.entries(values))localStorage.setItem(k,v)
    },oldKeys)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    const warning='旧档不兼容，已保留。请选择「开始新游戏」。'
    assert.match(await play(),/开始新游戏/)
    assert.equal(await modeDetail(),warning)
    await capture('all-cards-old')
    await page.keyboard.press('w')
    await freeRoundTrip()
    assert(!await opening.isVisible())
    assert.equal(await readSave(slot),null)
    await page.locator('#play').tap()
    assert.equal(await opening.getAttribute('data-shot'),'rescue')
    const manuscript=[
      '银绫：……',
      '藤乃：慢一点。先看着我……听得见我说话吗？',
      '银绫：嗯……',
      '银绫：嘶……头好疼。这里是哪里？',
      '藤乃：这里是军营地下的沉钟葬堂。来，扶着我的手。',
      '藤乃：手还是这么凉……往烛火这边坐一点吧。',
      '藤乃：我从外面回来时，发现你晕倒在城门外。雨下得那么大，你浑身都湿透了，我就把你抱到这儿来了。',
      '银绫：谢谢…… 那是？',
      '藤乃：哦那是我的剑。我叫藤乃，还没告诉我你的名字呢？',
      '银绫：谢谢你，藤乃。我叫银绫。',
      '藤乃：你怎么会昏倒在那里？ 算了，这也不是我该担心的。',
      '藤乃：看样子你是要进城的吧。喏，你的刀，我帮你捡回来了。',
      '银绫：……谢谢你。'
    ]
    for(const [i,line] of manuscript.entries()){
      const speaker=(await opening.locator('.who').innerText()).trim()
      assert.equal(speaker+'：'+await opening.locator('.storyText p').innerText(),line)
      assert.equal(await opening.getAttribute('data-speaker'),speaker==='银绫'?'yinling':'fujino')
      assert.equal(await opening.locator('[role=status]').count(),0)
      assert.equal(await readSave(slot),null)
      if(i+1<manuscript.length)await opening.locator('.advance').tap()
    }
    await opening.locator('.skip').tap()
    assert.equal(await page.locator('#toast').innerText(),'（获得并装备流泉）')
    assert.equal(await page.evaluate(()=>starts),1)
    await page.waitForFunction(k=>localStorage.getItem(k)!=null,slot)
    equipped(JSON.parse(await readSave(slot)).state)
    assert.equal(await readSave(other),null)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    assert.match(await play(),/继续冒险/)
    assert.equal(await modeDetail(),'完整卡库 · 独立存档')
    await capture('all-cards-continue')
    await page.locator('#language').tap()
    // Real native link hit-testing and keyboard activation on the same title.
    const select=page.locator('#modeChallenge')
    assert.equal(await select.innerText(),'Challenge')
    await select.focus()
    await select.press('Enter')
    await page.waitForURL('**/?mode=challenge&lang=en');await ready()
    assert.equal(await select.getAttribute('aria-current'),'true')
    assert.match(await play(),/New game/)
    assert.equal(await modeDetail(),'Old save kept. Cannot continue. Choose New game.')
    await freeRoundTrip()
    await page.locator('#language').tap()
    assert.equal(await modeDetail(),warning)
    await capture('challenge-old')
    await page.locator('#language').tap()
    const original=await readSave(slot)
    await page.locator('#play').tap()
    for(let i=0;i<13;i++){
      assert.equal(await readSave(other),null)
      if(i===6)assert.equal(await opening.getAttribute('data-shot'),'carry')
      await opening.locator('.advance').tap()
    }
    assert.equal(await opening.getAttribute('data-shot'),'lesson')
    assert.equal(await opening.locator('.lessonArt').getAttribute('aria-hidden'),'false')
    assert.equal(await opening.locator('.blade [role=status]').innerText(),'(Flowing Spring obtained and equipped)')
    assert.equal(await page.evaluate(()=>starts),1)
    equipped(JSON.parse(await readSave(other)).state)
    const topics=opening.locator('.topics button')
    assert.deepEqual(await topics.allTextContents(),['Gear','Explore','Map','Deck','Battle','Save'])
    for(const topic of await topics.all()){
      await topic.tap()
      assert.equal(await opening.locator('[role=status]').count(),0)
      assert.equal(await topic.getAttribute('aria-pressed'),'true')
    }
    await opening.locator('.skip').tap()
    assert(!await opening.isVisible())
    await page.waitForFunction(k=>localStorage.getItem(k)!=null,other)
    equipped(JSON.parse(await readSave(other)).state)
    assert.equal(await page.evaluate(()=>starts),1)
    assert.equal(JSON.parse(await readSave(other)).state.campaignMode,'challenge')
    assert.equal(await readSave(slot),original)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    assert.match(await play(),/Continue/)
    assert.equal(await modeDetail(),'Start with Oboro · separate save')
    await page.locator('#language').tap()
    assert.match(await play(),/继续冒险/)
    await capture('challenge-continue')
    await page.locator('#language').tap()
    await page.locator('#configBtn').tap()
    await page.locator('#manageSave').tap()
    await page.waitForURL('**/save/?mode=challenge&lang=en')
    assert.match(await page.locator('#saveTitle').innerText(),/^Challenge · Delete/)
    const requests=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname))
    assert(!requests.some(path=>path.endsWith('/game.js')||path.includes('/vendor/three')||path.includes('/rules/')),'Save management must not load the game')
    await page.locator('#eraseSave').tap()
    assert.equal(await readSave(other),null)
    assert.equal(await readSave(slot),original)
    // Old bookmarks still select the same slot and language without erasing anything.
    await page.goto(url+'/?mode=challenge&lang=en&save=manage',{waitUntil:'domcontentloaded'})
    await page.waitForURL('**/save/?mode=challenge&lang=en')
    assert.match(await page.locator('#saveTitle').innerText(),/^Challenge · Incompatible save/)
    assert(await page.locator('#eraseSave').isHidden())
    assert.equal(await readSave(slot),original)
    await page.locator('#keepSave').tap()
    await page.waitForURL('**/?mode=challenge&lang=en');await ready()
    assert.match(await play(),/New game/)
    await page.locator('#play').tap()
    await page.keyboard.press('Escape')
    assert(!await opening.isVisible())
    equipped(JSON.parse(await readSave(other)).state)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    assert.match(await play(),/Continue/)
    const challengeSave=await readSave(other)
    await page.locator('#modeAll').tap()
    await page.waitForURL('**/?lang=en');await ready()
    assert.match(await play(),/Continue/)
    assert.equal(await readSave(slot),original)
    assert.equal(await readSave(other),challengeSave)
    for(const [k,v] of Object.entries(oldKeys))assert(await readSave(k)===v,k+' changed')
    for(const [mode,key,alternate] of [[all,slot,other],[challenge,other,slot]]){
      const alternateSave=mode===challenge?allSave:current
      const setSave=async raw=>{
        await page.evaluate(({key,alternate,alternateSave,raw})=>{
          delete window.deny
          localStorage.clear()
          localStorage.setItem(alternate,alternateSave)
          if(raw){
            localStorage.setItem(key,raw)
            localStorage.setItem(key+'.backup','prior backup')
          }
        },{key,alternate,alternateSave,raw})
        await title(mode)
        assert.equal(await page.evaluate(()=>starts),0)
        assert.deepEqual(await page.evaluate(()=>writes),[])
        await freeRoundTrip()
        assert.equal(await readSave(key),raw)
      }
      await setSave(null)
      assert.match(await play(),/扮演银绫/)
      const misplaced=mode===challenge?legacyAll:legacyChallenge
      await setSave(misplaced)
      assert(await page.locator('#play').isDisabled())
      assert.match(await modeDetail(),/存档模式不匹配，未覆盖原档/)
      await page.keyboard.press('Enter')
      assert.equal(await view(),'title')
      assert.deepEqual(await page.evaluate(()=>[starts,writes]),[0,[]])
      assert.equal(await readSave(key),misplaced)
      assert.equal(await readSave(alternate),alternateSave)
      assert.equal(await readSave(key+'.backup'),'prior backup')
      const sample=samples[mode]
      await setSave(sample.valid)
      assert.match(await play(),/继续冒险/)
      await page.locator('#play').tap()
      assert.equal(await view(),'walk')
      assert.deepEqual(await page.evaluate(()=>pose()),JSON.parse(sample.valid).place)
      assert.deepEqual(JSON.parse(await readSave(key)).checkpoint,JSON.parse(sample.valid).checkpoint)
      await freeRoundTrip()
      assert.equal(await page.evaluate(()=>starts),1)
      for(const id of ['history','invalid','checkpoint']){
        await setSave(sample[id])
        assert.match(await play(),/开始新游戏/)
        assert.match(await modeDetail(),/存档不兼容.*开始新游戏.*覆盖/)
        await page.keyboard.press('w')
        assert.equal(await view(),'title')
        if(id==='history'){
          page.once('dialog',dialog=>dialog.dismiss())
          await page.locator('#play').tap()
          assert.equal(await view(),'title')
          assert(!await opening.isVisible())
          assert.equal(await readSave(key),sample[id])
          assert.deepEqual(await page.evaluate(()=>writes),[])
          continue
        }
        page.once('dialog',dialog=>dialog.accept())
        await page.locator('#play').tap()
        assert(await opening.isVisible())
        assert.equal(await readSave(key),sample[id])
        assert.deepEqual(await page.evaluate(()=>writes),[])
        if(id==='invalid')await page.evaluate(k=>window.deny=k,key)
        if(mode===challenge&&id==='invalid'){
          for(let i=0;i<13;i++)await opening.locator('.advance').tap()
        }else await opening.locator('.skip').tap()
        assert(!await opening.isVisible())
        if(id==='invalid'){
          assert.equal(await view(),'title')
          assert(!/获得并装备/.test(await page.locator('#toast').textContent()))
          assert.match(await modeDetail(),/无法保存.*原档已保留/)
          assert.equal(await readSave(key),sample[id])
          assert.deepEqual(await page.evaluate(()=>writes),[['setItem',key]])
          await freeRoundTrip()
        }else{
          assert.equal(await view(),'walk')
          assert.deepEqual(JSON.parse(await readSave(key)).checkpoint,birth)
          await freeRoundTrip()
        }
        assert.equal(await readSave(key+'.backup'),'prior backup')
        assert.equal(await readSave(alternate),alternateSave)
      }
      console.log(mode,'Chromium 844×390: legacy notice, v8 handover, Continue, cancelled replacement, quota and read-only free camera passed.')
    }
    assert.deepEqual(errors,[])
    await page.close()
    const {checkBattleSaveNotice}=await import('./check-save-warning-browser.mjs')
    await checkBattleSaveNotice(browser,url,run,saveSlot)
  }finally{
    await browser?.close()
    await new Promise(ok=>server.close(ok))
  }
}
