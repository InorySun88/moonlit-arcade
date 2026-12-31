import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap,span} from './dist/area.js'
import {minimap,floorAt} from './dist/atlas.js'
import {operateWall,wallDirections} from './dist/outer-wall-plan.js'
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
  const raster=new Uint8Array(128*128),background=new Set(),front=new Set(),segments=[],stairs=[]
  const noop=()=>{},surface=back=>{
    const glyphs=back?background:front
    let path=[],origin=[0,0],stack=[]
    const ctx=new Proxy({clearRect(){if(back){raster.fill(0);stairs.length=0}else segments.length=0;glyphs.clear()},
      setTransform(){origin=[0,0]},save(){stack.push(origin)},restore(){origin=stack.pop()},
      translate(x,z){origin=[origin[0]+x,origin[1]+z]},
      beginPath(){path=[]},lineTo(x,z){path.push([x,z])},
      stroke(){glyphs.add(this.strokeStyle);if(this.strokeStyle==='#ffe094')segments.push(...path)},
      fill(){glyphs.add(this.fillStyle)},fillRect(x,y,w,h){
        glyphs.add(this.fillStyle)
        if(back&&this.fillStyle==='#112538')stairs.push(origin)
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
    const hasFlight=s=>{
      const below=Math.round((s.h-h)/rise),run=s.length/Math.round((s.h-s.base)/rise)
      const x=64+(s.x-cx-s.dx*run*below)*den,z=64+(s.z-cz-s.dz*run*below)*den
      return stairs.some(([u,v])=>Math.abs(x-u)<1e-5&&Math.abs(z-v)<1e-5)
    }
    return {seen,glyphs:new Set([...background,...front]),segments:[...segments],hasFlight}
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
// Isolate the HUD consumer on the actual Avenue geometry. These upstream
// receipts are staged here; the chapter-two route tests cover their producers.
function avenueDoors(j){
  const map=j.area(1),s=j.state,route=s.roomExploration.chapterTwoSealRoute,draw=hud(j)
  const cell=(room,n)=>map.zones.get(room).cells.find(t=>t.cell===n)
  const view=(room,n,player)=>draw(map,cell(room,n),{player,gate:map.routeRevision()*65536})
  const expect=(room,n,to,tint)=>pixel(view(room,n),to,tint)
  const visits=JSON.stringify(s.visited)
  // Keep the same radar, position and facing across a real change of the
  // production route revision. An ordinary clear alone is not a boss win.
  s.cleared['1:45']=true;expect(56,5,48,0);expect(48,2,56,1)
  expect(56,5,48,0);s.roomWins['1:45']=1;expect(56,5,48,1)
  pixel(view(49,1,cell(56,5)),49,0) // a scout past 48 still cannot see two hops
  expect(48,9,49,0);expect(49,1,48,0)
  route.step=1;expect(48,9,49,1);expect(49,1,48,0)
  route.step=2;expect(49,1,48,1);expect(26,6,158,0)
  s.worldState.receipts.wing_1_49={status:'done'};expect(26,6,158,1)
  expect(157,4,158,0);expect(158,1,26,0)
  route.step=3;expect(157,4,158,1);expect(158,1,26,1)
  expect(158,7,40,0);expect(40,3,158,0)
  s.roomExploration.avenue158GuardDefeated=true;expect(158,7,40,1)
  route.step=4;expect(40,3,158,1);expect(58,1,44,0)
  route.step=5;expect(58,1,44,1)
  assert.equal(JSON.stringify(s.visited),visits,'HUD scouting must not record a visit')
  assert.equal(route.step,5,'HUD scouting must not advance the route')
  route.step=0;s.roomWins['1:45']=0
  s.visited['1:48']=true;expect(56,5,48,1) // history survives a locked edge
  route.legacyChapel=true;expect(58,1,44,1);expect(26,6,158,1)
}
// The tree is a saved shortcut, but before the first projectile both banks
// already meet on intact stone. Compare the live HUD to actual walk() steps.
function workshopRoad(j){
  const spec=JSON.parse(read('area.json')),draw=hud(j),visits=JSON.stringify(j.state.visited)
  for(const phase of [1,5]){
    const map=buildMap({...spec,workshopPhase:phase}),w=map.curtain,oak=w.tree
    const check=(offset,passable)=>{
      for(const [from,to] of [[oak.back,oak.trigger],[oak.trigger,oak.back]]){
        const p={x:from.x+offset,y:map.floor(from.x+offset,from.z,false,from.h),z:from.z}
        const n=Math.ceil(Math.abs(to.z-from.z)/.08)
        for(let k=0;k<n;k++)map.walk(p,0,(to.z-from.z)/n,.29)
        assert.equal(map.at(p.x,p.z,p.y).id,passable?to.id:from.id)
        const tree=wallDirections(map,to),view=draw(map,from,{tree,gate:w.revision})
        pixel(view,to.id,passable?1:0)
        assert.equal(tree.get(from)?.to===to,passable)
        assert.equal(view.segments.length>0,passable)
      }
    }
    assert(!j.state.visited['0:26']&&!j.state.visited['0:85'])
    check(phase===1?-2.35:0,phase===1)
    if(phase===5){
      // A prior visit is still known after the road collapses, but there is no route across.
      const remembered=hud({state:{visited:{'0:26':true}},unopened:j.unopened,clearedBoss:j.clearedBoss})
      const past=remembered(map,oak.back,{tree:wallDirections(map,oak.trigger)})
      pixel(past,26,1);assert.equal(past.segments.length,0)
      assert(operateWall(w,oak).ok) // the actual tree-felling mechanism
      check(0,true)
    }else assert(!oak.open,'drawing the intact road must not fell the tree')
    pixel(draw(map,w.clock.back,{gate:w.revision}),w.clock.trigger.id,0)
  }
  assert.equal(JSON.stringify(j.state.visited),visits,'viewing either bank must not discover it')
}
for(const mode of ['challenge','all-cards']){
  const j=journey(mode),map=j.map,draw=hud(j),pos={...j.begin({newGame:true})}
  workshopRoad(j)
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
  // Follow actual doors through the west cache. Aim the camera upstairs while
  // the actor is back at spawn: only the lower landing has ever been entered.
  const edge=map.arches.find(e=>e.cell.id===12&&e.other.id===84||e.cell.id===84&&e.other.id===12)
  const lo=edge.cell.id===12?edge.cell:edge.other,hi=edge.cell===lo?edge.other:edge.cell
  walk(j,pos,lo);walk(j,pos,spawn)
  assert.equal(j.state.visited['0:12'],true);assert(!j.state.visited['0:84'])
  const upstairs=draw(map,hi,{player:spawn});pixel(upstairs,84,0)
  assert(!upstairs.hasFlight(edge.stair),'the unvisited upper landing disclosed its stairs')
  assert(draw(map,lo,{player:spawn}).hasFlight(edge.stair),'visited lower landing lost its way up')
  j.save(pos,0);j.suspend()
  const continued=journey(mode);assert(!continued.blocked&&!continued.incompatible);continued.begin()
  const restored=continued.map,rs=restored.at(pos.x,pos.z,pos.y)
  const resumedHUD=hud(continued);pixel(resumedHUD(restored,rs),2,1)
  const restoredEdge=restored.arches.find(e=>e.cell.id===12&&e.other.id===84||e.cell.id===84&&e.other.id===12)
  const restoredUpper=restoredEdge.cell.id===84?restoredEdge.cell:restoredEdge.other
  const prior=resumedHUD(restored,restoredUpper,{player:rs})
  pixel(prior,84,0);assert(!prior.hasFlight(restoredEdge.stair),'Continue revealed the unvisited end')
  walk(continued,pos,restoredUpper)
  assert.equal(continued.state.visited['0:84'],true)
  assert(resumedHUD(restored,restoredUpper).hasFlight(restoredEdge.stair),'explored upper landing lost its way down')
  walk(continued,pos,rs)
  const knownUpper=resumedHUD(restored,restoredUpper,{player:rs});pixel(knownUpper,84,1)
  assert(knownUpper.hasFlight(restoredEdge.stair),'leaving an explored floor lost its arrow')
  // Legacy locations behind one-way wards can leave before unlocking them.
  // Verify each crossing against collision, not against the gate object alone.
  const wards=restored.curtain.tideSeals
  assert.equal(wards.length,4)
  for(const ward of wards){
    const inside=ward.back,outside=ward.trigger
    const cross=(from,to)=>{
      const p={x:from.x,y:from.h,z:from.z},d=Math.hypot(to.x-from.x,to.z-from.z)
      for(let n=0;n<Math.ceil(d/.1)+2;n++)restored.walk(p,.1*(to.x-from.x)/d,.1*(to.z-from.z)/d,.29)
      return restored.at(p.x,p.z,p.y).id
    }
    assert(!ward.open&&!continued.state.visited['0:'+outside.id]&&!continued.state.visited['0:'+inside.id])
    assert.equal(cross(inside,outside),outside.id);assert.equal(cross(outside,inside),outside.id)
    pixel(resumedHUD(restored,inside),outside.id,1);pixel(resumedHUD(restored,outside),inside.id,0)
    ward.open=true
    assert.equal(cross(outside,inside),inside.id);pixel(resumedHUD(restored,outside,{gate:1}),inside.id,1)
    ward.open=false
  }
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
  avenueDoors(continued)
  continued.suspend()
}
console.log('HUD discovery: both modes preserve visited rooms and hide unseen stairs; the workshop road, tide wards and Avenue gates reveal only traversable neighbours.')
