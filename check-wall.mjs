import assert from 'node:assert/strict'
import {wallDirections,crossed} from './dist/outer-wall-plan.js'
import {avenueSurvey} from './dist/avenue-map.js'

const point=t=>({x:t.x,y:t.h,z:t.z})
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

// Walk the same cell tree as the in-game compass, including the first
// encounter, stairs, damage pulses and optional rests. No map jumps.
function journey(j,route,walk){
  const s=j.state,w=j.map.curtain,a=j.area(1)
  let p={...j.begin()},steps=0,wins=0
  const reach=t=>{
    const m=j.map,way=wallDirections(m,t)
    let here=m.at(p.x,p.z,p.y)
    assert(way.has(here),'No route to '+t.zone.name)
    const step=q=>{
      let x=p.x,z=p.z
      walk(m,p,point(q),v=>{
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
              if(!fixed){
                for(const e of s.battle.enemies)if(e.hp>0)e.hp=1
                s.battle.hp=1
              }
              assert(j.dispatch({type:'auto'}).ok)
            }
            assert.equal(j.receipt?.outcome,'win',j.current().name)
            if(fixed)wins++
            j.leave()
            j.enter(v,0)
          }
          if(j.prompt().endsWith('存档')&&(s.checkpoint.zone!==s.zone||s.checkpoint.node!==s.node))
            assert(j.interact().rest)
        }
        j.barrage(v,.021)
      })
      p=point(q)
    }
    step(here)
    while(here!==t){
      const next=way.get(here).to
      if(here.mirror?.end===next)p=through(j)
      else if(Math.abs(here.h-next.h)>4.49){
        if(j.prompt()==='开启宝箱')assert(j.interact().ok)
        assert(j.interact().ladder===next)
        p=point(next)
        assert(j.enter(p,0).ok)
      }else step(next)
      here=next
      steps++
    }
  }
  const operate=g=>{
    reach(g.trigger)
    const r=j.interact()
    assert(r.ok&&g.open,r.reason||g.name)
  }
  if(route==='pilgrim'){
    operate(w.wind);operate(w.cup);operate(w.gate)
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
    operate(w.wind);operate(w.cup);operate(w.gate)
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
    operate(w.wind);operate(w.cup);operate(w.gate)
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
    operate(w.hoist)
    if(route==='wax'||['north','river'].includes(route))reach(j.map.zones.get(516).cells[3])
    operate(w.postern)
    assert(!j.travel(1,point(a.ports[0].cell),0).ok)
    p=through(j)
    assert.equal(s.node,68)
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
    assert(!w.wind.open&&!w.cup.open,'Inside bolt changed the outside machinery')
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
        via(3,22,91,30,41)
        release(33)
        via(7,17,6,11)
      }else{
        via(1,83,51)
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
    const west=route==='west'
    operate(west?w.wind:w.cup)
    assert(!j.travel(1,point(a.ports[0].cell),0).ok)
    operate(west?w.cup:w.wind)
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
  assert.equal(s.node,8)
  assert(j.passage()?.to===1)
  console.log('Outer Wall',route,steps,'steps',wins,'victories, gate open both ways')
}

// No internal seams. Include the inner rims of shafts and cask aisles.
function checkOutlines(area){
  const svg=avenueSurvey(area,-1,(en,zh)=>zh)
  const paths=[...svg.matchAll(/<path data-focus="(\d+)" [^>]* d="([^"]+)"/g)]
  assert.equal(paths.length,area.zones.size)
  for(const [,id,path] of paths){
    const {cells,w,d}=area.zones.get(+id)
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

export function checkWall(newRun,walk){
  const sample=newRun(16,null)
  for(let id=0;id<13;id++)checkOutlines(sample.area(id))
  for(const keep of [[3],[9,10,15,20,21,22,25,39,24,43,42,41,6,4],[58,60,61,62,77,76,79,80,73,65,66,41,6,5]])
    journey(newRun(782347,null),{keep},walk)
  journey(newRun(782347,null),'pilgrim',walk)
  checkCellar(newRun,walk)
  for(const way of [[0,2,50,7,55,98],[48,71,15,16,82,83,30,56,59,99],[51,87,88,52,54,97,7,55]])
    journey(newRun(782347,null),way,walk)
  for(const way of ['west','east','cellar','wax','north','river','posternKeep'])journey(newRun(782347,null),way,walk)
  const storage=store(),j=newRun(16,storage),m=j.map,w=m.curtain
  j.begin()
  const cell=id=>m.zones.get(id).cells[0]
  const enter=t=>assert(j.enter(point(t),0)?.ok,'Enter '+t.id)
  assert.deepEqual(Array.from(m.ports,p=>[p.room,p.dest,p.cell.id]),[[8,0,8],[534,68,534],[527,0,527]])
  const diagram=avenueSurvey(m,0,(en,zh)=>zh)
  assert.equal((diagram.match(/<path data-focus=/g)||[]).length,m.zones.size)
  for(const [,id] of diagram.matchAll(/<g data-focus="(\d+)"/g))assert(m.zones.has(+id))
  assert(!j.enter(point(cell(512)),0).ok)
  assert(!j.enter(point(cell(414)),0).ok)
  const lip=point(w.cellar)
  m.walk(lip,0,-7.6)
  assert(m.at(lip.x,lip.z,lip.y)===w.cellar)
  enter(w.gate.trigger)
  assert(!j.passage()&&!j.interact().ok)
  enter(cell(7))
  const hp=j.state.hp
  assert(!j.barrage(point(cell(7)),4.21)&&j.barrage(point(cell(7)),1.8))
  assert.equal(j.state.hp,hp-Math.ceil(j.state.maxhp*.1))
  assert(!j.barrage(point(cell(98)),6))
  enter(w.wind.trigger)
  assert(j.interact().ok&&!j.barrage(point(cell(7)),6))
  enter(w.gate.trigger)
  assert(!j.interact().ok&&!j.passage())
  for(const g of w.seals){
    const e=g.edge,back=g.trigger===e.cell?e.other:e.cell
    assert(!m.clear(e.x,e.z,.29,0,e.h))
    enter(back)
    assert(!j.prompt().startsWith('解开'))
    enter(g.trigger)
    assert(j.interact().cut&&g.open&&m.clear(e.x,e.z,.29,0,e.h))
    walk(m,point(g.trigger),point(back))
    walk(m,point(back),point(g.trigger))
  }
  enter(cell(100))
  assert(j.interact().rest)
  const anchor={...j.place}
  const checkpoint=JSON.stringify(j.record().events)
  enter(w.cup.trigger)
  assert(j.interact().cut&&m.zones.get(414).cells.every(t=>m.clear(t.x,t.z,.29,0,t.h)))
  enter(w.gate.trigger)
  assert(j.interact().cut)
  enter(w.hoist.trigger)
  assert(j.interact().cut)
  enter(m.zones.get(527).cells.find(t=>t.u===81))
  assert.equal(j.prompt(),'查看水脉沉闸')
  assert(!j.interact().ok&&!j.passage()&&j.state.zone===0)
  enter(w.postern.trigger)
  assert(j.interact().cut)
  through(j)
  const resumed=newRun(16,storage)
  resumed.begin()
  assert(resumed.area(0).curtain.devices.every(g=>g.open))
  assert.equal(resumed.state.node,68)
  assert(resumed.travel(0,point(cell(43)),0).ok)
  assert(resumed.interact().ok)
  resumed.state.hp=1
  for(let i=0;resumed.state.battle&&i<16;i++){
    resumed.state.battle.heat=100
    assert(resumed.dispatch({type:'endTurn'}).ok)
  }
  assert(resumed.state.gameOver)
  const retry=newRun(16,storage)
  retry.begin()
  assert.deepEqual(retry.leave(),anchor)
  assert.equal(JSON.stringify(retry.record().events),checkpoint)
  assert.equal(retry.record().cells.length,retry.map.zones.get(100).cells.length)
  const r=retry.map.curtain
  assert(r.wind.open&&r.seals.every(g=>g.open))
  assert(!r.gate.open&&!r.cup.open&&!r.hoist.open&&!r.postern.open)
  assert(!retry.travel(1,point(retry.area(1).ports[0].cell),0).ok)
  for(const drained of [false,true]){
    const run=newRun(16,null),cup=run.map.curtain.cup,guard=run.map.zones.get(107)
    run.begin()
    if(drained){
      assert(run.enter(point(cup.trigger),0).ok&&run.interact().ok)
    }
    assert(run.enter(point(guard.cells.find(t=>t.cell===guard.guard)),0).ok)
    assert.equal(run.state.battle.enemies.length,drained?1:2)
  }
}

// Arrive before visiting the avenue. Venting cannot replace the inside bolt.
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
  for(const g of [w.hoist,w.postern,w.sluice])operate(g)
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
  const lip=m.zones.get(1).cells[0]
  assert(j.enter(point(lip),0).ok)
  assert(!j.travel(9,point(lip.zone.center),0).ok)
  assert(j.enter(point(m.zones.get(1).center),0).ok&&j.interact().rest)
  const anchor={...j.place}
  // A v2 character can be standing on a retired stair with a different
  // checkpoint. Move both once, and leave new mid-flight saves alone.
  const key='eclipse.moonlit.rpg.v3',old=JSON.parse(data[key])
  for(const at of [old.state,old.state.checkpoint])at.roomExploration.cellarRevision=2
  old.place.x=old.place.z=0
  const fromHall=newRun(16,{...data,[key]:JSON.stringify(old)})
  assert(!fromHall.error&&fromHall.begin().z===m.zones.get(1).center.z)
  for(const at of [old.state,old.state.checkpoint])delete at.roomExploration.cellarRevision
  old.state.node=556
  old.state.visited['9:556']=true
  old.state.roomExploration.rooms['9:556']=structuredClone(old.state.roomExploration.rooms['9:1'])
  const memory={...data,[key]:JSON.stringify(old)}
  const moved=newRun(16,memory)
  assert(!moved.error&&moved.state.node===79&&!moved.state.visited['9:556'])
  assert.equal(moved.begin().x,m.zones.get(79).x)
  assert.equal(moved.state.checkpoint.node,1)
  const stair=m.zones.get(8).cells.find(t=>t.step)
  assert(moved.enter(point(stair),0).ok)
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
