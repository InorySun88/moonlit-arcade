// Saves reuse packed rooms. Their bytes must match a save that packs every room anew.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const input=file=>fs.readFileSync('dist/'+file,'utf8')
const {box:ruleBox}=loadTestRules(input)
const {G,X,createJourney,isLord,slot}=await import('./dist/rpg.js')
const map=buildMap(JSON.parse(input('area.json'))),world=JSON.parse(input('rules/world-map.json'))
const storage={getItem(k){return this[k]??null},setItem(k,v){this[k]=v}}
const run=createJourney(world,map,storage,418)
run.begin({newGame:true})
const s=run.state
let saves=0
function same(label){
  const warm=storage[slot]
  // New record objects cannot have been packed before.
  for(const at of [s,s.checkpoint])for(const key in at.roomExploration.rooms)
    at.roomExploration.rooms[key]=structuredClone(at.roomExploration.rooms[key])
  run.save()
  assert.equal(storage[slot],warm,label)
  saves++
}
// Plain cells only: no authored event, end-of-room encounter or shrine.
const quiet=[]
for(const z of map.zones.values()){
  const r=run.room(z.id,0),last=X.endCell(X.layout(r))
  const cells=z.cells.filter(t=>t.cell!==last&&!r.events.some(e=>e.cell===t.cell))
  if(quiet.length<24&&z.id>1&&!isLord(r)&&cells.length>2&&!z.champion&&!run.depthReason(0,cells[0]))quiet.push({id:z.id,cells})
}
assert.equal(quiet.length,24)
const go=(z,i)=>assert.equal(run.enter(z.cells[i],0)?.ok,true,'room '+z.id)
quiet.forEach((z,i)=>{go(z,0);go(z,1);if(i%5===0)same('first visit '+z.id)})
// Coming back to a packed room must replace its old record.
quiet.slice().reverse().forEach((z,i)=>{go(z,2);if(i%5===0)same('return '+z.id)})
// A checkpoint shares unchanged rooms with the live castle, then diverges.
s.safe=true
assert(G.saveCheckpoint(s).ok)
run.save();same('checkpoint')
quiet.slice(0,6).forEach((z,i)=>{go(z,i%3);same('after checkpoint '+z.id)})
// Inspecting or fighting changes the occupied room without a new visit.
const here=s.roomExploration.rooms[s.zone+':'+s.node]
here.last={kind:'retraced',position:here.position}
run.save();same('changed in place')
// A fight's card, monster and equipment definitions are kept as text between saves.
// Play every weapon in both modes: each save must hold exactly what the rules hold now.
globalThis.SoulGame=G // imported by another check, the rules loaded above are not the ones in play
let fights=0
for(const mode of ['all-cards','challenge'])for(const family of mode==='challenge'?['katana']:Object.keys(G.arsenal.mixed)){
  let text=''
  const memory={getItem:()=>text||null,setItem(k,v){text=v}}
  const j=createJourney(world,buildMap(JSON.parse(input('area.json'))),memory,77,mode)
  j.begin({newGame:true})
  if(mode==='all-cards')assert(j.dispatch({type:'armWeapon',family}).ok,family)
  const foes=['mob_0_0','mob_0_1'].map(id=>({id}))
  assert(G.startBattle(j.state,{zone:0,node:0,fieldCell:1,type:'战斗',roaming:true,monsters:foes,waves:[foes]}).ok)
  const b=j.state.battle,full=label=>{
    fights++
    for(const key of ['cardData','monsterData','equipmentData'])
      assert(text.includes(`"${key}":`+JSON.stringify(b[key])),`${family} ${label}: ${key}`)
    assert.equal(JSON.stringify(JSON.parse(text)),text,`${family} ${label}`)
  }
  assert(j.save());full('opening')
  // Definitions that did not change are read once, and Continue finds the same fight.
  const card=Object.values(b.cardData)[0],name=card.name
  let again=0
  Object.defineProperty(card,'name',{enumerable:true,configurable:true,get(){again++;return name}})
  assert(j.save());assert.equal(again,0,'an unchanged card was written out again')
  const next=createJourney(world,buildMap(JSON.parse(input('area.json'))),memory,5,mode),kept=JSON.parse(text).state.battle
  assert(next.saved);next.begin()
  for(const key of ['monsterData','equipmentData'])assert.deepEqual(JSON.parse(text).state.battle[key],kept[key],key)
  for(let turn=0;turn<12&&j.state.battle===b;turn++)if(j.dispatch({type:'auto'}).ok&&j.state.battle===b)full('turn '+turn)
}
console.log(`Save packing: ${fights} saves in battle hold the current definitions.`)
// Unoccupied rooms are read once, not on every step.
go(quiet[0],0)
const log=s.roomExploration.rooms,far=log['0:'+quiet[3].id],events=far.events
let reads=0
Object.defineProperty(far,'events',{enumerable:true,configurable:true,get(){reads++;return events}})
run.save();run.save();go(quiet[0],1)
assert.equal(reads,0,'an unoccupied room was packed again')
console.log(`Save packing: ${saves} saves match a full pack across ${Object.keys(log).length} rooms.`)

// The editor stays eager. 3D linear survey rows carry a count until the
// event engine requests coordinates; explicit/sparse cells stay independent.
{
  const R=ruleBox.EclipseWorldRules
  const mk=(id,width,height,extra={})=>({id,name:'R'+id,x:id*6,y:0,width,height,type:id?'通道':'入口',events:[],routes:[],...extra})
  const authored=[{id:18,x:0,y:0},{id:6,x:2,y:0}]
  const plan={zones:[
    {id:0,name:'A',rooms:[mk(0,3,1)]},
    {id:10,name:'T',rooms:[mk(0,3,1),mk(1,3,1),mk(2,3,1,{cells:authored}),mk(3,3,2)]}
  ]}
  const eager=R.compile(plan),later=R.compile(plan,z=>z===10)
  assert.equal(JSON.stringify(R.compile(plan,1)),JSON.stringify(eager)) // legacy surplus argument
  const [first,second,sparse,wide]=later[1].nodes
  assert(Array.isArray(later[0].nodes[0].cells))
  assert(!Array.isArray(first.cells)&&first.cells.length===3)
  assert(Array.isArray(sparse.cells)&&Array.isArray(wide.cells))
  assert.equal(R.resolveRoom(first),first)
  assert.equal(R.cells(second),second.cells)
  assert.equal(JSON.stringify(later),JSON.stringify(eager))
  assert.notEqual(first.cells,second.cells)
  first.cells[0].id=42
  assert.equal(second.cells[0].id,1)
  assert.equal(R.resolveRoom(first).cells[0].id,42)
  sparse.cells[0].id=99
  assert.equal(authored[0].id,18)
  assert.equal(R.resolveRoom(undefined),undefined)
  // Both public lookups return real arrays even on the first tower-room read.
  const tower=G.world.room(10,0)
  assert.equal(run.room(0,10),tower)
  assert(Array.isArray(tower.cells))
}
