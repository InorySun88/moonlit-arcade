// From the repository root, use a local Playwright installation. No server
// or production endpoints. Each output is written as soon as it is ready.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {sites} from '../../dist/chapel-plan.js'

const {chromium}=await import(process.env.PLAYWRIGHT||'playwright')
const [mode='both',...rooms]=process.argv.slice(2)
const dist=resolve(process.env.CHAPEL_DIST||'dist')
const baseline='052556ffd2425b4c40a430ac89f4a8eb370caf4a'
const shots=JSON.parse(readFileSync(new URL('shots.json',import.meta.url)))
const plans=shots.filter(([id])=>!rooms.length||rooms.includes(String(id)))
assert(['both','before','after','cuts','rewards','tour'].includes(mode))
assert(rooms.every(id=>plans.some(([n])=>String(n)===id)),'Unknown room')

const survey=`
  window.visit=()=>mount(trip.area(2))
  window.loaded=()=>['masters','bronze','glass','standards'].every(name=>layer.children.some(o=>o.material?.name===name&&o.material.uniforms?.pattern?.value?.image?.width>1))
  window.take=([id,shot,x,y,z,a,b,c,fov=55])=>{
    const t=map.zones.get(id)
    view='free'; freeFov=fov
    window.over=window.section=null
    player.set(t.x,t.h,t.z)
    camera.position.set(t.x+x,t.h+y,t.z+z)
    yaw=Math.atan2(a-x,z-c)
    pitch=Math.atan2(b-y,Math.hypot(x-a,z-c))
    if(shot.startsWith('cut-')){
      window.section=a/(2*camera.aspect)
      yaw=['north','east','south','west'].indexOf(shot.slice(4))*Math.PI/2
      pitch=0
    }else if(shot==='top'){
      const cells=t.cells.filter(c=>!c.step)
      const xs=cells.map(c=>c.x),zs=cells.map(c=>c.z)
      const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
      camera.position.set((x0+x1)/2,t.h+7.36,(z0+z1)/2)
      window.over=Math.max((x1-x0+10.6)/(2*camera.aspect),(z1-z0+10.6)/2)
      const ids=new Set(cells.map(c=>c.i+256*c.j))
      window.visible=(x,z)=>{
        for(const dx of [-.44,.44])for(const dz of [-.44,.44])
          if(ids.has(Math.round((x+dx)/7.6)-256*(43+Math.round((z+dz)/7.6))))return true
        return false
      }
      yaw=0;pitch=-Math.PI/2
    }
    draw(0)
    return graphics.toDataURL('image/jpeg',.826).split(',')[1]
  }
  // In free view the game deliberately hides quest rewards. Enter the city
  // through its three devices, then use the normal travel and walk modes.
  window.startRewards=()=>{
    window.over=window.section=null
    const {wind,cup,gate}=trip.map.curtain
    trip.begin()
    for(const g of [wind,cup,gate]){
      if(!trip.enter(g.trigger,0).ok||!trip.interact().ok)throw Error(g.name)
    }
    if(!trip.travel(1,trip.area(1).ports[0].cell,0).ok)throw Error('Avenue')
    view='walk'
    distance.value=1.35
  }
  window.reward=(id,phase)=>{
    const t=map.zones.get(id).center
    if(phase==='reward'){
      const pos={x:t.x*.2+t.chapelStand.x*.8,y:t.h,z:t.z-.38}
      const yaw=Math.atan2(t.chapelStand.x-pos.x,pos.z-t.chapelStand.z)-.497
      if(map.at(pos.x,pos.z,t.h)!==t||!map.clear(pos.x,pos.z,.29,0,t.h))throw Error('Approach '+id)
      if(!trip.travel(2,pos,yaw).ok||trip.prompt()!=='开启宝箱')throw Error('Reward '+id)
      // A pre-renovation save on the stand must recover within the original
      // cell. An unobstructed approach must retain its exact coordinates.
      reset({...t.chapelStand,y:t.h,yaw})
      if(player.x!==t.x||player.z!==t.z)throw Error('Blocked save '+id)
      reset({...pos,yaw})
      if(player.x!==pos.x||player.z!==pos.z)throw Error('Displaced save '+id)
      pitch=-.09
      for(let i=0;i<4;i++)draw(.04)
    }else if(phase==='open'){
      for(let n=0;n<2&&trip.prompt()==='开启宝箱';n++)if(!trip.interact().ok)throw Error('Claim '+id)
      if(trip.prompt()==='开启宝箱')throw Error('Unclaimed '+id)
      for(let i=0;i<13;i++)draw(.05)
    }else for(let i=0;i<24;i++)draw(.065)
    if(camera.projectionMatrix.elements[15]!==0)throw Error('Expected walk perspective')
    return graphics.toDataURL('image/jpeg',.85).split(',')[1]
  }
  function animate(now){return;
`

// Face the main wall bays straight on. For plans include the room's distant
// bays, clip above 7.36 m and below the paving. The well wheel and zodiac
// use their own animated meshes, outside the static instance batches.
const update=`
  if(window.over||window.section){
    const y=window.over||window.section,x=y*camera.aspect
    camera.projectionMatrix.makeOrthographic(-x,x,y,-y,.1,window.over?9:camera.far)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  world.update(pos,dt,camera,height)
  if(window.over)for(const object of layer.children){
    if(object.visible&&object.isInstancedMesh&&object.count===1&&object.name.startsWith('Outer Wall · ')){
      const e=object.instanceMatrix.array
      if(!window.visible(e[12],e[14]))object.visible=false
    }
  }
`
function instrument(source,changes){
  for(const [before,after] of changes){
    assert(source.includes(before),'Game entry changed at '+before)
    source=source.replace(before,after)
  }
  return source
}
async function capture(browser,before,tour=false){
  const page=await browser.newPage({viewport:{width:1152,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.origin!=='http://chapel.test'||url.pathname.includes('..'))return route.abort()
    const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
    const path=resolve(dist,file)
    if(!path.startsWith(dist+'/'))return route.abort()
    const send=body=>route.fulfill({body,contentType:'text/javascript'})
    if(tour)return route.fulfill({path})
    if(before&&/^(castle|field|chapel[-a-z]*)[.]js$/.test(file)){
      return send(execFileSync('git',['show',baseline+':dist/'+file]))
    }
    if(file==='castle.js')return send(instrument(readFileSync(path,'utf8'),[
      ['if((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2)continue','if(!window.over&&((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2))continue'],
      ['if(d2>part.range2)continue','if(window.over?!window.visible(part.x,part.z):d2>part.range2)continue'],
      ['part.far&&d2>part.lod2','!window.over&&part.far&&d2>part.lod2']
    ]))
    if(file==='game.js')return send(instrument(readFileSync(path,'utf8'),[
      ["const height=view==='free'?","const height=window.over||window.section?player.y:view==='free'?"],
      ['world.update(pos,dt,camera,height)',update],
      ['function animate(now){',survey]
    ]))
    await route.fulfill({path})
  })
  // Unmodified game, including the player and HUD. Use the atlas buttons,
  // normal landing camera and keyboard navigation in a fresh local session.
  if(tour){
    page.setDefaultTimeout(30000)
    const ready=page.waitForResponse(res=>res.url().endsWith('chapel-standards.jpg'))
    await page.goto('http://chapel.test/?map=04',{timeout:180000})
    await page.locator('#survey button').first().click()
    let initial=true
    for(const id of new Set(plans.map(p=>p[0]))){
      const {name,b}=sites[id]
      if(!initial)await page.keyboard.press('m')
      await page.locator('#floors [data-level="'+(1-b)+'"]').press('Enter')
      await page.locator('#rooms button[data-room="'+id+'"]').press('Enter')
      await page.locator('#chart').waitFor({state:'hidden'})
      await page.waitForFunction(name=>document.getElementById('room').textContent.startsWith(name),name)
      if(initial){await ready;initial=false}
      await page.waitForTimeout(300)
      const out=new URL('views/'+id+'-tour.jpg',import.meta.url)
      const frame=await page.screenshot({type:'jpeg',quality:83})
      assert.equal(errors.length,0,errors.join('\n'))
      assert(frame.length>10000,'Empty tour frame '+id)
      writeFileSync(out,frame)
      console.log('tour',id,name)
    }
    return page.close()
  }
  await page.goto('http://chapel.test/',{timeout:180000})
  await page.waitForFunction(()=>!!window.visit,null,{timeout:90000})
  await page.evaluate(()=>window.visit())
  if(!before)await page.waitForFunction(()=>window.loaded(),null,{timeout:30000})
  function save(id,tag,data){
    const out=new URL('views/'+id+'-'+tag+'.jpg',import.meta.url)
    const frame=Buffer.from(data,'base64')
    assert(frame.length>10000&&frame.readUInt16BE(0)===0xffd8,'Invalid frame '+out.href)
    assert.equal(errors.length,0,errors.join('\n'))
    writeFileSync(out,frame)
  }
  if(mode!=='rewards')for(const args of plans){
    const [id,tag]=args
    if(before&&tag!=='hall'||mode==='cuts'&&!tag.startsWith('cut-'))continue
    save(id,before?'before':tag,await page.evaluate(a=>window.take(a),args))
    if(tag==='cut-west'||before){
      console.log(before?'before':'after',id)
      if(id%6===5)await new Promise(done=>setTimeout(done,360))
    }
  }
  if(!before&&mode!=='cuts'){
    const targets=[4,14,48,53,59,65].filter(id=>plans.some(([n])=>n===id))
    if(targets.length)await page.evaluate(()=>window.startRewards())
    for(const id of targets)for(const phase of ['reward','open','looted']){
      save(id,phase,await page.evaluate(([id,phase])=>window.reward(id,phase),[id,phase]))
    }
  }
  await page.close()
}
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']})
try{
  if(mode==='before'||mode==='both')await capture(browser,true)
  if(mode!=='before'&&mode!=='tour')await capture(browser,false)
  if(mode==='both'||mode==='tour')await capture(browser,false,true)
}finally{await browser.close()}
