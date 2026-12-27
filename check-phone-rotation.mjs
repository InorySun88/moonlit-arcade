// Optional real Chromium regression: install playwright and Chromium as for check-field-menu.mjs.
// Default: handset matrix + complete CPU-renderer input regression. --devices and
// --cpu run those separately. --game draws the entry/guard/battle in actual WebGL;
// --saves stops after the title/manager regression. Use CHROMIUM_PATH if needed. All mobile profiles here are Chromium emulations.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {saveSlot} from './dist/save-slots.js'

const {chromium,devices}=createRequire(import.meta.url)('playwright')
const dir=fileURLToPath(new URL('./dist',import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.json':'application/json','.woff2':'font/woff2'}
const server=createServer((req,res)=>{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname),f=resolve(dir,'.'+path+(path.endsWith('/')?'index.html':''))
  if(!f.startsWith(dir+sep))return res.writeHead(404).end()
  const stream=createReadStream(f)
  stream.once('error',()=>res.writeHead(404).end())
  stream.once('ready',()=>{res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'});stream.pipe(res)})
})
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port
const upright={width:360,height:640},sideways={width:640,height:360}
const args=process.argv.slice(2),cpu=!args.includes('--game'),withGame=!args.includes('--devices')
const withDevices=!args.includes('--game')&&!args.includes('--cpu')&&!args.includes('--saves')
let browser
const waitGate=(page,on)=>page.waitForFunction(on=>document.querySelector('#phoneRotation').matches(':modal')===on,on)
const loadGate=page=>page.evaluate(async()=>{await import('./phone-rotation.js')})
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:
    withGame&&!cpu?['--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']:['--disable-gpu','--disable-webgl']})
  if(withDevices){
    const tablet='Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
    for(const [name,profile,expected] of [
      ['iPhone',devices['iPhone 13'],true],['Android phone',devices['Pixel 7'],true],
      ['iPad',devices['iPad (gen 7)'],false],['Android tablet',{userAgent:tablet,isMobile:true,hasTouch:true},false],
      ['narrow desktop',{isMobile:false,hasTouch:false},false],['touch desktop',{isMobile:false,hasTouch:true},false]
    ]){
      assert(profile,name+' profile not installed')
      const page=await browser.newPage({...profile,viewport:upright,deviceScaleFactor:1})
      try{
        // The gate is deliberately independent of the large game graph.
        await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
        if(name==='iPhone')await page.addInitScript(()=>Object.defineProperty(screen.orientation,'lock',{value:undefined}))
        if(name==='Android phone')await page.addInitScript(()=>Object.defineProperty(screen.orientation,'lock',{
          value:orientation=>{window.requestedOrientation=orientation;return Promise.resolve()}
        }))
        await page.goto(url+'/?lang=en');await loadGate(page)
        assert.equal(await page.locator('#phoneRotation').evaluate(e=>e.matches(':modal')),expected,name)
        if(name==='iPhone')assert(await page.locator('#rotatePhone').isHidden())
        if(name==='Android phone'){
          await page.locator('#rotatePhone').tap()
          assert.equal(await page.evaluate(()=>window.requestedOrientation),'landscape')
          assert(await page.locator('#phoneRotation').evaluate(e=>e.matches(':modal'))) // an accepted request isn't a resize
          assert.equal(await page.evaluate(()=>document.fullscreenElement),null)
          // Soft keyboards can shrink only the viewport, not rotate the screen.
          const cdp=await page.context().newCDPSession(page)
          await cdp.send('Emulation.setDeviceMetricsOverride',{width:360,height:230,screenWidth:360,screenHeight:640,deviceScaleFactor:1,mobile:true,screenOrientation:{type:'portraitPrimary',angle:0}})
          await page.waitForFunction(()=>innerWidth>innerHeight)
          assert(await page.locator('#phoneRotation').evaluate(e=>e.matches(':modal')))
        }
        if(expected){
          assert.match(await page.locator('#rotationTitle').innerText(),/Rotate to landscape/)
          await page.setViewportSize(sideways);await waitGate(page,false)
          await page.setViewportSize(upright);await waitGate(page,true)
        }else{
          // Non-handsets retain native controls even when both narrow and touch-capable.
          await page.locator('#modeChallenge').focus()
          await page.keyboard.press('Enter')
          await page.waitForURL('**/?mode=challenge')
        }
        // Direct/bookmarked removal stays lightweight, mode-scoped, and guarded.
        await page.setViewportSize(upright)
        await page.goto(url+'/save/?mode=challenge&lang=en')
        await page.locator('#saveTitle').waitFor({state:'attached'})
        await page.evaluate(async()=>{await import('../phone-rotation.js')})
        assert.equal(await page.locator('#phoneRotation').evaluate(e=>e.matches(':modal')),expected)
        if(name==='iPhone')assert(await page.locator('#rotatePhone').isHidden())
        assert.match(await page.locator('#saveTitle').innerText(),/^Challenge · No save/)
        const requests=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname))
        assert(!requests.some(p=>p.endsWith('/game.js')||p.includes('/vendor/three')||p.includes('/rules/')))
        console.log(name,'passed')
      }finally{await page.close()}
    }
  }
  if(withGame)await (async()=>{
    const page=await browser.newPage({...devices['Pixel 7'],viewport:upright,deviceScaleFactor:.4,reducedMotion:'reduce'})
    page.setDefaultTimeout(cpu?12_000:65_000)
    await page.addInitScript(()=>{
      window.lockAttempts=0
      Object.defineProperty(screen.orientation,'lock',{value:()=>{
        window.lockAttempts++
        return Promise.reject(new DOMException('Denied','NotAllowedError'))
      }})
      window.testDocumentId=performance.timeOrigin
    })
    // Probe the actual scene, controls, battle and update clock. On --cpu replace
    // only the WebGL draw target. --saves keeps the first frame and normal UI
    // handlers but need not render an idle castle throughout a fullscreen test.
    await page.route('**/game.js',async r=>{
      const response=await r.fetch(),entry='  bindInput()\n  requestAnimationFrame(animate)'
      let source=await response.text()
      if(cpu){
        const target="new T.WebGLRenderer({canvas:graphics,powerPreference:'high-performance',alpha:false,depth:false,preserveDrawingBuffer:true})"
        assert.equal(source.split(target).length,2)
        source=source.replace(target,`({domElement:graphics,shadowMap:{},extensions:{has:()=>false},
          setPixelRatio(r){this.r=r},setSize(w,h){graphics.width=w*this.r;graphics.height=h*this.r},
          getDrawingBufferSize(v){return v.set(graphics.width,graphics.height)},setRenderTarget(){},render(){}})`)
      }
      assert.equal(source.split(entry).length,2)
      await r.fulfill({response,body:source.replace(entry,`  const combat=hero.combat
  let fieldSwings=0
  hero.combat=function(...args){if(!duel.active)fieldSwings++;return combat.apply(this,args)}
  window.rotationSnapshot=()=>({time,fieldTime,fieldSwings,view,yaw,held:[...held],stick:[stick.x,stick.z],position:player.toArray(),fighting:duel.active,locked:duel.locked,turn:trip.state.battle?.turn,hp:trip.state.hp,guard:trip.guardAlerted,cards:trip.state.battle?.hand,events:trip.state.battle?.events?.length})
`+(args.includes('--saves')?'  bindInput()':entry))})
    })
    const errors=[];page.on('pageerror',e=>errors.push(String(e)))
    let wingRequests=0
    page.on('request',r=>{if(new URL(r.url()).pathname==='/textures/wing.webp')wingRequests++})
    const snapshot=()=>page.evaluate(()=>window.rotationSnapshot())
    const key=saveSlot('all-cards')
    const readSave=()=>page.evaluate(k=>localStorage.getItem(k),key)
    const cdp=await page.context().newCDPSession(page)
    const sendTouch=async(type,touchPoints)=>{
      let timer
      try{
        await Promise.race([cdp.send('Input.dispatchTouchEvent',{type,touchPoints}),new Promise((_,fail)=>{
          timer=setTimeout(()=>fail(Error('Timed out while dispatching '+type)),cpu?6000:30000)
        })])
      }finally{clearTimeout(timer)}
    }
    const turn=async on=>{await page.setViewportSize(on?upright:sideways);await waitGate(page,on)}
    const press=async k=>page.keyboard.press(k)
    const currentId=()=>page.evaluate(()=>window.testDocumentId)
    const performanceQuality=async()=>{
      await page.locator('#configBtn').tap()
      await page.locator('#quality').selectOption('0')
      await page.locator('#resume').tap()
    }
    try{
      await page.goto(url,{waitUntil:'domcontentloaded'});await loadGate(page);await waitGate(page,true)
      const id=await currentId()
      await page.locator('#rotatePhone').focus()
      await press('Enter')
      assert.match(await page.locator('#rotationStatus').innerText(),/手动/)
      assert.equal(await page.evaluate(()=>window.lockAttempts),1,'fresh Enter must activate the rotation button')
      await press('Escape');await press('w');await waitGate(page,true)
      assert.equal(await page.locator('body').getAttribute('data-view'),'title')
      assert.equal(await readSave(),null)
      await turn(false)
      await page.waitForFunction(()=>!!window.rotationSnapshot,null,{timeout:120_000})
      // Handset links must not release the title's native fullscreen/orientation.
      // Seed after boot; these sentinel save bytes are for this disposable context only.
      const other=saveSlot('challenge')
      await page.evaluate(([slot,other])=>{
        for(const k of [slot,slot+'.backup',other,other+'.backup'])localStorage.setItem(k,'test '+k)
      },[key,other])
      const manage=async()=>{
        await page.locator('#configBtn').tap()
        await page.locator('#manageSave').tap()
        await page.locator('#saveTitle').waitFor()
        assert.equal(await currentId(),id)
        assert(await page.evaluate(()=>!!document.fullscreenElement))
        assert.equal(await page.evaluate(()=>document.activeElement.id),'keepSave')
      }
      const back=async()=>{
        await page.locator('#keepSave').tap()
        await page.waitForFunction(()=>!document.querySelector('#titleSave').open)
      }
      await page.locator('#full').tap()
      await manage();await turn(true)
      assert(await page.locator('#eraseSave').evaluate(el=>{
        const r=el.getBoundingClientRect()
        return !!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('#phoneRotation')
      }),'a portrait viewport must not expose Delete')
      await turn(false);await back()
      assert.equal(await readSave(),'test '+key)
      await manage();await page.locator('#eraseSave').tap()
      assert(await page.locator('#eraseSave').isHidden())
      assert.equal(await readSave(),null)
      await back()
      assert.match(await page.locator('#play').innerText(),/扮演银绫/)
      await page.evaluate(([slot,other])=>{
        if(localStorage.getItem(slot+'.backup')!==null)throw Error('selected backup survived')
        for(const k of [other,other+'.backup']){
          if(localStorage.getItem(k)!=='test '+k)throw Error('other slot changed')
          localStorage.removeItem(k)
        }
      },[key,other])
      assert.equal(await currentId(),id)
      assert(await page.evaluate(()=>!!document.fullscreenElement))
      await page.locator('#full').tap()
      assert.deepEqual(errors,[])
      console.log('Phone title, native fullscreen, rotation guard, cancellation and mode-scoped deletion passed.')
      if(args.includes('--saves'))return
      await performanceQuality();await page.locator('#play').tap()
      const opening=page.locator('#awakening')
      const rotatePage=async control=>{
        await control.focus()
        const counter=opening.locator('.storyCount'),pageNumber=await counter.innerText()
        const before=await snapshot(),save=await readSave()
        await turn(true)
        for(const key of ['Escape','ArrowRight','w'])await press(key)
        assert.equal(await page.locator('dialog[open]').count(),2)
        await turn(false)
        assert(await control.evaluate(e=>document.activeElement===e))
        assert.equal(await counter.innerText(),pageNumber)
        assert.equal(await currentId(),id)
        await page.waitForTimeout(120)
        assert.deepEqual(await snapshot(),before,'the opening still pauses exploration after rotation')
        assert(await readSave()===save,'rotating during the opening must not write the save')
      }
      for(let i=0;i<6;i++)await press('ArrowRight')
      assert.equal(await opening.getAttribute('data-shot'),'carry')
      await rotatePage(opening.locator('.advance'))
      assert.equal(await readSave(),null)
      await press('Enter')
      for(let i=7;i<13;i++)await press('ArrowRight')
      assert.equal(await opening.getAttribute('data-shot'),'lesson')
      const deck=opening.locator('.topics button').nth(3)
      await deck.tap()
      await rotatePage(deck)
      assert.equal(await deck.getAttribute('aria-pressed'),'true')
      await opening.locator('.skip').tap()
      await page.waitForFunction(k=>!!localStorage.getItem(k),key)
      console.log('Prologue and tutorial retain page, focus, clock and save across rotation.')
      assert.equal((await snapshot()).view,'walk')
      await page.locator('#talkFujino').tap()
      const beforeChat=await readSave()
      assert.deepEqual(await opening.locator('.talkChoices button').allTextContents(),['闲聊','新手引导','狮纹之誓 · 好感'])
      await opening.locator('.chat').tap()
      assert.match(await opening.locator('.storyText p').innerText(),/进城.*外城门/)
      await rotatePage(opening.locator('.prev'))
      await press('Escape')
      await opening.locator('.tutorial').tap()
      await deck.tap()
      assert.equal(await opening.locator('#sceneTitle').innerText(),'牌组')
      await press('Escape')
      assert(await opening.locator('.tutorial').evaluate(e=>document.activeElement===e))
      await press('Escape')
      assert(await opening.isHidden())
      assert.equal(await readSave(),beforeChat,'free talk and a tutorial replay must not change equipment or progress')
      const pad=page.locator('#stick'),r=await pad.boundingBox()
      assert(r)
      await sendTouch('touchStart',[{x:r.x+r.width/2,y:r.y+r.height/2-23,id:1}])
      await page.waitForFunction(()=>window.rotationSnapshot().stick[1]<0)
      await page.keyboard.down('Shift');await turn(true)
      const frozen=await snapshot()
      assert.deepEqual(frozen.held,[]);assert.deepEqual(frozen.stick,[0,0])
      const saved=await readSave()
      assert(saved)
      await sendTouch('touchEnd',[])
      await page.touchscreen.tap(15,30)
      for(const k of ['Space','b','m','x','v','Escape'])await press(k)
      await page.keyboard.up('Shift')
      await page.waitForTimeout(800)
      assert.deepEqual(await snapshot(),frozen,'field clock, contact, hero and held inputs must stay frozen')
      assert.equal(await readSave(),saved)
      assert.equal(await page.locator('dialog[open]').count(),1)
      await turn(false)
      await page.waitForFunction(t=>window.rotationSnapshot().time>t,frozen.time)
      assert.deepEqual((await snapshot()).position,frozen.position,'no stale stride on resume')
      await page.locator('#fire').tap();assert.equal(await page.locator('#fire').getAttribute('aria-pressed'),'true')
      const preferences=page.locator('#preferences')
      const open=()=>preferences.evaluate(e=>e.open)
      const focus=()=>page.evaluate(()=>document.activeElement.id)
      await page.locator('#configBtn').tap()
      await page.locator('#restart').focus()
      await turn(true)
      // Fresh Enter may activate the focused rotate button in the prompt. Its
      // trusted repeat after rotation must never activate the restored button.
      const attempts=await page.evaluate(()=>window.lockAttempts)
      await page.keyboard.down('Enter')
      await page.waitForFunction(n=>window.lockAttempts===n+1,attempts)
      await turn(false);assert.equal(await focus(),'restart')
      await page.keyboard.down('Enter');await page.keyboard.up('Enter')
      assert(await open(),'a held Enter must not activate “Title screen” after focus is restored')
      assert.equal((await snapshot()).view,'walk')
      await page.locator('#quality').focus()
      await turn(true);await press('Escape');assert(await open())
      await turn(false);assert.equal(await focus(),'quality')
      await page.locator('#resume').focus();await press('Enter')
      assert(!await open(),'fresh Enter works after keyup')
      await turn(true)
      await page.keyboard.down('Escape')
      await turn(false)
      await page.keyboard.down('Escape');await page.keyboard.up('Escape')
      assert(!await open(),'Escape held in portrait must not open settings after rotation')
      await press('Escape')
      assert(await open(),'fresh Escape works after keyup')
      // Space starts on an underlying button in landscape, and activates on
      // release. Neither a repeat in the gate nor a release may carry through.
      await page.locator('#restart').focus()
      await page.keyboard.down('Space')
      await turn(true)
      await page.keyboard.down('Space')
      assert.equal(await page.evaluate(()=>window.lockAttempts),attempts+1)
      await turn(false);assert.equal(await focus(),'restart')
      await page.keyboard.up('Space')
      assert(await open())
      assert.equal((await snapshot()).view,'walk')
      await turn(true)
      await page.locator('#rotatePhone').focus();await press('Space')
      await page.waitForFunction(n=>window.lockAttempts===n+2,attempts)
      await turn(false)
      await page.locator('#resume').tap() // normal fresh touch still works
      assert(!await open())
      assert.equal(await currentId(),id)
      assert.equal(await readSave(),saved)
      assert.deepEqual(errors,[])
      console.log(cpu?'CPU draw target:':'WebGL:', 'denied system lock, title → exploration, interrupted joystick/Shift, frozen field clock and position, save and stacked settings focus preserved. Held Enter/Escape/Space cannot replay, fresh keys/touch work.')
      // Use the real journey's save writer to set up a fixed guard, not a mocked
      // combat or a position change in the running game.
      const guardSave=await page.evaluate(async key=>{
        const {createJourney}=await import('./rpg.js'),{buildMap}=await import('./area.js')
        const data=async p=>(await fetch(p)).json()
        const map=buildMap(await data('area.json')),memory=new Map()
        const j=createJourney(await data('rules/world-map.json'),map,{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},221)
        j.begin()
        const post=j.patrol(0,map.zones.get(8)),at={x:post.x,y:post.h,z:post.z+4.15}
        if(map.at(at.x,at.z,at.y)?.id!==3)throw Error('guard approach fixture moved')
        j.enter(at,0);j.save(at,0)
        return memory.get(key)
      },key)
      await page.goto('about:blank')
      await page.addInitScript(({key,guardSave})=>{if(location.protocol==='http:')localStorage.setItem(key,guardSave)},{key,guardSave})
      await page.goto(url+'/?lang=en',{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>!!window.rotationSnapshot,null,{timeout:120_000})
      await performanceQuality();await page.locator('#play').tap()
      assert.equal(wingRequests,0,'no foe sheet is requested on the title or before the post')
      assert.equal(await page.locator('#journey [data-act=attack]').count(),0)
      await press('x')
      const approachPad=await page.locator('#stick').boundingBox()
      assert(approachPad)
      const forward={x:approachPad.x+approachPad.width/2,y:approachPad.y+approachPad.height/2-23,id:3}
      await sendTouch('touchStart',[forward])
      try{await page.waitForFunction(()=>window.rotationSnapshot().guard)}finally{await sendTouch('touchEnd',[])}
      await turn(true)
      const guard=await snapshot()
      assert(guard.guard&&!guard.fighting&&guard.fieldSwings===0)
      await page.waitForTimeout(2750) // the live guard normally engages at 2.5s
      assert.deepEqual(await snapshot(),guard)
      await turn(false)
      await page.waitForFunction(t=>window.rotationSnapshot().fieldTime>t,guard.fieldTime)
      await press('x');assert(!(await snapshot()).fighting)
      await sendTouch('touchStart',[forward])
      try{await page.waitForFunction(()=>window.rotationSnapshot().fighting)}finally{await sendTouch('touchEnd',[])}
      await page.waitForFunction(()=>!window.rotationSnapshot().locked)
      const entry=JSON.parse(await readSave())
      assert.equal(entry.state.battle.worldEventId,'wall_guard_8')
      assert.equal(entry.state.battle.fieldInitiative,'enemy')
      assert.equal((await snapshot()).fieldSwings,0,'the retired X key never swings in the field')
      assert.equal(wingRequests,1,'the live encounter warms the original foe sheet once')
      console.log('Room 08: thumbstick approach, X inert, portrait pauses contact, encounter and playable hand on resume.')
      assert((await snapshot()).cards?.length,'playable battle hand must be present')
      if(cpu){
        const target=await page.evaluate(()=>{
          for(const card of document.querySelectorAll('#hand [data-i]')){
            const r=card.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
            if(document.elementFromPoint(x,y)?.closest('[data-i]')===card)return {x,y}
          }
        })
        assert(target,'a visible battle card must own its touch target')
        await sendTouch('touchStart',[{...target,id:2}])
        await sendTouch('touchMove',[{x:target.x,y:target.y-45,id:2}])
        assert(await page.locator('#battle').evaluate(e=>e.classList.contains('aiming')))
        const preDrag=await snapshot()
        await turn(true)
        assert(!await page.locator('#battle').evaluate(e=>e.classList.contains('aiming')))
        await turn(false)
        await sendTouch('touchEnd',[])
        assert.deepEqual((await snapshot()).cards,preDrag.cards,'an interrupted swipe must not play a card')
        const speed=page.locator('#arenaTools [data-act=speed]')
        await speed.tap();await speed.tap()
        const auto=page.locator('#arenaTools [data-act=auto]')
        await auto.tap()
        assert(await auto.evaluate(b=>b.classList.contains('on')))
        await turn(true)
        const battle=await snapshot(),combatSave=await readSave()
        assert(battle.fighting&&battle.cards.length)
        for(const k of ['1','Space','Enter','a','Escape'])await press(k)
        await page.touchscreen.tap(200,305)
        await page.waitForTimeout(800) // exceeds the auto-action's 640ms timer
        assert.deepEqual(await snapshot(),battle)
        assert.equal(await readSave(),combatSave)
        await turn(false)
        await page.waitForFunction(t=>window.rotationSnapshot().time>t,battle.time)
        console.log('Interrupted native touch drag cancelled; auto-battle and hand/turn shortcuts cannot act in portrait.')
        const result=page.locator('#resolution h2')
        await result.waitFor({timeout:120_000})
        const expected=(await result.innerText())==='胜利'?entry.place:entry.checkpoint
        await page.locator('#resolution [data-act=continue]').tap()
        await page.waitForFunction(()=>!window.rotationSnapshot().fighting)
        assert.deepEqual((await snapshot()).position,[expected.x,expected.y,expected.z])
        assert.deepEqual(JSON.parse(await readSave()).place,expected)
        console.log('Real combat receipt returned to the recorded field or checkpoint position.')
      }
      assert.deepEqual(errors,[])
    }catch(error){
      console.error('Last game state:',await page.evaluate(()=>({gate:document.querySelector('#phoneRotation')?.open,
        dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),state:window.rotationSnapshot?.()})).catch(()=>null))
      throw error
    }finally{await page.close()}
  })()
}finally{await browser?.close();await new Promise(ok=>server.close(ok))}
