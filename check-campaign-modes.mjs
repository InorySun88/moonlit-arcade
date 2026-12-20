// node check-campaign-modes.mjs
// Optional production page check: CHROMIUM_PATH=/path/to/chromium
// npm install --no-save --package-lock=false playwright
// node check-campaign-modes.mjs --browser
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {birth} from './dist/outer-wall-plan.js'
import {buildMap} from './dist/area.js'

const read=file=>fs.readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {G,createJourney,slot,saveSlot,hasSave,eraseSave}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),data=JSON.parse(read('area.json'))
const challenge='challenge',all='all-cards',other=saveSlot(challenge)
assert.equal(saveSlot(all),slot)
assert.notEqual(other,slot)
const memory=new Map()
const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
const run=(mode,seed=221)=>createJourney(world,buildMap(data),storage,seed,mode)
const blade='solo_katana_01',rust='corridor_weapon'
assert.equal(G.gearTemplate(0,'weapon').id,blade)
assert(!G.getContent().equipment[rust])
function equipped(s){
  for(const at of [s,s.checkpoint]){
    assert.equal(at.items.filter(g=>g.templateId===blade).length,1)
    assert.equal(at.items.find(g=>g.uid===at.equipment.weapon).templateId,blade)
  }
}
function rest(j,id,yaw){
  const tile=j.map.zones.get(id).cells[0]
  j.enter({x:tile.x,y:tile.h,z:tile.z},yaw)
  assert.match(j.prompt(),/祈祷/)
  assert(j.interact().rest)
}
const fresh=run()
assert(!fresh.incompatible&&!fresh.saved)
fresh.begin();rest(fresh,0,.15)
const allSave=memory.get(slot)
assert.equal(JSON.parse(allSave).state.campaignMode,undefined)
storage.setItem(slot+'.backup',allSave)
const limited=run(challenge,421)
assert(!limited.saved&&!limited.incompatible)
assert.equal(limited.state.campaignMode,challenge)
limited.begin()
assert.equal(memory.get(slot),allSave)
const first=memory.get(other)
assert(first)
rest(limited,0,.45)
assert.equal(memory.get(slot),allSave)
const current=memory.get(other)
assert.notEqual(first,current)
assert.equal(JSON.parse(allSave).state.checkpoint.node,0)
assert.equal(JSON.parse(current).state.checkpoint.node,0)
assert.equal(JSON.parse(allSave).checkpoint.yaw,.15)
assert.equal(JSON.parse(current).checkpoint.yaw,.45)
const restoredAll=run(all),restoredLimited=run(challenge)
assert(restoredAll.saved&&restoredLimited.saved)
assert(!restoredAll.awakening&&!restoredLimited.awakening&&!restoredAll.incompatible&&!restoredLimited.incompatible)
equipped(restoredAll.state)
equipped(restoredLimited.state)
assert.deepEqual(restoredAll.place,JSON.parse(allSave).place)
assert.deepEqual(restoredLimited.place,JSON.parse(current).place)
assert.equal(restoredAll.state.campaignMode,undefined)
assert.equal(restoredLimited.state.campaignMode,challenge)
assert.equal(restoredLimited.state.checkpoint.campaignMode,challenge)

// Neither an old live state nor just an old checkpoint may enter the decoder.
const oldKeys={}
for(const [key,mode,raw] of [[slot,all,allSave],[other,challenge,current]]){
  assert.equal(JSON.parse(raw).wallRevision,2)
  for(const variant of ['live','checkpoint','wall']){
    const data=JSON.parse(raw)
    const at=variant==='checkpoint'?data.state.checkpoint:data.state
    if(variant==='wall')data.wallRevision=1
    else at.storySaveVersion=10
    at.lv=37
    at.worldState.flags.awakening_read=true
    const before=JSON.stringify(data)
    memory.set(key,before)
    const blocked=run(mode)
    assert(blocked.incompatible&&!blocked.saved&&blocked.awakening&&!blocked.active)
    assert.equal(blocked.state.lv,1)
    assert.deepEqual(blocked.place,birth)
    blocked.save()
    assert.equal(memory.get(key),before)
    if(variant==='live')oldKeys[key.replace('.v4','.v3')]=before
  }
  memory.set(key,'null')
  const invalidSlot=run(mode)
  invalidSlot.begin()
  assert(invalidSlot.blocked&&memory.get(key)==='null')
  memory.set(key,raw)
  // The live journey can cross the felled tree while its earlier checkpoint cannot.
  const journey=run(mode),tree=journey.map.curtain.tree
  const point=t=>({x:t.x,y:t.h,z:t.z})
  journey.begin()
  journey.enter(point(tree.trigger),0)
  assert(journey.interact().cut)
  const log=journey.map.zones.get(85).cells.find(t=>t.log)
  journey.enter(point(log),.2)
  journey.save(point(log),.2)
  const resumed=run(mode)
  assert(resumed.saved&&resumed.map.curtain.tree.open)
  assert.deepEqual(resumed.place,{...point(log),yaw:.2})
  const unsafe=JSON.parse(memory.get(key))
  unsafe.state.checkpoint.node=log.id
  unsafe.checkpoint=unsafe.place
  const invalid=JSON.stringify(unsafe)
  memory.set(key,invalid)
  assert(!run(mode).saved)
  assert.equal(memory.get(key),invalid)
  memory.set(key,raw)
}

// Refuse a manually misplaced valid payload rather than claiming it as the
// other profile. The original payload remains where it was before the load.
for(const [key,payload,mode] of [[other,allSave,challenge],[slot,current,all]]){
  const proper=memory.get(key)
  storage.setItem(key,payload)
  const crossed=run(mode)
  assert(!crossed.saved)
  crossed.begin()
  assert.equal(memory.get(key),payload)
  storage.setItem(key,proper)
}
storage.setItem(other+'.backup',current)
eraseSave(storage,challenge)
assert(!hasSave(storage,challenge)&&hasSave(storage,all))
assert.equal(memory.get(slot),allSave)
assert.equal(memory.get(slot+'.backup'),allSave)
limited.save() // Stale open run may not recreate the deleted slot.
assert(!hasSave(storage,challenge))
assert(!run(challenge).saved)

// Both copies must agree on the old story version. Import only on Continue,
// keep the other mode intact, and do not reimport after an explicit deletion.
for(const [key,mode,raw] of [[slot,all,allSave],[other,challenge,current]]){
  memory.clear()
  const data=JSON.parse(raw),source=key.replace('.v4','.v3')
  data.wallRevision=1
  for(const s of [data.state,data.state.checkpoint]){
    s.storySaveVersion=10
    s.zone=9;s.node=556
    s.visited['9:556']=true
    s.roomExploration.cellarRevision=2
    s.roomExploration.outerWall=65536|131072|4096
  }
  const old=JSON.stringify(data)
  memory.set(source+'.backup','keep')
  for(const revision of [undefined,3]){
    const sample=JSON.parse(old)
    for(const at of [sample.state,sample.state.checkpoint]){
      at.roomExploration.cellarRevision=revision
      at.node=8
      delete at.visited['9:556']
    }
    memory.set(source,JSON.stringify(sample))
    assert(run(mode).importing&&!memory.has(key))
  }
  memory.set(source,old)
  const earlier=run(mode)
  const newer=JSON.parse(old)
  newer.state.gold++
  memory.set(source,JSON.stringify(newer))
  earlier.begin()
  assert(earlier.error&&!memory.has(key))
  memory.set(source,old)
  const stale=run(mode),j=run(mode)
  assert(j.saved&&j.importing&&!j.awakening&&!memory.has(key))
  assert.deepEqual(j.begin(),birth)
  const now=JSON.parse(memory.get(key))
  assert.deepEqual(now.checkpoint,birth)
  for(const at of [now.state,now.state.checkpoint]){
    assert(!at.visited['9:556'])
    assert.deepEqual([at.storySaveVersion,at.roomExploration.cellarRevision,at.roomExploration.outerWall],[11,4,4096])
  }
  assert.deepEqual(now.state.items,data.state.items)
  rest(j,18,.7)
  stale.begin() // An earlier title preview cannot overwrite the newly imported save.
  assert.equal(run(mode).begin().yaw,.7)
  eraseSave(storage,mode)
  assert(!run(mode).saved)
  assert.equal(memory.get(source),old)
  assert.equal(memory.get(source+'.backup'),'keep')
}

// Starting over uses a separate generation. No legacy bytes, backups, settings
// or saves belonging to the other mode may change.
memory.clear()
const v3='eclipse.moonlit.rpg.v3'
assert.notEqual(slot,v3)
memory.set(v3+'.backup','backup only')
assert(run(all).incompatible&&!run(challenge).incompatible)
Object.assign(oldKeys,{[v3+'.backup']:'backup only',[v3+'.challenge.backup']:'challenge backup','eclipse.moonlit.camera.distance':'2.1'})
for(const [k,v] of Object.entries(oldKeys))memory.set(k,v)
for(const mode of [all,challenge]){
  const j=run(mode),before=new Map(memory)
  assert(j.incompatible&&!j.saved&&!j.active&&j.awakening)
  j.save()
  assert.deepEqual(memory,before)
  j.begin()
  j.begin()
  equipped(j.state)
  rest(j,0,.33)
  const resumed=run(mode)
  assert(resumed.saved&&!resumed.incompatible&&!resumed.awakening)
  assert.equal(resumed.place.yaw,.33)
  equipped(resumed.state)
  for(const [key,value] of before)assert.equal(memory.get(key),value)
}
console.log('Campaign saves: chapel migration, incompatible pairs, fresh game, independent profiles, backups and stale tabs passed.')

if(process.argv.includes('--browser')){
  const {default:http}=await import('node:http')
  const {createRequire}=await import('node:module')
  const {resolve,sep,extname}=await import('node:path')
  const {fileURLToPath}=await import('node:url')
  const {chromium}=createRequire(import.meta.url)('playwright')
  const dist=fileURLToPath(new URL('./dist',import.meta.url))
  const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}
  const server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1')
    const file=resolve(dist,'.'+decodeURIComponent(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname))
    if(!file.startsWith(dist+sep))return res.writeHead(404).end()
    const stream=fs.createReadStream(file)
    stream.once('error',()=>res.writeHead(404).end())
    stream.once('ready',()=>{res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');stream.pipe(res)})
  })
  await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
  let browser
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1})
    page.setDefaultNavigationTimeout(150_000)
    // Keep the actual game boot, first rendered frame, and all UI/persistence
    // handlers. The headless software GPU need not continually draw the idle scene.
    await page.route('**/game.js',async route=>{
      const response=await route.fetch(),source=await response.text()
      const finalScheduler='  bindInput()\n  requestAnimationFrame(animate)'
      assert(source.includes(finalScheduler))
      await route.fulfill({response,body:source.replace(finalScheduler,'  bindInput()')})
    })
    const url='http://127.0.0.1:'+server.address().port
    const ready=async()=>page.waitForFunction(()=>document.body.classList.contains('ready'),null,{timeout:120_000})
    const play=()=>page.locator('#play').innerText()
    const modeDetail=()=>page.locator('#campaignModeDetail').innerText()
    const readSave=k=>page.evaluate(k=>localStorage.getItem(k),k)
    await page.goto(url+'/',{waitUntil:'domcontentloaded'});await ready()
    assert.equal(await page.locator('#modeAll').getAttribute('aria-current'),'true')
    assert.match(await play(),/扮演银绫/)
    assert.equal(await modeDetail(),'完整卡库 · 独立存档')
    await page.evaluate(values=>{
      for(const [k,v] of Object.entries(values))localStorage.setItem(k,v)
    },oldKeys)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    const warning='此存档与新版不兼容，请开始新游戏。'
    assert.match(await play(),/开始新游戏/)
    assert.equal(await modeDetail(),warning)
    const opening=page.locator('#awakening')
    for(const key of ['w','v','v'])await page.keyboard.press(key)
    assert(!await opening.isVisible())
    assert.equal(await readSave(slot),null)
    await page.locator('#play').tap()
    assert.equal(await opening.getAttribute('data-shot'),'rescue')
    assert.equal(await readSave(slot),null)
    await opening.locator('.skip').tap()
    await page.waitForFunction(k=>localStorage.getItem(k)!=null,slot)
    equipped(JSON.parse(await readSave(slot)).state)
    assert.equal(await readSave(other),null)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    assert.match(await play(),/继续冒险/)
    assert.equal(await modeDetail(),'完整卡库 · 独立存档')
    await page.locator('#language').tap()
    // Real native link hit-testing and keyboard activation on the same title.
    const select=page.locator('#modeChallenge')
    assert.equal(await select.innerText(),'Challenge')
    await select.focus()
    await select.press('Enter')
    await page.waitForURL('**/?mode=challenge&lang=en');await ready()
    assert.equal(await select.getAttribute('aria-current'),'true')
    assert.match(await play(),/New game/)
    assert.equal(await modeDetail(),'Incompatible save. Please start a new game.')
    await page.locator('#language').tap()
    assert.equal(await modeDetail(),warning)
    await page.locator('#language').tap()
    const original=await readSave(slot)
    await page.locator('#play').tap()
    for(let i=0;i<13;i++){
      assert.equal(await readSave(other),null)
      if(i===5)assert.equal(await opening.getAttribute('data-shot'),'carry')
      await opening.locator('.advance').tap()
    }
    assert.equal(await opening.getAttribute('data-shot'),'lesson')
    equipped(JSON.parse(await readSave(other)).state)
    const topics=opening.locator('.topics button')
    assert.deepEqual(await topics.allTextContents(),['Gear','Explore','Map','Deck','Battle','Save'])
    for(const topic of await topics.all()){
      await topic.tap()
      assert.equal(await topic.getAttribute('aria-pressed'),'true')
    }
    await opening.locator('.skip').tap()
    assert(!await opening.isVisible())
    await page.waitForFunction(k=>localStorage.getItem(k)!=null,other)
    equipped(JSON.parse(await readSave(other)).state)
    assert.equal(JSON.parse(await readSave(other)).state.campaignMode,'challenge')
    assert.equal(await readSave(slot),original)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    assert.match(await play(),/Continue/)
    assert.equal(await modeDetail(),'Start with Oboro · separate save')
    await page.locator('#configBtn').tap()
    await page.locator('#manageSave').tap()
    await page.waitForURL('**/save/?mode=challenge&lang=en')
    assert.match(await page.locator('#saveTitle').innerText(),/^Challenge · Delete/)
    const requests=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname))
    assert(!requests.some(path=>path.endsWith('/game.js')||path.includes('/vendor/three')||path.includes('/rules/')),'Save management must not load the game')
    await page.locator('#eraseSave').tap()
    assert.equal(await readSave(other),null)
    assert.equal(await readSave(slot),original)
    // Old bookmarks still select the same slot and language without erasing anything.
    await page.goto(url+'/?mode=challenge&lang=en&save=manage',{waitUntil:'domcontentloaded'})
    await page.waitForURL('**/save/?mode=challenge&lang=en')
    assert.match(await page.locator('#saveTitle').innerText(),/^Challenge · Incompatible save/)
    assert(await page.locator('#eraseSave').isHidden())
    assert.equal(await readSave(slot),original)
    await page.locator('#keepSave').tap()
    await page.waitForURL('**/?mode=challenge&lang=en');await ready()
    assert.match(await play(),/New game/)
    await page.locator('#play').tap()
    await page.keyboard.press('Escape')
    assert(!await opening.isVisible())
    equipped(JSON.parse(await readSave(other)).state)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    assert.match(await play(),/Continue/)
    const challengeSave=await readSave(other)
    await page.locator('#modeAll').tap()
    await page.waitForURL('**/?lang=en');await ready()
    assert.match(await play(),/Continue/)
    assert.equal(await readSave(slot),original)
    assert.equal(await readSave(other),challengeSave)
    for(const [k,v] of Object.entries(oldKeys))assert(await readSave(k)===v,k+' changed')
    console.log('844×390 Chromium: incompatible saves preserved, both profiles, accept, skip, Esc, six lessons and scoped deletion.')
  }finally{
    await browser?.close()
    await new Promise(ok=>server.close(ok))
  }
}
