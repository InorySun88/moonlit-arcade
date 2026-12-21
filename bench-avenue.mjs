// Run the shipping WebGL pipeline in an isolated title tour. Only the routed
// in-memory copy of game.js exposes the frame clock. No game save is loaded.
import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

const {chromium}=await import(process.env.PLAYWRIGHT_CORE?pathToFileURL(process.env.PLAYWRIGHT_CORE):'playwright-core')
const browser=await chromium.launch({args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:[]})
const errors=[]
try{
  for(const folder of process.argv.slice(2).length?process.argv.slice(2):['dist']){
    const root=path.resolve(folder)
    const page=await browser.newPage({viewport:{width:1080,height:640},deviceScaleFactor:1})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(url.pathname))
      if(url.origin!=='http://avenue.local'||!file.startsWith(root+path.sep))return route.abort()
      if(url.pathname!=='/game.js')return route.fulfill({path:file})
      const src=await fs.readFile(file,'utf8')
      const p=src.lastIndexOf('requestAnimationFrame(animate)')
      assert(p>0)
      await route.fulfill({contentType:'text/javascript',body:src.slice(0,p)+`
        renderer.info.autoReset=false
        window.runRoute=async (route,n,sync)=>{
          const side=route!=='walk',turn=route==='turn',start=turn?0:side?-30.4:0
          const gl=renderer.getContext(),pixel=new Uint8Array(4)
          const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
          function setup(){
            held.clear()
            reset({x:start,z:side?-152:7.6,y:side?17.92:0,yaw:0},trip.area(1))
            sprint=true
            if(!turn)held.add(side?'KeyD':'KeyW')
            pitch=side?.31:.08
            draw(0)
          }
          const data=[]
          for(const warm of [true,false]){
            setup()
            const count=warm?36:n
            for(let i=0;i<count;i++){
              if(!sync)await new Promise(requestAnimationFrame)
              if(turn)yaw=2*Math.PI*i/count
              const t=performance.now()
              renderer.info.reset()
              draw(.05)
              const cpu=performance.now()-t
              if(sync)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
              const {calls,triangles}=renderer.info.render
              if(!warm)data.push([t,performance.now()-t,cpu,calls,triangles])
            }
          }
          held.clear()
          return {gpu,at:player.toArray(),data}
        }
      }`})
    })
    await page.goto('http://avenue.local/index.html?map=02&room=0')
    await page.waitForFunction(()=>window.runRoute!==undefined,null,{timeout:90000})
    for(const route of ['walk','wall','turn']){
      const sync=!!process.env.GPU_SYNC
      const {gpu,at,data}=await page.evaluate(([r,s])=>window.runRoute(r,240,s),[route,sync])
      const times=sync?data.map(d=>d[1]):data.slice(1).map((d,i)=>d[0]-data[i][0])
      const avg=a=>+(a.reduce((s,n)=>s+n,0)/a.length).toFixed(2)
      const p95=a=>a.toSorted((a,b)=>a-b)[Math.ceil(.95*a.length)-1]
      const col=i=>data.map(d=>d[i])
      console.log(JSON.stringify({folder,browser:browser.version(),gpu,route,sync,n:times.length,at,
        meanMs:avg(times),p95Ms:+p95(times).toFixed(2),submitMs:avg(col(2)),calls:avg(col(3)),triangles:avg(col(4))}))
      assert(at.every(Number.isFinite)&&col(4).every(n=>n>1000))
      if(route==='walk')assert(at[2]<-40)
      if(route==='wall')assert(at[0]>16&&Math.abs(at[1]-17.92)<.01)
    }
    await page.close()
    assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
