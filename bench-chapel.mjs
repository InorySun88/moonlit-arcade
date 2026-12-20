// PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs node bench-chapel.mjs ../moonlit-chapel-main/dist dist
// Only the intercepted game.js runs this unsaved tour. Frame times include GPU readback.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

function instrument(){
  const gl=renderer.getContext(),pixel=new Uint8Array(4)
  const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
  renderer.info.autoReset=false
  tour={title:true}
  function pose(area,{x,h:y,z}){
    reset({x,y,z,yaw:0},area)
    setView('walk')
    setDistance(5.4,false)
    pitch=.08
    time=0
    draw(0)
    sync()
  }
  const patterns=()=>new Set(layer.children.flatMap(o=>
    ['masters','bronze','glass','standards'].includes(o.material?.name)?[o.material.uniforms.pattern.value]:[]))
  window.ready=()=>map.area.id!==2||patterns().size===4&&[...patterns()].every(t=>t.image?.width>1)
  window.profile=room=>{
    const area=trip.area(2),walk=room==='north'
    const c=walk?area.ports.find(p=>p.to===1&&p.room===1).cell:area.zones.get(room).center
    // 361 unsprinted 50 ms steps including acceleration, trimming the last to four tiles.
    const frames=[],n=walk?361:144
    for(const warm of [true,false]){
      pose(area,c)
      if(currentRoom!==c.id||Math.hypot(player.x-c.x,player.y-c.h,player.z-c.z)>.001)throw Error('Missed start '+c.id)
      if(walk){sprint=false;held.add('KeyW')}
      for(let i=1;i<=n;i++){
        if(!walk)yaw=2*PI*i/n
        const dt=walk?Math.min(.05,(player.z-c.z+4*span)/1.69):4/n
        renderer.info.reset()
        const t=performance.now()
        draw(dt)
        const submit=performance.now()-t
        sync()
        const {calls,triangles}=renderer.info.render
        if(!warm)frames.push([performance.now()-t,submit,calls,triangles])
      }
      held.clear()
    }
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL failure')
    return {frames,start:[c.x,c.h,c.z],end:player.toArray()}
  }

  // Observe disposal only during mount. Streaming instance buffers also dispose on growth.
  let previous
  window.cross=id=>{
    const area=trip.area(id),from=map.area.id
    const owned=new Set(),disposed=new Set()
    layer.traverse(o=>{
      if(o.isInstancedMesh)owned.add(o)
      for(const r of [o.geometry,o.material])if(r&&!shared.has(r))owned.add(r)
    })
    const local=from===2?patterns():new Set()
    for(const t of local)owned.add(t)
    previous=[world.update,...layer.children,...local].map(o=>new WeakRef(o))
    const mark=e=>disposed.add(e.target)
    for(const r of [...owned,...shared])r.addEventListener('dispose',mark)
    mount(area)
    for(const r of [...owned,...shared])r.removeEventListener('dispose',mark)
    pose(area,area.ports.find(p=>p.to===(id===2?1:2)).cell)
    return {from,to:map.area.id,localTextures:local.size,owned:owned.size,disposed:disposed.size,
      missing:owned.difference(disposed).size,sharedDisposed:shared.intersection(disposed).size,
      children:layer.children.length,...renderer.info.memory}
  }
  window.retained=()=>previous.filter(ref=>ref.deref()).length
  const district=trip.area(2)
  pose(district,district.ports.find(p=>p.room===1).cell)
  window.config={gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
    size:[gl.drawingBufferWidth,gl.drawingBufferHeight],quality:+quality.value,lens:+$('lens').value,
    distance:5.4,pitch:.08,reflection:reflection.checked}
}

const {chromium}=await import(process.env.PLAYWRIGHT_CORE?pathToFileURL(process.env.PLAYWRIGHT_CORE):'playwright-core')
const browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:[]})
const folders=process.argv.slice(2)
let baseline
try{
  for(const folder of folders.length?folders:['dist']){
    const root=path.resolve(folder),errors=[]
    const page=await browser.newPage({viewport:{width:1080,height:640},deviceScaleFactor:1,reducedMotion:'no-preference'})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
    const src=await readFile(path.join(root,'game.js'),'utf8')
    const p=src.lastIndexOf('requestAnimationFrame(animate)')
    assert(p>0)
    await page.route('**/*',route=>{
      const url=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(url.pathname))
      if(url.origin!=='http://chapel.local'||!file.startsWith(root+path.sep))return route.abort()
      return route.fulfill(url.pathname==='/game.js'?{contentType:'text/javascript',
        body:src.slice(0,p)+';if(typeof readPainter==="function")await Promise.all([2,3].map(readPainter));('+instrument+')()\n}'}:{path:file})
    })
    await page.goto('http://chapel.local/index.html')
    // The inline SVG also has id="config" while the two dynamic imports are pending.
    await page.waitForFunction(()=>window.config?.gpu||!document.getElementById('retry').hidden,null,{timeout:90000})
    assert.deepEqual(errors,[])
    await page.waitForFunction(()=>window.ready())
    const config=await page.evaluate(()=>window.config)
    assert.deepEqual(config,baseline??=config)
    console.log(JSON.stringify({folder,browser:browser.version(),...config}))
    for(const room of ['north',1,2,87,98]){
      const {frames,start,end}=await page.evaluate(r=>window.profile(r),room)
      const col=i=>frames.map(f=>f[i])
      const mean=i=>+(col(i).reduce((a,b)=>a+b)/frames.length).toFixed(2)
      const ms=col(0).sort((a,b)=>a-b),n=ms.length
      const median=(ms[Math.floor((n-1)/2)]+ms[Math.floor(n/2)])/2
      assert(median>0&&col(3).every(n=>n>1000))
      console.log(JSON.stringify({folder,route:room==='north'?room:'turn'+room,start,end,n,
        medianMs:+median.toFixed(2),p95Ms:+ms[Math.ceil(.95*n)-1].toFixed(2),
        submitMs:mean(1),calls:mean(2),triangles:mean(3)}))
      if(room==='north')assert(Math.hypot(start[0],start[1]-31.36,start[2]+319.2,end[0],end[2]+349.6)<.001)
      else assert(end.every((v,i)=>Math.abs(v-start[i])<.001))
    }
    const cdp=await page.context().newCDPSession(page),counts=new Map()
    for(const id of [1,2,3,2,1,2,3,2,1]){
      const stats=await page.evaluate(id=>window.cross(id),id)
      if(id===2)await page.waitForFunction(()=>window.ready())
      if(stats.from===2)assert.equal(stats.localTextures,4)
      await cdp.send('HeapProfiler.collectGarbage')
      const retained=await page.evaluate(()=>window.retained())
      console.log(JSON.stringify({folder,...stats,retained}))
      const {to,owned,missing,sharedDisposed,children,geometries,textures}=stats
      assert(to===id&&owned>0&&children>0&&!missing&&!sharedDisposed&&!retained)
      if(counts.has(id))assert.deepEqual({children,geometries,textures},counts.get(id))
      counts.set(id,{children,geometries,textures})
    }
    await page.close()
    assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
