// node check-battle-touch.mjs [--browser [--report]]（浏览器部分需要 CHROMIUM_EXECUTABLE）
// Landscape phones: potion, deck, status and the right-hand tools must be large enough for a finger and never cover anything.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const dist=new URL('./dist/',import.meta.url),css=readFileSync(new URL('battle.css',dist),'utf8')
const report=process.argv.includes('--report'),least=36
if(!report){
  const rules=css.match(/@media\(any-pointer:coarse\) and \(max-height:609px\) and \(orientation:landscape\)[^{]*\{([\s\S]*?)\n\}/)?.[1]
  assert(rules,'battle.css has no touch layout for landscape phones')
  const [,low,share,high]=rules.match(/--tool:clamp\((\d+)px,([\d.]+)dvh,(\d+)px\)/).map(Number)
  assert(low>=least&&share*3.75>=42&&high>=44)
  assert.match(css,/#adversaries:has\(>\.enemy:nth-child\(3\)\)[^{]*\{[^}]*max-height:/,'three targets have a bounded lane above End Turn')
  assert.match(css,/#leftDock:has\(#remedies>:nth-child\(5\):last-child\) \.heatGauge/,'five visible actions keep the meter clear')
  // 键变高以后，出场演出的首领名要跟着抬高，不能被「跳过演出」盖住。
  assert.match(rules,/#skill\.omenTitle\{bottom:max\(34%,/)
  assert.match(rules,/#remedies[^{]*:is\(\[data-act=potion\],\[data-act=draw\],\[data-act=details\]\)\{[^}]*min-height:var\(--tool\)/)
}
if(process.argv.includes('--browser')){
  const {readFile}=await import('node:fs/promises'),{createRequire}=await import('node:module')
  const {chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--disable-gpu','--no-sandbox']})
  const types={js:'text/javascript',json:'application/json',html:'text/html',css:'text/css',webp:'image/webp'}
  try{
    for(const [size,touch] of [['844x390',1],['667x375',1],['667x331',1],['667x300',1],['568x320',1],['932x430',1],['1024x768',1],['844x390',0],['1280x720',0]]){
      const [width,height]=size.split('x').map(Number),errors=[]
      const page=await browser.newPage({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch,reducedMotion:'reduce'})
      page.on('pageerror',e=>errors.push(e.stack||e.message))
      await page.route('http://game.test/**',async route=>{
        const path=decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html'
        const contentType=types[path.split('.').pop()]
        // This DOM/input test needs neither sound nor the WebGL renderer.
        if(path==='game.js'||/^(?:music(?:[-./]|$)|sound\.)/.test(path)||!contentType)return route.fulfill({contentType:'text/javascript',body:''})
        return route.fulfill({contentType,body:await readFile(new URL(path,dist))})
      })
      await page.goto('http://game.test/')
      await page.evaluate(async()=>{
        const {G,createJourney}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{createPlay}=await import('./play.js')
        const json=f=>fetch(f).then(r=>r.json()),noop=()=>{}
        const trip=createJourney(await json('./rules/world-map.json'),buildMap(await json('./area.json')),null,913721,'challenge')
        // Walk into the real first fight, so its lesson panel is measured too.
        const pos={...trip.begin({newGame:true,teach:true})};trip.enter(pos,0)
        for(let i=0;i<320&&!trip.state.battle;i++){
          trip.map.walk(pos,0,-.055,.29,(x,z,from)=>trip.guardBoundary(x,z,from));trip.enter(pos,0);trip.fieldContact(pos,0,i*.02)
        }
        // Observe what the real game receives from native touchscreen events,
        // not just which rectangle elementFromPoint reports.
        const s=trip.state,dispatch=trip.dispatch.bind(trip)
        window.received=[]
        trip.dispatch=action=>{
          const result=dispatch(action);window.received.push({type:action.type,index:action.index,ok:result.ok});return result
        }
        if(!s.openingLesson)throw Error('no opening lesson')
        const duel=new Proxy({active:false,locked:false,nextForm:'壹式',begin(ui){this.active=true;ui.complete()},close(){this.active=false},run(){play.end();play.begin()},pick:()=>-1},{get:(o,k)=>k in o?o[k]:noop})
        const play=createPlay({trip,duel,roster:{},release:noop,hint:noop,coach:{closePortrait:noop},preferences:noop,sound:noop,effect:noop,translate:(en,zh)=>zh})
        const shown=e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible'
        // The renderer clears these when its opening shot ends.
        const ready=()=>{
          play.begin();document.getElementById('battle').classList.remove('entering','busy')
          document.querySelectorAll('body>:not(dialog,script,style)').forEach(e=>{if(!e.contains(document.getElementById('battle')))e.style.display='none'})
        }
        window.step=()=>s.openingLesson.step
        window.fight=(foes,contracts=[],steal=false)=>{
          if(duel.active)play.end()
          delete s.openingLesson
          delete s.battle;s.hp=s.maxhp-60;s.extraDeck=[];s.permanent.stealUnlocked=steal
          // Inventory is a seeded layout fixture; validate each contract
          // through the same deck-construction API before the fight starts.
          for(const id of contracts){
            if(!s.bossCopies[id]){const gain=G.grantCard(s,id,1);if(!gain.ok)throw Error(gain.reason)}
            const equip=G.dispatch(s,{type:'extraDeck',id,delta:1});if(!equip.ok)throw Error(equip.reason)
          }
          const r=G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:Array(foes).fill('court_bull')})
          if(r?.ok===false)throw Error(r.reason)
          window.received.length=0
          ready()
        }
        window.hp=()=>s.hp
        window.busy=()=>{document.getElementById('battle').classList.add('busy');return document.getElementById('skip').getBoundingClientRect().height}
        window.controls=()=>{
          const all=q=>[...document.querySelectorAll(q)].filter(shown),box=e=>e.getBoundingClientRect(),name=e=>e.dataset.act||e.id||e.dataset.name||e.className
          const buttons=all('#remedies button,#arenaTools button,#turnEnd,#battleLesson button'),near=[...buttons,...all('#hand .card,#resources,#duelist,#adversaries .enemy')],over=[]
          for(const a of [...buttons,document.getElementById('resources')])for(const b of near)if(a!==b){
            const x=box(a),y=box(b)
            if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1)over.push(name(a)+' / '+name(b))
          }
          return {over,buttons:buttons.map(e=>{const r=box(e)
            const hit=[.1,.5,.9].every(y=>[.1,.5,.9].every(x=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)?.closest('button')===e))
            return {name:name(e),w:r.width,h:r.height,left:r.left,top:r.top,right:r.right,bottom:r.bottom,hit}})}
        }
        ready()
      })
      const main=['potion','draw','details'],tools=['speed','auto','view','sound','full','settings'],seen=[]
      const lesson=await page.evaluate(()=>controls()),next=lesson.buttons.find(b=>b.name==='guideNext'),leave=lesson.buttons.find(b=>b.name==='guideSkip')
      seen.push('lesson '+Math.round(next.w)+'x'+Math.round(next.h))
      if(!report){
        assert.deepEqual(lesson.over,[],size+' lesson');assert(next.hit&&leave.hit)
        if(touch){
          assert(next.h>=least&&leave.h>=least,size+' lesson button is '+next.h+'px high')
          await page.touchscreen.tap((next.left+next.right)/2,next.bottom-2);assert.equal(await page.evaluate(()=>step()),'card')
        }
      }
      const pair=['boss_lord_0','boss_secret_0_0']
      // Three, four, five (two contracts WITHOUT steal) and six left actions.
      for(const [foes,contracts,steal] of [[1],[2],[3],[1,pair.slice(0,1)],[1,pair.slice(0,1),true],[1,pair],[1,pair,true]]){
        // Extra-short phones also exercise five and six actions; only the legacy six-way passive overlap is exempt below.
        await page.evaluate(([n,c,s])=>fight(n,c,s),[foes,contracts,steal]);await page.waitForTimeout(60)
        const got=await page.evaluate(()=>controls()),label=size+(touch?' touch ':' mouse ')+foes+' foes '+(contracts?.length||0)+' contracts, steal '+!!steal
        const find=n=>got.buttons.find(b=>b.name===n)
        if(foes===1&&!contracts)seen.push(...main.map(n=>n+' '+Math.round(find(n).w)+'x'+Math.round(find(n).h)),'tools '+Math.round(find('speed').w)+'x'+Math.round(find('speed').h))
        if(report){if(got.over.length)seen.push(label+': '+got.over.join(', '));continue}
        for(const b of got.buttons)assert(b.left>=0&&b.top>=0&&b.right<=width&&b.bottom<=height&&b.hit,label+' '+JSON.stringify(b))
        // At 568x320 and 667x300 the *original* six-button layout already overlaps the
        // passive meter and portrait. Nothing else may overlap or lose taps.
        const known=(width===568||size==='667x300')&&contracts?.length===2&&steal
        assert.deepEqual(got.over.filter(pair=>!(known&&pair==='resources / duelist')),[],label)
        const large=contracts?.length===2&&steal?tools:[...main,...tools]
        if(touch)for(const n of large)assert(find(n).h>=least-.5,label+' '+n+' is '+find(n).h+'px high')
        else if(!touch)assert(find('potion').h<least-4,'the mouse layout stays compact')
      }
      if(touch&&size==='667x300'){
        // Re-open an identical three-foe battle for each tap because a real
        // endTurn mutates state. A CSS z-index that just steals taps from
        // target three must not pass the reciprocal target probe.
        const measured=[]
        for(const [act,x,y] of [...[.1,.5,.9].flatMap(y=>[.1,.5,.9].map(x=>['endTurn',x,y])),...['target 1','target 2','target 0'].map(s=>[s,.5,.5])]){
          await page.evaluate(()=>fight(3))
          const b=await page.locator('[data-act="'+act+'"]').boundingBox()
          assert(b,act);const tx=b.x+b.width*x,ty=b.y+b.height*y;await page.touchscreen.tap(tx,ty)
          const got=await page.evaluate(()=>window.received.at(-1)),want=act==='endTurn'?'endTurn':'selectEnemy'
          measured.push([act,x,y,got?.type,got?.index,got?.ok,+tx.toFixed(2),+ty.toFixed(2)])
          if(!report){assert(got?.ok&&got.type===want,JSON.stringify(measured.at(-1)));if(want==='selectEnemy')assert.equal(got.index,Number(act.split(' ')[1]))}
        }
        // The independent review reported this specific native tap. The old
        // PR selected foe 3; the repaired enlarged button must end the turn.
        await page.evaluate(()=>fight(3));await page.touchscreen.tap(592.64,176.36)
        const actual=await page.evaluate(()=>window.received.at(-1))
        if(!report)assert(actual?.ok&&actual.type==='endTurn','reported touch point did not end the turn')
        seen.push('reported point '+JSON.stringify(actual||null),'touch dispatch '+JSON.stringify(measured))
      }
      if(touch&&!report){
        // The bottom edge of the potion button heals; it used to be bare floor or the next button.
        await page.evaluate(()=>fight(1))
        const [hp,b]=await page.evaluate(()=>[hp(),controls().buttons.find(b=>b.name==='potion')])
        await page.touchscreen.tap((b.left+b.right)/2,b.bottom-2);assert(await page.evaluate(()=>hp())>hp)
        assert(await page.evaluate(()=>busy())>=least)
      }
      assert.deepEqual(errors,[])
      console.log(size+(touch?' 触屏':' 鼠标')+'　'+seen.join('　'))
      await page.close()
    }
  }finally{await browser.close()}
}
