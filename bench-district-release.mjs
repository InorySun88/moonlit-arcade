// Run after npm test. No browser, dependencies, pixels, GPU timing or real-device claims.
// node --max-old-space-size=256 bench-district-release.mjs BASE_SHA [base|head] [6,7|4,7] [6]
// node --expose-gc bench-district-release.mjs BASE_SHA [base|head] [6,7|4,7] [6] --gc
// Run fresh processes in base/head/head/base order. --gc is only for live-heap
// comparison at the same construction point; do not compare times in that mode.
import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {setImmediate as tick} from 'node:timers/promises'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {lighting,atmosphere} from './dist/light.js'
import {liftCar} from './dist/lift.js'

const [ref,variant='head',pair='6,7',rounds='6',opt]=process.argv.slice(2)
assert(ref&&!ref.startsWith('-')&&['base','head'].includes(variant)&&['6,7','4,7'].includes(pair))
assert(/^[1-9]\d?$/.test(rounds)&&(!opt||opt==='--gc')&&(!opt||global.gc))
const [start,end]=pair.split(',').map(Number)
const base=execFileSync('git',['rev-parse','--verify','--end-of-options',ref+'^{commit}'],{encoding:'utf8'}).trim()
const dist=new URL('./dist/',import.meta.url), read=p=>readFileSync(new URL(p,dist),'utf8'),json=p=>JSON.parse(read(p))
let seed=221; Date.now=()=>1900000000000; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const ctx=vm.createContext({console,structuredClone,Date,Math})
for(const [,name] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(name),ctx,{filename:name})
globalThis.SoulGame=ctx.SoulGame
const {createJourney,saveSlot}=await import('./dist/rpg.js')
const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,String(v))}
const key=saveSlot('all-cards'), fresh=()=>createJourney(json('rules/world-map.json'),buildMap(json('area.json')),storage,221)
function seedDoor(){
  const t=fresh();t.begin()
  const port=t.area(start).ports.find(p=>p.to===end),c=port.cell,save=JSON.parse(storage.getItem(key))
  save.state.zone=start;save.state.node=c.id;save.place={x:c.x,y:c.h,z:c.z,yaw:port.yaw}
  storage.setItem(key,JSON.stringify(save))
}
seedDoor();await tick();if(opt)global.gc()
const trip=fresh();assert.equal(trip.map.area.id,start);trip.begin();trip.enter(trip.place,trip.place.yaw)
assert.equal(trip.passage()?.to,end)

const layer=new T.Group(),scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.12,180)
const kit=solidKit(json('sculta.json')),lights=lighting(scene,{}),{U}=lights,world={}
const shared=new Set([...Object.values(kit),...Object.values(lights.surfaces).flat()]);scene.add(layer)
let previous,current
const mib=bytes=>+(bytes/1048576).toFixed(1)
globalThis.observeDistrictRelease=({sectors,batches,update})=>{
  if(previous){
    if(opt)global.gc()
    const m=process.memoryUsage()
    current={heapMiB:mib(m.heapUsed),backingMiB:mib(m.arrayBuffers),old:previous.map(w=>!!w.deref())}
  }
  previous=[update,sectors[0],batches[0],sectors[0].parts[0].matrixPage].map(o=>new WeakRef(o))
}
const hook='  return {update,flames,beamSites,stages}'
const castle=read('castle.js');assert.equal(castle.split(hook).length,2)
const source=castle.replace(hook,'  globalThis.observeDistrictRelease({sectors,batches,update})\n'+hook)
  .replaceAll(/from '(\.\/[^']+)'/g,(_,p)=>"from '"+new URL(p,dist).href+"'")
const {buildCastle}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const game=variant==='base'?execFileSync('git',['show',base+':dist/game.js'],{encoding:'utf8'}):read('game.js')
const a=game.indexOf('  function mount(area){'),b=game.indexOf('\n  const hero=',a);assert(a>=0&&b>a)
const mount=new Function('buildCastle','atmosphere','liftCar','camera','body','layer','kit','lights','U','shared','world',
  'let map,lift,customDistance=true;\n'+game.slice(a,b)+'\nreturn mount')
  (buildCastle,atmosphere,liftCar,camera,{dataset:{}},layer,kit,lights,U,shared,world)
const digest=()=>createHash('sha256')
function fingerprint(c){
  const p=new T.Vector3(c.x,c.h,c.z),sum=digest()
  camera.position.copy(p).add(new T.Vector3(0,2,5));camera.lookAt(p);camera.updateMatrixWorld()
  world.update(p,1/60,camera,c.h)
  for(const o of layer.children)if(o.isInstancedMesh&&o.name==='Castle masonry'){
    const n=Buffer.alloc(4);n.writeUInt32LE(o.count);sum.update(n)
    if(o.count)for(const a of [o.instanceMatrix,o.instanceColor])
      sum.update(Buffer.from(a.array.buffer,a.array.byteOffset,o.count*a.itemSize*a.array.BYTES_PER_ELEMENT))
  }
  for(const dx of [-.4,0,.4])for(const dz of [-.4,0,.4])sum.update(JSON.stringify([
    trip.map.at(c.x+dx,c.z+dz,c.h)?.id,trip.map.floor(c.x+dx,c.z+dz,false,c.h),trip.map.clear(c.x+dx,c.z+dz,.29,0,c.h)]))
  return {matrixColorCollision:sum.digest('hex'),save:digest().update(storage.getItem(key)).digest('hex')}
}
mount(trip.map);fingerprint(trip.passage().cell)
for(let door=1;door<=+rounds;door++){
  await tick()
  const mark=performance.now(),from=trip.map,port=trip.passage(),next=trip.area(port.to)
  const back=next.ports.find(p=>p.room===port.dest&&p.to===from.area.id&&p.dest===port.room),c=back.cell
  const pos={x:c.x,y:c.h,z:c.z},facing=back.yaw+Math.PI,yaw=Math.atan2(Math.sin(facing),Math.cos(facing))
  assert.equal(trip.travelReason(port.to,pos),'')
  assert(trip.travel(port.to,pos,yaw).ok)
  mount(next)
  const ms=+(performance.now()-mark).toFixed(1)
  assert.equal(trip.passage()?.to,from.area.id);assert(!trip.state.battle&&!trip.receipt)
  if(opt)assert(current.old.every(alive=>alive===(variant==='base')),'unexpected prior district reachability')
  console.log(JSON.stringify({door,variant,from:from.area.id,to:next.area.id,mountMs:opt?null:ms,
    ...current,...fingerprint(c),room:trip.state.node,place:trip.place,maxRSSMiB:mib(process.resourceUsage().maxRSS*1024)}))
}
