"""Optional real-input A/B benchmark (Python Playwright plus Chromium).
CHROMIUM=/path/to/chrome python bench-district-doors.py BASE_REF forward sky
Repeat with reverse on the same route and both orders on ball. Defaults: 28
G crossings, 10 W/turn frames, 375x812 touch emulation, low graphics; each
page is private and ephemeral. The first four crossings are warm-up. Each
direction sees both builders in interleaved ABBA order; compare the matching
door and end fingerprints across reversed runs. Report build, synchronous G
dispatch, render submit and completed software readback separately. These are
not hardware frame-rate measurements. MOTION_DOORS=12 adds interleaved normal
W/turn frames; THREAD_CPU=1 also records Chromium renderer thread time. WALK_AB=1 on
sky replays the exact 10-frame W/turn path in one process (two warm-ups, then ABBA BAAB).
"""
import os,sys,json,threading,subprocess
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
dist=root/'dist'
if len(sys.argv)!=4 or sys.argv[2] not in ('forward','reverse') or sys.argv[3] not in ('sky','ball'):
 raise SystemExit('usage: python bench-district-doors.py BASE_REF {forward|reverse} {sky|ball}')
ref,rev,scene=sys.argv[1:]
ref=subprocess.check_output(['git','rev-parse','--verify','--end-of-options',ref+'^{commit}'],cwd=root,text=True).strip()
base=subprocess.check_output(['git','show',ref+':dist/castle.js'],cwd=root)
def unique(a,b):
 global game
 assert game.count(a)==1,a
 game=game.replace(a,b)
game=(dist/'game.js').read_text()
unique("crypto.getRandomValues(new Uint32Array(1))[0]||178","221")
unique("import {buildCastle,worldMaps} from './castle.js'", "import {buildCastle as headBuild,worldMaps} from './castle.js'\nimport {buildCastle as baseBuild} from './castle-bench-base.js'\nconst buildCastle=(...args)=>(window.pickHead?headBuild:baseBuild)(...args)")
unique("    const garbage=new Set()", "    window.timings={};const mark0=performance.now();const garbage=new Set()")
unique("    if(map&&!customDistance)", "    window.timings.teardown=performance.now()-mark0;const mark1=performance.now();if(map&&!customDistance)")
unique("    atmosphere(layer,map,world,U)", "    window.timings.build=performance.now()-mark1;const mark2=performance.now();atmosphere(layer,map,world,U)")
unique("    lift=!map.survey&&liftCar(layer,map,kit)", "    lift=!map.survey&&liftCar(layer,map,kit);window.timings.other=performance.now()-mark2")
unique("  title()\n  draw(0)","  quality.value='0';pipeline3d.resize(0);reflection.checked=false\n  title()\n  draw(0)")
unique("if(window.ResizeObserver)new ResizeObserver(resize).observe(graphics)","if(false)void resize")
unique("    world.update(pos,dt,camera,height)","    const tCull=performance.now();world.update(pos,dt,camera,height);window.lastCull=performance.now()-tCull")
unique("  bindInput()\n  requestAnimationFrame(animate)",r"""  bindInput()
  {
  const gl=renderer.getContext(),pixel=new Uint8Array(4)
  const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
  const status=()=>({area:map.area.id,room:currentRoom,floor:currentFloor,view:body.dataset.view,p:player.toArray(),
    cam:camera.position.toArray(),pass:trip.passage()?.to,blocked:map.clear(player.x,player.z,.29,0,player.y)===false,
    ui:$('room').textContent,duel:!!duel.active,tour:!!tour})
  const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}))
  window.qa={
    status,flush, key,
    fixture:(id,to)=>{
      const a=trip.area(id),port=a.ports.find(p=>p.to===to)
      const t=port.cell
      const save=JSON.parse(storage.getItem(saveKey))
      save.state.zone=id;save.state.node=t.id
      save.place={x:t.x,y:t.h,z:t.z,yaw:port.yaw}
      return {k:saveKey,raw:JSON.stringify(save)}
    },
    frame:(dt)=>{
      const t=performance.now(),before=window.gpu.slice()
      renderer.info.autoReset=false;renderer.info.reset();draw(dt)
      const submit=performance.now()-t
      flush()
      const end=performance.now()-t
      return {submit,end,cull:window.lastCull,calls:renderer.info.render.calls,tri:renderer.info.render.triangles,
        alloc:gpu[0]-before[0],update:gpu[1]-before[1],...status()}
    },
    fingerprint:async()=>{
      const ary=layer.children.filter(o=>o.isInstancedMesh&&o.name==='Castle masonry'),
        out=new Float32Array(ary.length+19*ary.reduce((sum,o)=>sum+o.count,0))
      let i=0
      for(const o of ary){out[i++]=o.count;if(!o.count)continue
        for(const a of [o.instanceMatrix,o.instanceColor]){const l=o.count*a.itemSize;out.set(a.array.subarray(0,l),i);i+=l}}
      const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('')
      return {geometry:await hash(out.buffer),pixels:await hash(new TextEncoder().encode(renderer.domElement.toDataURL()))}
    },
    door:()=>{
      const before=status(),t=performance.now()
      key('keydown','KeyG');key('keyup','KeyG')
      const mount=performance.now()-t
      key('keydown','KeyW')
      const at=player.clone(),r=qa.frame(1/30)
      key('keyup','KeyW')
      return {before,mount,...window.timings,ready:performance.now()-t,moved:at.distanceTo(player),...r}
    }
  }}""")
init=r"""(() => {
  let seed=221;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  window.gpu=[0,0]
  for(const [i,k] of ['bufferData','bufferSubData'].entries()){
    const proto=WebGL2RenderingContext.prototype,old=proto[k]
    proto[k]=function(...args){const a=args[i+1]
      const offset=args[i?3:3]||0,len=args[i?4:4]
      gpu[i]+=typeof a==='number'?a:(len>0?len*a.BYTES_PER_ELEMENT:(a?.byteLength||0)-offset*(a?.BYTES_PER_ELEMENT||1))
      return old.apply(this,args)
    }
  }
})()"""
class Server(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(dist),**kw)
 def log_message(self,*a):pass
 def do_GET(self):
  f=self.path.split('?')[0]
  data=game.encode() if f=='/game.js' else base if f=='/castle-bench-base.js' else None
  if data is None:return super().do_GET()
  self.send_response(200);self.send_header('Content-Type','text/javascript');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
def line(obj):print(json.dumps(obj,ensure_ascii=False),flush=True)
with ThreadingHTTPServer(('127.0.0.1',0),Server) as srv,sync_playwright() as pw:
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{srv.server_port}/'
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--no-zygote','--in-process-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--disable-gpu-watchdog','--num-raster-threads=1','--no-proxy-server'])
 c=b.new_context(viewport={'width':int(os.getenv('WIDTH',375)),'height':812},device_scale_factor=.5,is_mobile=True,has_touch=True,reduced_motion='reduce')
 c.add_init_script(init+';window.pickHead='+('true' if rev=='reverse' else 'false'))
 p=c.new_page()
 cdp=None
 if os.getenv('THREAD_CPU'):
  try:
   cdp=c.new_cdp_session(p);cdp.send('Performance.enable',{'timeDomain':'threadTicks'})
  except Exception as e:
   line({'optionalThreadTicks':str(e)});cdp=None
 def cpu():
  if not cdp:return None
  return next((m['value'] for m in cdp.send('Performance.getMetrics')['metrics'] if m['name']=='ThreadTime'),None)
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),line({'pageerror':str(e)})))
 p.on('console',lambda x:line({'console':x.text[:300]}) if x.type=='error' else None)
 def load():
  p.goto(url,wait_until='commit',timeout=180000);p.wait_for_function('!!window.qa',timeout=180000)
 def click(id):p.locator('#'+id).evaluate('e=>e.click()')
 def status():return p.evaluate('qa.status()')
 def frame(dt=1/30):return p.evaluate('d=>qa.frame(d)',dt)
 def snap():return p.evaluate('qa.fingerprint()')
 def key(d,k):p.evaluate('([d,k])=>qa.key(d,k)',[d,k])
 load();assert p.evaluate('Object.keys(localStorage).some(k=>k.startsWith("eclipse.moonlit.rpg.v"))') is False
 click('play');at=status()['p'];key('keydown','KeyW');r=frame();key('keyup','KeyW');assert r['area']==0 and r['view']=='walk' and not r['tour'] and r['p']!=at
 line({'fresh':r,'coldFreshNavigationToFrame':p.evaluate('performance.now()'),'version':b.version})
 start,dest={'sky':(6,7),'ball':(4,7)}[scene]
 fixture=p.evaluate('([a,b])=>qa.fixture(a,b)',[start,dest])
 p.goto(url+'save/index.html',wait_until='commit');p.evaluate('d=>localStorage.setItem(d.k,d.raw)',fixture)
 load()
 assert status()['view']=='title';click('play');r=frame();assert r['area']==start and not r['tour'],r
 line({'restored':r})
 def walk(fingerprint=True):
  rows=[]
  for i in range(int(os.environ.get('FRAMES',10))):
   if i==0:key('keydown','KeyW')
   if i==6:key('keydown','ArrowRight')
   if i==14:key('keyup','ArrowRight')
   if i==16:key('keyup','KeyW');key('keydown','KeyS')
   rows.append(frame(.07))
  key('keyup','KeyW');key('keyup','KeyS');key('keyup','ArrowRight')
  assert not any(r['duel'] or r['tour'] for r in rows)
  return {'wander':rows,**({'endHashes':snap()} if fingerprint else {})}
 assert r.get('pass')==dest,r
 if os.getenv('WALK_AB'):
  assert scene=='sky' and int(os.environ.get('FRAMES',10))==10
  # A real G crossing resets to the same doorway, not a test teleport.
  for leg,head in enumerate([0,1,0,1,1,0,1,0,0,1]):
   for pick,target in [(1-head,dest),(head,start)]:
    port=p.evaluate('rev=>{window.pickHead=rev;return qa.door()}',pick)
    assert port['area']==target and port['moved']>0 and not port['tour']
   before=cpu();result=walk(False)
   threadMs=(cpu()-before)*1000 if before is not None else None
   assert result['wander'][-1]['pass']==dest and result['wander'][-1]['p']!=port['p']
   line({'sameProcessWalk':leg,'warmup':leg<2,'head':head,'area':start,
    'frames':result['wander'],'rendererThreadMsFor10':threadMs})
  assert not errors,errors
  b.close();raise SystemExit(0)
 doors=int(os.environ.get('DOORS',28));assert doors>=4 and doors%4==0
 for n in range(doors):
  testHead=(n%2)^(int(n//2%4 in [1,2]))^(rev=='reverse')
  before=cpu()
  d=p.evaluate('rev=>{window.pickHead=rev;return qa.door()}',testHead)
  if before is not None:d['rendererThreadMs']=(cpu()-before)*1000
  assert d['area']==(dest if n%2==0 else start) and d['moved']>0 and d['view']=='walk' and not d['tour'],d
  line({'door':n,'head':testHead,'r':d,**({'sign':snap()} if n in [0,1,6,7] else {})})
 line(walk())
 loc=status()
 click('configBtn');click('restart');assert status()['view']=='title';click('play')
 r=frame(0);assert r['area']==loc['area'] and r['p']==loc['p'],(loc,r)
 p.reload(wait_until='commit',timeout=180000);p.wait_for_function('!!window.qa',timeout=180000);click('play');r=frame(0)
 assert r['area']==loc['area'] and r['p']==loc['p'] and not errors,(loc,r,errors)
 line({'titleAndReload':r,'errors':errors})
 motionDoors=int(os.getenv('MOTION_DOORS',0))
 if motionDoors:
  assert motionDoors%4==0
  p.goto(url+'save/index.html',wait_until='commit');p.evaluate('d=>localStorage.setItem(d.k,d.raw)',fixture)
  load();click('play');frame(0)
  for n in range(motionDoors):
   head=(n%2)^int(n//2%4 in [1,2])^(rev=='reverse')
   door=p.evaluate('rev=>{window.pickHead=rev;return qa.door()}',head)
   assert door['area']==(dest if n%2==0 else start) and door['moved']>0
   key('keydown','KeyW');key('keydown','ArrowRight');before=cpu()
   steps=[frame(.045) for _ in range(3)]
   threadMs=(cpu()-before)*1000 if before is not None else None
   key('keyup','KeyW');key('keyup','ArrowRight')
   assert steps[-1]['p']!=door['p'] and all(not r['duel'] and not r['tour'] for r in steps)
   line({'motionDoor':n,'head':head,'area':door['area'],'frames':steps,'rendererThreadMsFor3':threadMs})
 assert not errors,errors
 b.close()
