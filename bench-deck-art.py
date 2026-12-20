"""Pair main vs edited deck image requests on Chromium (no WebGL or live-site traffic).
Run: python bench-deck-art.py BASE_REV   (Playwright + Chromium; CHROMIUM can select a binary.)
Paths + fetch modes matter: Cloudflare's public, max-age=0, must-revalidate is the primary case.
Only the four already-resident painting textures are loaded; no heuristic timings or FPS estimates.
"""
import argparse
import hashlib
import mimetypes
import os
import subprocess
import threading
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

args = argparse.ArgumentParser(description=__doc__)
args.add_argument('baseline', help='Git ref before the deck image change')
base = args.parse_args().baseline
root = Path(__file__).resolve().parent
dist = root / 'dist'
original = subprocess.check_output(['git', 'show', '--end-of-options', base+':dist/deck-editor.js'], cwd=root)
decks = [('hammer', 'bells_4'), ('bow', 'falcon_2'), ('special', 'clock_6'), ('greatsword', 'lastlight_1')]
paintings = ['textures/painting%d.webp' % i for i in range(len(decks))]
cards = ['art/card_arts_'+name+'.webp' for _, name in decks]
tracked = set(paintings+cards)
sizes = [(dist/p).stat().st_size for p in paintings]
for p, c in zip(paintings, cards):
    assert (dist/p).read_bytes() == (dist/c).read_bytes(), (p, c)
events, phase = [], 'boot'


@lru_cache(None)
def asset(variant, path):
    data = original if (variant, path) == ('base', 'deck-editor.js') else (dist/path).read_bytes()
    if path == 'index.html':
        # Use the shipped DOM and native rule scripts without starting a WebGL renderer.
        data = data.replace(b'<script type="module" src="./game.js"></script>', b'')
    return data, '"'+hashlib.sha256(data).hexdigest()+'"'


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        parts = unquote(urlsplit(self.path).path).strip('/').split('/', 2)
        if len(parts) < 2:
            return self.send_error(404)
        variant, policy = parts[:2]
        p = parts[2] if len(parts) > 2 else 'index.html'
        f = (dist/p).resolve()
        if not f.is_relative_to(dist) or not f.is_file():
            return self.send_error(404)
        blocked = phase == 'hammer' and policy in ('fallback', 'both-missing') and (
            p == paintings[0] or policy == 'both-missing' and p == cards[0])
        data, etag = asset(variant, p)
        code = 404 if blocked else 304 if self.headers.get('If-None-Match') == etag else 200
        body = data if code == 200 else b''
        if p in tracked:
            events.append((phase, p, code, len(body), self.headers.get('Sec-Fetch-Mode')))
        self.send_response(code)
        self.send_header('Cache-Control', 'no-store' if policy in ('no-store', 'fallback', 'both-missing')
                         else 'public, max-age=0, must-revalidate')
        self.send_header('ETag', etag)
        self.send_header('Content-Type', mimetypes.guess_type(p)[0] or 'application/octet-stream')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass


setup = """async keys=>{
 const {loadTextures}=await import('./geometry.js'),{createJourney}=await import('./rpg.js'),
       {buildMap}=await import('./area.js'),{createSatchel}=await import('./satchel.js');
 const [world,area,maps]=await Promise.all([fetch('./rules/world-map.json').then(r=>r.json()),
   fetch('./area.json').then(r=>r.json()),loadTextures(keys)]);
 window.maps=maps; // The game's materials keep these source images alive.
 if(Object.values(maps).some(t=>t.image.naturalWidth!==720||t.colorSpace!=='srgb'||t.anisotropy!==4))throw Error('bad painting');
 const trip=createJourney(world,buildMap(area),undefined,221,'all-cards');trip.begin();
 document.body.classList.add('ready');document.body.dataset.view='walk';
 window.openDeck=createSatchel(trip,()=>{},()=>{});window.errs=new WeakMap();
 addEventListener('error',({target:t})=>{if(t.tagName==='IMG')errs.set(t,[...(errs.get(t)||[]),t.getAttribute('src')])},true);
}"""
pixels = """async el=>{
 await el.decode();const c=document.createElement('canvas');c.width=el.naturalWidth;c.height=el.naturalHeight;
 const ctx=c.getContext('2d');ctx.drawImage(el,0,0);const rgba=ctx.getImageData(0,0,c.width,c.height).data;
 return [c.width,c.height,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))).join(',')];
}"""
focus = """()=>{const t=document.activeElement;return [t.tagName,t.id,t.dataset.do,t.closest('.deckTile')?.dataset.id]}"""


def run(browser, server, variant, policy, width=1100):
    global phase
    with browser.new_context(viewport={'width': width, 'height': 800}) as context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        if policy == 'disabled':
            cdp = context.new_cdp_session(page)
            cdp.send('Network.enable')
            cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
        phase = 'boot'
        events.clear()
        page.goto(f'http://127.0.0.1:{server.server_port}/{variant}/{policy}/')
        page.evaluate(setup, ['painting%d' % i for i in range(4)])
        assert sorted(e[1] for e in events) == sorted(paintings)
        phase = 'katana'
        page.evaluate("()=>openDeck('deck')")
        slot = page.locator('#weaponSlot')
        assert slot.input_value() == 'katana'
        page.locator('#cardLibrary img').first.evaluate('el=>el.decode()')
        assert not any(e[0] == phase for e in events), 'No benefit claimed for the default deck'
        snaps = []
        for family, name in decks:
            phase = family
            slot.select_option(family)
            face = page.locator(f'#cardLibrary [data-id=arts_{name}] .deckFace')
            image = face.locator('img')
            image.scroll_into_view_if_needed()
            if policy in ('fallback', 'both-missing'):
                page.wait_for_function("""id=>{const e=document.querySelector('#cardLibrary [data-id='+id+'] img');
                    return e?.getAttribute('src')?.startsWith('./art/') && !e.hasAttribute('data-card-art') && e.complete}""", arg='arts_'+name)
                attempts, size, mode = image.evaluate("el=>[errs.get(el),el.naturalWidth,el.getAttribute('crossorigin')]")
                expected = ['./'+paintings[0]] + (['./'+cards[0]] if policy == 'both-missing' else [])
                assert attempts == expected and size == (0 if policy == 'both-missing' else 720) and mode is None
                assert any(e[1] == cards[0] and e[4] == 'no-cors' for e in events)
                # An additional error has nothing left to retry, even if the original is also unavailable.
                image.evaluate("el=>el.dispatchEvent(new Event('error'))")
                assert not image.get_attribute('data-card-art') and image.get_attribute('src') == './'+cards[0]
                break
            if policy == 'normal':
                pixel = image.evaluate(pixels)
                label = face.get_attribute('aria-label')
                face.focus()
                page.keyboard.press('Enter')
                details = '#deckPopup' if width <= 1130 else '#deckInspect'
                panel = page.locator(details+' .deckArt img')
                assert panel.evaluate(pixels) == pixel
                ui = page.locator(details).inner_text()
                langs = page.locator('#satchel').evaluate("e=>[e.lang,document.documentElement.lang]")
                if width <= 1130:
                    page.keyboard.press('Escape')
                path = [page.evaluate(focus)]
                for key in ('Tab', 'Shift+Tab'):
                    page.keyboard.press(key)
                    path.append(page.evaluate(focus))
                snaps.append((pixel, label, ui, langs, path))
            else:
                image.evaluate('el=>el.decode()')
        assert not errors, errors
        return list(events), snaps


with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--disable-gpu'])
    try:
        for width, policy in [(1100, 'normal'), (1280, 'normal'), (390, 'no-store'), (390, 'disabled')]:
            before, old_ui = run(browser, server, 'base', policy, width)
            after, new_ui = run(browser, server, 'edit', policy, width)
            assert old_ui == new_ui, (width, 'pixels, text, language metadata or keyboard focus changed')
            for n, (family, _) in enumerate(decks):
                old = [e for e in before if e[0] == family]
                new = [e for e in after if e[0] == family]
                assert [(e[1], e[2], e[3]) for e in old] == [(cards[n], 200, sizes[n])], (family, old)
                expected = [] if policy == 'normal' else [(paintings[n], 200, sizes[n])]
                assert [(e[1], e[2], e[3]) for e in new] == expected, (family, policy, new)
            print(width, policy, 'four image pairs: HTTP responses / full-body bytes',
                  (len(before), sum(e[3] for e in before)), '->', (len(after), sum(e[3] for e in after)), flush=True)
        for policy in ('fallback', 'both-missing'):
            run(browser, server, 'edit', policy)
            print(policy, 'original URL retried once per card image, no loop', flush=True)
    finally:
        browser.close()
        server.shutdown()
