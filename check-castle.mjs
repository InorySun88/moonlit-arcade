import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from './dist/vendor/three.js'
import {buildCastle} from './dist/castle.js'
import {span} from './dist/area.js'
import {impactTime} from './dist/avenue-plan.js'
import {lighting} from './dist/light.js'
import {liftCar} from './dist/lift.js'
import {solidKit} from './dist/geometry.js'
import {castellans} from './dist/rules/castellans.js'

function walk(map,start,end,arrive){
  const p={...start},dx=end.x-start.x,dz=end.z-start.z
  const steps=Math.ceil(Math.hypot(dx,dz)/.09)
  for(let i=0;i<steps;i++){
    map.walk(p,dx/steps,dz/steps)
    arrive?.(p)
  }
  assert(Math.hypot(p.x-end.x,p.z-end.z,p.y-end.y)<.04,
    map.area.name+' blocked between '+[start.x,start.z,start.y]+' and '+[end.x,end.z,end.y])
}
const point=t=>({x:t.x,y:t.h,z:t.z})
function walkRooms(map){
  const reached=new Set(),queue=[map.zones.get(0).cells[0]]
  while(queue.length){
    const t=queue.pop()
    if(reached.has(t))continue
    reached.add(t)
    for(const [dx,dz] of [[span,0],[-span,0],[0,span],[0,-span]]){
      const dest=map.at(t.x+dx,t.z+dz)
      if(dest?.bridgeGate&&!dest.bridgeGate.open)continue
      if(dest?.id!==t.id&&!map.arches.some(a=>a.cell===t&&a.other===dest||a.cell===dest&&a.other===t))continue
      walk(map,point(t),point(dest))
      queue.push(dest)
    }
  }
  return reached.size
}
function explore(map,kit){
  const scene=new T.Scene(),lights=lighting(scene,{})
  const castle=buildCastle(scene,map,kit,lights),lift=liftCar(scene,map,kit)
  if(map.area.id===1){
    assert.equal(walkRooms(map),205) // Only the two raised leaves are inaccessible.
    for(const g of map.batteries)g.open=true
  }
  assert.equal(walkRooms(map),map.tiles.size,map.area.name)
  const {stops}=map.lift
  for(const s of stops){
    const player=new T.Vector3(s.x,s.h,s.z),camera=new T.PerspectiveCamera()
    const to=stops[s.level%stops.length]
    const ride=lift.ride(s.level,to.level,player.clone())
    for(let j=0;j<100&&!ride(.08,player,camera);j++)assert(camera.matrixWorld.elements.every(Number.isFinite))
    assert(map.at(player.x,player.z,player.y).landing)
    assert.equal(player.y,to.h)
    castle.update(player)
    if(!map.area.id)continue // The first tower's offset stair routes are exercised in check.mjs.
    const path=[point(s),{x:s.x,y:s.h,z:15.26},{x:s.exit,y:s.h,z:15.26},{x:s.exit,y:s.h,z:7.6}]
    for(let i=1;i<path.length;i++){
      walk(map,path[i-1],path[i])
      walk(map,path[i],path[i-1])
    }
    assert(map.at(s.exit,12.77,s.h).bridge)
  }
  for(const x of castle.stages)castle.update(new T.Vector3(x,1.6,0))
  scene.traverse(m=>{
    if(m.isInstancedMesh)assert(m.instanceMatrix.array.every(Number.isFinite),map.area.name)
  })
}

const memory=()=>({getItem(k){return this[k]},setItem(k,v){this[k]=v}})
const avenueCell=(map,id,cell)=>point(map.zones.get(id).cells.find(t=>t.cell===cell))
function cut(j,id,cell){
  assert(j.travel(1,avenueCell(j.area(1),id,cell),0).ok)
  assert(j.interact().cut)
}
function avenue(newRun,slot){
  const store=memory(),j=newRun(16,store),m=j.area(1)
  j.begin()
  assert.deepEqual([m.zones.size,m.tiles.size,m.arches.length],[67,207,78])
  assert.deepEqual(Array.from(m.ports,p=>[p.room,p.to,p.dest,p.cell.h]),[[0,0,8,0],[43,2,1,0],[20,8,0,0],[1,7,0,0]])
  assert.deepEqual(m.batteries.map(g=>[g.room,g.cell,g.bridge]),[[15,1,65],[22,2,66]])
  walk(m,avenueCell(m,0,2),avenueCell(m,43,1))
  for(const x of [-span,span])walk(m,{x,y:0,z:-3*span},{x,y:0,z:-10*span})
  // Walk the lines printed in routes.svg, with no room jumps after the south gate.
  for(const [cutMask,path] of [
    [0,[[0,17]]],
    [4,[[0,1],[-3,1],[-3,2],[-4,2],[-4,5],[-5,5],[-5,10],[0,10],[0,17]]],
    [8,[[0,1],[5,1],[5,5],[6,5],[6,11],[7,11],[6,11],[6,15],[2,15],[2,16],[0,16],[0,17]]]
  ]){
    const run=newRun(782347,null),state=run.state,front=[]
    let from=avenueCell(m,0,2),hits=0
    run.begin()
    assert(run.travel(1,from,0).ok)
    for(const [v,u] of path){
      const dest=point(m.tiles.get(u+','+(46+v)))
      walk(run.map,from,dest,p=>{
        if(run.enter(p,0)){
          if(state.battle){
            if([48,52].includes(state.node))front.push(state.node)
            for(let t=0;state.battle&&t<105;t++)assert(run.dispatch({type:'auto'}).ok)
            assert.equal(run.receipt?.outcome,'win')
            run.leave()
          }
          if(run.prompt().startsWith('斩断'))assert(run.interact().cut)
          if(run.prompt()==='休息并存档'&&state.checkpoint.node!==state.node)assert(run.interact().rest)
        }
        if(run.barrage(p,.021))hits++
      })
      from=dest
    }
    assert.equal(run.passage()?.to,2)
    assert.deepEqual(front,cutMask?[]:[48,52])
    assert.equal(state.roomExploration.avenueGates||0,cutMask)
    if(cutMask)assert.equal(hits,0)
  }
  // Both legacy coordinates still lie on the new map, in the wrong rooms.
  const rest=avenueCell(m,34,2),altar=avenueCell(m,12,2)
  assert(j.travel(1,rest,.4).ok&&j.interact().rest&&j.travel(1,altar,.4).ok)
  const old=JSON.parse(store[slot])
  delete old.avenueVersion
  old.place={x:-22.8,y:4.48,z:0,yaw:.4}
  old.checkpoint={x:-68.4,y:13.44,z:0,yaw:.4}
  const legacy={...store,[slot]:JSON.stringify(old)}
  assert.deepEqual(newRun(16,legacy).begin(),{...altar,yaw:.4})
  assert.deepEqual(JSON.parse(legacy[slot]).checkpoint,{...rest,yaw:.4})

  for(const [i,gun] of m.batteries.entries()){
    const horn=m.shortcuts[i],leaf=point(m.zones.get(gun.bridge).cells.find(t=>t.bridgeGate===gun))
    assert(!m.clear(leaf.x,leaf.z,.29)&&!j.travel(1,leaf,0).ok)
    assert(!m.clear(horn.x,horn.z,.29,1.4))
    const fire=x=>{gun.phase=impactTime-.01;return j.barrage({x,y:0,z:gun.line},.02)}
    const hp=j.state.hp
    assert(!fire(span)&&fire(0))
    assert.equal(j.state.hp,hp-Math.ceil(j.state.maxhp*.1))
    cut(j,gun.room,gun.cell)
    assert(!fire(0)&&m.clear(leaf.x,leaf.z,.29)&&j.travel(1,leaf,0).ok)
    assert(j.travel(1,{...horn.trigger,y:0},0).ok&&j.interact().horn===horn.side)
    const a={x:horn.x-span/2,y:0,z:horn.z},b={...a,x:a.x+span}
    walk(m,a,b);walk(m,b,a)
    const reload=newRun(16,store).area(1)
    for(const pair of [reload.batteries,reload.shortcuts])assert.deepEqual(pair.map(g=>g.open),[true,i===1])
  }
  // Each line protects all three lanes. Only disabling its own battery removes a guard.
  for(const [i,room] of [48,52].entries())for(const disabled of [0,1,2,3])for(const lane of [-1,0,1]){
    const run=newRun(782347,null)
    run.begin()
    if(disabled&1)cut(run,15,1)
    if(disabled&2)cut(run,22,2)
    assert(run.travel(1,avenueCell(m,room,4+i+lane),0).ok)
    const enemies=Array.from(run.state.battle.enemies,e=>e.monsterId)
    assert.deepEqual(enemies,(i?['mob_1_2','mob_1_6']:['mob_1_9','mob_1_5']).slice(0,disabled&(1<<i)?1:2))
    if(disabled||lane)continue
    for(let n=0;run.state.battle&&n<105;n++)assert(run.dispatch({type:'auto'}).ok)
    assert.equal(run.receipt?.outcome,'win')
    run.leave()
    assert(run.travel(1,avenueCell(m,room,3+i),0).ok&&!run.state.battle)
  }
}
function checkpoint(newRun){
  const store=memory(),j=newRun(16,store)
  j.begin()
  function visit(area,kind){
    const z=[...j.area(area).zones.values()].find(z=>z.type===kind)
    assert(j.travel(area,point(z.cells[0]),.38).ok)
    assert(j.interact().ok)
  }
  cut(j,15,1)
  assert(j.travel(1,avenueCell(j.area(1),49,2),0).ok&&j.interact().horn===1)
  visit(5,'休息')
  const anchor={...j.place}
  cut(j,22,2)
  assert(j.travel(1,avenueCell(j.area(1),54,2),0).ok&&j.interact().horn===-1)
  visit(7,'主Boss')
  j.state.hp=1
  for(let i=0;i<12&&j.state.battle;i++){
    j.state.battle.heat=100
    assert(j.dispatch({type:'endTurn'}).ok)
  }
  assert(j.state.gameOver)
  const after=newRun(16,store)
  after.begin()
  assert.equal(after.receipt.outcome,'lose')
  assert.deepEqual(after.leave(),anchor)
  for(const run of [after,newRun(16,store)]){
    assert.deepEqual(run.area(1).batteries.map(g=>g.open),[true,false])
    assert.deepEqual(run.area(1).shortcuts.map(g=>g.open),[false,true])
    assert.equal(run.state.zone,5)
    assert.equal(run.map.area.id,5)
    assert(run.state.hp>0&&!run.state.gameOver)
    assert.equal(run.map.at(anchor.x,anchor.z,anchor.y).id,run.state.node)
  }
}

export function checkCastle(newRun,world,slot,G){
  const trip=newRun(16,null),kit=solidKit(JSON.parse(fs.readFileSync('dist/sculta.json')))
  let doors=0,rooms=0,tiles=0,links=0,stops=0
  for(const z of world.zones){
    const map=trip.area(z.id)
    assert.equal(map.lift.stops.length,z.id+4)
    assert.equal(map.tiles.size,[...map.zones.values()].reduce((sum,r)=>sum+r.cells.length,0))
    for(const s of map.lift.stops)assert([...map.zones.values()].some(r=>r.level===s.level))
    explore(map,kit)
    for(const p of map.ports){
      const back=trip.area(p.to).ports.find(q=>q.to===z.id&&q.room===p.dest&&q.dest===p.room)
      assert(back?.cell&&Number.isFinite(back.yaw))
      links++
    }
    doors+=map.arches.length;tiles+=map.tiles.size;rooms+=map.zones.size;stops+=map.lift.stops.length
    if(!z.id)continue
    const posts=[...map.zones.values()].map(room=>trip.patrol(z.id,room)).filter(Boolean)
    assert.equal(new Set(posts.map(p=>G.court.patrolId(z.id,p.id,p.cell))).size,10)
    const p=posts[0]
    const test=newRun(3876,null)
    test.begin()
    assert(test.travel(z.id,point(p),0).ok)
    const enemies=test.state.battle.enemies
    assert.equal(enemies[0].monsterId,G.court.patrolId(z.id,p.id,p.cell))
    assert(enemies.every(e=>e.kind==='boss'&&castellans[e.monsterId].zone===z.id))
  }
  assert.deepEqual([rooms,tiles,doors,links,stops],[734,2856,844,24,72])
  const explorer=newRun(326,null),found=new Set()
  explorer.begin()
  for(const {id} of world.zones)for(const z of explorer.area(id).zones.values()){
    if(!z.name.includes('藏兵室「'))continue
    const last=z.cells.reduce((a,c)=>c.cell>a.cell?c:a)
    assert(explorer.travel(id,point(last),0).ok)
    assert.equal(explorer.prompt(),'开启宝箱',z.name)
    const item=explorer.interact().loot.items[0]
    assert(item?.slot==='weapon'&&z.name.includes('「'+item.name+'」'),z.name)
    assert.equal(item.templateId,explorer.current().vault)
    assert(!explorer.prompt())
    found.add(item.templateId)
  }
  assert.equal(found.size,35)
  const art=JSON.parse(fs.readFileSync('artwork.json')),files=art.castleBosses.portraits
  assert.equal(new Set(Object.values(files).map(f=>f.sourceSha256)).size,96)
  for(const id of Object.keys(castellans)){
    const path='dist/art/'+id+'.webp'
    assert.equal(art.localArt[path],undefined)
    assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),files[path].sha256)
    assert(G.MONSTERS[id].bossRules)
  }
  avenue(newRun,slot)
  checkpoint(newRun)
  console.log('Nine districts, 734 rooms, 844 doors, 12 gates and 72 lift stops checked.')
  if(process.argv.includes('--tour'))campaign(newRun,world,slot)
}

// Separate from walking tests. Use the in-game map travel and auto turns, no injected stats.
function campaign(newRun,world,slot){
  const store=memory(),j=newRun(782347,store),s=j.state,seen=new Set()
  j.begin()
  let count=0
  function win(){
    const b=s.battle
    for(let turn=0;s.battle&&turn<105;turn++){
      for(const e of b.enemies){
        if(e.reflectionOf){assert(e.kind==='reflection'&&e.actionCount===0);continue}
        seen.add(e.monsterId)
        assert(b.monsterData[e.monsterId].bossRules&&['boss','hidden'].includes(e.kind))
      }
      const r=j.dispatch({type:'auto'})
      assert(r.ok,r.reason)
    }
    assert.equal(j.receipt?.outcome,'win',s.zone+'/'+s.node+' '+b.name)
    count++;j.leave()
  }
  function go(id,t){
    assert(j.travel(id,point(t),0).ok)
    if(s.battle)win()
    if(j.map.batteries.some(g=>g.room===t.id&&g.cell===t.cell))assert(j.interact().cut)
    if(['开启宝箱','调查','触碰祭坛'].includes(j.prompt())){
      const r=j.interact()
      assert(r.ok,r.reason)
      if(s.battle)win()
    }
    if(j.prompt()==='休息并存档'&&s.checkpoint.node!==s.node)assert(j.interact().ok)
  }
  for(const {id} of world.zones){
    const map=j.area(id)
    for(const t of map.tiles.values())if(!t.zone.type.includes('Boss'))go(id,t)
    for(const room of map.zones.values())if(room.type.includes('Boss')){
      go(id,room.cells[0])
      const r=j.interact()
      assert(r.ok,r.reason)
      win()
    }
    const next=newRun(16,{...store})
    assert.equal(next.state.zone,id)
    assert.equal(next.state.node,s.node)
    assert(!next.error)
    console.log(map.area.name,'level',s.lv,'battles',count,'save length',store[slot].length)
  }
  assert.deepEqual([seen.size,Object.keys(s.bosses).length,Object.keys(s.trials).length],[127,9,9])
}
