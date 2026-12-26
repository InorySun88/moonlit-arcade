import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap,span} from './dist/area.js'
import {minimap,floorAt} from './dist/atlas.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {loadTestRules} from './load-test-rules.mjs'
import {saveSlot,eraseSave} from './dist/save-slots.js'
import {rise} from './dist/tower.js'
import {altarPages,altarPageIndex} from './dist/altar-story.js'

const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js'),world=JSON.parse(read('rules/world-map.json'))
const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
const journey=mode=>createJourney(world,buildMap(JSON.parse(read('area.json'))),storage,611,mode)

// Observe the production HUD's terrain raster rather than reimplementing its topology.
function hud(j){
  const raster=new Uint8Array(128*128),background=new Set(),front=new Set(),segments=[]
  const noop=()=>{},surface=back=>{
    const glyphs=back?background:front
    let path=[]
    const ctx=new Proxy({clearRect(){if(back)raster.fill(0);else segments.length=0;glyphs.clear()},
      beginPath(){path=[]},lineTo(x,z){path.push([x,z])},
      stroke(){glyphs.add(this.strokeStyle);if(this.strokeStyle==='#ffe094')segments.push(...path)},
      fill(){glyphs.add(this.fillStyle)},fillRect(x,y,w,h){
        glyphs.add(this.fillStyle)
        const tint=this.fillStyle==='#728fa2'?2:this.fillStyle==='#425b71'?1:0
        if(back&&tint&&h===1)raster.fill(tint,128*y+x,128*y+x+w)
      }},{get:(o,k)=>k in o?o[k]:noop})
    return {width:360,height:360,getContext:()=>ctx,addEventListener:noop}
  }
  const button={firstElementChild:surface(false),lastElementChild:{},classList:{toggle:noop}}
  globalThis.document={getElementById:()=>button,createElement:()=>surface(true)}
  const radar=minimap(j);delete globalThis.document
  return (map,t,{player=t,yaw=0,tree=null,gate=0}={})=>{
    const p={x:t.x,y:t.h,z:t.z},actor=player===t?p:player&&{x:player.x,y:player.h,z:player.z}
    const level=floorAt(map,t,t.x,t.z,t.h),h=(level-1)*rise,den=(map.survey?8:16)/span
    radar(map,p,t.id,level,actor,Math.PI,yaw,tree,gate)
    const cx=Math.round(p.x/span)*span,cz=Math.round(p.z/span)*span,seen=new Map()
    for(let row=0;row<128;row++)for(let col=0;col<128;col++){
      const x=cx+(col-63.5)/den,z=cz+(row-63.5)/den,v=map.at(x,z,h)
      if(v?.id==null||floorAt(map,v,x,z,h)!==level||!map.clear(x,z,.29,0,h))continue
      const counts=seen.get(v.id)||[0,0,0];counts[raster[row*128+col]]++;seen.set(v.id,counts)
    }
    return {seen,glyphs:new Set([...background,...front]),segments:[...segments]}
  }
}
function pixel(draw,id,tint){
  const c=draw.seen.get(id)
  assert(c&&c[tint]>0&&c.every((n,i)=>i===tint||!n),'room '+id+' expected only '+tint+' pixels; got '+c)
}
function walk(j,pos,target){
  const map=j.map,route=wallDirections(map,target),here=()=>map.at(pos.x,pos.z,pos.y)
  let next=route.get(here())?.to
  for(let n=0;n<2500&&next;n++){
    const dx=next.x-pos.x,dz=next.z-pos.z,d=Math.hypot(dx,dz)
    if(d<.11){if(next===target)break;next=route.get(next)?.to;continue}
    map.walk(pos,.1*dx/d,.1*dz/d,.29,(x,z,from)=>j.guardBoundary(x,z,from))
    j.enter(pos,Math.atan2(dx,-dz))
    if(j.state.battle){
      const at=here()
      for(let n=0;j.state.battle&&n<500;n++)assert(j.dispatch({type:'auto'}).ok)
      assert.equal(j.receipt?.outcome,'win');j.leave();j.enter(pos,0)
      const advance=()=>{while(j.state.altarPromise&&!j.waitingPrayer)
        assert(j.altarPage(altarPages[altarPageIndex(j.state.altarPromise.page)].step,1))}
      advance()
      if(j.waitingPrayer){
        walk(j,pos,map.zones.get(0).cells[0]);assert(j.interact().prayer)
        advance();walk(j,pos,at)
      }
    }
  }
  assert.equal(here(),target,'door did not physically lead to '+target.id)
}
for(const mode of ['challenge','all-cards']){
  const j=journey(mode),map=j.map,draw=hud(j),pos={...j.begin({newGame:true})}
  const spawn=map.at(pos.x,pos.z,pos.y),r=id=>map.zones.get(id).cells[0]
  j.enter(pos,0);assert.equal(spawn.id,0)
  const initial=draw(map,spawn);pixel(initial,0,2);pixel(initial,1,1);pixel(initial,2,0);pixel(initial,663,0)
  // Turn one's back to the real doorway: no camera-based discovery.
  const turned=draw(map,spawn,{yaw:Math.PI});assert.deepEqual(turned.seen,initial.seen)
  const adjacent=draw(map,r(1),{player:spawn}),other=draw(map,r(2),{player:null})
  pixel(adjacent,1,1);pixel(adjacent,2,0);pixel(other,2,0)
  assert.equal(j.state.visited['0:2'],undefined)
  const way=wallDirections(map,r(2)),path=draw(map,spawn,{tree:way}).segments
  assert(path.length>0)
  for(const [u,v] of path){
    const scale=16/span*240/128,at=map.at(spawn.x+u/scale,spawn.z+v/scale,spawn.h)
    assert([0,1].includes(at?.id),'guideline leaked into undiscovered room '+at?.id)
  }
  walk(j,pos,r(2));walk(j,pos,spawn)
  assert(j.state.visited['0:2']);pixel(draw(map,spawn),2,1)
  j.save(pos,0);j.suspend()
  const continued=journey(mode);assert(!continued.blocked&&!continued.incompatible);continued.begin()
  const restored=continued.map,rs=restored.at(pos.x,pos.z,pos.y)
  const resumedHUD=hud(continued);pixel(resumedHUD(restored,rs),2,1)
  const blank=mode==='challenge'?'all-cards':'challenge'
  if(!values.has(saveSlot(blank))){const fresh=journey(blank);fresh.begin();pixel(hud(fresh)(fresh.map,rs),2,0);fresh.suspend();values.delete(saveSlot(blank))}
  // Old/other-floor room ids, pending first-cell records, and closed walls do not
  // create map knowledge. Behind the intact postal wall is not a passable next door.
  const post=r(637),crack=map.curtain.breach,before=draw(map,post)
  pixel(before,38,0);pixel(before,636,1)
  crack.open=true;const opened=draw(map,post,{gate:1});pixel(opened,38,1);crack.open=false
  const guard=map.zones.get(5).bossTile
  const scout=draw(map,guard,{player:post})
  assert(!scout.glyphs.has('#ff747b'));assert(draw(map,guard).glyphs.has('#ff747b'))
  // The Scarlet Cellar samples a different raster and includes hall links which
  // are not arches. Nearby unmapped chambers must not appear on that painter either.
  const cellar=j.area(9),ct=cellar.zones.get(0).cells[0],cs=draw(cellar,ct)
  pixel(cs,0,2);pixel(cs,112,1);pixel(cs,95,0);pixel(cs,114,0)
  // A scouting camera over an unopened chest, a mirror, or a staircase must
  // not reveal those glyphs in a district the player has never entered.
  const chest=[...cellar.zones.values()].find(z=>z.type==='宝箱'&&z.caches?.length).caches[0]
  for(const [t,ink] of [[chest,'#ffe29a'],[cellar.vintage.mirrors[0].origin,'#87f5ff'],
                          [[...cellar.tiles.values()].find(t=>t.step),'#112538']]){
    assert(!draw(cellar,t,{player:null}).glyphs.has(ink),'remote HUD exposed '+ink)
    assert(draw(cellar,t).glyphs.has(ink),'missing local glyph: '+ink)
  }
  const stacked=[...map.tiles.values()].find(t=>t.above&&t.zone.level!==t.above.zone.level&&t.id!==t.above.id)
  assert(stacked);pixel(draw(map,stacked),stacked.id,2);pixel(draw(map,stacked.above),stacked.above.id,2)
  // A title-screen reset reuses its existing radar. Erasing this slot must not
  // carry the already coloured room into the new save.
  eraseSave(storage,mode);continued.afterErase(false);continued.begin({newGame:true})
  pixel(resumedHUD(continued.map,continued.map.zones.get(0).cells[0]),2,0)
  continued.suspend()
}
console.log('HUD discovery: both slots can walk out and return, retain visited rooms on Continue, and hide unseen terrain and markers behind walls and across floors on both painters.')
