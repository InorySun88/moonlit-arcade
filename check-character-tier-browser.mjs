// Exercise the shipped preset selector, duel/practice controllers and payloads in Chromium.
// Castle-only staging keeps the graphics test small; never substitutes actors, GLBs or the renderer.
import assert from 'node:assert/strict'
import {saveSlot} from './dist/save-slots.js'
import fs from 'node:fs'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright'),dist=resolve(import.meta.dirname,'dist')
const mime={'.js':'text/javascript','.json':'application/json','.html':'text/html','.svg':'image/svg+xml','.css':'text/css','.webp':'image/webp','.glb':'model/gltf-binary','.gz':'application/octet-stream'}
const server=createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname,f=resolve(dist,'.'+(p==='/'?'/index.html':p))
  if(!f.startsWith(dist+sep)||!fs.existsSync(f)){res.writeHead(404).end();return}
  res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream')
  if(p==='/game.js'){
    let s=fs.readFileSync(f,'utf8').replace('Object.assign(world,buildCastle(layer,map,kit,lights,fittings))','Object.assign(world,{stages:[172,268],flames:[],beamSites:[],update(){}})')
    s=s.replace('const scene=new T.Scene()','const scene=globalThis.tierScene=new T.Scene()')
    res.end(s);return
  }
  fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port+'/'
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  let p
  const errors=[],gets=[]
  async function page(){
    p=await browser.newPage({viewport:{width:640,height:400},deviceScaleFactor:.5,reducedMotion:'reduce'})
    p.setDefaultNavigationTimeout(120000)
    p.on('pageerror',e=>{errors.push(e.message);console.error('page error',e)})
    p.on('console',m=>{if(m.type()==='error'){console.error('browser:',m.text());if(/THREE.WebGLProgram|shader error/i.test(m.text()))errors.push(m.text())}})
    p.on('request',r=>{if(r.url().includes('/art/cast/'))gets.push(r.url().split('/').at(-1))})
  }
  await page()
  async function has(id,tier){
    await p.waitForFunction(([id,tier])=>{let seen=0;window.tierScene?.traverse(o=>{if(o.userData.cast?.id===id&&o.userData.cast?.tier===tier){let n=0;o.traverse(s=>{if(s.isSkinnedMesh)n++});if(n)seen++}});return seen===1},[id,tier],{timeout:90000})
  }
  async function preset(value){await p.locator('#quality').evaluate((s,v)=>{s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}))},value)}
  await p.goto(url+'?demo=sosuke',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body.ready',{timeout:120000})
  await has('sosuke','lite');assert( gets.includes('Sosuke-Field.glb')&&!gets.some(x=>x==='Sosuke.glb'))
  await preset('0');await has('sosuke','lite');assert.equal(gets.filter(x=>x==='Sosuke-Field.glb').length,1)
  await preset('2');await has('sosuke','full');await preset('1');await has('sosuke','lite')
  console.log('PASS: three actual selector presets, no redundant lightweight fetch')
  const blocked=()=>p.route('**/Sosuke.glb',r=>r.fulfill({status:404,body:''}))
  await blocked();await Promise.all([p.waitForResponse(r=>r.url().endsWith('/Sosuke.glb')&&r.status()===404),preset('2')])
  await has('sosuke','lite');await p.unroute('**/Sosuke.glb')
  await preset('1')
  // Enter the actual training encounter: the default sparring opponent is court_frost.
  await p.locator('#demoFight').evaluate(b=>b.click())
  await has('court_frost','lite')
  await preset('2');await has('court_frost','full')
  await has('sosuke','full')
  assert.equal(await p.locator('#battle').evaluate(e=>e.hidden),false)
  console.log('PASS: failure fallback and live boss/guest switching')
  await p.close();await page()
  // Exercise the >25 MiB authored mesh through the same actual game bootstrap.
  await p.goto(url+'?demo=yae',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body.ready',{timeout:120000});await has('yae','lite')
  await preset('2');await has('yae','full')
  assert(gets.includes('Yae-Web.glb')&&gets.includes('Yae.glb.gz.1')&&gets.includes('Yae.glb.gz.2'));assert.deepEqual(errors,[])
  console.log('PASS: game preset 1→0→2→1, load failure retains field skin, live training boss changes tier and Yae full gzip decodes to a skinned actor.',gets)
  const slots=[saveSlot(),saveSlot('challenge')]
  for(const [id,stem,material,offset,first] of [['sakuya','Sakuya','Sakuya skin',2,1],['makoto','Makoto','01 • Complexion',1,5],['v7','V7','Face',1,2]]){
    await p.close();await page()
    await p.addInitScript(({keys,id})=>{
      if(new URLSearchParams(location.search).get('demo')===id)for(const key of keys)localStorage.setItem(key,'untouched')
    },{keys:slots,id})
    await p.goto(url+'?demo='+id+'&mode=challenge&map=04&room=2',{waitUntil:'domcontentloaded'})
    await p.waitForSelector('body.ready',{timeout:120000});await has(id,'lite')
    assert(await p.locator('#demoFace').isVisible())
    assert.equal(await p.locator('#demoFight:visible,#demoFlourish:visible,#guestPractice:visible').count(),id==='sakuya'?2:0)
    const expression=()=>p.evaluate(({material,offset})=>{
      let face
      window.tierScene.traverseVisible(o=>{if(o.material?.name===material)face=o.morphTargetInfluences})
      return Math.max(1,face.indexOf(1)+offset)
    },{material,offset})
    assert.equal(await expression(),first)
    await p.keyboard.press('p')
    await p.keyboard.press('e');assert.equal(await expression(),first+1)
    await preset('2');await has(id,'full');assert.equal(await expression(),first+1)
    // A failed downgrade must leave the current face on screen and be retryable
    // without picking a different preset. Hold the network response until checked.
    const field='**/'+stem+'-Field.glb',retry=p.locator('#demoRetry')
    const visible=()=>p.evaluate(id=>{
      const tiers=[]
      window.tierScene.traverseVisible(o=>{if(o.userData.cast?.id===id)tiers.push(o.userData.cast.tier)})
      return tiers
    },id)
    let fail
    const delay=new Promise(resolve=>fail=resolve)
    await p.route(field,async route=>{await delay;await route.fulfill({status:503,body:''})},{times:1})
    await Promise.all([p.waitForRequest(field),preset('1')])
    assert.deepEqual(await visible(),['full']);assert.equal(await expression(),first+1)
    assert(await retry.isVisible()&&await retry.isDisabled())
    await p.keyboard.press('e')
    fail()
    await p.locator('#demoRetry:enabled').waitFor()
    assert.match(await retry.innerText(),/重试|Retry/)
    assert.deepEqual(await visible(),['full']);assert.equal(await expression(),first+2)
    await retry.click();await has(id,'lite')
    assert.equal(await p.locator('#quality').inputValue(),'1')
    assert.deepEqual(await visible(),['lite']);assert.equal(await expression(),first+2)
    assert(await retry.isHidden())
    for(const n of Array.from({length:6},(_,i)=>(first+2+i)%8+1)){
      await p.locator('#demoFace').click();assert.equal(await expression(),n)
    }
    await preset('0');await has(id,'lite');assert.equal(await expression(),first)
    if(id==='sakuya'){
      await p.locator('#demoFight').click()
      await p.locator('#demoFlourish').click()
      await p.waitForSelector('body.sakuya-film')
      await p.locator('#demoFlourish').click()
      await p.waitForSelector('body.sakuya-film',{state:'detached'})
      assert.deepEqual(await visible(),['lite'])
    }
    assert(await p.evaluate(keys=>keys.every(k=>localStorage.getItem(k)==='untouched'&&!localStorage.getItem(k+'.backup')),slots))
    await p.locator('#leaveTour').click()
    await p.waitForURL(u=>!u.searchParams.has('demo')&&u.searchParams.get('mode')==='challenge',{waitUntil:'commit'})
    assert.deepEqual(errors,[])
    console.log('PASS:',stem,'remains visible during a delayed 503, retries the same tier with the latest expression and returns to the original campaign mode.')
  }
  // This flag alone opts the existing standing tour into a diagnostic body
  // exercise. No formal battle, roster entry or campaign state is created.
  await p.close();await page()
  await p.addInitScript(keys=>{
    if(new URLSearchParams(location.search).get('combatPreview')==='shared')for(const key of keys)localStorage.setItem(key,'untouched')
  },slots)
  await p.goto(url+'?demo=makoto&combatPreview=shared&mode=challenge',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body.ready',{timeout:120000});await has('makoto','lite')
  assert.match(await p.locator('#demoFace').innerText(),/技术测试|TECH TEST/)
  const markers=()=>p.evaluate(()=>{
    const cast=window.tierScene.getObjectByName('Cast makoto '+(document.getElementById('quality').value==='2'?'full':'lite'))
    return ['right','left'].map((s,i)=>{
      const dot=window.tierScene.getObjectByName('Shared motion test · '+s+' hand'),bone=cast?.getObjectByName('Hand'+(i?'L':'R'))
      if(!dot||!bone)return false
      return dot.getWorldPosition(dot.position.clone()).distanceTo(bone.getWorldPosition(bone.position.clone()))<1e-5
    })
  })
  await p.waitForFunction(()=>!!window.tierScene?.getObjectByName('Shared motion test · right hand')?.parent.visible)
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  assert.deepEqual(await markers(),[true,true])
  await p.locator('#demoFace').click();assert.match(await p.locator('#demoFace').innerText(),/挥击|swing/)
  await preset('2');await has('makoto','full')
  await p.waitForFunction(()=>!!window.tierScene?.getObjectByName('Shared motion test · right hand')?.parent.visible)
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  assert.deepEqual(await markers(),[true,true])
  await p.locator('#demoFace').click();assert.match(await p.locator('#demoFace').innerText(),/受击|Hit/)
  await preset('1');await has('makoto','lite')
  assert.equal(await p.locator('#demoFight:visible,#demoFlourish:visible,#guestPractice:visible').count(),0)
  assert(await p.evaluate(keys=>keys.every(k=>localStorage.getItem(k)==='untouched'&&!localStorage.getItem(k+'.backup')),slots))
  await p.locator('#leaveTour').click()
  await p.waitForURL(u=>!u.searchParams.has('demo')&&!u.searchParams.has('combatPreview')&&u.searchParams.get('mode')==='challenge',{waitUntil:'commit'})
  assert.deepEqual(errors,[])
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
