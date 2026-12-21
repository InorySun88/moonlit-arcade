// Optional second pass for WEBGL=1 node check-cellar-journey.mjs .
// The route supplies stick targets and expected actions, never a character
// position or save. The browser starts at the title in a fresh context.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

function drive(tape,index,extended){
  const j=trip,s=j.state,act=a=>{
    const r=j.dispatch(a)
    if(!r.ok)throw Error(r.reason)
  }
  /* equip */
  direct.checked=false
  $('play').click()
  if($('awakening').open)$('awakening').querySelector('.skip').click()
  motion.checked=true
  const counts={walk:0,metres:0,frames:0,wins:0,passes:0,coldReads:0,ladders:0,rests:0,prayers:0,chests:0,denials:0}
  const shrines=new Set(),bumps=[]
  let sub=0,block=0
  const here=()=>map.at(player.x,player.z,player.y)
  const snap=()=>[s.zone,s.node,here()?.cell,player.toArray().map(v=>+v.toFixed(2)),s.lv,s.hp,
    !!s.bosses['0:43'],s.items.length,s.roomExploration.cellar||0,s.roomExploration.outerWall||0]
  const ok=(v,msg)=>{if(!v)throw Error(msg+' at '+JSON.stringify([index,tape[index],snap()]))}
  function fight(){
    ok(s.battle&&duel.active,'Missing battle')
    for(let i=0;s.battle&&i<150;i++)act({type:'auto'})
    ok(j.receipt?.outcome==='win','Lost battle')
    const saved=j.leave()
    play.end();reset(saved);play.fieldUI()
    counts.wins++
    pack()
  }
  function dialogue(){
    for(let i=0;story.open&&i<4&&['post','gate'].includes(story.dataset.shot);i++)story.querySelector('.advance').click()
  }
  function tick(){
    ok(!sprint&&!direct.checked&&!chart.open&&!tour&&view==='walk'&&!paused(),'Invalid walk')
    const a=player.clone()
    draw(1/16)
    dialogue()
    counts.frames++
    if(s.battle||duel.active)fight()
    ok(!j.error,j.error)
    return player.distanceTo(a)
  }
  function click(which){
    const el=$('journey').querySelector('[data-act="'+which+'"]')
    ok(el&&!el.disabled,'Missing button '+which)
    el.click()
  }
  function flush(){
    stick.x=stick.z=0
    for(let i=0;ride&&i<120;i++)tick()
    ok(!ride,'Stalled animation')
    if(s.battle||duel.active)fight()
    tick()
  }
  pack()
  tick()
  window.walkStart=snap()
  // Yield between short batches to let Chromium present frames and process page changes.
  window.runWalk=async()=>{
    let reload=false
    const last=counts.frames
    while(index<tape.length&&counts.frames-last<145){
      const [cmd,x,z,a,b,id]=tape[index]
      if(cmd==='walk'||cmd==='bump'){
        const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz)
        ok(s.zone===a,'Wrong district')
        if(d<.038&&cmd==='walk'){index++;sub=block=0;continue}
        const headingTo=Math.atan2(dx,-dz),power=Math.min(1,d/.175)
        yaw+=clamp(wrap(headingTo-yaw),-.15,.15)
        stick.x=Math.sin(headingTo-yaw)*power
        stick.z=-Math.cos(headingTo-yaw)*power
        const ds=tick()
        counts.metres+=ds
        counts.walk++
        block=ds<.00001?block+1:0
        if(cmd==='bump'&&block>4){
          ok(events.blocks(player.x+dx*.15,player.z+dz*.15,player),'Not a living boss')
          bumps.push([s.zone,s.node])
          index++;sub=block=0
        }
        ok(block<65&&++sub<1200,'Blocked route')
        continue
      }
      stick.x=stick.z=0
      ok(s.zone===x&&s.node===z,'Wrong room')
      if(cmd==='core'){
        ok(!!s.bosses['0:43']===(mode==='challenge'),'Wrong first clear')
      }else if(cmd==='drop'){
        click('interact')
        ok(ride?.drop===here()?.drop,'No roof jump')
        flush()
        ok(s.node===a,'Wrong roof landing')
      }else if(cmd==='rest'){
        const prayer=/祈祷/.test(j.prompt())
        ok(s.safe,'Not a refuge')
        click('interact')
        ok(!prayer||ride?.prayer,'No prayer animation')
        if(prayer){
          counts.prayers++
          if(s.zone===9)shrines.add(s.node)
        }
        flush()
        counts.rests++
        for(const uid of Object.values(s.equipment))if(uid)while(j.dispatch({type:'upgrade',uid}).ok){}
        while(s.potions<8&&j.dispatch({type:'buy',what:'potion'}).ok){}
      }else if(cmd==='save'){
        persist()
        ok(!j.error,j.error)
        index++
        reload=true
        break
      }else if(cmd==='offer'){
        ok(j.offer('fujino',a).ok,'Missing seal')
      }else if(cmd==='interact'){
        const before=s.items.length
        if(a||j.prompt()){
          click('interact')
          dialogue()
          if(b!=null)ok(ride?.landing?.id===b,'Wrong ladder')
          flush()
          if(b!=null){ok(s.node===b,'Wrong landing');counts.ladders++}
          if(id){
            ok(s.items.slice(before).some(q=>q.templateId===id),'Missing chest reward')
            counts.chests++
          }
          pack()
        }
        if(!a){ok(!j.passage(),'Lock bypass');counts.denials++}
      }else if(cmd==='pass'){
        const p=j.passage()
        ok(p?.to===a&&(p.end?.id??p.dest)===b,'Invalid transition')
        click('pass')
        // Let the door finish its pending module request before the next input.
        if(typeof regionLoading!=='undefined'&&regionLoading.active){
          await readPainter(a)
          ok(!regionLoading.active,'Pending district')
          counts.coldReads++
        }
        flush()
        ok(s.zone===a&&s.node===b,'Transition failed')
        counts.passes++
      }else throw Error(cmd)
      index++
    }
    ok(!renderer.getContext().isContextLost(),'Lost WebGL context')
    if(index<tape.length&&!reload)return null
    if(index===tape.length){
      ok(!chart.open&&!direct.checked&&!tour&&!s.battle&&!j.error,'Bad ending')
      const endpoint=tape.findLast(command=>command[0]==='pass')
      ok(s.zone===0&&s.node===endpoint[4]&&!!s.bosses['0:43']===(mode==='challenge'),'Wrong chapter progress')
      if(extended){
        ok(s.bestiary.secret_9_0.kills&&s.relics.includes('深渊刻印'),'Missing keeper')
        ok([...j.area(9).zones.keys()].every(n=>s.visited['9:'+n]),'Unvisited cellar room')
      }
    }
    return {index,snap:snap(),counts,bumps,shrines:[...shrines]}
  }
}

export async function replay({dist,mode,seed,posternOnly,tape,pack,extended}){
  const {chromium}=createRequire(import.meta.url)('playwright')
  const root=resolve(fileURLToPath(dist)),source=await readFile(resolve(root,'game.js'),'utf8')
  const hook='  bindInput()\n  requestAnimationFrame(animate)',rng='crypto.getRandomValues(new Uint32Array(1))[0]||178'
  for(const token of [hook,rng])assert.equal(source.split(token).length,2,'Missing game hook '+token)
  const driver=drive.toString().replace('/* equip */',()=>pack.toString())
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-webgl','--use-gl=angle',
    '--use-angle='+(process.platform==='darwin'?'metal':'default')]})
  try{
    const page=await browser.newPage({viewport:{width:720,height:405},deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[],loads=[],counts={},bumps=[],shrines=new Set()
    let index=0,expected
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',route=>{
      const u=new URL(route.request().url()),name=decodeURIComponent(u.pathname.slice(1))||'index.html'
      const path=resolve(root,name)
      if(u.origin!=='http://localhost'||!path.startsWith(root+sep))return route.abort()
      if(name!=='game.js')return route.fulfill({path})
      const body=source.replace(rng,String(seed)).replace(hook,()=>
        '  bindInput()\n  ;('+driver+')('+JSON.stringify(tape)+','+index+','+extended+')')
      return route.fulfill({contentType:'text/javascript',body})
    })
    while(index<tape.length){
      await page.goto('http://localhost/'+(mode==='challenge'?'?mode=challenge':''),{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>window.walkStart||!document.querySelector('#retry').hidden,null,{timeout:120000})
      const start=await page.evaluate(()=>window.walkStart)
      assert.deepEqual(errors,[])
      if(expected){
        assert.deepEqual(start,expected,'Page reload changed progress')
        loads.push(start.slice(0,3))
      }else assert.deepEqual([start[0],start[1],start[4],start[6]],[0,0,1,false])
      let step
      do{
        step=await page.evaluate(()=>window.runWalk())
        assert.deepEqual(errors,[])
      }while(!step)
      assert(step.index>index)
      index=step.index
      expected=step.snap
      for(const [k,n] of Object.entries(step.counts))counts[k]=(counts[k]||0)+n
      bumps.push(...step.bumps)
      for(const room of step.shrines)shrines.add(room)
      console.error(mode,posternOnly?'534':'527',index+'/'+tape.length,expected.slice(0,3),Math.round(counts.metres)+' m')
    }
    assert.deepEqual(bumps,extended?[[0,43],[9,109]]:[[0,43]])
    if(extended)assert.deepEqual([loads.length,shrines.size,counts.ladders,counts.chests],[6,19,8,21])
    return {...counts,metres:+counts.metres.toFixed(2),bumps,loads,shrines:shrines.size}
  }finally{await browser.close()}
}
