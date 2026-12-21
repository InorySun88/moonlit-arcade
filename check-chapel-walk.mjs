// node check-chapel-walk.mjs [checkout] — run the same physical route on main and the rebuild.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import vm from 'node:vm'

const checkout=process.argv.slice(2).find(arg=>!arg.startsWith('--'))
const dist=checkout?pathToFileURL(resolve(checkout,'dist')+'/'):new URL('./dist/',import.meta.url)
const read=f=>readFileSync(new URL(f,dist),'utf8'),load=f=>import(new URL(f+'.js',dist))
function loadRules(root){
  const read=f=>readFileSync(new URL(f,root),'utf8')
  const box=vm.createContext({console,structuredClone})
  for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),box,{filename:src})
  globalThis.SoulGame=box.SoulGame
}
loadRules(dist)
// Exercise the chosen checkout's own scene builders, including pre-lazy-loading baselines.
const painters=new URL('../test-district-painters.mjs',dist)
if(existsSync(painters))await import(painters)
const T=await load('vendor/three')
const {createJourney,G,saveSlot}=await load('rpg'),{buildMap}=await load('area')
const {solidKit}=await load('geometry'),{lighting}=await load('light'),{buildCastle}=await load('castle')
const {fieldEvents}=await load('field'),{wallDirections}=await load('outer-wall-plan')
const world=JSON.parse(read('rules/world-map.json')),entry=JSON.parse(read('area.json'))
const kit=solidKit(JSON.parse(read('sculta.json')))
// Only the two HUD text lookups and textures are stubs.
const texture=new T.Texture(),tex=new Proxy({},{get:()=>texture})
const point=t=>({x:t.x,y:t.h,z:t.z})

// Both excursions start and finish in the nave. On main the west door
// is bolted from inside, so enter via the transept and upper aisle first.
const opening=[0,2],main=[50,7,98,20]
const west=[5,83,71,82,83,5,2],east=[51,87,97,7,2]
const previous=new Map(),memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
function campaign(mode,seed,cutFirst=mode==='challenge'){
  const challenge=mode==='challenge',key=saveSlot(mode)
  const run=()=>createJourney(world,buildMap(entry),storage,seed,mode)
  let j=run(),s=j.state,events,gift,time=0,metres=0,guards=0
  const fights={fixed:0,roaming:0},distance={},doors=[],towers=[]
  const proofDir=!challenge&&!cutFirst&&process.env.CHAPEL_PROOF
  const chests=[],claims=[],lords=[]
  const sweep=process.argv.includes('--sweep')
  const baseline=!j.area(2).chapel.mirrors
  function sample(tag,yaw=.53){
    if(!baseline||cutFirst!==challenge)return
    if(!previous.has(mode))previous.set(mode,new Map())
    j.save(p,yaw)
    previous.get(mode).set(tag,memory.get(key))
    snapshot('v4-'+tag,yaw)
  }
  // Optional local captures start from these saves at the actual interaction.
  function snapshot(tag,yaw=0){
    if(!proofDir)return
    j.save(p,yaw)
    mkdirSync(proofDir,{recursive:true})
    writeFileSync(resolve(proofDir,tag+'.json'),memory.get(key))
  }
  assert(!j.saved&&!memory.has(key))
  let p={...j.begin()}
  assert(memory.has(key)&&s.zone===0&&s.node===0)
  function mount(){
    const map=j.map,scene=new T.Scene()
    map.baseBlocks??=map.blocks.length
    map.blocks.length=map.baseBlocks
    delete globalThis.document
    buildCastle(scene,map,kit,lighting(scene,{}))
    globalThis.document={querySelector:()=>null}
    const start=scene.children.length
    events=fieldEvents(scene,j,kit,tex)
    gift=scene.children[start]
    events.update('walk',time,p,0)
    assert(map.blocks.length,'missing scenery collisions')
  }
  mount()
  const act=a=>{const r=j.dispatch(a);assert(r.ok,r.reason)}
  // Use earned equipment, upgrades and Oboro cards, as in check-chapter-run.
  function equip(){
    for(const slot of new Set(s.items.map(g=>g.slot))){
      const best=s.items.filter(g=>g.slot===slot&&!g.loan&&g.levelRequired<=s.lv&&(slot!=='weapon'||g.weaponType==='刀')).sort((a,b)=>G.gearScore(b)-G.gearScore(a))[0]
      if(best&&s.equipment[slot]!==best.uid)act({type:'equip',uid:best.uid})
    }
    const cards=[]
    for(const move of ['swallow','leap','thunder','combo','retreat','isshin','basic']){
      const id='katana_'+move,n=move==='basic'?20-cards.length:move==='retreat'?2:move==='isshin'?1:3
      cards.push(...Array(Math.min(n,s.souls.red[id]||0)).fill(id))
    }
    if(cards.length===20&&cards.join()!==s.loadouts.katana.join())act({type:'weaponDeck',family:'katana',cards})
  }
  function camp(){
    const r=j.interact()
    assert(r.rest&&s.hp===s.maxhp,j.prompt())
    for(const uid of Object.values(s.equipment))if(uid)while(j.dispatch({type:'upgrade',uid}).ok){}
    return r
  }
  function fight(){
    const b=s.battle,roaming=b.encounterContext?.roaming
    if(!roaming&&s.zone===2&&s.node===50){
      assert.equal(guards,0)
      assert.equal(j.map.chapel.devices.find(d=>d.id===82).open,cutFirst)
      sample('battle')
      guards=b.enemies.length
      assert.equal(guards,cutFirst?1:2)
    }
    fights[roaming?'roaming':'fixed']++
    for(let turns=0;s.battle&&turns<150;turns++)act({type:'auto'})
    assert.equal(j.receipt?.outcome,'win',s.zone+'/'+s.node+' '+b.name)
    j.leave();j.enter(p,0);equip()
    events.update('walk',time,p,0)
  }
  const blocks=(x,z,from)=>events.blocks(x,z,from)||j.guardBoundary(x,z,from)
  function walk({x,z}){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
    if(d<1e-6)return
    // Same horizontal metres as game.js, excluding crossings and load points.
    const n=Math.ceil(d*30/1.69)
    for(let i=0;i<n;i++){
      const a=p.x,b=p.z
      j.map.walk(p,dx/n,dz/n,.29,blocks)
      const moved=Math.hypot(p.x-a,p.z-b)
      metres+=moved;time+=d/n/1.69
      const arrival=j.enter(p,0),risk=j.walkRisk(p,0,moved)
      assert(arrival?.ok!==false,arrival?.reason)
      assert(risk?.ok!==false,risk?.reason)
      // When comparing a historical checkout, its old scripted guard still uses investigation.
      if(baseline&&arrival&&s.zone===2&&s.node===50&&j.prompt()==='调查')assert(j.interact().ok)
      if(j.guardPost)j.fieldContact(p,0,time)
      events.update(s.battle?'duel':'walk',time,p,0)
      if(s.battle)fight()
      if(arrival&&s.safe&&/祈祷|休息并存档/.test(j.prompt()))camp()
    }
    assert(Math.hypot(p.x-x,p.z-z)<.01,'blocked '+s.zone+'/'+s.node+' at '+[p.x,p.z]+' heading for '+[x,z])
  }
  function reach(t){
    const m=j.map,w=wallDirections(m,t)
    if(process.env.TRACE)console.error(mode,s.zone,s.node,'→',t.id,t.cell,'HP',s.hp,s.maxhp,'Lv',s.lv)
    let here=m.at(p.x,p.z,p.y)
    assert(w.has(here),'no route to '+t.zone.name)
    walk(here)
    while(here!==t){
      const next=w.get(here).to
      assert.notEqual(here.transfer?.to,next,'use an interaction to cross a mirror or ladder')
      if(here.drop===next){
        assert.equal(j.interact().drop,next)
        p=point(next)
        assert(j.enter(p,0).ok)
        events.update('walk',time,p,0)
      }else walk(next)
      here=next
      assert(m.at(p.x,p.z,p.y)===here,'wrong layer '+here.id)
    }
  }
  function through(to){
    const gate=j.passage(),from=s.zone
    assert(gate?.cell===j.map.at(p.x,p.z,p.y)&&gate.to===to,'missing door to '+to)
    const back=j.area(to).ports.find(g=>g.to===from&&g.room===gate.dest&&g.dest===gate.room)
    assert(back)
    p=point(back.cell)
    assert(j.travel(to,p,back.yaw+Math.PI).ok)
    assert(j.passage()===back&&s.zone===to)
    doors.push([from,gate.room,to,back.room])
    mount()
  }
  const zone=id=>j.map.zones.get(id)
  equip()
  if(challenge){
    reach(zone(1).cells[0])
    for(const [id,n] of [[2,1],[2,2],[13,1],[12,1]]){
      reach(zone(id).cells.find(t=>t.cell===n))
      assert(j.interact().loot.items.length)
      equip()
    }
  }
  const {winch,breach,outer}=j.map.curtain
  if(winch){
    reach(winch.trigger);assert(j.interact().cut&&winch.open)
    reach(outer.back);assert(j.interact().talk==='gate'&&j.finishBarracks('gate'))
    reach(breach.trigger);assert(j.interact().talk==='breach'&&j.finishBarracks('breach'))
  }
  if(challenge){
    for(const seal of [j.map.curtain.royal,j.map.curtain.outer]){
      reach(seal.trigger);assert(j.interact().cut&&seal.open)
    }
  }
  const {clock}=j.map.curtain
  reach(clock.trigger);assert(j.interact().cut&&clock.open)
  reach(zone(33).cells[0])
  const {gate}=j.map.curtain,{z}=zone(43).focus
  walk({x:0,z:z+7.6})
  assert(events.blocks(0,z+2.87,p),'living Feiyue')
  assert(!s.bosses['0:43']&&!s.chapterOneCleared)
  walk({x:-2.34,z:z+5.37});walk({x:-2.34,z:z+.37});walk({x:0,z:z-1.97})
  walk(gate.trigger)
  assert(!s.bosses['0:43']&&!gate.open)
  if(challenge){
    assert.match(j.prompt(),/绯月/)
    assert(!j.interact().ok&&!j.passage()&&!gate.open)
    walk({x:0,z:z-1.97})
    assert(j.interact().ok&&s.battle.roomBossId==='lord_0')
    fight()
    assert(s.bosses['0:43']&&s.chapterOneCleared&&!events.blocks(0,z+2.87,p))
    if(j.offer){
      // Bring the seals from 2/1 and 12/1 to Fujino before opening the greatsword vault.
      reach(j.map.curtain.tree.trigger);assert(j.interact().cut)
      reach(outer.back)
      assert(j.offer('fujino',0).ok&&j.offer('fujino',1).ok)
      reach(gate.trigger)
    }else walk(gate.trigger)
  }
  assert(j.interact().ok&&gate.open)
  distance.wall=metres
  through(1)
  const focus=zone(44).focus
  reach(zone(44).cells.find(t=>Math.hypot(t.x-focus.x,t.z-focus.z-7.6)<.01))
  assert(events.blocks(0,focus.z+.64,p),'living Avenue lord')
  walk({x:-2.5,z:focus.z+3});walk({x:-2.5,z:focus.z-2});walk({x:0,z:focus.z-7.6})
  reach(j.map.ports.find(g=>g.to===2).cell)
  distance.avenue=metres-distance.wall
  sample('ordinary')
  snapshot('avenue')
  through(2)
  snapshot('entry')
  function via(ids){
    const before=metres
    for(const id of ids){
      const g=j.map.chapel.devices.find(d=>d.id===id)
      reach(g?.trigger||j.map.ports.find(port=>port.room===id)?.cell||zone(id).center)
      assert.equal(s.node,id)
      if(j.map.chapel.mirrors&&[7,20,24,66,71,87,98,104].includes(id))snapshot('room-'+id,j.map.survey.views[id][0])
      if(id===71)sample('rain')
      if(id===82)sample('rope')
      if(g&&!g.open){
        const {cell,other}=g.edge
        const near=cell.id===id?cell:other
        const far=near===cell?other:cell
        if(j.map.chapel.mirrors){
          assert.equal(g.trigger,near)
          const blocked=point(far)
          j.map.walk(blocked,near.x-far.x,near.z-far.z,.29)
          assert(j.map.at(blocked.x,blocked.z,blocked.y)===far,g.name)
        }
        snapshot('gate-'+id,j.map.survey.views[id][0])
        assert(j.interact().cut&&g.open,g.name)
        reach(near);walk(far)
        assert(j.map.at(p.x,p.z,p.y)===far,g.name)
      }
    }
    return metres-before
  }
  // If the rope goes first, return to the same nave tile before timing the main path.
  const approach=via(opening)
  if(cutFirst){
    distance.west=via(west)
    // In both builds, take the same rest at the entrance between segments.
    distance.rest=via([0,2])
  }
  assert.equal(s.node,2)
  distance.main=approach+via(main)
  assert.equal(guards,cutFirst?1:2)
  through(3);sample('archive');through(2)
  distance.return=via([1])
  assert.equal(j.passage()?.to,1)
  via(opening)
  if(!cutFirst)distance.west=via(west)
  assert.equal(s.node,2)
  distance.east=via(east)
  assert.equal(s.node,2)
  via([0])
  j.save(p,0)
  const prayer=camp()
  snapshot('prayer')
  // Original 04 only has a generic rest point. New shrines should grant prayer.
  if(j.map.chapel.mirrors)assert(prayer.prayer)
  else{
    assert.equal(j.prompt(),'休息并存档')
    sample('prayer',0)
  }
  const saved=JSON.parse(memory.get(key))
  assert.deepEqual(saved.checkpoint,{...p,yaw:0})
  assert.equal(saved.state.checkpoint.zone,2)
  assert.equal(saved.state.checkpoint.node,0)
  const old=s.roomExploration.chapel
  j=run();s=j.state
  assert(j.saved&&!j.error&&s.zone===2&&s.node===0)
  assert.equal(s.roomExploration.chapel,old)
  assert.equal(s.checkpoint.roomExploration.chapel,old)
  assert.equal(s.hp,saved.state.hp)
  assert.equal(s.lv,saved.state.lv)
  assert(j.map.chapel.devices.find(d=>d.id===82).open)
  assert.deepEqual(j.begin(),{...p,yaw:0})
  j.enter(p,0);mount()
  // Only scripted thresholds, never atlas travel. Follow both gallery
  // mirrors now and the Keep and Clock Tower lifts on the return visit.
  function cross(tile,end){
    reach(tile)
    if(tile===j.map.chapelPost?.returnCell)snapshot('high-'+j.map.chapelPost.base,Math.PI)
    const port=j.passage()
    assert(port?.end===end,'at '+s.zone+'/'+tile.id+' '+j.prompt())
    const from=s.zone
    p=point(end)
    const r=j.travel(port.to,p,port.yaw)
    assert(r.ok,r.reason)
    assert.equal(s.node,end.id)
    doors.push([from,tile.id,s.zone,end.id])
    if(s.zone!==from)mount()
    else events.update('walk',time,p,0)
  }
  function climb(from,to){
    reach(from)
    const r=j.interact()
    assert.equal(r.ladder,to)
    p=point(to)
    assert(j.enter(p,0).ok)
    assert.equal(s.node,to.id)
    events.update('walk',time,p,0)
  }
  function pass(to){
    const door=j.map.ports.find(g=>g.to===to)
    reach(door.cell)
    if(!j.passage()&&/放下.*升降梯/.test(j.prompt()))assert(j.interact().cut)
    through(to)
  }
  function collect(id){
    const z=zone(id)
    for(const tile of z.cells){
      if(!tile.chapelStand&&!j.room(id,2).events.some(e=>e.type==='chest'&&e.cell===tile.cell))continue
      reach(tile)
      assert.equal(j.prompt(),'开启宝箱',z.name)
      events.update('walk',time,p,0)
      assert(gift.visible,z.name)
      if(tile.chapelStand){
        const {x,y,z}=tile.chapelStand
        assert.deepEqual(gift.position.toArray(),[x,y,z])
        assert(j.map.at(x,z,tile.h)===tile)
        snapshot('chest-'+id)
      }
      chests.push(tile)
      for(let i=0;i<2&&j.prompt()==='开启宝箱';i++){
        const r=j.interact()
        assert(r.ok,r.reason)
        // Pre-statue checkouts also exposed the old altar under the 3/9 chest.
        if(r.event?.kind!=='altar')claims.push(id)
      }
      events.update('walk',time+=.2,p,0)
      events.update('walk',time+=2,p,0)
      assert(!gift.visible,z.name)
      assert.notEqual(j.prompt(),'开启宝箱')
      equip()
    }
  }
  function readNote(id){
    reach(zone(id).center)
    const note=j.interact()
    assert(note.event?.kind==='inscription'&&note.loot.gold>0&&!j.interact().ok,zone(id).name)
  }
  if(j.map.chapel.mirrors){
    assert.equal(s.worldState.receipts.wing_2_49.status,'done')
    via([94,110,99,109])
    const lord=zone(44).center
    const south=lord.links.find(({to})=>to.j===lord.j-1).to
    reach(south)
    snapshot('lord')
    assert(!s.bosses['2:44']&&!j.bossReason())
    assert(events.blocks(lord.x+.43,lord.z+.64,p),'living chapel lord')
    const test={...p}
    j.map.walk(test,0,lord.z-test.z,.29,blocks)
    assert(Math.hypot(test.x-lord.x-.43,test.z-lord.z-.64)>=2.24)
    via([98])
    assert(!events.blocks(lord.x+.43,lord.z+.64,p),'lord on lower floor')
    readNote(41)
    for(const id of [65,53,108,91,14,48,3,4,59])collect(id)
    readNote(31)
    via([24,66,104])
    for(const g of j.map.chapel.mirrors){
      const {foot,trigger}=g.ladder
      collect(foot.id)
      snapshot('foot-'+g.base,Math.PI)
      assert.match(j.prompt(),/查看悬梯/)
      assert(!j.interact().ok&&!g.ladder.open)
      assert.match(j.travelReason(2,trigger),/悬梯/)
      assert.match(j.travelReason(2,g.high),/悬梯/)
      cross(g.origin,g.landing)
      reach(g.lock)
      snapshot('locked-'+g.base)
      assert.match(j.prompt(),/查看南扉/)
      assert(!j.passage()&&!j.interact().ok&&!g.open)
      const later=j.area(g.area).chapelPost
      assert(j.travelReason(g.area,later.trigger))
      for(const delta of [4,9])collect(g.base+delta)
      if(sweep)via([g.base+8])
      reach(zone(g.base+5).center)
      assert(camp().prayer)
      readNote(g.base+6)
      cross(g.landing,g.origin)
    }
    pass(3);pass(4);pass(7)
    for(const id of [11,10]){
      const upper=id===11?7:8
      if(id===10){pass(6);pass(8)}
      pass(id)
      const g=j.map.chapelPost
      reach(g.trigger)
      assert(!g.open&&!j.passage())
      snapshot('bolt-'+g.base,Math.PI)
      assert(j.interact().cut&&g.open)
      cross(g.trigger,g.lock)
      cross(g.lock,g.trigger)
      cross(g.returnCell,g.high)
      reach(g.ladder.trigger)
      snapshot('ladder-'+g.base,0)
      assert(!g.ladder.open&&j.interact().cut&&g.ladder.open)
      climb(g.ladder.trigger,g.ladder.foot)
      climb(g.ladder.foot,g.ladder.trigger)
      cross(g.high,g.returnCell)
      reach(g.trigger)
      cross(g.trigger,g.lock)
      cross(g.landing,g.origin)
      cross(g.origin,g.landing)
      cross(g.lock,g.trigger)
      towers.push(g.name)
      pass(upper)
    }
    for(const to of [6,7,4,3,2])pass(to)
    if(sweep){
      // Finish the remaining circuits only after recording comparable splits.
      function trial(id,locked){
        const paths=wallDirections(j.map,j.map.at(p.x,p.z,p.y))
        const nearest=zone(id).cells.reduce((a,b)=>paths.get(a).metres<paths.get(b).metres?a:b)
        reach(nearest)
        assert.equal(s.node,id)
        if(locked){
          assert.match(j.bossReason(),locked)
          assert(!j.interact().ok&&!s.battle)
          return
        }
        assert.equal(j.bossReason(),'')
        assert(j.interact().ok&&s.battle)
        fight()
        lords.push(id)
      }
      via([109,58,40])
      trial(44)
      assert(s.bosses['2:44'])
      via([100,96,95,28,86,11,10,9,73,84,18,80,107,106,105,23])
      trial(45,challenge?null:/月影钥匙/)
      via([89])
      trial(46,challenge?null:/深渊刻印/)
      via([36,38,61])
      trial(47,challenge?null:/深渊刻印/)
      assert.deepEqual([...j.map.zones.keys()].filter(id=>!s.visited['2:'+id]),[])
    }
    via([0])
    camp();j.save(p,0)
    j=run();s=j.state
    assert(j.saved&&!j.error)
    assert.deepEqual(j.begin(),{...p,yaw:0})
    j.enter(p,0);mount()
    for(const g of j.map.chapel.mirrors){
      assert(g.open&&g.ladder.open&&j.area(g.area).chapelPost.open)
      assert(s.visited['2:'+g.lock.id])
    }
    assert.deepEqual([chests.length,claims.length,chests.filter(t=>t.chapelStand).length],[18,20,14])
    assert.equal(claims.filter(id=>id===3).length,1)
    for(const t of chests){
      const record=s.roomExploration.rooms['2:'+t.id]
      for(const e of j.room(t.id,2).events)if(e.cell===t.cell&&e.type==='chest')
        assert.equal(s.worldState.receipts[e.id].status,'done')
      if(t.chapelStand&&j.room(t.id,2).defaultEvents)assert(record.rewardClaimed,t.zone.name)
    }
    for(const id of [31,41,123,133])assert(s.roomExploration.rooms['2:'+id].rewardClaimed)
    assert(j.map.chapel.devices.every(g=>g.open))
    assert.equal(s.roomExploration.chapel,1|4|32|128|256|512|1024)
    assert(j.area(9).vintage.mirrors.every(g=>!g.open&&!g.ladder.open))
  }else if(sweep){
    // Check a second pre-remodel slot with a shared checkpoint and a
    // group of three adjacent scripted rewards, then save outside 04.
    via([54]);camp()
    via([52]);sample('checkpoint')
    collect(4)
    via([0]);camp()
    collect(48)
  }
  via([1]);through(1)
  if(sweep)sample('loot')
  assert.equal(!!s.bosses['0:43'],challenge)
  assert(fights.roaming>0&&!s.metrics.deaths)
  for(const k in distance)distance[k]=+distance[k].toFixed(2)
  console.log(JSON.stringify({mode,seed,feiyue:challenge?'locked then won':'bypassed',
    cutFirst,guards,fights,doors,towers,lords,chapelRooms:Object.keys(s.visited).filter(k=>k.startsWith('2:')).length,rewardCells:chests.length,claims:claims.length,prayer:!!prayer.prayer,distance,metres:+metres.toFixed(2)}))
}
campaign('all-cards',782347)
const first=memory.get(saveSlot('all-cards'))
campaign('challenge',1923654)
assert(memory.get(saveSlot('all-cards'))===first,'challenge overwrote the full deck save')
if(process.argv.includes('--reverse')){
  memory.clear()
  campaign('all-cards',782347,true)
  campaign('challenge',1923654,false)
}

// Read native main v4 files, including an active guard fight and a
// checkpoint whose old floor has gone. Never use a map jump to make a save.
if(previous.size){
  loadRules(new URL('./dist/',import.meta.url))
  const {createJourney:upgrade,G:live}=await import('./dist/rpg.js')
  const {buildMap:build}=await import('./dist/area.js')
  for(const [mode,slots] of previous){
    const key=saveSlot(mode),backup=key+'.backup'
    const other=saveSlot(mode==='challenge'?'all-cards':'challenge')
    const run=(store=storage)=>upgrade(world,build(entry),store,1,mode)
    const legacy=key.replace('.v4','.v3')
    memory.set(legacy,slots.get('ordinary'))
    memory.set(legacy+'.backup','legacy backup')
    memory.set('eclipse.moonlit.camera.distance','2.5')
    const preserved=new Map([...memory].filter(([k])=>k!==key&&k!==backup))
    assert(preserved.has(other))
    for(const [tag,raw] of slots){
      memory.delete(backup)
      memory.set(key,raw)
      const old=JSON.parse(raw)
      assert.equal(old.wallRevision,2)
      assert.equal(old.chapelRevision,undefined)
      const j=run()
      // These old floors no longer exist, including one checkpoint whose
      // live location is intact. Do not move either pose or create a backup.
      if(['rain','rope','checkpoint'].includes(tag)){
        assert(j.incompatible&&!j.saved&&j.awakening&&!j.blocked,tag)
        j.begin();j.save()
        assert(!j.active&&!memory.has(backup))
        assert.equal(memory.get(key),raw)
        console.log(JSON.stringify({mode,refused:tag}))
        continue
      }
      assert(j.saved&&!j.error&&!j.awakening&&!j.incompatible&&!j.active,tag)
      assert.equal(memory.get(key),raw,'changed at title')
      const pos=j.begin(),saved=JSON.parse(memory.get(key))
      assert.equal(saved.wallRevision,3)
      assert.equal(saved.chapelRevision,1)
      assert.equal(memory.get(backup),tag==='ordinary'?undefined:raw)
      for(const [a,b,from,to] of [[old.state,saved.state,old.place,pos],
        [old.state.checkpoint,saved.state.checkpoint,old.checkpoint,saved.checkpoint]]){
        for(const k of ['zone','node','storySaveVersion','campaignMode','lv','xp','gold','hp','items','loadouts',
          'relics','equipment','souls','bosses','cleared','roomWins','bestiary','materials','fragments','visited'])
          assert.deepEqual(b[k],a[k],mode+' '+tag+' '+k)
        assert.deepEqual(b.worldState.receipts,a.worldState.receipts)
        assert.equal(b.roomExploration.chapel,a.roomExploration.chapel)
        assert.equal(b.roomExploration.cellarRevision,4)
        assert.deepEqual(to,from)
        const m=j.area(b.zone),t=m.at(to.x,to.z,to.y)
        assert(t?.id===b.node&&m.clear(to.x,to.z,.29,0,to.y),tag+' '+b.node)
      }
      if(tag==='battle'){
        assert.deepEqual(saved.state.battle,old.state.battle)
        assert.equal(saved.state.battle.explorationPoint.position,j.area(2).zones.get(50).center.cell)
      }
      if(tag==='loot'){
        for(const state of [j.state,j.state.checkpoint]){
          const row=state.roomExploration.rooms['2:4']
          assert(row.rewardClaimed&&!live.exploration.hasUnopenedChest(state,j.room(4,2),2))
          for(const e of j.room(4,2).events){
            assert.equal(state.worldState.receipts[e.id].status,'done')
            assert(row.visited[e.cell])
          }
        }
      }
      const restored=run()
      assert(restored.saved&&!restored.error)
      assert.deepEqual(restored.begin(),pos)
      assert.deepEqual(new Map([...memory].filter(([k])=>k!==key&&k!==backup)),preserved)
      console.log(JSON.stringify({mode,continued:tag,zone:saved.state.zone,node:saved.state.node,
        from:old.place,to:pos,checkpointNode:saved.state.checkpoint.node,
        previousCheckpoint:old.checkpoint,checkpoint:saved.checkpoint}))
    }
    // A full store, an intervening save in a second tab or an existing
    // backup must not let the first write destroy the only original.
    const raw=slots.get('prayer'),newer=slots.get('archive')
    memory.set(key,raw);memory.delete(backup)
    const full=run({...storage,setItem(k,v){
      if(k===backup)throw Error('quota')
      storage.setItem(k,v)
    }})
    full.begin()
    assert(full.error&&!full.active&&memory.get(key)===raw&&!memory.has(backup))
    const writes=[]
    const denied=run({...storage,setItem(k,v){
      writes.push(k)
      if(k===key)throw Error('quota')
      storage.setItem(k,v)
    }})
    denied.begin();denied.save()
    assert(denied.error&&!denied.active)
    assert.deepEqual(writes,[backup,key])
    assert.equal(memory.get(key),raw)
    assert.equal(memory.get(backup),raw)
    memory.delete(backup)
    const stale=run()
    memory.set(key,newer)
    stale.begin()
    assert(stale.error&&memory.get(key)===newer&&!memory.has(backup))
    memory.set(backup,raw)
    const resumed=run()
    resumed.begin()
    assert(!resumed.error&&memory.get(backup)===raw)
    assert.equal(JSON.parse(memory.get(key)).chapelRevision,1)
    assert.deepEqual(new Map([...memory].filter(([k])=>k!==key&&k!==backup)),preserved)
    // An unknown room or future map revision must never replace the slot,
    // even if a caller tries to start or flush while recovery is blocked.
    for(const change of [v=>v.state.node=777,v=>v.chapelRevision=9]){
      const data=JSON.parse(raw)
      change(data);memory.set(key,JSON.stringify(data))
      const before=new Map(memory),j=run()
      assert(j.incompatible&&!j.saved&&!j.blocked)
      j.begin();j.save()
      assert(!j.active)
      assert.deepEqual(memory,before)
    }
  }
}
