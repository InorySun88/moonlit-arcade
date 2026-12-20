"""Optional entry regression: CHROMIUM=/path/to/chromium python check-stair-camera.py.
Requires Python Playwright. Only the WebGL draw target and clock are replaced;
the shipped entry, map tour, controls, collisions, pose and camera run as usual.
"""
import math
import mimetypes
import os
import shutil
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parent / 'dist'
url = 'https://stair-check.invalid/'
game = (dist / 'game.js').read_text()
renderer = "new T.WebGLRenderer({canvas:graphics,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:true})"
cpu = """({domElement:graphics,shadowMap:{},extensions:{has:()=>false},setPixelRatio(r){this.r=r},
 setSize(w,h){graphics.width=w*this.r;graphics.height=h*this.r},
 getDrawingBufferSize(v){return v.set(graphics.width,graphics.height)},setRenderTarget(){},render(){}})"""
clock = '  bindInput()\n  requestAnimationFrame(animate)'
probe = """  bindInput()
  window.stepStair=(n,dt=1/60)=>Array.from({length:n},()=>{
    draw(dt,dt)
    const back=camera.position
    return [player.y,Math.asin(camera.getWorldDirection(V()).y),pitch,
      V(player.x,player.y+1.68,player.z).project(camera).y,
      back.y-map.floor(back.x,back.z,false,player.y),
      Math.hypot(back.x-player.x,back.z-player.z),yaw,currentRoom]
  })"""
assert game.count(renderer) == game.count(clock) == 1
game = game.replace(renderer, cpu).replace(clock, probe)


def serve(route):
    name = unquote(urlsplit(route.request.url).path).lstrip('/') or 'index.html'
    if name == 'game.js':
        return route.fulfill(body=game, content_type='text/javascript')
    p = (dist / name).resolve()
    if p.is_relative_to(dist) and p.is_file():
        return route.fulfill(path=str(p), content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream')
    return route.fulfill(status=404, body='not found')


def check(browser, area, room, bearing, mobile):
    ctx = browser.new_context(viewport=dict(width=390 if mobile else 850, height=700 if mobile else 490),
                              has_touch=mobile, is_mobile=mobile, device_scale_factor=1)
    errors = []
    ctx.route(url + '**', serve)
    page = ctx.new_page()
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(f'{url}?map={area:02}&room={room}', wait_until='domcontentloaded')
    page.wait_for_function('!!window.stepStair', timeout=60000)
    frames = lambda n, dt=1/60: page.evaluate('([n,d])=>stepStair(n,d)', [n, dt])

    def face(angle):
        delta = angle - frames(1)[0][6]
        delta = math.atan2(math.sin(delta), math.cos(delta))
        if abs(delta) < 1e-8:
            return
        k = 'ArrowRight' if delta > 0 else 'ArrowLeft'
        n = math.ceil(abs(delta) * 60 / 1.58)
        page.keyboard.down(k)
        frames(n, abs(delta) / (n * 1.58))
        page.keyboard.up(k)

    face(bearing)
    start = frames(12)[-1]
    assert start[7] == room
    page.keyboard.press('Shift')
    assert page.locator('#run').get_attribute('aria-pressed') == 'true'
    page.keyboard.down('w')
    down = frames(100)
    page.keyboard.up('w')
    down += frames(40)  # brake, then stand on a flight
    assert down[-1][0] < start[0] - 4
    assert all(abs(s[1]-s[2]) < 1e-6 for s in down), 'the rendered pitch left the selected angle'
    assert all(abs(s[3]) < 1 and s[4] > .23 for s in down), 'head out of view or camera in the treads'
    assert max(abs(b[5]-a[5]) for a, b in zip(down, down[1:])) < .2, 'camera distance jumped'

    if mobile:
        cdp = ctx.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent', dict(type='touchStart', touchPoints=[dict(x=268, y=365)]))
        cdp.send('Input.dispatchTouchEvent', dict(type='touchMove', touchPoints=[dict(x=268, y=343)]))
        cdp.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
    else:
        page.keyboard.down('ArrowUp')
        frames(6)
        page.keyboard.up('ArrowUp')
    manual = frames(1)[0]
    assert manual[2] > start[2] + .08 and abs(manual[1]-manual[2]) < 1e-6
    face(bearing + math.pi)
    page.keyboard.down('w')
    up = frames(116)
    page.keyboard.up('w')
    assert up[-1][0] >= start[0] - .05 and all(abs(s[1]-manual[2]) < 1e-6 for s in up)
    assert not errors, errors
    ctx.close()
    print(f'{area:02}/{room}: descended, stopped, looked and climbed back')


if __name__ == '__main__':
    chrome = os.environ.get('CHROMIUM') or shutil.which('chromium')
    with sync_playwright() as pw, pw.chromium.launch(executable_path=chrome, args=[
            '--disable-gpu', '--disable-webgl', '--disable-software-rasterizer']) as browser:
        check(browser, 1, 87, math.pi/2, False)
        check(browser, 2, 97, 0, True)
