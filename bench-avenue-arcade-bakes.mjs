// Node 24+: node bench-avenue-arcade-bakes.mjs BASE_REF [pairs=6]
// Times only synchronous arcade construction + placement on a real 01 → 02 entry,
// including cache lookups. Does not measure a whole-map transition, GPU or FPS.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'

const [ref,pairs='6',variant]=process.argv.slice(2),root=new URL('./',import.meta.url),n=Number(pairs)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(n)&&n>0)
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}),read=k=>readFileSync(new URL('dist/'+k,root),'utf8')
const median=arr=>{const a=arr.toSorted((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
if(!variant){
  const samples={base:[],head:[]}
  const run=(rev,mode)=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url),ref,pairs,rev,mode],{cwd:root,encoding:'utf8'}))
  const old=run('base','proof'),current=run('head','proof')
  assert.deepEqual(old.proof,current.proof,'placed arcade geometry, proxies, draws or visible scene changed')
  assert(current.modelCount<old.modelCount&&current.bufferBytes<old.bufferBytes)
  assert.equal(current.modelCount,current.proof.used.length,'Avenue baked an unplaced arcade model')
  console.log('Arcade models, unique final attribute/index bytes (includes far indices):',
    [old.modelCount,old.bufferBytes],'→',[current.modelCount,current.bufferBytes])
  console.log('Matched',current.proof.drawCount,'placements and',current.proof.visible.length,'visible-instance samples:',current.proof.views)
  for(let i=0;i<n;i++)for(const rev of i%2?['head','base']:['base','head'])samples[rev].push(run(rev,'time').arcadeMs)
  console.log('Arcade setup and placement only, paired thread CPU ms:',samples,
    'medians',median(samples.base).toFixed(2),'→',median(samples.head).toFixed(2))
}else{
  const proofMode=process.argv[5]==='proof'
  assert(['base','head'].includes(variant)&&['proof','time'].includes(process.argv[5]))
  let depth=0,arcadeMs=0,bufferBytes=0,drawCount=0
  const baked=new Map(),used=new Map(),calls=createHash('sha256'),views=createHash('sha256')
  const update=(h,value)=>h.update(JSON.stringify(value)+'\n')
  function bytes(h,a){h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))}
  function model(g,backing){
    const h=createHash('sha256');update(h,g&&g.name)
    if(g)for(const [key,a] of Object.entries({...g.attributes,index:g.index})){
      update(h,[key,a.itemSize,a.normalized,a.array.constructor.name,a.count]);bytes(h,a.array);backing.add(a.array.buffer)
    }
    return h.digest('hex')
  }
  globalThis.inAvenueArcade=fn=>{
    const start=proofMode?null:process.threadCpuUsage()
    depth++;try{return fn()}finally{depth--;if(start){const t=process.threadCpuUsage(start);arcadeMs+=(t.user+t.system)/1000}}
  }
  globalThis.finishAvenueBake=(g,far)=>{
    if(!depth)return
    assert(!baked.has(g.name));const buffers=new Set()
    const signature=[model(g,buffers),model(far,buffers)]
    for(const b of buffers)bufferBytes+=b.byteLength
    baked.set(g.name,signature)
  }
  globalThis.placedAvenueArcade=(g,args)=>{
    if(!depth)return
    assert(baked.has(g.name));used.set(g.name,baked.get(g.name));update(calls,[g.name,args]);drawCount++
  }
  const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'missing or ambiguous fixture hook '+a);return s.replace(a,()=>b)}
  registerHooks({load(url,ctx,next){
    const r=next(url,ctx)
    if(url===new URL('dist/avenue.js',root).href&&variant==='base')return {...r,source:git('show',ref+':dist/avenue.js')}
    if(url===new URL('dist/cellar-arcade.js',root).href){
      const s=replace(String(r.source),'export function arcades({make,draw}){','function buildArcades({make,draw}){')
      return {...r,source:s+'\nexport function arcades(api){const f=globalThis.inAvenueArcade(()=>buildArcades(api));return (p,...a)=>globalThis.inAvenueArcade(()=>f(p,...a))}'}
    }
    if(proofMode&&url===new URL('dist/cellar-workshop.js',root).href){
      const set='cache.set(name,g)',draw='p(g,material,x,y,z,w,h,d,tint,angle,0,0,range)'
      const s=replace(String(r.source),set,'globalThis.finishAvenueBake(g,proxies?.get(g));'+set)
      return {...r,source:replace(s,draw,'globalThis.placedAvenueArcade(g,[x,y,z,w,h,d,range,tint,angle]);'+draw)}
    }
    return r
  }})
  const ctx=vm.createContext({console,structuredClone})
  for(const [,s] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(s),ctx,{filename:s})
  globalThis.SoulGame=ctx.SoulGame
  const T=await import('./dist/vendor/three.js'),{buildMap}=await import('./dist/area.js'),{solidKit}=await import('./dist/geometry.js')
  const {lighting}=await import('./dist/light.js'),{createJourney}=await import('./dist/rpg.js'),{buildCastle}=await import('./dist/castle.js')
  const json=k=>JSON.parse(read(k)),trip=createJourney(json('rules/world-map.json'),buildMap(json('area.json')),null,221)
  trip.begin();const point=t=>({x:t.x,y:t.h,z:t.z}),latch=trip.map.curtain.gate
  assert(trip.enter(point(latch.trigger),0).ok&&trip.interact().ok)
  const map=trip.area(1),port=map.ports.find(p=>p.to===0&&p.room===0)
  assert(trip.travel(1,point(port.cell),port.yaw).ok)
  const layer=new T.Group(),kit=solidKit(json('sculta.json')),lights=lighting(new T.Scene(),{})
  await (await import('./dist/district-painters.js')).readPainter(1)
  const world=buildCastle(layer,map,kit,lights),totals=[]
  if(!proofMode){console.log(JSON.stringify({arcadeMs}));process.exit(0)}
  for(const id of [0,29,46,63,65,205,206,218]){
    const t=map.zones.get(id).cells[0],p=new T.Vector3(t.x,t.h+1.68,t.z),cam=new T.PerspectiveCamera(48,16/9,.12,2600)
    for(const yaw of [0,Math.PI/2]){
      cam.position.copy(p);cam.lookAt(t.x+Math.sin(yaw),p.y,t.z-Math.cos(yaw));cam.updateMatrixWorld()
      world.update(p,0,cam,t.h);let active=0
      layer.traverse(o=>{if(!o.isInstancedMesh||!o.visible||!o.count)return
        active+=o.count;update(views,[o.name,o.geometry.name,o.count,o.layers.mask])
        for(const a of [o.instanceMatrix,o.instanceColor])if(a)bytes(views,a.array.subarray(0,a.itemSize*o.count))
      });assert(active>0);totals.push(active)
    }
  }
  assert(drawCount>100&&used.size>5)
  const proof={used:[...used].sort(([a],[b])=>a.localeCompare(b)),drawCount,draws:calls.digest('hex'),views:views.digest('hex'),visible:totals,rng:trip.state.rng}
  console.log(JSON.stringify({modelCount:baked.size,bufferBytes,proof}))
}
