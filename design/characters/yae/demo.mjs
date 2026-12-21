import * as T from '../../../dist/vendor/three.js'
import {V,PI,sin,cos,clamp,fade,lerp,loadTextures,solidKit} from '../../../dist/geometry.js'
import {buildMap} from '../../../dist/area.js'
import {buildCastle,worldMaps} from '../../../dist/castle.js'
import {lighting,atmosphere,pipeline} from '../../../dist/light.js'
import {createYinling,portraitMaps} from '../../../dist/yinling.js'
import {G,catalog} from '../../../dist/rpg.js'
import {disciplines,practice} from '../../../dist/practice.js'
import {stylesOf} from '../../../dist/rules/katana-schools.js'
import {cues} from '../../../dist/duel.js'
import {contact,magic} from '../../../dist/magic.js'
import {createFoe} from '../../../dist/foes.js'
import {performer} from './rehearsal.mjs'

const el=id=>document.getElementById(id),canvas=document.querySelector('canvas')
const text=(id,s)=>el(id).textContent=s
const touch=matchMedia('(any-pointer: coarse)').matches
const hint=touch?'摇杆移动　·　拖动转向　·　连续点招可连击':'WASD 移动　·　轻按 Shift 切换走跑　·　拖动旋转　·　滚轮缩放　·　1 – 9 连续出招'
const angle=a=>Math.atan2(sin(a),cos(a))
const direction=a=>V(sin(a),0,cos(a))
async function get(path){
  const res=await fetch(path)
  if(!res.ok)throw Error(path+' '+res.status)
  return res
}
async function fieldModel(){
  const res=await get(new URL('./model/yae.bin',import.meta.url))
  const json=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json()
  const model=await new T.ObjectLoader().parseAsync(json)
  model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.layers.enable(2)}})
  return model
}

async function boot(){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
  const camera=new T.PerspectiveCamera(44,innerWidth/innerHeight,.08,2620)
  const scene=new T.Scene(),layer=new T.Group()
  const [data,parts,tex,model]=await Promise.all([get('area.json').then(r=>r.json()),get('sculta.json').then(r=>r.json()),
    loadTextures([...worldMaps,...portraitMaps]),fieldModel()])
  const kit=solidKit(parts),lights=lighting(scene,tex),map=buildMap(data)
  const world=buildCastle(layer,map,kit,lights)
  scene.add(layer)
  atmosphere(layer,map,world,lights.U)
  scene.add(new T.HemisphereLight(0xf9eaff,0xedb4a5,1.36))
  for(const [x,y,z,c,intensity] of [[.8,1.7,1.84,0xffe4d8,2.31],[-.9,1,-1.9,0xc3ddff,2.3],[-1,1,1,0xffdbbc,.92]]){
    const dir=new T.DirectionalLight(c,intensity)
    dir.position.set(x,y,z);scene.add(dir)
  }
  const pipe=pipeline(renderer,scene,camera,lights)
  const resize=()=>pipe.resize(touch?0:1)
  addEventListener('resize',resize);resize()

  // A new in-memory practice instance. No journey, campaign, saves or NPC events.
  const room=practice(G.newGame(16210,'all-cards'),'hammer')
  const foe=createFoe(room.state.battle.enemies[0].monsterId,tex)
  const source=createYinling(tex,kit),yae=performer(model,source)
  const actor=new T.Group(),shadow=contact(),other=contact()
  shadow.scale.set(1.96,1.34,1);other.scale.set(2.1,1.42,1)
  actor.add(model);scene.add(actor,shadow,foe.root,other)
  const blade={family:'hammer',start:V(),end:V(),second:{family:'hammer'}},fx=magic(scene,blade)
  fx.effects.visible=true

  const keys=new Set(),stick=new T.Vector2(),player=V(),look=V(),velocity=V()
  const origin=map.zones.get(26).cells[4]
  const queue=[],cards=[],tabs=[]
  let theta,pitch,zoom,heading,clock=0,paused=false,running=false,clip=null,elapsed=0,next=0
  let strain=0,reaction=0,appearing=1,drag=null,last=0,clearPitch=0

  function stop(){
    keys.clear();stick.set(0,0);el('stick').firstElementChild.style.transform=''
  }
  function pause(value){
    paused=value;stop()
    text('pause',paused?'继续':'暂停')
  }
  function clear(){
    clip=null;queue.length=0;reaction=elapsed=next=0;fx.clear()
    for(const btn of cards)btn.classList.remove('active')
    text('cut','');text('queue','');text('detail',hint)
  }
  function setRunning(value){
    running=value
    el('move').setAttribute('aria-pressed',value)
  }
  function home(){
    clear();pause(false)
    strain=0;setRunning(false)
    room.choose(room.style)
    theta=.21;clearPitch=pitch=.174;zoom=touch?4.72:4.47;heading=1.28
    player.set(origin.x-.94,origin.h,origin.z)
    velocity.set(0,0,0);look.copy(player).addScaledVector(direction(heading),.89)
    appearing=1
  }
  el('home').onclick=home
  el('pause').onclick=()=>pause(!paused)
  el('move').onclick=()=>setRunning(!running)

  function choose(style){
    clear()
    room.choose(style)
    for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.style===style)
    cards.length=0;el('hand').replaceChildren()
    for(const [i,id] of disciplines[style].cards.entries()){
      const d=catalog.cards[id],button=document.createElement('button')
      const num=document.createElement('b'),name=document.createElement('span')
      num.textContent=i+1;name.textContent=d.name
      button.className='card';button.append(num,name)
      button.title=d.name+'　'+d.desc
      button.style.backgroundImage='url("'+d.art+'")'
      button.onclick=()=>enqueue(i)
      button.onpointerenter=()=>{if(!touch)text('detail',d.desc)}
      button.onpointerleave=()=>{if(!clip)text('detail',hint)}
      cards.push(button);el('hand').append(button)
    }
  }
  for(const style of stylesOf('hammer')){
    const btn=document.createElement('button')
    btn.textContent=disciplines[style].name
    btn.dataset.style=style
    btn.onclick=()=>choose(style)
    tabs.push(btn);el('schools').append(btn)
  }
  function status(){
    text('queue',queue.length?'接续　'+queue.map(i=>i+1).join(' · '):'')
  }
  function enqueue(i){
    if(!cards[i]||queue.length>=cards.length)return
    if(paused)pause(false)
    queue.push(i);status()
    if(!clip)playNext()
  }
  function playNext(){
    if(!queue.length){clear();return}
    const index=queue.shift(),action={type:'play',index}
    const result=room.dispatch(action)
    if(!result.ok){clear();text('detail',result.reason);return}
    clip=cues(result.events,action).find(c=>c.kind==='strike')
    if(!clip){clear();return}
    elapsed=next=0;velocity.setScalar(0)
    cards.forEach((btn,j)=>btn.classList.toggle('active',j===index))
    text('cut',clip.name);text('detail',catalog.cards[clip.id].desc)
    status()
  }
  choose(stylesOf('hammer').includes('bells')?'bells':room.style)
  home()
  // Match walk mode in dist/game.js. Only a paired Shift tap changes pace.
  const isShift=code=>code==='ShiftLeft'||code==='ShiftRight'
  const paceTapAllowed=e=>!paused&&!clip&&!document.hidden&&!e.defaultPrevented&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!e.target.isContentEditable&&
    !e.target.closest?.('input,textarea,select,[role="textbox"]')
  addEventListener('keydown',e=>{
    if(e.shiftKey&&!isShift(e.code)&&!/^Key[WASD]$|^Arrow/.test(e.code)){
      keys.delete('ShiftLeft');keys.delete('ShiftRight')
    }
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
    if(isShift(e.code)&&!paceTapAllowed(e))return
    if(/^Digit[1-9]$/.test(e.code))enqueue(+e.code.at(-1)-1)
    if(e.code==='Escape')pause(!paused)
    keys.add(e.code)
  })
  addEventListener('keyup',e=>{
    if(keys.delete(e.code)&&isShift(e.code)&&paceTapAllowed(e))setRunning(!running)
  })
  addEventListener('blur',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)})
  const pad=el('stick')
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
  pad.onpointermove=e=>{
    if(!pad.hasPointerCapture(e.pointerId))return
    const r=pad.getBoundingClientRect(),l=r.width*.38
    stick.set(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2).divideScalar(l).clampLength(0,1)
    pad.firstElementChild.style.transform='translate('+stick.x*l+'px,'+stick.y*l+'px)'
  }
  pad.onlostpointercapture=stop
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onpointermove=e=>{
    if(drag?.pointerId!==e.pointerId)return
    theta-=(e.clientX-drag.clientX)*.006
    pitch=clamp(pitch+(e.clientY-drag.clientY)*.004,-.042,.85)
    drag=e
  }
  canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0012),2.6,8.25)}
  canvas.oncontextmenu=e=>e.preventDefault()

  function move(dt){
    const input=(a,b)=>+keys.has(a)-keys.has(b)
    const wish=V(stick.x+input('KeyD','KeyA'),0,stick.y+input('KeyS','KeyW'))
    wish.clampLength(0,1).applyAxisAngle(V(0,1,0),theta)
    velocity.lerp(wish.multiplyScalar(running?4.15:1.69),1-Math.exp(-dt*13))
    const prev=player.clone()
    map.walk(player,velocity.x*dt,velocity.z*dt,.35)
    const speed=prev.distanceTo(player)/dt
    const pivot=speed>.024?angle(Math.atan2(velocity.x,velocity.z)-heading):0
    heading+=pivot*(1-Math.exp(-15*dt))
    strain=lerp(strain,clamp(pivot*2,-1,1),1-Math.exp(-10*dt))
    return speed
  }
  const support=(x,z,tread=true)=>{
    const dx=(x*cos(heading)+z*sin(heading))*.01,dz=(z*cos(heading)-x*sin(heading))*.01
    const h=map.floor(player.x+dx,player.z+dz,tread,player.y)-player.y
    return Math.abs(h)<.8?100*h:0
  }
  function frame(now){
    const dt=clamp((now-last)*.001,.001,.067)
    last=now
    if(!paused){
      clock+=dt
      if(clip&&(elapsed+=dt)>=clip.span)playNext()
      const speed=clip?0:move(dt)
      source.root.position.set(player.x,0,player.z);source.root.rotation.y=heading
      const {feet,drive,wind,g}=yae.pose(clock,dt,speed,strain,support,clip,elapsed)
      const aim=direction(heading),lift=feet.lift||0
      const side=V(aim.z,0,-aim.x)
      actor.position.copy(player)
      map.walk(actor.position,aim.x*(drive*.47-.14*wind)+side.x*(feet.side||0),aim.z*(drive*.47-.14*wind)+side.z*(feet.side||0),.35)
      shadow.position.copy(actor.position);shadow.position.y+=.013
      actor.position.y+=lift;actor.rotation.y=heading+(feet.turn||0)
      const tool=yae.hammer
      tool.localToWorld(blade.start.set(0,.834,0))
      tool.localToWorld(blade.end.set(0,.124,0))
      appearing=clamp(appearing+dt*(speed>.18?-5:6))
      foe.root.visible=other.visible=appearing>0
      foe.root.position.copy(player).addScaledVector(aim,2.12)
      foe.root.position.y=map.floor(foe.root.position.x,foe.root.position.z,false,player.y)
      foe.root.rotation.y=heading+PI
      other.position.copy(foe.root.position);other.position.y+=.012
      const shade=fade(appearing,0,1)
      foe.root.scale.setScalar(Math.min(.83,1.78/foe.height)*shade)
      other.scale.set(1.83*shade,1.25*shade,1)
      reaction=Math.max(0,reaction-dt*4.15)
      if(clip){
        while(next<clip.hits.length&&elapsed>=clip.hits[next].at){
          next++
          reaction=1
          fx.bang(blade.end,clip.tint,clip.ultimate)
          if(Math.abs(player.y)<.03)fx.shock(blade.end,clip.tint,clip.ultimate)
          text('cut',clip.name+(clip.hits.length>1?'　'+next+' 击':''))
        }
        if(clip.magic&&!next&&elapsed>=clip.impact){
          next++
          const p=(clip.self?actor:foe.root).position.clone()
          p.y+=1.07;fx.bang(p,clip.tint,false,true)
        }
      }
      foe.pose(clock,0,0,reaction,0,0,0)
      const cameraTarget=player.clone().addScaledVector(aim,.89*shade)
      look.lerp(cameraTarget,1-Math.exp(-dt*7))
      const pivot=look.clone()
      const rise=Math.max(.74*wind,1.52*lift,blade.end.y-player.y-1.68)
      pivot.y+=(touch?.557:.705)+.34*rise
      const distance=zoom*Math.max(1,1.18/camera.aspect)+1.35*rise
      // Look over low barriers before reducing the camera distance. This keeps
      // the full stride in view along the parapet, and the head in a high swing.
      const ray=a=>direction(theta).multiplyScalar(cos(a)).setY(sin(a))
      function clearRange(a){
        const v=ray(a)
        for(let d=.42;d<distance;d+=.17){
          const p=pivot.clone().addScaledVector(v,d)
          if(!map.clear(p.x,p.z,.15,p.y-player.y,player.y))return Math.max(1.04,d-.15)
        }
        return distance
      }
      let best=pitch,range=clearRange(pitch)
      for(let a=pitch+.14;range<distance*.86&&a<.965;a+=.14){
        const len=clearRange(a)
        if(len>range){best=a;range=len}
      }
      clearPitch=lerp(clearPitch,best,1-Math.exp(-dt*(best>clearPitch?7:4)))
      camera.position.copy(pivot).addScaledVector(ray(clearPitch),Math.max(zoom*.8,range))
      camera.lookAt(pivot)
      const tile=map.at(player.x,player.z,player.y)
      if(tile&&el('area').textContent!==tile.zone.name)text('area',tile.zone.name)
      lights.U.hero.value.copy(actor.position)
      world.update(camera.position,dt,camera,player.y)
      const power=g?.72*fade(Math.abs(g.offset),.166,.043):0
      fx.update(dt,camera,power,clip?.tint||0xf89156,g)
      pipe.render(clock,player.y,0,1.05,false)
      if(!el('loading').hidden)el('loading').hidden=true
    }
    requestAnimationFrame(frame)
  }
  frame(performance.now())
}
boot().catch(e=>{console.error(e);text('loadText','演武载入失败　'+e.message)})
