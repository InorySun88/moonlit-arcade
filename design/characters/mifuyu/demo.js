// Optional entry point. Reuse the game's map, player controller, practice
// dispatcher, duel director and render pipeline without opening a journey.
import * as T from '../../../dist/vendor/three.js'
import {V,sin,cos,PI,clamp,fade,loadTextures,solidKit} from '../../../dist/geometry.js'
import {portraitMaps} from '../../../dist/yinling.js'
import {lighting,atmosphere,pipeline} from '../../../dist/light.js'
import {buildMap} from '../../../dist/area.js'
import {birth} from '../../../dist/outer-wall-plan.js'
import {buildCastle,worldMaps} from '../../../dist/castle.js'
import {createDuel} from '../../../dist/duel.js'
import {practice,disciplines} from '../../../dist/practice.js'
import {G,catalog} from '../../../dist/rpg.js'
import {stylesOf} from '../../../dist/rules/katana-schools.js'
import {ambience} from '../../../dist/sound.js'
import {retarget} from './model/retarget.mjs'

const $=id=>document.getElementById(id),canvas=document.querySelector('canvas')
const wrap=a=>Math.atan2(sin(a),cos(a))
async function get(path){
  const response=await fetch(path)
  if(!response.ok)throw Error(path+' · '+response.status)
  return response
}
async function field(){
  let model
  if(new URLSearchParams(location.search).has('studio')){
    $('viewer').href=new URL('./model/compare.html',import.meta.url)
    const {GLTFLoader}=await import('../../../dist/vendor/GLTFLoader.js')
    const response=await get(new URL('./model/Mifuyu-Field.glb',import.meta.url))
    model=(await new GLTFLoader().parseAsync(await response.arrayBuffer(),'')).scene
  }else{
    const response=await get(new URL('./model/field.bin',import.meta.url))
    const json=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
    model=await new T.ObjectLoader().parseAsync(json)
  }
  model.traverse(o=>{
    if(!o.isMesh)return
    o.layers.enable(2);o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true
    if(o.material.map)o.material.map.anisotropy=4
  })
  return model
}
async function start(){
  const [layout,parts,tex,model]=await Promise.all([
    get('./area.json').then(r=>r.json()),get('./sculta.json').then(r=>r.json()),
    loadTextures([...worldMaps,...portraitMaps]),field()
  ])
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,innerWidth/innerHeight,.083,2620)
  const kit=solidKit(parts),lights=lighting(scene,tex),{U}=lights,layer=new T.Group()
  const map=buildMap(layout),world=buildCastle(layer,map,kit,lights)
  atmosphere(layer,map,world,U)
  const hero=retarget(model,tex,kit)
  scene.add(layer,hero.root,model)
  const key=new T.DirectionalLight(0xffebe1,2.01),rim=new T.DirectionalLight(0xabdeff,1.89)
  scene.add(new T.HemisphereLight(0xe9f4ff,0xc4989c,1.36),key,rim,key.target,rim.target)
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFSoftShadowMap;key.castShadow=true
  Object.assign(key.shadow,{bias:-.00024,normalBias:.0021,intensity:.62})
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-1.47,right:1.47,bottom:-1.47,top:1.47,near:.14,far:6})
  key.shadow.camera.updateProjectionMatrix()
  const pipeline3D=pipeline(renderer,scene,camera,lights)
  const resize=()=>pipeline3D.resize(innerHeight<540?0:1)
  resize();addEventListener('resize',resize)
  const trip=practice(G.newGame(701,'all-cards'),'bow')
  const duel=createDuel({scene,camera,hero,world,lights,tex,trip,audio:ambience(new Audio()),motion:{checked:true}})
  const player=V(),velocity=V(),stick=V(),held=new Set()
  const group=document.querySelector('article'),footer=document.querySelector('footer')
  let heading=PI,yaw=0,pitch=.057,distance=3.32,run=false,turn=0,speed=0
  let time=0,last=0,queue=[],hits=0,active='',school=stylesOf('bow')[0]
  function stop(){
    held.clear();stick.setScalar(0);velocity.setScalar(0)
    $('pad').firstElementChild.style.transform=''
  }
  function home(){
    stop()
    player.copy(birth)
    player.y=map.floor(player.x,player.z,false,player.y)
    heading=PI;yaw=0;pitch=.057;distance=3.32
  }
  function label(name,detail=''){
    $('status').textContent=name
    const small=document.createElement('small');small.textContent=detail
    $('status').append(small)
  }
  const controls=()=>{
    group.setAttribute('aria-busy',String(duel.locked||queue.length>0))
    for(const b of $('cards').children){
      b.disabled=duel.locked||queue.length>0
      b.setAttribute('aria-pressed',String(b.dataset.id===active))
    }
    $('sequence').disabled=duel.locked||queue.length>0
  }
  function play(id){
    if(!duel.active||duel.locked)return
    const index=trip.state.battle.hand.indexOf(id)
    const action={type:'play',index},result=trip.dispatch(action)
    if(!result.ok){queue=[];label(result.reason||'本回合不可使用','可重置演武场');controls();return}
    active=id;hits=0
    label(catalog.cards[id].name)
    duel.run(result.events,action)
    controls()
  }
  const hud={
    beat(clip){if(clip.kind==='strike')label(clip.name,disciplines[school].name)},
    hit(){hits++;label(catalog.cards[active]?.name||'栖雪',hits+' 击')},
    boost(){},
    complete(){
      if(queue.length)play(queue.shift())
      else controls()
    }
  }
  const button=(text,cmd,id)=>{
    const b=document.createElement('button');b.textContent=text;b.onclick=cmd
    if(id)b.id=id
    return b
  }
  function train(key){
    stop();queue=[];active='';hits=0
    if(duel.active)duel.close()
    const on=!!key
    $('viewer').hidden=$('home').hidden=$('pad').hidden=footer.hidden=on;group.hidden=!on
    $('arena').setAttribute('aria-pressed',String(on))
    $('arena').textContent=on?'返回城堡':'进入演武场'
    if(!on){label('');group.removeAttribute('aria-busy');return}
    school=key;trip.choose(key)
    const d=disciplines[key]
    $('place').textContent='演武场　·　'+d.tag
    const buttons=stylesOf('bow').map(s=>{
      const b=button(disciplines[s].name,()=>train(s))
      b.title=disciplines[s].rule;b.dataset.style=s;b.setAttribute('aria-pressed',String(s===key))
      return b
    })
    buttons.push(button('连招演示',()=>{
      if(duel.locked)return
      queue=d.turns[0].slice()
      play(queue.shift())
    },'sequence'),button('重置',()=>train(school),'reset'))
    $('styles').replaceChildren(...buttons)
    $('cards').replaceChildren(...d.cards.map((id,i)=>{
      const c=catalog.cards[id],b=button(c.name,()=>play(id))
      const k=document.createElement('kbd');k.textContent=String(i+1)
      b.prepend(k);b.dataset.id=id;b.title=c.desc||c.name
      return b
    }))
    label(d.name,'数字键 1 – 9 试招')
    duel.begin(hud,trip)
    controls()
  }
  $('arena').onclick=()=>train(duel.active?null:school)
  $('home').onclick=home
  $('run').onclick=()=>$('run').setAttribute('aria-pressed',String(run=!run))
  addEventListener('keydown',e=>{
    if(e.shiftKey&&!/^Shift(Left|Right)$|^Key[WASD]$|^Arrow/.test(e.code)){
      held.delete('ShiftLeft');held.delete('ShiftRight')
    }
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='Escape'&&duel.active)train(null)
    if(duel.active){
      if(/^Digit[1-9]$/.test(e.code))$('cards').children[+e.code[5]-1].click()
    }else held.add(e.code)
  })
  addEventListener('keyup',e=>{
    if(held.delete(e.code)&&(e.code==='ShiftLeft'||e.code==='ShiftRight')&&
      !duel.active&&!document.hidden&&!e.metaKey&&!e.ctrlKey&&!e.altKey)$('run').click()
  })
  addEventListener('blur',stop)
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);canvas.focus()}
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId)||duel.active)return
    yaw-=e.movementX*.006;pitch=clamp(pitch+e.movementY*.004,-.31,.83)
  }
  canvas.onwheel=e=>{e.preventDefault();distance=clamp(distance+e.deltaY*.004,2.28,5.43)}
  const pad=$('pad')
  function steer(e){
    const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width*.5,z=e.clientY-r.y-r.height*.5
    stick.set(x,0,z).divideScalar(Math.max(29,Math.hypot(x,z)))
    pad.firstElementChild.style.transform='translate('+stick.x*29+'px,'+stick.z*29+'px)'
  }
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);steer(e)}
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))steer(e)}
  pad.onlostpointercapture=()=>{stick.setScalar(0);pad.firstElementChild.style.transform=''}
  const keyDown=k=>Number(held.has(k))
  function support(x,z,tread=true){
    const px=player.x+(x*cos(heading)+z*sin(heading))*.01
    const pz=player.z+(z*cos(heading)-x*sin(heading))*.01
    const h=map.floor(px,pz,tread,player.y)-player.y
    return Math.abs(h)<.8?h*100:0
  }
  function walk(dt){
    yaw+=(keyDown('ArrowRight')-keyDown('ArrowLeft'))*dt*1.86
    pitch=clamp(pitch+(keyDown('ArrowUp')-keyDown('ArrowDown'))*dt,-.31,.83)
    const forward=V(sin(yaw),0,-cos(yaw)),right=V(cos(yaw),0,sin(yaw))
    const v=keyDown('KeyW')-keyDown('KeyS')-stick.z,h=keyDown('KeyD')-keyDown('KeyA')+stick.x
    const travel=forward.clone().multiplyScalar(v).addScaledVector(right,h).clampLength(0,1).multiplyScalar(run?4.15:1.69)
    const delta=travel.lengthSq()?wrap(Math.atan2(travel.x,travel.z)-heading):0
    travel.multiplyScalar(1-.81*fade(Math.abs(delta),.73,2.58))
    velocity.lerp(travel,1-Math.exp(-13*dt))
    if(velocity.lengthSq()<.0001)velocity.setScalar(0)
    const prev=player.clone()
    map.walk(player,velocity.x*dt,velocity.z*dt)
    speed=Math.hypot(player.x-prev.x,player.z-prev.z)/dt
    const pivot=clamp(delta*(1-Math.exp(-dt*16)),-13.2*dt,13.2*dt)
    heading+=pivot;turn=T.MathUtils.damp(turn,clamp(pivot/(dt*7.7),-1,1),12.5,dt)
    hero.root.position.copy(player);hero.root.rotation.set(0,heading,0)
    hero.root.visible=true
    hero.pose(time,dt,speed,turn,0,0,support,speed>.01?travel.length():0)
    const here=map.at(player.x,player.z,player.y)
    const place=(here?.zone?.name||map.area.name)+(speed>.11?(speed>2.25?'　·　奔跑':'　·　行走'):'')
    if($('place').textContent!==place)$('place').textContent=place
    const target=player.clone().add(V(0,1.022+hero.bob,0))
    let boom=distance
    for(let f=.28;f<=distance;f+=.13){
      const p=target.clone().addScaledVector(forward,-f*cos(pitch))
      if(!map.clear(p.x,p.z,.12,1+f*sin(pitch),player.y)){boom=Math.max(.57,f-.18);break}
    }
    camera.position.copy(target).addScaledVector(forward,-boom*cos(pitch))
    camera.position.y+=boom*sin(pitch)
    camera.lookAt(target)
    camera.fov=46;camera.updateProjectionMatrix()
  }
  function render(dt){
    time+=dt
    const arena=duel.active?duel.update(time,dt,1):null
    if(!arena)walk(dt)
    const p=hero.root.position,a=arena?0:yaw
    U.hero.value.copy(p)
    key.position.copy(p).add(V(-.83*cos(a)-1.44*sin(a),2.38,1.44*cos(a)-.83*sin(a)))
    rim.position.copy(p).add(V(.79*cos(a)+1.46*sin(a),1.46,-1.46*cos(a)+.79*sin(a)))
    for(const lamp of [key,rim]){lamp.target.position.copy(p);lamp.target.position.y+=1.02}
    if(arena){
      world.update(camera.position,dt)
      pipeline3D.render(time,0,arena.depth,1.12,true,arena.transition,arena.rift)
    }else{
      world.update(camera.position,dt,camera,player.y)
      pipeline3D.render(time,player.y,0,1.14,true)
    }
  }
  function tick(now){
    if(!document.hidden&&!review?.paused)render(clamp((now-last)*.001,.001,.07))
    last=now
    requestAnimationFrame(tick)
  }
  const review=location.hash==='#test'?{player,hero,model,camera,duel,trip,get speed(){return speed},get hits(){return hits}}:null
  if(review)window.review=review
  home();render(.016)
  $('load').remove()
  requestAnimationFrame(tick)
}
start().catch(e=>{console.error(e);$('load').textContent='无法打开试弓场　'+e.message})
