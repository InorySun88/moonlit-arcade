// Real WebGL2 regression for the shipped Three + outer chest code; no npm/browser driver,
// game save, audio or external assets. Run directly (optionally CHROME_BIN=/path/to/chrome).
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'

async function test(parallel){
  const T=await import('/vendor/three.js'),{outerChestViews}=await import('/outer-chest-view.js')
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true})
  check(gl,'WebGL2 unavailable')
  const extension=gl.getExtension.bind(gl),loss=extension('WEBGL_lose_context')
  check(loss,'WEBGL_lose_context unavailable')
  // Run both branches whatever the driver has. With the extension only its presence and its one
  // query are injected (link status, so a real program answers): this checks the life cycle on a
  // real context, not the speed of a driver that links in parallel.
  const query=gl.getProgramParameter.bind(gl),COMPLETION=0x91B1
  gl.getExtension=name=>name==='KHR_parallel_shader_compile'?parallel?{COMPLETION_STATUS_KHR:COMPLETION}:null:extension(name)
  gl.getProgramParameter=(p,k)=>query(p,k===COMPLETION?gl.LINK_STATUS:k)
  const renderer=new T.WebGLRenderer({canvas,context:gl})
  renderer.setSize(48,48,false)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.1,10),box=new T.Group()
  camera.position.z=2
  const geometry=new T.BoxGeometry()
  for(const M of [T.MeshBasicMaterial,T.MeshLambertMaterial,T.MeshStandardMaterial])
    box.add(new T.Mesh(geometry,new M()))
  const view=outerChestViews(scene,box),tile={x:0,z:0,h:0}
  view.update({area:{id:0},curtain:{revision:0},at:()=>tile},tile,{x:0,y:0,z:0},{revision:0})
  scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xff00ff})))
  let restored=false,submissions=0,staleReads=0,uploads=0
  const upload=renderer.initTexture.bind(renderer);renderer.initTexture=t=>{uploads++;return upload(t)}
  const watched=new Set(),compile=renderer.compile.bind(renderer)
  renderer.compile=(o,...args)=>{
    const result=compile(o,...args)
    submissions++
    const p=renderer.properties.get(o.material).currentProgram
    if(!restored&&!watched.has(p)){
      watched.add(p)
      for(const key of ['isReady','getUniforms']){
        const original=p[key].bind(p)
        p[key]=(...a)=>{if(restored)staleReads++;return original(...a)}
      }
    }
    return result
  }
  const draw=()=>renderer.render(scene,camera),frame=()=>new Promise(r=>requestAnimationFrame(r))
  const pixel=()=>{const out=new Uint8Array(4);gl.readPixels(24,24,1,1,gl.RGBA,gl.UNSIGNED_BYTE,out);return [...out]}
  for(let i=0;i<16;i++)draw()
  if(parallel)check(submissions===3&&watched.size===3,'did not lose the context in the middle of the three far programs')
  else check(submissions===0&&!Object.hasOwn(scene,'onAfterRender')&&!scene.getObjectByName('Outer wall closed caches').children.length,'prepared chests although links cannot run in parallel')
  const before=pixel(),registry=renderer.properties
  check(before.join(',')==='255,0,255,255','test scene did not draw its marker')
  const back=new Promise(done=>canvas.addEventListener('webglcontextrestored',done,{once:true}))
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>loss.restoreContext(),40)},{once:true})
  loss.loseContext();await back;restored=true
  check(registry!==renderer.properties,'renderer did not rebuild its resources')
  for(let i=0;i<216;i++){
    draw()
    check(renderer.info.render.calls>0,'restored color pass did not draw')
    check(gl.getError()===gl.NO_ERROR,'GL error after restore at frame '+i)
    if(i%12===0)await frame()
  }
  check(submissions===(parallel?3:0)&&uploads===0,'optional work after restore: '+submissions+'/'+uploads)
  check(staleReads===0,'old program queried after restore: '+staleReads)
  check(!Object.hasOwn(scene,'onAfterRender'),'optional job never ended')
  check(pixel().join(',')===before.join(','),'normal draw changed after restore')
  check(!scene.getObjectByName('Outer wall closed caches').visible,'preparation revealed a cache')
  renderer.dispose()
  return (parallel?'with':'without')+' parallel linking: 216 restored frames; no stale queries, GL errors or visible cache; identical marker'
}

const result=Promise.withResolvers(),profile=await mkdtemp(join(tmpdir(),'chest-restore-'))
const server=createServer(async(req,res)=>{
  try{
    if(req.method==='GET'&&req.url==='/'){
      const script='(async()=>{const test='+test.toString()+';const out=[];for(const parallel of [false,true]){out.push(await test(parallel));document.querySelector("canvas").replaceWith(document.createElement("canvas"))}return out.join("\\n")})().then(value=>({value}),e=>({error:e.stack||String(e)})).then(out=>fetch("/result",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(out)}))'
      res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; connect-src 'self'; media-src 'none'")
      return res.writeHead(200,{'Content-Type':'text/html'}).end('<canvas></canvas><script type="module">'+script+'</script>')
    }
    if(req.method==='POST'&&req.url==='/result'&&req.headers.origin===origin&&req.headers['content-type']==='application/json'){
      let body='';for await(const chunk of req){body+=chunk;if(body.length>16384)throw Error('oversize test result')}
      const msg=JSON.parse(body);res.writeHead(204).end();msg.error?result.reject(Error(msg.error)):result.resolve(msg.value);return
    }
    // Only serve local JavaScript modules; no media files, game content or network fallback.
    if(req.method!=='GET'||!/^\/[\w/-]+\.js$/.test(req.url))return res.writeHead(404).end()
    const data=await readFile(new URL('./dist'+req.url,import.meta.url));res.writeHead(200,{'Content-Type':'text/javascript'}).end(data)
  }catch{res.writeHead(404).end()}
})
let chrome,origin,timer
try{
  server.listen(0,'127.0.0.1');await once(server,'listening')
  origin='http://127.0.0.1:'+server.address().port
  chrome=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--disable-dev-shm-usage',
    '--disable-background-networking','--disable-extensions','--disable-component-update','--no-first-run','--mute-audio',
    '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--user-data-dir='+profile,origin+'/'],{stdio:'ignore'})
  chrome.on('error',result.reject);chrome.on('exit',(code,signal)=>result.reject(Error('Chrome exited: '+(signal||code))))
  timer=setTimeout(()=>result.reject(Error('WebGL restore check timed out')),60000)
  const message=await result.promise;assert.equal(typeof message,'string');console.log('Outer chest WebGL:',message)
}finally{
  clearTimeout(timer)
  if(chrome?.pid&&chrome.exitCode===null&&chrome.signalCode===null){
    const exited=once(chrome,'exit'),kill=setTimeout(()=>chrome.kill('SIGKILL'),3000)
    try{chrome.kill();await exited}finally{clearTimeout(kill)}
  }
  server.closeAllConnections();server.close()
  await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100})
}
