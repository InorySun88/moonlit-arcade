// Exact native storage allowlist; only synthetic test fixtures are used.
// npm test covers synthetic storage/controller cases; CI also runs check-retired-save-webdriver.mjs in real Chrome.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {retiredSlots,eraseConfirmedRetired} from './dist/save-slots.js'

const base='eclipse.moonlit.rpg.v7'
const retired=[
  base,base+'.backup',base+'.challenge',base+'.challenge.backup',
  'workshop-ruins-preview:'+base,'workshop-ruins-preview:'+base+'.backup',
  'workshop-ruins-preview:'+base+'.challenge','workshop-ruins-preview:'+base+'.challenge.backup',
  'workshop-ruins-preview-v2:'+base,'workshop-ruins-preview-v2:'+base+'.backup',
  'workshop-ruins-preview-v2:'+base+'.challenge','workshop-ruins-preview-v2:'+base+'.challenge.backup'
]
const otherKeys=[
  ...Array.from({length:6},(_,i)=>['','.backup','.challenge','.challenge.backup']
    .map(s=>'eclipse.moonlit.rpg.v'+(i+1)+s)).flat(),
  ...['','.backup','.challenge','.challenge.backup'].map(s=>'eclipse.moonlit.rpg.v8'+s),
  'workshop-ruins-preview-v1:'+base,'workshop-ruins-preview-v2:'+base+'.anything',
  'workshop-ruins-preview:eclipse.moonlit.rpg.v6','workshop-ruins-preview-v2:eclipse.moonlit.rpg.v8',
  'eclipse.moonlit.rpg.v7.unrelated','unrelated:'+base,'eclipse.moonlit.camera.distance',
  'eclipse.moonlit.camera.sway','other-setting'
]
const values=(keys,prefix)=>Object.fromEntries(keys.map((key,i)=>[key,prefix+i]))
function synthetic(entries){
  const memory=new Map(Object.entries(entries)),removed=[]
  const store={get length(){return memory.size},key:i=>Array.from(memory.keys())[i]??null,
    getItem(){throw Error('old payload must not be read')},
    removeItem(key){removed.push(key);memory.delete(key)},clear(){throw Error('not allowed')}}
  return {memory,removed,store}
}
export function checkRetiredSlots(){
  const protectedEntries=values(otherKeys,'keep-'),oldEntries=values(retired,'retired-')
  const {memory,removed,store}=synthetic({...protectedEntries,...oldEntries})
  assert.deepEqual(retiredSlots(store),retired)
  assert.deepEqual(removed,[])
  assert.deepEqual(eraseConfirmedRetired(store,[...retired,'foreign-key']),{changed:true,remaining:retired})
  assert.deepEqual(removed,[])
  assert.deepEqual(eraseConfirmedRetired(store,retired),{changed:false,remaining:[]})
  assert.deepEqual(removed,retired)
  assert.deepEqual(Object.fromEntries(memory),protectedEntries)
  assert.deepEqual(retiredSlots(store),[])
  assert.deepEqual(eraseConfirmedRetired(store,[]),{changed:false,remaining:[]})
  const backupOnly=retired[5]
  const b=synthetic({...protectedEntries,[backupOnly]:''})
  assert.deepEqual(retiredSlots(b.store),[backupOnly])
  b.memory.set(retired[11],'other old entry')
  assert.deepEqual(eraseConfirmedRetired(b.store,[backupOnly]),{changed:true,remaining:[backupOnly,retired[11]]})
  assert.deepEqual(b.removed,[])
  const nativeRemove=b.store.removeItem
  b.store.removeItem=key=>{if(key===retired[11])throw Error('storage denied');nativeRemove(key)}
  assert.throws(()=>eraseConfirmedRetired(b.store,[backupOnly,retired[11]]))
  assert.deepEqual(retiredSlots(b.store),[retired[11]])
  b.store.removeItem=()=>{} // silent failure, no false success
  assert.throws(()=>eraseConfirmedRetired(b.store,[retired[11]]))
  b.store.removeItem=nativeRemove
  assert.deepEqual(eraseConfirmedRetired(b.store,[retired[11]]),{changed:false,remaining:[]})
  assert.deepEqual(Object.fromEntries(b.memory),protectedEntries)
  assert.throws(()=>retiredSlots(null))
  assert.throws(()=>retiredSlots({length:1,key:()=>null}))
  assert.throws(()=>retiredSlots({get length(){throw Error('denied')}}))
  console.log('retired saves: all 12 exact keys, backup-only, stale consent, native failure, silent failure and exact protected bytes passed')
}

// Exercise the production modal controller even on CI hosts without Chromium.
// The separate required browser job also exercises the real DOM, keyboard and touch.
export async function checkRetiredGateController(){
  class Element extends EventTarget{
    hidden=false
    attributes={}
    children=[]
    textContent=''
    setAttribute(key,value){this.attributes[key]=value}
    replaceChildren(...children){this.children=children}
    focus(){focused=this.id}
    click(){if(!this.hidden)this.onclick?.()}
  }
  let focused,entered=0,cancelled=0,denied=true
  const ids=['retiredSaveTitle','retiredSaveDetail','retiredSaveList','cancelRetiredSave','retryRetiredSave','eraseRetiredSave']
  const el=Object.fromEntries(ids.map(id=>[id,Object.assign(new Element(),{id})]))
  const dialog=Object.assign(new Element(),{
    open:false,showModal(){this.open=true},close(){this.open=false;this.dispatchEvent(new Event('close'))}
  })
  const keep=values(otherKeys,'preserved-')
  const fixture=synthetic({...keep,[retired[5]]:'initial'})
  const previous=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{configurable:true,value:{
    body:{dataset:{}},documentElement:{lang:'zh-CN'},getElementById:id=>el[id],createElement:()=>new Element()
  }})
  try{
    const {bindRetiredSaveGate}=await import('./dist/save/manager.js')
    const gate=bindRetiredSaveGate(dialog,(en,zh)=>zh,()=>{
      if(denied)throw Error('blocked native storage');return fixture.store
    },()=>cancelled++)
    const enter=()=>entered++
    assert(gate.needed)
    assert.equal(gate.allow(enter),false)
    assert(dialog.open&&el.eraseRetiredSave.hidden&&!el.retryRetiredSave.hidden)
    assert.equal(focused,'cancelRetiredSave')
    assert.equal(entered,0)
    denied=false
    el.retryRetiredSave.click()
    assert(dialog.open&&!el.eraseRetiredSave.hidden)
    assert.equal(el.retiredSaveList.children.length,1)
    assert.deepEqual(fixture.removed,[])
    dialog.dispatchEvent(new Event('cancel',{cancelable:true}))
    assert(!dialog.open)
    assert.equal(cancelled,1)
    assert.equal(entered,0)
    assert.equal(gate.allow(enter),false)
    fixture.memory.set(retired[11],'another backup')
    el.eraseRetiredSave.click()
    assert(dialog.open&&el.retiredSaveList.children.length===2)
    assert.match(el.retiredSaveDetail.textContent,/清单变化/)
    assert.deepEqual(fixture.removed,[])
    const remove=fixture.store.removeItem
    fixture.store.removeItem=k=>{if(k===retired[11])throw Error('native remove denied');remove(k)}
    el.eraseRetiredSave.click()
    assert(dialog.open&&el.eraseRetiredSave.hidden&&!el.retryRetiredSave.hidden)
    assert.equal(entered,0)
    assert.deepEqual(fixture.removed,[retired[5]])
    fixture.store.removeItem=remove
    el.retryRetiredSave.click()
    assert.equal(entered,0)
    el.eraseRetiredSave.click()
    assert(!dialog.open)
    assert.equal(entered,1)
    assert.deepEqual(Object.fromEntries(fixture.memory),keep)
    assert.deepEqual(fixture.removed,[retired[5],retired[11]])
    assert.equal(gate.allow(enter),true)
    assert.equal(entered,1)
  }finally{
    if(previous)Object.defineProperty(globalThis,'document',previous)
    else delete globalThis.document
  }
  console.log('retired save controller: denied storage, retry, focus, cancel, stale list, partial native failure, explicit confirmation and safe resume passed')
}

/** Real browser test of both campaign entry paths. Uses fresh, disposable
 * contexts and synthetic current saves from the campaign test. No player data.
 */
export const retiredSavePeerPath='/retired-saves-test-peer'
export function retiredSaveGameSource(source){
  // The game still boots and runs its real handlers. Avoid perpetual software GPU drawing.
  const marker='  bindInput()\n  requestAnimationFrame(animate)'
  assert(source.includes(marker))
  return source.replace(marker,`  bindInput()
    window.starts=0
    const begin=trip.begin
    trip.begin=(...args)=>{starts++;return begin(...args)}`)
}
export async function checkRetiredSaveEntry(browser,url,saveSlot,currentSaves,{serverRoutes=false}={}){
  const path=retiredSavePeerPath
  for(const [mode,mobile,lang] of [['all-cards',false,'zh'],['challenge',true,'en']]){
    const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:720},
      isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'})
    try{
      if(!serverRoutes){
        await context.route('**'+path,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Retired save test</title>'}))
        await context.route(/\.(mp3|ogg|opus|m4a|wav|flac)(\?|$)/i,r=>r.abort())
        await context.route('**/game.js',async route=>{
          const response=await route.fetch()
          await route.fulfill({response,body:retiredSaveGameSource(await response.text())})
        })
      }
      const page=await context.newPage(),peer=await context.newPage(),separate=await context.newPage()
      page.setDefaultTimeout(120_000)
      const errs=[]
      page.on('pageerror',err=>errs.push(err.message))
      await page.addInitScript(()=>{
        const remove=Storage.prototype.removeItem
        window.removed=[];window.afterRemoval=[]
        Storage.prototype.removeItem=function(key){
          if(this!==localStorage)return remove.call(this,key)
          if(key===window.throwRemove)throw new DOMException('Denied','SecurityError')
          if(key===window.silentRemove)return
          remove.call(this,key)
          removed.push(key);afterRemoval.push({...localStorage})
        }
      })
      await peer.goto(url+path)
      await separate.goto(url.replace('127.0.0.1','localhost')+path)
      const key=saveSlot(mode),other=saveSlot(mode==='challenge'?'all-cards':'challenge')
      const kept=values(otherKeys,'protected-')
      kept[key]=currentSaves[mode]
      kept[other]=currentSaves[mode==='challenge'?'all-cards':'challenge']
      const initial={...kept,[retired[5]]:'only retired preview1 backup'}
      await peer.evaluate(x=>{for(const [k,v] of Object.entries(x))localStorage.setItem(k,v)},initial)
      await separate.evaluate(k=>localStorage.setItem(k,'separate origin'),retired[0])
      const ready=async()=>{
        await page.goto(url+'/?'+new URLSearchParams({mode,lang}),{waitUntil:'domcontentloaded'})
        await page.waitForFunction(()=>document.body.classList.contains('ready'),null,{timeout:120_000})
        assert.equal(await page.locator('body').getAttribute('data-view'),'title')
      }
      await ready()
      const gate=page.locator('#retiredSaveGate'),play=page.locator('#play'),cancel=page.locator('#cancelRetiredSave'),
        erase=page.locator('#eraseRetiredSave'),retry=page.locator('#retryRetiredSave')
      const snapshot=()=>page.evaluate(()=>({...localStorage}))
      const stay=async()=>{
        assert.equal(await page.locator('body').getAttribute('data-view'),'title')
        assert.equal(await page.evaluate(()=>starts),0)
        assert(!await page.locator('#awakening').isVisible())
      }
      const enter=()=>mobile?play.tap():play.click()
      const confirm=()=>mobile?erase.tap():erase.click()
      assert.match(await play.innerText(),/继续冒险|Continue/)
      await play.focus()
      assert.equal(await page.evaluate(()=>document.activeElement.id),'play')
      await page.keyboard.press('Enter') // Real Continue activation, not a script click
      assert(await gate.isVisible())
      assert.equal(await page.locator('#retiredSaveList li').count(),1)
      assert.match(await page.locator('#retiredSaveList').innerText(),/灰盒初版|preview 1/)
      assert.equal(await page.evaluate(()=>document.activeElement.id),'cancelRetiredSave')
      await page.keyboard.press('Enter') // Safe default, never delete
      assert(!await gate.isVisible());await stay()
      assert.deepEqual(await snapshot(),initial)
      await enter();await page.keyboard.press('Escape')
      assert(!await gate.isVisible());await stay()
      assert.deepEqual(await snapshot(),initial)
      await enter()
      const allOld=values(retired,'retired-')
      await peer.evaluate(x=>{for(const [k,v] of Object.entries(x))localStorage.setItem(k,v)},allOld)
      await confirm()
      assert(await gate.isVisible())
      assert.match(await page.locator('#retiredSaveDetail').innerText(),/清单变化|list has changed/)
      assert.equal(await page.locator('#retiredSaveList li').count(),6)
      assert.deepEqual(await page.evaluate(()=>removed),[])
      await stay()
      const gb=await gate.boundingBox(),eb=await erase.boundingBox(),cb=await cancel.boundingBox()
      for(const b of [eb,cb])assert(b&&b.y>=gb.y&&b.y+b.height<=gb.y+gb.height+1,'confirmation controls must fit on screen')
      await page.evaluate(k=>window.throwRemove=k,retired[1])
      await confirm()
      assert(await retry.isVisible());assert(await erase.isHidden());await stay()
      assert.deepEqual(await page.evaluate(()=>removed),[retired[0]])
      assert.equal((await snapshot())[retired[1]],allOld[retired[1]])
      await page.evaluate(()=>delete window.throwRemove)
      await retry.click()
      await page.evaluate(k=>window.silentRemove=k,retired.at(-1))
      await confirm()
      assert(await retry.isVisible());assert(await erase.isHidden());await stay()
      assert.equal((await snapshot())[retired.at(-1)],allOld[retired.at(-1)])
      await page.evaluate(()=>delete window.silentRemove)
      await retry.click();await confirm()
      assert(!await gate.isVisible())
      await page.waitForFunction(()=>starts===1)
      assert.equal(await page.locator('body').getAttribute('data-view'),'walk')
      assert.deepEqual(await page.evaluate(()=>afterRemoval.at(-1)),kept)
      assert.deepEqual((await page.evaluate(()=>removed)).sort(),[...retired].sort())
      assert.equal(await separate.evaluate(k=>localStorage.getItem(k),retired[0]),'separate origin')
      // Fresh new-game entry in this mode. No current mode save is targeted by
      // the feature; this fixture deliberately removes it before game boot.
      await page.goto(url+path)
      await peer.evaluate(({key,old})=>{
        localStorage.removeItem(key);localStorage.removeItem(key+'.backup')
        localStorage.setItem(old,'backup-only again')
      },{key,old:retired[5]})
      await ready()
      assert.match(await play.innerText(),/开始新游戏|扮演银绫|New game|Enter as Yinling/)
      await play.focus()
      assert.equal(await page.evaluate(()=>document.activeElement.id),'play')
      await page.keyboard.press('Space') // Real New Game activation; keep later touch/click too
      assert(await gate.isVisible())
      await cancel.click();await stay()
      assert.equal((await snapshot())[retired[5]],'backup-only again')
      await enter();await confirm()
      assert(!await gate.isVisible())
      await page.locator('#awakening').waitFor({state:'visible'})
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null)
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),retired[5]),null)
      assert.deepEqual(errs,[])
      console.log(mode,'retired save entry: native storage, list change, cancel, partial/silent failure, current bytes, continue/new game and origin isolation passed')
    }finally{await context.close()}
  }
}

// Importing this helper from the campaign browser matrix must not run it twice.
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  checkRetiredSlots()
  await checkRetiredGateController()
}
