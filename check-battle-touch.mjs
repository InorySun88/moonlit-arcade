// node check-battle-touch.mjs [--spear-fixture | --browser [--report] [667x300]]（浏览器部分需要 CHROMIUM_EXECUTABLE）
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
  assert.match(rules,/#adversaries:has\(>\.enemy:nth-child\(3\)\)[^{]*\{[^}]*max-height:/,'three targets have a bounded lane on every enlarged landscape dock, not only below 351px')
  assert.match(css,/#adversaries:has\(>:nth-child\(2\)\)\{[^}]*max-height:/,'two shielded foes, or one with reflections, need the same lane')
  assert.match(css,/#leftDock:has\(#remedies>:nth-child\(5\):last-child\) \.heatGauge/,'five visible actions keep the meter clear')
  // 键变高以后，出场演出的首领名要跟着抬高，不能被「跳过演出」盖住。
  assert.match(rules,/#skill\.omenTitle\{bottom:max\(34%,/)
  assert.match(rules,/#remedies[^{]*:is\(\[data-act=potion\],\[data-act=draw\],\[data-act=details\]\)\{[^}]*min-height:var\(--tool\)/)
}
// A normal all-cards loadout uses a second basic thrust and two cooling moves. Six *dealt* cards
// produce all of the status labels, with no granted heat, HP or edited statuses.
// Running in a separate process under check.mjs keeps its other rule globals untouched.
let spearSave
if(process.argv.includes('--spear-fixture')||process.argv.includes('--browser')){
  const {loadTestRules}=await import('./load-test-rules.mjs'),read=p=>readFileSync(new URL(p,dist),'utf8')
  loadTestRules(read)
  // A two-row legacy reflection list fits one row on a 667×300 phone. Exercise
  // the real repaint helper in CI; the native-input check below also uses it via createPlay.
  const {restoreImageTarget}=await import('./dist/play.js')
  const outer={scrollTop:0,clientHeight:90,scrollHeight:130,getBoundingClientRect:()=>({top:0,bottom:90})}
  const list={parentElement:outer,scrollTop:0,clientHeight:23,scrollHeight:49,
    getBoundingClientRect:()=>({top:100-outer.scrollTop,bottom:123-outer.scrollTop})}
  let selected=26
  list.querySelector=()=>selected===null?null:{getBoundingClientRect:()=>{
    const top=list.getBoundingClientRect().top+selected-list.scrollTop;return {top,bottom:top+23}}}
  restoreImageTarget(list,0)
  assert.deepEqual([list.scrollTop,outer.scrollTop],[26,33],'both target lanes must show reflection two when restored')
  list.scrollTop=0;restoreImageTarget(list,26)
  assert.deepEqual([list.scrollTop,outer.scrollTop],[26,33],'a repaint must leave the visible row in place')
  selected=0;restoreImageTarget(list)
  assert.equal(list.scrollTop,0,'retargeting upwards reveals the first reflection locally too')
  selected=null;restoreImageTarget(list,15)
  assert.equal(list.scrollTop,15,'manual list position survives when a real foe is selected')
  const {G,createJourney,saveSlot}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
  const saves=new Map(),trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),
    {getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)},511,'all-cards')
  const pos=trip.begin({newGame:true}),s=trip.state,act=a=>{const r=G.dispatch(s,a);assert(r.ok,r.reason)}
  act({type:'armWeapon',family:'spear'})
  act({type:'weaponDeck',family:'spear',cards:s.loadouts.spear.map(id=>id==='arts_gale_6'?'weapon_spear':['arts_banner_2','arts_banner_4'].includes(id)?'arts_gale_5':id)})
  assert(G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:Array(3).fill('court_bull')}).ok)
  for(const [id,index] of [['arts_relay_1',0],['arts_relay_2',1],['weapon_spear',0],['weapon_spear',1],['arts_gale_5',0],['arts_gale_5',1]]){
    act({type:'selectEnemy',index})
    const i=s.battle.hand.findIndex(uid=>G.definition(s,uid).origin===id);assert(i>=0,'missing dealt '+id);act({type:'play',index:i})
  }
  act({type:'selectEnemy',index:0})
  assert.deepEqual(Array.from(s.battle.enemies,e=>[!!e.airborne,e.spearMarks,e.imbalance>0,e.hp>0]),
    [[true,6,true,true],[true,6,true,true],[false,3,false,true]])
  assert.equal(s.battle.turn,1);assert.deepEqual(Array.from(s.battle.enemies,e=>e.exposed||0),[35,35,0])
  trip.save(pos,0);spearSave=saves.get(saveSlot('all-cards'));assert(spearSave)
}else if(!report){
  const {execFileSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url')
  execFileSync(process.execPath,[fileURLToPath(import.meta.url),'--spear-fixture'],{stdio:'inherit'})
}
if(process.argv.includes('--browser')){
  const only=process.argv.find(a=>/^\d+x\d+$/.test(a)) // 只测一个尺寸：--browser 667x300
  const {readFile}=await import('node:fs/promises'),{createRequire}=await import('node:module')
  const {chromium}=createRequire(import.meta.url)('playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--disable-gpu','--no-sandbox']})
  const types={js:'text/javascript',json:'application/json',html:'text/html',css:'text/css',webp:'image/webp'}
  try{
    for(const [size,touch] of [['844x390',1],['667x375',1],['667x360',1],['667x351',1],['667x350',1],['667x331',1],['640x360',1],['740x350',1],['667x300',1],['568x320',1],['932x430',1],['1024x768',1],['844x390',0],['1280x720',0]].filter(([s])=>!only||s===only)){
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
      const mount=async(save=null)=>{
        await page.goto('http://game.test/')
        await page.evaluate(async save=>{
        const {G,createJourney,saveSlot}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{createPlay}=await import('./play.js')
        const json=f=>fetch(f).then(r=>r.json()),noop=()=>{}
        const mem=new Map(save?[[saveSlot('all-cards'),save]]:[])
        const trip=createJourney(await json('./rules/world-map.json'),buildMap(await json('./area.json')),
          save?{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)}:null,913721,save?'all-cards':'challenge')
        // Walk into the real first fight, so its lesson panel is measured too.
        const pos={...trip.begin(save?{}:{newGame:true,teach:true})};trip.enter(pos,0)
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
        if(!save&&!s.openingLesson)throw Error('no opening lesson')
        const duel=new Proxy({active:false,locked:false,waveHandoff:false,nextForm:'壹式',begin(ui){this.active=true;ui.complete()},close(){this.active=false},run(){play.end();play.begin()},pick:()=>-1},{get:(o,k)=>k in o?o[k]:noop})
        const play=createPlay({trip,duel,roster:{},release:noop,hint:noop,coach:{closePortrait:noop},preferences:noop,sound:noop,effect:noop,translate:(en,zh)=>zh})
        const shown=e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible'
        // The renderer clears these when its opening shot ends.
        const ready=()=>{
          play.begin();document.getElementById('battle').classList.remove('entering','busy')
          document.querySelectorAll('body>:not(dialog,script,style)').forEach(e=>{if(!e.contains(document.getElementById('battle')))e.style.display='none'})
        }
        if(save){
          // Reset the same genuine save after each native click: changing
          // selection reflows the HUD and ending a turn spends its statuses.
          const initial=JSON.stringify(s)
          window.resetSpear=()=>{
            if(duel.active)play.end()
            for(const k of Object.keys(s))delete s[k]
            Object.assign(s,JSON.parse(initial));window.received.length=0;ready()
          }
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
        // Shields rise through the real threshold rules; statuses and reflections are layout fixtures.
        window.crowd=(foes,state,mark)=>{
          fight(foes);const b=s.battle
          if(state.includes('shield')){
            for(const e of b.enemies){const t=G.getContent().monsters.court_bull.thresholds[0];e.hp=Math.round(e.maxhp*.6);e.thresholdDone=[t.id];e.thresholdQueue=[structuredClone(t)]}
            G.afterAction(s,true);if(!b.enemies.every(e=>e.violet))throw Error('no violet shield')
          }
          if(state.includes('status'))for(const e of b.enemies){e.states=['bleed','slow','attack_up','weak'].map(id=>({id,remaining:2}));e.airborne=true;e.spearMarks=6}
          if(state.includes('images'))for(let i=0;i<3;i++)b.enemies.push({...structuredClone(b.enemies[0]),instanceId:'image'+i,reflectionOf:b.enemies[0].instanceId,turnsLeft:2,hp:40})
          G.selectEnemy(s,mark);play.end();ready();window.received.length=0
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
        },save)
      }
      await mount()
      if(touch&&size==='740x350'&&!report){
        // A physical card needs a position only for motion. Test a real legal card
        // under reduced motion: draw/acquisition handling still runs, FLIP must not.
        await page.locator('#battleLesson [data-act="guideNext"]').tap()
        const got=await page.evaluate(()=>{
          const proto=HTMLElement.prototype,original=Object.getOwnPropertyDescriptor(proto,'offsetLeft')
          let reads=0
          Object.defineProperty(proto,'offsetLeft',{...original,get(){
            if(this.parentElement?.id==='hand')reads++
            return original.get.call(this)
          }})
          try{
            const card=document.querySelector('#hand .lessonTarget')
            if(!card)throw Error('No legal opening-lesson card')
            card.click()
            return {reads,played:window.received.some(r=>r.type==='play'&&r.ok)}
          }finally{Object.defineProperty(proto,'offsetLeft',original)}
        })
        assert.deepEqual(got,{reads:0,played:true},'reduced motion must play without measuring the hand')
        await mount()
      }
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
      if(touch&&height<610){
        // Every foe stays reachable, the selected one is shown whole, and no tap on End Turn finds a foe.
        const missed=[];let taps=0
        for(const [foes,state,mark] of [[2,'shield',0],[2,'shield',1],[2,'shield status',1],[3,'shield',2],[3,'shield status',0],[1,'shield images',0],[2,'images',1],[3,'shield images',2]]){
          const label=foes+' foes, '+state+', foe '+(mark+1)+' selected',set=()=>page.evaluate(a=>crowd(...a),[foes,state,mark])
          await set()
          const view=await page.evaluate(()=>{const v=document.getElementById('adversaries'),b=v.getBoundingClientRect(),m=v.querySelector('.enemy.marked').getBoundingClientRect(),t=document.getElementById('turnEnd').getBoundingClientRect()
            return [b.bottom<=t.top-1,m.top>=b.top-1&&m.bottom<=b.bottom+1]})
          if(!view[0])missed.push(label+': the list reaches End Turn');if(!view[1])missed.push(label+': selected foe is cut off')
          for(const act of ['endTurn',...Array.from({length:foes},(_,i)=>'target '+i)])for(const y of [.06,.5,.94])for(const x of act==='endTurn'?[.05,.5,.95]:[.5]){
            await set()
            const target=page.locator('[data-act="'+act+'"]')
            // Like the stacked spear fixture, reveal a clipped row before probing its edges.
            if(act!=='endTurn')await target.scrollIntoViewIfNeeded()
            const r=await target.boundingBox()
            await page.touchscreen.tap(r.x+r.width*x,r.y+r.height*y);taps++
            const got=await page.evaluate(()=>window.received.at(-1)),was=got?.type==='selectEnemy'?'target '+got.index:got?.type||'nothing'
            if(was!==act)missed.push(label+': '+act+' at '+[x,y]+' → '+was)
          }
        }
        if(!report)assert.deepEqual(missed,[],size)
        seen.push('crowd '+(taps-missed.filter(m=>m.includes('→')).length)+'/'+taps)
        if(size==='667x300'){
          // #217-era saves can still contain multiple selectable enemy reflections.
          // Equivalent HUD fixture: scroll the inner lane and tap its last target; status() rebuilds it.
          await page.evaluate(()=>crowd(2,'images',0))
          const ref=page.locator('.imageList button').last(),act=await ref.getAttribute('data-act')
          const box=()=>page.locator('#turnEnd').boundingBox()
          const before=await box(),viewport=await page.evaluate(()=>[scrollX,scrollY])
          await page.locator('.imageList').evaluate(e=>{e.scrollTop=e.scrollHeight})
          const xy=await ref.evaluate(e=>{const r=e.getBoundingClientRect(),v=e.parentElement.getBoundingClientRect()
            return [r.left+r.width/2,(Math.max(v.top,r.top)+Math.min(v.bottom,r.bottom))/2]})
          await page.touchscreen.tap(...xy)
          const visible=await ref.evaluate(e=>{const r=e.getBoundingClientRect(),v=e.parentElement.getBoundingClientRect()
            return e.classList.contains('marked')&&r.top>=v.top-1&&r.bottom<=v.bottom+1})
          const dispatched=await page.evaluate(()=>window.received.at(-1))
          assert(dispatched?.ok&&'target '+dispatched.index===act&&dispatched.type==='selectEnemy','tap must select the later reflection')
          assert(visible,'the selected reflection disappeared when its list was rebuilt')
          assert.deepEqual(await box(),before,'only the target lanes may scroll')
          assert.deepEqual(await page.evaluate(()=>[scrollX,scrollY]),viewport)
          assert(await page.locator('#turnEnd').evaluate(e=>{const r=e.getBoundingClientRect()
            return [.1,.5,.9].every(x=>[.1,.5,.9].every(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)?.closest('button')===e))}))
        }
      }
      if((touch&&['667x375','667x360','667x351','667x350','667x300','568x320','844x390'].includes(size))||(!touch&&size==='1280x720')){
        await mount(spearSave)
        const summary={end:0,targets:0,area:0}
        // A shorter platform font can keep today's visible third button just
        // clear. Demand physical separation and scrolling even on that font.
        if(touch){
          const lane=await page.locator('#adversaries').evaluate(e=>({
            end:e.getBoundingClientRect().bottom,turn:document.getElementById('turnEnd').getBoundingClientRect().top,
            scroll:getComputedStyle(e).overflowY}))
          if(!report)assert(lane.end<=lane.turn-1&&['auto','scroll'].includes(lane.scroll),size+' target lane: '+JSON.stringify(lane))
        }
        const tap=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y)
        const reset=()=>page.evaluate(()=>resetSpear())
        for(const [i,marks] of [6,6,3].entries()){
          const enemy=page.locator('#adversaries [data-act="target '+i+'"]')
          assert.match(await enemy.innerText(),new RegExp('枪标\\s*×'+marks))
          assert.equal((await enemy.locator('.airTag').textContent()).trim(),i<2?'浮空':'')
        }
        for(const y of [.1,.5,.9])for(const x of [.1,.5,.9]){
          await reset();const r=await page.locator('#turnEnd').boundingBox()
          await tap(r.x+r.width*x,r.y+r.height*y)
          const action=await page.evaluate(()=>window.received.at(-1))
          if(action?.type==='endTurn'&&action.ok)summary.end++
        }
        if(size==='667x375'){
          await reset();await tap(549.15,235.69)
          const action=await page.evaluate(()=>window.received.at(-1));summary.reported=action?.type
          if(!report)assert(action?.ok&&action.type==='endTurn','reported status-stack tap '+JSON.stringify(action))
        }
        for(const i of [1,2,0]){
          await reset()
          const foe=page.locator('#adversaries [data-act="target '+i+'"]')
          // Overflow stays in the target list; scrolling it must not move or
          // steal the fixed End Turn area. Probe the actual painted target.
          await foe.scrollIntoViewIfNeeded()
          const hit=await foe.evaluate(e=>{
            const r=e.getBoundingClientRect(),v=e.parentElement.getBoundingClientRect(),t=document.getElementById('turnEnd').getBoundingClientRect(),
              cut=['auto','scroll','hidden','clip'].includes(getComputedStyle(e.parentElement).overflowY)
            const left=Math.max(r.left,cut?v.left:0),right=Math.min(r.right,cut?v.right:innerWidth),top=Math.max(r.top,cut?v.top:0),bottom=Math.min(r.bottom,cut?v.bottom:innerHeight)
            const clear=right>left&&bottom>top&&Math.max(0,Math.min(right,t.right)-Math.max(left,t.left))*Math.max(0,Math.min(bottom,t.bottom)-Math.max(top,t.top))===0
            const owns=[.1,.5,.9].every(y=>[.1,.5,.9].every(x=>document.elementFromPoint(left+(right-left)*x,top+(bottom-top)*y)?.closest('button')===e))
            return {clear,owns,x:(right+left)/2,y:(bottom+top)/2}
          })
          if(hit.clear&&hit.owns)summary.area++
          await tap(hit.x,hit.y)
          const action=await page.evaluate(()=>window.received.at(-1))
          if(action?.type==='selectEnemy'&&action.ok&&action.index===i)summary.targets++
        }
        if(!report)assert.deepEqual([summary.end,summary.targets,summary.area],[9,3,3],size+' stacked spear '+JSON.stringify(summary))
        seen.push('spear '+JSON.stringify(summary))
      }
      if(touch&&height<=540){
        // Open the real district selector over the fixture. Six starting phases
        // and all three HP modes must fit even on the smallest landscape phone.
        await page.evaluate(()=>document.getElementById('sparring').showModal())
        await page.locator('#district').selectOption('5')
        await page.locator('#rivals label:has([value=raid_tidemaw])').tap()
        assert(await page.locator('#raidMatch input').isChecked())
        assert(await page.locator('.matchOptions').evaluate(el=>el.scrollWidth<=el.clientWidth+1),size+' clipped phase or HP options')
        for(const n of [3,5]){
          const input=page.locator('#match input[name=phase][value="'+n+'"]')
          await input.locator('..').tap()
          assert(await input.isChecked(),size+' raid phase '+n)
        }
      }
      assert.deepEqual(errors,[])
      console.log(size+(touch?' 触屏':' 鼠标')+'　'+seen.join('　'))
      await page.close()
    }
  }finally{await browser.close()}
}
