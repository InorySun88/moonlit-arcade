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
      Math.hypot(back.x-player.x,back.z-player.z),yaw,currentRoom,player.x,player.z,back.y-player.y,
      map.clear(back.x,back.z,.24,back.y-player.y,player.y)]
  })
  window.stairCrown=()=>{
    // Project the real posed hair/head, not just the character origin.
    hero.root.updateMatrixWorld(true)
    const p=V()
    let count=0,top=-Infinity,shoulder=-Infinity
    hero.root.traverse(m=>{
      if(!m.isSkinnedMesh||!m.visible)return
      const a=m.geometry.attributes.position
      for(let i=0;i<a.count;i++){
        const y=a.getY(i)
        if(y<168&&(y<139||y>151))continue
        m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld).project(camera)
        if(y>=168){top=Math.max(top,p.y);count++}
        else shoulder=Math.max(shoulder,p.y)
      }
    })
    return [count,top,shoulder]
  }"""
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


def entry(browser, area, room, mobile, width, height):
    ctx = browser.new_context(viewport=dict(width=width, height=height),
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
            return frames(1)
        k = 'ArrowRight' if delta > 0 else 'ArrowLeft'
        n = math.ceil(abs(delta) * 60 / 1.58)
        page.keyboard.down(k)
        result = frames(n, abs(delta) / (n * 1.58))
        page.keyboard.up(k)
        return result

    return ctx, page, frames, face, errors


def check(browser, area, room, bearing, mobile):
    width, height = (390, 700) if mobile else (850, 490)
    ctx, page, frames, face, errors = entry(browser, area, room, mobile, width, height)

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


def geometry_case(browser, name, area, room, bearing, mobile=False):
    width, height = (392, 725) if mobile else (900, 520)
    ctx, page, frames, face, errors = entry(browser, area, room, mobile, width, height)

    def move(n, *keys, dt=1/60):
        for k in keys:
            page.keyboard.down(k)
        result = frames(n, dt)
        for k in keys:
            page.keyboard.up(k)
        return result

    def delta(rows, col):
        return max(abs(b[col]-a[col]) for a, b in zip(rows, rows[1:]))

    for field, val in [('cameraDistance', 5.4), ('lens', 30 if name == 'crop' else 48)]:
        page.locator('#'+field).evaluate(
            "(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}", val)
    face(bearing)
    frames(18)
    page.keyboard.press('Shift')
    if name == 'crop':
        move(82, 'w')
        feet = frames(32)[-1]
        count, top, _ = page.evaluate('stairCrown()')
        assert feet[7] == 99 and 10.19 < feet[0] < 10.22
        assert abs(feet[1]-feet[2]) < 1e-6
        assert count and top < .97, 'the 30° lens cuts off the character on the first flight'
    elif name == 'rail':
        # Descend next to the solid landing and turn right at the stop.
        for n, keys in [(200, 'w'), (55, ''), (70, 'd'), (38, ''), (95, 'aw'), (80, 'a'),
                        (48, ''), (400, 'w'), (60, '')]:
            feet = move(n, *keys)[-1]
        assert math.dist([feet[8], feet[0], feet[9]], [2.4223, 29.6738, -293.411]) < .01
        turn = move(120, 'ArrowRight', dt=math.pi/(120*1.58))
        assert all(abs(f[1]-f[2]) < 1e-6 for f in turn)
        assert turn[40][4] > .23 and turn[40][5] > 1.2, 'camera crossed the solid landing or hid the player'
        assert -1 < turn[40][3] < 1, 'rail clearance hid the character'
        assert delta(turn, 5) < .21 and delta(turn, 10) < .23, 'stair camera jumped while turning'
    else:
        approach = move(250, 'w')
        frames(60)
        turn = move(120, 'ArrowRight', dt=math.pi/(120*1.58))
        if name == 'side':
            assert math.dist([turn[43][8], turn[43][0], turn[43][9]], [15.2, 0, -437.69259]) < .01
            assert delta(turn, 5) < .56 and turn[43][5] > 4.25, 'off-flight orbit retracted at the side of the stair'
        elif name == 'flat':
            assert abs(turn[41][6]-1.10) < .005
            assert delta(turn, 5) < .24 and turn[41][5] > 5.35, 'flat survey room retracted on a turn'
        else:
            assert abs(approach[119][9]+478.7925) < .02
            assert 6.79 < approach[119][5] < 6.81, 'camera retracted one bay before the stair'
            assert delta(approach, 5) < .34, 'camera distance jumped at the actual lip'
    assert not errors, errors
    ctx.close()
    print(f'{area:02}/{room}: {name} geometry passed')


# The cellar now has the continuous eastward descent. The royal stairs turn at each landing.
def vault_rail(browser, left=False):
    ctx, page, frames, face, errors = entry(browser, 1, 439, False, 900, 520)

    def move(n, k, dt=1/60):
        page.keyboard.down(k)
        result = frames(n, dt)
        page.keyboard.up(k)
        return result

    def in_frame():
        count, crown, shoulders = page.evaluate('stairCrown()')
        assert count and -1 < crown < 1 and -1 < shoulders < 1, 'stair rail lift hid the upper body'

    face(math.pi/2)
    frames(18)
    page.keyboard.press('Shift')
    move(67, 'w')
    frames(54)
    move(92, 'a' if left else 'd')
    z = -449.8246 if left else -446.9754
    stop = frames(40)[-1]
    assert math.dist([stop[8], stop[0], stop[9]], [27.3858, -7.2566, z]) < .01 and stop[11]
    in_frame()
    turn_step = math.pi*.72/(86*1.58)
    away = move(86, 'ArrowRight', turn_step)
    frames(30)
    turn = move(86, 'ArrowLeft', turn_step)
    page.keyboard.down('w')
    down = frames(124)
    in_frame()
    down += frames(54)
    page.keyboard.up('w')
    frames(50)
    assert math.dist([down[123][8], down[123][0], down[123][9]], [35.6296, -12.1763, z]) < .01 and down[123][11]
    parts = [(away, .34 if left else .24), (turn, .24), (down, .24)]
    if not left:
        parts.append((move(150, 'a'), .24))
    for part, distance_limit in parts:
        assert all(abs(f[1]-f[2]) < 1e-6 and f[4] > .23 and -1 < f[3] < 1 for f in part)
        assert max(abs(b[5]-a[5]) for a, b in zip(part, part[1:])) < distance_limit, 'stair camera distance snapped'
        assert max(abs(b[10]-a[10]) for a, b in zip(part, part[1:])) < .25, 'stair camera height snapped'
    assert not errors, errors
    ctx.close()
    print(f"01/439: {'left' if left else 'right'} rail framing and continuous turn and descent passed")


if __name__ == '__main__':
    chrome = os.environ.get('CHROMIUM') or shutil.which('chromium')
    with sync_playwright() as pw, pw.chromium.launch(executable_path=chrome, args=[
            '--disable-gpu', '--disable-webgl', '--disable-software-rasterizer']) as browser:
        check(browser, 1, 87, -math.pi/2, False)
        check(browser, 2, 97, 0, True)

        geometry_case(browser, 'crop', 2, 97, 0)
        geometry_case(browser, 'rail', 2, 43, math.pi)
        geometry_case(browser, 'side', 1, 37, math.pi)
        geometry_case(browser, 'flat', 3, 2, 0)
        geometry_case(browser, 'approach', 4, 7, math.pi, True)

        vault_rail(browser)
        vault_rail(browser, left=True)
