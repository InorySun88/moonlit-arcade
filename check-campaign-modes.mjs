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
function equipped(s,weapon=blade){
  for(const at of [s,s.checkpoint]){
    assert.equal(at.items.filter(g=>g.templateId===blade).length,1)
    assert.equal(at.items.find(g=>g.uid===at.equipment.weapon).templateId,at===s?weapon:blade)
  }
}
function rest(j,id,yaw){
  const tile=j.map.zones.get(id).cells[0]
  j.enter({x:tile.x,y:tile.h,z:tile.z},yaw)
  assert.match(j.prompt(),/祈祷/)
  assert(j.interact().rest)
}
const legacy=run()
legacy.begin();rest(legacy,0,.15)
const old=memory.get(slot)
assert.equal(JSON.parse(old).state.campaignMode,undefined)
storage.setItem(slot+'.backup',old)
const limited=run(challenge,421)
assert(!limited.saved)
assert.equal(limited.state.campaignMode,challenge)
limited.begin()
assert.equal(memory.get(slot),old)
const first=memory.get(other)
assert(first)
rest(limited,0,.45)
assert.equal(memory.get(slot),old)
const current=memory.get(other)
assert.notEqual(first,current)
assert.equal(JSON.parse(old).state.checkpoint.node,0)
assert.equal(JSON.parse(current).state.checkpoint.node,0)
assert.equal(JSON.parse(old).checkpoint.yaw,.15)
assert.equal(JSON.parse(current).checkpoint.yaw,.45)
const restoredAll=run(all),restoredLimited=run(challenge)
assert(restoredAll.saved&&restoredLimited.saved)
assert(!restoredAll.awakening&&!restoredLimited.awakening)
equipped(restoredAll.state)
equipped(restoredLimited.state)
assert.deepEqual(restoredAll.place,JSON.parse(old).place)
assert.deepEqual(restoredLimited.place,JSON.parse(current).place)
assert.equal(restoredAll.state.campaignMode,undefined)
assert.equal(restoredLimited.state.campaignMode,challenge)
assert.equal(restoredLimited.state.checkpoint.campaignMode,challenge)

// An old first fight stored its own victory reward. The old rollback point
// may only own the rusty blade, while the live save already has both.
for(const [key,mode,raw] of [[slot,all,old],[other,challenge,current]]){
  const save=JSON.parse(raw),s=save.state
  for(const at of [s,s.checkpoint]){
    const weapon=at.items.find(g=>g.uid===at.equipment.weapon)
    if(at===s)at.items.push(G.makeGear(at,0,'weapon','common','刀',blade))
    Object.assign(weapon,{id:rust,templateId:rust,name:'生锈的刀',upgrade:2})
  }
  if(mode===all){
    const otherSword=G.makeGear(s,0,'weapon','common','刀','corridor_mist_blade')
    s.items.push(otherSword)
    s.equipment.weapon=otherSword.uid
  }
  s.worldState.receipts.encounter_early_flow_guard={victory:{equipmentId:blade}}
  memory.set(key,JSON.stringify(save))
  const migrated=run(mode)
  assert(!migrated.awakening)
  migrated.begin()
  const now=JSON.parse(memory.get(key)).state
  equipped(now,mode===all?'corridor_mist_blade':blade)
  assert(!JSON.stringify(now).includes(rust))
  assert(!now.worldState.receipts.encounter_early_flow_guard.victory)
  assert.equal(now.items.find(g=>g.templateId===blade).upgrade,2)
  memory.set(key,raw)
}

// Both profiles may have been anywhere in the castle. Older files have
// no wall revision, and both live and checkpoint coordinates are obsolete.
for(const [key,mode,raw] of [[slot,all,old],[other,challenge,current]]){
  const data=JSON.parse(raw)
  delete data.wallRevision
  data.place={x:0,y:134.4,z:19,yaw:1}
  data.checkpoint={x:100,y:-30,z:20,yaw:1}
  data.receipt={outcome:'lose'}
  for(const s of [data.state,data.state.checkpoint]){
    Object.assign(s,{zone:1,node:34,safe:false,battle:{zone:1},gameOver:true,hp:0})
    s.visited['0:304']=s.visited['1:34']=true
    s.roomExploration.outerWall=4|1024|16
    s.worldState.flowPending={zone:1,node:34}
  }
  const prior=JSON.stringify(data),backup=key+'.backup',savedBackup=memory.get(backup)
  memory.set(key,prior)
  const journey=run(mode)
  assert(journey.saved&&!journey.error)
  assert.equal(memory.get(key),prior)
  assert.deepEqual(journey.begin(),birth)
  assert.equal(memory.get(backup),savedBackup??prior)
  const now=JSON.parse(memory.get(key))
  assert.deepEqual(now.checkpoint,birth)
  assert.equal(now.receipt,null)
  assert.equal(now.wallRevision,1)
  assert.deepEqual(now.state.items,data.state.items)
  assert.deepEqual(now.state.souls,data.state.souls)
  for(const s of [now.state,now.state.checkpoint]){
    assert.equal(s.zone,0)
    assert.equal(s.node,0)
    assert(s.hp>0&&!s.gameOver&&!s.battle&&s.safe)
    assert(!s.visited['0:304']&&s.visited['1:34'])
    assert.equal(s.roomExploration.outerWall,4|1024)
    assert(!s.worldState.flowPending)
  }
  rest(journey,33,.65)
  assert.equal(run(mode).state.node,33,'new saves must not migrate again')
  memory.set(key,raw)
  if(!savedBackup)memory.delete(backup)
}

// Refuse a manually misplaced valid payload rather than claiming it as the
// other profile. The original payload remains where it was before the load.
for(const [key,payload,mode] of [[other,old,challenge],[slot,current,all]]){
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
assert.equal(memory.get(slot),old)
assert.equal(memory.get(slot+'.backup'),old)
limited.save() // Stale open run may not recreate the deleted slot.
assert(!hasSave(storage,challenge))
assert(!run(challenge).saved)
console.log('Campaign saves: legacy slot, independent profile/backup/checkpoint, wrong-slot isolation, deletion and stale tab passed.')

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
    await page.locator('#play').tap()
    const opening=page.locator('#awakening')
    assert.equal(await opening.getAttribute('data-shot'),'rescue')
    assert.equal(await readSave(slot),null)
    await opening.locator('.skip').tap()
    await page.waitForFunction(k=>localStorage.getItem(k)!=null,slot)
    equipped(JSON.parse(await readSave(slot)).state)
    assert.equal(await readSave(other),null)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    assert.match(await play(),/继续冒险/)
    await page.locator('#language').tap()
    // Real native link hit-testing and keyboard activation on the same title.
    const select=page.locator('#modeChallenge')
    assert.equal(await select.innerText(),'Challenge')
    await select.focus()
    await select.press('Enter')
    await page.waitForURL('**/?mode=challenge&lang=en');await ready()
    assert.equal(await select.getAttribute('aria-current'),'true')
    assert.match(await play(),/Enter as Yinling/)
    assert.equal(await modeDetail(),'Start with Oboro · separate save')
    await page.locator('#language').tap()
    assert.equal(await modeDetail(),'胧月流起步 · 独立存档')
    await page.locator('#language').tap()
    assert.equal(await modeDetail(),'Start with Oboro · separate save')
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
    assert.equal(JSON.parse(await readSave(other)).state.campaignMode,'challenge')
    assert.equal(await readSave(slot),original)
    await page.reload({waitUntil:'domcontentloaded'});await ready()
    assert.match(await play(),/Continue/)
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
    assert.match(await page.locator('#saveTitle').innerText(),/^Challenge · No save/)
    assert.equal(await readSave(slot),original)
    await page.locator('#keepSave').tap()
    await page.waitForURL('**/?mode=challenge&lang=en');await ready()
    assert.match(await play(),/Enter as Yinling/)
    await page.locator('#modeAll').tap()
    await page.waitForURL('**/?lang=en');await ready()
    assert.match(await play(),/Continue/)
    console.log('844×390 Chromium: skip and full opening, six lessons, both languages, independent saves and scoped deletion.')
  }finally{
    await browser?.close()
    await new Promise(ok=>server.close(ok))
  }
}
