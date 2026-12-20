// Run at the repository root. PLAYWRIGHT can point to an existing installation.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {sites} from '../../dist/clock-plan.js'

const {chromium}=await import(process.env.PLAYWRIGHT||'playwright')
const [mode='all',...args]=process.argv.slice(2)
const baseline='20a0cbb983c496d8db37960c6ee2a734ac3b31e1'
const root=resolve('dist'),out=new URL('views/',import.meta.url)
const rooms=args.length?args.map(Number):sites.map(({id})=>id)
const cuts=['north','east','south','west']
assert(rooms.every(id=>sites[id]))
assert(['all','before','after','hall','top','walls','tour','portrait','rewards','perf',...cuts].includes(mode))
mkdirSync(out,{recursive:true})

// Local offsets in metres from the landing. The same camera is used on both revisions.
const shots=JSON.parse(readFileSync(new URL('shots.json',import.meta.url)))
assert.equal(shots.length,sites.length)
const survey=`
  window.visit=async()=>{
    if(typeof readPainter==='function')await readPainter(7)
    const started=performance.now()
    mount(trip.area(7))
    window.mountMs=performance.now()-started
    view='free'
    return renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  }
  window.take=([id,shot,args])=>{
    const t=map.zones.get(id)
    let [x,y,z,a,b,c,fov]=args
    window.over=window.section=0
    player.set(t.x,t.h,t.z)
    if(shot==='top'){
      const cells=t.cells.filter(c=>!c.step)
      const xs=cells.map(c=>c.x),zs=cells.map(c=>c.z)
      const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
      x=(x0+x1)/2-t.x;z=(z0+z1)/2-t.z;y=6.51
      window.over=Math.max((x1-x0+10.7)/camera.aspect,z1-z0+10.7)/2
      const ids=new Set(cells.map(c=>c.i+256*c.j))
      window.visible=(x,z,y)=>{
        // Long stair stringers on the storey below can end under another room.
        if(y<t.h-1.34)return false
        for(const dx of [-.44,.44])for(const dz of [-.44,.44])
          if(ids.has(Math.round((x+dx)/7.6)-50-256*(124+Math.round((z+dz)/7.6))))return true
        return false
      }
      yaw=0;pitch=-Math.PI/2
    }else{
      const n=['north','east','south','west'].indexOf(shot)
      if(n>=0){
        const dx=[0,1,0,-1][n],dz=[-1,0,1,0][n]
        const station=stations(map,t).find(p=>p.dx===dx&&p.dz===dz)
        const e=station?.e
        if(e){
          const high=e.open==='sky'?11.51:({water:10.5,nave:16.45,crown:16.35,escapement:14.27})[t.kind]||12.86
          window.section=high/2
          window.inside=(x,y,z)=>{
            const d=(e.x-x)*dx+(e.z-z)*dz
            return d>=-.315&&d<3.31&&y>t.h-1&&y<t.h+26
          }
          // At a corner include the adjacent bay instead of empty sky.
          const sameRow=new Set(t.cells.filter(p=>!p.step).map(p=>p.i+256*p.j))
          const offset=-dz-256*dx,tile=station.t.i+256*station.t.j
          const edge=k=>sameRow.has(k)&&!sameRow.has(k+dx-256*dz)
          const shift=(Number(edge(tile+offset))-Number(edge(tile-offset)))*Math.min(3.8,(high*camera.aspect-7.6)*.28)
          a=e.x-t.x-shift*dz;c=e.z-t.z+shift*dx
          x=a-dx*6.93;z=c-dz*6.93;y=b=high*.47;fov=55
        }else{
          x=-dx*2;z=-dz*2;y=2.8;a=dx*16;c=dz*16;b=3.09;fov=66
          if(id===1&&n===0||id===5&&n===0)b=6.3
          if(id===105&&n===3){a=-16;b=9;c=-5}
        }
      }
      yaw=Math.atan2(a-x,z-c);pitch=Math.atan2(b-y,Math.hypot(x-a,z-c))
    }
    freeFov=fov
    camera.position.set(t.x+x,t.h+y,t.z+z)
    draw(0)
    return graphics.toDataURL('image/webp',shot==='hall'||shot==='top'?.88:.8).split(',')[1]
  }
  window.profile=async(ids)=>{
    const gl=renderer.getContext(),pixel=new Uint8Array(4),cpu=[],sync=[]
    for(const id of [...ids.slice(0,12),...ids,...ids]){
      const t=map.zones.get(id)
      player.set(t.x,t.h,t.z)
      yaw=(id%4)*Math.PI*.5;pitch=.055
      camera.position.set(t.x,t.h+1.68,t.z)
      freeFov=48
      await new Promise(requestAnimationFrame)
      const start=performance.now()
      draw(.016)
      cpu.push(performance.now()-start)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      sync.push(performance.now()-start)
    }
    const stats=values=>{
      const samples=values.slice(-ids.length*2).sort((a,b)=>a-b)
      return [.5,.95,.99].map(p=>+samples[Math.floor(p*samples.length)].toFixed(2))
    }
    return {mountMs:window.mountMs,frames:ids.length*2,submitMs:stats(cpu),readbackMs:stats(sync)}
  }
  window.startRewards=()=>{
    view='walk'
    const positions=map.blocks.filter(b=>b.angle!=null)
    for(const b of positions){
      const t=map.at(b.x,b.z,b.layer)
      if(!t||t.step||map.clear(b.x,b.z,.29,0,b.layer))throw Error('Footprint '+[b.x,b.z,b.fixture])
      reset({x:b.x,y:b.layer,z:b.z,yaw:.413},map)
      if(player.x!==t.x||player.z!==t.z||yaw!==.413)throw Error('Blocked save '+t.id)
      const pos={x:t.x+.013,y:t.h,z:t.z-.017,yaw:-.37}
      reset(pos,map)
      if(player.x!==pos.x||player.z!==pos.z||yaw!==pos.yaw)throw Error('Clear save '+t.id)
    }
    const {wind,cup,gate}=trip.map.curtain
    trip.begin()
    for(const g of [wind,cup,gate])if(!trip.enter(g.trigger,0)?.ok||!trip.interact()?.ok)throw Error(g.name)
    if(!trip.travel(1,trip.area(1).ports[0].cell,0).ok)throw Error('Avenue')
    distance.value=1.54
    const rewards=[...map.tiles.values()].filter(t=>t.clockStand).map(t=>[t.id,t.cell,t===t.zone.center])
    return {rewards,tested:positions.length}
  }
  window.reward=([id,cell,phase])=>{
    const t=map.zones.get(id).cells.find(t=>t.cell===cell)
    if(phase==='reward'){
      const s=t.clockStand
      const pos={x:s.x+2.71*Math.sin(s.yaw),y:t.h,z:s.z+2.71*Math.cos(s.yaw),yaw:-s.yaw-.46}
      if(map.at(pos.x,pos.z,t.h)!==t||!map.clear(pos.x,pos.z,.29,0,t.h))throw Error('Approach '+[id,cell])
      if(!trip.travel(7,pos,pos.yaw).ok||trip.prompt()!=='开启宝箱')throw Error('Missing reward '+[id,cell])
      reset(pos)
      pitch=-.09
      for(let i=0;i<5;i++)draw(.04)
    }else if(phase==='open'){
      for(let i=0;i<2&&trip.prompt()==='开启宝箱';i++)if(!trip.interact().ok)throw Error('Claim '+[id,cell])
      if(trip.prompt()==='开启宝箱')throw Error('Unclaimed '+[id,cell])
      for(let i=0;i<13;i++)draw(.05)
    }else for(let i=0;i<31;i++)draw(.065)
    if(camera.projectionMatrix.elements[15]!==0||view!=='walk')throw Error('Expected walk perspective')
    return graphics.toDataURL('image/webp',.89).split(',')[1]
  }
  function animate(now){return;
`
const projection=`
  if(window.over||window.section){
    const y=window.over||window.section,x=y*camera.aspect
    camera.projectionMatrix.makeOrthographic(-x,x,y,-y,.1,window.over?7.85:camera.far)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  lights.sky.visible=!window.over
  world.update(pos,dt,camera,height)
  if(window.over||window.section)for(const mesh of layer.children){
    if(mesh.visible&&mesh.isInstancedMesh&&mesh.name.startsWith('Outer Wall · ')&&mesh.count===1){
      const e=mesh.instanceMatrix.array
      if(window.over?!window.visible(e[12],e[14],e[13]):!window.inside(e[12],e[13],e[14]))mesh.visible=false
    }
  }
`
function patch(path,text,edits){
  for(const [from,to] of edits){
    assert(text.includes(from),'Capture hook changed '+from)
    text=text.replace(from,to)
  }
  return text
}

async function capture(browser,pass){
  const mobile=pass==='portrait',tour=mobile||pass==='tour'
  const page=await browser.newPage(mobile?{viewport:{width:360,height:800},isMobile:true,hasTouch:true}:{viewport:{width:1152,height:720}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
    const path=resolve(root,file)
    if(url.origin!=='http://clock.test'||!path.startsWith(root+'/'))return route.abort()
    const js=body=>route.fulfill({body,contentType:'text/javascript'})
    if(tour)return route.fulfill({path})
    const source=pass==='before'&&/^(clock(-masonry|-furnish|-plan)?|game|field|castle)[.]js$/.test(file)?
      execFileSync('git',['show',baseline+':dist/'+file],{encoding:'utf8'}):null
    if(file==='castle.js'&&mode!=='perf')return js(patch(path,source??readFileSync(path,'utf8'),[
      ['if((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2)continue','if(!window.over&&(cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2)continue'],
      ['if(d2>part.range2)continue','if(window.over?!window.visible(part.x,part.z,part.y):window.section?!window.inside(part.x,part.y,part.z):d2>part.range2)continue'],
      ['part.full.far&&d2>part.lod2','!window.over&&part.full.far&&d2>part.lod2']
    ]))
    if(file==='game.js')return js("import {stations} from './clock-details.js'\n"+patch(path,source??readFileSync(path,'utf8'),[
      ["const height=view==='free'?","const height=window.over||window.section?player.y:view==='free'?"],
      ['world.update(pos,dt,camera,height)',projection],
      ['function animate(now){',survey]
    ]))
    return source?js(source):route.fulfill({path})
  })
  await page.goto(tour?'http://clock.test/?map=11':'http://clock.test/',{timeout:180000})
  if(tour)await page.locator('#survey button').first().click()
  else{
    await page.waitForFunction(()=>!!window.visit,null,{timeout:90000})
    console.log(pass,await page.evaluate(()=>window.visit()))
  }
  if(mode==='perf'){
    console.log(pass,JSON.stringify(await page.evaluate(ids=>window.profile(ids),rooms)))
  }else if(pass==='rewards'){
    const {rewards,tested}=await page.evaluate(()=>window.startRewards())
    assert.equal(tested,1766)
    assert.equal(rewards.length,14)
    console.log('Blocked and clear saves checked',tested)
    for(const [id,cell,primary] of rewards){
      if(!rooms.includes(id))continue
      const tag=String(id).padStart(3,'0')+(primary?'':'-'+cell)
      for(const phase of ['reward','open','looted']){
        const data=await page.evaluate(a=>window.reward(a),[id,cell,phase])
        const frame=Buffer.from(data,'base64')
        assert(frame.length>10000,'Blank reward '+[tag,phase])
        writeFileSync(new URL(tag+'-'+phase+'.webp',out),frame)
      }
      console.log('reward',tag,sites[id].name,cell)
    }
  }else for(const id of rooms){
    const tag=String(id).padStart(3,'0')
    if(tour){
      if(id!==rooms[0])await page.keyboard.press('m')
      const {name,b}=sites[id]
      await page.locator('#floors [data-level="'+(1-b)+'"]').press('Enter')
      await page.locator('#rooms button[data-room="'+id+'"]').press('Enter')
      await page.locator('#chart').waitFor({state:'hidden'})
      await page.waitForFunction(name=>document.getElementById('room').textContent.startsWith(name),name)
      // Let the game's entrance notice and camera settle without hiding the HUD.
      await page.waitForFunction(()=>getComputedStyle(document.getElementById('toast')).opacity==='0'&&
        !document.getElementById('toast').classList.contains('show'))
      const frame=await page.screenshot({type:'jpeg',quality:81})
      assert(frame.length>10000,'Empty '+tag)
      writeFileSync(new URL(tag+'-'+pass+'.jpg',out),frame)
    }else{
      const tags=pass==='after'?['hall','top',...cuts]:pass==='walls'?cuts:[pass]
      for(const shot of tags){
        const data=await page.evaluate(a=>window.take(a),[id,shot==='before'?'hall':shot,shots[id]])
        const frame=Buffer.from(data,'base64')
        assert(frame.length>3200&&frame.toString('ascii',8,12)==='WEBP','Empty '+[tag,shot])
        writeFileSync(new URL(tag+'-'+shot+'.webp',out),frame)
      }
    }
    assert(!errors.length,errors.join('\n'))
    console.log(pass,tag,sites[id].name)
  }
  if(tour)assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('eclipse.moonlit.rpg.v'))),[])
  assert(!errors.length,errors.join('\n'))
  await page.close()
}
const browser=await chromium.launch({chromiumSandbox:true,args:['--use-angle=metal','--enable-gpu']})
try{
  for(const pass of mode==='all'?['before','after','tour','portrait','rewards']:mode==='perf'?['before','after']:[mode])await capture(browser,pass)
}finally{await browser.close()}
