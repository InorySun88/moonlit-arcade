// Optional real-browser regression. CHROMIUM_EXECUTABLE=/path/to/chromium node check-map-list-browser.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const dist=new URL('./dist/',import.meta.url)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE})
try{
  for(const [width,height,touch] of [[844,390,true],[390,844,true],[900,960,false]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch}),errors=[]
    page.on('pageerror',e=>errors.push(e.stack||e.message))
    await page.route('http://game.test/**',async route=>{
      const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
      if(path==='game.js')return route.fulfill({contentType:'text/javascript',body:''})
      const type={js:'text/javascript',json:'application/json',html:'text/html',css:'text/css'}[path.split('.').pop()]
      if(!type)return route.abort()
      return route.fulfill({contentType:type,body:await readFile(new URL(path,dist))})
    })
    // Skip the unrelated title-screen module preloads; the production atlas is imported below.
    await page.goto('http://game.test/?save=manage')
    await page.evaluate(async()=>{
      const {createJourney}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{atlas,floorLabel}=await import('./atlas.js')
      const json=f=>fetch(f).then(r=>r.json()),chart=document.getElementById('chart'),picker=document.getElementById('roomPicker')
      const trip=createJourney(await json('./rules/world-map.json'),buildMap(await json('./area.json')),null,221)
      trip.begin()
      window.fixture={trip,picker,gone:[],open(region,locale){
        const txt=(en,zh)=>locale==='en'?en:zh,area=trip.area(region),zones=[...area.zones.values()]
        const expected=[[txt('Go to a room…','选择房间前往…'),''],...zones.map((z,i)=>[
          floorLabel(z.level,area.curtain&&z)+' · '+String(area.area.id<=1||area.survey?z.id:i+1).padStart(2,'0')+' · '+txt(z.en,z.name),String(z.id)])]
        chart.close()
        atlas({trip,map:trip.map,currentRoom:0,currentFloor:1,txt,preview:()=>false,initialRegion:region,
          jump:(area,zone)=>this.gone.push(area.area.id+':'+zone.id)},()=>{
          // Observe in the same turn, before showModal() or ANY opportunity for focus or a frame callback.
          const actual=Array.from(picker.options,o=>[o.textContent,o.value])
          if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Room list incomplete/stale at reveal: '+region+' / '+locale+' ('+actual.length+' options)')
          if(picker.selectedIndex!==0)throw Error('Stale selection on reopen')
          chart.showModal()
        })
        return expected
      }}
    })
    const session=await page.context().newCDPSession(page)
    const readAX=async()=>{
      const {nodes}=await session.send('Accessibility.getFullAXTree'),byId=new Map(nodes.map(n=>[n.nodeId,n]))
      const name=await page.getAttribute('#roomPicker','aria-label')
      const list=nodes.find(n=>n.role?.value==='combobox'&&n.name?.value===name),names=[]
      assert(list,'Room picker missing from accessibility tree')
      const walk=n=>{for(const id of n.childIds||[]){const c=byId.get(id);if(c?.role?.value==='option')names.push(c.name.value);else if(c)walk(c)}}
      walk(list);return names
    }
    for(const [region,locale] of [[0,'zh'],[0,'en'],[4,'zh'],[4,'en']]){
      const entries=await page.evaluate(([r,l])=>fixture.open(r,l),[region,locale])
      const labels=entries.map(([label])=>label)
      assert.equal(await page.evaluate(()=>document.activeElement.className),'circle close')
      assert.deepEqual(await readAX(),labels)
      // No focus or frame is needed between reopening and selecting the last room.
      assert.equal(await page.evaluate(([r,l,id])=>{
        const {picker}=fixture,option=picker.options[1]
        fixture.open(r,l)
        if(option!==picker.options[1])throw Error('Recreated unchanged room options')
        picker.value=id;picker.dispatchEvent(new Event('change',{bubbles:true}))
        return fixture.gone.at(-1)
      },[region,locale,entries.at(-1)[1]]),region+':'+entries.at(-1)[1])
      // Trusted click/tap from another control opens the native chooser without focusing the select first.
      await page.evaluate(([r,l])=>document.getElementById('chartTitle').onclick=()=>{
        fixture.open(r,l);fixture.picker.showPicker();fixture.shown=true
      },[region,locale])
      if(touch)await page.locator('#chartTitle').tap()
      else await page.locator('#chartTitle').click()
      assert(await page.evaluate(()=>fixture.shown))
      assert.deepEqual(await readAX(),labels)
      await page.keyboard.press('Escape')
      await page.evaluate(()=>fixture.shown=false)
    }
    // Exercise every authored district and both locales at first reveal, including quick district changes.
    await page.evaluate(()=>{
      for(let region=0;region<document.getElementById('regions').children.length;region++)
        for(const lang of ['en','zh'])fixture.open(region,lang)
    })
    await page.evaluate(()=>{
      const {trip,picker}=fixture,zone=trip.area(0).zones.values().next().value,prev=zone.en
      try{
        fixture.open(0,'en');zone.en='Renamed <room> & route';fixture.open(0,'en')
        if(!picker.options[1].textContent.endsWith(zone.en))throw Error('Stale or interpreted room title')
      }finally{zone.en=prev}
      fixture.open(4,'zh');fixture.open(0,'zh')
    })
    assert.deepEqual(errors,[])
    await page.close()
    console.log('Room picker '+width+'x'+height+': synchronous complete lists, native chooser, AX, reuse and invalidation passed.')
  }
}finally{await browser.close()}
