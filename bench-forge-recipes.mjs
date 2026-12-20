// node bench-forge-recipes.mjs <baseline-revision>
// Exercises the shipping satchel click handler, excluding DOM parsing, layout and paint.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'

const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
const engine='rules/soul-engine.js'
const median=a=>{const v=a.toSorted((a,b)=>a-b),i=v.length>>1;return v.length%2?v[i]:(v[i-1]+v[i])/2}

if(isMainThread){
  const ref=process.argv[2]
  assert(ref,'pass a baseline revision')
  const base=execFileSync('git',['show','--end-of-options',ref+':dist/'+engine],{cwd:new URL('.',import.meta.url),encoding:'utf8'})
  const workers=[]
  try{
    const results=[]
    for(const source of [base,read(engine)]){
      const w=new Worker(new URL(import.meta.url),{workerData:source});workers.push(w)
      results.push((await once(w,'message'))[0])
    }
    const [before,after]=results
    assert.deepEqual(before.parity,after.parity,'gear/RNG/UID, fallback scans or satchel replay changed')
    assert.equal(after.previewScans,0,'explicit forge previews should not enumerate candidates')
    const times=[[],[]]
    // Each pair visits every family; reverse run order on alternate pairs. No concurrent timing.
    for(let i=0;i<24;i++)for(const k of i%2?[1,0]:[0,1]){
      const w=workers[k];w.postMessage('time')
      const [ms]=await once(w,'message')
      if(i>=6)times[k].push(ms)
    }
    const [a,b]=times.map(median),wins=times[0].filter((t,i)=>t>times[1][i]).length
    console.log('Parity passed:',after.parity.draws,'gear draws;',after.parity.recipes,'recipes in',after.parity.families,'families;',after.designs,'designs.')
    console.log('Candidate scans for all family previews:',before.previewScans,'→',after.previewScans)
    console.log('Median CPU ms/selection:',a.toFixed(3),'→',b.toFixed(3),'('+((1-b/a)*100).toFixed(1)+'% lower);',wins+'/'+times[0].length,'pairs faster')
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
}else{
  const box=vm.createContext({console,structuredClone})
  for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
    vm.runInContext(f===engine?workerData:read(f),box,{filename:f})
  globalThis.SoulGame=box.SoulGame
  const {createSatchel}=await import('./dist/satchel.js')
  const G=box.SoulGame,catalog=G.getContent(),designs=Object.values(catalog.equipment),families=Object.keys(G.relics.collection)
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

  const s=G.newGame(221,'all-cards'),feedback={},scroll={scrollTop:0}
  const menu={classList:{toggle(){}},replaceChildren(){},showModal(){this.open=true},
    querySelector:q=>({'.scroll':scroll,'#feedback':feedback})[q]}
  globalThis.document={getElementById:id=>{assert.equal(id,'satchel');return menu}}
  const open=state=>{menu.open=false;createSatchel({state,dispatch:a=>G.dispatch(state,a)},()=>{})()}
  open(s)
  const click=code=>menu.onclick({target:{closest:()=>({dataset:{do:code}})}})
  const press=code=>{
    assert(menu.innerHTML.includes('data-do="'+code+'">'),'unavailable button: '+code)
    click(code)
  }
  press('smith '+G.arsenal.equipped(s))
  const start=scans
  let recipes=0
  for(const k of families){
    press('smith '+k)
    const n=G.relics.collection[k].length
    assert.equal(menu.innerHTML.match(/<article>/g)?.length,n)
    record(menu.innerHTML);recipes+=n
  }
  const previewScans=scans-start
  Object.assign(s,{zone:8,lv:40,gold:100000,materials:100,safe:true,weaponTypesOwned:[...catalog.arsenal.route]})
  for(let z=0;z<=8;z++)s.visited[z+':0']=true
  s.bosses['0:0']=true;G.syncStats(s)
  for(const [i,k] of families.entries()){
    press('smith '+k);record(menu.innerHTML)
    const id=G.relics.collection[k][i],gold=s.gold
    press('forge '+id)
    const gear=s.items.at(-1)
    assert.equal(gear.templateId,id);assert.equal(s.gold,gold-catalog.equipment[id].price)
    record([s,menu.innerHTML,feedback.textContent])
    press('upgrade '+gear.uid);assert.equal(gear.upgrade,1)
    record([s,menu.innerHTML,feedback.textContent])
    press('smith '+G.arsenal.equipped(s))
  }
  const purchases=[...G.familyShop(s).map(g=>({type:'buyWeapon',id:g.id})),
    ...Object.keys(G.SLOT_NAMES).map(what=>({type:'buy',what}))]
  for(const action of purchases){
    const n=s.items.length
    assert(G.dispatch(s,action).ok,JSON.stringify(action));assert.equal(s.items.length,n+1)
    if(action.id)assert.equal(s.items.at(-1).templateId,action.id)
    record([action,s])
  }
  assert(!G.dispatch(s,{type:'forge',id:'missing-recipe'}).ok)
  ec.candidates=candidates // never time the counter, assertions or checksums
  const fresh=G.newGame(221,'all-cards');open(fresh);press('smith '+G.arsenal.equipped(fresh))
  parentPort.postMessage({parity:{draws,recipes,families:families.length,trace:trace.digest('hex')},previewScans,designs:designs.length})
  parentPort.on('message',()=>{
    const t=performance.now()
    for(const k of families)click('smith '+k)
    parentPort.postMessage((performance.now()-t)/families.length)
  })
}
