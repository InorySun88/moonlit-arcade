// npm install --no-save --package-lock=false playwright && npx playwright install chromium
// node bench-atlas-overlay.mjs BASE_REF [PAIRS=11] (optional CHROMIUM_PATH).
// Mobile atlas input + synchronous style/layout, not GPU/paint/FPS. Real chart,
// rules, map data and controls; district construction is outside the timer.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {extname} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const [ref,n='11']=process.argv.slice(2),pairs=Number(n)
assert(ref&&!ref.startsWith('-')&&Number.isInteger(pairs)&&pairs>0,'Pass BASE_REF and a positive pair count')
const root=new URL('./',import.meta.url),dist=new URL('dist/',root)
const base=execFileSync('git',['show',ref+':dist/avenue-map.js'],{cwd:root})
const index=await readFile(new URL('index.html',dist),'utf8')
const doc='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+
  '<link rel=stylesheet href="/screen.css"><body data-view=walk class=ready>'+
  index.match(/<dialog id="chart"[\s\S]*?<\/dialog>/)[0]+[...index.matchAll(/<script src="\.\/(rules\/[^"]+)"><\/script>/g)].map(m=>m[0]).join('')
const mime={'.js':'application/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2'}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  // All routes are fulfilled from the checkout; no game, save or network service is contacted.
  await page.route('http://atlas.test/**',async route=>{
    const path=new URL(route.request().url()).pathname.slice(1)
    if(!path)return route.fulfill({contentType:'text/html',body:doc})
    const file=path.replace(/^(base|head)\//,'')
    if(!/^[a-zA-Z0-9_./-]+$/.test(file)||file.includes('..'))return route.abort()
    if(!mime[extname(file)])return route.fulfill({status:404,body:''})
    const body=path==='base/avenue-map.js'?base:await readFile(new URL(file,dist))
    await route.fulfill({contentType:mime[extname(file)],body})
  })
  await page.goto('http://atlas.test/')
  await page.evaluate(async()=>{
    const [old,now,{buildMap},{createJourney}]=await Promise.all([
      import('/base/atlas.js'),import('/head/atlas.js'),import('/area.js'),import('/rpg.js')])
    const [before,after,{cellarFloor}]=await Promise.all([import('/base/avenue-map.js'),import('/head/avenue-map.js'),import('/cellar-floor.js')])
    const read=f=>fetch('/'+f+'.json').then(r=>r.json())
    const trip=createJourney(await read('rules/world-map'),buildMap(await read('area')),undefined,221)
    trip.begin()
    const $=id=>document.getElementById(id),chart=$('chart'),rooms=$('rooms'),survey=$('survey')
    window.prepare=id=>{const a=trip.area(id);return [a.area.number,a.zones.size,[...a.zones.values()].reduce((n,z)=>n+z.cells.length,0)]}
    window.verifySVG=id=>{
      const a=trip.area(id),changed={...a,arches:a.arches.map(e=>e.gate?{...e,gate:{...e.gate,open:!e.gate.open}}:e)}
      const styled={...a,survey:{...a.survey,bands:[Infinity,Infinity]}}
      let changedGate=false,changedFill=false
      for(const overview of [false,true])for(const here of [0,-1]){
        const render=(lib,map)=>lib.cellarDiagram(map,here,overview)
        const expected=render(before,a),next=render(before,changed),fill=render(before,styled)
        if(expected!==render(after,a)||next!==render(after,changed)||fill!==render(after,styled))throw Error('SVG mismatch: '+a.area.number)
        changedGate||=next!==expected;changedFill||=fill!==expected
      }
      if(!changedGate||!changedFill)throw Error('fixture did not exercise a live gate/colour')
      // A new construction can reuse numeric room ids. Shift one footprint on a
      // detached second map so an id-keyed cache cannot pass this comparison.
      const other=cellarFloor(a.area),z=other.zones.get(0),prior=before.cellarDiagram(other,0)
      if(prior!==after.cellarDiagram(other,0))throw Error('new world')
      const shifted={...z,cells:z.cells.map(c=>({...c,u:c.u+1}))}
      if(Number.isFinite(z.u))shifted.u++
      other.zones.set(z.id,shifted)
      const fresh=before.cellarDiagram(other,0)
      if(fresh===prior||fresh!==after.cellarDiagram(other,0))throw Error('fresh world identity')
    }
    window.openMap=(name,id)=>{
      const {atlas}=name==='base'?old:now,map=trip.area(id),zone=map.zones.get(0)
      window.chosen=null;chart.showModal()
      atlas({trip,map,currentRoom:zone.id,currentFloor:zone.level,txt:(en,zh)=>zh,
        preview:()=>true,jump:(a,z)=>{window.chosen=z.id},goLift:()=>{}})
    }
    window.sample=(name,id,verify)=>{
      const t={},dom=[]
      const record=()=>{if(verify)dom.push([chart.innerHTML,rooms.parentElement.scrollLeft,rooms.parentElement.scrollTop,$('floors').scrollLeft,
        document.activeElement?.outerHTML.slice(0,220)])}
      const measure=(key,fn)=>{const start=performance.now();fn();void chart.offsetWidth;t[key]=performance.now()-start;record()}
      measure('open',()=>window.openMap(name,id))
      measure('overview',()=>$('landmarks').querySelector('[aria-controls=survey]').click())
      const pin=survey.querySelector('g[data-focus][tabindex]'),room=pin.dataset.focus
      pin.focus()
      pin.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))
      const located=rooms.querySelector('.located')
      if(!survey.hidden||document.activeElement!==located||located.dataset.room!==room)throw Error('keyboard locate')
      record()
      located.click()
      if(String(window.chosen)!==room)throw Error('selected room')
      const tab=k=>$('regions').querySelector('[data-region="'+k+'"]')
      tab(id===9?8:9).click()
      measure('returnTab',()=>tab(id).click())
      chart.close()
      return {t,dom}
    }
  })
  // Paths are byte-checked for detail/overview, current/remote rooms and a copy
  // of each map with reversed gate flags; no live map is modified.
  for(const id of [9,8]){
    const info=await page.evaluate(id=>window.prepare(id),id)
    await page.evaluate(id=>window.verifySVG(id),id)
    // Warm both modules/fonts before sampling. Alternate order within each pair.
    for(const name of ['base','head'])await page.evaluate(([tag,id])=>window.sample(tag,id,false),[name,id])
    await page.evaluate(()=>document.fonts.ready)
    for(const name of ['base','head']){
      await page.evaluate(([tag,id])=>window.openMap(tag,id),[name,id])
      await page.locator('#landmarks [aria-controls=survey]').tap()
      const pin=page.locator('#survey g[data-focus][tabindex]').first(),room=await pin.getAttribute('data-focus')
      await pin.locator('text').tap()
      const located=page.locator('#rooms button.located')
      assert.equal(await located.getAttribute('data-room'),room,'touch locate')
      await located.tap()
      assert.equal(await page.evaluate(()=>String(window.chosen)),room,'touch room')
      await page.locator('#chart .close').tap()
    }
    const result={base:{},head:{}}
    for(let i=0;i<pairs;i++){
      let expected
      for(const name of i%2?['head','base']:['base','head']){
        const {t,dom}=await page.evaluate(([tag,id,v])=>window.sample(tag,id,v),[name,id,i===0])
        if(i===0){if(expected)assert.deepEqual(dom,expected,'control DOM, scroll and focus');else expected=dom}
        for(const [k,v] of Object.entries(t))(result[name][k]??=[]).push(v)
      }
    }
    const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)].toFixed(1)
    for(const [name,v] of Object.entries(result))console.log('district/rooms/cells',info.join('/'),name,
      Object.fromEntries(Object.entries(v).map(([k,a])=>[k+' median ms',median(a)])))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
