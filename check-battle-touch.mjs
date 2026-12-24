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
    for(const [size,touch] of [['844x390',1],['667x375',1],['667x331',1],['568x320',1],['932x430',1],['1024x768',1],['844x390',0],['1280x720',0]]){
      const [width,height]=size.split('x').map(Number),errors=[]
      const page=await browser.newPage({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch,reducedMotion:'reduce'})
      page.on('pageerror',e=>errors.push(e.stack||e.message))
      await page.route('http://game.test/**',async route=>{
        const path=decodeURIComponent(new URL(route.request().url()).pathname.slice(1))||'index.html'
        const contentType=types[path.split('.').pop()]
        if(path==='game.js'||!contentType)return route.fulfill({contentType:'text/javascript',body:''})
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
        const s=trip.state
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
        window.fight=(foes,contracts=[])=>{
          if(duel.active)play.end()
          delete s.openingLesson
          delete s.battle;s.hp=s.maxhp-60;s.extraDeck=[]
          const r=G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:Array(foes).fill('court_bull')})
          if(r?.ok===false)throw Error(r.reason)
          s.extraDeck=contracts;s.permanent.stealUnlocked=!!contracts.length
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
      for(const [foes,contracts] of [[1],[2],[3],[1,['boss_lord_0']],[1,['boss_lord_0','boss_secret_0_0']]]){
        await page.evaluate(([n,c])=>fight(n,c),[foes,contracts]);await page.waitForTimeout(60)
        const got=await page.evaluate(()=>controls()),label=size+(touch?' touch ':' mouse ')+foes+' foes '+(contracts?.length||0)+' contracts'
        const find=n=>got.buttons.find(b=>b.name===n)
        if(foes===1&&!contracts)seen.push(...main.map(n=>n+' '+Math.round(find(n).w)+'x'+Math.round(find(n).h)),'tools '+Math.round(find('speed').w)+'x'+Math.round(find('speed').h))
        if(width<600&&contracts?.length===2)continue // the heat meter already reached the portrait at this size
        if(report){if(got.over.length)seen.push(label+': '+got.over.join(', '));continue}
        for(const b of got.buttons)assert(b.left>=0&&b.top>=0&&b.right<=width&&b.bottom<=height&&b.hit,label+' '+JSON.stringify(b))
        assert.deepEqual(got.over,[],label)
        const large=contracts?.length>1?tools:[...main,...tools]
        if(touch)for(const n of large)assert(find(n).h>=least-.5,label+' '+n+' is '+find(n).h+'px high')
        else if(!touch)assert(find('potion').h<least-4,'the mouse layout stays compact')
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
