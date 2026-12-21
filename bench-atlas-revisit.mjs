// Optional: CHROMIUM_PATH=/path/to/chrome node bench-atlas-revisit.mjs BASE_REF [pairs=11]
// Times a second press of Area map in the same chart. Uses production map data,
// atlas controls and CSS; includes synchronous layout, not paint, WebGL or FPS.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {extname} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const [ref,n='11']=process.argv.slice(2),pairs=Number(n)
assert(ref&&!ref.startsWith('-')&&Number.isInteger(pairs)&&pairs>0,'Pass BASE_REF [positive pair count]')
const root=new URL('./',import.meta.url),dist=new URL('dist/',root)
const original=execFileSync('git',['show',ref+':dist/atlas.js'],{cwd:root})
const html=await readFile(new URL('index.html',dist),'utf8')

// Take the actual map entry, toggle, travel and passage handlers from this
// checkout. Supply only the surrounding scene/camera shell: no renderer.
const game=await readFile(new URL('game.js',dist),'utf8'),parts=[]
function handler(name){
  const match=game.match(new RegExp('^    function '+name+'\\([^\\n]*\\)\\{\\n[\\s\\S]*?^    \\}','m'))
  assert(match,'Missing production handler '+name);return match[0]
}
for(const name of ['go','jump','pass','goLift','pin','drawMap'])parts.push(handler(name))
for(const pattern of [/^    \$\('leaveTour'\)\.onclick=[\s\S]*?^    \}/m,/^    const preview=.*$/m,/^    let adventurePreview\n    direct\.onchange=[\s\S]*?^    \}/m,/^  const gates=.*(?:\n    .*)*$/m]){
  const match=game.match(pattern);assert(match,'Missing production map dependency '+pattern);parts.push(match[0])
}
const chart=html.match(/<dialog id="chart"[\s\S]*?<\/dialog>/)[0]
const doc='<!doctype html><meta charset=utf-8>'+html.match(/<meta name="viewport"[^>]*>/)[0]+
  [...html.matchAll(/<link rel="stylesheet"[^>]*>/g)].map(m=>m[0]).join('')+
  '<body data-view=walk class=ready><button id=launch>Map</button><button id=leaveTour hidden>End tour</button><main id=fixture></main>'+
  [...html.matchAll(/<script src="\.\/rules\/[^"]+"><\/script>/g)].map(m=>m[0]).join('')
const mime={'.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2'}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--disable-webgl']})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.route('http://atlas.test/**',async r=>{
    const path=new URL(r.request().url()).pathname.slice(1)
    if(!path)return r.fulfill({contentType:'text/html',body:doc})
    if(!/^[\w./-]+$/.test(path)||path.includes('..')||!mime[extname(path)])return r.fulfill({status:404,body:''})
    const body=path==='base-atlas.js'?original:await readFile(new URL(path,dist))
    return r.fulfill({contentType:mime[extname(path)],body})
  })
  await page.goto('http://atlas.test/')
  await page.evaluate(async ({chart,parts})=>{
    const [{atlas:base},{atlas:head,floorAt},{buildMap},{createJourney},{districtOrder},{wallDirections},{chapelWalk}]=await Promise.all([
      import('/base-atlas.js'),import('/atlas.js'),import('/area.js'),import('/rpg.js'),import('/regions.js'),import('/outer-wall-plan.js'),import('/cellar-floor.js')])
    const read=f=>fetch('/'+f+'.json').then(r=>r.json())
    const world=await read('rules/world-map'),layout=await read('area')
    const makeTrip=(mode='all-cards')=>{const j=createJourney(structuredClone(world),buildMap(layout),undefined,221,mode);j.begin();return j}
    const trip=makeTrip()
    const $=id=>document.getElementById(id),launch=$('launch'),open=()=>$('landmarks').querySelector('[aria-controls=survey]').click()
    const pin=i=>$('survey').querySelectorAll('g[data-focus][tabindex]')[i]
    const locate=i=>{const btn=pin(i),room=btn.dataset.focus;btn.focus()
      btn.dispatchEvent(new KeyboardEvent('keydown',{key:i?' ':'Enter',bubbles:true,cancelable:true}))
      if(!$('survey').hidden||document.activeElement?.dataset.room!==room||!document.activeElement.classList.contains('located'))throw Error('Keyboard did not locate '+room)}
    let preview,en,current,cb,area,choice
    const setup=(version,id,english=false)=>{
      $('chart')?.close();$('fixture').innerHTML=chart;area=trip.area(id);current=0;preview=true;en=english;choice=null
      cb=()=>{const z=area.zones.get(current);(version==='base'?base:head)({trip,map:area,currentRoom:z.id,currentFloor:z.level,
        txt:(e,c)=>en?e:c,preview:()=>preview,jump:(a,z,c)=>{const t=c||z.center||z.cells[0];choice=[a.area.id,z.id,t.cell,trip.travelReason(a.area.id,t)]},
        goLift(){},pin(){}},()=>$('chart').showModal())}
      launch.onclick=cb;launch.focus();launch.click()
    }
    const snapshot=()=>{const c=$('chart'),f=document.activeElement,scroll=$('rooms').parentElement
      return [c.open,c.innerHTML,c.scrollLeft,c.scrollTop,scroll.scrollLeft,scroll.scrollTop,$('floors').scrollLeft,
        f?.id,f?.getAttribute('aria-label'),f?.textContent?.slice(0,50),f?.dataset.room,f?.dataset.focus,$('roomPicker').value,JSON.stringify(choice)]}
    window.ids=districtOrder.map(a=>a.id)
    window.verify=(version,id)=>{
      setup(version,id);const survey=$('survey'),land=$('landmarks'),rooms=$('rooms'),frames=[],record=()=>frames.push(snapshot())
      const gates=(area.curtain||area.avenuePlan||area.survey).devices,flags=gates.map(g=>g.open)
      try{
        open();record();const first=survey.querySelector('svg');locate(0);record()
        rooms.querySelector('.located').click();record();open();record()
        if((first===survey.querySelector('svg'))!==(version==='head'))throw Error('Unexpected SVG replacement '+version)
        locate(1);record();open();survey.firstElementChild.click();record()
        if(document.activeElement!==land.querySelector('[aria-controls=survey]'))throw Error('Back lost focus')
        open();const before=survey.innerHTML;locate(0)
        gates.forEach(g=>g.open=true);open();record()
        if(survey.innerHTML===before)throw Error('Gate fixture did not change marked paths: '+id)
        survey.firstElementChild.click();en=true;preview=false;open();record()
        if(survey.firstElementChild.textContent!=='Back to detail'||!survey.textContent.includes('Tap a district'))throw Error('Stale localized mode')
        survey.firstElementChild.click();const other=id===1?0:1
        $('regions').querySelector('[data-region="'+other+'"]').click();open();record()
        survey.firstElementChild.click();$('regions').querySelector('[data-region="'+id+'"]').click();open();record()
        $('chart').close();current=[...area.zones.keys()].at(-1);cb();open();record();$('chart').close()
        return frames
      }finally{gates.forEach((g,i)=>g.open=flags[i]);trip.save()}
    }
    window.check=id=>{
      const a=window.verify('base',id),b=window.verify('head',id)
      if(a.length!==b.length)throw Error('Missing step')
      for(let i=0;i<a.length;i++)for(let k=0;k<a[i].length;k++)if(a[i][k]!==b[i][k])throw Error('DOM, focus/scroll or selected route differs: '+[id,i,k])
      return a.length
    }

    window.surveyFlips=(version,en,id)=>{
      setup(version,id,en)
      const survey=$('survey'),{mirrors,devices}=area.survey
      const gates=area.vintage?[...area.vintage.ladders,area.vintage.home]:
        [...devices,...mirrors.flatMap(g=>[g,g.ladder])].sort((a,b)=>a.bit-b.bit)
      if(area.chapel&&gates.map(g=>g.bit).join()!=='1,4,32,128,256,512,1024')throw Error('Chapel switch fixture')
      const current=()=>survey.querySelector('svg'),frames=[]
      const revision=trip.revision
      open();const reference=current().outerHTML;locate(0)
      for(const g of gates){
        const saved=g.open
        try{
          g.open=!saved;open();const changed=current()
          if(changed.outerHTML===reference)throw Error('Stale map flag '+(g.bit??'mirror')+' '+version)
          frames.push(changed.outerHTML)
          locate(0);open()
          if((changed===current())!==(version==='head'))throw Error('Did not reuse stable map flag '+(g.bit??'mirror'))
          locate(0);g.open=saved;open()
          if(current().outerHTML!==reference||trip.revision!==revision)throw Error('Roundtrip flag '+(g.bit??'mirror'))
          frames.push(current().outerHTML);locate(1)
        }finally{g.open=saved}
      }
      $('chart').close()
      return frames
    }

    const makeGame=(version,mode,cn)=>{
      $('chart')?.close();$('fixture').innerHTML=chart
      const trip=makeTrip(mode),chartEl=$('chart')
      const code=[
        "const $=id=>document.getElementById(id),chart=$('chart'),direct=$('direct'),PI=Math.PI",
        "const txt=(en,zh)=>cn?zh:en,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))",
        "const release=()=>{},readPainter=()=>null,regionLoading={active:false},play={fieldUI(){},begin(){throw Error('Unexpected combat in gate fixture')}}",
        "let map=trip.map,view='walk',player=trip.place,heading=0,yaw=0,pitch=0,currentRoom=0,currentFloor=1,tour,trail,message='',showRoute",
        "const hint=s=>{message=s},setView=s=>{view=s}",
        "function reset(pos,area=trip.map){map=area;player=pos;const t=map.at(pos.x,pos.z,pos.y);currentRoom=t.id;currentFloor=floorAt(map,t,pos.x,pos.z,pos.y)}",
        ...parts,
        "return {open:drawMap,pass,stage(t){const at={x:t.x,y:t.h,z:t.z,yaw:0};const result=trip.enter(at,0);if(result?.ok===false)throw Error(result.reason);reset(at)},read(){return {map,view,currentRoom,currentFloor,tour,trail,message,player}}}"
      ].join('\n')
      const live=new Function('atlas','trip','cn','wallDirections','floorAt','chapelWalk',code)(
        version==='base'?base:head,trip,cn,wallDirections,floorAt,chapelWalk)
      launch.onclick=live.open
      if(chartEl.open)throw Error('New game fixture leaked a modal')
      return {trip,live}
    }
    window.realChapel=(version,mode,en)=>{
      const {trip,live}=makeGame(version,mode,!en),start=trip.state.zone
      const check=(ok,msg)=>{if(!ok)throw Error([version,mode,en,msg].join(' '))}
      const frames=[],chart=$('chart'),rooms=$('rooms'),survey=$('survey'),direct=$('direct')
      const tab=i=>$('regions').querySelector('[data-region="'+i+'"]')
      const choose=i=>{$('roomPicker').value=i;$('roomPicker').dispatchEvent(new Event('change',{bubbles:true}))}
      const focusRoom=id=>{
        const p=survey.querySelector('g[data-focus="'+id+'"]')
        check(p,'missing Chapel pin '+id);p.focus();p.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))
        check(document.activeElement?.dataset.room===String(id)&&survey.hidden,'Chapel pin '+id)
      }
      const capture=()=>frames.push([chart.open,chart.innerHTML,direct.checked,chart.scrollTop,rooms.parentElement.scrollTop,
        rooms.parentElement.scrollLeft,document.activeElement?.dataset.room,live.read().message,trip.state.zone,trip.state.node])
      if(mode==='challenge'){
        launch.click();tab(2).click();choose(0)
        check(chart.open&&!direct.checked&&live.read().map.area.id===start&&$('mapNote').textContent.includes('绯月'),'first chapter map lock')
        capture();chart.close()
        trip.state.bosses['0:43']=true // Mode fixture after the boss; not a combat test.
      }
      const gate=trip.map.curtain.gate
      live.stage(gate.trigger);check(trip.interact().ok&&gate.open,'outer gate')
      const cross=to=>{
        const from=trip.map.area.id,p=trip.map.ports.find(p=>p.to===to)
        check(p,'missing gate to '+to)
        live.stage(p.cell);check(trip.passage()===p,'wrong outgoing gate '+from)
        live.pass()
        const back=trip.passage()
        check(live.read().map.area.id===to&&back?.to===from&&back.room===p.dest&&back.dest===p.room,'wrong reciprocal gate '+from+'→'+to)
        frames.push([from,p.room,to,back.room])
      }
      cross(1);cross(2);cross(3);cross(2);cross(1);cross(2)
      launch.click()
      check(chart.open&&!direct.disabled&&!direct.checked,'Chapel should default to walk')
      capture()
      const floor=(n,ids)=>{
        const button=$('floors').querySelector('[data-level="'+n+'"]')
        check(button?.textContent===n+'F','visible floor '+n);button.click()
        check(button.getAttribute('aria-pressed')==='true','selected floor '+n)
        check(rooms.style.minWidth===([8,24].includes(n)?'4600px':'2400px')&&rooms.style.minWidth===rooms.style.maxWidth,'width '+n)
        const all=rooms.querySelectorAll('button[data-room]:not(.remote)')
        check(all.length&&[...all].every(b=>+b.dataset.floor===n&&!b.hidden),'room band '+n)
        for(const id of ids)check([...all].some(b=>+b.dataset.room===id),'missing room '+id+' on '+n)
        for(const path of rooms.querySelectorAll('path[data-deck]'))
          check(path.style.display===(path.dataset.deck.split(' ').includes(String(n))?'':'none'),'wrong stairs layer '+n)
        capture()
      }
      floor(8,[]);floor(14,[]);floor(20,[]);floor(22,[111,114]);floor(24,[112,113,115,116])
      open();focusRoom(117);open();focusRoom(127);capture()
      const p=trip.map.ports.find(p=>p.to===1)
      live.stage(p.cell)
      tab(p.to).click()
      const remote=trip.area(p.to),reverse=remote.ports.findIndex(q=>q.to===2&&q.room===p.dest&&q.dest===p.room)
      check(reverse>=0,'return door button')
      $('routes').querySelectorAll('button')[reverse].click()
      check(chart.open&&$('mapNote').textContent.includes('礼拜堂请沿路标步行'),'chart must not teleport through Chapel port')
      capture();tab(2).click()
      const at=trip.map.at(live.read().player.x,live.read().player.z,live.read().player.y)
      choose(2)
      const trail=live.read().trail
      check(!chart.open&&trail?.map===trip.map&&trail.target.id===2&&trail.tree.get(at)?.to,'walk route from selected room')
      frames.push([...trail.tree].map(([tile,step])=>[tile.id,tile.cell,step.to?.id,step.to?.cell,step.steps,step.metres]))
      const saved=[trip.state.zone,trip.state.node,trip.place.x,trip.place.z]
      launch.click();open();direct.click()
      check(!survey.hidden&&direct.checked,'tour toggle should keep overview')
      focusRoom(127)
      const located=rooms.querySelector('.located')
      check(located?.dataset.room==='127','located an unexpected room '+located?.dataset.room)
      located.click()
      const touring=live.read()
      check(!chart.open&&touring.tour&&touring.currentRoom===127&&touring.currentFloor===1,
        'tour to east mirror court '+JSON.stringify([chart.open,!!touring.tour,touring.currentRoom,touring.currentFloor,touring.message,touring.player,$('mapNote').textContent,direct.checked]))
      check(JSON.stringify(saved)===JSON.stringify([trip.state.zone,trip.state.node,trip.place.x,trip.place.z]),'tour changed journey')
      frames.push([127,touring.currentFloor,...saved])
      $('leaveTour').click()
      const walk=live.read()
      check(!walk.tour&&$('leaveTour').hidden&&walk.player.x===saved[2]&&walk.player.z===saved[3],'exit tour restores walking position')
      return frames
    }
    // Stage only the two map interactions. The live boss and the walk use check-cellar-journey.
    window.cellarWalk=mode=>{
      const {trip,live}=makeGame('head',mode,true)
      if(mode==='challenge')trip.state.bosses['0:43']=true
      const gate=trip.map.curtain.sluice
      live.stage(gate.trigger)
      if(!trip.interact().ok||!gate.open)throw Error('Cellar gate')
      live.pass()
      const area=trip.map,entry=trip.passage().cell,rest=area.zones.get(106).center
      live.stage(rest)
      launch.click()
      if($('direct').checked)throw Error('Cellar should default to walk')
      // Even a previously visited cell is a waypoint when map teleport is off.
      $('routes').querySelector('button').click()
      const {player,trail}=live.read()
      if($('chart').open||player.x!==rest.x||player.z!==rest.z||trip.state.node!==106||
        trail?.target!==entry||!trail.tree.get(rest)?.to)throw Error('Visited cellar room must give directions')
      live.stage(entry)
      launch.click()
      $('regions').querySelector('[data-region="0"]').click()
      const back=trip.area(0).ports.findIndex(p=>p.to===9)
      $('routes').querySelectorAll('button')[back].click()
      if(!$('chart').open||trip.map!==area||!$('mapNote').textContent.includes('北窖'))throw Error('Map used an open cellar gate')
      $('chart').close()
      live.pass()
      if(trip.state.zone!==0||trip.state.node!==527)throw Error('Could not walk back through 527')
    }
    window.openTouch=(version,id)=>{setup(version,id);open();locate(0);open()}
    window.chosen=()=>choice
    window.sample=(version,id)=>{
      setup(version,id);const chart=$('chart');void chart.offsetWidth
      const initial=performance.now();open();void chart.offsetWidth;const firstTime=performance.now()-initial
      const first=$('survey').querySelector('svg'),count=first.querySelectorAll('*').length
      locate(0);void chart.offsetWidth
      const start=performance.now();open();void chart.offsetWidth;const time=performance.now()-start
      const reused=first===$('survey').querySelector('svg');chart.close()
      return {firstTime,time,count,reused}
    }
  },{chart,parts})
  // Exercise each extra marker separately while the journey revision stays fixed.
  for(const id of [2,9])for(const en of [false,true]){
    const actual=await page.evaluate(([en,id])=>['base','head'].map(v=>window.surveyFlips(v,en,id)),[en,id])
    assert.deepEqual(actual[0],actual[1],'map switch and return paths '+[id,en])
  }
  for(const mode of ['all-cards','challenge'])for(const en of [false,true]){
    const actual=await page.evaluate(([mode,en])=>[window.realChapel('base',mode,en),window.realChapel('head',mode,en)],[mode,en])
    assert.deepEqual(actual[0],actual[1],'production handler / Chapel route parity '+[mode,en])
  }
  for(const mode of ['all-cards','challenge'])await page.evaluate(mode=>window.cellarWalk(mode),mode)
  console.log('Chapel and cellar: 20 flag flips and reversals, four Chapel routes and both cellar walk modes')
  let steps=0
  for(const id of await page.evaluate(()=>window.ids))steps+=await page.evaluate(id=>window.check(id),id)
  for(const id of [0,2]){
    let referenceImage
    for(const version of ['base','head']){
      await page.evaluate(([v,id])=>window.openTouch(v,id),[version,id])
      const pixels=await page.locator('#survey svg').screenshot({animations:'disabled'})
      if(referenceImage)assert.deepEqual(pixels,referenceImage,'revisited overview pixels '+id);else referenceImage=pixels
      const pin=page.locator('#survey g[data-focus][tabindex]').nth(1),target=await pin.getAttribute('data-focus')
      if(id===2)assert.equal(target,'127','east court touch fixture')
      await pin.locator('text').first().tap()
      const located=page.locator('#rooms .located');assert.equal(await located.getAttribute('data-room'),target)
      await located.tap();assert.equal((await page.evaluate(()=>window.chosen()))[1],+target)
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('#chart').evaluate(c=>c.open),false)
    }
  }
  // Keep an already magnified mobile viewport when switching from the
  // overview to a room via a real Space press, not just a synthetic DOM key.
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1.5})
  for(const id of [1,2])for(const version of ['base','head']){
    await page.evaluate(([v,id])=>window.openTouch(v,id),[version,id])
    const scale=await page.evaluate(()=>visualViewport.scale),pin=page.locator('#survey g[data-focus][tabindex]').first()
    assert(scale>1.4);const target=await pin.getAttribute('data-focus')
    await pin.focus();await page.keyboard.press('Space')
    assert.equal(await page.locator('#rooms .located:focus').getAttribute('data-room'),target)
    assert.equal(await page.evaluate(()=>visualViewport.scale),scale)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#chart').evaluate(c=>c.open),false)
  }
  await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})
  console.log('Chromium',browser.version(),'13-region equivalence steps:',steps,'paired samples:',pairs)
  const sample=(v,id)=>page.evaluate(([v,id])=>window.sample(v,id),[v,id])
  await page.evaluate(()=>document.fonts.ready)
  for(const id of [0,1,2,9,8]){
    const times={base:[],head:[]},initial={base:[],head:[]};let count
    for(const v of ['base','head'])await sample(v,id)
    for(let i=0;i<pairs;i++)for(const v of i%2?['head','base']:['base','head']){
      const result=await sample(v,id);assert.equal(result.reused,v==='head');count=result.count;initial[v].push(result.firstTime);times[v].push(result.time)
    }
    const median=a=>{a.sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
    console.log('area',id,'SVG children',count,'first median ms',median(initial.base).toFixed(1),'->',median(initial.head).toFixed(1),
      'reopen median ms',median(times.base).toFixed(1),'->',median(times.head).toFixed(1))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
