import assert from 'node:assert/strict'
import {wallDirections,crossed} from './dist/outer-wall-plan.js'
import {avenueSurvey} from './dist/avenue-map.js'

const point=t=>({x:t.x,y:t.h,z:t.z})
const store=()=>({getItem(k){return this[k]},setItem(k,v){this[k]=v}})
function through(j){
  const a=j.passage()
  assert(a,'No open passage in '+j.current().name)
  const b=j.area(a.to).ports.find(q=>q.to===j.state.zone&&q.room===a.dest&&q.dest===a.room)
  assert(j.travel(a.to,point(b.cell),b.yaw+Math.PI).ok)
  assert(j.passage()===b,'Return gate mismatch')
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
      walk(m,p,point(q),v=>{
        const change=j.enter(v,0)
        if(change){
          assert(change.ok,change.reason)
          if(s.battle){
            for(let turn=0;s.battle&&turn<105;turn++)assert(j.dispatch({type:'auto'}).ok)
            assert.equal(j.receipt?.outcome,'win',j.current().name)
            wins++
            j.leave()
            j.enter(v,0)
          }
          if(j.prompt()==='休息并存档'&&(s.checkpoint.zone!==s.zone||s.checkpoint.node!==s.node))
            assert(j.interact().rest)
        }
        j.barrage(v,.021)
      })
      p=point(q)
    }
    step(here)
    while(here!==t){
      here=way.get(here).to
      step(here)
      steps++
    }
  }
  const operate=g=>{
    reach(g.trigger)
    const r=j.interact()
    assert(r.ok&&g.open,r.reason||g.name)
  }
  assert(!j.travel(1,point(a.ports[0].cell),0).ok)
  assert(!j.travel(6,point(j.area(6).zones.get(1).cells[0]),0).ok)
  assert(!j.travel(0,point(w.gate.trigger),0).ok)
  assert(!j.travel(0,point(w.postern.trigger),0).ok)
  if(route==='cellar'||route==='wax'){
    operate(w.hoist)
    if(route==='wax')reach(j.map.zones.get(516).cells[3])
    operate(w.postern)
    assert(!j.travel(1,point(a.ports[0].cell),0).ok)
    p=through(j)
    assert.equal(s.node,68)
    assert(!j.travel(0,point(w.gate.trigger),0).ok)
    assert(!j.travel(1,point(a.ports[0].cell),0).ok)
    p=through(j)
    assert.equal(s.node,534)
    p=through(j)
    reach(a.ports[0].cell)
    assert(!j.passage()&&j.prompt().includes('横闩'))
    assert(j.interact().ok&&w.gate.open)
    assert(!w.wind.open&&!w.cup.open,'Inside bolt changed the outside machinery')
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

export function checkWall(newRun,walk){
  for(const way of ['west','east','cellar','wax'])journey(newRun(782347,null),way,walk)
  const storage=store(),j=newRun(16,storage),m=j.map,w=m.curtain
  j.begin()
  const cell=id=>m.zones.get(id).cells[0]
  const enter=t=>assert(j.enter(point(t),0)?.ok,'Enter '+t.id)
  assert.deepEqual(Array.from(m.ports,p=>[p.room,p.dest,p.cell.id]),[[8,0,8],[534,68,534]])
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
