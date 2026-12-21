// Guard the non-forging cases from the former forge-preview benchmark.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
const engine='rules/soul-engine.js'
if(isMainThread){
  const ref=process.argv[2]||'HEAD'
  const base=execFileSync('git',['show','--end-of-options',ref+':dist/'+engine],{cwd:new URL('.',import.meta.url),encoding:'utf8'})
  const results=[]
  for(const code of [base,read(engine)]){
    const w=new Worker(new URL(import.meta.url),{workerData:code})
    try{results.push((await once(w,'message'))[0])}finally{await w.terminate()}
  }
  assert.deepEqual(results[0],results[1])
  console.log('Gear draws, UID/RNG, fallback candidates and purchases matched:',results[1])
}else{
  const box=vm.createContext({console,structuredClone})
  for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(f===engine?workerData:read(f),box,{filename:f})
  globalThis.SoulGame=box.SoulGame
  const {G,catalog}=await import('./dist/rpg.js'),designs=Object.values(catalog.equipment)
  const ec=box.EclipseEquipment,candidates=ec.candidates
  let scans=0
  ec.candidates=(...args)=>{scans++;return candidates(...args)}
  const trace=createHash('sha256')
  const record=x=>trace.update(JSON.stringify(x)+'\n')
  let draws=0
  for(const seed of [0,221,0xffffffff]){
    const s=G.newGame(seed,'all-cards')
    s.zone=8;s.weaponTypesOwned=[...catalog.arsenal.route]
    const roll=(zone,slot,quality,type,id)=>{
      const old=scans,g=G.makeGear(s,zone,slot,quality,type,id)
      // For missing/invalid IDs the original candidate and RNG paths must remain intact.
      record([seed,zone,slot,quality,type,id,g,s.rng,s.nextItemId,!catalog.equipment[id]?scans-old:null]);draws++
    }
    for(const d of designs){
      roll(d.minTier??0,d.slot,'common',d.weaponType,d.id)
      roll(8,d.slot,undefined,d.weaponType,d.id)
    }
    for(let z=0;z<=12;z++)for(const slot of Object.keys(G.SLOT_NAMES))
      for(const id of [undefined,null,'','missing-recipe'])roll(z,slot,undefined,undefined,id)
    for(const type of catalog.arsenal.route)for(const zone of [0,1,8])for(const q of ['common','uncommon','rare','epic'])
      roll(zone,'weapon',q,type)
    roll(0,'unknown-slot',undefined)
    roll(0,'weapon','epic','弓','relic_bow_1') // rejected before selection
    roll(3,'boots','uncommon',undefined,'corridor_weapon') // existing out-of-slot behavior
  }

  const s=G.newGame(221,'all-cards')
  Object.assign(s,{zone:8,lv:40,gold:100000,materials:100,safe:true,weaponTypesOwned:[...catalog.arsenal.route]})
  for(let z=0;z<=8;z++)s.visited[z+':0']=true
  s.bosses['0:0']=true;G.syncStats(s)
  const purchases=[...G.familyShop(s).map(g=>({type:'buyWeapon',id:g.id})),
    ...Object.keys(G.SLOT_NAMES).map(what=>({type:'buy',what}))]
  for(const action of purchases){
    const n=s.items.length
    assert(G.dispatch(s,action).ok,JSON.stringify(action));assert.equal(s.items.length,n+1)
    if(action.id)assert.equal(s.items.at(-1).templateId,action.id)
    record([action,s])
  }
  parentPort.postMessage({draws,designs:designs.length,purchases:purchases.length,trace:trace.digest('hex')})
}
