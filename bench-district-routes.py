# CHROMIUM_PATH=/path/to/chrome python bench-district-routes.py BASE_REF
# Install Playwright/Chromium locally. Serial synthetic QA only: real shipped
# game, one fixed-step low-resolution WebGL view at a time, never user saves.
# Timing on a software renderer is diagnostic only, not a mobile benchmark.
import json,pathlib,sys,os,subprocess,threading,time
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
repo=pathlib.Path(__file__).resolve().parent; dist=repo/'dist'; ref=sys.argv[1]
assert ref and not ref.startswith('-')
def git(*args):return subprocess.check_output(['git',*args],cwd=repo)
changed=set(git('diff','--name-only',ref,'--','dist').decode().splitlines())
def hooked(source):
 def sub(a,b):
  nonlocal source
  assert source.count(a)==1,a
  source=source.replace(a,b)
 sub("const loading=$('loading')", r'''const checkedArt=new Map(),man=T.DefaultLoadingManager,ended=man.itemEnd.bind(man),failed=man.itemError.bind(man)
 const tracked=url=>/\/art\/chapel-(masters|standards|glass|bronze)\.jpg$/.test(url)
 man.itemEnd=url=>{if(tracked(url)&&!checkedArt.has(url))checkedArt.set(url,'ready');ended(url)}
 man.itemError=url=>{if(tracked(url))checkedArt.set(url,'failed');failed(url)}
 window.checkedArt=()=>[...checkedArt.values()]
 const loading=$('loading')''')
 sub('  title()\n  draw(0)',"  quality.value='0';pipeline3d.resize(0);reflection.checked=false\n  title()\n  draw(0)")
 sub("if(window.ResizeObserver)new ResizeObserver(resize).observe(graphics)","if(false)void resize")
 sub('  bindInput()\n  requestAnimationFrame(animate)',"""  bindInput()
 window.readFrames=async()=>{draw(0);renderer.getContext().finish()
  const source=renderer.domElement.toDataURL();const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source))
  const other=map.at(player.x,player.z,player.y),meshes=layer.children.filter(x=>x.isInstancedMesh&&x.name==='Castle masonry')
  return {pixels:[...new Uint8Array(raw)].map(n=>n.toString(16).padStart(2,'0')).join(''),id:map.area.id,room:other?.id,pose:[...player.toArray(),...camera.position.toArray(),camera.fov],visible:meshes.reduce((n,o)=>n+o.count,0),blocks:map.blocks.length,ports:map.ports.length,storage:[!!trip.active,!!trip.incompatible,!!trip.saved]}}
 window.probeMove=()=>{let before=player.toArray();dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));move(1/60);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));return [before,player.toArray()]}
 window.synthSave=(zone,checkpoint=0,result)=>{const key=saveSlot(mode)
  let raw=JSON.parse(localStorage.getItem(key))
  if(result){const dataStore=new Map(),store={getItem:k=>dataStore.get(k),setItem:(k,v)=>dataStore.set(k,v)}
    const j=createJourney(source,buildMap(data),store,221,mode);j.begin()
    const guard=j.patrol(0,j.map.zones.get(8)),pos={x:guard.x,y:guard.h,z:guard.z}
    j.enter(pos,0);const g=j.guardPose(guard,0),win=result==='win'
    if(!win)j.state.hp=1
    const contact={...g,y:g.y??guard.h,z:g.z+.2}
    j.fieldContact(contact,0,0)
    j.fieldContact(contact,0,.2)
    for(let i=0;j.state.battle&&i<60;i++)j.dispatch({type:'auto'})
    if(j.receipt?.outcome!==result)throw Error('Could not create real test receipt: '+result)
    raw=JSON.parse(dataStore.get(key))
  }
  for(const [state,id] of [[raw.state,zone],[raw.state.checkpoint,checkpoint]]){if(state===raw.state.checkpoint&&id===0)continue
    const room=trip.area(id).zones.get(0),t=room.center??room.cells[0]
    state.zone=id;state.node=0;const at={x:t.x,y:t.h,z:t.z,yaw:0}
    if(state===raw.state)raw.place=at;else raw.checkpoint=at
  }
  return [key,JSON.stringify(raw)]}
 window.releaseGPU=()=>renderer.forceContextLoss()""")
 return source
asset_errors=set()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  from urllib.parse import urlsplit,unquote
  parts=unquote(urlsplit(self.path).path).strip('/').split('/',1)
  which=parts[0]; rel=parts[1] if len(parts)>1 else 'index.html'
  if which not in ['head','base'] or '..' in rel.split('/'):return self.send_error(404)
  f=dist/rel
  try:
   b=git('show',ref+':dist/'+rel) if which=='base' and 'dist/'+rel in changed else f.read_bytes()
   if rel=='game.js':b=hooked(b.decode()).encode()
  except Exception as e:
   asset_errors.add(rel);print('missing resource',which,rel,flush=True)
   return self.send_error(404)
  self.send_response(200);self.send_header('Content-Type',self.guess_type(str(f)));self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
def ready(p):
 p.wait_for_function("typeof window.readFrames==='function'",timeout=65000)
def chart(p,reg,room):
 if not p.locator('#chart').evaluate('e=>e.open'):p.keyboard.press('m')
 if p.locator('#regions [aria-pressed=true]').get_attribute('data-region')!=str(reg):p.locator('#regions [data-region="%s"]'%reg).dispatch_event('click')
 p.locator('#roomPicker').select_option(str(room),force=True)
def visit(p,reg,room):
 chart(p,reg,room);p.wait_for_function("id=>document.body.dataset.region===String(id)&&!document.querySelector('#chart').open",arg=reg,timeout=25000)
def seedslot(ctx,key,val):
 # Only on the first document: a reload must not silently repair a corrupt or
 # deleted save in the test. The temporary context has no real user data.
 ctx.add_init_script('if(!sessionStorage.fixtureInstalled){localStorage.setItem('+json.dumps(key)+','+json.dumps(val)+');sessionStorage.fixtureInstalled="yes"}')
def setupctx(browser):
 ctx=browser.new_context(viewport={'width':640,'height':360},device_scale_factor=.5,is_mobile=True,has_touch=True,reduced_motion="reduce",user_agent='Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/138.0 Mobile Safari/537.36')
 ctx.add_init_script("""performance.setResourceTimingBufferSize(1800);Object.defineProperty(Crypto.prototype,'getRandomValues',{value:a=>{a.fill(221);return a}}); Math.random=(()=>{let seed=481;return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)})()""")
 return ctx
report={}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--num-raster-threads=1','--in-process-gpu','--disable-gpu-watchdog'])
 try:
  for which in ('base','head'):
   ctx=setupctx(browser);p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
   p.on('console',lambda m:print('browser:',m.text[:140],flush=True) if m.type=='error' else None)
   addr=base+'/'+which+'/'
   t=time.perf_counter();p.goto(addr,wait_until='domcontentloaded',timeout=35000);ready(p);print('ready',which,round(time.perf_counter()-t,2),'s',flush=True)
   rows=[]
   for reg,room in [(0,18),(0,85),(0,750),(1,4),(1,0),(1,43),(2,24),(1,4),(0,18)]:
    visit(p,reg,room)
    if reg==2:
     p.wait_for_function("checkedArt().length===4");assert p.evaluate("()=>checkedArt().every(x=>x==='ready')")
    row=p.evaluate('()=>readFrames()')
    # Writes to preferences (e.g. zoom) are separate from journey slots.
    assert not p.evaluate("()=>Object.keys(localStorage).some(k=>k.startsWith('eclipse.moonlit.rpg.'))")
    print(which,reg,room,row['pixels'][:12],row['visible'],row['room'],flush=True);rows.append(row)
   report[which]=rows
   p.locator('#leaveTour').dispatch_event('click');p.locator('#play').dispatch_event('click');p.locator('#awakening[open] .skip').dispatch_event('click')
   assert p.evaluate("()=>Object.keys(localStorage).some(k=>k.startsWith('eclipse.moonlit.rpg.v'))")
   a,b=p.evaluate('()=>probeMove()');assert a!=b,(a,b)
   if which=='head':
    # Derive a valid destination from live geometry; retain the true birth checkpoint in 01.
    receipts={kind:p.evaluate('k=>synthSave(2,3,k)',kind) for kind in ['win','lose']}
    key,val=p.evaluate('()=>synthSave(2)');p.evaluate("([k,v])=>localStorage.setItem(k,v)",[key,val])
    # Prevent the old document's ordinary pagehide save overwriting this *fixture*.
    # A new context receives the synthetic slot once before the first script.
    p.evaluate('()=>releaseGPU()');ctx.close();ctx=setupctx(browser);seedslot(ctx,key,val)
    p=ctx.new_page();p.on('pageerror',lambda e:errs.append(str(e)))
    p.goto(addr,wait_until='domcontentloaded');ready(p);assert p.evaluate('()=>localStorage.getItem('+json.dumps(key)+')')==val
    p.locator('#play').dispatch_event('click');p.wait_for_function("document.body.dataset.region==='2'")
    assert not p.locator('#awakening').evaluate('d=>d.open')
    # The animation loop is disabled here. Enter the restored tile before
    # taking the snapshot so rotation cannot trigger its first autosave.
    resumed=p.evaluate('()=>readFrames()')
    assert (resumed['id'],resumed['room'])==(2,0)
    print('valid saved chapel resumes in area',resumed['id'],flush=True)
    # With the existing save selected, a cancelled or failed late load must not change slots.
    prev=p.evaluate('()=>JSON.stringify(localStorage)')
    # Hold a real HTTP module; Escape cancels only the overlay. Finishing the
    # old request must not teleport, save, close the atlas, or open a new slot.
    held=[];p.route('**/archive.js',lambda route:held.append(route))
    p.keyboard.press('m')
    if not p.locator('#direct').is_checked():p.locator('#direct').check()
    chart(p,3,0);md=p.locator('dialog.district-loading');md.wait_for(state='visible')
    until=time.monotonic()+12
    while not held and time.monotonic()<until:p.wait_for_timeout(25)
    assert held,'expected deferred HTTP request'
    p.keyboard.press('Escape')
    assert p.locator('#chart').evaluate('d=>d.open')
    # Native select can now choose the same target again, without going
    # through a different room or using a forced change event.
    picker=p.locator('#roomPicker');assert picker.input_value()==''
    picker.focus();picker.press('ArrowDown')
    md.wait_for(state='visible');assert len(held)==1,'one fetch for repeated same target'
    p.set_viewport_size({'width':360,'height':640});p.locator('#phoneRotation').wait_for(state='visible')
    assert not md.evaluate('d=>d.open')
    p.set_viewport_size({'width':640,'height':360});p.locator('#phoneRotation').wait_for(state='hidden')
    assert p.locator('#chart').evaluate('d=>d.open')
    held.pop().continue_();p.unroute('**/archive.js')
    p.wait_for_function("async()=>!(await import('./district-painters.js')).readPainter(3)")
    assert p.evaluate("()=>document.body.dataset.region")==str(2) and p.evaluate("()=>JSON.stringify(localStorage)")==prev
    visit(p,0,18);p.locator('#leaveTour').dispatch_event('click')
    assert p.evaluate("()=>document.body.dataset.region")==str(2) and p.evaluate("()=>JSON.stringify(localStorage)")==prev
    print('slow destination completion ignored; tour returns to previous saved district without writing',flush=True)
    p.route('**/crypt.js',lambda route:route.abort('failed'))
    p.keyboard.press('m')
    if not p.locator('#direct').is_checked():p.locator('#direct').check()
    chart(p,12,0)
    md=p.locator('dialog.district-loading');md.locator('#retry').wait_for(state='visible')
    assert p.evaluate('()=>document.body.dataset.region')=='2'
    assert p.evaluate('()=>JSON.stringify(localStorage)')==prev
    md.get_by_role('button',name='取消').click()
    assert p.locator('#chart').evaluate('d=>d.open')
    print('failed cold late-zone door: old scene / save identical; cancel returns to open atlas',flush=True)
    p.unroute('**/crypt.js')
    chart(p,12,0); md.locator('#retry').wait_for(state='visible')
    # Reload gives the module map a new cache and preserves the old save.
    with p.expect_navigation(wait_until='domcontentloaded'):md.locator('#retry').click()
    ready(p)
    assert p.evaluate('k=>JSON.parse(localStorage.getItem(k)).state.zone',key)==2
    p.goto(addr+'?map=08&room=0',wait_until='domcontentloaded');ready(p);p.wait_for_function("document.body.dataset.region==='12'")
    print('failed module recovered after Reload; real late-zone deep link renders',flush=True)
   assert not errs,errs
   p.evaluate('()=>releaseGPU()');ctx.close()
  # Resume true combat receipts at a later saved room with a separate district
  # checkpoint. While that checkpoint module is delayed no controls/save run.
  for kind,(key,val) in receipts.items():
   ctx=setupctx(browser);seedslot(ctx,key,val)
   p=ctx.new_page();events=[];p.on('pageerror',lambda e:events.append(str(e)))
   held=[];p.route('**/archive.js',lambda route:held.append(route))
   p.goto(base+'/head/',wait_until='domcontentloaded')
   until=time.monotonic()+12
   while not held and time.monotonic()<until:p.wait_for_timeout(25)
   assert held,'expected deferred HTTP request'
   assert not p.evaluate("()=>document.body.classList.contains('ready')")
   assert p.evaluate("k=>localStorage.getItem(k)",key)==val
   held.pop().continue_();p.unroute('**/archive.js');ready(p)
   p.locator('#play').dispatch_event('click')
   p.locator('#resolution button').wait_for(state='visible')
   p.locator('#resolution button').dispatch_event('click')
   expected=3 if kind=='lose' else 2
   p.wait_for_function("id=>document.body.dataset.region===String(id)&&!document.body.classList.contains('fighting')",arg=expected)
   assert p.evaluate("k=>JSON.parse(localStorage.getItem(k)).state.zone",key)==expected
   p.keyboard.press('Escape');p.locator('#restart').dispatch_event('click')
   assert p.evaluate("()=>document.body.dataset.region==='0'&&document.body.dataset.view==='title'")
   print(kind,'receipt, verified saved destination',expected,'and Esc/settings to 01 title',flush=True)
   assert not events,events
   p.evaluate('()=>releaseGPU()');ctx.close()
  # The old slot must still show the existing title guard; no migration/write.
  ctx=setupctx(browser);seedslot(ctx,'eclipse.moonlit.rpg.v4','old-slot-sentinel')
  p=ctx.new_page();p.goto(base+'/head/',wait_until='domcontentloaded');ready(p)
  assert '不兼容' in p.locator('#campaignModeDetail').text_content()
  assert p.locator('#play span').last.text_content()=='开始新游戏'
  assert p.evaluate("()=>localStorage.getItem('eclipse.moonlit.rpg.v4')==='old-slot-sentinel' && localStorage.getItem('eclipse.moonlit.rpg.v5')===null && localStorage.getItem('eclipse.moonlit.rpg.v6')===null")
  print('legacy save notice retained; old slot untouched and no v6 written',flush=True)
  p.evaluate('()=>releaseGPU()');ctx.close()
  assert not {n for n in asset_errors if n.endswith(('.js','.json','.webp','.jpg','.bin','.woff2'))},asset_errors
  assert report['base']==report['head'],json.dumps([(i,a,b) for i,(a,b) in enumerate(zip(report['base'],report['head'])) if a!=b])[:800]
  print('All paired pixel digests, poses, visible instances, collision-block/port counts and tour/save state identical.',flush=True)
 finally:browser.close()
server.shutdown()
