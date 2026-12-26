// node check-cellar-journey.mjs [worktree] [challenge|all-cards]
// Run against an independent checkout without touching its saves. WEBGL=1 also
// replays the walk through the real browser controls (requires Playwright).
// WEBGL=core stops at the same two exits as main, before the new side trips.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import vm from 'node:vm'

const dist=process.argv[2]?pathToFileURL(resolve(process.argv[2],'dist')+'/'):new URL('./dist/',import.meta.url)
const read=f=>readFileSync(new URL(f,dist),'utf8'),json=f=>JSON.parse(read(f)),load=f=>import(new URL(f+'.js',dist))
const box=vm.createContext({console,structuredClone})
for(const [,file] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(file),box,{filename:file})
globalThis.SoulGame=box.SoulGame
// The synchronous test scene uses the builders from the selected checkout.
// Older baselines imported them directly. Browser walks always use real doors.
const painters=new URL('../test-district-painters.mjs',dist)
if(existsSync(painters))await import(painters)
const T=await load('vendor/three'),{G,createJourney}=await load('rpg'),{fieldEvents}=await load('field')
const {cellarDirections}=await load('cellar-floor')
const bladeRank=existsSync(new URL('friendships.js',dist))?
  1+(await load('friendships')).covenants.fujino.ranks.findIndex(r=>r.family==='greatsword'):0
const {buildMap,span}=await load('area'),{wallDirections,birth,crossed}=await load('outer-wall-plan')
const {buildCastle}=await load('castle'),{solidKit}=await load('geometry'),{lighting,atmosphere}=await load('light'),{liftCar}=await load('lift')
// Only the HUD and texture pixels are omitted. Use the game's own mount, as in bench-district-release.
globalThis.document={querySelector:()=>null}
const texture=new T.Texture(),tex=new Proxy({},{get:()=>texture}),kit=solidKit(json('sculta.json'))
const game=read('game.js'),start=game.indexOf('  function mount(area){'),end=game.indexOf('\n  const roster=',start)
assert(start>=0&&end>start)
const makeMount=new Function('buildCastle','atmosphere','liftCar','camera','body','layer','kit','lights','U','shared','world',
  'let map,lift,customDistance=true;\n'+game.slice(start,end)+'\nreturn mount')
const point=t=>({x:t.x,y:t.h,z:t.z})
const round=n=>+n.toFixed(2)
const commonOnly=process.env.WEBGL==='core'
const replay=commonOnly||process.env.WEBGL==='1'?(await import('./check-cellar-webgl.mjs')).replay:null
function journey(mode,posternOnly=false){
  const tape=replay?[]:null
  const challenge=mode==='challenge',seed=1609467
  const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
  const open=()=>createJourney(json('rules/world-map.json'),buildMap(json('area.json')),storage,seed,mode)
  const scene=new T.Scene(),layer=new T.Group(),actors=new T.Group(),lights=lighting(scene,{})
  const shared=new Set([...Object.values(kit),...Object.values(lights.surfaces).flat()])
  scene.add(layer,actors)
  const mount=makeMount(buildCastle,atmosphere,liftCar,new T.PerspectiveCamera(),{dataset:{}},layer,kit,lights,lights.U,shared,{})
  const passages=[],legs=[],refusals=[],disposals=[],wins={fixed:0,roaming:0,lord:0}
  let j=open(),s=j.state,p={...j.begin()},field=fieldEvents(actors,j,kit,tex)
  let time=0,metres=0,planar=0,frames=0,rests=0,guardFights=0
  const centres=new Set(),vaults=new Set()
  const wall=()=>j.area(0).curtain,north=()=>j.area(9).vintage,here=()=>j.map.at(p.x,p.z,p.y)
  const check=r=>{assert(r?.ok,r?.reason);return r}
  const act=a=>check(j.dispatch(a))
  function mountArea(){
    const old=[...layer.children]
    const pending=new Set()
    layer.traverse(o=>{
      if(o.isInstancedMesh)pending.add(o)
      for(const obj of [o.geometry,o.material])if(obj&&!shared.has(obj))pending.add(obj)
    })
    const count=pending.size
    for(const obj of pending)obj.addEventListener('dispose',()=>pending.delete(obj))
    mount(j.map)
    assert(j.map.blocks.length&&layer.children.length)
    if(old.length){
      assert(old.every(o=>!o.parent)&&count>0&&!pending.size,'district not released')
      disposals.push(count)
    }
    field.update('walk',time,p,0)
  }
  // Equip legal drops and use only owned cards. No direct changes to state or encounters.
  function pack(){
    for(const slot of Object.keys(G.SLOT_NAMES)){
      const best=s.items.filter(g=>g.slot===slot&&!g.loan&&g.levelRequired<=s.lv&&(slot!=='weapon'||g.weaponType==='刀'))
        .sort((a,b)=>G.gearScore(b)-G.gearScore(a))[0]
      if(best&&s.equipment[slot]!==best.uid)act({type:'equip',uid:best.uid})
    }
    const cards=[]
    for(const k of ['swallow','leap','thunder','combo','retreat','isshin','basic']){
      const id='katana_'+k,n=k==='basic'?20-cards.length:k==='isshin'?1:k==='retreat'?2:3
      cards.push(...Array(Math.min(n,s.souls.red[id]||0)).fill(id))
    }
    if(cards.length===20&&cards.join()!==s.loadouts.katana.join())act({type:'weaponDeck',family:'katana',cards})
  }
  function fight(){
    const b=s.battle,kind=b.roomBossId?'lord':b.encounterContext?.roaming?'roaming':'fixed'
    for(let t=0;s.battle&&t<150;t++)act({type:'auto'})
    assert.equal(j.receipt?.outcome,'win',JSON.stringify({mode,zone:s.zone,room:s.node,kind,wins,lv:s.lv,hp:s.hp,monster:b.monsterId}))
    assert(++wins[kind]<360,'repeated encounter without progress')
    j.leave()
    check(j.enter(p,0))
    pack()
  }
  const blocksStep=(x,z,from)=>field.blocks(x,z,from)||j.guardBoundary?.(x,z,from)
  function walk(x,z,bump=false){
    if(bump||Math.hypot(x-p.x,z-p.z)>.0001)tape?.push([bump?'bump':'walk',x,z,s.zone])
    const dx=x-p.x,dz=z-p.z,n=Math.ceil(Math.hypot(dx,dz)/(1.69/30)),dt=Math.hypot(dx,dz)/n/1.69
    for(let i=0;i<n;i++){
      const old={...p}
      j.map.walk(p,dx/n,dz/n,.29,blocksStep)
      const d=Math.hypot(p.x-old.x,p.z-old.z)
      if(bump&&d<1e-8){
        assert(field.blocks(p.x+dx/n,p.z+dz/n,p),'carpet blocked by scenery')
        return
      }
      planar+=d;metres+=Math.hypot(d,p.y-old.y);time+=dt;frames++
      const arrived=j.enter(p,0)
      if(arrived)check(arrived)
      if(!s.battle){
        const risk=j.walkRisk(p,0,d)
        if(risk)check(risk)
      }
      if(j.guardPost&&!s.battle){
        const contact=j.fieldContact(p,0,time)
        if(contact?.alert)assert(j.guardAlerted&&!s.battle)
        else if(contact){check(contact);guardFights++}
      }
      j.barrage?.(p,dt)
      field.update(s.battle?'duel':'walk',time,p,0)
      if(s.battle)fight()
      if(arrived&&s.safe&&/祈祷|休息并存档/.test(j.prompt())){
        // The first movement enters the spawn tile before leaving the shrine.
        if(tape?.length===1)tape.unshift(['rest',s.zone,s.node])
        else tape?.push(['rest',s.zone,s.node])
        const rest=j.interact()
        assert(rest.rest)
        if(j.map.vintage?.home)assert(rest.prayer&&Math.abs(rest.prayer.x+2.1-here().x)<.01)
        rests++
        for(const uid of Object.values(s.equipment))if(uid)while(j.dispatch({type:'upgrade',uid}).ok){}
        while(s.potions<8&&j.dispatch({type:'buy',what:'potion'}).ok){}
      }
    }
    if(j.map.vintage&&here()===here().zone.center&&Math.hypot(p.x-here().x,p.z-here().z)<.01)centres.add(s.node)
    assert(!bump,'walked through living lord')
    assert(Math.hypot(p.x-x,p.z-z)<.01,'blocked '+JSON.stringify({mode,zone:s.zone,node:s.node,p,x,z}))
  }
  function reach(t){
    const way=j.map.vintage?cellarDirections(t,false):wallDirections(j.map,t)
    let a=here()
    assert(way.has(a),'no route to '+t.zone.name)
    walk(a.x,a.z)
    while(a!==t){
      const prev=a
      a=way.get(a).to
      assert(prev.mirror?.end!==a&&(!a.ladder||prev.ladder!==a.ladder),'non-walking link to '+a.zone.name)
      if(prev.drop===a){
        assert.equal(j.interact().drop,a)
        tape?.push(['drop',s.zone,s.node,a.id])
        p=point(a)
        check(j.enter(p,0))
        assert(s.safe&&j.interact().rest)
        tape?.push(['rest',s.zone,s.node])
        rests++
      }else walk(a.x,a.z)
      assert(here()===a,'wrong floor at '+a.zone.name)
    }
  }
  function interact(){
    const r=j.interact()
    tape?.push(['interact',s.zone,s.node,r.ok,r.ladder?.id,r.loot?.items?.[0]?.templateId])
    return r
  }
  function through(room,to){
    const a=j.passage()
    assert(a&&a.room===room&&a.to===to&&a.cell===here(),'closed '+s.zone+'/'+room)
    const b=j.area(to).ports.find(q=>q.to===s.zone&&q.room===a.dest&&q.dest===room)
    tape?.push(['pass',s.zone,s.node,to,b.room])
    const landing=point(b.cell)
    check(j.travel(to,landing,b.yaw+Math.PI))
    p=landing
    mountArea()
    assert(s.zone===to&&j.passage()===b)
    passages.push([room,to,b.room])
  }
  function operate(g){
    assert(!g.open&&here()===g.trigger)
    assert(check(interact()).cut&&g.open,g.name)
  }
  function denied(g,reason){
    assert(here()===g.trigger)
    const result=interact()
    assert(!result.ok&&!g.open&&!j.passage())
    assert.match(result.reason,reason)
    refusals.push(result.reason)
  }
  function leg(label,...targets){
    assert.equal(s.zone,9)
    const d=metres,h=planar
    for(const t of targets)reach(t)
    legs.push({label,metres:round(metres-d),horizontal:round(planar-h)})
  }
  function reload(){
    tape?.push(['save',s.zone,s.node])
    const status=()=>[s.roomExploration.cellar,north().home?.open,s.zone,s.node,s.lv,s.hp,s.items.length,s.bosses['0:43'],s.roomExploration.outerWall,
      ...[...wall().devices,...north().devices,...north().mirrors||[],...north().ladders||[]].map(g=>g.open)]
    const before=status()
    j.save(p,0);assert(!j.error)
    j=open();s=j.state
    assert(j.saved&&!j.error)
    const saved=j.begin()
    assert.deepEqual(status(),before)
    assert(Math.hypot(saved.x-p.x,saved.y-p.y,saved.z-p.z)<.001)
    p={...saved}
    check(j.enter(p,0))
    actors.clear()
    field=fieldEvents(actors,j,kit,tex)
    mountArea()
  }

  function mirror(t){
    const gate=j.passage(),old=j.map
    assert(gate?.end===t,'no mirror or rear passage at '+s.zone+'/'+s.node)
    tape?.push(['pass',s.zone,s.node,gate.to,t.id])
    check(j.travel(gate.to,point(t),gate.yaw))
    p=point(t)
    if(old!==j.map)mountArea()
    else field.update('walk',time,p,gate.yaw)
    assert(here()===t)
    if(s.battle)fight()
  }
  function climb(t){
    assert(check(interact()).ladder===t)
    p=point(t)
    check(j.enter(p,0))
    field.update('walk',time,p,0)
    assert(here()===t)
    reach(t)
  }
  function visit(id){
    const z=room(id)
    reach(z.center)
    if(!z.vault||vaults.has(id))return
    assert.equal(j.prompt(),'开启宝箱',z.name)
    const item=check(interact()).loot.items[0]
    assert.equal(item?.templateId,z.vault,z.name)
    assert(j.record().rewardClaimed&&j.prompt()!=='开启宝箱')
    vaults.add(id);pack()
  }
  function link(g){
    const {cell,other,x,z,h}=g.edge,b=g.trigger===cell?other:cell
    reach(g.trigger)
    assert(!j.map.clear(x,z,.29,0,h))
    operate(g)
    assert(j.map.clear(x,z,.29,0,h))
    for(const t of [b,g.trigger,b])walk(t.x,t.z)
    visit(b.id)
    assert(s.safe&&j.prompt().includes('祈祷'))
  }
  function extras(){
    through(527,9)
    visit(101)
    const lordProgress=()=>JSON.stringify([s.bosses,s.trials,s.bossCopies,s.relics.filter(k=>k!=='深渊刻印')])
    const contracts=lordProgress()
    const boss=room(109),f=boss.focus,body={x:f.x+.43,z:f.z+.64}
    reach(boss.cells.find(t=>t.i===-3&&t.j===3))
    walk(p.x,body.z);walk(body.x,body.z,true)
    assert.equal(j.bossReason(),'')
    check(interact())
    assert.equal(s.battle.roomBossId,'secret_9_0')
    fight()
    assert(s.bestiary.secret_9_0.kills&&s.relics.includes('深渊刻印')&&s.grayUnlockedSlots>=2)
    assert.equal(lordProgress(),contracts)
    field.update('walk',time,p,0)
    assert(!field.blocks(body.x,body.z,p))
    walk(body.x,body.z)
    visit(109);visit(111)
    for(const i of [0,1]){
      const g=north().mirrors[i]
      visit(g.ladder.foot.id)
      assert(!interact().ok&&!g.ladder.open&&!j.passage())
      assert(j.travelReason(9,point(g.ladder.trigger)))
      reach(g.origin);mirror(g.landing)
      const rear=j.area(g.area)
      visit(g.base+2);visit(g.base+1);visit(g.base)
      assert(!g.open&&!j.passage()&&!interact().ok&&j.travelReason(g.area,point(g.trigger)))
      assert(j.travelReason(g.area,point(rear.ports[0].cell)))
      for(const n of [4,5,7,6,3])visit(g.base+n)
      reload()
      const after=north().mirrors[i]
      assert(!after.open&&!after.ladder.open)
      mirror(after.origin)
    }
    visit(1);visit(95);link(north().devices[0])
    visit(2);visit(83);link(north().devices[2])
    // Sweep every other chamber by the shortest open footpath. No atlas.
    for(;;){
      const way=cellarDirections(here(),false)
      const next=[...j.map.zones.values()].filter(z=>!centres.has(z.id)&&way.has(z.center))
        .sort((a,b)=>way.get(a.center).metres-way.get(b.center).metres)[0]
      if(!next)break
      visit(next.id)
    }
    assert.equal(vaults.size,17)
    assert.equal(centres.size,j.map.zones.size-2)
    reload()
    for(const i of [0,1]){
      const g=north().mirrors[i],{home,tide}=north()
      reach(home.origin);mirror(home.landing)
      reach(tide.trigger);through(15,5)
      // The Avenue's two previews also lock from inside. Enter the rear
      // towers via the actual waterway junction, west through the tombs.
      for(const to of i?[11]:[12,10]){
        const port=j.map.ports.find(q=>q.to===to)
        reach(port.cell);through(port.room,to)
      }
      reach(g.trigger);operate(g);mirror(g.lock);mirror(g.trigger)
      reach(g.highCell);mirror(g.ladder.trigger)
      assert(!g.ladder.open);operate(g.ladder)
      reload()
      const a=north().mirrors[i]
      assert(j.passage()?.to===a.area) // Lazily restore the return mirror on the high landing.
      assert(a.open&&a.ladder.open)
      if(!i)assert(!north().mirrors[1].open&&!north().ladders[1].open)
      climb(a.ladder.foot);climb(a.ladder.trigger);climb(a.ladder.foot)
      reach(a.origin);mirror(a.landing);reach(a.lock)
      mirror(a.trigger);reach(a.highCell);mirror(a.ladder.trigger)
      climb(a.ladder.foot)
    }
    assert.equal(centres.size,j.map.zones.size)
    assert(north().devices.every(g=>g.open))
    assert.equal(lordProgress(),contracts)
    for(const plan of [j.area(1).avenuePlan,j.area(2).chapel])
      assert(plan.mirrors.every(g=>!g.open&&!g.ladder.open))
    assert(!s.roomExploration.towerLifts)
    assert([...wall().mirrors,...wall().ladders].every(g=>!g.open))
    reach(room(0).center);through(0,0)
    assert.equal(!!s.bosses['0:43'],challenge)
    return {centres:centres.size,vaults:vaults.size,wins,metres:round(metres),frames,rests,mountReleases:disposals.length}
  }

  async function finish(result){
    if(replay)result.browser=await replay({dist,mode,seed,posternOnly,tape,pack,extended:!!result.extended})
    return result
  }
  assert(s.zone===0&&s.node===0&&p.x===birth.x&&p.z===birth.z)
  mountArea()
  pack()
  const room=id=>j.map.zones.get(id)
  reach(room(1).cells[0])
  for(const [id,cell] of [[2,1],[2,2],[13,1],[12,1]]){
    reach(room(id).cells.find(t=>t.cell===cell))
    assert.equal(j.prompt(),'开启宝箱')
    check(interact());pack()
  }
  if(wall().winch){
    reach(wall().winch.trigger);operate(wall().winch)
    reach(wall().outer.back);assert(interact().talk==='gate'&&j.finishBarracks('gate'))
    reach(wall().breach.trigger);assert(interact().talk==='breach'&&j.finishBarracks('breach'))
  }
  for(const gate of [wall().royal,wall().outer]){
    reach(gate.trigger);operate(gate)
  }
  if(challenge&&!posternOnly&&!commonOnly&&bladeRank===5)for(const [id,cell] of [[50,7],[55,1]]){
    reach(room(id).cells.find(t=>t.cell===cell))
    assert(check(interact()).loot.seals.includes('fujino'));pack()
  }
  reach(wall().clock.trigger);operate(wall().clock)
  // Try both cellar exits before the first clear on the alternate run.
  if(posternOnly&&challenge)for(const g of [wall().sluice,wall().postern]){
    reach(g.trigger)
    // Main #68 exposes 527 before the first clear. Walk to the same latch
    // without opening it there, so both runs still take 534 first.
    if(g===wall().sluice&&!north().home)assert.match(j.prompt(),/提起水脉沉闸/)
    else if(g===wall().sluice)denied(g,/绯月/)
    else{
      operate(g)
      assert(!(s.roomExploration.outerWall&crossed)&&!s.visited['1:68'])
      assert(!j.travel(1,point(j.area(1).ports[0].cell),0).ok)
      through(534,1);reload();through(68,0)
      assert(!wall().gate.open&&!wall().sluice.open&&s.roomExploration.outerWall&crossed)
    }
    assert(!s.bosses['0:43']&&!s.chapterOneCleared)
  }
  reach(room(33).cells[0])
  const {x,z}=room(43).focus
  walk(x,z+span)
  assert(s.node===43&&field.blocks(x,z+2.87,p),'living lord collision')
  walk(x,z+2.87,true)
  walk(x,z+span)
  walk(x-2.34,z+5.37);walk(x-2.34,z+.37);walk(x,z-1.97)
  const front=wall().gate.trigger
  walk(front.x,front.z)
  assert(!s.bosses['0:43']&&!wall().gate.open&&here()===front)
  if(challenge)denied(wall().gate,/绯月/)
  walk(x,z-1.97)
  if(challenge){
    check(interact())
    assert.equal(s.battle.roomBossId,'lord_0')
    fight()
    assert(s.bosses['0:43'])
  }
  walk(x-2.34,z+.37);walk(x-2.34,z+5.37);walk(x,z+span)
  if(challenge&&!posternOnly&&!commonOnly&&j.offer){
    // Hand in the wall chests' seals before the cellar's greatsword vault.
    reach(wall().tree.trigger);operate(wall().tree)
    reach(wall().outer.back)
    for(let rank=0;rank<bladeRank;rank++){
      check(j.offer('fujino',rank))
      tape?.push(['offer',s.zone,s.node,rank])
    }
  }
  // Separate fresh start for the opposite latch order. Neither run rewinds a save.
  if(posternOnly){
    reach(wall().postern.trigger);if(!wall().postern.open)operate(wall().postern)
    through(534,1);through(68,0)
    assert(wall().postern.open&&!wall().sluice.open&&!wall().gate.open)
    const result={wins:{...wins},metres:round(metres),passages:passages.slice()}
    if(!commonOnly&&north().home){
      reach(wall().sluice.trigger);operate(wall().sluice);through(527,9)
      const {home,pressure,tide}=north()
      reach(home.origin)
      assert(!home.open&&!j.passage()&&j.travelReason(9,point(home.landing)))
      reach(pressure.trigger);operate(pressure)
      reach(tide.trigger);denied(tide,/还需打开内城大门。/)
      const back=metres
      reach(home.landing);mirror(home.origin);reach(room(0).center)
      result.earlyReturn=round(metres-back)
      const out=metres
      reach(home.origin);mirror(home.landing);reach(tide.trigger)
      assert.equal(round(metres-out),result.earlyReturn)
      denied(tide,/还需打开内城大门。/)
      reach(home.landing);mirror(home.origin);reach(room(0).center);through(0,0)
    }
    result.refusals=refusals
    result.roundTripMetres=round(metres)
    return finish(result)
  }
  reach(wall().sluice.trigger);operate(wall().sluice)
  assert(!wall().postern.open&&!wall().gate.open)
  through(527,9)
  const {pressure,tide,bridge}=north(),entry=j.passage().cell
  assert(!(s.roomExploration.outerWall&crossed)&&!pressure.open&&!bridge.gate.open)
  leg('first 00-13',pressure.trigger)
  leg('early 13-15',tide.trigger);denied(tide,north().home?/还需到放气室泄压、踏入凯旋大道、打开内城大门。/:/泄压|放气/)
  leg('15-13',pressure.trigger);operate(pressure)
  leg('13-15',tide.trigger);denied(tide,/大道|内城/)
  leg('15-winch',bridge.gate.trigger);operate(bridge.gate)
  leg('winch-00',bridge.other,bridge.cell,entry)
  through(0,0)
  assert(wall().sluice.open&&!wall().postern.open)
  reach(wall().postern.trigger);operate(wall().postern)
  through(534,1)
  assert(s.roomExploration.outerWall&crossed)
  through(68,0)
  reach(wall().sluice.trigger);through(527,9)
  assert(!wall().gate.open&&pressure.open&&wall().postern.open&&wall().sluice.open)
  leg('avenue only 00-15',bridge.cell,bridge.other,tide.trigger);denied(tide,/大道|内城/)
  leg('15-00',entry)
  through(0,0)
  reach(wall().postern.trigger);through(534,1)
  reach(j.map.ports.find(q=>q.room===0&&q.to===0).cell)
  assert(!j.passage()&&check(interact()).cut&&wall().gate.open)
  through(0,0);through(56,1)
  reach(j.map.ports.find(q=>q.room===68&&q.to===0).cell)
  through(68,0)
  reach(wall().sluice.trigger);through(527,9)
  leg('unlocked 00-15',tide.trigger);operate(tide)
  reload()
  through(15,5);through(0,9)
  leg('water return 15-00',j.map.ports.find(q=>q.to===0).cell)
  through(0,0)
  assert(s.node===527&&guardFights&&wins.roaming&&wins.fixed&&wins.lord===Number(challenge))
  assert.equal(!!s.bosses['0:43'],challenge)
  const core={mode,seed,wins:{...wins},frames,rests,guardFights,metres:round(metres),horizontal:round(planar),legs,refusals,passages:passages.slice(),disposals:disposals.slice()}
  tape?.push(['core',s.zone,s.node])
  if(!commonOnly&&north().home)core.extended=extras()
  return finish(core)
}
for(const mode of process.argv[3]?[process.argv[3]]:['all-cards','challenge']){
  assert(['all-cards','challenge'].includes(mode))
  console.log(JSON.stringify({...await journey(mode),posternFirst:await journey(mode,true)}))
}
