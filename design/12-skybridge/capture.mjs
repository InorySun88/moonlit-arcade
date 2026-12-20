// Offline review only. Run from the repository root with Playwright available.
// No QA hooks, extra textures or cameras are shipped with the game.
import fs from 'node:fs'
import {views} from '../../dist/skybridge-plan.js'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const folder=name=>new URL(name,import.meta.url)
const poses=JSON.parse(fs.readFileSync(folder('cameras.json')))
const modes=['before','after','views','plan','tour','around']
const [mode='all',...args]=process.argv.slice(2)
const ids=args.length?args.map(Number):poses.map((_,i)=>i)
assert(mode==='all'||mode==='bench'||mode==='restore'||modes.includes(mode))
assert(ids.length&&ids.every(i=>poses[i]))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:[]})

// Serialized inside the game module for access to the actual map and renderer.
function photograph({id,poses,mode,bearing}){
  trip.area(1)
  const a=trip.area(6)
  if(mode==='legacy'||mode==='restore'){
    const old={x:313.87,y:309.12,z:-988,yaw:.62}
    const same=t=>a.at(player.x,player.z,player.y)===t&&a.clear(player.x,player.z,.29,0,player.y)
    if(mode==='legacy'){
      // Save in the empty east bay of the arrival gallery, before the
      // pruning bench existed. The context is local to this browser test.
      trip.begin()
      const {wind,cup,gate}=trip.map.curtain
      const point=t=>({x:t.x,y:t.h,z:t.z})
      for(const g of [wind,cup,gate]){
        if(!trip.enter(point(g.trigger),0).ok||!trip.interact().ok)throw Error('City gate')
      }
      if(!trip.travel(1,point(trip.area(1).ports[0].cell),0).ok)throw Error('Avenue')
      mount(a)
      if(!a.clear(old.x,old.z,.29,0,old.y)||!trip.travel(6,old,old.yaw).ok)throw Error('Old landing')
      trip.save(old,old.yaw)
      return trip.saved&&!trip.error
    }
    if(!trip.saved||trip.map!==a||trip.place.x!==old.x)throw Error('Save not loaded')
    $('play').click()
    if(!same(a.at(old.x,old.z,old.y))||yaw!==old.yaw)throw Error('Trapped on reload')
    const blocks=a.blocks.filter(b=>b.craft||b.sill)
    for(const {x,z,layer:y} of blocks){
      const t=a.at(x,z,y)
      reset({x,y,z,yaw:0},a)
      if(!same(t))throw Error('Blocked landing '+t.id+' / '+t.cell)
    }
    for(const t of a.tiles.values()){
      const {x,h:y,z}=t
      reset({x,y,z,yaw:.42},a)
      if(player.x!==x||player.z!==z||player.y!==a.floor(x,z,false,y)||yaw!==.42)
        throw Error('Legal landing moved '+t.id+' / '+t.cell)
    }
    return {restored:blocks.length,unchanged:a.tiles.size}
  }
  if(mode==='tour'||bearing){
    if(bearing)a.survey.views[id]=bearing
    chart.showModal()
    jump(a,a.zones.get(id))
    draw(0)
    if(!tour||view!=='walk'||currentRoom!==id||!hero.root.visible)throw Error('Tour landing '+id)
    if(bearing){
      // The same player and tour bearing on both revisions. Read back one
      // pixel to include GPU completion and deliberately exclude vsync.
      const gl=graphics.getContext('webgl2'),pixel=new Uint8Array(4),times=[]
      for(let j=-4;j<8;j++){
        const start=performance.now()
        yaw=bearing[0]+(j-3.5)*.015
        draw(1/60)
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        if(j>=0)times.push(performance.now()-start)
      }
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL '+id)
      return times
    }
    return graphics.toDataURL('image/webp',.84)
  }
  if(view!=='free')free()
  mount(a)
  if(mode==='plan')return cutaway(a,id)
  const wide=mode==='around'
  // Pose zero is the comparison, 1–4 move to the four bays, and the
  // last pose turns on one fixed point to show the distances between them.
  const [X,Y,Z,,tilt,lens]=poses[5]
  poses=wide?[null,...[0,1,2,3].map(i=>[X,Y,Z,i*Math.PI/2,tilt,lens])]:poses.slice(0,5)
  const sheet=document.createElement('canvas')
  const w=graphics.width,h=graphics.height
  sheet.width=2*w
  sheet.height=2*h
  const ctx=sheet.getContext('2d')
  for(const [i,pose] of poses.entries()){
    if((i===0)===(mode==='views'||wide))continue
    const [x,y,z,r,e,f]=pose
    camera.position.set(x,y,z)
    yaw=r;pitch=e;freeFov=f
    stamp()
    if(currentRoom!==id)throw Error('Wrong room '+currentRoom+' vs '+id)
    draw(.03)
    if(!i)return graphics.toDataURL('image/webp',.85)
    ctx.drawImage(graphics,(i-1)%2*w,Math.floor((i-1)/2)*h)
  }
  return sheet.toDataURL('image/webp',wide?.81:.85)
}

// Orthographic inspection of the same instances. Keep one storey, omit roofs
// and crop the through-going bridge ribbons at the actual room boundary.
function cutaway(a,id){
  const {h,cells}=a.zones.get(id)
  const xx=cells.map(t=>t.x),zz=cells.map(t=>t.z)
  const left=Math.min(...xx),right=Math.max(...xx),north=Math.min(...zz),south=Math.max(...zz)
  const size=Math.max(right-left,south-north)*.5+6.2
  const visible=new Map(cells.map(t=>[t.i+256*t.j,t]))
  window.section=({x,y,z})=>{
    if(y>h+.015&&y<h+.018&&((id<=4&&Math.abs(x-a.zones.get(3).x)<.01)||
      ([29,38,39,40,41].includes(id)&&Math.abs(x-a.zones.get(40).x)<.01)))return true
    if(y<h-1.1||y>h+24)return false
    const i=Math.round(x/7.6),j=Math.round(-z/7.6)-127
    const t=visible.get(i+j*256)
    return t&&(t.step?Math.abs(y-t.h)<3.56:y<h+7.67)
  }
  camera.position.set((left+right)/2,h+31,(north+south)/2)
  camera.rotation.set(-Math.PI/2,0,0,'YXZ')
  camera.projectionMatrix.makeOrthographic(-size,size,size,-size,.12,35)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  world.update(camera.position,.016,null,h)
  scene.background=new T.Color(0x0b1423)
  lights.sky.visible=false
  hero.root.visible=false
  layer.traverse(o=>{if(o.isPoints||o.name.endsWith('露珠仪')||o.name.endsWith('绞盘风箱')&&id!==15)o.visible=false})
  U.torch.value=0
  pipeline3d.render(1,h,0,1.42,false)
  const canvas=document.createElement('canvas')
  const w=canvas.width=canvas.height=graphics.width,ctx=canvas.getContext('2d')
  ctx.fillStyle='#081020'
  ctx.fillRect(0,0,w,w)
  const scale=w/(2*size)
  ctx.beginPath()
  for(const {x,z} of cells)ctx.rect((x-camera.position.x-3.8)*scale+w/2,(z-camera.position.z-3.8)*scale+w/2,7.6*scale+.15,7.6*scale+.15)
  ctx.clip()
  ctx.drawImage(graphics,0,0)
  return canvas.toDataURL('image/webp',.87)
}

async function capture(mode,bench){
  const viewport=mode==='tour'||bench==='portrait'?{width:390,height:844}:mode==='plan'?{width:960,height:960}:mode==='views'||mode==='around'?{width:640,height:400}:{width:1152,height:720}
  const page=await browser.newPage({viewport})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const root=path.resolve('dist')
  const source=file=>fs.readFileSync(path.join(root,file),'utf8')
  const files={'game.js':source('game.js').replaceAll('requestAnimationFrame(animate)','void 0')
    .replace('function jump(area',cutaway.toString()+';window.visit='+photograph.toString()+';function jump(area')}
  const district=['skybridge','skybridge-plan','skybridge-furnish','skybridge-gardens','skybridge-masonry']
  if(mode==='before'||mode==='restore')for(const name of district){
    files[name+'.js']=execFileSync('git',['show','2c20a80:dist/'+name+'.js'],{encoding:'utf8'})
  }
  if(mode==='plan')files['castle.js']=source('castle.js')
    .replace('if((cell.x-pos.x)**2','if(!window.section&&(cell.x-pos.x)**2')
    .replace('const d2=(part.x-pos.x)','if(window.section&&!window.section(part))continue;const d2=window.section?0:(part.x-pos.x)')
  assert(files['game.js'].includes('window.visit='),'Missing tour hook')
  if(mode==='plan')assert.equal(files['castle.js'].split('window.section').length,5,'Missing cutaway hook')
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    const name=url.pathname.slice(1)||'index.html',file=path.resolve(root,name)
    if(url.origin!=='http://127.0.0.1'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort()
    if(Object.hasOwn(files,name))return route.fulfill({body:files[name],contentType:'application/javascript'})
    return route.fulfill({path:file})
  })
  await page.goto('http://127.0.0.1/',{timeout:120000})
  await page.waitForFunction(()=>window.visit!=null,null,{timeout:120000})
  console.log(mode,await page.evaluate(()=>{
    const gl=document.getElementById('game').getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  }))
  if(mode==='restore'){
    assert(await page.evaluate(()=>window.visit({mode:'legacy'})))
    for(const name of district)delete files[name+'.js']
    await page.reload({timeout:120000})
    await page.waitForFunction(()=>window.visit!=null,null,{timeout:120000})
    const result=await page.evaluate(()=>window.visit({mode:'restore'}))
    assert.deepEqual(result,{restored:4013,unchanged:10806})
    assert.deepEqual(errors,[])
    console.log(result)
    return page.close()
  }
  const times=[]
  if(!bench)fs.mkdirSync(folder(mode),{recursive:true})
  for(const id of ids){
    const url=await page.evaluate(p=>window.visit(p),{id,mode,poses:poses[id],bearing:bench&&views[id]})
    assert.deepEqual(errors,[])
    if(bench){times.push(...url);continue}
    assert(url.startsWith('data:image/webp;base64,'))
    fs.writeFileSync(folder(mode+'/'+id+'.webp'),Buffer.from(url.split(',')[1],'base64'))
  }
  if(mode==='tour'||bench)assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('eclipse.moonlit.rpg.v3')).length),0)
  await page.close()
  if(bench){
    times.sort((a,b)=>a-b)
    const percentile=p=>times[Math.ceil(p*times.length)-1].toFixed(2)
    console.log(mode,viewport,times.length,'frames, ms p50',percentile(.5),'p95',percentile(.95))
  }else console.log(mode,ids.length,'rooms')
}
try{
  if(mode==='bench')for(const size of ['portrait','landscape']){
    for(const next of ['before','after'])await capture(next,size)
  }else for(const next of mode==='all'?modes:[mode])await capture(next)
}finally{await browser.close()}
