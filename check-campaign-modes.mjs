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
const {createJourney,slot,saveSlot,hasSave,eraseSave}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),data=JSON.parse(read('area.json'))
const challenge='challenge',all='all-cards',other=saveSlot(challenge)
assert.equal(saveSlot(all),slot)
assert.notEqual(other,slot)
const memory=new Map()
const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
const run=(mode,seed=221)=>createJourney(world,buildMap(data),storage,seed,mode)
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
assert.deepEqual(restoredAll.place,JSON.parse(old).place)
assert.deepEqual(restoredLimited.place,JSON.parse(current).place)
assert.equal(restoredAll.state.campaignMode,undefined)
assert.equal(restoredLimited.state.campaignMode,challenge)
assert.equal(restoredLimited.state.checkpoint.campaignMode,challenge)

// The same old doorway and the shrine behind it now stand on separate
// floors. Migrate both positions once without transferring retired locks.
for(const [key,mode,raw] of [[slot,all,old],[other,challenge,current]]){
  const j=run(mode)
  j.begin()
  rest(j,18,.7)
  j.enter(j.map.zones.get(84).cells[0],.2)
  const v1=JSON.parse(memory.get(key))
  v1.wallRevision=1
  v1.place={x:-7.6,y:0,z:-266,yaw:.2}
  v1.checkpoint={x:0,y:0,z:-266,yaw:.7}
  for(const s of [v1.state,v1.state.checkpoint])s.roomExploration.outerWall=65536|131072|4096
  const backup=key+'.backup',savedBackup=memory.get(backup)
  memory.set(key,JSON.stringify(v1))
  const moved=run(mode),p=moved.begin(),w=moved.map.curtain
  assert(moved.saved&&!moved.error&&w.postern.open&&!w.outer.open&&!w.cooper.open)
  assert.equal(moved.map.at(p.x,p.z,p.y),moved.map.zones.get(84).cells[0])
  const {checkpoint,wallRevision}=JSON.parse(memory.get(key))
  assert.equal(wallRevision,2)
  assert.equal(moved.map.at(checkpoint.x,checkpoint.z,checkpoint.y),moved.map.zones.get(18).cells[0])
  assert.deepEqual([p.yaw,checkpoint.yaw],[.2,.7])
  memory.set(key,raw)
  if(!savedBackup)memory.delete(backup)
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
  assert.equal(now.wallRevision,2)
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
    const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1})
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
    await page.waitForFunction(k=>localStorage.getItem(k)!=null,slot)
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
    console.log('320×568 Chromium: both title paths, English and Chinese, keyboard mode selection, start and resume independently, scoped management and deletion.')
  }finally{
    await browser?.close()
    await new Promise(ok=>server.close(ok))
  }
}
