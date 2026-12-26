// Enemies sculpted ahead of time, with a worker that answers when told to. A lord blocks the
// way from the first step, drawn or not; a lost or slow answer ends with a body made on the
// page; and enemies of one kind share surfaces until the last one drawn is gone.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {readFile} from 'node:fs/promises'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'

const read=name=>fs.readFileSync('dist/'+name,'utf8')
if(!globalThis.SoulGame)loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js'),{fieldEvents}=await import('./dist/field.js')
const {createFoe}=await import('./dist/foes.js'),{setModelQuality}=await import('./dist/character-model.js')
const {stock}=await import('./dist/foe-casts.js')
const real=Object.fromEntries(['Worker','self','document','fetch','createImageBitmap'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
const put=(key,value)=>Object.defineProperty(globalThis,key,{value,configurable:true,writable:true})
const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),shut=[]
put('self',globalThis);put('document',{querySelector:()=>null})
let page,asked=[]
put('Worker',class{constructor(){page=this}postMessage(m){asked.push(m)}terminate(){}})
const native=globalThis.postMessage,listen=globalThis.onmessage
globalThis.postMessage=data=>page.onmessage({data:structuredClone(data)})
await import('./dist/foe-worker.js')
const sculptor=globalThis.onmessage
globalThis.postMessage=native;globalThis.onmessage=listen
const answer=m=>{const post=globalThis.postMessage;globalThis.postMessage=data=>page.onmessage({data});try{sculptor({data:m})}finally{globalThis.postMessage=post}}
const lost=m=>page.onmessage({data:{key:m.key,cast:null}})
try{
  // Before the throne of the outer wall. Each case has a preset of its own, so none finds the last one's work.
  function throne(level,act){
    setModelQuality(level);asked=[]
    const hall=buildMap(JSON.parse(read('area.json'))),stage=new T.Scene()
    const j=createJourney(JSON.parse(read('rules/world-map.json')),hall,null,782347)
    const actors=fieldEvents(stage,j,solidKit(JSON.parse(read('sculta.json'))),tex)
    j.begin()
    const room=hall.zones.get(43),t=room.cells[0],z=room.focus.z+2.87,p={x:t.x,y:t.h,z:t.z}
    j.enter(p,0);assert.equal(j.state.node,43)
    let time=0
    const step=()=>{
      actors.update('walk',time+=.016,p,0)
      assert(actors.blocks(0,z,{x:0,z:z+3}),'the lord let someone through at '+time.toFixed(2))
      assert(!actors.blocks(0,z+3,{x:0,z}),'the way out is blocked')
    }
    const drawn=()=>{let n=0;stage.traverseVisible(o=>{if(o.isSkinnedMesh)n++});return n>0}
    const wanted=()=>asked.filter(m=>m.id==='lord_0')
    act({step,drawn,wanted})
    const calls=wanted().length
    for(let i=0;i<20;i++)step()
    assert(drawn(),'the lord never appeared');assert.equal(wanted().length,calls,'asked again')
    assert.equal(calls,1,'one request for one lord');assert.equal(asked[0].id,'lord_0','whoever stands here comes first')
    actors.update('title',time,p,0);assert(!actors.blocks(0,z,{x:0,z:z+3}),'blocks outside the walk')
    shut.push(()=>stage.clear())
  }
  throne(1,({step,drawn,wanted})=>{
    for(let i=0;i<60;i++){step();assert(!drawn())}
    answer(wanted()[0]);step();assert(drawn(),'sculpted ahead, but not shown')
  })
  throne(0,({step,drawn,wanted})=>{step();assert(!drawn());lost(wanted()[0]);step();assert(drawn(),'a failed enemy must be made on the page')})
  throne(2,({step,drawn})=>{
    let n=0
    while(!drawn()&&n++<600)step()
    assert(n>250&&n<350,'patience '+n)
  })
  // Two of a kind. The first gets its exported model while the second still shows the sculpture.
  setModelQuality(0)
  const gates=[]
  put('createImageBitmap',async()=>({width:4,height:4,close(){}}))
  put('fetch',async(url,options)=>{
    const u=new URL(url.href??url,import.meta.url)
    if(u.protocol==='blob:')return real.fetch.value(url,options)
    if(u.pathname.endsWith('.gz.1'))await new Promise(go=>gates.push(go))
    return new Response(await readFile(u))
  })
  const until=async f=>{const end=Date.now()+30000;while(!f()){assert(Date.now()<end,'timed out');await new Promise(r=>setTimeout(r,10))}}
  const pair=[createFoe('court_ember',tex),createFoe('court_ember',tex)],loaded=f=>!!f.root.getObjectByName('Cast court_ember lite')
  const shells=pair.map(f=>f.root.getObjectByName('shell').children.map(o=>o.geometry)),shared=shells[1].filter(g=>shells[0].includes(g))
  assert(shared.length>5)
  let gone=0
  for(const g of shared)g.addEventListener('dispose',()=>gone++)
  const count=()=>stock().find(c=>c.key==='court_ember:0')
  await until(()=>gates.length===2)
  gates[0]();await until(()=>loaded(pair[0]))
  assert.equal(gone,0,'surfaces still on screen were released');assert.deepEqual([count().worn,count().drawn],[2,1])
  gates[1]();await until(()=>loaded(pair[1]))
  assert.equal(gone,shared.length,'the last one hidden frees the graphics card');assert.equal(count().drawn,0)
  pair[0].release();pair[0].release();assert.equal(count().worn,1)
  // A third arrives before its own model, then everyone leaves in turn.
  const late=createFoe('court_ember',tex);gone=0
  pair[1].release();assert.equal(gone,0,'the third one lost its surfaces');assert.deepEqual([count().worn,count().drawn],[1,1])
  late.release();assert.equal(gone,shared.length);assert.deepEqual([count().worn,count().drawn],[0,0])
  gates[2]?.()
}finally{
  for(const f of shut)f()
  for(const [k,d] of Object.entries(real))d?Object.defineProperty(globalThis,k,d):delete globalThis[k]
}
console.log('Enemies sculpted ahead: lords block before they are drawn, a lost or slow answer is made up for once, shared surfaces outlive the first model.')
