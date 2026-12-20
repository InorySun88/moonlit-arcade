// Optional local evidence capture. Use an installed Playwright and Chromium.
// All capture hooks are applied to in-memory copies of the game scripts.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve,sep} from 'node:path'
const here=fileURLToPath(new URL('.',import.meta.url))
const root=resolve(here,'../../dist')
const {chromium}=createRequire(import.meta.url)('playwright')
const poses=JSON.parse(fs.readFileSync(here+'index.html','utf8').match(/^const poses=(.*)$/m)[1])
const requested=process.argv.slice(2).map(Number),ids=requested.length?requested:poses.map((_,i)=>i)
assert(ids.every(i=>Number.isInteger(i)&&i>=0&&i<109))
const dir=here+'field/'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']:['--enable-webgl']})

// Keep the renderer, area builder, avatar, collision index and camera boom
// intact. All resources come from disk. Each run has fresh, isolated storage.
const capture=`
  mount(trip.area(3))
  setView('free')
  const gl=renderer.getContext()
  window.gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)
  window.restoreCheck=()=>{
    let blocked=0,valid=0
    for(const b of map.blocks)if(b.fixture){
      const cell=map.at(b.x,b.z,b.layer)
      const x=b.x+.04*(cell.x-b.x),z=b.z+.04*(cell.z-b.z)
      if(map.clear(x,z,.29,0,b.layer))throw Error('Unindexed model '+cell.id)
      reset({x,y:b.layer,z,yaw:.41},map)
      if(player.x!==cell.x||player.z!==cell.z||player.y!==cell.h||yaw!==.41)throw Error('Trapped at '+cell.id)
      blocked++
      reset({x:cell.x+.61,y:cell.h,z:cell.z,yaw:-.41},map)
      if(player.x!==cell.x+.61||player.z!==cell.z||yaw!==-.41)throw Error('Moved a valid save '+cell.id)
      valid++
    }
    return {blocked,valid}
  }
  const shot=document.createElement('canvas'),ctx=shot.getContext('2d')
  ctx.imageSmoothingQuality='high'
  function focus(id,x,z,angle,look,y){
    const t=map.zones.get(id).center
    const px=t.x+x,pz=t.z+z
    if(map.at(px,pz,t.h)?.id!==id||!map.clear(px,pz,.17,y,t.h))throw Error('Camera intersects '+[id,x,z,y])
    camera.position.set(px,t.h+y,pz)
    yaw=angle;pitch=look;freeFov=61
    draw(0)
    if(currentRoom!==id)throw Error('Wrong layer '+[id,currentRoom])
  }
  window.roomShot=(id,pose,old)=>{
    focus(id,...pose)
    if(!old)return graphics.toDataURL('image/webp',.84)
    shot.width=840;shot.height=504
    ctx.drawImage(graphics,0,0,840,504)
    return shot.toDataURL('image/webp',.75)
  }
  window.compass=id=>{
    const t=map.zones.get(id).center
    shot.width=1280;shot.height=768
    for(let i=0;i<4;i++){
      const a=i*PI/2
      let back=0
      for(let j=1;j<=30;j++){
        const u=t.x-j*.5*sin(a),v=t.z+j*.5*cos(a),s=map.at(u,v,t.h)
        if(s?.id!==id||s.step||!map.clear(u,v,.6,0,t.h))break
        back=j/2
      }
      back=Math.max(0,back-.42)
      focus(id,-back*sin(a),back*cos(a),a,back<6?.125:.029,back<6?2.08:3.96)
      ctx.drawImage(graphics,i%2*640,Math.floor(i/2)*384,640,384)
    }
    const walls=shot.toDataURL('image/webp',.78)
    const s=t.zone.cells.find(c=>c.step)?.step
    if(!s)return [walls]
    shot.height=384
    for(let i=0;i<2;i++){
      const k=i?.828:.128,d=s.length*(k-1),w=i?.91:-.54
      const x=s.x+s.dx*d+s.dz*w,z=s.z+s.dz*d-s.dx*w,h=s.base+k*(s.h-s.base)
      if(map.at(x,z,h)?.id!==id||!map.clear(x,z,.29,0,h))throw Error('Stair view '+id)
      camera.position.set(x,h+1.9,z)
      yaw=Math.atan2(s.dx,-s.dz)+(i?PI+.065:.043)
      pitch=i?-.488:.502
      draw(0)
      if(currentRoom!==id)throw Error('Stair level '+id)
      ctx.drawImage(graphics,i*640,0,640,384)
    }
    return [walls,shot.toDataURL('image/webp',.8)]
  }
  window.follow=id=>{
    tour={title:true}
    const cell=map.ports.find(p=>p.room===id)?.cell||map.zones.get(id).center
    reset({x:cell.x,z:cell.z,y:cell.h,yaw:map.survey.views[id][0]},map)
    setView('walk')
    draw(0)
    if(currentRoom!==id||localStorage.getItem(slot))throw Error('Tour '+id)
    return graphics.toDataURL('image/webp',.78)
  }
  // These orthographic cuts run last, after the gameplay photos.
  window.section=id=>{
    const zone=map.zones.get(id),tiles=zone.cells.filter(t=>!t.step)
    const h=zone.h,H=window.ceiling(zone.center)||16
    hero.root.visible=lights.sky.visible=false
    U.torch.value=U.wet.value=0
    U.cutaway.value.set(0,0,0)
    function drawSection(x,y,z,a,b,width,height,far,keep){
      window.sectionClip=keep
      camera.position.set(x,y,z)
      camera.rotation.set(b,-a,0,'YXZ')
      camera.near=.025;camera.far=far
      camera.projectionMatrix.makeOrthographic(-width/2,width/2,height/2,-height/2,camera.near,far)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      camera.updateMatrixWorld()
      world.update(camera.position,0,camera,h)
      U.limit.value=h-.17
      pipeline3d.render(0,h,0,1.22,false)
    }
    const xs=tiles.map(t=>t.x),zs=tiles.map(t=>t.z)
    const x=(max(...xs)+min(...xs))/2,z=(max(...zs)+min(...zs))/2
    const side=max(max(...xs)-min(...xs),max(...zs)-min(...zs))+9.3,scale=1024/side
    drawSection(x,h+4.72,z,0,-PI/2,side,side,5.44,()=>true)
    shot.width=shot.height=1024
    ctx.fillStyle='#101525'
    ctx.fillRect(0,0,1024,1024)
    ctx.imageSmoothingQuality='high'
    ctx.beginPath()
    for(const t of tiles)ctx.rect(512+(t.x-x-4.06)*scale,512+(t.z-z-4.06)*scale,8.12*scale,8.12*scale)
    ctx.clip()
    ctx.drawImage(graphics,0,0,1024,1024)
    const top=shot.toDataURL('image/webp',.83)

    // Show the outermost wall per projected bay. A door remains a cut-out.
    // In the open nave and well, keep the room visible through the opening.
    shot.width=1408;shot.height=1024
    ctx.fillStyle='#101525'
    ctx.fillRect(0,0,shot.width,shot.height)
    ctx.imageSmoothingQuality='high'
    for(let i=0;i<4;i++){
      const a=PI*i/2,s=Math.round(sin(a)),c=Math.round(cos(a))
      const u=t=>t.x*c+t.z*s,v=t=>t.x*s-t.z*c
      const us=tiles.map(u),vs=tiles.map(v)
      const U0=(min(...us)+max(...us))/2,V0=min(...vs)-7.6
      const wall=new Map()
      for(const t of tiles){
        const k=Math.round(u(t)/7.6),depth=v(t)
        if(!wall.has(k)||wall.get(k).depth<depth){
          wall.set(k,{depth,open:!t.sides.some(e=>v(e)>depth+3)})
        }
      }
      const w=max(...us)-min(...us)+8.32,d=H+.89
      drawSection(c*U0+s*V0,h+.5*H,s*U0-c*V0,a,0,w,d,max(...vs)-V0+96,p=>{
        if(p.y+p.radius<h-.2||p.y-p.radius>h+H+.22)return false
        const k=u(p)/7.6
        for(let j=Math.ceil(k-.56);j<=k+.56;j++){
          const edge=wall.get(j)
          if(!edge)continue
          const depth=v(p)-edge.depth
          if(edge.open?depth>-7.6&&depth<89:depth>-.4&&depth<3.89)return true
        }
        return false
      })
      const size=min(1388/w,246/d)
      ctx.drawImage(graphics,704-w*size/2,(i+.5)*256-d*size/2,w*size,d*size)
    }
    if(gl.getError()!==gl.NO_ERROR)throw Error('Section '+id)
    return [top,shot.toDataURL('image/webp',.78)]
  }
  window.bench=poses=>{
    const pixel=new Uint8Array(4),values=[]
    for(let i=0;i<poses.length*4;i++){
      const [id,...pose]=poses[i%poses.length]
      const start=performance.now()
      focus(id,...pose)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      if(i>=poses.length)values.push(performance.now()-start)
    }
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL')
    values.sort((a,b)=>a-b)
    return {frames:values.length,median:values[Math.floor(.5*values.length)],p95:values[Math.floor(.95*values.length)]}
  }
`

async function render(old){
  const page=await browser.newPage({viewport:{width:1120,height:672},locale:'zh-CN'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.route('**/*',route=>{
    const url=new URL(route.request().url()),file=resolve(root,'.'+url.pathname)
    if(url.origin!=='http://localhost'||!file.startsWith(root+sep)||!fs.existsSync(file))return route.abort()
    // Hold the close LOD across the entire section, even in the long gallery.
    // Ordinary game views and the benchmark use the original culling code.
    if(!old&&file===root+'/castle.js'){
      const src=fs.readFileSync(file,'utf8')
      const cell='if((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2)continue'
      const part='const d2=(part.x-pos.x)**2'
      assert(src.includes(cell)&&src.includes(part))
      return route.fulfill({contentType:'text/javascript',body:src
        .replace(cell,'if(!window.sectionClip&&((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2))continue')
        .replace(part,'if(window.sectionClip&&!window.sectionClip(part))continue; const d2=window.sectionClip?196:(part.x-pos.x)**2')})
    }
    if(!old&&file===root+'/archive.js'){
      const src=fs.readFileSync(file,'utf8'),shell='const {roof,bays}=shell(parts)'
      assert(src.includes(shell))
      return route.fulfill({contentType:'text/javascript',body:src.replace(shell,shell+'; window.ceiling=roof')})
    }
    if(file===root+'/game.js'){
      const src=fs.readFileSync(file,'utf8'),end='  bindInput()\n  requestAnimationFrame(animate)'
      assert(src.includes(end))
      return route.fulfill({contentType:'text/javascript',body:src.replace(end,'  bindInput()\n'+capture)})
    }
    if(old&&/^\/archive[-a-z]*\.js$/.test(url.pathname))
      return route.fulfill({contentType:'text/javascript',body:execFileSync('git',['show','6270c50:dist'+url.pathname],{cwd:here})})
    return route.fulfill({path:file})
  })
  await page.goto('http://localhost/index.html')
  await page.waitForFunction(()=>window.roomShot!==undefined,null,{timeout:120000})
  console.log(old?'Before':'After',await page.evaluate(()=>window.gpu))
  if(!old)console.log('Restore',await page.evaluate(()=>window.restoreCheck()))
  const sample=[0,14,17,29,37,46,49,68,69,73,74,85,93,101,104,105].map(id=>[id,...poses[id]])
  console.log('Readback (ms)',await page.evaluate(a=>window.bench(a),sample))
  function save(name,data){
    assert(data.startsWith('data:image/webp;base64,'))
    fs.writeFileSync(dir+name+'.webp',Buffer.from(data.split(',')[1],'base64'))
  }
  for(const mode of old?['old']:['wide','follow','sections']){
    if(mode==='follow'){
      await page.setViewportSize({width:360,height:800})
      await page.waitForFunction(()=>document.querySelector('#game').height===800)
    }else if(mode==='sections'){
      await page.setViewportSize({width:1480,height:1024})
      await page.waitForFunction(()=>document.querySelector('#game').clientHeight===1024)
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    }
    for(let k=0;k<ids.length;k+=12){
      const batch=ids.slice(k,k+12)
      for(const id of batch){
        if(mode==='follow')save(id+'-walk',await page.evaluate(i=>window.follow(i),id))
        else if(mode==='sections'){
          const [top,facades]=await page.evaluate(i=>window.section(i),id)
          save(id+'-top',top)
          save(id+'-facades',facades)
        }else{
          save(old?id+'-old':id,await page.evaluate(a=>window.roomShot(...a),[id,poses[id],old]))
          if(!old){
            const [walls,stairs]=await page.evaluate(i=>window.compass(i),id)
            save(id+'-walls',walls)
            if(stairs)save(id+'-stairs',stairs)
          }
        }
        assert.deepEqual(errors,[])
      }
      console.log(mode,batch.join(' '))
      await page.waitForTimeout(120)
    }
  }
  await page.close()
}
try{
  await render(true)
  await render(false)
}finally{await browser.close()}
