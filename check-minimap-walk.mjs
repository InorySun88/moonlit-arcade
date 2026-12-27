import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap,span} from './dist/area.js'
import {minimap,floorAt,atlas} from './dist/atlas.js'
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
function hud(){
  const log=[],surface=()=>{
    const ctx=new Proxy({},{
      get:(o,k)=>(...args)=>log.push(k+'('+args.filter(v=>typeof v!=='object')+')'),
      set:(o,k,v)=>log.push(k+'='+v)
    })
    return {width:360,height:360,getContext:()=>ctx,addEventListener(k,f){this[k]=f}}
  }
  const button={firstElementChild:surface(),lastElementChild:{},classList:{toggle(){}}}
  globalThis.document={getElementById:()=>button,createElement:surface}
  const radar=minimap(journey)
  delete globalThis.document
  const draw=(t,{x=t.x,z=t.z,yaw=0,heading=0,mode='walk'}={})=>{
    const p={x,y:t.h,z},player=mode==='walk'?p:mode==='local-camera'?{x:t.x,y:t.h,z:t.z}:null
    log.length=0
    radar(area,p,t.id,floorAt(area,t,x,z,t.h),player,heading,yaw,null,area.curtain.revision)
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
      walked(t,{x:t.x+dx*f,z:t.z+dz*f})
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

// The complete named list must be usable in the reveal callback, without later work.
{
  const node=()=>{
    const own={},list=[],anything=new Proxy(()=>anything,{get:(o,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?()=>[].values():anything})
    return new Proxy(list,{
      get:(o,k)=>k in own?own[k]:k==='length'||k===Symbol.iterator||typeof k==='string'&&+k>=0?o[k]:
        k==='add'||k==='append'?(...a)=>{o.push(...a)}:k==='replaceChildren'?(...a)=>{o.splice(0,Infinity,...a)}:
        k==='querySelector'?()=>null:k==='querySelectorAll'?()=>[]:k==='children'||k==='options'?o:anything,
      set:(o,k,v)=>{own[k]=v;return true}
    })
  }

  const nodes={}
  let made=0
  globalThis.Option=function(text,value){this.textContent=text;this.value=value;made++}
  globalThis.document={getElementById:id=>nodes[id]??=node(),createElement:node}
  globalThis.innerHeight=390
  try{
    let locale='zh',revealCount=0
    const rooms=[...area.zones.values()],open=()=>atlas({trip:journey,map:area,currentRoom:0,currentFloor:1,
      txt:(en,zh)=>locale==='zh'?zh:en,preview:()=>false},()=>{
      assert.deepEqual(Array.from(nodes.roomPicker).slice(1).map(o=>o.value),rooms.map(z=>String(z.id)))
      assert.equal(nodes.roomPicker.selectedIndex,0)
      revealCount++
    })
    open()
    const built=made,initial=nodes.roomPicker[1]
    assert.equal(built,rooms.length+1)
    nodes.roomPicker.selectedIndex=3;open()
    assert.equal(made,built,'reopening a matching list should allocate no room options')
    assert.equal(nodes.roomPicker[1],initial)
    locale='en';open()
    assert.notEqual(nodes.roomPicker[1].textContent,initial.textContent)
    const renamed=rooms[0],original=renamed.en
    try{
      renamed.en='Changed <room> & name';open()
      assert(nodes.roomPicker[1].textContent.endsWith(renamed.en))
    }finally{renamed.en=original}
    assert.equal(revealCount,4)
  }finally{
    for(const k of ['document','Option','innerHeight'])delete globalThis[k]
  }
}
