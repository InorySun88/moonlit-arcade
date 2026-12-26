// Saves reuse packed rooms. Their bytes must match a save that packs every room anew.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const input=file=>fs.readFileSync('dist/'+file,'utf8')
loadTestRules(input)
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
// Unoccupied rooms are read once, not on every step.
go(quiet[0],0)
const log=s.roomExploration.rooms,far=log['0:'+quiet[3].id],events=far.events
let reads=0
Object.defineProperty(far,'events',{enumerable:true,configurable:true,get(){reads++;return events}})
run.save();run.save();go(quiet[0],1)
assert.equal(reads,0,'an unoccupied room was packed again')
console.log(`Save packing: ${saves} saves match a full pack across ${Object.keys(log).length} rooms.`)
// Two tabs on one save: the one left behind must not write its older progress over the other.
for(const mode of ['all-cards','challenge']){
  // Each tab has its own handle on the one store.
  const db=new Map(),tab=()=>({getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)})
  const open=(at=tab())=>createJourney(world,buildMap(JSON.parse(input('area.json'))),at,418,mode)
  const gold=()=>JSON.parse([...db.values()][0]).state.gold
  const left=open();left.begin({newGame:true});assert(left.save());assert(left.save(),'one tab keeps saving')
  const ahead=open();ahead.begin();ahead.state.gold+=500;assert(ahead.save())
  const kept=gold(),bytes=[...db.values()][0]
  assert(!left.save());assert(left.blocked);assert.match(left.error,/另一个页面更新了存档/)
  assert.equal(left.dispatch({type:'potion'}).ok,false);left.save()
  assert.equal([...db.values()][0],bytes,'the older tab changed the save');assert.equal(gold(),kept)
  assert(ahead.save(),'the newer tab goes on')
  const own=tab(),again=open(own);again.begin();assert.equal(again.state.gold,kept);assert(again.save())
  // A full disk is a different case: nothing else wrote, so a retry succeeds.
  const write=own.setItem;own.setItem=()=>{throw Error('quota')}
  assert(!again.save());own.setItem=write;assert(again.save());assert.equal(again.error,'')
}
console.log('Two tabs: the older one stops saving and says why.')
// The same moment in two browser tabs: each has its own module, and hears of the
// other's writes late, as in Chromium. At most one may report success.
{
  const disk=new Map(),tabs=[],held=new Set(),lines=[],later=(f,ms=1)=>setTimeout(f,ms),lag=5
  globalThis.Storage=class{
    constructor(){this.seen=new Map(disk);tabs.push(this)}
    getItem(k){return this.seen.get(k)??null}
    setItem(k,v){
      this.seen.set(k,v)
      later(()=>{disk.set(k,v);for(const t of tabs)if(t!==this)t.seen.set(k,v)},lag)
    }
  }
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{async request(k,o,run){
    await new Promise(r=>later(r))
    if(held.has(k))return run(null)
    held.add(k);try{return await run({name:k})}finally{held.delete(k)}
  }}}})
  globalThis.BroadcastChannel=class{
    constructor(name){this.name=name;lines.push(this)}
    postMessage(data){for(const l of lines)if(l!==this&&l.name===this.name)later(()=>l.onmessage({data:structuredClone(data)}))}
  }
  globalThis.addEventListener??=()=>{}
  globalThis.SoulGame=G // The rule modules are shared, so both tabs use the rules they were added to.
  const other=await import('./dist/rpg.js?tab=2'),until=async(f,why)=>{
    for(let n=0;n<500;n++){if(f())return;await new Promise(r=>later(r,10))}
    assert.fail(why)
  }
  for(const mode of ['all-cards','challenge']){
    const start=(make,at)=>{
      const t=make(world,buildMap(JSON.parse(input('area.json'))),at,418,mode)
      t.begin({newGame:true});return t
    }
    const a=new Storage(),b=new Storage(),one=start(createJourney,a),same=()=>[...a.seen].join()===[...b.seen].join()
    await until(()=>one.save(),'a single tab saves')
    await until(same)
    // Continuing in the second tab takes the save over from the first.
    const two=start(other.createJourney,b)
    assert(!two.save(),'the save still belongs to the first tab')
    await until(()=>two.save(),'the second tab takes over');assert(one.blocked&&!one.save());assert.match(one.error,/另一个页面更新了存档/)
    await until(same)
    // Both save in one tick, before either write is known to the other.
    const again=start(createJourney,a);let wins=0
    again.state.gold+=1;two.state.gold+=2
    for(const t of [again,two])wins+=t.save()===true
    assert.equal(wins,1,'both tabs reported success')
    await until(()=>again.blocked);assert(two.active&&two.save());await until(same)
    assert.equal(JSON.parse(disk.get([...disk.keys()].at(-1))).state.gold,two.state.gold)
  }
  console.log('Two browser tabs: only the one that holds the slot saves.')
}
