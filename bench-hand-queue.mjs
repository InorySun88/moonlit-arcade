// Optional: CHROMIUM_PATH=/usr/bin/chromium node bench-hand-queue.mjs BASE_REF [pairs=9].
// Measures the shipped HUD and rules through the keyboard input handler, not WebGL, streaming or frame rate.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
// HUD_SHOTS=/existing/directory optionally writes the two queued-state views for comparison.
const {chromium}=createRequire(import.meta.url)('playwright')
const [ref,n='9']=process.argv.slice(2),pairs=Number(n)
assert(ref&&!ref.startsWith('-')&&Number.isInteger(pairs)&&pairs>0)
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist')
const base=execFileSync('git',['show',ref+':dist/play.js'],{cwd:root})
const html=(await readFile(resolve(dist,'index.html'),'utf8')).replace('<script type="module" src="./game.js"></script>','')
const server=http.createServer(async(req,res)=>{
  try{
    const m=/^\/(before|after)\/(.*)$/.exec(new URL(req.url,'http://localhost').pathname)
    if(!m)return res.writeHead(404).end()
    const p=m[2],abs=resolve(dist,p)
    if(p&&!abs.startsWith(dist+sep))return res.writeHead(404).end()
    const file=!p?html:m[1]==='before'&&p==='play.js'?base:await readFile(abs)
    const type=(!p?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.json')?'application/json':null)
    res.writeHead(200,type?{'content-type':type+'; charset=utf-8'}:{}).end(file)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
const setup=async({seed,family,motion})=>{
  const [{G,createJourney},{buildMap},{createPlay},{formName},{cues},T]=await Promise.all([import('./rpg.js'),import('./area.js'),import('./play.js'),import('./strikes.js'),import('./duel.js'),import('./vendor/three.js')])
  const [world,area]=await Promise.all(['rules/world-map.json','area.json'].map(async p=>(await fetch(p)).json()))
  Date.now=()=>1800000000000
  const journey=createJourney(world,buildMap(area),null,seed,'all-cards');journey.begin()
  const s=journey.state
  if(family){const arm=G.dispatch(s,{type:'armWeapon',family});if(!arm.ok)throw Error(arm.reason)}
  s.rng=seed
  const start=G.startBattle(s,{zone:0,node:4,type:'精英',encounterIndex:0,monsters:['court_thread','court_tide']})
  if(!start.ok)throw Error(start.reason)
  const b=s.battle, noop=()=>{}, ids=()=>[...document.querySelectorAll('#hand .card')], log=[]
  const allowed=()=>b.hand.map((id,i)=>[i,G.definition(s,id)]).filter(([i,c])=>!G.cardReason(s,i)&&!G.mirror.needs(c.move)&&!c.move?.sleeve).map(([i])=>i)
  let ui,active=false,locked=false
  const duel={get active(){return active},get locked(){return locked},get nextForm(){return formName(b.formIndex||0)},begin(h){ui=h;active=true},run(events,a){locked=true;log.push([a,events])},pick(){return -1}}
  const play=createPlay({trip:journey,duel,camera:new T.PerspectiveCamera(60,innerWidth/innerHeight,.1,100),release:noop,hint:noop})
  const key=code=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}))
  const digit=i=>key('Digit'+((i+1)%10))
  addEventListener('keydown',e=>{if(play.key(e))e.preventDefault()})
  document.body.classList.add('ready');document.body.dataset.view='walk';document.querySelector('#motion').checked=motion;play.begin()
  const first=allowed().find(i=>G.definition(s,b.hand[i]).move?.power>0)
  if(first==null)throw Error('no opener')
  digit(first)
  if(!locked||!document.querySelector('#battle.linking'))throw Error('opener did not create a link window')
  const picks=allowed().slice(0,2)
  if(picks.length!==2)throw Error('not enough queue alternatives')
  const animations=[],nativeAnimate=Element.prototype.animate
  Element.prototype.animate=function(frames,options){animations.push([this.dataset.i||this.id||this.className,frames,options]);return nativeAnimate.call(this,frames,options)}
  const live=[],observer=new MutationObserver(()=>live.push(document.querySelector('#comboGuide').textContent))
  observer.observe(document.querySelector('#comboGuide'),{childList:true})
  const cards=ids(), signature=async()=>{
    const el=document.activeElement
    const text=JSON.stringify([document.querySelector('#battle').innerHTML,s,log,animations,live,
      ids().map(el=>cards.indexOf(el)),el.dataset.act||el.dataset.i||el.tagName])
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('')
  }
  window.q={picks,ids,digit,key,b,log,signature,stopObserving(){observer.disconnect();Element.prototype.animate=nativeAnimate},
    finish:()=>{locked=false;ui.complete()},target:()=>key('Tab'),
    feedback(){const c=cues(log[0][1],log[0][0],false).find(c=>c.hits?.length)
      if(!c)throw Error('no hit cue')
      ui.beat(c,b.enemies[b.enemyIndex].monsterId,motion);ui.hit(c.hits[0],new T.Vector3(0,0,-2),false)
      if(!document.querySelector('#numbers .float'))throw Error('missing hit feedback')},
    async measure(count){const times=[],dispatch=[]
      for(let j=0;j<count;j++){
        await new Promise(requestAnimationFrame)
        const i=picks[j%2],t=performance.now()
        digit(i);const end=performance.now();document.querySelector('#hand').getBoundingClientRect()
        times.push(performance.now()-t);dispatch.push(end-t)
        if(ids().find(el=>el.classList.contains('queued'))!==cards[i])throw Error('wrong queued physical card')
      }return {layout:times,dispatch}}}
  await Promise.all([...new Set([...ids().map(el=>el.dataset.art),...Array.from(document.querySelectorAll('#battle img'),i=>i.src)])].map(src=>{const i=new Image();i.src=src;return i.decode()}))
  await document.fonts.ready
  return {hand:b.hand.length,first,picks}
}
const median=xs=>{const a=[...xs].sort((a,b)=>a-b);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--disable-dev-shm-usage']})
  const cases=[{seed:913721,family:'katana',width:1024,height:768,touch:false,motion:false},{seed:1400009,family:'daggers',width:393,height:852,touch:true,motion:true}]
  for(const c of cases){
    const page={},context={},meta={}
    for(const k of ['before','after']){
      context[k]=await browser.newContext({viewport:{width:c.width,height:c.height},hasTouch:c.touch,reducedMotion:c.motion?'no-preference':'reduce'})
      page[k]=await context[k].newPage()
      await page[k].goto('http://127.0.0.1:'+server.address().port+'/'+k+'/')
      meta[k]=await page[k].evaluate(setup,c)
    }
    assert.deepEqual(meta.before,meta.after)
    const order=['before','after']
    const same=async label=>{const rows=await Promise.all(order.map(k=>page[k].evaluate(()=>q.signature())));assert.equal(rows[0],rows[1],label)}
    const each=async fn=>Promise.all(order.map(k=>page[k].evaluate(fn)))
    await Promise.all(order.map(k=>page[k].waitForTimeout(680))) // acquisition stamps have cleared
    await same('initial')
    const marked=(p,cls)=>p.locator('#hand .card.'+cls).evaluateAll(els=>els.map(e=>+e.dataset.i))
    if(c.touch){
      const [i,j]=meta.before.picks
      for(const [slot,firstTap] of [[i,true],[i,false],[j,true],[j,false]]){
        await Promise.all(order.map(k=>page[k].locator('#hand .card').nth(slot).tap()))
        for(const k of order){
          assert.deepEqual(await marked(page[k],firstTap?'peek':'queued'),[slot],'tap selected wrong card')
          assert.equal(await page[k].locator('#explain').isHidden(),!firstTap)
        }
        await same('touch peek/confirm')
      }
      for(const k of order){
        const p=page[k],card=p.locator('#hand .card').nth(i),r=await card.boundingBox(),x=r.x+r.width*.5,y=r.y+r.height*.5
        const session=await context[k].newCDPSession(p)
        for(const [type,touchPoints] of [['touchStart',[{x,y}]],['touchMove',[{x,y:y-66}]],['touchEnd',[]]])await session.send('Input.dispatchTouchEvent',{type,touchPoints})
        await session.detach();assert.deepEqual(await marked(p,'queued'),[i],'swipe did not switch queue')
      }
      await same('swipe');await each(()=>q.key('Escape'))
    }
    await each(()=>q.ids()[q.picks[0]].focus({preventScroll:true}));await same('focus')
    await each(()=>q.digit(q.picks[0]));await same('queued visual, class, focus and live region')
    const bounds=p=>p.locator('#battle *').evaluateAll(els=>els.map(e=>[e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight]))
    assert.deepEqual(await bounds(page.before),await bounds(page.after),'HUD geometry')
    if(process.env.HUD_SHOTS)for(const k of order)await page[k].locator('#battle').screenshot({path:resolve(process.env.HUD_SHOTS,c.family+'-'+k+'.png'),animations:'disabled'})
    await each(()=>q.digit(q.picks[0]));await each(()=>q.feedback());await same('strike, damage and chain feedback')
    for(const [label,action] of [['queue',()=>q.digit(q.picks[0])],['switch',()=>q.digit(q.picks[1])],['unqueue',()=>q.digit(q.picks[1])],['target',()=>q.target()],['requeue',()=>q.digit(q.picks[0])],['cancel',()=>q.key('Escape')]]){
      await each(action);await same(label)
      if(label==='target')for(const k of order)assert.equal(await page[k].evaluate(()=>q.b.enemyIndex),1)
      if(label==='cancel')for(const k of order)assert.deepEqual(await marked(page[k],'queued'),[])
    }
    await Promise.all(order.map(k=>page[k].waitForTimeout(1420))) // both sides have retired the damage float
    await each(()=>q.stopObserving())
    const samples={before:[],after:[]},dispatch={before:[],after:[]}
    for(let j=-2;j<pairs;j++)for(const k of j%2?['after','before']:order){
      const v=await page[k].evaluate(()=>q.measure(8));if(j>=0){samples[k].push(median(v.layout));dispatch[k].push(median(v.dispatch))}
    }
    await same('timed')
    for(const k of order)assert.equal(await page[k].evaluate(()=>q.log.length),1,'queue dispatched too early')
    await each(()=>q.finish());await same('queued play resolution')
    for(const k of order)assert.deepEqual(await page[k].evaluate(()=>[q.log.length,q.log.at(-1)[0].index]),[2,meta[k].picks[1]])
    console.log(JSON.stringify({chromium:browser.version(),case:c,...meta.before,pairs,samples,
      layoutMs:[median(samples.before),median(samples.after)],dispatchMs:[median(dispatch.before),median(dispatch.after)]}))
    for(const k of order)await context[k].close()
  }
}finally{await browser?.close();server.closeAllConnections();server.close()}
