import * as T from '../../../dist/vendor/three.js'
import {V,PI,cos,sin,clamp,fade,loadTextures,solidKit} from '../../../dist/geometry.js'
import {createJourney,catalog} from '../../../dist/rpg.js'
import {practice,disciplines} from '../../../dist/practice.js'
import {cues,skillTint} from '../../../dist/duel.js'
import {magic,contact} from '../../../dist/magic.js'
import {buildMap} from '../../../dist/area.js'
import {worldMaps,buildCastle} from '../../../dist/castle.js'
import {lighting,atmosphere,pipeline} from '../../../dist/light.js'
import {createFoe} from '../../../dist/foes.js'
import {puppeteer} from './field.js'

const el=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),nav=document.querySelector('nav')
const wrap=x=>Math.atan2(sin(x),cos(x))
async function read(url){
  const response=await fetch(url)
  if(!response.ok)throw Error(url+' '+response.status)
  return response
}
async function loadModel(){
  const r=await read(new URL('model/yayoi.bin',import.meta.url))
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  return new T.ObjectLoader().parseAsync(data)
}
async function start(){
  const json=url=>read(url+'.json').then(r=>r.json())
  const [model,data,rules,parts,tex]=await Promise.all([loadModel(),json('area'),json('rules/world-map'),json('sculta'),loadTextures([...worldMaps,'pearl','anime'])])
  // The demo never boots game.js or opens a save slot. The hand and opponent
  // belong to the same disposable practice session as in the training room.
  const map=buildMap(data),trip=createJourney(rules,map,null,913721)
  const room=practice(trip.state,'special'),foe=createFoe(room.state.battle.enemies[0].monsterId,tex)
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,innerWidth/innerHeight,.083,2620)
  const layer=new T.Group(),stand=new T.Group(),kit=solidKit(parts),lights=lighting(scene,tex)
  scene.add(layer,stand,foe.root)
  const world=buildCastle(layer,map,kit,lights)
  atmosphere(layer,map,world,lights.U)
  const post=pipeline(renderer,scene,camera,lights)
  const resize=()=>post.resize(matchMedia('(pointer:coarse)').matches?0:1)
  resize()
  addEventListener('resize',resize)
  stand.add(model)
  const performer=puppeteer(model,kit),fx=magic(scene,performer.blade)
  fx.effects.visible=true
  for(const actor of [stand,foe.root]){
    const shadow=contact()
    shadow.scale.set(actor===stand?1.43:2.18,1.12,1)
    shadow.position.y=.016
    actor.add(shadow)
    actor.traverse(o=>o.layers.enable(2))
  }
  const key=new T.DirectionalLight(0xffece1,2.86),rim=new T.DirectionalLight(0xb6d3ff,2.78)
  scene.add(key,rim,new T.HemisphereLight(0xe1ebff,0xc892b0,1.37))
  const pos=stand.position,target=foe.root.position,focus=V(),mark=V(),screen=V()
  const keys=new Set(),pad=new T.Vector2(),stick=el('stick'),pointers=new Map()
  let yaw,pitch,distance,heading,time=0,boom=1,paused=false,half=false,moving=false,clip=null,age=0,hit=0,combo=0
  const cards=el('hand'),note=el('note'),score=el('score')
  const button=(label,run,parent)=>{
    const b=document.createElement('button')
    b.textContent=label;b.onclick=run;parent.append(b)
    return b
  }
  const styles=Object.values(disciplines).filter(d=>d.family==='special')
  for(const d of styles)button(d.name,()=>choose(d.id),nav)
  function choose(id){
    clip=null;combo=hit=0;room.choose(id);fx.clear()
    note.textContent=score.textContent=''
    const d=disciplines[id]
    el('rule').textContent=d.tag+'　·　'+d.tip
    document.body.style.setProperty('--tint','#'+skillTint(d.hero,id).toString(16).padStart(6,'0'))
    styles.forEach((x,i)=>nav.children[i].setAttribute('aria-pressed',x.id===id))
    cards.replaceChildren()
    d.cards.forEach((uid,i)=>{
      const name=catalog.cards[uid].name
      const b=button(name.replace(/^.*·/,''),()=>play(i),cards)
      b.title=name;b.setAttribute('aria-label',name)
      const k=document.createElement('kbd');k.textContent=i+1;b.prepend(k)
    })
  }
  function reset(){
    const center=map.zones.get(26).cells[4]
    pos.set(center.x-1.26,center.h,center.z+.315)
    target.set(center.x+1.35,center.h,center.z-.413)
    yaw=.059;pitch=.14;distance=4.28;heading=.268;boom=1
    focus.copy(pos).lerp(target,.47)
    choose(room.style);pause(false)
  }
  // Reposition the practice opponent, never the player. Check the whole path
  // against the castle's own collision map, including stairs and closed doors.
  function findMark(){
    const d=target.distanceTo(pos)
    if(d>1.73&&d<3.68&&Math.abs(target.y-pos.y)<.24)return true
    for(const length of [2.94,2.14,1.57])for(const a of [.41,-.33,.87,-.95,PI-.41,PI+.37,0,PI,1.55,-1.55]){
      const angle=PI/2+yaw-a,p=pos.clone()
      const dx=sin(angle)*length,dz=cos(angle)*length
      map.walk(p,dx,dz,.44)
      if(Math.hypot(p.x-pos.x-dx,p.z-pos.z-dz)<.02&&Math.abs(p.y-pos.y)<.24){
        target.copy(p);return true
      }
    }
    return false
  }
  function play(i){
    if(clip||!cards.children[i])return
    if(!findMark()){note.textContent='请移至开阔处或归位';return}
    const action={type:'play',index:i},result=room.dispatch(action)
    if(!result.ok){note.textContent=result.reason;return}
    clip=cues(result.events,action).find(c=>c.kind==='strike')
    score.textContent=''
    age=hit=combo=0
    note.textContent=clip.name
    cards.children[i].classList.add('active')
    pause(false)
  }
  const clear=()=>{keys.clear();pad.set(0,0);stick.firstElementChild.style.transform='';pointers.clear()}
  function pause(value){
    paused=value;el('pause').textContent=paused?'继续':'暂停'
    if(paused)clear()
  }
  el('pause').onclick=()=>pause(!paused)
  el('reset').onclick=reset
  el('slow').onclick=()=>el('slow').setAttribute('aria-pressed',half=!half)
  let sprint=false
  const isShift=code=>code==='ShiftLeft'||code==='ShiftRight'
  const paceTapAllowed=e=>!e.repeat&&!paused&&!clip&&!document.hidden&&!e.defaultPrevented&&
    !e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!e.target.isContentEditable&&
    !e.target.closest?.('input,textarea,select,[role="textbox"]')
  function toggleSprint(){
    sprint=!sprint
    el('run').setAttribute('aria-pressed',sprint)
  }
  el('run').onclick=toggleSprint
  addEventListener('blur',clear)
  document.addEventListener('visibilitychange',clear)
  addEventListener('keydown',e=>{
    // Like the main walk view, only a matching Shift press and release counts.
    if(e.shiftKey&&!isShift(e.code)&&!/^Key[WASD]$|^Arrow/.test(e.code)){
      keys.delete('ShiftLeft');keys.delete('ShiftRight')
    }
    if(e.metaKey||e.altKey||e.ctrlKey)return
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)pause(!paused);return}
    if(isShift(e.code)&&!paceTapAllowed(e))return
    keys.add(e.code)
    if(!e.repeat&&/^Digit[1-9]$/.test(e.code))play(Number(e.code.slice(5))-1)
  })
  addEventListener('keyup',e=>{
    if(keys.delete(e.code)&&isShift(e.code)&&paceTapAllowed(e))toggleSprint()
  })
  function steer(e){
    const b=stick.getBoundingClientRect()
    pad.set(2*(e.clientX-b.left)/b.width-1,2*(e.clientY-b.top)/b.height-1).clampLength(0,1)
    stick.firstElementChild.style.transform='translate('+pad.x*81+'%,'+pad.y*81+'%)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
  stick.onlostpointercapture=()=>{pad.set(0,0);stick.firstElementChild.style.transform=''}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    if(pointers.size===2){
      const other=[...pointers.values()].find(q=>q!==p)
      const span=q=>Math.max(1,Math.hypot(q.clientX-other.clientX,q.clientY-other.clientY))
      distance=clamp(distance*span(p)/span(e),1.37,7.8)
    }else{
      yaw-=(e.clientX-p.clientX)*.008
      pitch=clamp(pitch+(e.clientY-p.clientY)*.005,-.09,.97)
    }
    pointers.set(e.pointerId,e)
  }
  canvas.onwheel=e=>{e.preventDefault();distance=clamp(distance*Math.exp(e.deltaY*.001),1.37,7.8)}
  reset()

  const support=(x,z,tread=true)=>{
    const h=map.floor(pos.x+(x*cos(heading)+z*sin(heading))*.00873,
      pos.z+(z*cos(heading)-x*sin(heading))*.00873,tread,pos.y)-pos.y
    return Math.abs(h)<.7?h/.00873:0
  }
  const before=V(),ray=V(),delta=V()
  function tick(dt){
    time+=dt
    const dx=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+pad.x
    const dz=Number(keys.has('KeyS'))-Number(keys.has('KeyW'))+pad.y
    const reach=pad.length()
    const run=reach>0?reach>.75:sprint
    const v=clip?0:(run?3.49:1.39)*clamp(Math.hypot(dx,dz)*1.73)
    const angle=yaw+Math.atan2(dx,dz)
    before.copy(pos)
    if(v)map.walk(pos,dt*v*sin(angle),dt*v*cos(angle),.3,(x,z,from)=>
      Math.abs(target.y-pos.y)<1&&Math.hypot(x-target.x,z-target.z)<Math.min(.72,from.distanceTo(target)))
    const speed=dt?Math.hypot(pos.x-before.x,pos.z-before.z)/dt:0
    moving=speed>.01
    const dir=clip?Math.atan2(target.x-pos.x,target.z-pos.z):v?angle:heading
    const turn=wrap(dir-heading)
    heading+=turn*(1-Math.exp(-dt*(clip?23:15)))
    stand.rotation.y=heading
    foe.root.rotation.y=Math.atan2(pos.x-target.x,pos.z-target.z)
    const last=age
    if(clip)age=Math.min(age+dt,clip.span)
    const g=performer.frame(time,dt,speed,clamp(turn,-1,1),support,clip,age)
    const color=clip?.tint||0xceadff
    mark.copy(target);mark.y+=foe.height*.59
    hit=Math.max(0,hit-dt*3.7)
    if(clip){
      const blade=performer.blade,magic=clip.magic
      if(magic&&last<clip.impact&&age>=clip.impact){
        fx.bang(blade.end,color,false,'ward')
        fx.flourish(blade.end,clip.id,color,1,false)
      }
      for(const h of clip.hits){
        const at=h.at
        if(h.target==='player')continue
        if(last<at&&age>=at){
          fx.bang(mark,color,clip.ultimate)
          if(clip.ultimate)fx.shock(mark,color,true)
          hit=1;combo++
          const amount=h.hp??h.final??h.amount
          score.textContent=(amount??'')+(combo>1?'　第'+combo+'击':'')
        }
      }
      // Prismatic melee projections still originate on the crystal. Their
      // impact times and step indices come directly from the combat engine.
      const travel=clip.travel||.114
      const beat=clip.hits.find(h=>h.at>age&&h.at-age<travel&&h.target!=='player')
      fx.cast(camera,blade.end,mark,beat?1-(beat.at-age)/travel:0,color,clip.ultimate?1:0,g?.raised?.51:.18)
    }
    foe.pose(time,0,0,hit)
    fx.update(dt,camera,g?clamp(g.reach*.6+g.recoil*.47):0,color,g&&{...g,family:'special'})
    if(clip&&age>=clip.span){
      clip=null
      cards.querySelector('.active')?.classList.remove('active')
      note.textContent=''
    }
    el('location').textContent=(map.at(pos.x,pos.z,pos.y)?.zone.name||'外墙')+'　/　'+(clip?'演武':moving?run?'奔跑':'行走':'演武')
  }
  function draw(dt){
    const wide=!!clip||(!moving&&pos.distanceTo(target)<3.7)
    const view=wide?.47:0
    focus.lerp(delta.copy(pos).lerp(target,view),1-Math.exp(-dt*8))
    const at=delta.copy(focus)
    at.y+=(wide?.576:.624)+.617*model.position.y
    boom+=(Number(wide)-boom)*(1-Math.exp(-dt*8))
    const radius=(distance*(.893+.107*boom)+.916*model.position.y)*Math.max(1,1.57/camera.aspect)
    ray.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
    // Match the castle camera and let foreground masonry give way before it clips the actor.
    const cut=lights.U.cutaway.value.set(0,.65,0)
    let arm=radius
    for(let t=.55;t<radius;t+=.23){
      screen.copy(at).addScaledVector(ray,t)
      if(!map.clear(screen.x,screen.z,.24,screen.y-pos.y-.78*(1-t/radius),pos.y)||
        screen.y<map.floor(screen.x,screen.z,false,pos.y)+.24){
        cut.y+=2.55*(1-fade(t,3.55,4.8))
        arm=Math.min(radius,Math.max(3.55,t-.12));break
      }
    }
    camera.position.copy(at).addScaledVector(ray,arm);camera.lookAt(at);camera.updateMatrixWorld()
    key.position.set(sin(yaw-.72),1.43,cos(yaw-.72))
    rim.position.set(-sin(yaw-.41),.737,-cos(yaw-.41))
    lights.U.hero.value.copy(pos)
    world.update(camera.position,dt,camera,pos.y)
    post.render(time,pos.y,0,1.21,false)
    score.hidden=!hit
    if(hit){
      screen.copy(mark);screen.y+=.4+.47*(1-hit);screen.project(camera)
      score.style.left=(screen.x+1)*50+'%';score.style.top=(1-screen.y)*50+'%';score.style.opacity=Math.min(1,hit*2.5)
    }
  }
  tick(0);draw(0)
  el('loading').remove()
  let last=performance.now()
  function loop(now){
    const dt=Math.min(.072,Math.max(0,(now-last)/1000))*(half?.5:1)
    last=now
    if(!paused)tick(dt)
    draw(paused?0:dt)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
start().catch(e=>{el('loading').textContent='载入失败 · '+e.message;console.error(e)})
