// Optional: CHROMIUM_EXECUTABLE=/path/to/chromium node check-map-list-browser.mjs
// The map's closed room list fills just after the map is painted. Read it as assistive
// technology does, from the accessibility tree, with the focus still on the close button.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const dist=new URL('./dist/',import.meta.url)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE})
try{
  for(const [width,height] of [[844,390],[390,844],[900,960]]){
    const page=await browser.newPage({viewport:{width,height}}),errors=[]
    page.on('pageerror',e=>errors.push(e.stack||e.message))
    await page.route('http://game.test/**',async route=>{
      const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
      if(path==='game.js')return route.fulfill({contentType:'text/javascript',body:''})
      const type={js:'text/javascript',json:'application/json',html:'text/html',css:'text/css'}[path.split('.').pop()]
      if(!type)return route.abort()
      return route.fulfill({contentType:type,body:await readFile(new URL(path,dist))})
    })
    await page.goto('http://game.test/')
    await page.evaluate(async()=>{
      const {createJourney}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{atlas}=await import('./atlas.js')
      const json=f=>fetch(f).then(r=>r.json()),chart=document.getElementById('chart')
      const trip=createJourney(await json('./rules/world-map.json'),buildMap(await json('./area.json')),null,221)
      trip.begin()
      window.gone=[]
      window.open=initialRegion=>{
        chart.close()
        atlas({trip,map:trip.map,currentRoom:0,currentFloor:1,txt:(en,zh)=>zh,preview:()=>false,initialRegion,
          jump:(area,zone)=>gone.push(area.area.id+':'+zone.id)},()=>chart.showModal())
        return [...trip.area(initialRegion).zones.keys()].map(String)
      }
    })
    const session=await page.context().newCDPSession(page)
    const read=async()=>{
      const {nodes}=await session.send('Accessibility.getFullAXTree'),byId=new Map(nodes.map(n=>[n.nodeId,n]))
      const name=await page.getAttribute('#roomPicker','aria-label')
      const list=nodes.find(n=>n.role?.value==='combobox'&&n.name?.value===name),names=[]
      assert(list,'The room list is missing from the accessibility tree')
      const walk=n=>{for(const id of n.childIds||[]){const c=byId.get(id);if(c?.role?.value==='option')names.push(c.name.value);else if(c)walk(c)}}
      walk(list)
      return names
    }
    const focused=()=>page.evaluate(()=>document.activeElement.className)
    for(const region of [0,4]){
      const ids=await page.evaluate(region=>open(region),region)
      await page.waitForFunction(n=>document.getElementById('roomPicker').length===n+1,ids.length,{timeout:3000})
      assert.equal(await focused(),'circle close','Filling the list must not move the focus')
      const labels=await page.evaluate(()=>[...document.getElementById('roomPicker').options].map(o=>o.text))
      assert.deepEqual(await read(),labels)
      assert.equal(new Set(labels).size,ids.length+1)
      assert.deepEqual(await page.evaluate(()=>[...document.getElementById('roomPicker').options].slice(1).map(o=>o.value)),ids)
      // Open the native list from a real click elsewhere, never focusing it.
      await page.evaluate(()=>document.getElementById('chartTitle').onclick=()=>document.getElementById('roomPicker').showPicker())
      await page.click('#chartTitle')
      assert.notEqual(await page.evaluate(()=>document.activeElement.id),'roomPicker')
      assert.deepEqual(await read(),labels)
      await page.keyboard.press('Escape')
      if(!await page.evaluate(()=>document.getElementById('chart').open))await page.evaluate(region=>open(region),region)
      // Someone quicker than the filling still finds the last room.
      const last=await page.evaluate(region=>{
        const ids=open(region),picker=document.getElementById('roomPicker')
        picker.focus();picker.value=ids.at(-1);picker.dispatchEvent(new Event('change'))
        return region+':'+ids.at(-1)
      },region)
      assert.equal(await page.evaluate(()=>gone.at(-1)),last)
    }
    // A list left half filled by another district or a closed map must not go on filling.
    const ids=await page.evaluate(()=>{open(0);return open(4)})
    await page.waitForTimeout(400)
    assert.equal(await page.evaluate(()=>document.getElementById('roomPicker').length),ids.length+1)
    assert.deepEqual(errors,[])
    await page.close()
    console.log('Room list '+width+'x'+height+': every room is in the accessibility tree without reaching the list.')
  }
}finally{await browser.close()}
