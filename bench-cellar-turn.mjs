// Optional Playwright + Chromium, as for bench-castle-build.mjs.
// node bench-cellar-turn.mjs [worktree=.] [rooms=0,3,6,53,13,15] [frames=120]
// PAIR_WITH=../main node bench-cellar-turn.mjs .   (10 interleaved pairs, no release pass)
// PHONE=1 emulates a phone in landscape at 844 × 390. PORTRAIT=1 is a narrow desktop window.
// Use "-" to test release across all 13 districts without timings.
// EXPECT_MAIN_REFS=1 asserts the known retained objects on the reference main.
// For a pixel comparison without timings on the new map:
// VERIFY_MIRROR=1 node bench-cellar-turn.mjs . 0,3,6,53,13,15,106,121,131,139 24
// For canvas captures instead of timings:
// SHOTS=.qa/framebench SHOT_YAW=0 SHOT_PITCH=.04 node bench-cellar-turn.mjs . 0,3
// Angles in radians from north, positive east/up. Test placement only, not a walk.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'

const {chromium,devices}=createRequire(import.meta.url)('playwright')
const [root='.',rooms='0,3,6,53,13,15',count='120']=process.argv.slice(2)
const frames=Number(count),targets=rooms==='-'?[]:rooms.split(',').map(Number)
const {SHOTS,SHOT_YAW='0',SHOT_PITCH='.04',CHROMIUM_PATH,PAIR_WITH,VERIFY_MIRROR}=process.env
assert(/^(?:\d+(?:,\d+)*|-)$/.test(rooms)&&Number.isInteger(frames)&&frames>0)
assert(Number.isFinite(+SHOT_YAW)&&Number.isFinite(+SHOT_PITCH))

// Injected at the end of boot. Leave draw(), field events and the full Three pipeline intact.
function probe(){
  direct.checked=false
  setDistance(5.4)
  enter()
  $('awakening').querySelector('.skip').click()
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const pixel=new Uint8Array(4)
  renderer.info.autoReset=false
  function frame(angle,tilt){
    yaw=angle;pitch=tilt
    renderer.info.reset()
    const start=performance.now()
    draw(1/60)
    const cpu=performance.now()-start
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    const ms=performance.now()-start
    const {calls,triangles}=renderer.info.render
    if(!calls||!triangles||gl.isContextLost()||gl.getError()||!U.wet.value||camera.position.y<=player.y+.05||!hero.root.visible||
      duel.active||tour||direct.checked||map!==trip.map||currentRoom!==trip.state.node)throw Error('Invalid walk frame')
    return {ms,cpu,calls,triangles}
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
  // Replay the same reflection with all skinned parts enabled. Read the
  // actual float render target before the main pass samples it.
  const checked={frames:0,pixels:0,parts:0,culled:0}
  function compare(){
    const render=renderer.render.bind(renderer),clip=scene.onBeforeRender
    renderer.render=(s,c)=>{
      render(s,c)
      if(s!==scene||c.layers.mask!==4||!map.vintage||!hero.root.visible)return
      const {width,height}=renderer.getRenderTarget()
      const read=()=>{
        const pixels=new Float32Array(4*width*height)
        gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,pixels)
        if(gl.getError()||!pixels.some(v=>v>.1))throw Error('Invalid mirror target')
        return pixels
      }
      const fast=read()
      hero.root.traverse(o=>{
        if(!o.isSkinnedMesh)return
        checked.parts++
        if(!o.layers.test(c.layers))checked.culled++
      })
      clipMirror(null)
      scene.onBeforeRender=()=>{}
      try{render(s,c)}finally{scene.onBeforeRender=clip}
      if(read().some((v,i)=>v!==fast[i]))throw Error('Reflection changed at '+[currentRoom,yaw,pitch])
      checked.frames++
      checked.pixels+=width*height
    }
  }
  window.bench={
    compare,checked,
    prepare(id){return typeof readPainter==='function'?readPainter(id):null},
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
    home(){place(0);return {...renderer.info.memory}},
    guide(){return !!scene.getObjectByName('Fujino')},
    switchTo(id){
      const from=map.area.number,old=[...layer.children],owned=new Set(),disposed=new Set()
      layer.traverse(o=>{
        if(o.isInstancedMesh)owned.add(o)
        if(o.geometry)owned.add(o.geometry)
        if(o.material)for(const m of [o.material].flat())owned.add(m)
      })
      // The prologue model, if mounted on the district, owns its maps and bone texture.
      layer.getObjectByName('Fujino')?.traverse(o=>{
        if(o.skeleton?.boneTexture)owned.add(o.skeleton.boneTexture)
        if(o.material)for(const v of Object.values(o.material))if(v?.isTexture)owned.add(v)
      })
      for(const r of shared)owned.delete(r)
      const counts={instances:0,geometries:0,materials:0,textures:0}
      const onDispose=e=>disposed.add(e.target)
      for(const r of owned){
        counts[r.isInstancedMesh?'instances':r.isMaterial?'materials':r.isTexture?'textures':'geometries']++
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
const errors=[]
async function openPage(root){
  const dist=resolve(root,'dist')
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
  const phone=process.env.PHONE==='1'
  const viewport=phone?{width:844,height:390}:process.env.PORTRAIT==='1'?{width:390,height:844}:{width:960,height:540}
  const page=await browser.newPage({...(phone?devices['iPhone 13']:{}),viewport,screen:viewport,deviceScaleFactor:1,reducedMotion:'reduce'})
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',route=>{
    const u=new URL(route.request().url()),name=decodeURIComponent(u.pathname.slice(1))||'index.html'
    const path=resolve(dist,name)
    if(u.origin!=='http://localhost'||!path.startsWith(dist+sep))return route.abort()
    return route.fulfill(Object.hasOwn(scripts,name)?{contentType:'text/javascript',body:scripts[name]}:{path})
  })
  await page.goto('http://localhost/')
  await page.waitForFunction(()=>window.bench||!document.querySelector('#retry').hidden,null,{timeout:120000})
  await page.waitForFunction(()=>window.bench.guide())
  if(targets.length)await page.evaluate(()=>window.bench.prepare(9))
  const settings=await page.evaluate(()=>window.bench.settings)
  console.log(JSON.stringify({root,chromium:browser.version(),...settings}))
  assert(settings.width===viewport.width&&settings.height===viewport.height&&settings.quality==='1'&&settings.reflection&&settings.lens===48)
  return page
}
async function measure(page,room,run={}){
  const {samples,...pose}=await page.evaluate(args=>window.bench.turn(...args),[room,frames])
  if(VERIFY_MIRROR==='1')return
  const sorted=k=>samples.map(s=>s[k]).sort((a,b)=>a-b)
  const median=a=>(a[(frames-1)>>1]+a[frames>>1])/2
  const ms=sorted('ms'),cpu=sorted('cpu')
  console.log(JSON.stringify({...run,...pose,frames,p50:+median(ms).toFixed(2),p95:+ms[Math.ceil(.95*frames)-1].toFixed(2),
    preReadMs:+median(cpu).toFixed(2),calls:median(sorted('calls')),triangles:median(sorted('triangles'))}))
}
async function paired(){
  assert(!SHOTS&&VERIFY_MIRROR!=='1'&&targets.length)
  const main=await openPage(PAIR_WITH),north=await openPage(root)
  for(const page of [north,main]){
    await page.bringToFront()
    await page.evaluate(()=>{window.bench.turn(0,100)})
  }
  // Swap the first build at each stop and on each lap. Keep the two
  // spins adjacent so a load spike is less likely to skew the comparison.
  for(let pair=1;pair<=10;pair++)for(const [i,room] of targets.entries()){
    for(const page of (pair+i)%2?[main,north]:[north,main]){
      await page.bringToFront()
      await measure(page,room,{pair,build:page===main?'main':'north'})
      assert.deepEqual(errors,[])
    }
  }
}
async function single(){
  const page=await openPage(root),verify=VERIFY_MIRROR==='1'
  if(verify)await page.evaluate(()=>window.bench.compare())
  if(SHOTS)await mkdir(SHOTS,{recursive:true})
  for(const room of targets){
    if(SHOTS){
      const data=await page.evaluate(args=>window.bench.shot(...args),[room,+SHOT_YAW,+SHOT_PITCH])
      await writeFile(resolve(SHOTS,'room-'+room+'.png'),Buffer.from(data.split(',')[1],'base64'))
      continue
    }
    await measure(page,room)
  }
  if(verify){
    const tally=await page.evaluate(()=>window.bench.checked)
    console.log(JSON.stringify(tally))
    assert(tally.culled&&tally.frames===targets.length*(2*frames+1))
  }else if(!SHOTS){
    const cdp=await page.context().newCDPSession(page)
    const settleHome=async()=>{
      await page.waitForFunction(()=>window.bench.guide())
      return page.evaluate(()=>window.bench.home())
    }
    await page.evaluate(()=>window.bench.home())
    await settleHome()
    const memory=[]
    const circuit=targets.length?[1,9,10,9,11,9,5,0]:[1,2,3,4,7,6,8,10,12,5,11,9,0]
    const expected=process.env.EXPECT_MAIN_REFS==='1'?{'01':1,'07':523,'11':10,'12':7}:{}
    for(let cycle=1;cycle<=2;cycle++)for(const id of circuit){
      const row=await page.evaluate(async id=>{
        await window.bench.prepare(id)
        return window.bench.switchTo(id)
      },id)
      if(!id)row.memory=await settleHome()
      row.guide=await page.evaluate(()=>window.bench.guide())
      assert.equal(row.guide,!id||process.env.EXPECT_MAIN_REFS==='1','Fujino is district-specific')
      await cdp.send('HeapProfiler.collectGarbage')
      const retained=await page.evaluate(()=>window.bench.retained())
      console.log(JSON.stringify({cycle,...row,retained}))
      assert.equal(retained,expected[row.from]??0,'Retired objects from '+row.from+' after GC')
      if(!id)memory.push(row.memory)
    }
    assert.deepEqual(memory[1],memory[0],'Outer Wall GPU resource counts changed')
  }
}
const browser=await chromium.launch({executablePath:CHROMIUM_PATH,args:['--enable-webgl','--use-gl=angle',
  '--use-angle='+(process.platform==='darwin'?'metal':'default')]})
try{
  if(PAIR_WITH)await paired()
  else await single()
  assert.deepEqual(errors,[])
}finally{await browser.close()}
