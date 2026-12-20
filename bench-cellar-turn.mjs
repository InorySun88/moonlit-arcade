// Optional Playwright + Chromium, as for bench-castle-build.mjs.
// node bench-cellar-turn.mjs [worktree=.] [rooms=0,3,6,53,13,15] [frames=120]
// Use "-" for rooms to run just the release test. fbc76b3 has a known Tides
// retention issue (EXPECT_TIDES_RETAINED=523 to assert that baseline).
// For canvas captures instead of timings:
// SHOTS=.qa/framebench SHOT_YAW=0 SHOT_PITCH=.04 node bench-cellar-turn.mjs . 0,3
// Angles in radians from north, positive east/up. Test placement only, not a walk.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright')
const [root='.',rooms='0,3,6,53,13,15',count='120']=process.argv.slice(2)
const dist=resolve(root,'dist'),frames=Number(count)
const {SHOTS,SHOT_YAW='0',SHOT_PITCH='.04',CHROMIUM_PATH}=process.env
assert(/^(?:\d+(?:,\d+)*|-)$/.test(rooms)&&Number.isInteger(frames)&&frames>0)
assert(Number.isFinite(+SHOT_YAW)&&Number.isFinite(+SHOT_PITCH))

// Injected at the end of boot. Leave draw(), field events and the full Three pipeline intact.
function probe(){
  direct.checked=false
  setDistance(5.4)
  enter()
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const pixel=new Uint8Array(4)
  renderer.info.autoReset=false
  function frame(angle,tilt){
    yaw=angle;pitch=tilt
    renderer.info.reset()
    const start=performance.now()
    draw(1/60)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    const ms=performance.now()-start
    const {calls,triangles}=renderer.info.render
    if(!calls||!triangles||gl.isContextLost()||gl.getError()||!U.wet.value||camera.position.y<=player.y+.05||!hero.root.visible||
      duel.active||tour||direct.checked||map!==trip.map||currentRoom!==trip.state.node)throw Error('Invalid walk frame')
    return {ms,calls,triangles}
  }
  function place(id,room=0){
    trip.benchArea(id)
    const area=trip.map,z=area.zones.get(room)
    const t=id===9&&room===0?area.ports.find(p=>p.room===0&&p.to===0).cell:z.center||z.cells[0]
    reset({x:t.x,y:t.h,z:t.z,yaw:0})
    if(currentRoom!==room||!map.clear(t.x,t.z,.29,0,t.h))throw Error('Blocked '+id+'/'+room)
    frame(0,.04)
    return {district:area.area.number,room,name:z.name,cell:t.cell,position:player.toArray()}
  }
  let retired=[]
  window.bench={
    settings:{gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
      quality:quality.value,reflection:reflection.checked,lens:+$('lens').value},
    turn(room,n){
      const pose=place(9,room),samples=[]
      for(let i=0;i<2*n;i++){
        const a=2*Math.PI*(i%n)/n
        const sample=frame(a,.04+.24*Math.sin(a))
        if(i>=n)samples.push(sample)
      }
      return {...pose,distance:+distance.value,samples}
    },
    shot(room,a,b){
      place(9,room)
      for(let i=0;i<30;i++)frame(a,b)
      return graphics.toDataURL()
    },
    home(){place(0)},
    switchTo(id){
      const from=map.area.number,old=[...layer.children],owned=new Set(),disposed=new Set()
      layer.traverse(o=>{
        if(o.isInstancedMesh)owned.add(o)
        if(o.geometry)owned.add(o.geometry)
        if(o.material)for(const m of [o.material].flat())owned.add(m)
      })
      for(const r of shared)owned.delete(r)
      const counts={instances:0,geometries:0,materials:0}
      const onDispose=e=>disposed.add(e.target)
      for(const r of owned){
        counts[r.isInstancedMesh?'instances':r.isMaterial?'materials':'geometries']++
        r.addEventListener('dispose',onDispose)
      }
      retired=[world.update,...owned].map(r=>new WeakRef(r))
      const {district:to}=place(id)
      if(old.some(o=>o.parent)||layer.parent!==scene||!layer.children.length||disposed.size!==owned.size)
        throw Error(from+' → '+to+' disposed '+disposed.size+'/'+owned.size)
      scene.traverse(o=>{
        if(owned.has(o)||owned.has(o.geometry)||owned.has(o.material))throw Error('Previous district still attached')
      })
      for(const r of owned)r.removeEventListener('dispose',onDispose)
      return {from,to,...counts,disposed:disposed.size,memory:{...renderer.info.memory}}
    },
    retained(){return retired.filter(r=>r.deref()).length}
  }
}
async function inject(file,anchor,code){
  const source=await readFile(resolve(dist,file),'utf8')
  assert.equal(source.split(anchor).length,2,'Missing or ambiguous hook '+anchor)
  return source.replace(anchor,()=>code)
}
const scripts={
  'game.js':(await inject('game.js','  bindInput()\n  requestAnimationFrame(animate)','  bindInput()\n  ;('+probe+')()'))
    .replace('crypto.getRandomValues(new Uint32Array(1))[0]||178','221'),
  'rpg.js':await inject('rpg.js','get map(){return map}', 'get map(){return map},benchArea(id){map=area(id);s.zone=id;location=null}')
}
const browser=await chromium.launch({executablePath:CHROMIUM_PATH,args:['--enable-webgl','--use-gl=angle',
  '--use-angle='+(process.platform==='darwin'?'metal':'default')]})
try{
  const viewport={width:960,height:540}
  const page=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',route=>{
    const u=new URL(route.request().url()),name=decodeURIComponent(u.pathname.slice(1))||'index.html'
    const path=resolve(dist,name)
    if(u.origin!=='http://localhost'||!path.startsWith(dist+sep))return route.abort()
    return route.fulfill(Object.hasOwn(scripts,name)?{contentType:'text/javascript',body:scripts[name]}:{path})
  })
  await page.goto('http://localhost/')
  await page.waitForFunction(()=>window.bench||!document.querySelector('#retry').hidden,null,{timeout:120000})
  const settings=await page.evaluate(()=>window.bench.settings)
  console.log(JSON.stringify({root,chromium:browser.version(),...settings}))
  assert(settings.width===960&&settings.height===540&&settings.quality==='1'&&settings.reflection&&settings.lens===48)
  if(SHOTS)await mkdir(SHOTS,{recursive:true})
  if(rooms!=='-')for(const room of rooms.split(',').map(Number)){
    if(SHOTS){
      const data=await page.evaluate(args=>window.bench.shot(...args),[room,+SHOT_YAW,+SHOT_PITCH])
      await writeFile(resolve(SHOTS,'room-'+room+'.png'),Buffer.from(data.split(',')[1],'base64'))
      continue
    }
    const {samples,...pose}=await page.evaluate(args=>window.bench.turn(...args),[room,frames])
    const sorted=k=>samples.map(s=>s[k]).sort((a,b)=>a-b)
    const median=a=>(a[(frames-1)>>1]+a[frames>>1])/2
    const ms=sorted('ms')
    console.log(JSON.stringify({...pose,frames,p50:+median(ms).toFixed(2),p95:+ms[Math.ceil(.95*frames)-1].toFixed(2),
      calls:median(sorted('calls')),triangles:median(sorted('triangles'))}))
  }
  if(!SHOTS){
    const cdp=await page.context().newCDPSession(page)
    await page.evaluate(()=>window.bench.home())
    const memory=[],alive=[]
    for(let cycle=1;cycle<=2;cycle++)for(const id of [1,9,10,9,11,9,5,0]){
      const row=await page.evaluate(id=>window.bench.switchTo(id),id)
      await cdp.send('HeapProfiler.collectGarbage')
      const retained=await page.evaluate(()=>window.bench.retained())
      console.log(JSON.stringify({cycle,...row,retained}))
      alive.push(retained)
      if(!id)memory.push(row.memory)
    }
    assert.deepEqual(memory[1],memory[0],'Outer Wall GPU resource counts changed')
    const expected=[0,0,0,0,0,0,0,Number(process.env.EXPECT_TIDES_RETAINED||0)]
    assert.deepEqual(alive,expected.concat(expected),'Retired district objects after GC')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
