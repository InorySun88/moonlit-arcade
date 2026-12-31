// Real fresh-game route. --touch tests the same route on a landscape touch viewport.
// --controller keeps the real game/input/storage controllers but replaces rendering and rigs.
// --stage omits only castle architecture so the actual character rigs and WebGL can be tested in isolation.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright'),dist=resolve(import.meta.dirname,'dist')
const touch=process.argv.includes('--touch'),controller=process.argv.includes('--controller'),stage=process.argv.includes('--stage')
const keyboardOnly=process.argv.includes('--keyboard')
const mode=controller?'controller':stage?'isolated 3D stage':'full game'
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.webp':'image/webp','.bin':'application/octet-stream'}
function replace(s,a,b){assert(s.includes(a),a);return s.replace(a,b)}
// The small DOM fixture loads the production deck, campaign, play and roster modules.
// It replaces only the world bootstrap, render/animation adapter and model payload parsing.
const controllerModule=`
import {createPlay} from './play.js'
import {practiceRoster} from './practice-roster.js'
import {buildMap} from './area.js'
import {createJourney} from './rpg.js'
const json=name=>fetch('./'+name).then(r=>r.json()),area=buildMap(await json('area.json'))
const trip=createJourney(await json('rules/world-map.json'),area,localStorage,182,'all-cards')
const $=id=>document.getElementById(id),noop=()=>{}
async function asset(name){const r=await fetch('./art/'+name+'.bin');if(!r.ok)throw Error(r.status);await r.arrayBuffer()}
const rig={},roster=practiceRoster(()=>rig,async()=>{await asset('akari');return {family:'daggers',name:'朱里',portrait:'./art/akari.webp',show:noop,hide:noop,flourish:noop}},
 async()=>{await asset('tsubaki');return {guest:{family:'whip',name:'椿',style:'coil',portrait:'./moon.svg'}}})
let ui
const actions=[]
const duel={active:false,locked:false,shoulder:true,nextForm:"霞切",begin(hud){ui=hud;this.active=true},close(){this.active=false},equip:noop,skip:noop,pick:()=>-1,
 run(_,action){actions.push(action?.type);ui.complete()},switchView(){this.shoulder=!this.shoulder}}
const play=createPlay({trip,duel,roster,release:noop,reset:noop,hint:noop,pass:noop,viewFromRampart:noop,pickFloor:noop,crossBridge:noop,climbLadder:noop,
 dropToRoof:noop,pray:noop,coach:{altar:noop},preferences:noop,sound:async()=>{},effect:noop,translate:(en,zh)=>zh})
document.body.classList.add('ready');$('loading').classList.add('settled')
$('play').onclick=()=>{trip.begin({newGame:true});document.body.dataset.view='walk';play.fieldUI()}
globalThis.practiceFixture={actions,refresh:()=>ui.complete(),end:()=>play.end()}
const prefs=$('preferences'),musicBox=$('musicBox'),chart=$('chart'),liftMenu=$('liftMenu'),graphics=$('game')
const wake=noop,covered=()=>false,paused=()=>!!document.querySelector('dialog[open]'),view='walk',ride=false,tour=null,held=new Set()
const isShift=k=>k==='ShiftLeft'||k==='ShiftRight'
`
function section(s,from,to){
  const start=s.indexOf(from),end=s.indexOf(to,start)
  assert(start>=0&&end>start,from)
  return s.slice(start,end)
}
function instrumentation(s){
  // Exercise the shipped global keyboard routing and close listeners as well,
  // not a controller-specific copy of either path.
  if(controller)return controllerModule+
    section(s,'    for(const modal of [prefs,musicBox,chart,liftMenu,','    function localize(short)')+
    section(s,"    window.addEventListener('keydown'","    window.addEventListener('keyup'")
  if(stage){
    s=replace(s,'Object.assign(world,buildCastle(layer,map,kit,lights,fittings))','Object.assign(world,{stages:[172,268],update(){}})')
    s=replace(s,'atmosphere(layer,map,world,U,fieldAirMaterials)','void 0')
  }
  return s
}
const server=createServer((req,res)=>{
  let name=new URL(req.url,'http://localhost').pathname;if(name==='/')name='/index.html'
  const f=resolve(dist,'.'+name)
  if(!f.startsWith(dist+sep)||!fs.existsSync(f)){res.writeHead(404).end();return}
  res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream')
  if(controller&&/\.(?:webp|png|jpe?g|svg)$/i.test(name)){
    // Controller arm measures actual input and layout, not painted card artwork.
    res.setHeader('Content-Type','image/svg+xml');res.end('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"/>');return
  }
  if(name==='/game.js'&&(controller||stage))res.end(instrumentation(fs.readFileSync(f,'utf8')))
  else fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port+'/',exe=process.env.CHROMIUM_EXECUTABLE
let browser
try{
  const args=['--disable-dev-shm-usage','--disable-sync','--renderer-process-limit=1','--num-raster-threads=1','--disk-cache-size=480000',
    '--disable-gpu-shader-disk-cache','--disable-background-networking','--disable-features=Translate,MediaRouter,OptimizationHints,BackForwardCache',
    ...(controller?['--disable-gpu','--js-flags=--max-old-space-size=96']:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])]
  browser=await chromium.launch({executablePath:exe,headless:true,args})
  const p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1080,height:720},hasTouch:touch,isMobile:touch,deviceScaleFactor:.45,reducedMotion:'reduce'})
  p.setDefaultTimeout(26000)
  const errors=[],guestAssets=[],seen=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.stack)})
  p.on('request',r=>{if(/\/((akari|tsubaki)\.(bin|js|webp)|Yayoi(-Field)?\.glb)$/.test(r.url()))guestAssets.push(r.url().split('/').at(-1))})
  await p.addInitScript(()=>{window.slotWrites=0;for(const method of ['setItem','removeItem']){const original=Storage.prototype[method];Storage.prototype[method]=function(k,...args){if(String(k).startsWith('eclipse.moonlit.rpg.'))window.slotWrites++;return original.call(this,k,...args)}}})
  const press=s=>touch?p.locator(s).first().tap():p.locator(s).first().click()
  const at=s=>p.locator(s).first().waitFor({state:'visible'})
  const name=()=>p.locator('#duelist strong').first().textContent()
  const ready=()=>at('#battle.training:not(.busy) #stylePick')
  const trigger='[data-act="roster"]'
  const rosterFocused=()=>p.waitForFunction(s=>document.activeElement?.matches(s),trigger)
  const change=async id=>{await press('[data-act="roster"]');await at('#practiceCharacters[open]');await press('[data-fighter="'+id+'"]');await p.waitForSelector('#practiceCharacters',{state:'hidden'});await ready();seen.push(await name());console.log(mode,'selected',id)}
  const saved=()=>p.evaluate(()=>({state:Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('eclipse.moonlit.rpg.'))),writes:window.slotWrites}))
  await p.goto(url,{waitUntil:'domcontentloaded'});await at('body.ready #play');assert.equal(await p.locator('#title #akariDemo,#title #guestDemo').count(),0)
  assert.deepEqual(guestAssets,[]);console.log(mode,'clean fresh title')
  await press('#play');if(!controller){await at('#awakening[open] .skip');await press('#awakening .skip')}await at('#journey [data-act=deck]')
  if(touch)await press('#journey [data-act=deck]');else await p.keyboard.press('j')
  await at('#satchel[open] [data-do=practice]');await press('[data-do=practice]');await ready();assert.equal(await name(),'银绫')
  const before=await saved();assert(before.state['eclipse.moonlit.rpg.v8'])
  const original=await p.locator('#stylePick').inputValue();console.log(mode,'actual deck→arena',original)
  await p.evaluate(()=>{
    window.rosterCloses=0
    document.getElementById('practiceCharacters').addEventListener('close',()=>window.rosterCloses++)
  })
  const closed=async(action)=>{
    const count=await p.evaluate(()=>window.rosterCloses)
    await action()
    await p.waitForFunction(n=>window.rosterCloses>n,count)
  }
  if(!touch){
    const rosterButton=p.locator(trigger)
    await rosterButton.focus();await p.keyboard.press('Tab')
    assert(!await rosterButton.evaluate(x=>x===document.activeElement))
    for(const key of ['Space','Enter']){
      await rosterButton.focus();await p.keyboard.press(key)
      await at('#practiceCharacters[open] [data-fighter="yinling"]:focus')
      await closed(()=>p.keyboard.press('Escape'));await rosterFocused()
    }
    if(controller)assert.deepEqual(await p.evaluate(()=>window.practiceFixture.actions),[])
    await p.locator('#game').focus();await p.keyboard.press('Space');await ready()
    if(controller)assert.deepEqual(await p.evaluate(()=>window.practiceFixture.actions),['endTurn'])
    await p.keyboard.press('r');await at('#practiceCharacters[open] [data-fighter="yinling"]:focus')
    await closed(()=>p.keyboard.press('Enter'));await ready();await rosterFocused()
    if(controller){await p.evaluate(()=>window.practiceFixture.refresh());await rosterFocused()}
    console.log(mode,'keyboard Tab, native Space/Enter, Escape, canvas Space, roster focus after retry')
  }
  if(!keyboardOnly){
    let fail=true,hold=null,resolvePending
    const pending=new Promise(r=>resolvePending=r)
    await p.route('**/art/akari.bin',async route=>{
      if(fail){fail=false;return route.fulfill({status:503,body:'test unavailable'})}
      if(!hold){hold=route;resolvePending();return}
      return route.continue()
    })
    if(touch)await press('[data-act=roster]');else await p.keyboard.press('r')
    await at('#practiceCharacters[open]')
    assert.deepEqual(await p.locator('[data-fighter]').evaluateAll(a=>a.map(x=>x.dataset.fighter)),['yinling','akari','tsubaki','sosuke','yayoi','yae'])
    await press('[data-fighter=akari]');await p.waitForFunction(()=>document.getElementById('rosterStatus').textContent.includes('未能载入'));assert.equal(await name(),'银绫')
    await press('[data-fighter=akari]');await pending
    await press('#practiceCharacters .close');await at('#duelist .rosterName');await hold.continue();await p.waitForSelector('#practiceCharacters',{state:'hidden'})
    if(!controller){
      // The legacy rig is now cached. Delaying the first actual skin must still keep the picker open.
      await press('[data-act=roster]')
      for(const cancel of [false,true]){
        const {promise,resolve}=Promise.withResolvers()
        const lite='**/art/cast/Akari-Field.glb'
        await p.route(lite,route=>{resolve(route)},{times:1})
        await Promise.all([p.waitForRequest(lite),press('[data-fighter=akari]')])
        const request=await promise
        await at('#practiceCharacters[open]')
        assert.match(await p.locator('#rosterStatus').textContent(),/正在准备朱里/)
        assert.equal(await name(),'银绫')
        if(cancel){
          await press('#practiceCharacters .close')
          await p.waitForSelector('#practiceCharacters',{state:'hidden'})
          await request.continue()
        }else{
          await request.fulfill({status:503,body:'test unavailable'})
          await p.waitForFunction(()=>document.getElementById('rosterStatus').textContent.includes('未能载入'))
        }
        assert.equal(await name(),'银绫')
      }
    }
    await change('tsubaki');assert.equal(await name(),'椿');assert.equal(await p.locator('#stylePick option').count(),3);assert.equal(await p.locator('#stylePick').inputValue(),'coil')
    const whip=await p.locator('#stylePick option').last().getAttribute('value');await p.locator('#stylePick').selectOption(whip)
    await change('tsubaki');assert.equal(await p.locator('#stylePick').inputValue(),whip)
    await change('akari');assert.equal(await name(),'朱里');assert.equal(await p.locator('#stylePick option').count(),3)
    await p.locator('#stylePick').selectOption('twilight')
    await press('[data-act=roster]');await press('#practiceGesture');await ready()
    if(touch){await press('#hand [data-i="0"]');await press('#hand [data-i="0"]')}else await p.keyboard.press('1')
    await p.waitForFunction(()=>Number(document.querySelector('.practiceFoe [data-tally]')?.textContent)>0)
    if(!controller){
      await change('yayoi');assert.equal(await name(),'弥生')
      assert.deepEqual(await p.locator('#stylePick option').evaluateAll(a=>a.map(o=>o.value)),['clock','elixir','prism'])
      assert(guestAssets.includes('Yayoi-Field.glb'))
      const modelReads=()=>guestAssets.filter(name=>/^Yayoi(?:-Field)?\.glb$/.test(name)).length
      const readyReads=modelReads()
      await p.locator('#stylePick').selectOption('elixir')
      await change('yayoi');assert.equal(await p.locator('#stylePick').inputValue(),'elixir')
      assert.equal(modelReads(),readyReads,'same ready Yayoi retry must not fetch the practice body again')
    }
    await change('yinling');assert.equal(await name(),'银绫');assert.equal(await p.locator('#stylePick').inputValue(),original)
  }
  if(touch)await press('[data-act=exitPractice]');else await p.keyboard.press('Escape')
  await at('#satchel[open] [data-do=practice]');assert.deepEqual(await saved(),before)
  assert(await p.locator('#satchel').evaluate(x=>x.contains(document.activeElement)))
  if(keyboardOnly&&controller){
    await press('[data-do=practice]');await ready();await p.locator(trigger).focus()
    await p.keyboard.press('Space');await at('#practiceCharacters[open]')
    await closed(()=>p.evaluate(()=>window.practiceFixture.end()))
    assert(!await p.locator(trigger).evaluate(x=>x===document.activeElement))
    assert.deepEqual(await saved(),before)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',mode,touch?'844×390 touch':'desktop',keyboardOnly?'roster keyboard and focus':seen,'real deck return, slot bytes + writes unchanged')
}finally{await browser?.close();server.close();server.closeAllConnections?.()}
