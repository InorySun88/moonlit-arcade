import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap,span} from './dist/area.js'
import {minimap,floorAt} from './dist/atlas.js'
import {cellarDirections} from './dist/cellar-floor.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js'),world=JSON.parse(read('rules/world-map.json'))
const kit=solidKit(JSON.parse(read('sculta.json')))
const point=t=>({x:t.x,y:t.h,z:t.z})

// A newly constructed HUD always reads the entire footprint; use it as the
// oracle without hiding map.vintage (which would hide its actual markers too).
function canvasHUD(source){
  const log=[],add=(...a)=>log.push(JSON.stringify(a.map(v=>v?.canvas?'bitmap':v)))
  function surface(name){
    const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:(...args)=>add(name,k,...args),
      set:(o,k,v)=>{o[k]=v;add(name,k,v);return true}})
    return {canvas:true,width:360,height:360,getContext:()=>ctx,addEventListener(k,f){this[k]=f}}
  }
  const button={firstElementChild:surface('front'),lastElementChild:{},classList:{toggle:(...args)=>add(...args)}}
  globalThis.document={getElementById:()=>button,createElement:()=>surface('ground')}
  const radar=minimap(source);delete globalThis.document
  return (map,t,p,level,gates)=>{
    log.length=0;radar(map,p,t.id,level,p,0,0,null,gates)
    return JSON.stringify([log,button.lastElementChild.textContent])
  }
}
function mount(map){
  const scene=new T.Scene()
  return buildCastle(scene,map,kit,lighting(scene,{}))
}
for(const mode of ['challenge','all-cards']){
  const journey=createJourney(world,buildMap(JSON.parse(read('area.json'))),null,221,mode)
  journey.begin({newGame:true})
  const outer=journey.area(0),map=journey.area(9),chapel=journey.area(2),archive=journey.area(3)
  mount(outer);const cellarWorld=mount(map);mount(chapel);mount(archive)
  // Stage discovery and gate receipts at the HUD consumer. The campaign
  // travel/reward producers have their own journey checks; walking here uses
  // the actual painted collision, stairs and doors, never teleporting across
  // cellar interiors or replacing the geometry to obtain a cache hit.
  const source={state:journey.state,revision:0,clearedBoss:()=>false,unopened:()=>true}
  const draw=canvasHUD(source),counts={samples:0,shift:0,floor:0,chapelShift:0}
  const gateBits=m=>m.survey?m.survey.devices.reduce((n,g)=>n|(g.open?g.bit:0),0)|(m.vintage?.home.open?8192:0):m.curtain?.revision??0
  let calls=0,measuring=false
  for(const m of [outer,map,chapel,archive]){
    const raw=m.at;m.at=(...args)=>{if(measuring)calls++;return raw(...args)}
  }
  let previous
  function check(m,p,{force=false,full=false,stationary=false}={}){
    const t=m.at(p.x,p.z,p.y),level=floorAt(m,t,p.x,p.z,p.y)
    assert(t&&Number.isFinite(level),'walk left authored geometry')
    const key=m.area.id+':'+t.id
    if(!source.state.visited[key]){source.state.visited[key]=true;source.revision++}
    const gates=gateBits(m),x=Math.round(p.x/span),z=Math.round(p.z/span)
    const stamp=[key,level,x,z,gates,source.revision].join('/')
    if(!force&&stamp===previous?.stamp)return
    const discovery=JSON.stringify(source.state.visited)
    calls=0;measuring=true;const a=draw(m,t,p,level,gates);measuring=false
    const n=calls,cold=canvasHUD(source)(m,t,p,level,gates)
    assert.equal(a,cold,mode+' stale minimap at '+stamp)
    assert.equal(JSON.stringify(source.state.visited),discovery,'HUD altered discovery')
    const same=previous?.map===m
    if(full||!same||previous.level!==level){
      // The older 16-sample outer-wall cache is intentionally independent.
      if(m!==outer||full)assert(n>=16384,mode+' stale terrain after floor/map/gate change: '+n)
      if(m===map&&same&&previous.level!==level)counts.floor++
    }else if(stationary)assert(n<256,'stationary recolour sampled terrain: '+n)
    else if((m===map||m===chapel)&&gates===previous.gates&&Math.abs(previous.x-x)+Math.abs(previous.z-z)===1){
      assert(n>=1024&&n<2048,mode+' resampled unchanged footprint: '+n)
      if(m===chapel)counts.chapelShift++;else counts.shift++
    }
    previous={map:m,stamp,x,z,level,gates};counts.samples++
  }
  // Reuse one HUD on the actual paired entrance and return. Staging the port
  // endpoints isolates map identity invalidation from campaign authorization.
  const from=outer.ports.find(p=>p.to===9&&p.room===527),to=map.ports.find(p=>p.to===0&&p.room===0)
  assert.equal(from.dest,to.room);assert.equal(to.dest,from.room)
  check(outer,point(from.cell))
  let pos=point(to.cell)
  const here=()=>map.at(pos.x,pos.z,pos.y)
  check(map,pos)
  function walk(t){
    const dx=t.x-pos.x,dz=t.z-pos.z,n=Math.ceil(Math.hypot(dx,dz)/.20)
    for(let i=0;i<n;i++){map.walk(pos,dx/n,dz/n,.29);check(map,pos)}
    assert(Math.hypot(pos.x-t.x,pos.z-t.z)<.01&&here()===t,mode+' blocked at '+t.id+'/'+t.cell)
  }
  function reach(t){
    const path=cellarDirections(t,false)
    assert(path.has(here()),'no open route to '+t.id)
    walk(here())
    for(let n=0;here()!==t;n++){
      assert(n<2000,'route loop');const next=path.get(here())?.to;assert(next)
      walk(next)
    }
  }
  for(const id of [101,0,1,95,102,103])reach(map.zones.get(id).center)
  assert(counts.floor>=2,'must walk two real cellar stairs')
  source.revision++;check(map,pos,{force:true,stationary:true})
  for(const id of [33,48]){
    const g=map.vintage.devices.find(g=>g.id===id),e=g.edge
    assert(g&&!g.open);reach(g.trigger)
    assert(!map.clear(e.x,e.z,.29,0,e.h),'closed gate passed collision')
    g.open=true;check(map,pos,{force:true,full:true})
    assert(map.clear(e.x,e.z,.29,0,e.h),'open gate failed') // HUD sees the unlock immediately
    // This HUD walk stages a settled shortcut instead of running a render loop.
    if(e.bridge)cellarWorld.update(new T.Vector3(pos.x,pos.y+1.68,pos.z),0)
    for(const t of [e.cell,e.other,e.cell,e.other])reach(t)
    // Toggle under the same viewport again (not a gameplay shortcut) to
    // verify that the cached static footprint cannot survive a gate revision.
    g.open=false;check(map,pos,{force:true,full:true})
    g.open=true;check(map,pos,{force:true,full:true})
  }
  const t=here(),b=map.block(t.x+10000,t.z,2,2,10);b.layer=t.h
  map.index();check(map,pos,{force:true,full:true})
  b.x=t.x;map.index();assert(!map.clear(t.x,t.z,.29,0,t.h))
  check(map,pos,{force:true,full:true})
  map.blocks.pop();map.index();check(map,pos,{force:true,full:true})
  // Check the Chapel's real bell rope, its return from the other side, and
  // two heights of the same authored stair. Each reference HUD starts cold.
  const bell=chapel.chapel.devices.find(g=>g.id===82),edge=bell.edge
  assert.equal(bell.open,false)
  check(chapel,point(bell.trigger))
  source.revision++;check(chapel,point(bell.trigger),{force:true,stationary:true})
  assert(!chapel.clear(edge.x,edge.z,.29,0,edge.h),'closed chapel gate passed')
  bell.open=true;check(chapel,point(bell.trigger),{force:true,full:true})
  assert(chapel.clear(edge.x,edge.z,.29,0,edge.h),'open chapel gate blocked')
  check(chapel,point(edge.cell));check(chapel,point(edge.other));check(chapel,point(edge.cell))
  bell.open=false;check(chapel,point(edge.cell),{force:true,full:true})
  const stairCell=chapel.zones.get(15).cells.find(t=>t.cell===17),ramp=stairCell.step
  const onRamp=d=>{
    const x=stairCell.x+ramp.dx*d*span,z=stairCell.z+ramp.dz*d*span
    const y=chapel.floor(x,z,false,stairCell.h)
    assert.equal(chapel.at(x,z,y),stairCell)
    return {x,y,z}
  }
  const lower=onRamp(-.45),upper=onRamp(.45)
  assert.notEqual(floorAt(chapel,stairCell,lower.x,lower.z,lower.y),
    floorAt(chapel,stairCell,upper.x,upper.z,upper.y),'real Chapel stair must cross floors')
  check(chapel,lower);check(chapel,upper,{full:true});check(chapel,lower,{full:true})
  // Reindex without moving, visiting, or changing the bell. The static
  // footprint cannot survive collision rebuilt under the same Chapel frame.
  chapel.index();check(chapel,lower,{force:true,full:true})
  assert(counts.chapelShift,'no warm Chapel viewport tested')
  // Keep a negative control in a distinct, unoptimized surveyed district:
  // a warm adjacent Archive cell still samples the entire footprint.
  const a=[...archive.tiles.values()].find(t=>!t.step&&t.links.some(l=>!l.gate&&!l.to.step&&l.to.h===t.h))
  const c=a.links.find(l=>!l.gate&&!l.to.step&&l.to.h===a.h).to
  check(archive,point(a));check(archive,point(c),{full:true})
  check(chapel,point(edge.cell),{full:true})
  check(map,pos)
  reach(to.cell);check(outer,point(from.cell));check(map,point(to.cell))
  assert(counts.shift>100,'the walk did not exercise overlapping viewports')
  console.log('Cellar/Chapel '+mode+': '+counts.samples+' exact draws; warm shifts '+counts.shift+'/'+counts.chapelShift+'; '+counts.floor+' cellar floor invalidations.')
}
