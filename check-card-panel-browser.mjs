// Optional: CHROMIUM_EXECUTABLE=/path/to/chromium node check-card-panel-browser.mjs
// Tap every technique whose text has shared clauses. The panel must stay on screen and open with the card's own effect.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
// Sizes: 844x390t is touch, 1280x720 is mouse. --report only prints how high the panel reaches.
const sizes=process.argv.slice(2).filter(x=>/^\d/.test(x))
const dist=new URL('./dist/',import.meta.url)
const profiles=sizes.length?sizes:['568x320t','640x360t','667x375t','844x390t','390x844t','1280x720']
const trials=profiles.flatMap(size=>(size==='568x320t'?['campaign','arena','spear','catalog']:['catalog']).map(mode=>({size,mode})))
const repro=process.argv.includes('--repro'),report=process.argv.includes('--report')
assert(!repro||profiles.includes('568x320t'),'--repro requires the 568x320t touch profile')
async function tapCard(page,i,touch){
  const point=await page.locator('#hand [data-i="'+i+'"]').evaluate(card=>{
    const r=card.getBoundingClientRect()
    for(const fy of [.58,.76,.38,.9])for(const fx of [.4,.6,.25,.75]){
      const x=r.x+r.width*fx,y=r.y+r.height*fy
      if(document.elementFromPoint(x,y)?.closest('#hand .card')===card)return {x,y}
    }
    throw Error('Card has no reachable point: '+card.dataset.name)
  })
  if(touch)await page.touchscreen.tap(point.x,point.y)
  else{await page.mouse.move(2,(page.viewportSize().height)/2);await page.mouse.move(point.x,point.y,{steps:3})}
  await page.waitForFunction(i=>{const e=document.getElementById('explain');return !e.hidden&&+e.dataset.i===i},i,{timeout:3000})
}
// Text must start inside the real viewport AND be reachable at the scroll end.
// Checking textContent alone would pass when the rules are painted offscreen.
const geometry=()=>{const e=document.getElementById('explain'),r=e.getBoundingClientRect(),name=e.querySelector('strong').getBoundingClientRect()
  const fields=[...e.querySelectorAll('strong,span,em,div>p,:scope>small')],boxes=()=>fields.flatMap(node=>{
    const range=document.createRange();range.selectNodeContents(node);return [...range.getClientRects()]
  }),first=boxes(),start=Math.min(...first.map(x=>x.top)),maxX=Math.max(...first.map(x=>x.right)),minX=Math.min(...first.map(x=>x.left))
  const scroll=e.scrollTop;e.scrollTop=e.scrollHeight;const end=Math.max(...boxes().map(x=>x.bottom));e.scrollTop=scroll
  return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,w:innerWidth,h:innerHeight,start,end,minX,maxX,
    nameTop:name.top,nameBottom:name.bottom,overflow:e.scrollHeight-e.clientHeight,pointer:getComputedStyle(e).pointerEvents}
}
const fits=(g,label)=>{assert(g.top>=0&&g.left>=0&&g.right<=g.w+.5&&g.bottom<=g.h+.5,label+' panel cut: '+JSON.stringify(g))
  assert(g.start>=g.top-1&&g.end<=g.bottom+1&&g.nameTop>=g.top-1&&g.nameBottom<=g.bottom+1&&
    g.minX>=g.left-1&&g.maxX<=g.right+1,label+' text unreachable: '+JSON.stringify(g))}

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--disable-gpu','--no-sandbox']})
const types={js:'text/javascript',json:'application/json',html:'text/html',css:'text/css',webp:'image/webp'}
try{
  for(const {size,mode} of trials){
    if(repro&&mode==='catalog'||report&&!repro&&mode!=='catalog')continue
    const [width,height]=size.split('x').map(parseFloat),touch=size.endsWith('t')
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'}),errors=[]
    page.on('pageerror',e=>errors.push(e.stack||e.message))
    await page.route('http://game.test/**',async route=>{
      const path=decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html'
      const contentType=types[path.split('.').pop()]
      if(path==='index.html'){
        const html=(await readFile(new URL(path,dist),'utf8')).replace('<link rel="stylesheet" href="./music-box.css">','')
        return route.fulfill({contentType,body:html})
      }
      if(path==='game.js'||!contentType)return route.fulfill({contentType:'text/javascript',body:''})
      return route.fulfill({contentType,body:await readFile(new URL(path,dist))})
    })
    // The HUD needs its real styles/rules, not the standalone title's module preloads.
    await page.goto('http://game.test/?save=manage')
    const total=await page.evaluate(async mode=>{
      const {G,createJourney,catalog}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{createPlay}=await import('./play.js')
      const json=f=>fetch(f).then(r=>r.json())
      const world=await json('./rules/world-map.json'),map=buildMap(await json('./area.json')),saved=new Map()
      const storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},seed=mode==='campaign'?18131:mode==='arena'?221:913721
      let trip=createJourney(world,map,storage,seed,'all-cards')
      const pos={...trip.begin({newGame:true})}
      if(mode!=='catalog'){
        trip.enter(pos,0)
        const family=mode==='spear'?'spear':'katana',key=mode==='spear'?'gale':mode==='campaign'?'lotus':'oboro'
        for(const action of [{type:'armWeapon',family},{type:'katanaPreset',family,key}]){
          const x=trip.dispatch(action);if(!x.ok)throw Error(x.reason)
        }
        if(mode!=='arena'){
          for(let t=0;t<320&&!trip.state.battle;t++){trip.map.walk(pos,0,-.055,.29,(x,z,from)=>trip.guardBoundary(x,z,from));trip.enter(pos,0);trip.fieldContact(pos,0,t*.02)}
          if(trip.state.battle?.worldEventId!=='encounter_early_flow_guard')throw Error('Did not reach the first guard through legal walking')
        }
        trip.save(pos,0);trip=createJourney(world,map,storage,seed,'all-cards')
        if(!trip.saved||trip.blocked)throw Error('Natural save did not resume')
      }else G.startBattle(trip.state,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:['court_bull','court_bull','court_bull']})
      const s=trip.state,b=s.battle,noop=()=>{}
      const duel=new Proxy({active:false,locked:false,nextForm:'壹式',begin(){this.active=true},close(){this.active=false},pick:()=>-1},{get:(o,k)=>k in o?o[k]:noop})
      const play=createPlay({trip,duel,roster:{resident:()=>({id:'yinling',actor:null})},release:noop,hint:noop,coach:{closePortrait:noop},preferences:noop,sound:noop,effect:noop,translate:(en,zh)=>zh})
      const showHUD=()=>document.querySelectorAll('body>:not(#battle,dialog,script,style)').forEach(e=>{if(!e.contains(document.getElementById('battle')))e.style.display='none'})
      if(mode!=='catalog'){
        mode==='arena'?play.spar('katana',s.loadouts.katana):play.begin()
        showHUD()
        return document.querySelectorAll('#hand .card').length
      }
      const cards=Object.values(catalog.cards).filter(c=>c.move&&/^① /.test(c.desc)).map(c=>c.id)
      b.nextTemporary=900
      window.deal=(page,heat)=>{
        if(duel.active)play.end()
        b.heat=heat
        b.hand=cards.slice(page*5,page*5+5).map(id=>{const uid='art_instance_'+(++b.nextTemporary);b.cardData[uid]={...catalog.cards[id],id:uid,origin:id};return uid})
        const family=catalog.cards[cards[page*5]].family;if(family)b.arm=family
        play.begin()
        showHUD()
        return b.hand.map(id=>{const c=G.definition(s,id);return {name:c.name,own:c.desc.split('\n③ ').at(-1),shared:c.desc.split('\n③ ')[0]}})
      }
      return cards.length
    },mode)
    if(mode!=='catalog'){
      const name=mode==='campaign'?'红莲·天华':mode==='spear'?'回风·九霄':'迅雷'
      const card=page.locator('#hand .card[data-name="'+name+'"]')
      const i=Number(await card.getAttribute('data-i'))
      await tapCard(page,i,true)
      const g=await page.evaluate(geometry);fits(g,mode+' '+name)
      if(mode==='campaign')assert.match(await page.locator('#explain em').innerText(),/仅在被焚苑从手牌送墓时发动/)
      if(mode==='spear'){
        assert(await page.locator('#explain').evaluate(e=>e.classList.contains('artsRule')),'mainline spear formatting was lost')
        assert.match(await page.locator('#explain>small').innerText(),/枪标/)
      }
      const ids=()=>page.locator('#hand .card').evaluateAll(cs=>cs.map(c=>c.dataset.id)),original=await ids()
      if(g.overflow>0){
        // Real touch drag, not scrollTop: a painted but noninteractive panel is a failing case.
        assert.equal(g.pointer,'auto')
        const cdp=await page.context().newCDPSession(page),x=Math.round((g.left+g.right)/2),y=Math.round(g.bottom-18)
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
        for(let n=1;n<=6;n++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-n*12}]});await page.waitForTimeout(20)}
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await page.waitForFunction(()=>document.getElementById('explain').scrollTop>0)
        assert.deepEqual(await ids(),original,'reading must not play a card')
        await page.locator('#explain .dismissCard').tap()
        assert(await page.locator('#explain').isHidden(),'can close without playing the card')
        assert.deepEqual(await ids(),original)
      }
      console.log(size,mode,name,JSON.stringify(g));assert.deepEqual(errors,[]);await page.close();continue
    }
    assert(total>=40,'only '+total+' cards')
    let worst=[1e9],face=0
    for(const heat of [0,50])for(let n=0;n<Math.ceil(total/5);n++){
      const cards=await page.evaluate(([n,heat])=>deal(n,heat),[n,heat])
      await page.waitForTimeout(330)
      for(const [i,want] of cards.entries()){
        await tapCard(page,i,touch)
        const got=await page.evaluate(i=>{const e=document.getElementById('explain'),r=e.getBoundingClientRect(),text=e.innerText.replace(/\s+/g,''),card=document.querySelectorAll('#hand .card')[i]
          return {hidden:e.hidden,index:e.dataset.i,top:r.top,left:r.left,right:r.right,text,face:card.querySelector('small').textContent}},i)
        const flat=x=>x.replace(/\s+/g,''),label=[width+'x'+height,want.name,heat+'%'].join(' ')
        assert(!got.hidden&&+got.index===i,label+' panel did not open')
        if(got.top<worst[0])worst=[got.top,want.name]
        if(report){if(got.top<0)face++;continue}
        assert(got.top>=0&&got.left>=0&&got.right<=width,label+' is cut off: '+JSON.stringify(got))
        fits(await page.evaluate(geometry),label)
        const own=got.text.indexOf(flat(want.own)),shared=got.text.indexOf(flat(want.shared))
        assert(own>=0&&shared>own,label+' must open with its own effect and keep the shared rules')
        assert(!want.shared.includes(got.face),label+' face shows a shared rule: '+got.face)
      }
    }
    assert.deepEqual(errors,[])
    console.log(width+'x'+height+' '+total+' 张牌，说明框最高 '+Math.round(worst[0])+'px（'+worst[1]+'）'+(face?'，'+face+' 次越出屏幕':''))
    await page.close()
  }
}finally{await browser.close()}
