"""Optional Chromium CPU check: CHROMIUM=/path/to/chromium python bench-walk-guide.py BASE.
Requires Python Playwright. Runs the shipped game offline with only WebGL draws
stubbed. The browser performs actual style/layout work; this is not an FPS test.
"""
import argparse
import json
import mimetypes
import os
from pathlib import Path
from statistics import median
import subprocess
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
dist = root / 'dist'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('base')
parser.add_argument('--pairs', type=int, default=3)
parser.add_argument('--frames', type=int, default=42)
parser.add_argument('--cpu', type=float, default=1)
args = parser.parse_args()
if min(args.pairs, args.frames, args.cpu) < 1:
    parser.error('pairs, frames and CPU rate must be at least one')
sources = [
    subprocess.check_output(['git', 'show', '--end-of-options', args.base + ':dist/game.js'], cwd=root).decode(),
    (dist / 'game.js').read_text(),
]
gpu = """{domElement:graphics,shadowMap:{},extensions:{has:()=>false},setPixelRatio(r){this.r=r},
 setSize(w,h){graphics.width=Math.floor(w*this.r);graphics.height=Math.floor(h*this.r)},
 getDrawingBufferSize(v){v.set(graphics.width,graphics.height)},setRenderTarget(){},render(){}}"""
hooks = """  bindInput()
  const testSample=()=>[player.x,player.y,player.z,yaw,direction.hidden,arrow.textContent,
    arrow.style.transform,targetName.textContent,document.activeElement.id,body.dataset.view]
  window.guideBench={
    reset(){reset(birth);trail=null;showRoute=true;wake();guide();draw(0);direction.focus()},
    frame(){draw(1/60,1/60)},sample:testSample,
    mirror(){
      const {origin,landing}=map.curtain.mirrors[0]
      trail={map,target:landing};player.set(origin.x,origin.h,origin.z);guide()
      const result=[testSample()];$('language').click();guide();result.push(testSample())
      player.set(landing.x,landing.h,landing.z);guide()
      if(!direction.hidden)throw Error('arrival did not hide the guide')
      return [...result,testSample(),$('toast').textContent]
    }
  }"""
cases = ('idle', 'turn', 'walk', 'cancel')
origin = 'https://walk-bench.invalid'
prep = """async which=>{
  guideBench.reset();
  if(which==='cancel')document.getElementById('wallGuide').click();
  const code={turn:'ArrowRight',walk:'KeyD'}[which];
  if(code)document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));
  await new Promise(requestAnimationFrame);
  document.getElementById('wallGuide').getBoundingClientRect();await new Promise(requestAnimationFrame);
}"""
frames = """async ([n,trace])=>{
  const snapshots=[];for(let i=0;i<n;i++){await new Promise(requestAnimationFrame);guideBench.frame();
    if(trace)snapshots.push(guideBench.sample())}
  await new Promise(requestAnimationFrame);return trace?snapshots:guideBench.sample()
}"""


def run(browser, variant, order, trace):
    source = sources[variant]
    for before, after in [
        ("new T.WebGLRenderer({canvas:graphics,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:true})", gpu),
        ('  bindInput()\n  requestAnimationFrame(animate)', hooks),
    ]:
        if source.count(before) != 1:
            raise ValueError('Game entry changed; update the benchmark seam.')
        source = source.replace(before, after)

    def route(r):
        u = urlsplit(r.request.url)
        path = (dist / (unquote(u.path).lstrip('/') or 'index.html')).resolve()
        if u.scheme + '://' + u.netloc != origin or not path.is_relative_to(dist):
            return r.abort()
        if path == dist / 'game.js':
            return r.fulfill(body=source, content_type='text/javascript')
        return r.fulfill(path=path, content_type=mimetypes.guess_type(path.name)[0]) if path.is_file() else r.fulfill(status=404)

    with browser.new_context(service_workers='block', viewport={'width': 390, 'height': 844},
                             reduced_motion='reduce') as ctx:
        ctx.route('**/*', route)
        ctx.add_init_script("Object.defineProperty(crypto,'getRandomValues',{value:a=>(a[0]=178,a)})")
        p = ctx.new_page()
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(origin)
        p.wait_for_function('!!window.guideBench')
        p.locator('#play').click()
        p.evaluate("async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('#journey img')].map(img=>img.decode()))}")
        p.wait_for_timeout(800)  # Do not time the initial portrait or loader settling.
        cdp = ctx.new_cdp_session(p)
        cdp.send('Performance.enable')
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': args.cpu})

        def metrics():
            return {m['name']: m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}

        proof, stats = {}, {}
        for case in order:
            p.evaluate(prep, case)
            a = metrics()
            proof[case] = p.evaluate(frames, [args.frames, trace])
            b = metrics()
            code = {'turn': 'ArrowRight', 'walk': 'KeyD'}.get(case)
            if code:
                p.evaluate("code=>document.activeElement.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))", code)
            stats[case] = [b[k] - a[k] for k in ('LayoutCount', 'RecalcStyleCount')]
            stats[case].append(sum(b[k] - a[k] for k in ('LayoutDuration', 'RecalcStyleDuration')) * 1000)
        if trace:
            proof['mirror/arrival'] = p.evaluate('guideBench.mirror()')
        if errors:
            raise RuntimeError(errors)
        return proof, stats


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,
                                 args=['--disable-gpu', '--disable-webgl', '--disable-software-rasterizer'])
    try:
        samples = []
        for i in range(-1, args.pairs):  # First pair checks every frame and is not timed.
            order = cases[i % len(cases):] + cases[:i % len(cases)]
            variants = (1, 0) if i % 2 else (0, 1)
            row = {v: run(browser, v, order, i < 0) for v in variants}
            if row[0][0] != row[1][0]:
                raise AssertionError('Guide, movement, focus, or route messages differed from baseline.')
            if i >= 0:
                samples.append(row)
        for case in cases:
            base, candidate = ([round(median(p[v][1][case][k] for p in samples), 3) for k in range(3)] for v in (0, 1))
            print(case, json.dumps(dict(metrics=['layouts', 'styleRecalcs', 'styleLayoutMs'], base=base, candidate=candidate)))
    finally:
        browser.close()
