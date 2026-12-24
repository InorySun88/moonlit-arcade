import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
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
let samples=0
area.clear=(...args)=>{samples++;return clear(...args)}
function hud(){
  const log=[],surface=()=>{
    const ctx=new Proxy({},{
      get:(o,k)=>(...args)=>log.push(k+'('+args.filter(v=>typeof v!=='object')+')'),
      set:(o,k,v)=>log.push(k+'='+v)
    })
    return {width:360,height:360,getContext:()=>ctx,addEventListener(){}}
  }
  const button={firstElementChild:surface(),lastElementChild:{},classList:{toggle(){}}}
  globalThis.document={getElementById:()=>button,createElement:surface}
  const radar=minimap(journey)
  delete globalThis.document
  return (t,yaw=0)=>{
    const p={x:t.x,y:t.h,z:t.z}
    log.length=0
    radar(area,p,t.id,floorAt(area,t,t.x,t.z,t.h),p,0,yaw,null,area.curtain.revision)
    return log.join('\n')
  }
}
const walked=hud(),gates=area.curtain.devices
for(const g of gates)g.open=true
const path=wallDirections(area,area.curtain.jump.from)
let floors=0,cells=0
for(let t=area.zones.get(0).cells[0];t;t=path.get(t).to){
  samples=0
  const seen=walked(t),crossing=samples
  if(cells)assert.equal(crossing,0,'the next cell was not read ahead: '+t.id)
  assert.equal(seen,hud()(t),'minimap differs after walking to '+t.id)
  for(let i=1;i<50;i++)walked(t,i)
  const next=path.get(t).to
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
