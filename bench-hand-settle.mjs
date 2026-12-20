// Optional: CHROMIUM_PATH=/path/to/chromium node bench-hand-settle.mjs BASE_REF [pairs=9]
// Measure the existing HUD input/animation-completion path. No WebGL, disk saves or GPU/frame-rate claims.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import http from 'node:http'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const [ref,count='9']=process.argv.slice(2),pairs=Number(count)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(pairs)&&pairs>0)
const only=process.env.HUD_CASE
assert(!only||['katana','daggers'].includes(only))
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist')
const base=execFileSync('git',['show',ref+':dist/play.js'],{cwd:root})
const html=(await fs.readFile(resolve(dist,'index.html'),'utf8')).replace('<script type="module" src="./game.js"></script>','')
const server=http.createServer(async(req,res)=>{
  const m=/^\/(base|head)\/(.*)$/.exec(new URL(req.url,'http://localhost').pathname)
  try{
    if(!m)throw Error()
    const p=m[2],file=resolve(dist,p)
    if(p&&!file.startsWith(dist+sep))throw Error()
    const data=!p?html:m[1]==='base'&&p==='play.js'?base:await fs.readFile(file)
    const type=!p?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.json')?'application/json':p.endsWith('.svg')?'image/svg+xml':null
    res.writeHead(200,type?{'content-type':type+'; charset=utf-8'}:{}).end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
const setup=async({seed,family,motion})=>{
  const [{G,createJourney},{buildMap},{createPlay},{formName},{cues},T]=await Promise.all([import('./rpg.js'),import('./area.js'),import('./play.js'),import('./strikes.js'),import('./duel.js'),import('./vendor/three.js')])
  const [world,area]=await Promise.all(['rules/world-map.json','area.json'].map(async p=>(await fetch(p)).json()))
  Date.now=()=>1800000000000
  const trip=createJourney(world,buildMap(area),null,seed,'all-cards');trip.begin()
  const s=trip.state,arm=G.dispatch(s,{type:'armWeapon',family})
  if(!arm.ok)throw Error(arm.reason)
  s.rng=seed
  const start=G.startBattle(s,{zone:0,node:4,type:'精英',encounterIndex:0,monsters:['court_thread','court_tide']})
  if(!start.ok)throw Error(start.reason)
  const initial=structuredClone(s),hand=document.querySelector('#hand'),hud=document.querySelector('#battle'),guide=document.querySelector('#comboGuide')
  const noop=()=>{},nodes=()=>[...hand.children],physical=new WeakMap()
  let ui,active=false,locked=false,actions=[],identity=0,animations,observe,live,opener
  const duel={get active(){return active},get locked(){return locked},get nextForm(){return formName(s.battle.formIndex||0)},
    begin(h){ui=h;active=locked=true},close(){active=locked=false},run(events,action){locked=true;actions.push([action,events])},
    skip(){if(!locked)throw Error('not playing');locked=false;ui.complete()},pick(){return -1}}
  const play=createPlay({trip,duel,camera:new T.PerspectiveCamera(60,innerWidth/innerHeight,.1,100),release:noop,hint:noop})
  const key=code=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}))
  addEventListener('keydown',e=>{if(play.key(e))e.preventDefault()})
  document.body.classList.add('ready');document.body.dataset.view='walk';document.querySelector('#motion').checked=motion
  const digit=i=>key('Digit'+((i+1)%10))
  const allowed=()=>s.battle.hand.map((id,i)=>[G.definition(s,id),i]).filter(([d,i])=>!G.cardReason(s,i)&&!G.mirror.needs(d.move)&&!d.move?.sleeve)
  function reset(){
    animations=undefined;observe?.disconnect()
    if(active)play.end()
    Object.assign(s,structuredClone(initial));actions=[];identity=0
    play.begin();duel.skip()
    opener=allowed().find(([d])=>d.move?.power>0)[1]
    nodes().forEach(n=>physical.set(n,++identity))
  }
  const open=()=>{
    digit(opener)
    if(!locked||!hud.classList.contains('linking')||actions.length!==1)throw Error('opener failed')
  }
  const feedback=()=>{
    const [a,events]=actions[0],c=cues(events,a,false).find(c=>c.hits?.length)
    if(!c)throw Error('missing hit')
    ui.beat(c,s.battle.enemies[s.battle.enemyIndex].monsterId,motion)
    ui.hit(c.hits[0],new T.Vector3(0,0,-2),false)
    if(!document.querySelector('#numbers .float'))throw Error('missing hit feedback')
  }
  const native=Element.prototype.animate
  Element.prototype.animate=function(frames,options){animations?.push([this.dataset.i||this.id||this.className,frames,options]);return native.call(this,frames,options)}
  const checked=()=>{animations=[];live=[];observe=new MutationObserver(()=>live.push(guide.textContent));observe.observe(guide,{childList:true})}
  async function snapshot(){
    const activeEl=document.activeElement
    if(observe.takeRecords().length)live.push(guide.textContent)
    const fields={hud:hud.outerHTML,state:s,actions,animations,live,focus:[activeEl.tagName,activeEl.id,activeEl.dataset.i,activeEl.dataset.act],
      cards:nodes().map(n=>{if(!physical.has(n))physical.set(n,++identity);return [physical.get(n),n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight]})}
    return Object.fromEntries(await Promise.all(Object.entries(fields).map(async([key,value])=>{
      const bytes=new TextEncoder().encode(typeof value==='string'?value:JSON.stringify(value))
      const hash=await crypto.subtle.digest('SHA-256',bytes)
      return [key,[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('')]
    })))
  }
  const pre=async()=>{reset();checked();open()
    // Let incoming cards settle before actual touch or focus. Do not time this wait.
    if(motion)await new Promise(r=>setTimeout(r,625))
    feedback();return snapshot()}
  const settle=()=>{
    const o=new MutationObserver(noop);o.observe(hand,{subtree:true,childList:true})
    key('Space')
    const count=o.takeRecords().length;o.disconnect()
    return count
  }
  const target=()=>key('Tab'),queue=()=>digit(allowed()[0][1]),endTurn=()=>key('Space')
  window.h={pre,settle,target,queue,endTurn,snapshot,check:()=>[locked,actions.length,s.battle?.turn,s.battle?.enemyIndex,nodes().length],
    focus(){nodes()[allowed()[0][1]].focus({preventScroll:true})},slot:()=>allowed()[0][1],cancel:()=>key('Escape'),
    async measure(n){
      const dispatch=[],layout=[]
      for(let j=0;j<n;j++){
        reset();open();feedback()
        await new Promise(requestAnimationFrame);hand.getBoundingClientRect()
        const t=performance.now();key('Space');const e=performance.now();hand.getBoundingClientRect()
        layout.push(performance.now()-t);dispatch.push(e-t)
        if(locked||actions.length!==1)throw Error('timed a different action')
      }
      return {dispatch,layout}
    }}
  reset()
  const art=new Set()
  const add=()=>{for(const n of nodes())art.add(n.dataset.art);for(const n of hud.querySelectorAll('img[src]'))art.add(n.src)}
  add();open();add()
  await Promise.all([...art].map(src=>{const img=new Image();img.src=src;return img.decode().catch(e=>{throw Error('Could not decode '+src+': '+e.message)})}));await document.fonts.ready
  return [opener,nodes().length,allowed().length]
}
const median=a=>{const t=[...a].sort((x,y)=>x-y);return (t[(t.length-1)>>1]+t[t.length>>1])/2}
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']})
  for(const c of [{seed:913721,family:'katana',width:1024,height:768,motion:false},{seed:1400009,family:'daggers',width:393,height:852,motion:true}]){
    if(only&&only!==c.family)continue
    const sides=['base','head'],pages={},meta={},samples={},mutations={}
    for(const side of sides){
      const p=pages[side]=await browser.newPage({viewport:{width:c.width,height:c.height},hasTouch:c.motion,reducedMotion:c.motion?'no-preference':'reduce'})
      await p.goto('http://127.0.0.1:'+server.address().port+'/'+side+'/')
      meta[side]=await p.evaluate(setup,c);samples[side]={dispatch:[],layout:[]}
    }
    assert.deepEqual(meta.base,meta.head)
    // Sequential, identical player inputs; compare full HUD, geometry, physical cards, focus, state, logs,
    // animations and live recommendation updates throughout. Touch selection goes through native pointer events.
    const traces={}
    for(const side of sides){
      const p=pages[side],trace=traces[side]=[]
      if(c.motion)await p.bringToFront()
      trace.push(await p.evaluate(()=>h.pre()))
      if(c.motion){
        const i=await p.evaluate(()=>h.slot()),card=p.locator('#hand .card').nth(i)
        const xy=await card.evaluate(n=>{
          const r=n.getBoundingClientRect()
          for(const fy of [.55,.25,.75])for(const fx of [.5,.25,.75]){
            const x=r.x+r.width*fx,y=r.y+r.height*fy
            if(document.elementFromPoint(x,y)?.closest('#hand .card')===n)return {x,y}
          }
          throw Error('intended physical card has no tappable point')
        })
        const session=await p.context().newCDPSession(p)
        await p.evaluate(()=>{window.touchTrace=[]
          document.addEventListener('pointerup',()=>{window.released=[...document.querySelectorAll('#hand .peek')].map(n=>+n.dataset.i)},{once:true})
          for(const name of ['pointerdown','pointerup','pointercancel','click'])document.addEventListener(name,e=>touchTrace.push([name,e.pointerType,e.isPrimary,e.button,e.detail,e.target.closest?.('[data-i]')?.dataset.i,e.target.id,e.target.className]),{capture:true,once:true})})
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]})
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await session.detach()
        const gesture=await p.evaluate(()=>({released,touchTrace,after:[...document.querySelectorAll('#hand .peek,#hand .queued')].map(n=>[n.dataset.i,n.className]),state:h.check()}))
        assert.deepEqual(gesture.released,[i],JSON.stringify(gesture))
        trace.push(gesture,await p.evaluate(()=>h.snapshot()))
        // Compare any compatibility click as well. Cancel a queued play before measuring the non-queued completion.
        if(await p.locator('#hand .queued').count())await p.evaluate(()=>h.cancel())
      }else await p.evaluate(()=>h.focus())
      trace.push(await p.evaluate(()=>h.snapshot()))
      mutations[side]=await p.evaluate(()=>h.settle())
      assert.deepEqual(await p.evaluate(()=>h.check().slice(0,3)),[false,1,1])
      trace.push(await p.evaluate(()=>h.snapshot()))
      if(c.motion&&await p.locator('#hand .peek,#hand .queued').count())await p.evaluate(()=>h.cancel())
      await p.evaluate(()=>{h.endTurn();h.settle()});assert.equal(await p.evaluate(()=>h.check()[2]),2)
      assert.equal(await p.locator('#turn b').textContent(),'02')
      trace.push(await p.evaluate(()=>h.snapshot()))
      trace.push(await p.evaluate(()=>h.pre()))
      await p.evaluate(()=>{h.target();h.queue()})
      assert.equal(await p.locator('#hand .queued').count(),1)
      trace.push(await p.evaluate(()=>h.snapshot()))
      await p.evaluate(()=>h.settle());assert.deepEqual(await p.evaluate(()=>h.check().slice(0,2)),[true,2])
      trace.push(await p.evaluate(()=>h.snapshot()))
    }
    assert.deepEqual(traces.base,traces.head,'state, HUD, identity, geometry, focus or live updates')
    assert(mutations.base>mutations.head,'no redundant hand writes removed')
    for(let j=-2;j<pairs;j++)for(const side of j%2?['head','base']:sides){
      if(c.motion)await pages[side].bringToFront()
      const r=await pages[side].evaluate(()=>h.measure(4))
      if(j>=0)for(const k of ['layout','dispatch'])samples[side][k].push(median(r[k]))
    }
    const summary=k=>[median(samples.base[k]),median(samples.head[k])]
    console.log(JSON.stringify({chromium:browser.version(),...c,postPlayHand:meta.base[1],mutations,pairs,layoutMs:summary('layout'),dispatchMs:summary('dispatch'),samples}))
    for(const side of sides)await pages[side].close()
  }
}finally{await browser?.close();server.closeAllConnections();server.close()}
