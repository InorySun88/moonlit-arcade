// Run from the worktree root with Playwright Core and Chromium available.
// The page is local. Only replace the initial room and camera, never a save.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {sites,views} from '../../dist/crypt-plan.js'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const [phase,...requested]=process.argv.slice(2)
assert(['before','after','plan','tour','walk'].includes(phase))
const live=phase==='tour'||phase==='walk'
const dir='design/08-crypt/views/'
const ids=requested.length?requested.map(Number):Array.from({length:112},(_,i)=>i)
assert(ids.every(i=>Number.isInteger(i)&&i>=0&&i<112))
const statsFile=dir+phase+'.json'
const stats=fs.existsSync(statsFile)?JSON.parse(fs.readFileSync(statsFile)):[]
const args=process.env.SOFTWARE_GPU?['--enable-unsafe-swiftshader']:['--use-angle=metal','--enable-gpu']
const browser=await chromium.launch({args})
try{
  const viewport=phase==='walk'?{width:1280,height:760}:phase==='tour'?{width:450,height:1000}:phase==='plan'?{width:1024,height:1024}:{width:800,height:450}
  const page=await browser.newPage({viewport,locale:'zh-CN',reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',route=>{
    const u=new URL(route.request().url())
    if(u.origin!=='http://localhost:8898')return route.abort()
    const f='dist'+u.pathname
    if(!fs.existsSync(f))return route.abort()
    if(phase==='before'&&/^dist\/crypt(-[a-z]+)?\.js$/.test(f))
      return route.fulfill({body:execFileSync('git',['show','6270c50:'+f]),contentType:'text/javascript'})
    if(live||f!=='dist/game.js')return route.fulfill({path:f})
    const body=fs.readFileSync(f,'utf8').replace('mount(origin)',`mount(trip.area(12))
      const pipe=pipeline(renderer,scene,camera,lights)
      renderer.info.autoReset=false
      const sheet=document.createElement('canvas')
      sheet.width=1600
      sheet.height=900
      const ctx=sheet.getContext('2d')
      const views=${JSON.stringify(views)}
      // Orthographic cut just below the ribs. Crop to the actual level's
      // floor outline, leaving flights and adjacent rooms to the survey.
      window.plan=id=>{
        const z=map.zones.get(id),t=z.center
        const cells=z.cells.filter(c=>!c.step),unit=7.6
        const xs=cells.map(c=>c.x),zs=cells.map(c=>c.z)
        const x=(Math.min(...xs)+Math.max(...xs))/2,b=(Math.min(...zs)+Math.max(...zs))/2
        const span=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs))+unit*1.58
        const u=1024/span,v=unit*u
        // Keep the cut at 8.32 m. Pull the eye back for near-parallel
        // surface highlights and omit the follow camera's local shadow map,
        // whose limited coverage leaves a dark patch across an open floor.
        const eye=span*1.1
        camera.position.set(x,t.h+eye,b)
        camera.rotation.set(-Math.PI/2,0,0,'YXZ')
        camera.near=eye-8.32
        camera.far=eye+1.68
        U.shadowSize.value=0
        camera.projectionMatrix.makeOrthographic(-span/2,span/2,span/2,-span/2,camera.near,camera.far)
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
        camera.updateMatrixWorld()
        U.hero.value.set(0,0,0)
        sheet.width=sheet.height=1024
        ctx.fillStyle='#080e17'
        ctx.fillRect(0,0,1024,1024)
        ctx.beginPath()
        for(const c of cells)ctx.rect(512+u*(c.x-x)-v/2-1,512+u*(c.z-b)-v/2-1,v+2,v+2)
        ctx.clip()
        // Sample the real local LOD and nearest lamps in each sector. Keep
        // one projection across the floor, including the long side wings.
        const count=Math.ceil(span/41)
        let calls=0,triangles=0
        for(let i=0;i<count;i++)for(let j=0;j<count;j++){
          const point=V(x+((i+.5)/count-.5)*span,t.h+3.2,b+((j+.5)/count-.5)*span)
          world.update(point,.016,camera,t.h)
          renderer.info.reset()
          pipe.render(1,t.h,0,1.4,false)
          calls=Math.max(calls,renderer.info.render.calls)
          triangles=Math.max(triangles,renderer.info.render.triangles)
          const u=Math.round(i*1024/count),v=Math.round(j*1024/count)
          const w=Math.round((i+1)*1024/count)-u,h=Math.round((j+1)*1024/count)-v
          ctx.drawImage(graphics,u,v,w,h,u,v,w,h)
        }
        return [sheet.toDataURL('image/webp',.88),calls,triangles]
      }
      window.shot=(id,side)=>{
        const z=map.zones.get(id)
        let t=z.center,[heading,tilt]=views[id]??[0,.08]
        if(side>=0){
          // Survey the length of the aisle leading to the real wall. In
          // open bays use the centre line, looking out across the boundary.
          const b=map.blocks.find(b=>b.theme&&!b.short&&Math.round(-b.angle*2/Math.PI)===side&&map.at(b.x,b.z,b.layer)?.id===id)
          const dx=[0,1,0,-1][side],dz=[-1,0,1,0][side]
          // Along bridges the axial arch sequence takes precedence over
          // a side chapel. Keep both faces of the same crossing in view.
          const bridge=[27,41].includes(id)&&side%2||[95,110].includes(id)&&!(side%2)
          if(b&&!bridge)t=map.at(b.x,b.z,b.layer)
          for(let i=0;i<(bridge?5:b?4:2);i++){
            const next=t.links.find(({to})=>!to.step&&to.id===id&&to.i===t.i-dx&&to.j===t.j+dz)
            if(!next)break
            t=next.to
          }
          if(b&&!bridge){
            const flank=t.links.filter(({to})=>!to.step&&to.id===id&&(dx?to.i===t.i:to.j===t.j))
            if(flank.length===1)t=flank[0].to
            // Step beyond a high prop immediately beside the lens instead
            // of letting its back occupy an entire edge of the image.
            const ahead=t.links.find(({to})=>!to.step&&to.id===id&&to.i===t.i+dx&&to.j===t.j-dz)
            if(ahead&&Math.hypot(t.x-b.x,t.z-b.z)>24&&map.blocks.some(o=>
              o.model&&o.layer===t.h&&o.top>3.2&&Math.abs(o.x-t.x)<4&&Math.abs(o.z-t.z)<4&&
              dx*(o.x-t.x)+dz*(o.z-t.z)>0))t=ahead.to
          }
          heading=side*Math.PI/2
          tilt=z.kind==='crown'?.207:z.kind==='ferry'?.136:.019
        }
        camera.fov=side<0?48:63
        camera.position.set(t.x,t.h+(side<0?2.1:4.1),t.z)
        if(side>=0){
          // Offset within the lane so a close prop at the corner cannot
          // conceal a wing of the room.
          camera.position.x+=1.628*Math.sin(heading)
          camera.position.z-=1.628*Math.cos(heading)
        }
        camera.rotation.set(tilt,-heading,0,'YXZ')
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        U.hero.value.set(t.x,t.h,t.z)
        world.update(camera.position,.016,camera,t.h)
        renderer.info.reset()
        pipe.render(1,t.h,0,1,false)
        if(side>=0)ctx.drawImage(graphics,(side%2)*800,Math.floor(side/2)*450,800,450)
        const image=side<0?graphics.toDataURL('image/webp',.88):side===3?sheet.toDataURL('image/webp',.81):null
        return [image,renderer.info.render.calls,renderer.info.render.triangles,t.i,t.j]
      }
      return`)
    return route.fulfill({body,contentType:'text/javascript'})
  })
  await page.goto('http://localhost:8898/index.html'+(live?'?map=08':''))
  if(live)await tour(page,errors)
  else await survey(page,errors)
}finally{await browser.close()}

// Drive the shipped map and third-person camera in a fresh tour. No
// script replacement is used in this pass, and no adventure is loaded.
async function tour(page,errors){
  await page.waitForSelector('body.ready',{timeout:120000})
  for(const id of phase==='walk'?[0]:ids){
    if(!await page.locator('#chart').isVisible())await page.keyboard.press('m')
    const back=page.locator('#survey button').first()
    if(await back.isVisible())await back.click()
    const picker=page.locator('#roomPicker')
    assert.equal(await picker.locator('option').count(),113)
    await picker.selectOption(String(id))
    await page.waitForFunction(name=>document.querySelector('#room').textContent===name,sites[id].name,{timeout:8000})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))))
    assert.equal(await page.locator('body').getAttribute('data-region'),'12')
    assert(await page.locator('#leaveTour').isVisible())
    if(phase==='walk')return walk(page,errors)
    const data=await page.locator('#game').evaluate(canvas=>canvas.toDataURL('image/webp',.86))
    const buf=Buffer.from(data.split(',')[1],'base64')
    assert(buf.length>3500&&buf.toString('ascii',8,12)==='WEBP')
    assert.deepEqual(errors,[])
    fs.writeFileSync(dir+'tour-'+id+'.webp',buf)
    console.log(id,sites[id].name,buf.length)
  }
}
// Leave the map once. Cross the nave on foot, then retrace the same three
// boundaries. Include the normal camera, avatar, radar and all render passes.
async function walk(page,errors){
  const route=[0,2,3,6,3,2,0],times=[]
  const room=async id=>{
    await page.waitForFunction(name=>document.querySelector('#room').textContent===name,sites[id].name,{timeout:30000})
    assert.equal(await page.locator('body').getAttribute('data-view'),'tour')
    assert.deepEqual(errors,[])
    console.log('walk',id,sites[id].name)
  }
  const record=id=>page.screenshot({path:dir+'walk-'+id+'.jpg',quality:89})
  await room(0)
  await record(0)
  await page.keyboard.down('ShiftLeft')
  for(const [key,ids] of [['w',route.slice(1,4)],['s',route.slice(4)]]){
    await page.evaluate(()=>{
      window.intervals=[]
      let prev
      function measure(t){
        if(prev)intervals.push(t-prev)
        prev=t
        window.frame=requestAnimationFrame(measure)
      }
      window.frame=requestAnimationFrame(measure)
    })
    await page.keyboard.down(key)
    for(const id of ids){
      await room(id)
      if(key==='w')await record(id)
    }
    await page.keyboard.up(key)
    times.push(...await page.evaluate(()=>{cancelAnimationFrame(window.frame);return window.intervals}))
  }
  await page.keyboard.up('ShiftLeft')
  const config=await page.evaluate(()=>{
    const canvas=document.querySelector('#game'),gl=canvas.getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return {viewport:[innerWidth,innerHeight],canvas:[canvas.width,canvas.height],
      metal:!!info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL).includes('Metal'),
      reflections:document.querySelector('#reflection').checked,quality:document.querySelector('#quality').value}
  })
  assert(times.length>100)
  times.sort((a,b)=>a-b)
  const percentile=q=>Number(times[Math.floor(q*times.length)].toFixed(2))
  const results={route,...config,frames:times.length,medianMs:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99)}
  fs.writeFileSync(statsFile,JSON.stringify(results,null,2)+'\n')
  console.log(results)
}
async function survey(page,errors){
  await page.waitForFunction(()=>window.shot!==undefined||document.querySelector('#failure')?.textContent,null,{timeout:120000})
  assert.deepEqual(errors,[])
  for(const id of ids){
    const views=[]
    for(let side=-1;side<(phase==='after'?4:0);side++){
      const [data,calls,triangles,i,j]=await page.evaluate(([id,side,phase])=>phase==='plan'?window.plan(id):window.shot(id,side),[id,side,phase])
      assert.deepEqual(errors,[])
      assert(calls&&triangles&&Number.isFinite(triangles),'Empty render '+id)
      if(data){
        const buf=Buffer.from(data.split(',')[1],'base64')
        assert(buf.length>3500&&buf.toString('ascii',8,12)==='WEBP')
        fs.writeFileSync(dir+(side<0?phase:'walls')+'-'+id+'.webp',buf)
      }
      views.push([calls,triangles,i,j])
    }
    stats[id]=[id,...views[0].slice(0,2),...views.slice(1)]
    fs.writeFileSync(statsFile,JSON.stringify(stats))
    console.log(id,...views[0].slice(0,2))
  }
}
