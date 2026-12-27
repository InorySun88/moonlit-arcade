import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap,span} from './dist/area.js'
import {minimap,floorAt} from './dist/atlas.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {wallDirections} from './dist/outer-wall-plan.js'

// The minimap keeps its floor samples from cell to cell. Walking on must paint what a new
// minimap paints there, without sampling the whole view again in the frame that crosses.
const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js')
const kit=solidKit(JSON.parse(read('sculta.json')))
const journey=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221)
const area=journey.map,clear=area.clear
buildCastle(new T.Scene(),area,kit,lighting(new T.Scene(),{}))
journey.begin()
const at=area.at
let samples=0,lookups=0
area.at=(...args)=>{lookups++;return at(...args)}
area.clear=(...args)=>{samples++;return clear(...args)}
function hud(map=area,source=journey){
  const log=[],surface=()=>{
    const ctx=new Proxy({},{
      get:(o,k)=>(...args)=>log.push(k+'('+args.filter(v=>typeof v!=='object')+')'),
      set:(o,k,v)=>log.push(k+'='+v)
    })
    return {width:360,height:360,getContext:()=>ctx,addEventListener(k,f){this[k]=f}}
  }
  const button={firstElementChild:surface(),lastElementChild:{},classList:{toggle(){}}}
  globalThis.document={getElementById:()=>button,createElement:surface}
  const radar=minimap(source)
  delete globalThis.document
  const draw=(t,{x=t.x,z=t.z,yaw=0,heading=0,mode='walk',playerAt=t}={})=>{
    const p={x,y:t.h,z},player=mode==='walk'?p:mode==='local-camera'?{x:playerAt.x,y:playerAt.h,z:playerAt.z}:null
    log.length=0
    const gates=map.curtain?.revision??map.survey.devices.reduce((v,g)=>v|(g.open?g.bit:0),0)
    radar(map,p,t.id,floorAt(map,t,x,z,t.h),player,heading,yaw,null,gates)
    return log.join('\n')
  }
  draw.restoreHUD=()=>button.firstElementChild.contextrestored()
  return draw
}
// Start each probe with a cold minimap, before any movement can drain its queue.
// The local free camera needs one normal map.at lookup for the player's floor.
const tile=area.zones.get(3).cells[0],extra=[]
function probe(name,setup,actions){
  const draw=hud()
  draw(tile,setup)
  for(const [frame,options,hud,expectedAt=0] of actions){
    samples=lookups=0
    if(hud)draw.restoreHUD()
    draw(tile,options)
    if(samples||lookups!==expectedAt)extra.push([name,frame,lookups,samples])
  }
}
probe('stationary',{},[['still',{}],['HUD restore',{},true],['yaw',{yaw:.05}],['heading',{heading:.2}]])
probe('no player',{mode:'no-player'},Array.from({length:8},(_,i)=>
  ['camera '+i,{mode:'no-player',x:tile.x+.02*i,yaw:.05*(i+1)}]))
probe('switch camera',{},[['leave player',{mode:'local-camera',x:tile.x+.1},false,1],
  ['free camera moves',{mode:'local-camera',x:tile.x+.2,yaw:.05},false,1],['resume looking at player',{}]])
assert.deepEqual(extra,[],'non-walking frames sampled terrain: [case, frame, map.at, map.clear]')

const walked=hud(),gates=area.curtain.devices
for(const g of gates)g.open=true
const path=wallDirections(area,area.curtain.jump.from)
let floors=0,cells=0
for(let t=area.zones.get(0).cells[0];t;t=path.get(t).to){
  samples=0
  const seen=walked(t),crossing=samples
  if(cells)assert.equal(crossing,0,'the next cell was not read ahead: '+t.id)
  assert.equal(seen,hud()(t),'minimap differs after walking to '+t.id)
  const next=path.get(t).to
  if(next){
    // Walk towards the next tile, staying on this side of the cell boundary.
    const dx=next.x-t.x,dz=next.z-t.z,scale=Math.max(span,Math.abs(dx),Math.abs(dz))
    for(let i=1;i<50;i++){
      const f=span*.49*i/(49*scale)
      // The physical switchback/ladder changes floor at the same map cell. The
      // player moves along the flight, so the x/z input is not stationary.
      const stacked=dx===0&&dz===0&&next.h!==t.h
      walked(t,{x:t.x+(stacked?1.6:dx)*f,z:t.z+(stacked?.8:dz)*f})
    }
  }
  if(next&&next.zone.level!==t.zone.level)floors++
  cells++
}
assert(cells>40&&floors>1)
// A gate that closes or opens is read again even where the player has already been.
let repainted=0
for(const g of gates){
  const open=walked(g.trigger)
  g.open=false;area.curtain.revision++
  const closed=walked(g.trigger)
  if(closed!==open)repainted++
  assert.equal(closed,hud()(g.trigger),'stale samples at '+g.name)
  g.open=true;area.curtain.revision++
  assert.equal(walked(g.trigger),hud()(g.trigger))
}
assert(repainted>5,'closed gates must show: '+repainted)
console.log('Minimap: '+cells+' cells on foot match a new map; no floor samples when crossing.')

// Lower towers use an eight-sample footprint. Cross real doorways, discover the
// next room and backtrack; compare every Canvas command with the uncached survey raster.
for(const id of [10,11]){
  const map=journey.area(id),scene=new T.Scene()
  buildCastle(scene,map,kit,lighting(scene,{}))
  const source={state:{visited:{}},revision:0,clearedBoss:()=>false,unopened:()=>true}
  const uncached=new Proxy(map,{get:(m,k)=>(k==='keep'||k==='foundry')?undefined:m[k]})
  const draw=hud(map,source),raw=()=>hud(uncached,source)
  const sampleAt=map.at;let calls=0;map.at=(...args)=>{calls++;return sampleAt(...args)}
  const gate=map.survey.devices.find(g=>g.edge),start=map.ports.find(p=>p.to===1).cell
  const room=map.zones.get(start.id),from=room.cells.find(t=>t.links.some(l=>l.to.id!==t.id&&!l.gate&&l.to.h===t.h&&!l.to.step))
  assert(from,'tower has a level doorway')
  const to=from.links.find(l=>l.to.id!==from.id&&!l.gate&&l.to.h===from.h&&!l.to.step).to
  const visit=t=>{source.state.visited[id+':'+t.id]=true;source.revision++}
  const check=(t,{lo=0,hi=Infinity}={})=>{
    calls=0;const a=draw(t),n=calls
    assert(n>=lo&&n<=hi,'unexpected samples '+id+'/'+t.id+': '+n)
    assert.equal(a,raw()(t),'stale tower minimap: '+id+'/'+t.id)
  }
  const hidden=[...map.zones.values()].map(z=>z.center).find(t=>t.id!==from.id&&t.id!==to.id&&
    !t.zone.cells.some(c=>c.links.some(l=>l.to.id===from.id||l.to.id===to.id)))
  assert(hidden)
  const scout=playerAt=>({mode:'local-camera',playerAt})
  const closed=draw(to,scout(hidden));assert.equal(closed,raw()(to,scout(hidden)))
  const adjacent=draw(to,scout(from));assert.equal(adjacent,raw()(to,scout(from)))
  assert.notEqual(closed,adjacent,'an undiscovered adjacent room must differ from a remote hidden room')
  // An existing terrain cache must not keep the adjacent room visible for a remote actor.
  assert.equal(draw(to,scout(hidden)),closed)
  visit(from);check(from,{lo:1024,hi:1100})
  visit(to);check(to,{lo:1024,hi:1100})
  check(from,{lo:1024,hi:1100})
  // A stationary discovery or context refresh recolours, without resampling.
  source.revision++;check(from,{hi:1})
  const stair=map.steps[0]
  const landing=[...map.zones.values()].flatMap(z=>z.cells).find(t=>t.zone.level!==from.zone.level&&!t.step)
  assert(stair&&landing);visit(landing);check(landing,{lo:16384})
  // Test both ends and the midpoint of every authored stair, then backtrack one
  // landing on the same HUD. A blurred/gridded stair may never pick the wrong floor.
  const steps=new Map()
  for(const zone of map.zones.values())for(const t of zone.cells)if(t.step){
    if(!steps.has(t.step))steps.set(t.step,[])
    steps.get(t.step).push(t)
  }
  assert.equal(steps.size,map.steps.length)
  for(const route of steps.values()){
    route.sort((a,b)=>a.h-b.h)
    for(const t of [route[0],route[route.length>>1],route.at(-1),route[route.length>>1]]){
      visit(t);check(t)
    }
  }
  assert(gate);visit(gate.edge.cell);check(gate.edge.cell)
  gate.open=!gate.open;check(gate.edge.cell,{lo:16384})
  gate.open=!gate.open;check(gate.edge.cell,{lo:16384})
  // Reindexing may change an obstacle in place, with no room/position/door change.
  const centre=from;source.revision++;check(centre)
  const b=map.block(centre.x+10000,centre.z,3,3,10);b.layer=centre.h;map.index()
  check(centre,{lo:16384});b.x=centre.x;map.index();assert(!map.clear(centre.x,centre.z,.29,0,centre.h))
  check(centre,{lo:16384})
  map.at=sampleAt;map.blocks.pop();map.index()
}
console.log('Lower tower minimaps: room discovery, return, new floor, gates and collision reindex agree with uncached survey sampling.')
