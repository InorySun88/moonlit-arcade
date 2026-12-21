// Local photography. Room sheets use an unsaved observer camera only.
// Reward plates restore the exact approach saves from check-chapel-walk.mjs.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {slot} from '../../dist/save-slots.js'
import {sites} from '../../dist/chapel-plan.js'

const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright')
const [mode='rooms',...rooms]=process.argv.slice(2)
const dist=resolve('dist'),out=new URL('current/',import.meta.url)
const shots=JSON.parse(readFileSync(new URL('shots.json',import.meta.url)))
const selected=sites.filter(({id})=>!rooms.length||rooms.includes(String(id)))
assert(['rooms','rewards'].includes(mode))
assert(rooms.every(id=>selected.some(s=>String(s.id)===id)),'Unknown room')
mkdirSync(out,{recursive:true})

const survey=`
  window.visit=async live=>{
    await readPainter(2)
    if(live){enter();entrance=null}
    else mount(trip.area(2))
    if(map.area.id!==2)throw Error('Missing chapel')
    draw(0)
  }
  window.loaded=()=>['masters','bronze','glass','standards'].every(name=>layer.children.some(o=>o.material?.name===name&&o.material.uniforms?.pattern?.value?.image?.width>1))
  const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d',{alpha:false})
  const w=640,h=400
  function paste(x,y,span=1){
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(graphics,w*x,h*y,w*span,h*span)
  }
  const encode=()=>sheet.toDataURL('image/webp',.74).split(',')[1]
  const clipped=[]
  function take([id,shot,x,y,z,a,b,c,fov=55]){
    tour=null
    const t=map.zones.get(id)
    view='free'; freeFov=fov
    window.outlook=shot==='vista'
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
    // The mechanism renderer caches visibility until the next range change.
    for(const object of clipped)object.visible=true
    clipped.length=0
  }
  window.record=shots=>{
    const id=shots[0][0],zone=map.zones.get(id)
    sheet.width=w*4;sheet.height=h*4
    time=14
    for(const p of shots){
      const tag=p[1]
      if(tag==='vista')continue
      take(p)
      if(tag==='hall')paste(0,0,2)
      else if(tag==='overview')paste(2,0)
      else if(tag==='detail')paste(3,0)
      else if(tag==='top')paste(2,1)
      else paste(['north','east','south','west'].indexOf(tag.split('-').pop()),tag.startsWith('cut-')?3:2)
    }
    window.over=window.section=window.outlook=null
    const cell=map.ports.find(p=>p.room===id)?.cell||zone.center
    const [rot,tilt]=map.survey.views[id]
    tour={title:true}
    reset({x:cell.x,y:cell.h,z:cell.z,yaw:rot},map)
    setView('walk')
    pitch=tilt
    draw(0)
    paste(3,1)
    const plate=encode(),vista=shots.find(s=>s[1]==='vista')
    if(!vista)return {plate}
    sheet.width=w*2;sheet.height=h*2
    take(vista)
    paste(0,0,2)
    return {plate,vista:encode()}
  }
  window.reward=id=>{
    const t=map.zones.get(id).center,end=t.chapelStand
    if(map.at(player.x,player.z,player.y)!==t||trip.prompt()!=='开启宝箱')throw Error('Approach '+id)
    sheet.width=w*3;sheet.height=h
    yaw=Math.atan2(end.x-player.x,player.z-end.z)-.29
    heading=Math.PI-yaw
    pitch=-.07
    setDistance(2.3,false)
    for(let i=0;i<4;i++)draw(.04)
    paste(0,0)
    for(let n=0;n<2&&trip.prompt()==='开启宝箱';n++)if(!trip.interact().ok)throw Error('Claim '+id)
    if(trip.prompt()==='开启宝箱')throw Error('Unclaimed '+id)
    for(let i=0;i<13;i++)draw(.05)
    paste(1,0)
    for(let i=0;i<24;i++)draw(.065)
    paste(2,0)
    return encode()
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
      if(!window.visible(e[12],e[14])){clipped.push(object);object.visible=false}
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
async function capture(browser,save){
  const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1})
  if(save)await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[slot,save])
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
    if(file==='castle.js')return send(instrument(readFileSync(path,'utf8'),[
      ['if((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2)continue','if(!window.over&&((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2))continue'],
      ['if(d2>part.range2)continue','if(window.over?!window.visible(part.x,part.z):d2>part.range2)continue'],
      ['part.full.far&&d2>part.lod2','!window.over&&part.full.far&&d2>part.lod2']
    ]))
    if(file==='game.js')return send(instrument(readFileSync(path,'utf8'),[
      ["const height=view==='free'?","const height=window.over||window.outlook||window.section?player.y:view==='free'?"],
      ['world.update(pos,dt,camera,height)',update],
      ['function animate(now){',survey]
    ]))
    await route.fulfill({path})
  })
  await page.goto('http://chapel.test/',{timeout:180000})
  await page.waitForFunction(()=>!!window.visit,null,{timeout:90000})
  await page.evaluate(live=>window.visit(live),!!save)
  await page.waitForFunction(()=>window.loaded(),null,{timeout:30000})
  function write(tag,data){
    const frame=Buffer.from(data,'base64')
    assert(frame.length>10000&&frame.toString('ascii',8,12)==='WEBP','Invalid frame '+tag)
    assert.equal(errors.length,0,errors.join('\n'))
    writeFileSync(new URL(tag+'.webp',out),frame)
  }
  if(save){
    const id=JSON.parse(save).state.node
    write(id+'-reward',await page.evaluate(id=>window.reward(id),id))
    console.log('reward',id)
  }else for(const {id} of selected){
    const {plate,vista}=await page.evaluate(args=>window.record(args),shots.filter(p=>p[0]===id))
    write(id,plate)
    if(vista)write(id+'-vista',vista)
    console.log('room',id)
  }
  await page.close()
}
const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu']})
try{
  if(mode==='rooms')await capture(browser)
  else for(const {id} of selected){
    const file=resolve(process.env.CHAPEL_PROOF||'.qa/proof','chest-'+id+'.json')
    if(!existsSync(file))continue
    const save=readFileSync(file,'utf8')
    assert.equal(JSON.parse(save).state.node,id)
    await capture(browser,save)
  }
}finally{await browser.close()}
