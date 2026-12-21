"""Optional: CHROMIUM=/path/to/chromium python bench-walk-hud.py BASE (requires Python Playwright).
Uses the shipped entry and a new game per side, with a stub WebGL output and a controlled clock.
Counts actual DOM churn on adjacent cell crossings, not wall time or FPS. Only the extra inter-district
round trip skips rebuilding distant scenery: it verifies the journey, controls and HUD, not meshes.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
dist=root/'dist'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('base')
args=parser.parse_args()
base=subprocess.check_output(['git','show','--end-of-options',args.base+':dist/play.js'],cwd=root).decode()
game=(dist/'game.js').read_text()
renderer="new T.WebGLRenderer({canvas:graphics,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:true})"
stub="""({domElement:graphics,shadowMap:{},extensions:{has:()=>false},setPixelRatio(r){this.r=r},
setSize(w,h){graphics.width=w*this.r;graphics.height=h*this.r},getDrawingBufferSize(v){return v.set(graphics.width,graphics.height)},
setRenderTarget(){},render(){}})"""
clock='  bindInput()\n  requestAnimationFrame(animate)'
probe=r"""  bindInput()
  const field=$('journey'),entries=[],added=ns=>[...ns].reduce((n,e)=>n+(e.nodeType===1?1+e.querySelectorAll('*').length:0),0)
  new MutationObserver(rows=>{for(const r of rows)entries.push([added(r.removedNodes),added(r.addedNodes)])}).observe(field,{childList:true})
  const tick=()=>new Promise(requestAnimationFrame),cell=(id,n)=>map.zones.get(id).cells.find(t=>t.cell===n)
  const where=()=>{const t=map.at(player.x,player.z,player.y);return [map.area.id,t.id,t.cell]}
  const check=(value,text)=>{if(!value)throw Error(text)}
  const at=t=>{player.set(t.x,t.h,t.z);play.walk(player,yaw,0);stamp()}
  const step=(id,n)=>{
    const t=cell(id,n),dx=t.x-player.x,dz=t.z-player.z,len=Math.hypot(dx,dz)
    check(Math.abs(len-span)<.015,'route is not adjacent');yaw=Math.atan2(dx,-dz)
    const pieces=Math.ceil(len/(1.69/60))
    for(let k=0;k<pieces;k++){
      const x=player.x,z=player.z
      map.walk(player,dx/pieces,dz/pieces,.29,trip.guardBoundary)
      play.walk(player,yaw,Math.hypot(player.x-x,player.z-z))
    }
    stamp();check(!duel.active&&trip.active&&Math.hypot(t.x-player.x,t.z-player.z)<.015,'failed walk')
  }
  const sample=()=>[where(),player.toArray(),field.title,field.innerHTML,document.activeElement.id||document.activeElement.tagName,
    body.dataset.view,trip.risk,trip.state.hp,trip.state.gold,storage.getItem(saveKey)]
  window.walkHUD={
    async route(){
      at(cell(26,5));await tick();entries.length=0
      for(let i=0;i<180;i++)play.walk(player,yaw,0)
      await tick();check(!entries.length,'stationary walk replaced HUD')
      const states=[sample()]
      for(const [id,n] of [[26,4],[26,7],[26,8],[26,9],[33,5],[33,1],[33,2],[33,6],[33,8],[33,7],[33,5]]){
        step(id,n);await tick();states.push(sample())
      }
      return {states,cost:[entries.length,...[0,1].map(i=>entries.reduce((sum,r)=>sum+r[i],0))]}
    },
    guards(){
      const states=[]
      // A plain cell must repair real DOM drift and drop existing keyboard focus just as before.
      at(cell(33,6));field.querySelector('.guide').textContent='stale';step(33,8)
      check(!field.textContent.includes('stale'),'stale DOM survived');states.push(sample())
      const same=field.innerHTML,focused=field.querySelector('[data-act=deck]');focused.focus();step(33,6)
      check(same===field.innerHTML,'focus guard fixture no longer has identical markup')
      check(!focused.isConnected&&!field.contains(document.activeElement),'walk kept a focused button');states.push(sample())
      field.replaceChildren();step(33,8);check(field.querySelector('.file'),'cleared HUD not rebuilt')
      // A prompt restarts reveal even with unchanged content; non-walk refresh is never skipped.
      at(cell(33,1));const prompt=field.querySelector('.prompt');check(prompt,'missing prayer prompt')
      play.fieldUI(true);check(!prompt.isConnected&&field.querySelector('.prompt').getAnimations().length,'prompt did not restart')
      at(cell(33,6));const before=field.firstElementChild;play.fieldUI();check(!before.isConnected,'non-walk refresh skipped')
      const prev=field.innerHTML;$('language').click();step(33,8);check(field.innerHTML!==prev,'next step used old language');states.push(sample())
      $('language').click();trip.state.hp--;trip.state.gold+=7;play.fieldUI();states.push(sample())
      // fieldEvents writes into the boss guide and action independently once per second.
      at(cell(43,1));events.update('walk',15,player,yaw)
      const cycle=trip.state.realWorld.bossCycles.lord_0, original={...cycle}
      Object.assign(cycle,{defeated:true,readyAt:Date.now()+(trip.state.serverClockOffset||0)+17000})
      for(const [seconds,t] of [[17,17],[11,19]]){
        if(seconds===11)cycle.readyAt-=6000
        events.update('walk',t,player,yaw)
        const guide=field.querySelector('.guide')
        check(guide.textContent.includes(seconds+' 秒'),'real boss ticker missing: '+guide.textContent)
        states.push(sample());play.fieldUI(true);check(!guide.isConnected,'boss HUD reuse suppressed')
        states.push(sample())
      }
      Object.assign(cycle,original);at(cell(33,6));return states
    },
    // Use the game's bound G action to travel through a two-way door.
    doorStart(){const gate=map.curtain.mirrors[0];at(gate.origin);check(trip.passage()?.end===gate.landing,'no door');return [where(),[0,gate.landing.id,gate.landing.cell]]},
    districtStart(){
      // Start from an already-open city gate. Both crossings go through the real G handler.
      window.hudDoorOnly=true;const gate=map.curtain.gate;gate.open=true;trip.state.roomExploration.outerWall|=gate.bit
      const p=map.ports.find(p=>p.to===1&&p.cell===gate.trigger);at(p.cell);check(trip.passage()===p,'closed gate')
      const back=trip.area(1).ports.find(q=>q.to===0&&q.room===p.dest&&q.dest===p.room)
      return [where(),[1,back.cell.id,back.cell.cell]]
    },
    lookoutStart(){at(map.zones.get(488).cells[0]);check(!trip.passage()&&viewFromRampart(),'no lookout')},
    where,sample,
    holdStart(){at(cell(33,6));document.activeElement.blur();const b=field.querySelector('.fieldMenu [data-act=deck]');
      window.heldHUD=b;const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      check(document.elementFromPoint(x,y)?.closest('button')===b,'unhittable deck');return {x,y}},
    holdCross(){step(33,8);return window.heldHUD.isConnected}
  }"""
assert game.count(renderer)==game.count(clock)==1,'entry seams changed'
mount='    Object.assign(world,buildCastle(layer,map,kit,lights))'
assert game.count(mount)==1
game=game.replace(renderer,stub).replace(clock,probe).replace(mount,"    if(window.hudDoorOnly){lift=null;return}\n"+mount)

@contextmanager
def serve(source):
    # Serve assets normally. Route interception can race Chromium's cancelled
    # portrait requests when a hit target is replaced or the equipment menu closes.
    class Assets(SimpleHTTPRequestHandler):
        def __init__(self,*a,**k): super().__init__(*a,directory=dist,**k)
        def log_message(self,*a): pass
        def do_GET(self):
            name=urlsplit(self.path).path
            if name not in ('/game.js','/play.js'): return super().do_GET()
            data=(game if name=='/game.js' else source).encode()
            self.send_response(200);self.send_header('Content-Type','text/javascript; charset=utf-8')
            self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
        def copyfile(self,src,dst):
            try: super().copyfile(src,dst)
            except (BrokenPipeError,ConnectionResetError): pass
    with ThreadingHTTPServer(('127.0.0.1',0),Assets) as server:
        worker=Thread(target=server.serve_forever,daemon=True);worker.start()
        try: yield 'http://127.0.0.1:'+str(server.server_port)
        finally: server.shutdown();worker.join()

def run(browser,source):
    with serve(source) as origin,browser.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=2,
                             reduced_motion='no-preference',service_workers='block') as ctx:
        ctx.add_init_script("Date.now=()=>1790000000000;Object.defineProperty(crypto,'getRandomValues',{value:a=>(a[0]=221,a)})")
        p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(origin+'/?lang=en')
        p.wait_for_function('!!window.walkHUD',timeout=75000)
        p.locator('#play').click()
        p.locator('#awakening .skip').click()
        p.wait_for_function("document.body.dataset.view==='walk'&&!document.querySelector('#awakening').open")
        p.evaluate("Promise.all([document.fonts.ready,...[...document.querySelectorAll('#journey img')].map(i=>i.decode())])")
        out=p.evaluate('walkHUD.route()')
        assert len(out['states'])==12
        extra=p.evaluate('walkHUD.guards()')
        door=p.evaluate('walkHUD.doorStart()')
        for expected in [door[1],door[0]]:
            p.keyboard.press('g');p.wait_for_function('w=>String(walkHUD.where())===String(w)',arg=expected)
            extra.append(p.evaluate('walkHUD.sample()'))
        p.evaluate('walkHUD.lookoutStart()')
        for looking in (True,False):
            p.keyboard.press('g')
            assert p.locator('#journey .lookout').count()==int(looking)
            extra.append(p.evaluate('walkHUD.sample()'))
        pt=p.evaluate('walkHUD.holdStart()');cdp=ctx.new_cdp_session(p)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pt]})
        assert not p.evaluate('walkHUD.holdCross()'),'held button survived movement'
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(150)
        menu=p.locator('#satchel');extra.append(menu.evaluate('d=>d.open'))
        if menu.evaluate('d=>d.open'): p.keyboard.press('Escape')
        p.locator('#configBtn').click()
        p.locator('#quality').select_option('0')
        p.locator('#restart').click();p.wait_for_function("document.body.dataset.view==='title'")
        p.locator('#play').click();p.wait_for_function("document.body.dataset.view==='walk'&&!document.querySelector('#awakening').open")
        extra.append(p.evaluate('walkHUD.sample()'))
        gate=p.evaluate('walkHUD.districtStart()')
        for expected in [gate[1],gate[0]]:
            p.keyboard.press('g');p.wait_for_function('w=>String(walkHUD.where())===String(w)',arg=expected)
            extra.append(p.evaluate('walkHUD.sample()'))
        p.wait_for_load_state('networkidle')
        assert not errors,errors
        digest=hashlib.sha256(json.dumps([out['states'],extra],sort_keys=True,ensure_ascii=False).encode()).hexdigest()
        return out['cost'],digest

with sync_playwright() as pw:
    def once(source):
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,
                args=['--disable-gpu','--disable-webgl','--disable-software-rasterizer','--disable-dev-shm-usage'])
        try: return run(browser,source)
        finally: browser.close()
    old,previous=once(base);new,current=once((dist/'play.js').read_text())
    assert current==previous,'HUD, journey/save state or input results differ'
    assert all(a<b for a,b in zip(new,old)),(old,new)
    print('Route: subtree writes, elements removed, elements added',old,'->',new,'; identical state',current)
