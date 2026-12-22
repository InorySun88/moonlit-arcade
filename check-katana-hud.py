"""Optional Chromium smoke: real deck editor, practice shortcuts and combat HUD.
CHROMIUM=/path/to/chromium python3 check-katana-hud.py (requires Python Playwright).
Only the 3D field and duel animation drivers are excluded; no card effect or input is mocked.
"""
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(__file__).resolve().parent/'dist')));Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':1024,'height':600},reduced_motion='reduce')
 # Only the castle WebGL/additional animation driver is omitted: original HTML,
 # CSS, canonical classic data/rules, editor, battle views and input are unchanged.
 errors=[]
 pg.on('pageerror',lambda err:errors.append(err.stack))
 pg.route('**/game.js',lambda route:route.fulfill(content_type='text/javascript',body=''))
 pg.goto('http://127.0.0.1:%d/'%server.server_port,wait_until='domcontentloaded',timeout=90000)
 pg.evaluate("""async()=>{
   const {G,createJourney}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{createPlay}=await import('./play.js');
   const fetchJ=async p=>(await fetch(p)).json();const j=createJourney(await fetchJ('./rules/world-map.json'),buildMap(await fetchJ('./area.json')),null,913721,'all-cards');j.begin();
   document.body.classList.add('ready');document.querySelector('#load').hidden=true;document.querySelector('#title').hidden=true;
   const no=()=>{},duel={nextForm:"胧太刀 1",active:false,locked:false,begin(cb,t){this.active=true;this.cb=cb},run(ev){this.cb.complete()},skip(){},equip(){},close(){this.active=false}}
   const play=createPlay({trip:j,duel,viewFromRampart:no,pickFloor:no,crossBridge:no,climbLadder:no,dropToRoof:no,pray:no,release:no,reset:no,hint:no,pass:no,attack:no,sound:no,effect:no,preferences:no,translate:(en,cn)=>cn||en});
   play.fieldUI();window.addEventListener('keydown',e=>play.key(e));
 }""")
 pg.keyboard.press('j');sel=pg.locator('#weaponSlot');sel.wait_for(state='attached')
 pg.locator('[data-do="inspect katana_basic"]').first.evaluate('e=>e.click()');desc=pg.locator('#deckInspect').text_content()
 assert '气刃' in desc and '12%' in desc
 pg.locator('[data-do="practice"]').evaluate('e=>e.click()');m=pg.get_by_role('meter',name='气刃槽');m.wait_for(state='attached');assert m.get_attribute('aria-valuenow')=='0'
 pg.select_option('#stylePick','oboro')
 for name in ['漩涡','漩涡','胧太刀','胧太刀','胧步']:
  options=pg.locator('#hand button').evaluate_all("es=>es.map(e=>[e.dataset.name,e.dataset.i])")
  i=next((o[1] for o in options if o[0]==name or name in o[0]),None)
  if i is None:raise Exception(str(options))
  pg.keyboard.press(str(int(i)+1))
  chooser=pg.locator('#mirrorChoice[open] [data-choice]').first
  if chooser.count():chooser.evaluate('e=>e.click()')
  print(name,m.inner_text(),flush=True)
 assert '白刃' in m.inner_text() and m.get_attribute('aria-valuenow')!='100'
 assert pg.locator('.heatGauge[aria-label="武器热量"]').get_attribute('aria-valuetext').startswith('0%，上限200%')
 print('Chromium '+b.version+': original deck editor, card details, practice input, both heat counters and spirit rank HUD passed.',flush=True)
 assert not errors,errors
 b.close()
