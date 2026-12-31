// Optional real WebGL regression. Run with Playwright + Chromium, also with --touch or --full.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'

const {chromium}=createRequire(import.meta.url)('playwright')
const touch=process.argv.includes('--touch'),dist=resolve(import.meta.dirname,'dist')
const tier=process.argv.includes('--full')?'full':'lite'
const read=file=>fs.readFileSync(resolve(dist,file),'utf8')
loadTestRules(read)
const {createJourney,saveSlot}=await import('./dist/rpg.js')
const {disciplines}=await import('./dist/practice.js')
const saves={},storage={getItem:k=>saves[k]??null,setItem:(k,v)=>saves[k]=v}
for(const mode of ['all-cards','challenge']){
  const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,782,mode)
  trip.begin({newGame:true})
  assert(saves[saveSlot(mode)])
}
const mime={'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}
const server=createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),file=resolve(dist,'.'+(u.pathname==='/'?'/index.html':u.pathname))
  if(!file.startsWith(dist+sep))return res.writeHead(403).end()
  const stream=fs.createReadStream(file)
  stream.on('error',()=>res.writeHead(404).end())
  stream.once('ready',()=>{res.setHeader('content-type',mime[extname(file)]||'application/octet-stream');stream.pipe(res)})
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const origin='http://127.0.0.1:'+server.address().port
const url=origin+(touch?'/?mode=challenge':'/')
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']})
  const p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1024,height:640},deviceScaleFactor:.55,
    isMobile:touch,hasTouch:touch,storageState:{cookies:[],origins:[{origin,localStorage:Object.entries(saves).map(([name,value])=>({name,value}))}]}})
  p.setDefaultTimeout(120000)
  const errors=[],guestAssets=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('request',r=>{if(/tsubaki\.(bin|js)$/.test(r.url()))guestAssets.push(r.url())})
  // Observe footfalls, grip and contact poses without altering the clock or inputs.
  await p.route('**/game.js',async route=>{
    const response=await route.fetch(),line='if(ride?.prayer)hero.pray(ride.t)'
    const js=await response.text()
    assert(js.includes(line))
    await route.fulfill({response,body:js.replace(line,line+`
    if(hero.guest)window.castTier=hero.root.children.find(o=>o.visible&&o.userData.cast?.id==='tsubaki')?.userData.cast.tier
    if(hero.guest&&walkSpeed>1.55){
      const root=hero.root,foot=name=>root.worldToLocal(root.getObjectByName(name).getWorldPosition(V())).z
      const span=foot('RightFoot')-foot('LeftFoot')
      const steps=window.steps??={walk:new Set(),run:new Set()}
      if(Math.abs(span)>.11)(walkSpeed>3.9?steps.run:steps.walk).add(Math.sign(span))
    }`)})
  })
  await p.route('**/duel.js',async route=>{
    const response=await route.fetch(),js=await response.text(),line='\n    camera.updateProjectionMatrix();camera.updateMatrixWorld()'
    assert.equal(js.split(line).length,2)
    await route.fulfill({response,body:js.replace(line,line+`
    if(hero.guest&&attack){
      const guest=model.getObjectByName('Tsubaki'),ferrule=guest.getObjectByName('RightHand').localToWorld(V(...guest.userData.outlet))
      const contact=motionPose&&Math.abs(motionPose.offset)<1e-6
      const open=guest.getObjectByName('LeftCup_Skin').morphTargetInfluences[0]
      // The driver still aims the effects when the tiered GLB takes over.
      // Measure the actual skinned tip on direct hits, excluding secondary effects.
      const skin=model.children.find(o=>o.userData.cast?.id==='tsubaki'),part=name=>skin.getObjectByName(name)
      model.updateMatrixWorld(true)
      const grip=part('RightHand').localToWorld(V(...guest.userData.outlet))
      const hit=clip.hits.find(h=>Math.abs(h.at-age)<1e-6&&h.type==='damage'&&!h.follow)
      let miss=null
      if(contact&&hit){
        const lash=part('Kaeritoge_Lash'),pos=lash.geometry.attributes.position,tip=V()
        let n=0
        // Last cross-section of the 3.8103 m braid, in bind space.
        for(let i=0;i<pos.count;i++)if(pos.getY(i)>3.8102){tip.add(lash.getVertexPosition(i,V()));n++}
        miss=lash.localToWorld(tip.multiplyScalar(1/n)).distanceTo(contactPoint)
      }
      ;(window.moves??=[]).push({id:clip.id,gap:ferrule.distanceTo(blade.start),cast,open,
        tier:skin.visible&&model.visible&&skin.userData.cast.tier,hand:part('LeftCup_Skin').morphTargetInfluences[0],
        grip:grip.distanceTo(part('Lash0').getWorldPosition(V())),strike:miss,at:hit?.at,
        miss:contact?blade.end.distanceTo(contactPoint):null,tip:blade.end.clone().project(camera).toArray()})
    }`)})
  })
  const press=s=>touch?p.locator(s).tap():p.locator(s).click()
  const unchanged=async()=>assert.deepEqual(await p.evaluate(()=>({...localStorage})),saves)
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body.ready #play')
  assert.equal(await p.locator('#title #akariDemo,#title #guestDemo').count(),0)
  assert.deepEqual(guestAssets,[])
  assert.equal(await p.locator('#play').innerText(),'继续冒险')
  const legacy=new URL(url);legacy.searchParams.set('demo','tsubaki')
  await p.goto(legacy.href,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('body.ready[data-view=tour] #guestPractice')
  console.log('Opened unsaved tour',p.url())
  await unchanged()
  await press('#configBtn')
  await p.locator('#quality').selectOption(tier==='full'?'2':'0')
  await press('#resume')
  await p.waitForFunction(t=>window.castTier===t,tier)
  await press('#demoFlourish')
  await p.waitForSelector('body.flurry')
  if(touch){
    const pad=await p.locator('#stick').boundingBox(),x=pad.x+pad.width/2,y=pad.y+pad.height/2
    const cdp=await p.context().newCDPSession(p)
    const send=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dy==null?[]:[{id:1,x,y:y+dy}]})
    await send('touchStart',0);await send('touchMove',-pad.height*.48)
    await p.waitForFunction(()=>window.steps?.walk.size===2)
    await send('touchEnd')
    await press('#run')
    await send('touchStart',0);await send('touchMove',-pad.height*.48)
    await p.waitForFunction(()=>window.steps?.run.size===2)
    await send('touchEnd')
    await press('#guestPractice')
  }else{
    await p.keyboard.down('w')
    await p.waitForFunction(()=>window.steps?.walk.size===2)
    await p.keyboard.press('Shift')
    await p.waitForFunction(()=>window.steps?.run.size===2)
    await p.keyboard.up('w')
    await p.keyboard.press('e')
  }
  const ready=()=>p.waitForSelector('#battle.training:not(.busy) #stylePick')
  await ready()
  assert(!await p.locator('body.flurry').count())
  console.log('Walk, sprint and practice opened')
  assert.equal(await p.locator('#stylePick').inputValue(),'coil')
  assert.equal(await p.locator('#duelist strong').first().textContent(),'椿')
  const schools=Object.keys(disciplines).filter(k=>disciplines[k].family==='whip')
  assert.deepEqual(await p.locator('#stylePick option').evaluateAll(a=>a.map(e=>e.value)),schools)
  await press('[data-act=roster]')
  await press('#practiceGesture')
  await p.waitForSelector('body.flurry')
  await p.waitForSelector('body.flurry',{state:'detached'})
  await unchanged()
  for(const school of schools){
    await p.locator('#stylePick').selectOption(school)
    const ids=Array.from(disciplines[school].cards)
    assert.deepEqual(await p.locator('#hand .card').evaluateAll(a=>a.map(e=>e.dataset.id)),ids)
    for(const [i,id] of ids.entries()){
      if(touch){
        const card='#hand [data-i="'+i+'"]'
        await press(card);await press(card)
      }else await p.keyboard.press(String(i+1))
      await p.waitForFunction(id=>window.moves?.some(c=>c.id===id),id)
      await ready()
    }
    console.log(school,ids.length,'moves')
  }
  const frames=await p.evaluate(()=>window.moves)
  const hits=frames.filter(f=>f.miss!==null)
  assert(hits.length>=21&&hits.every(h=>h.miss<.001))
  assert(frames.every(f=>f.gap<.001&&f.tip.every(n=>Math.abs(n)<=1)))
  assert(frames.some(f=>f.cast>.7)&&frames.some(f=>f.open>.95))
  const direct=frames.filter(f=>f.strike!==null)
  assert(frames.every(f=>f.tier===tier&&f.grip<.001)&&frames.some(f=>f.hand>.95),tier+' visible grip and release')
  assert.equal(new Set(direct.map(f=>f.id+'@'+f.at)).size,26,tier+' direct hits')
  assert(direct.every(f=>f.strike<.0005),tier+' skinned whip missed the target')
  console.log(tier,'maximum tip error (mm)',1000*Math.max(...direct.map(f=>f.strike)))
  await press('[data-act=free]')
  assert.equal(await p.locator('#stylePick').inputValue(),schools.at(-1))
  await press('[data-act=exitPractice]')
  await p.waitForSelector('#guestPractice')
  assert(!await p.locator('#satchel').isVisible())
  await unchanged()
  await press('#leaveTour')
  await p.waitForURL(url)
  await p.waitForSelector('body.ready #play')
  assert.equal(await p.locator('#play').innerText(),'继续冒险')
  await unchanged()
  assert.deepEqual(errors,[])
  console.log(touch?'touch':'desktop',frames.length,'attack frames,',hits.length,'contacts, both saves unchanged')
}finally{
  await browser?.close()
  server.close()
}
