import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from './dist/vendor/three.js'
import {buildCastle} from './dist/castle.js'
import {span} from './dist/area.js'
import {lighting} from './dist/light.js'
import {liftCar} from './dist/lift.js'
import {solidKit} from './dist/geometry.js'
import {castellans} from './dist/rules/castellans.js'

function walk(map,start,end){
  const p={...start},dx=end.x-start.x,dz=end.z-start.z
  const steps=Math.ceil(Math.hypot(dx,dz)/.09)
  for(let i=0;i<steps;i++)map.walk(p,dx/steps,dz/steps)
  assert(Math.hypot(p.x-end.x,p.z-end.z,p.y-end.y)<.04,
    map.area.name+' blocked between '+[start.x,start.z,start.y]+' and '+[end.x,end.z,end.y])
}
const point=t=>({x:t.x,y:t.h,z:t.z})
function explore(map,kit){
  const scene=new T.Scene(),lights=lighting(scene,{})
  const castle=buildCastle(scene,map,kit,lights),lift=liftCar(scene,map,kit)
  const reached=new Set(),queue=[map.zones.get(0).cells[0]]
  while(queue.length){
    const t=queue.pop()
    if(reached.has(t))continue
    reached.add(t)
    for(const [dx,dz] of [[span,0],[-span,0],[0,span],[0,-span]]){
      const dest=map.at(t.x+dx,t.z+dz)
      if(dest?.id!==t.id&&!map.arches.some(a=>a.cell===t&&a.other===dest||a.cell===dest&&a.other===t))continue
      walk(map,point(t),point(dest))
      queue.push(dest)
    }
  }
  assert.equal(reached.size,map.tiles.size,map.area.name)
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
function checkpoint(newRun){
  const store=memory(),j=newRun(16,store)
  j.begin()
  function visit(area,kind){
    const z=[...j.area(area).zones.values()].find(z=>z.type===kind)
    assert(j.travel(area,point(z.cells[0]),.38).ok)
    assert(j.interact().ok)
  }
  visit(5,'休息')
  const anchor={...j.place}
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
  assert.deepEqual([rooms,tiles,doors,links,stops],[732,2853,835,24,72])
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
  checkpoint(newRun)
  console.log('Nine districts, 732 rooms, 835 doors, 12 gates and 72 lift stops checked.')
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
