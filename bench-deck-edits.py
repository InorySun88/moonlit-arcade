"""Compare one-card edits with the baseline deck editor in a real Chromium DOM.

Optional development tool: pip install playwright; playwright install chromium
python bench-deck-edits.py 20a0cbb983c496d8db37960c6ee2a734ac3b31e1
Set CHROMIUM to use an existing browser. No game files or saves are written.
"""
import argparse
import json
import os
import statistics
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('baseline', help='Git revision with the same game, before the change')
parser.add_argument('--pairs', type=int, default=6)
args = parser.parse_args()
baseline = subprocess.check_output(
    ['git', 'show', '--end-of-options', args.baseline + ':dist/deck-editor.js'], cwd=ROOT)


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        variant, _, asset = unquote(urlsplit(self.path).path).lstrip('/').partition('/')
        if variant not in ('base', 'edit') or '..' in asset.split('/'):
            return self.send_error(404)
        path = (DIST / (asset or 'index.html')).resolve()
        if not path.is_relative_to(DIST) or not path.is_file():
            return self.send_error(404)
        data = path.read_bytes()
        if path == DIST / 'index.html':
            # Keep the shipped markup, CSS and rule scripts; isolate the menu from 3D rendering.
            data = data.replace(b'<script type="module" src="./game.js"></script>', b'')
        if variant == 'base' and asset == 'deck-editor.js':
            data = baseline
        self.send_response(200)
        self.send_header('Content-Type', self.guess_type(str(path)))
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


SETUP = """async () => {
  const {createJourney}=await import('./rpg.js'),{buildMap}=await import('./area.js')
  const {createSatchel}=await import('./satchel.js')
  const [world,raw]=await Promise.all(['rules/world-map','area'].map(x=>fetch(x+'.json').then(r=>r.json())))
  const memory=new Map(),store={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
  const trip=createJourney(world,buildMap(raw),store,221)
  trip.begin()
  const open=createSatchel(trip,()=>{},()=>{})
  document.documentElement.classList.add('ready')
  open('gear')
  document.querySelector('[data-do="tab deck"]').click()
  const main=document.querySelector('#deckList'),lib=document.querySelector('#cardLibrary')
  const ids=()=>[...main.querySelectorAll('.deckTile')].map(e=>e.dataset.id)
  const last=ids().at(-1)
  const images=[...new Set([...document.querySelectorAll('#deckEditor img')].map(el=>el.src))]
  await Promise.all(images.map(async src=>{const img=new Image();img.src=src;await img.decode()}))
  await document.fonts.ready
  const plus=()=>[...lib.children].find(el=>el.dataset.id===last).querySelector('.step')
  window.sample=async n=>{
    const start=ids().join(),times=[]
    for(let i=0;i<n;i++)for(const adding of [false,true]){
      await new Promise(requestAnimationFrame)
      const b=adding?plus():main.lastElementChild.querySelector('.step')
      if(!b||b.disabled)throw Error('invalid workload')
      const t=performance.now(); b.click(); void main.offsetHeight; times.push(performance.now()-t)
    }
    if(ids().join()!==start)throw Error('draft changed after inverse edits')
    return times
  }
  window.fixture={ids,main,lib,trip,open,store}
  return {cards:ids().length,library:lib.children.length,images:images.length}
}"""

CHECK = """async () => {
  const {ids,main,lib,trip,open}=window.fixture, $=s=>document.querySelector(s)
  const act=code=>$('[data-do="'+code+'"]').click(), mainStep=i=>main.children[i].querySelector('.step')
  const event=e=>e.dispatchEvent(new Event('change',{bubbles:true}))
  const out=[],record=()=>{
    const tiles=[...main.querySelectorAll('.deckTile')],list=ids()
    if(tiles.some((e,i)=>e.dataset.index!==String(i)||!e.draggable))throw Error('wrong tile index/drag state')
    for(const e of lib.querySelectorAll('.deckTile')){
      const n=list.filter(k=>k===e.dataset.id).length
      if(e.querySelector('.included').textContent!==(n?'×'+n:''))throw Error('stale library count')
    }
    out.push([list,$('#deckCount').textContent,$('#deckStatus').textContent,$('#deckInspect').dataset.id,
      $('#deckState').textContent,$('[data-do="apply"]').disabled,
      document.activeElement.closest('#deckList .deckTile')?.dataset.index??null])
  }
  const original=ids().join()
  mainStep(2).focus();mainStep(2).click();record()
  if(document.activeElement!==mainStep(2))throw Error('focus lost after middle removal')
  act('undo');record();if(ids().join()!==original)throw Error('undo')
  act('redo');record()
  const slot=$('#weaponSlot'),initial=slot.value
  slot.value=slot.options[1].value;event(slot);record();slot.value=initial;event(slot);record()
  act('clear');record();if(!main.querySelector('.emptyDeck'))throw Error('empty state')
  const add=lib.querySelector('.step:not(:disabled)');add.click();record();mainStep(0).click();record()
  act('reset');record();if(ids().join()!==original)throw Error('reset')
  const preset=$('#deckPreset');preset.value='oboro';event(preset);record()
  const duplicate=ids().findIndex((id,i,a)=>a.indexOf(id)<i)
  if(duplicate<0)throw Error('missing duplicate fixture')
  mainStep(duplicate).click();record()
  const beforeInspect=ids(),id=beforeInspect[3],tile=main.children[3]
  tile.querySelector('.deckFace').click()
  const panel=$('#deckPopup').open?$('.popupDetail'):$('#deckInspect')
  panel.querySelector('.removeCopy').click();record()
  const expected=beforeInspect.slice();expected.splice(expected.lastIndexOf(id),1)
  if(ids().join()!==expected.join())throw Error('inspector did not remove last matching copy')
  if($('#deckPopup').open){$('#deckPopup').close();await new Promise(requestAnimationFrame)}
  act('reset');mainStep(3).click();record()
  const saved=ids().join();if($('[data-do="apply"]').disabled)throw Error('save unavailable')
  act('apply');record();if(trip.state.loadouts[initial].join()!==saved)throw Error('wrong saved deck')
  return out
}"""

with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    print('Chromium', browser.version, flush=True)
    for width, height in [(390, 844), (1440, 900)]:
        context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=width < 500)
        pages, samples = {}, {'base': [], 'edit': []}
        for name in samples:
            page = pages[name] = context.new_page()
            page.goto(f'http://127.0.0.1:{server.server_port}/{name}/')
            print(width, name, page.evaluate(SETUP), flush=True)
            page.evaluate('n=>sample(n)', 3)
        for i in range(args.pairs):
            for name in (['base', 'edit'] if i % 2 == 0 else ['edit', 'base']):
                page = pages[name]
                page.bring_to_front()
                times = page.evaluate('n=>sample(n)', 8)
                samples[name].append(statistics.median(times))
        for name, values in samples.items():
            print(width, name, 'paired-run medians (ms)', json.dumps([round(x,2) for x in values]),
                  'median', round(statistics.median(values),2), flush=True)
        for name, page in pages.items():
            churn = page.evaluate('''async () => {
              const records=[],observer=new MutationObserver(rs=>records.push(...rs))
              observer.observe(fixture.main,{childList:true});await sample(1)
              records.push(...observer.takeRecords());observer.disconnect()
              return records.reduce(([a,r],m)=>[a+m.addedNodes.length,r+m.removedNodes.length],[0,0])
            }''')
            print(width, name, 'main tiles added/removed for minus then plus', churn, flush=True)
            if name == 'edit' and churn != [1, 1]:
                raise AssertionError('unrelated main grid tiles changed')
        assert pages['base'].evaluate(CHECK) == pages['edit'].evaluate(CHECK), 'editor states differ'
        context.close()
    browser.close()
    server.shutdown()
