// Optional: CHROMIUM_EXECUTABLE=/path/to/chromium node check-card-panel-browser.mjs
// Tap every technique whose text has shared clauses. The panel must stay on screen and open with the card's own effect.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
// Sizes: 844x390t is touch, 1280x720 is mouse. --report only prints how high the panel reaches.
const sizes=process.argv.slice(2).filter(x=>/^\d/.test(x))
const dist=new URL('./dist/',import.meta.url)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--disable-gpu','--no-sandbox']})
const types={js:'text/javascript',json:'application/json',html:'text/html',css:'text/css',webp:'image/webp'}
try{
  for(const size of sizes.length?sizes:['844x390t','667x375t','390x844t','1280x720']){
    const [width,height]=size.split('x').map(parseFloat),touch=size.endsWith('t')
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'}),errors=[]
    page.on('pageerror',e=>errors.push(e.stack||e.message))
    await page.route('http://game.test/**',async route=>{
      const path=decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html'
      const contentType=types[path.split('.').pop()]
      if(path==='game.js'||!contentType)return route.fulfill({contentType:'text/javascript',body:''})
      return route.fulfill({contentType,body:await readFile(new URL(path,dist))})
    })
    await page.goto('http://game.test/')
    const total=await page.evaluate(async()=>{
      const {G,createJourney,catalog}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{createPlay}=await import('./play.js')
      const json=f=>fetch(f).then(r=>r.json())
      const trip=createJourney(await json('./rules/world-map.json'),buildMap(await json('./area.json')),null,913721,'all-cards')
      trip.begin({newGame:true});const s=trip.state
      G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:['court_bull','court_bull','court_bull']})
      const b=s.battle,noop=()=>{}
      const duel=new Proxy({active:false,locked:false,nextForm:'壹式',begin(){this.active=true},close(){this.active=false},pick:()=>-1},{get:(o,k)=>k in o?o[k]:noop})
      const play=createPlay({trip,duel,roster:{},release:noop,hint:noop,coach:{closePortrait:noop},preferences:noop,sound:noop,effect:noop,translate:(en,zh)=>zh})
      const cards=Object.values(catalog.cards).filter(c=>c.move&&/^① /.test(c.desc)).map(c=>c.id)
      b.nextTemporary=900
      window.deal=(page,heat)=>{
        if(duel.active)play.end()
        b.heat=heat
        b.hand=cards.slice(page*5,page*5+5).map(id=>{const uid='art_instance_'+(++b.nextTemporary);b.cardData[uid]={...catalog.cards[id],id:uid,origin:id};return uid})
        const family=catalog.cards[cards[page*5]].family;if(family)b.arm=family
        play.begin()
        document.querySelectorAll('body>:not(#battle,dialog,script,style)').forEach(e=>{if(!e.contains(document.getElementById('battle')))e.style.display='none'})
        return b.hand.map(id=>{const c=G.definition(s,id);return {name:c.name,own:c.desc.split('\n③ ').at(-1),shared:c.desc.split('\n③ ')[0]}})
      }
      return cards.length
    })
    assert(total>=40,'only '+total+' cards')
    let worst=[1e9],face=0
    for(const heat of [0,50])for(let n=0;n<Math.ceil(total/5);n++){
      const cards=await page.evaluate(([n,heat])=>deal(n,heat),[n,heat])
      await page.waitForTimeout(330)
      for(const [i,want] of cards.entries()){
        const box=await page.evaluate(i=>{const r=document.querySelectorAll('#hand .card')[i].getBoundingClientRect();return {x:r.left+r.width*.4,y:r.top+r.height*.6}},i)
        if(touch)await page.touchscreen.tap(box.x,box.y)
        else{await page.mouse.move(2,height/2);await page.mouse.move(box.x,box.y,{steps:3})
          await page.waitForFunction(i=>{const e=document.getElementById('explain');return !e.hidden&&+e.dataset.i===i},i,{timeout:3000}).catch(()=>{})}
        const got=await page.evaluate(i=>{const e=document.getElementById('explain'),r=e.getBoundingClientRect(),text=e.innerText.replace(/\s+/g,''),card=document.querySelectorAll('#hand .card')[i]
          return {hidden:e.hidden,index:e.dataset.i,top:r.top,left:r.left,right:r.right,text,face:card.querySelector('small').textContent}},i)
        const flat=x=>x.replace(/\s+/g,''),label=[width+'x'+height,want.name,heat+'%'].join(' ')
        assert(!got.hidden&&+got.index===i,label+' panel did not open')
        if(got.top<worst[0])worst=[got.top,want.name]
        if(process.argv.includes('--report')){if(got.top<0)face++;continue}
        assert(got.top>=0&&got.left>=0&&got.right<=width,label+' is cut off: '+JSON.stringify(got))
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
