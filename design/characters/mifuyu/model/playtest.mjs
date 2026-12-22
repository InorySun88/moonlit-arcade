import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from '../../../../load-test-rules.mjs'
import {buildMap} from '../../../../dist/area.js'

process.chdir(import.meta.dirname)
// Use two different, loadable journeys per mode, never a player's browser profile.
const read=file=>fs.readFileSync('../../../../dist/'+file,'utf8')
loadTestRules(read)
const {createJourney,saveSlot}=await import('../../../../dist/rpg.js')
const map=buildMap(JSON.parse(read('area.json'))),world=JSON.parse(read('rules/world-map.json'))
const saves=['all-cards','challenge'].flatMap(mode=>['','.backup'].map((suffix,i)=>{
  const state=new Map(),key=saveSlot(mode)
  const storage={getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v)}
  createJourney(world,map,storage,701+i,mode).begin({newGame:true})
  assert(createJourney(world,map,storage,0,mode).saved)
  return {name:key+suffix,value:state.get(key)}
}))
assert.equal(new Set(saves.map(s=>s.value)).size,4)
const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu']})
const errors=[]
const phone=process.argv.includes('phone'),studio=process.argv.includes('studio')
const origin=process.env.MIFUYU_ORIGIN||'http://127.0.0.1:8629'
const storageState={cookies:[],origins:[{origin:new URL(origin).origin,localStorage:saves}]}
const page=await browser.newPage({storageState,viewport:phone?{width:844,height:390}:{width:1280,height:780},hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?1.5:1})
page.setDefaultTimeout(30000)
page.on('domcontentloaded',()=>console.log('Ready',page.url()))
page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,600))})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,460))}})
page.on('response',r=>{if(!r.ok())errors.push('HTTP '+r.status()+' '+r.url())})
fs.mkdirSync('.qa',{recursive:true})
const shot=name=>page.screenshot({path:'.qa/'+(studio?'studio-':'')+(phone?'phone-':'play-')+name+'.jpg',quality:93})
const click=id=>phone?page.locator(id).tap():page.locator(id).click()
const ready=()=>page.waitForFunction(()=>!document.getElementById('sequence')?.disabled&&document.getElementById('cards').childElementCount===9)
// The log lives in Node across every navigation. CDP also sees property writes
// such as localStorage[key] = value that bypass the Storage methods.
const access=[],session=await page.context().newCDPSession(page)
await session.send('DOMStorage.enable')
for(const event of ['ItemAdded','ItemUpdated','ItemRemoved','ItemsCleared']){
  session.on('DOMStorage.domStorage'+event,e=>access.push([page.url(),event,e.key]))
}
await page.exposeFunction('recordAccess',(...args)=>{access.push(args)})
await page.addInitScript(()=>{
  for(const name of ['getItem','setItem','removeItem','clear','key']){
    const original=Storage.prototype[name]
    Storage.prototype[name]=function(...args){
      window.recordAccess(location.pathname,name,args[0])
      return original.apply(this,args)
    }
  }
  if(location.pathname.endsWith('/demo.html'))history.replaceState(null,'','#test')
})
async function intact(){
  const now=await page.evaluate(()=>({...localStorage}))
  for(const {name,value} of saves)assert(now[name]===value,name+' changed')
  assert.deepEqual(Object.keys(now).sort(),saves.map(s=>s.name).sort())
}
const untouched=()=>assert.deepEqual(access,[],'unexpected storage access')
const release=()=>page.evaluate(()=>review.paused=false)
async function travel(){
  const start=await page.evaluate(()=>review.player.toArray())
  if(phone){
    const pad=await page.locator('#pad').boundingBox()
    const x=pad.x+pad.width/2,y=pad.y+pad.height/2
    for(const run of [false,true]){
      if(run)await click('#run')
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-41}]})
      await page.waitForFunction(v=>review.speed>v,run?3.85:1.55)
      await shot(run?'run':'walk')
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await page.waitForFunction(()=>review.speed===0)
    }
  }else{
    await page.keyboard.down('w')
    await page.waitForFunction(()=>review.speed>1.56&&review.speed<1.71)
    await page.waitForFunction(z=>review.player.z<z-.92,start[2])
    await shot('walk')
    const running=async on=>assert.equal(await page.locator('#run').getAttribute('aria-pressed'),String(on))
    await page.keyboard.press('Shift')
    await running(true)
    await page.waitForFunction(z=>Math.abs(review.speed-4.15)<.003&&review.player.z<z-3.22,start[2])
    const sprint=await page.evaluate(()=>review.speed)
    await page.keyboard.press('Shift')
    await running(false)
    await page.waitForFunction(()=>Math.abs(review.speed-1.69)<.003)
    console.log('W + two Shift taps after release (m/s)',sprint.toFixed(2),(await page.evaluate(()=>review.speed)).toFixed(2))
    await page.keyboard.down('ShiftRight')
    await page.keyboard.down('ShiftRight') // key repeat
    await running(false)
    await page.keyboard.up('ShiftRight')
    await running(true)
    await click('#run');await running(false)
    await click('#run');await running(true)
    await page.keyboard.up('w');await page.keyboard.down('d')
    await page.waitForFunction(x=>review.player.x>x+.65&&review.speed>3.86,start[0])
    await shot('run')
    await page.keyboard.up('d')
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(()=>Math.abs(review.camera.quaternion.y)>.54)
    await page.keyboard.up('ArrowRight')
    await shot('side')
  }
  await page.waitForFunction(()=>review.speed===0)
  assert(start[2]-(await page.evaluate(()=>review.player.z))>.28)
  return page.evaluate(()=>review.player.toArray())
}
try{
  const base=origin+'/design/characters/mifuyu/'
  const viewer=base+(studio?'model/compare.html':'model/viewer.html')
  const link=studio?'#demo':'#field',url=base+(studio?'demo.html?studio#test':'demo.html#test')
  await page.goto(viewer,{waitUntil:'load'})
  await page.locator(link).waitFor()
  await intact()
  await click(link)
  await page.waitForURL(url)
  await page.waitForFunction(()=>!document.getElementById('load')||document.getElementById('load').textContent.includes('无法打开'),null,{timeout:45000})
  if(await page.locator('#load').count())throw Error(await page.locator('#load').textContent())
  assert.equal(await page.locator('#viewer').evaluate(a=>a.href),viewer)
  assert.equal(await page.evaluate(()=>!!review.model.getObjectByName('Outsole')),studio)
  assert(await page.evaluate(()=>review.camera.matrixWorld.elements.every(Number.isFinite)))
  await page.evaluate(()=>{
    window.tested=[]
    const dispatch=review.trip.dispatch,combat=review.hero.combat
    review.trip.dispatch=action=>{
      const result=dispatch(action)
      if(result.ok)tested.push(result.events.find(e=>e.type==='card-start')?.id)
      return result
    }
    review.hero.combat=(t,p)=>{
      combat(t,p)
      const g=p.motionPose
      if(!g||!window.capture||tested.length!==capture.at)return
      const phase=capture.phase
      if((phase==='pull'&&g.pull>.96&&!g.flight)||(phase==='flight'&&g.flight>.19&&g.flight<.89)||
        (phase==='wind'&&g.pull>.07&&g.pull<.89&&!g.flight)){
        review.paused=true;window.capture=null
      }
    }
  })
  await shot('start')
  const position=await travel()
  await click('#arena')
  await ready()
  await shot('duel')
  let count=0
  for(const [school,focus] of [['stars',5],['falcon',7],['focus',8]]){
    if(school!=='stars'){
      await click('[data-style="'+school+'"]')
      await ready()
    }
    const cards=await page.locator('#cards button').evaluateAll(buttons=>buttons.map(b=>b.dataset.id))
    assert.equal(cards.length,9)
    const choices=process.argv.includes('all')?cards.map((_,i)=>i):[focus]
    const results=[]
    for(const index of choices){
      const snapshot=index===focus,shotType=school==='stars'?'flight':'pull'
      const size=await page.evaluate(phase=>{
        window.capture=phase?{phase,at:tested.length+1}:null
        return tested.length
      },snapshot?shotType:'')
      if(!phone&&index===0)await page.keyboard.press('1')
      else await click('[data-id="'+cards[index]+'"]')
      assert.equal(await page.evaluate(i=>tested[i],size),cards[index])
      if(snapshot){
        await page.waitForFunction(()=>review.paused||!review.duel.locked)
        assert(await page.evaluate(()=>review.paused),'No capture at peak '+school)
        await shot(school);await release()
      }
      await ready()
      results.push(await page.evaluate(()=>review.hits))
      count++
    }
    const before=await page.evaluate(()=>tested.length)
    const record=!phone&&school==='stars'
    if(record)await page.evaluate(()=>window.capture={phase:'wind',at:tested.length+1})
    await click('#sequence')
    if(record){
      for(const [i,next] of [[1,[1,'pull']],[2,[1,'flight']],[3,[2,'pull']],[4,[3,'flight']],[5,null]]){
        await page.waitForFunction(()=>review.paused||!review.duel.locked)
        assert(await page.evaluate(()=>review.paused),'missed chain frame '+i)
        await shot('chain'+i)
        await page.evaluate(([n,next])=>{
          if(next)window.capture={at:n+next[0],phase:next[1]}
          review.paused=false
        },[before,next])
      }
    }
    await ready()
    if(record)await shot('chain6')
    const combo=await page.evaluate(n=>tested.slice(n),before)
    assert.equal(combo.length,3)
    assert(combo.every(id=>cards.includes(id)))
    console.log(school,'hits',results.join('/'),'combo',combo.join(' → '))
    await click('#reset');await ready()
  }
  await click('#arena');await shot('return')
  assert.deepEqual(await page.evaluate(()=>review.player.toArray()),position)
  await intact()
  await click('#viewer')
  await page.waitForURL(viewer)
  await page.locator(link).waitFor()
  await intact()
  untouched()
  assert.deepEqual(errors,[])
  console.log(phone?'Touch':'Desktop',count,'skills, three chains, return to viewer, 4 saves byte-identical, no storage access')
  // Negative control after the real run: restore the exact bytes before leaving.
  // Snapshot-only checks would miss this. The viewer's write must survive navigation.
  await page.evaluate(({name,value})=>{
    localStorage.setItem(name,'deliberate test write')
    localStorage[name]=value
  },saves[1])
  await click(link)
  await page.waitForURL(url)
  await intact()
  assert.throws(untouched,/unexpected storage access/)
  assert(access.some(([path,op,key])=>path===new URL(viewer).pathname&&op==='setItem'&&key===saves[1].name))
  assert.equal(access.filter(([,op])=>op==='ItemUpdated').length,2)
  console.log('Negative control detected viewer write and restoration after navigation')
}catch(e){
  console.error('Status',page.url(),await page.locator('#status').allTextContents())
  await shot('failure')
  throw e
}finally{await browser.close()}
