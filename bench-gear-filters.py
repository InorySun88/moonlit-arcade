"""Optional Chromium check: CHROMIUM=/path/to/chromium python bench-gear-filters.py HEAD^
Real equipment, icons, rules, modal and CSS, without the field's 3D loop. Times are
renderer-thread CPU per six filters, not input latency or FPS. --pairs 0 tests behavior only.
"""
import argparse
import json
import os
import re
import statistics
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
dist = root / 'dist'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('baseline')
parser.add_argument('--sizes', type=int, nargs='+', default=[120, 480])
parser.add_argument('--pairs', type=int, default=5)
parser.add_argument('--desktop', action='store_true', help='use a 1280x720 keyboard-only desktop')
parser.add_argument('--mode', choices=['all-cards', 'challenge'], default='all-cards')
args = parser.parse_args()
if args.pairs < 0 or any(not 18 <= n <= 480 for n in args.sizes):
    parser.error('use nonnegative pairs and inventory sizes 18–480')
old = subprocess.check_output(['git', 'show', '--end-of-options', args.baseline+':dist/satchel.js'], cwd=root)
index = (dist/'index.html').read_text()
entry = ('<!doctype html><meta charset=utf-8>'+re.search(r'<meta name="viewport"[^>]*>',index)[0]+
         ''.join(re.findall(r'<link rel="stylesheet"[^>]*>',index))+'<body class="ready" data-view="field">'+
         re.search(r'<dialog id="satchel"[^>]*></dialog>',index)[0]+
         ''.join(re.findall(r'<script src="\./rules/[^"]+"></script>',index))).encode()


class Assets(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(dist), **kw)

    def do_GET(self):
        path = urlsplit(self.path)
        if path.path == '/bench':
            data, mime = entry, 'text/html; charset=utf-8'
        elif path.path == '/satchel.js' and path.query == 'before':
            data, mime = old, 'text/javascript'
        else:
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


setup = """async ([n,mode])=>{
 const {G}=await import('./rpg.js'),mods={before:await import('./satchel.js?before'),after:await import('./satchel.js')};
 const fixture=G.newGame(221,mode),slots=Object.keys(G.SLOT_NAMES);fixture.zone=1;
 const sword=G.makeGear(fixture,0,'weapon','common','刀','solo_katana_01');G.giveGear(fixture,sword);
 if(!G.dispatch(fixture,{type:'equip',uid:sword.uid}).ok)throw Error('initial equip');
 for(let i=0;fixture.items.length<n;i++){
   if(i>n*8)throw Error('could not fill inventory');
   G.giveGear(fixture,G.makeGear(fixture,1,slots[i%slots.length],['common','uncommon','rare','epic'][i%4]));
 }
 Object.assign(fixture,{lv:20,gold:9900,materials:120,safe:true});G.syncStats(fixture);
 const menu=document.querySelector('#satchel'),q=x=>menu.querySelector(x),rack=()=>q('.gearList'),rows=()=>Array.from(rack().querySelectorAll('button'));
 const commands=['slot weapon','slot armor','all','slot boots','slot accessory','all'];
 const act=cmd=>q('[data-do="'+cmd+'"]').click(), layout=()=>rack().getBoundingClientRect().height;
 const hash=async t=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))),b=>b.toString(16).padStart(2,'0')).join('');
 let s,open,tracked=false,stats=0;const orig=G.gearStats;G.gearStats=(...a)=>{if(tracked)stats++;return orig(...a)};
 async function start(name){
   if(menu.open){const closed=new Promise(f=>menu.addEventListener('close',f,{once:true}));menu.close();await closed}
   s=structuredClone(fixture);open=mods[name].createSatchel({state:s,dispatch:a=>G.dispatch(s,a)},()=>{},()=>{});open();layout();
   const icons=new Set(Array.from(menu.querySelectorAll('img'),i=>i.src));
   await Promise.all(Array.from(icons,src=>{const im=new Image();im.src=src;return im.decode()}));await document.fonts.ready;
 }
 async function snapshot(){return [await hash(menu.innerHTML),await hash(JSON.stringify(s)),
   [menu,...menu.querySelectorAll('.dress>section,.gearList')].map(e=>[e.scrollTop,e.scrollLeft]),
   document.activeElement.dataset.do||document.activeElement.id||document.activeElement.tagName]}
 async function verify(){
   const first=new Set(rows()),prior=JSON.stringify(s),snaps=[];let visible=0,reused=0;stats=0;tracked=true;
   for(const c of commands){act(c);layout();const v=rows();visible+=v.length;reused+=v.filter(b=>first.has(b)).length;snaps.push(await snapshot())}
   tracked=false;if(prior!==JSON.stringify(s))throw Error('filter mutated game state');
   return {visible,reused,stats,snaps}
 }
 function run(count){let h=0;for(let i=0;i<count;i++)for(const c of commands){act(c);h+=layout()}return h}
 window.f={start,verify,run,act,snapshot,get state(){return s},get open(){return open}};
}"""


def edit_route(page,touch):
    """Reused rows must stop at selection, mutation, close/reopen and focus boundaries."""
    def state():
        return page.evaluate('f.snapshot()')
    def activate(code):
        button=page.locator('#satchel [data-do="'+code+'"]')
        if touch:
            button.tap()
        else:
            button.focus();page.keyboard.press('Enter')
        snaps.append(state())
    snaps=[]
    uid=page.evaluate("f.state.items.filter(g=>g.slot==='armor'&&g.uid!==f.state.equipment.armor).at(-1).uid")
    page.evaluate("document.querySelector('.gearList').scrollTop=400;document.querySelector('.slots').scrollTop=50")
    activate('slot armor')
    page.keyboard.press('Tab');snaps.append(state())
    page.keyboard.press('Shift+Tab');snaps.append(state())
    activate('view '+uid)
    activate('all')
    assert page.locator('.gearList .picked').get_attribute('data-do')=='view '+uid
    activate('break '+uid)
    activate('slot armor')
    assert not page.locator('[data-do^="salvage "]').count()
    activate('view '+uid)
    activate('upgrade '+uid)
    assert page.evaluate("id=>f.state.items.find(g=>g.uid===id).upgrade",uid)==1
    activate('equip '+uid)
    assert page.evaluate('f.state.equipment.armor')==uid
    activate('unequip armor')
    activate('break '+uid)
    activate('salvage '+uid)
    assert not page.evaluate("id=>f.state.items.some(g=>g.uid===id)",uid)
    activate('all')
    page.keyboard.press('Escape');assert not page.locator('#satchel').evaluate('d=>d.open')
    page.evaluate('f.open()');snaps.append(state())
    return snaps


with ThreadingHTTPServer(('127.0.0.1',0),Assets) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-gpu'])
    print('Chromium',browser.version,args.mode,flush=True)
    for n in args.sizes:
        touch=not args.desktop
        viewport={'width':915,'height':412} if touch else {'width':1280,'height':720}
        with browser.new_context(viewport=viewport,has_touch=touch,is_mobile=touch) as context:
            page=context.new_page();page.goto(f'http://127.0.0.1:{server.server_port}/bench')
            page.evaluate(setup,[n,args.mode])
            cdp=context.new_cdp_session(page);cdp.send('Performance.enable',{'timeDomain':'threadTicks'})
            def metrics():
                return {m['name']:m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
            controls=[];stat_calls=[]
            for side in ['before','after']:
                page.evaluate('k=>f.start(k)',side);v=page.evaluate('f.verify()')
                controls.append(v.pop('snaps'))
                print(n,side,v,flush=True)
                assert v['reused']==(v['visible'] if side=='after' else 0),v
                stat_calls.append(v['stats']);controls[-1].extend(edit_route(page,touch))
            assert stat_calls[1]<stat_calls[0],stat_calls
            assert controls[0]==controls[1],'modal, focus, scroll or game state differs'
            results={'before':[],'after':[]}
            for i in range(args.pairs):
                for side in (['before','after'] if i%2==0 else ['after','before']):
                    page.evaluate('k=>f.start(k)',side);page.evaluate('f.run(1)')
                    page.evaluate('new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)))')
                    a=metrics();h=page.evaluate('f.run(2)');b=metrics()
                    assert h>0
                    results[side].append([round((b[k]-a[k])*500,2) for k in ['TaskDuration','ScriptDuration']])
            if args.pairs:
                saved=[round(statistics.median(100*(1-b[k]/a[k]) for a,b in zip(*results.values())),1) for k in (0,1)]
                print(n,'[task, script] ms / six filters',json.dumps(results),'median paired % saved',saved,flush=True)
    browser.close()
