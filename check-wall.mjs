import assert from 'node:assert/strict'
import {PerspectiveCamera} from './dist/vendor/three.js'
import {slot} from './dist/save-slots.js'
import {cellarDirections} from './dist/cellar-floor.js'
import {wallDirections,wallOffset,crossed} from './dist/outer-wall-plan.js'
import {avenueSurvey,mainRoad} from './dist/avenue-map.js'
import {passForge,sightForge} from './test-royal-forge.mjs'
import {worldPoint,fallPose,fallProx} from './dist/workshop-ruins-paths.js'

const point=t=>({x:t.x,y:t.h,z:t.z})
// Follow the real stair in both directions. Aim at the surviving bridge
// from the broken lip, then push the cart by hand on the way back.
export function clearChartCart(j,reach,stopped=()=>false){
  const c=j.map.curtain.ruins?.cart
  if(!c||c.open)return
  const camera=new PerspectiveCamera(48,16/9,.035,180)
  function approach(t,act){
    const p=point(t)
    for(const sign of [-1,1]){
      for(let k=0;k<16;k++){
        j.map.walk(p,0,sign*.1,.29,j.guardBoundary)
        j.enter(p,0)
      }
      if(sign<0)act(p)
    }
    assert(Math.abs(p.z-t.z)<.01)
  }
  reach(c.trigger)
  if(stopped())return
  approach(c.trigger,()=>assert.notEqual(j.prompt(),'移开星图车'))
  reach(c.watch)
  if(stopped())return
  approach(c.watch,p=>{
    camera.position.set(p.x,p.y+1.68,p.z)
    const seen=()=>!!j.state.roomExploration.starBridgeSeen
    for(const sign of [1,-1]){
      camera.lookAt(c.mark.x,c.mark.y-1.7,p.z+sign*24)
      camera.updateMatrixWorld()
      j.observeStarBridge(p,0,camera)
      assert.equal(seen(),sign<0)
      assert(!c.open)
    }
  })
  reach(c.trigger)
  if(stopped())return
  assert.notEqual(j.prompt(),'移开星图车')
  approach(c.trigger,()=>{
    assert.equal(j.prompt(),'移开星图车')
    assert(j.interact().cut&&c.open)
  })
}
const store=()=>({getItem(k){return this[k]},setItem(k,v){this[k]=v}})
function through(j){
  const a=j.passage()
  assert(a,'No open passage in '+j.current().name)
  if(a.end){
    const prev=j.map.at(j.place.x,j.place.z,j.place.y)
    assert(j.travel(a.to,point(a.end),a.yaw).ok)
    assert(j.passage()?.end===prev,'Unpaired mirror at '+a.end.id)
    return point(a.end)
  }
  const b=j.area(a.to).ports.find(q=>q.to===j.state.zone&&q.room===a.dest&&q.dest===a.room)
  assert(j.travel(a.to,point(b.cell),b.yaw+Math.PI).ok)
  assert(j.passage()===b,'Return gate mismatch '+j.state.zone+' '+j.state.node+' '+j.state.battle?.name+' '+j.prompt())
  return point(b.cell)
}

// Use a legal deck of plain cuts, dodges and one 一闪 for the long walking tests. The full
// collection's mixed weapon preset can die at an Avenue guard before we
// reach the route under test. Keep all guards and their actual stats.
// Chapter saves have not earned 一闪 yet. They walk with the 14/3/3 starter deck.
export function beginWalk(j){
  const p=j.begin()
  const deck=(basics,...rest)=>j.dispatch({type:'weaponDeck',family:'katana',cards:
    [...Array(basics).fill('katana_basic'),...Array(3).fill('katana_combo'),...Array(3).fill('katana_retreat'),...rest]})
  if(!deck(13,'katana_isshin').ok)assert(deck(14).ok)
  return p
}

// Walk the same cell tree as the in-game compass, including the first
// encounter, stairs, damage pulses and optional rests. No map jumps.
function journey(j,route,walk){
  const s=j.state,w=j.map.curtain,a=j.area(1)
  let p={...beginWalk(j)},steps=0,wins=0,randomWins=0
  // These long pre-feature all-card route fixtures deliberately revisit the
  // already-authorized chapel and tower/lift circuit, preserving its old latch
  // puzzles and every real fight. The fresh posternKeep negative and all
  // other early-entry checks remain fresh; the new mainline has its own
  // real route, true-victory, paired-door and seal coverage.
  if(route==='avenue'||route==='pilgrim'||route.keep||Array.isArray(route)){
    assert(!s.bosses['1:44']&&!s.roomExploration.keepWindSeal&&!s.roomExploration.clockNeedleSeal)
    Object.assign(s.roomExploration.chapterTwoSealRoute,{legacyChapel:true,legacyTowerMask:3})
  }
  const reach=(t,stop)=>{
    const m=j.map,way=m.vintage?cellarDirections(t,false):wallDirections(m,t)
    let here=m.at(p.x,p.z,p.y)
    assert(way.has(here),'No route to '+t.zone.name)
    const step=q=>stepPoint(point(q))
    const stepPoint=q=>{
      let x=p.x,z=p.z
      walk(m,p,q,v=>{
        const entry=j.enter(v,0),risk=j.walkRisk(v,0,Math.hypot(v.x-x,v.z-z)),change=entry||risk
        x=v.x;z=v.z
        if(change){
          assert(change.ok,change.reason)
          if(s.battle){
            const fixed=!s.battle.encounterContext?.roaming
            // The route suite checks actual positioning, trigger priority, rewards,
            // gates and return paths, not the survival rate of an auto deck over
            // 2,000 steps. Stage only incidental random fights at the final hit. Fixed
            // encounters keep full health in this route test. Real-health
            // random/fixed victories and checkpoint defeats run in check-field-encounters.
            for(let turn=0;s.battle&&turn<105;turn++){
              if(!fixed&&route!=='avenue'){
                for(const e of s.battle.enemies)if(e.hp>0)e.hp=1
                s.battle.hp=1
              }
              assert(j.dispatch({type:'auto'}).ok)
            }
            assert.equal(j.receipt?.outcome,'win',j.current().name)
            if(fixed)wins++
            else randomWins++
            j.leave()
            j.enter(v,0)
          }
          if(/祈祷|休息并存档/.test(j.prompt())&&(s.checkpoint.zone!==s.zone||s.checkpoint.node!==s.node))
            assert(j.interact().rest)
        }
      })
      p={...q}
    }
    step(here)
    while(here!==t){
      const next=way.get(here).to
      const flight=here.ruinFlights?.find(f=>next===f.low||next===f.high)
      if(flight){
        const path=here===flight.low?flight.path:flight.path.slice().reverse(),a=path[0],b=path.at(-1)
        for(const [x,z,h] of [[-3.11,a[1]*.23,here.h],...path,[-3.11,b[1]*.23,next.h],[0,0,next.h]])
          stepPoint(worldPoint(flight,x,z,h))
        assert.equal(m.at(p.x,p.z,p.y),next,'real switchback endpoint')
      }else if(here.drop===next){
        const drop=here.ruinDrop
        if(drop){
          stepPoint(fallPose(drop,0))
          assert(fallProx(drop,p.x,p.z),'actual ledge before dropping')
        }
        assert.equal(j.interact().drop,next)
        p=drop?fallPose(drop,1):point(next)
        assert(j.enter(p,0).ok)
        if(drop)step(next)
        else assert(j.interact().rest) // original roof has its own rest interaction
      }else if(here.mirror?.end===next)p=through(j)
      else if(Math.abs(here.h-next.h)>4.49){
        if(j.prompt()==='开启宝箱')assert(j.interact().ok)
        assert(j.interact().ladder===next)
        p=point(next)
        assert(j.enter(p,0).ok)
      }else step(next)
      here=next
      steps++
    }
    if(stop)stepPoint(stop)
  }
  const operate=g=>{
    reach(g.trigger)
    const r=j.interact()
    assert(r.ok&&g.open,r.reason||g.name)
  }
  operate(w.winch)
  reach(w.outer.back)
  assert(j.interact().talk==='gate'&&j.finishBarracks('gate'))
  reach(w.breach.trigger)
  assert(j.interact().talk==='breach'&&j.finishBarracks('breach'))
  // Snapshot the exact closed atlas BEFORE the west branch can pull the
  // real downstairs release. A direct first visit opens the ore cart too.
  const approach=mainRoad(j.map),forge=w.ruins?.forge
  if(forge){
    assert(approach.has(791)&&!approach.has(755))
    assert.equal([...approach].at(-1),791,'closed atlas reaches the upper clue first')
    assert(!j.map.clear(forge.x,forge.z,.29,0,0),'closed cart still physically seals the route')
    assert(!wallDirections(j.map,j.map.zones.get(22).cells[0]).has(forge.trigger))
  }
  if(route==='west'){
    operate(w.royal)
    if(forge){
      assert(forge.open&&!forge.seen&&!s.roomExploration.forgeStairSeen,'early switch moves cart, never claims the upstairs clue')
      assert(mainRoad(j.map).has(755))
      assert(!j.canObserveForge(point(forge.watch)),'early route has no upstairs cue')
    }
    operate(w.outer)
    reach(j.map.zones.get(18).cells[0])
    assert(!wallDirections(j.map,j.map.zones.get(43).cells[0]).has(w.outer.trigger))
  }else if(forge&&!forge.open){
    reach(forge.watch);sightForge(j)
    const seen=mainRoad(j.map)
    assert.equal([...seen].at(-1),773,'after actual clue, atlas reaches the real downstairs switch')
    assert(seen.has(791)&&seen.has(773)&&!seen.has(755))
  }
  passForge(j,reach)
  if(w.ruins){
    assert(mainRoad(j.map).has(755))
    assert(mainRoad(j.map).has(w.ruins.cart.watch.id)&&!mainRoad(j.map).has(967))
  }
  clearChartCart(j,reach)
  if(w.ruins)assert(mainRoad(j.map).has(967))
  if(!['cellar','wax','north','river','posternKeep'].includes(route))operate(w.clock)
  if(route==='avenue'){
    // No map travel or health overrides. Visit the rites here, fight
    // them in order with their prerequisites in the campaign test.
    operate(w.gate)
    p=through(j)
    const {seals,mirrors}=a.avenuePlan
    const vaults={63:'残垣星图',129:'断桥水镜',301:'夜栖隼',333:'初星'}
    const via=(...ids)=>{
      for(const id of ids){
        const z=a.zones.get(id)
        reach(z.shrine||z.center)
        assert.equal(s.node,id)
        if(['开启宝箱','调查'].includes(j.prompt())){
          const r=j.interact()
          assert(r.ok,r.reason)
          if(vaults[id])assert.equal(r.loot.items[0].name,vaults[id])
        }
      }
    }
    const open=g=>{
      operate(g)
      reach(g.back)
      reach(g.back.zone.shrine||a.zones.get(34).shrine)
    }
    via(56,4,14,3,9,13,45,9,6,23,30,28,107)
    open(seals[2])
    via(118,121,129,135,137)
    open(seals[3])
    via(70,61,80)
    for(const [i,g] of mirrors.entries()){
      reach(g.origin)
      p=through(j)
      via(...(i?[303,310,323,327,328,329,332,333,335]:[271,278,298,301]))
      reach(g.lock)
      assert(!j.passage()&&!j.interact().ok)
      reach(g.landing)
      p=through(j)
      reach(g.ladder.foot)
      assert(j.interact().ok&&!j.interact().ok&&!g.ladder.open)
    }
    via(78,82,106,108,28,11)
    open(seals[0])
    via(32,200,203,214,216,223,244,245,255,258,46,63,255,208,29,68,70)
    via(62,60,81,83,39,172,177,180,181,182,183,186,47)
    open(seals[4])
    via(191,194,195,196)
    open(seals[5])
    via(70,62,186,39,27,40,19,17,51)
    open(seals[1])
    via(58,44,70,67,43)
    assert.equal(s.roomExploration.avenueGates,63)
    p=through(j)
    assert.equal(s.zone,2)
    console.log('Avenue circuit',steps,'steps, full health opponents',wins,'fixed and',randomWins,'roaming')
    return
  }
  if(route==='pilgrim'){
    operate(w.gate)
    p=through(j)
    const door=to=>j.map.ports.find(d=>d.to===to).cell
    for(const to of [2,3,4,7,11,7,6,8,10,8,10,12,5,11,1]){
      if(s.zone===10&&to===12){
        const m=j.map
        for(const id of [6,41,42,43,83,87,97,106,107,2])reach(m.zones.get(id).center)
        assert.equal(j.passage()?.to,12)
        for(const id of [108,84,74,66,36,28,8]){
          const g=m.keep.devices.find(d=>d.id===id)
          const {cell,other}=g.edge
          operate(g)
          reach(cell);reach(other);reach(cell)
        }
        assert.equal(s.roomExploration.keep,127)
      }
      if((s.zone===10&&to===8||s.zone===11&&to===7)&&!j.map.avenuePost.ladder.open){
        const post=j.map.avenuePost
        reach(post.returnCell)
        p=through(j)
        operate(post.ladder)
        reach(post.ladder.foot)
        reach(post.high)
        p=through(j)
        assert(!post.open,'A ladder must not throw the tower bolt')
      }
      reach(door(to))
      if(to===1&&!j.passage())assert(j.interact().cut)
      if((s.zone===8&&to===10||s.zone===7&&to===11)&&!j.passage())assert(j.interact().cut)
      p=through(j)
      assert.equal(s.zone,to)
    }
    reach(door(11))
    assert.equal(j.passage()?.to,11)
    console.log('Crown, both tower lifts, crypt and waterway',steps,wins)
    return
  }
  if(route.keep){
    operate(w.gate)
    p=through(j)
    // Approach the Keep from the crypt. Its lift stays raised while the
    // lower south bolt and two routes around guard 3 are exercised.
    for(const to of [2,3,4,7,11,5,12,10]){
      reach(j.map.ports.find(g=>g.to===to).cell)
      if(to===11)assert(j.interact().cut)
      p=through(j)
    }
    for(const id of [41,66,65,73,80,79,76,77,62,61,60,58,0])reach(j.map.zones.get(id).center)
    reach(j.map.ports[0].cell)
    assert(!j.passage()&&j.interact().cut)
    const start=steps,m=j.map,guards=m.zones.get(3).center,before=wins
    for(const id of route.keep)reach(m.zones.get(id).center)
    reach(m.ports[1].cell)
    assert(!j.passage()&&!j.interact().ok)
    assert.equal(!!s.visited['10:3'],route.keep[0]===3)
    if(route.keep[0]===3){
      assert.equal(wins-before,1)
      assert(s.cleared['10:3']&&s.roomWins['10:3']===1)
      assert(!s.cleared['9:3']&&!s.roomWins['9:3'])
      const opening=m.zones.get(0).cells.flatMap(t=>t.links).filter(l=>l.to.id===3)
      assert.equal(opening.length,1)
      assert(opening[0].to===guards)
    }
    const out=steps
    reach(m.ports[0].cell)
    through(j)
    assert.equal(s.zone,1)
    console.log('Keep',route.keep.join('/'),out-start,'steps, return',steps-out)
    return
  }
  if(Array.isArray(route)){
    operate(w.gate)
    p=through(j)
    reach(a.ports[1].cell)
    p=through(j)
    const start=steps,m=j.map
    for(const id of route){
      const g=m.chapel.devices.find(d=>d.id===id)
      if(g)operate(g)
      else reach(m.zones.get(id).center)
    }
    reach(m.ports[1].cell)
    p=through(j)
    assert.equal(s.zone,3)
    p=through(j)
    const out=steps
    reach(m.ports[0].cell)
    through(j)
    assert.equal(s.zone,1)
    console.log('Chapel',route.join('/'),out-start,'steps to archive,',steps-out,'back')
    return
  }
  assert(!j.travel(1,point(a.ports[0].cell),0).ok)
  assert(!j.travel(6,point(j.area(6).zones.get(1).cells[0]),0).ok)
  assert(!j.travel(0,point(w.gate.trigger),0).ok)
  assert(!j.travel(0,point(w.postern.trigger),0).ok)
  if(['cellar','wax','north','river','posternKeep'].includes(route)){
    const north=j.area(9)
    assert(!j.travel(9,point(north.ports[0].cell),0).ok)
    if(route==='wax'||['north','river'].includes(route))reach(j.map.zones.get(456).cells[3])
    operate(w.postern)
    assert(!j.travel(1,point(a.ports[0].cell),0).ok)
    p=through(j)
    assert.equal(s.node,68)
    assert.equal(j.passage().name,'酒窖南段')
    assert(!j.travel(0,point(w.gate.trigger),0).ok)
    assert(!j.travel(1,point(a.ports[0].cell),0).ok)
    if(route==='posternKeep'){
      // The avenue is accessible on foot before the front gate unlocks map travel.
      const keep=j.area(10)
      assert(!j.travel(10,point(keep.ports[1].cell),0).ok)
      reach(a.ports.find(d=>d.to===10).cell)
      assert(!j.passage()&&!j.interact().ok&&!w.gate.open)
      assert(!j.travel(10,point(keep.ports[0].cell),0).ok)
      assert(s.zone===1&&s.node===20)
      reach(a.ports.find(d=>d.room===68).cell)
      through(j)
      assert(s.zone===0&&s.node===534&&!w.gate.open&&w.postern.open)
      return
    }
    p=through(j)
    assert.equal(s.node,534)
    p=through(j)
    reach(a.ports[0].cell)
    assert(!j.passage()&&j.prompt().includes('横闩'))
    assert(j.interact().ok&&w.gate.open)
    assert(w.ladders.every(g=>g.fixed||!g.open),'Inside bolt changed the ladders')
    if(['north','river'].includes(route)){
      assert(!j.travel(9,point(north.ports[0].cell),0).ok)
      reach(a.ports[4].cell)
      p=through(j)
      operate(w.sluice)
      p=through(j)
      assert.equal(s.zone,9)
      const {pressure,tide}=north.vintage
      assert(!j.travel(9,point(tide.trigger),0).ok)
      assert(!j.travel(5,point(j.area(5).ports.at(-1).cell),0).ok)
      const start=steps
      const via=(...ids)=>ids.forEach(id=>reach(north.zones.get(id).center))
      const release=id=>operate(north.vintage.devices.find(g=>g.id===id))
      if(route==='north'){
        via(1,22,91,30,41)
        release(33)
        via(7,17,6,11)
      }else{
        via(2,83,51)
        release(87)
        via(66,53,13)
      }
      reach(tide.trigger)
      assert(!j.interact().ok&&!j.passage())
      const first=steps-start
      operate(pressure)
      operate(tide)
      p=through(j)
      assert.equal(s.zone,5)
      p=through(j)
      const out=steps
      release(48)
      via(17,7,3,1)
      reach(north.ports[0].cell)
      p=through(j)
      assert.equal(s.node,527)
      console.log('Scarlet cellar to tide gate',first,'return via lifting bridge',steps-out,'steps,',wins,'victories')
      return
    }
  }else{
    if(route==='west')operate(w.tree)
    assert(!j.travel(1,point(a.ports[0].cell),0).ok)
    reach(j.map.zones.get(33).cells[0])
    assert(!w.gate.open&&!j.passage())
    operate(w.gate)
    assert(!j.travel(1,point(a.ports[4].cell),0).ok)
    p=through(j)
    assert.equal(s.node,0)
    assert(!j.travel(0,point(w.postern.trigger),0).ok)
  }
  assert(s.roomExploration.outerWall&crossed)
  through(j)
  assert.equal(s.zone,0)
  assert.equal(s.node,56)
  assert(j.passage()?.to===1)
  console.log('Outer Wall',route,steps,'steps',wins,'victories, gate open both ways')
}

// No internal seams. Include the inner rims of shafts and cask aisles.
function checkOutlines(area){
  const svg=avenueSurvey(area,-1,(en,zh)=>zh)
  const paths=[...svg.matchAll(/<path data-focus="(\d+)" [^>]* d="([^"]+)"/g)]
  assert.equal(paths.length,area.zones.size)
  for(const [,id,path] of paths){
    const zone=area.zones.get(+id),{w,d}=zone
    const cells=zone.cells.filter(t=>!t.log||t.log.open)
    if(cells.length===w*d)continue
    const floor=new Set(cells.map(t=>t.u+' '+t.v))
    let perimeter=0
    for(const {u,v} of cells)for(const [x,y] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1]])
      if(!floor.has(x+' '+y))perimeter++
    let signed=0
    for(const ring of path.split('Z').filter(Boolean)){
      const points=ring.slice(1).split('L').map(p=>p.split(' ').map(Number))
      perimeter-=points.length
      for(const [i,[x,y]] of points.entries()){
        const [a,b]=points[(i+1)%points.length]
        signed+=x*b-y*a
      }
    }
    assert.equal(perimeter,0,'Extra edges in '+id)
    assert.equal(signed,2*cells.length,'Wrong area in '+id)
  }
}

function checkDistrictOutlines(newRun){
  const sample=newRun(16,null)
  for(let id=0;id<13;id++)checkOutlines(sample.area(id))
  sample.map.curtain.tree.open=true
  checkOutlines(sample.map)
}
export function checkWall(newRun,walk){
  checkDistrictOutlines(newRun)
  for(const keep of [[3],[9,10,15,20,21,22,25,39,24,43,42,41,6,4],[58,60,61,62,77,76,79,80,73,65,66,41,6,5]])
    journey(newRun(782347,null),{keep},walk)
  journey(newRun(782347,null),'avenue',walk)
  journey(newRun(782347,null),'pilgrim',walk)
  checkCellar(newRun,walk)
  for(const way of [[0,2,50,7,55,98],[48,71,15,16,82,83,30,56,59,99],[51,87,88,52,54,97,7,55]])
    journey(newRun(782347,null),way,walk)
  for(const way of ['west','east','cellar','wax','north','river','posternKeep'])journey(newRun(782347,null),way,walk)
  const storage=store(),j=newRun(16,storage),m=j.map,w=m.curtain
  j.begin()
  const cell=id=>m.zones.get(id).cells[0]
  const enter=t=>assert(j.enter(point(t),0)?.ok,'Enter '+t.id)
  assert.deepEqual(Array.from(m.ports,p=>[p.room,p.dest,p.cell.id]),[[56,0,56],[534,68,534],[508,94,508],[502,95,502],[527,0,527]])
  const diagram=avenueSurvey(m,0,(en,zh)=>zh)
  assert.equal((diagram.match(/<path data-focus=/g)||[]).length,m.zones.size)
  for(const [,id] of diagram.matchAll(/<g data-focus="(\d+)"/g))assert(m.zones.has(+id))
  for(const g of w.seals){
    const near=g.back,far=g.edge.cell===near?g.edge.other:g.edge.cell
    const p=point(near)
    m.walk(p,far.x-near.x,far.z-near.z)
    assert.equal(m.at(p.x,p.z,p.y),near)
    const detour=wallDirections(m,far).get(near)
    // The approved new interior bays give these surviving gates different
    // real detours, but the still-closed opening itself remains impassable.
    const revised={'840-843':3,'886-897':9,'925-924':5,'987-981':5}
    if(g===w.oldDiningValve){
      // Today's 913 handle only depressurises the dining shutter. It can no
      // longer open the old local door; old open doors survive on Continue.
      enter(g.trigger);assert.equal(j.prompt(),'转动回流阀 · 餐室检修闸卸压')
      assert(j.interact().cut&&w.diningValve.open&&!w.diningReturn.open&&!g.open)
      assert(!j.state.roomExploration.wallDoors?.[g.key]);continue
    }
    if(g===w.diningReturn){
      enter(g.trigger);assert(!g.open&&j.state.roomExploration.diningRoute!==3)
      assert.notEqual(j.prompt(),'从餐室内侧抽开检修闸');continue
    }
    if(g===w.lensReturn){
      // The porch has not been visited on foot, the cache is unpaid, and no
      // generic room-centre operation can release the wall.
      assert(detour?.steps>1);enter(g.trigger);assert(!g.open&&!j.prompt().includes(g.name))
      assert(!j.state.roomExploration.wallDoors?.[g.key]);continue
    }
    if(w.ruins&&Object.hasOwn(revised,g.key))assert.equal(detour?.steps,revised[g.key],g.name)
    else assert(!detour||detour.steps>=7,g.name)
    if(g.ruinBlocked){
      assert(!g.open&&g.edge.ruinBarrier)
      assert.notEqual(detour?.to,far)
      const reverse=point(far);m.walk(reverse,near.x-far.x,near.z-far.z)
      assert.equal(m.at(reverse.x,reverse.z,reverse.y),far)
      assert(!m.clear(g.edge.x,g.edge.z,.29,0,g.edge.base))
      assert(!j.state.roomExploration.wallDoors?.[g.key])
      continue // only intact hardware has a lever or opening to test
    }
    if(g===w.mailReturn){
      // This local test has NOT completed the field-post story. Neither
      // entering the reward tile nor claiming its chest may grant the gate.
      enter(g.trigger);assert.equal(j.prompt(),'开启宝箱');assert(j.interact().ok)
      assert(!g.open&&!j.state.roomExploration.wallDoors?.[g.key]);continue
    }
    if(j.depthReason(0,g.trigger)){
      // The barracks depths stay shut until lord_5 falls. check-barracks-depth
      // earns that on foot. Here, simulate the later return.
      assert.equal(j.enter(point(g.trigger),0).ok,false)
      for(const ward of w.tideSeals)ward.open=true
    }
    enter(g.trigger)
    assert(j.interact().cut&&g.open)
    assert.equal(wallDirections(m,far).get(near).steps,1)
    walk(m,point(far),point(near))
    walk(m,point(near),point(far))
  }
  enter(cell(33))
  assert(j.interact().prayer)
  for(const g of [...w.ladders.filter(g=>g.ruin),...w.ladders.filter(g=>!g.ruin)]){
    enter(g.foot)
    if(g.fixed){
      assert(g.open&&j.interact().ladder===g.trigger)
      enter(g.trigger)
      assert.equal(j.interact().ladder,g.foot)
      continue
    }
    if(g.ruin){
      assert(!j.interact().ok&&!g.open)
      assert((wallDirections(m,g.trigger).get(g.foot)?.steps??Infinity)>1)
    }else{
      assert.equal(j.prompt(),'开启宝箱')
      assert(j.interact().loot.items.length)
      assert(!j.interact().ok&&!g.open)
      assert(j.travelReason(0,point(g.trigger)))
      assert(!wallDirections(m,g.foot).has(g.trigger))
    }
    // Arrival from a future district, simulated on the upper control.
    enter(g.trigger)
    assert(j.interact().cut&&g.open)
    assert.equal(j.interact().ladder,g.foot)
    enter(g.foot)
    assert.equal(j.interact().ladder,g.trigger)
    assert.equal(wallDirections(m,g.foot).get(g.trigger).steps,1)
  }
  const resumed=newRun(16,storage)
  resumed.enter(resumed.begin(),0)
  assert(resumed.map.curtain.ladders.every(g=>g.open))
  const resumedWall=resumed.map.curtain
  const stillLocked=[resumedWall.mailReturn,resumedWall.lensReturn,resumedWall.diningReturn,resumedWall.oldDiningValve]
  assert(resumedWall.seals.every(g=>g.open===(!g.ruinBlocked&&!stillLocked.includes(g))))
  if(resumedWall.diningValve)assert(resumedWall.diningValve.open)
  assert.equal(resumed.interact().ladder.id,502)
  // The atlas keeps the gold road between openings, but never past a gate change.
  assert.deepEqual([...mainRoad(m)],[...mainRoad(resumed.map)])
}

function checkCellar(newRun,walk){
  const data=store(),j=newRun(16,data),w=j.map.curtain
  j.begin()
  const operate=g=>{
    assert(j.enter(point(g.trigger),0).ok)
    if(j.state.battle){
      for(let turn=0;j.state.battle&&turn<105;turn++)assert(j.dispatch({type:'auto'}).ok)
      assert.equal(j.receipt?.outcome,'win')
      j.leave()
      j.enter(point(g.trigger),0)
    }
    assert(j.interact().cut&&g.open,g.name)
  }
  for(const g of [w.postern,w.sluice])operate(g)
  through(j)
  const m=j.map,{devices,pressure,tide}=m.vintage
  const diagram=avenueSurvey(m,0,(en,zh)=>zh)
  assert(!/NaN|undefined/.test(diagram))
  assert.equal((diagram.match(/<path [^>]*data-focus=/g)||[]).length,m.zones.size)
  for(const [,id] of diagram.matchAll(/<g data-focus="(\d+)"/g)){
    const t=m.zones.get(+id).center
    assert(m.at(t.x,t.z,t.h)===t&&m.clear(t.x,t.z,.29,0,t.h),'Invalid cellar tour stop '+id)
  }
  for(const t of m.tiles.values()){
    assert(m.at(t.x,t.z,t.h)===t)
    assert(Math.abs(m.floor(t.x,t.z,false,t.h)-t.h)<.001)
  }
  // A tower preview shares a sill, never a floor cell, with the rear
  // districts. Check the lower smuggler's stair against the waterway too.
  for(let id=0;id<13;id++){
    const other=j.area(id)
    for(const t of other.tiles.values()){
      const roles=['bolt','rear','mirror','returnMirror'].filter(key=>t[key])
      assert(roles.length<=1,'Conflicting doors '+id+'/'+t.id+' '+roles)
    }
    if(other===m)continue
    for(const t of m.tiles.values()){
      const q=other.at(t.x,id?t.z:t.z-wallOffset,t.h)
      if(q)assert(Math.abs(q.h-t.h)>=4.47,'Overlapping floors 03/'+t.id+' and '+id+'/'+q.id)
    }
  }
  const lip=m.zones.get(1).cells[0]
  assert(j.enter(point(lip),0).ok)
  assert(!j.travel(9,point(lip.zone.center),0).ok)
  assert(j.enter(point(m.zones.get(1).center),0).ok&&j.interact().rest)
  const anchor={...j.place}
  // The old grid cannot reuse even an unchanged room number. Neither a
  // delayed flush nor an accidental Continue may write to either entry.
  {
    const old=JSON.parse(data[slot])
    for(const at of [old.state,old.state.checkpoint])at.roomExploration.cellarRevision=3
    const raw=JSON.stringify(old),writes=[]
    for(const backup of [null,'previous backup']){
      const memory={...data,[slot]:raw,[slot+'.backup']:backup,setItem(k){writes.push(k)}}
      const refused=newRun(16,memory)
      assert(refused.incompatible&&!refused.saved&&refused.awakening&&!refused.blocked)
      refused.begin();refused.save()
      assert(!refused.active)
      assert.deepEqual(writes,[])
      assert.equal(memory[slot],raw)
      assert.equal(memory[slot+'.backup'],backup)
    }
  }
  // A mixed live/checkpoint pair cannot be resumed safely.
  for(const checkpointOnly of [false,true]){
    const old=JSON.parse(data[slot])
    const at=checkpointOnly?old.state.checkpoint:old.state
    at.roomExploration.cellarRevision=2
    at.node=556
    const raw=JSON.stringify(old),memory={...data,[slot]:raw}
    const blocked=newRun(16,memory)
    assert(blocked.incompatible&&!blocked.saved)
    assert.equal(memory[slot],raw)
  }
  const memory={...data},saved=newRun(16,memory)
  assert(saved.saved)
  assert.deepEqual(saved.begin(),anchor)
  const stair=m.zones.get(8).cells.find(t=>t.step)
  assert(saved.enter(point(stair),0).ok)
  const resumed=newRun(16,memory).begin()
  assert(Math.hypot(resumed.x-stair.x,resumed.y-stair.h,resumed.z-stair.z)<1e-6)
  for(const g of devices.filter(g=>g.edge)){
    operate(g)
    const {cell,other}=g.edge
    assert.equal(wallDirections(m,cell).get(other).steps,1)
    walk(m,point(cell),point(other))
    walk(m,point(other),point(cell))
  }
  operate(pressure)
  assert(j.enter(point(tide.trigger),0).ok)
  assert(!j.interact().ok&&!j.passage())
  // Opening both southern latches and the city gate still leaves a
  // distinct visit requirement. Even with all three seals lit, coming
  // down the clock lift to the back of the gate must not lift it.
  const reverse=newRun(16,{...data})
  reverse.begin()
  const approach=t=>assert(reverse.enter(point(t),0)?.ok,'Gate '+reverse.state.zone+'/'+t.id)
  approach(reverse.map.ports[0].cell)
  through(reverse)
  approach(reverse.map.curtain.gate.trigger)
  assert(reverse.interact().cut)
  assert.equal(reverse.tideReason(),'还需踏入凯旋大道')
  through(reverse)
  assert.equal(reverse.tideReason(),'')
  // The original reverse-tide test now begins its previously legal rear
  // circuit; only the independent tide seal is under test here. The preceding
  // fresh approach and actual Avenue visit assertions are unchanged.
  Object.assign(reverse.state.roomExploration.chapterTwoSealRoute,{legacyChapel:true,legacyTowerMask:3})
  for(const id of [2,3,4,7,11,5]){
    approach(reverse.map.ports.find(p=>p.to===id).cell)
    if(id===11)assert(reverse.interact().cut)
    through(reverse)
  }
  approach(reverse.map.ports.find(p=>p.to===9).cell)
  assert(!reverse.passage()&&!reverse.interact().cut&&!reverse.area(9).vintage.tide.open)
  const guard=(run,id,count)=>{
    const t=run.patrol(9,run.map.zones.get(id))
    assert(run.enter(point(t),0).ok)
    assert.equal(run.state.battle.enemies.length,count)
    assert.equal(run.state.battle.zone,9)
    assert(run.state.battle.enemies.every(e=>e.monsterId.startsWith('mob_1_')))
  }
  for(const id of [4,14]){
    const run=newRun(16,{...data})
    run.begin()
    assert(run.map.vintage.devices.every(g=>g.open===(g!==run.map.vintage.tide)))
    guard(run,id,1)
  }
  guard(j,14,1)
  j.state.hp=1
  for(let i=0;j.state.battle&&i<16;i++){
    j.state.battle.heat=100
    assert(j.dispatch({type:'endTurn'}).ok)
  }
  assert(j.state.gameOver)
  for(const id of [4,14]){
    const retry=newRun(16,{...data})
    retry.begin()
    assert.deepEqual(retry.leave(),anchor)
    assert(retry.area(0).curtain.sluice.open&&retry.map.vintage.devices.every(g=>!g.open))
    guard(retry,id,2)
  }
}
