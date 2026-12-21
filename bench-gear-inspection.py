"""Compare equipment-row inspection in Chromium (optional: Python Playwright + Chromium).
CHROMIUM=/usr/bin/chromium python bench-gear-inspection.py <baseline-Git-revision>
Serves the shipped DOM, CSS, rules and satchel locally; only the 3D loop is excluded
from timed samples. --field-smoke runs the separate real-game test with a private test save.
"""
import argparse
import json
import os
import statistics
import subprocess
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('baseline')
parser.add_argument('--pairs', type=int, default=4)
parser.add_argument('--sizes', type=int, nargs='+', default=[24, 120])
parser.add_argument('--field-smoke', action='store_true')
args = parser.parse_args()
if args.pairs < 1 or any(n < 18 or n > 480 for n in args.sizes):
    parser.error('use at least one pair and inventory sizes 18–480')
old = subprocess.check_output(['git', 'show', '--end-of-options', args.baseline + ':dist/satchel.js'], cwd=ROOT)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


SETUP = """async n=>{
  const {G}=await import('./rpg.js')
  const variants={before:await import('./satchel.js?before'),after:await import('./satchel.js')}
  const s=G.newGame(221,'all-cards'),trip={state:s,dispatch:a=>G.dispatch(s,a)},slots=Object.keys(G.SLOT_NAMES)
  if(n<s.items.length||n>G.gearCapacity)throw Error('fixture inventory out of bounds')
  for(let i=0;s.items.length<n;i++){
    if(i>6*n)throw Error('could not fill fixture')
    const g=G.makeGear(s,0,slots[i%slots.length],['common','uncommon','rare','epic'][i%4])
    if(g)G.giveGear(s,g)
  }
  s.lv=20;s.gold=10000;s.materials=100;s.safe=true;G.syncStats(s)
  document.body.classList.add('ready')
  const one=q=>document.querySelector(q), list=()=>one('.gearList'), rows=()=>Array.from(list().children)
  const picked=()=>list().querySelector('.picked')?.dataset.do, info=()=>one('.gearInfo')
  const act=code=>one('[data-do="'+code+'"]').click()
  const pos=Math.floor(n/2)
  let commands
  window.variant=async key=>{
    const menu=one('#satchel');if(menu.open)menu.close()
    variants[key].createSatchel(trip,()=>{},()=>{})()
    const imgs=[...new Set([...menu.querySelectorAll('img')].map(i=>i.src))]
    await Promise.all(imgs.map(src=>{const i=new Image();i.src=src;return i.decode()}))
    await document.fonts.ready
    rows()[pos].scrollIntoView({block:'center'});commands=rows().slice(pos,pos+2).map(b=>b.dataset.do)
  }
  window.measure=async count=>{
    const times=[]
    for(let j=0;j<count;j++){
      await new Promise(requestAnimationFrame)
      const code=commands[j%2],b=one('[data-do="'+code+'"]'),y=list().scrollTop
      b.focus({preventScroll:true}) // native pointer/keyboard activation normally focuses the button first
      const t=performance.now(); b.click(); info().getBoundingClientRect(); times.push(performance.now()-t)
      if(picked()!==code||list().scrollTop!==y)throw Error('row selection/scroll changed')
    }
    return times
  }
  window.f={trip,act,list,rows,info,picked,get commands(){return commands}}
  return n
}"""

STATE = """async()=>{
  const {trip,list,info,picked}=f,s=trip.state, menu=document.querySelector('#satchel')
  const hex=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),
    b=>b.toString(16).padStart(2,'0')).join('')
  return [await hex(menu.innerHTML),await hex(JSON.stringify([s.items,s.equipment,s.gold,s.materials])),
    [...menu.querySelectorAll('.dress>section,.gearList')].map(e=>[e.scrollTop,e.scrollLeft]),
    picked(),document.activeElement.dataset.do||document.activeElement.tagName]
}"""


def parity(page, touch):
    snapshots = []
    row = page.locator('.gearList button').nth(17)
    code = row.get_attribute('data-do')
    uid = code.split(' ')[1]
    row.evaluate("el=>el.scrollIntoView({block:'center'})")
    page.evaluate("()=>{document.querySelector('.slots').scrollTop=1000;f.info().scrollTop=1000}")
    if touch:
        row.tap()
    else:
        row.focus()
        page.keyboard.press('Enter')
    assert page.evaluate('f.picked()') == code
    snapshots.append(page.evaluate(STATE))
    page.keyboard.press('Tab')
    snapshots.append(page.evaluate(STATE))
    # Some browsers do not focus a button on a tap. Also check a programmatic
    # activation while focus is in the detail pane that is about to be replaced.
    page.locator('.gearInfo button').first.focus()
    row.evaluate('e=>e.click()')
    page.keyboard.press('Shift+Tab')
    snapshots.append(page.evaluate(STATE))

    def act(code):
        page.locator(f'#satchel [data-do="{code}"]').click()
        snapshots.append(page.evaluate(STATE))

    act(f'break {uid}')
    assert page.locator(f'[data-do="salvage {uid}"]').count() == 1
    act(code)  # reselecting even the same gear must cancel the pending destructive action
    assert page.locator(f'[data-do="salvage {uid}"]').count() == 0
    act(f'upgrade {uid}')
    assert page.evaluate('uid=>f.trip.state.items.find(g=>g.uid===uid).upgrade', uid) == 1
    assert page.locator('#feedback').inner_text() == '已更新'
    act(code)
    assert page.locator('#feedback').inner_text() == ''
    slot = page.evaluate('uid=>f.trip.state.items.find(g=>g.uid===uid).slot', uid)
    act(f'equip {uid}')
    assert page.evaluate('s=>f.trip.state.equipment[s]', slot) == uid
    act(f'slot {slot}')
    act(f'unequip {slot}')
    act(f'break {uid}')
    act(f'salvage {uid}')
    assert not page.evaluate('uid=>f.trip.state.items.some(g=>g.uid===uid)', uid)
    act('all')
    page.keyboard.press('Escape')
    assert not page.locator('#satchel').evaluate('d=>d.open')
    return snapshots


def field_save():
    source = """import {readFileSync} from 'node:fs';import vm from 'node:vm'
const read=p=>readFileSync('dist/'+p,'utf8'),box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\\.\\/(rules\\/[^"]+)"/g))vm.runInContext(read(src),box)
globalThis.SoulGame=box.SoulGame
const {G,createJourney,saveSlot}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
const mem=new Map(),t=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),
  {getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},221)
t.begin();const s=t.state
for(let i=0;s.items.length<12;i++)G.giveGear(s,G.makeGear(s,0,Object.keys(G.SLOT_NAMES)[i%6],'common'))
s.cardRewards=[];s.lv=20;G.syncStats(s);t.save();const slot=saveSlot('all-cards')
console.log(JSON.stringify({slot,save:mem.get(slot)}))"""
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',source],cwd=ROOT))


def smoke(browser, url, store, touch):
    ctx = browser.new_context(viewport={'width': 390 if touch else 1440, 'height': 844 if touch else 900},
                              reduced_motion='reduce', has_touch=touch, is_mobile=touch, device_scale_factor=0.5)
    ctx.add_init_script(script='localStorage.setItem(' + json.dumps(store['slot']) + ',' + json.dumps(store['save']) + ')')
    page = ctx.new_page()
    try:
        page.goto(url, wait_until='domcontentloaded', timeout=120000)
        page.wait_for_selector('body.ready', timeout=120000)
        # Use the shipped Performance preset for this SwiftShader smoke. Keep
        # the actual field controls/input events; no module or renderer is replaced.
        page.locator('#quality').evaluate("e=>{e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}))}")
        def press(selector):
            target = page.locator(selector)
            (target.tap if touch else target.click)(force=True, timeout=60000)
        press('#play')
        page.wait_for_selector('#journey .fieldMenu [data-act="gear"]', timeout=60000)
        print('entered the game via '+('touch' if touch else 'mouse')+'; opening Equipment', flush=True)
        if touch:
            press('#journey .fieldMenu [data-act="gear"]')
        else:
            page.keyboard.press('b')
        rows = page.locator('#satchel[open] .gearList button')
        rows.first.wait_for(timeout=30000)
        row = rows.nth(3)
        code, name = row.get_attribute('data-do'), row.locator('b').inner_text()
        if touch:
            row.tap()
        else:
            row.focus(); page.keyboard.press('Space')
        assert page.locator('.gearList button.picked').get_attribute('data-do') == code
        assert page.locator('.gearInfo h3').inner_text() == name
        uid=code.split(' ')[1]
        press('.gearInfo [data-do="equip '+uid+'"]')
        assert page.locator('.gearList button.picked i').inner_text() == '穿戴中'
        assert page.locator('.slots b',has_text=name).count() >= 1
        assert page.evaluate('([key,uid])=>Object.values(JSON.parse(localStorage.getItem(key)).state.equipment).includes(uid)',[store['slot'],uid])
        page.keyboard.press('Escape')
        assert not page.locator('#satchel').evaluate('d=>d.open')
        print('field entry: '+('touch' if touch else 'B / Space / Escape')+' inspected/equipped '+code+' '+name, flush=True)
    finally:
        ctx.close()


with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=ROOT/'dist')) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    store = field_save() if args.field_smoke else None
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                 args=['--enable-webgl', '--enable-unsafe-swiftshader'] if args.field_smoke else ['--disable-gpu'])
    print('Chromium', browser.version, flush=True)
    for width, height, touch in [(390, 844, True), (1440, 900, False)]:
        if args.field_smoke:
            smoke(browser, url, store, touch)
            continue
        for n in args.sizes:
            runs = {'before': [], 'after': []}
            ctx = browser.new_context(viewport={'width': width, 'height': height}, has_touch=touch, is_mobile=touch)
            p = ctx.new_page()
            p.route('**/game.js', lambda r: r.fulfill(content_type='text/javascript', body=''))
            p.route('**/satchel.js?before', lambda r: r.fulfill(content_type='text/javascript', body=old))
            p.goto(url)
            p.evaluate(SETUP, n)
            for pair in range(args.pairs):
                for name in list(runs) if pair % 2 == 0 else reversed(runs):
                    p.evaluate('v=>variant(v)', name);p.evaluate('()=>measure(4)')
                    runs[name].append(statistics.median(p.evaluate('()=>measure(8)')))
            before, after = [round(statistics.median(v), 2) for v in runs.values()]
            print(f'{width}x{height}, {n} rows: {before} -> {after} ms | medians (ms):',
                  {k: [round(x, 2) for x in v] for k, v in runs.items()}, flush=True)
            results = []
            for name in runs:
                if name == 'after':
                    p.reload();p.evaluate(SETUP, n)
                p.evaluate('v=>variant(v)', name)
                live = p.evaluate('''()=>{const old=f.rows();f.act(f.commands[0]);return old.filter(b=>b.isConnected).length}''')
                assert live == (0 if name == 'before' else n), (name, live)
                results.append(parity(p,touch))
            for step,(a,b) in enumerate(zip(*results,strict=True)):
                assert a==b, (width,n,step,a,b)
            ctx.close()
    browser.close()
    server.shutdown()
