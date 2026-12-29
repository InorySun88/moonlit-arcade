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

// This second, tiny scene shares one geometry and texture between two still-independent
// renderers. Lose only A twice; use real GL deletion and unchanged RGB to prove that
// the current generation is freed without touching B, app listeners or active drawing.
async function testGenerationDisposal(){
 const T=await import('/vendor/three.js'),check=(ok,text)=>{if(!ok)throw Error(text)}
 function rig(){
  const c=document.createElement('canvas');document.body.append(c)
  const gl=c.getContext('webgl2',{preserveDrawingBuffer:true});check(gl,'WebGL2 required');const ext=gl.getExtension('WEBGL_lose_context');check(ext,'need context loss extension')
  let gen=0;const ids=new WeakMap(),stale=[],active={}
  c.addEventListener('webglcontextrestored',()=>gen++,true)
  for(const k of ['Buffer','VertexArray','Texture']){
   const make=gl['create'+k].bind(gl);gl['create'+k]=(...a)=>{const v=make(...a);if(v)ids.set(v,gen);return v}
   for(const verb of ['delete','bind']){const id=verb+k,orig=gl[id].bind(gl);gl[id]=(...a)=>{
    const o=a.at(-1);if(o&&ids.has(o)){if(ids.get(o)!==gen)stale.push(id);else if(verb==='delete')active[k]=(active[k]||0)+1}
    return orig(...a)
   }}
  }
  const r=new T.WebGLRenderer({canvas:c,context:gl});r.setSize(64,64,false)
  async function cycle(){const lost=new Promise(ok=>c.addEventListener('webglcontextlost',ok,{once:true})),back=new Promise(ok=>c.addEventListener('webglcontextrestored',ok,{once:true}));ext.loseContext();await lost;await new Promise(ok=>setTimeout(ok,160));ext.restoreContext();await back}
  function shot(scene,cam){r.render(scene,cam);gl.finish();const b=new Uint8Array(64*64*4);gl.readPixels(0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,b);const i=4*(32*64+32);check(b[i+1]>b[i]+20,'expected a visible green mesh');let h=2166136261;for(const v of b)h=Math.imul(h^v,16777619);check(gl.getError()===0,'GL error after draw');return h>>>0}
  return {gl,r,shot,cycle,stale,active}
 }
 const a=rig(),b=rig(),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,8);cam.position.z=4
 function mesh(inst=false){const t=new T.DataTexture(new Uint8Array([43,201,68,255]),1,1);t.needsUpdate=true;const geo=new T.BoxGeometry(1,1,1),mat=new T.MeshBasicMaterial({map:t});if(!inst){geo.morphAttributes.position=[geo.attributes.position.clone()];const m=new T.Mesh(geo,mat);m.morphTargetInfluences[0]=.25;return m}const m=new T.InstancedMesh(geo,mat,1);m.setMatrixAt(0,new T.Matrix4());m.setColorAt(0,new T.Color(1,1,1));return m}
 const active=mesh(),abandoned=mesh(true),resident=mesh(true);resident.position.x=-3;resident.frustumCulled=false;abandoned.position.x=3;abandoned.frustumCulled=false;scene.add(active,abandoned,resident)
 const geo=active.geometry,tex=active.material.map,seen=[0,0];geo.addEventListener('dispose',()=>seen[0]++);tex.addEventListener('dispose',()=>seen[1]++)
 const initial=a.shot(scene,cam);check(b.shot(scene,cam)===initial,'second renderer pixels differ')
 const counts=()=>[geo._listeners.dispose.length,tex._listeners.dispose.length,resident._listeners.dispose.length].join(',')
 const listeners=counts();scene.remove(abandoned)
 for(let n=0;n<2;n++){await a.cycle();check(a.shot(scene,cam)===initial&&b.shot(scene,cam)===initial,'pixel output differs on restore');check(counts()===listeners,'disposal listeners accumulated: '+counts()+' vs '+listeners)}
 function dispose(m){if(m.isInstancedMesh)m.dispose();m.geometry.dispose();m.material.map.dispose();m.material.dispose()}
 dispose(abandoned);check(!a.stale.length&&!b.stale.length,'unused resource attempted stale GL operations')
 const prior=[a,b].map(x=>({...x.active}));dispose(active);dispose(resident);scene.remove(resident)
 for(const [i,x] of [a,b].entries()){
  check(!x.stale.length,'stale '+x.stale)
  check(x.gl.getError()===0,'GL error disposing')
  for(const k of ['Buffer','VertexArray','Texture'])check((x.active[k]||0)>(prior[i][k]||0),'did not actually delete current '+k+' from renderer '+i)
  check(x.r.info.memory.geometries===0&&x.r.info.memory.textures===0,'active resources not freed')
 }
 check(seen.join(',')==='1,1','application disposal listener call count changed')
 scene.remove(active);const replacement=mesh();scene.add(replacement);check(a.shot(scene,cam)===initial&&b.shot(scene,cam)===initial,'replacement draw differs')
 dispose(replacement);a.r.dispose();b.r.dispose()
 return 'two restores/two shared renderers: stable pixels, no stale binds/deletes, active GL resources freed, application callbacks intact'
}
// The pipeline's own render targets are not covered by geometry/texture disposal above.
// Exercise real attachments (including MSAA), a hidden warm-up request during loss,
// a quality change immediately after restoring and two more restores at unchanged quality.
async function testPipelineTargets(){
  const T=await import('/vendor/three.js'),{lighting,pipeline}=await import('/light.js')
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  const canvas=document.createElement('canvas');canvas.style.cssText='width:96px;height:64px';document.body.append(canvas)
  const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true}),loss=gl?.getExtension('WEBGL_lose_context')
  check(loss,'pipeline requires WebGL2 and context loss extension')
  let generation=0,lost=false,lostCalls=0
  const ids=new WeakMap(),stale=[],targets=new Set()
  canvas.addEventListener('webglcontextlost',()=>{lost=true},true)
  canvas.addEventListener('webglcontextrestored',()=>{generation++;lost=false},true)
  for(const kind of ['Framebuffer','Renderbuffer','Texture']){
    const create=gl['create'+kind].bind(gl),del=gl['delete'+kind].bind(gl)
    gl['create'+kind]=(...a)=>{const v=create(...a);if(v)ids.set(v,generation);return v}
    gl['delete'+kind]=v=>{
      if(v&&ids.has(v)&&ids.get(v)!==generation)stale.push([kind,ids.get(v),generation])
      return del(v)
    }
  }
  const renderer=new T.WebGLRenderer({canvas,context:gl}),scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.1,240)
  check(renderer.extensions.has('EXT_color_buffer_float'),'MSAA half-float path was not exercised')
  const texture=new T.DataTexture(new Uint8Array([41,63,104,255]),1,1);texture.needsUpdate=true
  const lights=lighting(scene,{night:texture,vesper:texture})
  const marker=new T.Mesh(new T.BoxGeometry(.8,.9,.8),new T.MeshBasicMaterial({color:0x22dc56}))
  marker.position.y=.45;marker.layers.enable(2);marker.layers.enable(3);scene.add(marker)
  const floor=new T.InstancedMesh(new T.PlaneGeometry(8,8).rotateX(-Math.PI/2),lights.surfaces.floor,1)
  floor.setMatrixAt(0,new T.Matrix4());floor.setColorAt(0,new T.Color(.6,.57,.52));scene.add(floor)
  const pending=new T.Group().add(new T.Mesh(new T.BoxGeometry(.13,.18,.11),new T.MeshBasicMaterial({color:0x976542})))
  pending.visible=false;scene.add(pending)
  camera.position.set(.13,1.61,3.5);camera.lookAt(0,.4,0)
  // Observe targets through the normal renderer API, without adding a production test hook.
  const bind=renderer.setRenderTarget.bind(renderer)
  renderer.setRenderTarget=(rt,...args)=>{if(rt)targets.add(rt);if(lost)lostCalls++;return bind(rt,...args)}
  const draw=renderer.render.bind(renderer)
  renderer.render=(...args)=>{if(lost)lostCalls++;return draw(...args)}
  const compile=renderer.compile.bind(renderer)
  renderer.compile=(...args)=>{if(lost)lostCalls++;return compile(...args)}
  const pipe=pipeline(renderer,scene,camera,lights)
  function frame(q){
    pipe.resize(q);pipe.render(17.25,0,0,1,true)
    gl.finish()
    const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    const err=gl.getError()
    check(pixels.some((v,i)=>i%4===1&&v>pixels[i-1]+20&&v>pixels[i+1]+20),'marker missing from the rendered scene')
    return {pixels,err}
  }
  const same=(a,b)=>a.pixels.length===b.pixels.length&&a.pixels.every((x,i)=>x===b.pixels[i])
  const listeners=()=>Array.from(targets,rt=>[rt._listeners?.dispose?.length||0,rt.depthTexture?._listeners?.dispose?.length||0])
  function handles(){
    const live=[]
    for(const rt of targets){
      const p=renderer.properties.get(rt),t=renderer.properties.get(rt.texture)
      const add=(kind,o)=>{
        if(Array.isArray(o))return o.forEach(v=>add(kind,v))
        if(o&&gl['is'+kind](o))live.push([kind,o])
      }
      add('Framebuffer',p.__webglFramebuffer);add('Framebuffer',p.__webglMultisampledFramebuffer)
      add('Renderbuffer',p.__webglColorRenderbuffer);add('Renderbuffer',p.__webglDepthRenderbuffer);add('Renderbuffer',p.__webglDepthbuffer)
      add('Texture',t.__webglTexture)
      if(rt.depthTexture)add('Texture',renderer.properties.get(rt.depthTexture).__webglTexture)
    }
    return live
  }
  const initial=[0,1,2].map(frame)
  check(initial.every(f=>f.err===gl.NO_ERROR),'baseline quality switching has an error')
  check(targets.size===3,'fixture must allocate colour, mirror and custom shadow targets')
  const colour=[...targets].find(t=>t.depthTexture&&t.texture.format===T.RGBAFormat)
  check(colour&&colour.samples===4,'high profile must have real MSAA attachments')
  const bounded=JSON.stringify(listeners())
  check(handles().some(([k])=>k==='Renderbuffer')&&handles().some(([k])=>k==='Framebuffer'),'missing live attachments')
  const phases=[]
  async function cycle(q,next){
    const gone=new Promise(ok=>canvas.addEventListener('webglcontextlost',ok,{once:true})),
      back=new Promise(ok=>canvas.addEventListener('webglcontextrestored',ok,{once:true}))
    loss.loseContext();await gone
    check(gl.isContextLost(),'loss simulation did not lose the context')
    for(let i=0;i<3;i++)pipe.render(17.25,0,0,1,true)
    const waiting=pipe.rehearse(pending)
    check(!pending.visible,'rehearsal revealed the hidden mesh')
    await new Promise(ok=>setTimeout(ok,170));loss.restoreContext();await back
    check(!gl.isContextLost(),'context was not recovered')
    const result=frame(next)
    phases.push({q,next,waiting,error:result.err,same:same(result,initial[next]),listeners:listeners()})
  }
  frame(1);await cycle(1,0)
  frame(2);await cycle(2,2);await cycle(2,2)
  const restoredListeners=JSON.stringify(listeners())
  const previous=handles(),before=stale.length
  check(previous.length>=8&&previous.some(([k])=>k==='Renderbuffer'),'did not capture actual current-generation attachments')
  const low=frame(0)
  // Every old high-quality handle should be retired by the low-quality resize, not just ignored.
  check(previous.every(([kind,o])=>!gl['is'+kind](o)),'quality switch did not free current-generation attachments')
  check(restoredListeners===bounded&&stale.length===before&&stale.length===0&&lostCalls===0&&
    phases.every(p=>p.waiting&&p.error===gl.NO_ERROR&&p.same),
    'target lifecycle changed: '+JSON.stringify({bounded,phases,lostCalls,stale:stale.length,staleAfterResize:stale.length-before}))
  check(low.err===gl.NO_ERROR&&same(low,initial[0]),'low profile changed after multiple restores')
  const steps=[]
  for(let i=0;i<90;i++){
    steps.push(pipe.rehearse(pending));check(!pending.visible,'rehearsal changed visibility')
    if(!steps.at(-1))break
    await new Promise(ok=>requestAnimationFrame(ok))
  }
  check(steps[0]&&steps.at(-1)===false,'hidden request did not resume/finish')
  check(gl.getError()===gl.NO_ERROR,'GL error during resumed rehearsal')
  for(const rt of targets)rt.dispose()
  renderer.dispose();canvas.remove()
  return 'pipeline targets: 3 restores, low/regular/high RGBA identical, no lost-window draw or stale deletes, '+previous.length+' live handles released, hidden rehearsal resumed'
}

const result=Promise.withResolvers(),profile=await mkdtemp(join(tmpdir(),'chest-restore-'))
const server=createServer(async(req,res)=>{
  try{
    if(req.method==='GET'&&req.url==='/'){
      const script='(async()=>{const test='+test.toString()+';const generations='+testGenerationDisposal.toString()+';const pipelineTargets='+testPipelineTargets.toString()+';const out=[];for(const parallel of [false,true]){out.push(await test(parallel));document.querySelector("canvas").replaceWith(document.createElement("canvas"))}out.push(await generations());out.push(await pipelineTargets());return out.join("\\n")})().then(value=>({value}),e=>({error:e.stack||String(e)})).then(out=>fetch("/result",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(out)}))'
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
