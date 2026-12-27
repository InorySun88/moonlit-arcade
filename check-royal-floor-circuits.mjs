// The west wing must work with every latch closed on the ascent. Back latches
// are optional conveniences, not quest flags or alternate first-visit routes.
import assert from 'node:assert/strict'
import {wallDirections} from './dist/outer-wall-plan.js'

const floors=[
  [38,86,750,25,14,'774-766','776-773'],
  [86,87,780,31,15,'791-795'],
  [87,88,810,35,13,'819-823','817-820'],
  [88,22,840,33,15,'840-843']
]
const focus=(m,id)=>m.zones.get(id).cells[0]
const position=(m,t)=>({x:t.x,z:t.z,y:m.floor(t.x,t.z,false,t.h)})
const code=t=>t.id+':'+t.cell

// Construct a forward graph directly from drawn openings, room masks and the
// one-sided releases. This search doesn't use the reverse HUD search.
function independentlyShortest(m,start,end,lo){
  const inFloor=t=>t&&(t.id>=lo&&t.id<lo+30||t.id===start.id||t.id===end.id)
  const gates=m.curtain.seals.filter(g=>inFloor(g.trigger)&&inFloor(g.back))
  const graph=new Map()
  const add=(a,b)=>{if(inFloor(a)&&inFloor(b)){if(!graph.has(a))graph.set(a,[]);graph.get(a).push(b)}}
  for(const e of m.arches)if(!e.gate||e.gate.open){add(e.cell,e.other);add(e.other,e.cell)}
  for(const z of m.zones.values())for(const a of z.cells)if(inFloor(a))for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const b=z.cells.find(t=>a.u+du===t.u&&a.v+dv===t.v)
    if(b&&!a.partition?.has(b))add(a,b)
  }
  const visit=new Set(),q=[[start,0,0]]
  for(let i=0;i<q.length;i++){
    let [tile,open,n]=q[i]
    if(tile===end)return n
    for(const [i,g] of gates.entries())if(tile===g.trigger)open|=1<<i
    const key=code(tile)+'/'+open
    if(visit.has(key))continue
    visit.add(key)
    for(const nbor of graph.get(tile)||[])q.push([nbor,open,n+1])
    for(const [i,g] of gates.entries())if(open&(1<<i)){
      if(tile===g.trigger)q.push([g.back,open,n+1]);else if(tile===g.back)q.push([g.trigger,open,n+1])
    }
  }
  throw Error('no first ascent: '+code(start)+' to '+code(end))
}
export function checkRoyalCircuitGeometry(m,restoreCell){
  const w=m.curtain,all=[...m.zones.values()].flatMap(z=>z.cells)
  const cross=(a,b,allowed=true)=>{
    const p=position(m,a)
    for(let i=0;i<100;i++)m.walk(p,(b.x-a.x)/100,(b.z-a.z)/100,.29)
    if(allowed){assert.equal(m.at(p.x,p.z,p.y),b,code(a)+' → '+code(b));assert(Math.hypot(p.x-b.x,p.z-b.z)<.02)}
    else assert.equal(m.at(p.x,p.z,p.y),a,'closed '+code(a)+' → '+code(b))
  }
  for(const [from,to,lo,steps,rooms,...keys] of floors){
    const a=focus(m,from),b=focus(m,to),dir=wallDirections(m,b),path=[a]
    while(path.at(-1)!==b){const n=dir.get(path.at(-1))?.to;assert(n);path.push(n)}
    assert.equal(path.length-1,steps)
    const i=floors.findIndex(row=>row[0]===from),spine=new Set(path)
    for(const z of m.zones.values())if(z.id>=lo&&z.id<lo+30)for(const t of z.cells){
      assert.equal(!!t.workshopPace,spine.has(t),code(t)+' optional bay must not borrow first-ascent pacing')
      if(!t.workshopPace)continue
      const {scale,complete}=t.workshopPace
      assert.equal(scale,[6/20,4/23,2/25,3/28][i])
      assert(!complete({visited:{['0:'+from]:true}}))
      for(const later of floors.slice(i))assert(complete({visited:{['0:'+later[1]]:true}}),'legacy visit to the exit or a later landing')
    }
    assert.equal(new Set(path.filter(t=>t.id>=lo&&t.id<lo+30).map(t=>t.id)).size,rooms)
    for(let i=1;i<path.length;i++){cross(path[i-1],path[i]);cross(path[i],path[i-1])}
    assert.equal(independentlyShortest(m,a,b,lo),steps,'opening a latch early must not skip the ascent from '+from)
    assert.equal(new Set(all.filter(t=>t.id>=lo&&t.id<lo+30&&dir.has(t)).map(t=>t.id)).size,30)
    for(const key of keys){
      const g=w.seals.find(g=>g.key===key);assert(g&&!g.open)
      cross(g.trigger,g.back,false);cross(g.back,g.trigger,false)
      g.open=true;cross(g.trigger,g.back);cross(g.back,g.trigger);g.open=false
    }
  }
  // These shoulder positions were legal against the previous signed wall or
  // gate. The new jamb is solid on approach, but Continue can walk away.
  const shoulders=[
    ['765:4/773:2',-.82,-3.055,'765:4'],['773:2/776:2',-.82,-3.055,'773:2'],
    ['780:3/788:1',-.82,-3.65,'780:3'],['785:3/792:1',-.82,-3.65,'785:3'],
    ['816:3/819:1',-.82,-3.65,'816:3'],['791:3/795:1',-.68,-1.865,'795:1'],
    ['817:1/820:1',-.49,-1.78,'817:1'],['819:1/823:2',-.49,-1.78,'819:1'],
    ['840:2/843:1',-.68,-1.865,'840:2']
  ]
  for(const [key,n,t,room] of shoulders){
    const e=[...m.arches,...w.seals.map(g=>g.edge)].find(q=>[code(q.cell),code(q.other)].sort().join('/')===key)
    assert(e,key)
    const x=e.x+e.nx*n+e.nz*t,z=e.z+e.nz*n-e.nx*t,p={x,z,y:m.floor(x,z,false,e.base)}
    assert(!m.clear(x,z,.29,0,p.y),key+' solid on a fresh approach')
    const cell=restoreCell(m,p);assert.equal(code(cell),room,key+' old save')
    let escaped=false
    for(const [dx,dz] of [[cell.x-x,cell.z-z],[1,0],[-1,0],[0,1],[0,-1]]){
      const q={...p},length=Math.hypot(dx,dz)
      for(let f=0;f<45;f++){
        m.walk(q,.055*dx/length,.055*dz/length,.29)
        if(m.clear(q.x,q.z,.29,0,q.y)){escaped=true;break}
      }
      if(escaped)break
    }
    assert(escaped,key+' can leave on foot')
  }
  const dividers=m.walls.filter(e=>e.cell.partition?.has(e.other))
  assert.equal(dividers.length,3)
  for(const e of m.walls.filter(e=>e.block?.late&&e.other&&e.cell.id>=750&&e.cell.id<870)){
    // A v7 Continue at the old sill must be accepted and can leave in either
    // direction. After leaving, a player cannot walk back into solid masonry.
    const p={x:e.x,z:e.z,y:m.floor(e.x,e.z,false,e.base)}
    assert(restoreCell(m,p),code(e.cell)+' / '+code(e.other)+' old sill')
    for(const tile of [e.cell,e.other]){
      const q={...p}
      for(let i=0;i<100;i++)m.walk(q,(tile.x-p.x)/100,(tile.z-p.z)/100,.29)
      assert.equal(m.at(q.x,q.z,q.y),tile,code(tile)+' escape')
      assert(Math.hypot(q.x-tile.x,q.z-tile.z)<.02,code(tile)+' centre')
    }
  }
}
// Use the real campaign save exported by this test's playable prologue. Every
// room is reached by walking, with the normal field risk, collision and combat.
export function checkRoyalCircuitCampaign({mode,key,assistReady},{loadTrip,walkFrom}){
  let raw=assistReady
  const storage={getItem:k=>k===key?raw:null,setItem:(k,v)=>{if(k===key)raw=v}}
  const resume=()=>{const j=loadTrip(storage,mode),p=j.begin();assert(j.saved&&!j.replacing&&!j.blocked);return {j,...walkFrom(j,p)}}
  let run=resume()
  const remember=(where,yaw=0)=>{
    const {j,p}=run;assert(j.save(p,yaw));const before=JSON.parse(raw)
    run=resume();assert.equal(code(run.j.map.at(run.p.x,run.p.z,run.p.y)),where)
    assert.deepEqual({...run.j.state.roomExploration.wallDoors},before.state.roomExploration.wallDoors)
    assert.equal(run.j.state.campaignMode??'all-cards',mode)
  }
  const go=(id,num=1)=>run.reach(run.j.map.zones.get(id).cells.find(t=>t.cell===num))
  go(38)
  // Run this probe on a private fork of the earned save in BOTH modes. Restore
  // it before the actual ascent so the first-pass test cannot affect the tour.
  const beforeProbe=raw
  go(754)
  const left=()=>run.j.record().workshopFirstPass?.[1]??0
  const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b)
  function paceProbe(metres,scale){
    const {j,p,step}=run,t=j.map.at(p.x,p.z,p.y),original=p.x
    let walked=0
    for(let n=0;walked<metres-1e-8&&n<200;n++){
      const x=p.x,old=j.state.roomExploration.fieldRisk?.distance??0
      const sign=p.x>original+.025?-1:1
      step(sign*Math.min(.10,metres-walked),0)
      const d=Math.abs(p.x-x);assert(d>0&&j.map.at(p.x,p.z,p.y)===t)
      j.walkRisk(p,0,d);assert(!j.state.battle)
      close(j.state.roomExploration.fieldRisk.distance-old,d*scale)
      walked+=d
    }
    close(walked,metres)
  }
  const opening=left()
  assert(opening>1&&opening<7.6)
  paceProbe(.5,6/20);const partial=left()
  remember('754:1');close(left(),partial)
  const legacy=JSON.parse(raw)
  // Before this feature, a genuine v7 visited record has no remaining ledger.
  delete legacy.state.roomExploration.rooms['0:754'].workshopFirstPass
  paceProbe(left(),6/20);close(left(),0)
  paceProbe(.5,1);go(754,2);paceProbe(.5,1);go(754);paceProbe(.5,1)
  run.j.suspend();raw=JSON.stringify(legacy);run=resume()
  paceProbe(.5,1);close(left(),0)
  run.j.suspend();raw=beforeProbe;run=resume()
  go(773,1)
  const stair=run.j.map.zones.get(773).cells.find(t=>t.cell===2)
  assert(run.j.travelReason(0,position(run.j.map,stair)),'west water aisle is not an upstairs atlas unlock')
  assert.equal(run.j.prompt(),'扳动机关');assert(run.j.interact().cut)
  for(const [from,to,lo,steps,rooms,...keys] of floors){
    go(to);remember(to+':1')
    for(const key of keys){
      const g=run.j.map.curtain.seals.find(g=>g.key===key)
      run.reach(g.trigger)
      assert(run.j.interact().cut&&g.open,'operate '+key)
      run.reach(g.back);const os=code(g.back);remember(os)
      assert(run.j.map.curtain.seals.find(g=>g.key===key).open,'latch lost '+key)
    }
    go(to)
  }
  go(22,4);remember('22:4')
  assert.equal(run.j.state.roomExploration.wallDoors['750-85'],true)
  assert(run.j.clearedBoss(run.j.map.zones.get(840).bossTile),'the actual Queen’s Garden guard must be passed')
  // A second physical all-floor return remains possible without traveling by map.
  go(38);remember('38:1')
}
