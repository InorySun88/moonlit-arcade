"""Time card library sorting through the shipped satchel in Chromium (no WebGL).
Optional developer dependencies: pip install playwright; playwright install chromium
Run: python bench-library-sort.py BASE_REV [--pairs 6]
Set CHROMIUM to an existing browser if desired. Both variants use the current
build, switching only deck-editor.js; the fixture uses in-memory saves.
"""
import argparse
import mimetypes
import os
import statistics
import subprocess
import threading
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('baseline', help='Git ref with the previous dist/deck-editor.js')
parser.add_argument('--pairs',type=int,default=6)
args=parser.parse_args()
ROOT=Path(__file__).resolve().parent
base=subprocess.check_output(['git','show','--end-of-options',args.baseline+':dist/deck-editor.js'],cwd=ROOT)
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*_):pass
    def do_GET(self):
        variant,_,path=unquote(urlsplit(self.path).path).lstrip('/').partition('/')
        p=Path(path or 'index.html')
        if variant not in ('base','edit') or p.is_absolute() or '..' in p.parts:return self.send_error(404)
        f=(ROOT/'dist'/p).resolve()
        if not f.is_relative_to(ROOT/'dist') or not f.is_file():return self.send_error(404)
        data=base if variant=='base' and path=='deck-editor.js' else f.read_bytes()
        if p.name=='index.html':
            data=data.replace(b'<script type="module" src="./game.js"></script>',b'')
        self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
        self.send_header('Cache-Control','public, max-age=3600');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
SETUP="""async mode=>{
 const {createJourney}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{createSatchel}=await import('./satchel.js')
 const [world,raw]=await Promise.all(['rules/world-map','area'].map(x=>fetch(x+'.json').then(r=>r.json())))
 const memory=new Map(),store={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
 const trip=createJourney(world,buildMap(raw),store,221,mode),open=createSatchel(trip,()=>{},()=>{})
 trip.begin();document.documentElement.classList.add('ready');open('gear');document.querySelector('[data-do="tab deck"]').click()
 const $=s=>document.querySelector(s),lib=$('#cardLibrary'),main=$('#deckList'),menu=$('#satchel'),order=$('#deckOrder'),kind=$('#deckFilter'),query=$('#deckSearch'),slot=$('#weaponSlot')
 const ev=(el,x)=>{el.value=x;el.dispatchEvent(new Event(el===query?'input':'change',{bubbles:true}))}
 const change=([k,v])=>k==='sort'?ev(order,v):k==='filter'?ev(kind,v):k==='search'?ev(query,v):k==='weapon'?ev(slot,v):$('[data-do="'+v+'"]').click()
 const tiles=()=>Array.from(lib.querySelectorAll('.deckTile')),ids=()=>tiles().map(e=>e.dataset.id),att=e=>[e.tagName,e.id,e.dataset.do,e.closest('.deckTile')?.dataset.id]
 const snap=()=>({ids:tiles().map((e,i)=>{if(e.dataset.index!==String(i))throw Error('wrong physical card index '+i);let b=e.querySelector('button.step');return [e.dataset.id,e.dataset.index,[...e.classList].sort().join(' '),e.draggable,b.disabled,b.hidden,b.title,b.getAttribute('aria-label'),e.querySelector('.deckFace').getAttribute('aria-label'),e.querySelector('.included').textContent,e.querySelector('img').getAttribute('src')]}),main:[...main.querySelectorAll('.deckTile')].map(e=>e.dataset.id),panel:[$('#deckPopup').open,$('#deckInspect').dataset.id,$('#deckInspect').innerHTML],filter:kind.value,query:query.value,order:order.value,chip:[...$('#deckChips').children].map(e=>[e.dataset.do,e.getAttribute('aria-pressed')]),qty:$('#librarySize').textContent,empty:lib.querySelector('.emptyDeck')?.textContent,focus:att(document.activeElement),scroll:[lib.scrollTop,main.scrollTop,$('#deckInspect .detailScroll')?.scrollTop],feedback:$('#deckStatus').textContent})
 const pool=[['sort','heat'],['sort','count'],['sort','new'],['sort','default']]
 const step=a=>{const before=tiles(),old=new Set(before.map(e=>e.querySelector('img'))),t=performance.now();change(a);void lib.offsetHeight;const ms=performance.now()-t,now=tiles();return [ms,now.reduce((n,e)=>n+!old.has(e.querySelector('img')),0),before.length,now.length]}
 const mem=()=>JSON.stringify([...memory]),before=mem()
 const pics=[...new Set([...menu.querySelectorAll('img')].map(el=>el.src))]
 await Promise.all(pics.map(async src=>{const im=new Image();im.src=src;await im.decode()}));await document.fonts.ready
 const sample=n=>{const start=ids().join(),out=[];for(let i=0;i<n;i++)for(const a of pool)out.push(step(a));if(ids().join()!==start||mem()!==before)throw Error('round trip changed library or saves');return out}
 window.libTest={trip,mem,before,change,snap,sample,tiles,att}
 return {mode,family:slot.value,choices:[...slot.options].map(o=>o.value),cards:ids().length,draft:main.querySelectorAll('.deckTile').length,images:pics.length}
}"""
CHECK="""async ()=>{
 const {trip,mem,before,change,snap,tiles}=libTest,$=s=>document.querySelector(s),lib=$('#cardLibrary'),kind=$('#deckFilter'),q=$('#deckSearch'),order=$('#deckOrder'),slot=$('#weaponSlot'),main=$('#deckList')
 const out=[],rec=()=>{void lib.offsetHeight;out.push(snap())},doit=(k,v)=>{change([k,v]);rec()}
 // Modal controls have their own visible focus, perform true pointer-inspection below.
 for(const [k,x] of [['sort','count'],['sort','heat'],['sort','new'],['sort','default'],['filter','finish'],['filter','deck'],['filter','soul'],['filter','monster'],['filter','all'],['search','月'],['search','月　 反'],['search','NO-SUCH-CARD'],['search',''],['click','filter link'],['filter','cold'],['filter','hot'],['click','unfilter']]){
   lib.scrollTop=lib.scrollHeight
   ;(k==='sort'?order:k==='search'?q:k==='filter'?kind:slot).focus({preventScroll:true});doit(k,x)
 }
 // A focused retained card must lose focus just as it did on a full result rebuild.
 const first=tiles()[3]||tiles()[0];first.querySelector('.deckFace').focus({preventScroll:true});doit('sort','heat')
 const baseSlot=slot.value,other=[...slot.options].map(x=>x.value).find(x=>x!==baseSlot)
 if(other){doit('weapon',other);doit('sort','heat');doit('weapon',baseSlot)}
 // Opening/closing details and changing an actual copy must keep physical order, counts, and saved state.
 const target=tiles().find(el=>!el.querySelector('.step').disabled)
 if(target){let sel=target.dataset.id;target.querySelector('.deckFace').click();rec();if($('#deckPopup').open){$('#deckPopup').close();await new Promise(requestAnimationFrame)}
   const one=tiles().find(el=>el.dataset.id===sel);one.querySelector('.step').click();rec();$('#deckEditor [data-do="undo"]').click();rec()
 }
 // Equal-length, unrelated result sets and sorted subgroups must use the right card faces.
 change(['click','unfilter'])
 for(const school of ['lotus','mirror','oboro']){
   if(!document.querySelector('[data-do="filter '+school+'"]'))continue
   doit('click','filter '+school);doit('sort','heat');doit('sort','count')
 }
 doit('click','unfilter')
 // Cover non-empty legacy/soul views with real catalog IDs acquired by a late collection.
 const {G}=await import('./rpg.js')
 for(const id of [...G.arsenal.base.filter(id=>id.startsWith('monster_')).slice(0,12),...G.forms.souls])trip.state.souls.red[id]=1
 for(const f of ['soul','monster','all']){doit('filter',f);doit('sort','new');doit('sort','default')}
 if(mem()!==before)throw Error('browsing or temporary edits wrote saves')
 return out
}"""
def med(xs):return round(statistics.median(xs),3)
with ThreadingHTTPServer(('127.0.0.1',0),Handler) as http,sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu','--disable-webgl','--disable-software-rasterizer','--no-sandbox'])
    print('Chromium',browser.version,flush=True)
    for width,height,mode in [(390,844,'all-cards'),(1440,900,'all-cards'),(390,844,'challenge')]:
        context=browser.new_context(viewport={'width':width,'height':height},has_touch=width<500)
        pages={};errors=[]
        for name in ('base','edit'):
            p=pages[name]=context.new_page()
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(f'http://127.0.0.1:{http.server_port}/{name}/')
            print(width,name,p.evaluate(SETUP,mode),flush=True)
        times={k:[] for k in pages}
        created={k:[] for k in pages}
        for p in pages.values():p.evaluate('libTest.sample(2)')
        for i in range(args.pairs):
            for name in (['base','edit'] if i%2==0 else ['edit','base']):
                p=pages[name];p.bring_to_front();xs=p.evaluate('libTest.sample(3)')
                assert all(x[2]==x[3] for x in xs),'sort changed membership size'
                times[name].append(med([x[0] for x in xs]))
                created[name].append(sum(x[1] for x in xs)//3)
        assert not any(created['edit']) and all(created['base']),'expected image identity reuse'
        print(width,mode,'batch medians (ms):',times,'overall:',[med(x) for x in times.values()],
              'new images per four sorts:',{k:med(v) for k,v in created.items()},flush=True)
        states={k:p.evaluate(CHECK) for k,p in pages.items()}
        assert len(states['base'])==len(states['edit'])
        for j,(a,b) in enumerate(zip(*states.values())):
            for k in a:
                if a[k]!=b.get(k):raise AssertionError((width,mode,j,k,str(a[k])[:750],str(b.get(k))[:750]))
        # Physical order and sequential navigation: for the normal keyboard path and
        # when a focused card itself is detached. Use native Tab rather than tabIndex.
        key_paths={}
        for k,p in pages.items():
            trace=[]
            for focus in ('sort','card'):
                p.locator('[data-do="unfilter"]').first.click()
                p.locator('#deckOrder').select_option('default')
                if focus=='sort':
                    p.locator('#deckOrder').focus()
                    p.keyboard.press('ArrowDown')
                else:
                    p.locator('#cardLibrary .deckFace').nth(3).focus()
                    p.evaluate("libTest.change(['sort','heat'])")
                trace.append(p.evaluate("libTest.att(document.activeElement)"))
                for key in ['Tab','Tab','Tab','Shift+Tab','Shift+Tab']:
                    p.keyboard.press(key)
                    trace.append(p.evaluate("libTest.att(document.activeElement)"))
            key_paths[k]=trace
        assert key_paths['base']==key_paths['edit'],(width,mode,key_paths)
        assert not errors,errors
        print(width,mode,len(states['base']),'matching state snapshots; 12 keyboard checkpoints; no page exceptions',flush=True)
        context.close()
    browser.close();http.shutdown()
