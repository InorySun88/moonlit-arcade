// Offline review stage. Lighting and orbit controls adapted from Fujino's original stage.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

const el=id=>document.getElementById(id),canvas=document.querySelector('canvas')
const budget=JSON.parse(el('budget').textContent),fps=budget.master.fps
const labels={Salute:'扶镜', 'Lion Oath':'剑尖点地',Draw:'换握提剑',Guard:'双手架势',Cleave:'斜劈',
 Sweep:'横扫',Rise:'上挑',Recover:'收势',Walk:'持剑走',Run:'持剑跑',Unarmed:'收剑待机',
 'Walk Free':'徒手走','Run Free':'徒手跑',sequence:'援战连演'}
const kinds={portrait:'近景',field:'战斗',web:'轻量',original:'旧模'}
const sequence=['Draw','Guard','Cleave','Sweep','Rise','Recover']
const contact={Cleave:42,Sweep:40,Rise:40}
const presets=[...document.querySelectorAll('[data-shot]')]
const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,16)
const cache=new Map()
const clay=new T.MeshStandardMaterial({color:0xb6acba,roughness:.69})
const clayBoth=clay.clone()
clayBoth.side=T.DoubleSide
const offline=location.hash==='#still',lightweight=!!el('web')&&!el('portrait')
const rad=T.MathUtils.degToRad,clamp=T.MathUtils.clamp
let renderer,kind,actor,take,parts,playing=false,spin=false,position=0,duration=0,request=0
let yaw=0,tilt=0,zoom=1,preset='auto',panX=0,panY=0
function light(x,y,z,color,intensity){
 const l=new T.DirectionalLight(color,intensity)
 l.position.set(x,y,z)
 stage.add(l)
 return l
}
function setup(){
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:offline})
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 stage.environment=pmrem.fromScene(room,.045).texture
 room.dispose()
 pmrem.dispose()
 renderer.toneMapping=T.NeutralToneMapping
 renderer.toneMappingExposure=.96
 stage.environmentIntensity=.39
 stage.add(new T.HemisphereLight(0xfff6f4,0xe2cce1,1.08))
 const key=light(-2,4,4.3,0xfff4ed,1.39)
 light(3.4,1.7,3.5,0xf0e9ff,.66)
 light(1,2.1,-3.4,0xffe3f9,1.52)
 light(-4,1,-2.1,0xffdbbd,.69)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 key.castShadow=true
 key.target.position.set(0,1,.21)
 stage.add(key.target)
 Object.assign(key.shadow.camera,{left:-2.12,right:2.12,bottom:-2.12,top:2.12,near:1,far:10})
 key.shadow.mapSize.setScalar(lightweight?1024:2048)
 key.shadow.normalBias=.002
 key.shadow.bias=-.00014
 key.shadow.radius=3
 const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.157,color:0x422542}))
 floor.rotation.x=-Math.PI/2
 floor.receiveShadow=true
 floor.position.y=-.001
 stage.add(floor)
}
async function load(id){
 if(cache.has(id))return cache.get(id)
 const bytes=Uint8Array.from(atob(el(id).textContent),c=>c.charCodeAt(0))
 const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const {scene:model,animations}=await new GLTFLoader().parseAsync(data,'')
 const mixer=new T.AnimationMixer(model)
 const actions=Object.fromEntries(animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
 const joints={},surfaces=[]
 model.traverse(o=>{
  joints[o.name]=o
  if(!o.isMesh)return
  surfaces.push([o,o.material,o.visible])
  o.frustumCulled=false
  if(o.material.map)o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  if(o.material.transparent)o.material.depthWrite=false
  o.castShadow=!o.material.transparent
  o.receiveShadow=true
 })
 const value={model,mixer,actions,joints,surfaces}
 cache.set(id,value)
 return value
}
function setClay(on){
 el('clay').setAttribute('aria-pressed',on)
 for(const [object,material,visible] of actor.surfaces){
  if(material.transparent)object.visible=visible&&!on
  object.material=on?(material.side===T.DoubleSide?clayBoth:clay):material
 }
}
function setPlaying(v){
 playing=v
 el('play').setAttribute('aria-pressed',v)
 el('icon').setAttribute('d',v?'M4 3h4v14H4zm8 0h4v14h-4z':'M5 2v16l13-8Z')
}
function setSpin(v){
 spin=v
 el('spin').setAttribute('aria-pressed',v)
}
function pose(){
 let p=position,clip=parts[0]
 for(clip of parts){
  if(p<=clip.length)break
  p-=clip.length
 }
 if(actor.active!==clip.action){
  actor.mixer.stopAllAction()
  actor.active=clip.action.reset().play()
  actor.active.paused=true
  actor.active.setLoop(T.LoopOnce,1)
  actor.active.clampWhenFinished=true
 }
 actor.active.time=Math.min(clip.action.getClip().duration,p/fps)
 actor.mixer.update(0)
 actor.model.updateMatrixWorld()
 const frame=Math.round(position),base=budget.master.takes.find(c=>c[0]===clip.name)
 el('seek').value=frame
 el('frame').innerHTML='<b>'+frame+'</b> / '+duration+'<span class="unit"> 帧</span>'
 el('time').textContent=(position/fps).toFixed(2)+' s'
 el('label').textContent=labels[clip.name]
 el('action').textContent=clip.name.toUpperCase()+(kind==='original'?'':'　F'+String(base[1]+Math.round(p)).padStart(4,'0'))
}
function applyCamera(u,v,cx,cy,cz,span){
 const center=new T.Vector3(cx,cy,cz)
 center.x+=panX*Math.cos(u)
 center.z-=panX*Math.sin(u)
 center.y+=panY
 camera.position.set(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)).multiplyScalar(6).add(center)
 camera.lookAt(center)
 const h=span*zoom*.5,w=h*canvas.width/canvas.height
 Object.assign(camera,{left:-w,right:w,top:h,bottom:-h})
 camera.updateProjectionMatrix()
 renderer.render(stage,camera)
}
function draw(){
 if(!actor)return
 const u=rad(yaw),v=rad(tilt),aspect=canvas.width/canvas.height
 const joint=name=>actor.joints[name]?.getWorldPosition(new T.Vector3())
 let h=1.986,w=1.348,center=new T.Vector3(0,.929,0)
 const rest=['Salute','Lion Oath','Unarmed'].includes(take)
 const move=['Walk Free','Run Free'].includes(take)
 if(rest||move){
  if(take!=='Unarmed'&&!move)center.x=-.027
  if(take==='Lion Oath')center.x=-.068
  // Fit the moving hem even on portrait screens, where width limits the view.
  if(take==='Salute')w=1.47
  if(move){center.z=take==='Run Free'?-.184:-.077;w=take==='Run Free'?1.63:1.48;h=2.16}
  else if(el('compare').value){
   h=1.895
   w=take==='Salute'?1.28+.19*Math.min(1,Math.abs(Math.sin(u))*4):1.28
   center.y=.927
  }
 }else{
  const ready=['Walk','Run','Guard'].includes(take)
  const lifting=take==='Draw'||take==='Recover'
  center.set(0,ready||lifting?1.14:1.25,take==='Run' ? .22 : ready ? .323 : lifting ? .513 : .451)
  h=ready||lifting?2.466:2.83
  if(take==='Cleave'||take==='Rise'||take==='sequence'){h=3.014;center.y=1.294}
  if(take==='Sweep'){center.y=1.071;h=2.775}
  w=take==='Run' ? 2.62 : ready ? 2.19 : lifting ? 2.81 : 3.73
 }
 if(preset==='face'){
  center=joint('head').add(new T.Vector3(0,.066,.009));h=.489;w=.491
 }else if(preset==='lion'){
  center=joint('Lion_pauldron')||joint('right_arm')
  center.x-=.03;center.y-=.076;center.z+=.043;h=.61;w=.65
 }else if(preset==='blade'){
  center=joint('Lionheart');h=.693;w=.831
 }
 applyCamera(u,v,center.x,center.y,center.z,Math.max(h,w/aspect))
}
function resize(){
 const {width,height}=el('surface').getBoundingClientRect(),dpr=Math.min(lightweight?1.5:2,devicePixelRatio)
 renderer.setSize(Math.max(1,Math.floor(width*dpr)),Math.max(1,Math.floor(height*dpr)),false)
 draw()
}
function angle(mode){
 preset=mode
 panX=panY=0
 zoom=1
 setSpin(false)
 yaw=({face:0,lion:-36,blade:take==='Lion Oath'?-74:28,side:-90,back:180})[mode]??
  ({Cleave:46,Sweep:-32,Rise:-68,Guard:-26,Draw:-29,Recover:-29,Walk:-62,Run:-65,'Walk Free':-74,'Run Free':-74,sequence:-37})[take]??0
 tilt=mode==='auto'?({Cleave:6,Sweep:16,Rise:4,sequence:7})[take]??1:['blade','lion'].includes(mode)?6:mode==='face'?0:1
 presets.forEach(b=>b.setAttribute('aria-pressed',b.dataset.shot===preset))
 draw()
}
function choose(name,play=true,at=0,keep=false){
 take=name
 parts=(name==='sequence'?sequence:[name]).map(n=>{
  const action=actor.actions[n]
  return {name:n,action,length:Math.round(fps*action.getClip().duration)}
 })
 el('hit').hidden=take!=='sequence'&&!contact[take]
 el('hit').textContent=take==='sequence'?'下一击':'命中帧'
 duration=parts.reduce((s,k)=>s+k.length,0)
 position=clamp(at,0,duration)
 el('seek').max=duration
 setPlaying(play)
 el('takes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.take===take))
 const free=take==='Unarmed'||take.endsWith('Free')
 presets.find(b=>b.dataset.shot==='blade').disabled=free
 // The GLB scales the sword down for portability. Skip both draws in the viewer.
 if(kind!=='original')actor.joints.Blade.visible=actor.joints.Hilt.visible=!free
 pose()
 if(!keep)angle('auto')
 else draw()
}
async function change(id){
 const ticket=++request
 el('msg').hidden=false
 let next
 try{next=await load(id)}catch(e){fail(e);return}
 if(ticket!==request)return
 if(actor)stage.remove(actor.model)
 const returnToArt=kind==='original'&&id!=='original'&&el('compare').value==='art'
 actor=next
 setClay(el('clay').getAttribute('aria-pressed')==='true')
 kind=id
 stage.add(actor.model)
 const info=budget[id]
 el('meta').innerHTML=info.triangles.toLocaleString('en-US')+' TRI<br>'+info.bones+' 骨　·　采样 '+fps+' FPS'
 el('lod').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===id))
 el('takes').replaceChildren()
 const available=Object.keys(actor.actions)
 if(id!=='original')available.push('sequence')
 for(const name of available){
  const button=document.createElement('button')
  button.textContent=labels[name]
  button.dataset.take=name
  if(['Draw','Walk','Unarmed','sequence'].includes(name))button.dataset.chapter=''
  if(name==='sequence')button.id='sequence'
  button.onclick=()=>{choose(name);button.scrollIntoView({block:'nearest',inline:'nearest'})}
  el('takes').append(button)
 }
 if(returnToArt)choose('Salute',false,85)
 else if(take&&available.includes(take))choose(take,playing,position,true)
 else if(id==='original')choose('Lion Oath',false)
 else choose('Salute',false,85)
 el('msg').hidden=true
 resize()
}
function seek(p){
 setPlaying(false)
 position=clamp(p,0,duration)
 pose()
 draw()
}
function fail(e){
 console.error(e)
 el('msg').hidden=false
 el('msg').textContent='载入失败，请检查浏览器的 WebGL 2 支持。'+e.message
}
function controls(){
 for(const [key,label] of Object.entries(kinds)){
  if(!el(key))continue
  const b=document.createElement('button')
  b.textContent=label
  b.dataset.kind=key
  b.onclick=()=>change(key)
  el('lod').append(b)
 }
 if(el('lod').childElementCount===1)el('lod').firstElementChild.textContent=kinds[kind]+'档'
 el('compare').onchange=e=>{
  const id=e.target.value,ref=el('reference')
  ref.parentElement.hidden=!id
  if(id){
   ref.src='data:image/jpeg;base64,'+el('ref-'+id).textContent
   ref.alt=e.target.selectedOptions[0].textContent
   el('badge').textContent=String(e.target.selectedIndex).padStart(2,'0')+'   /   '+ref.alt
   if(id==='art')choose(kind==='original'?'Lion Oath':'Salute',false,kind==='original'?0:85)
   else{choose('Unarmed',false);angle(id==='calm'?'face':id==='front'?'auto':id)}
  }
  resize()
 }
 presets.forEach(b=>b.onclick=()=>angle(b.dataset.shot))
 el('hit').onclick=()=>{
  let elapsed=0,first
  for(const part of parts){
   const frame=elapsed+contact[part.name]
   if(Number.isFinite(frame)){
    first??=frame
    if(frame>position+.5)return seek(frame)
   }
   elapsed+=part.length
  }
  seek(first)
 }
 el('seek').oninput=e=>seek(+e.target.value)
 el('next').onclick=()=>seek(Math.round(position)+1)
 el('prev').onclick=()=>seek(Math.round(position)-1)
 el('spin').onclick=()=>setSpin(!spin)
 el('clay').onclick=()=>{
  if(!actor)return
  setClay(el('clay').getAttribute('aria-pressed')!=='true')
  draw()
 }
 el('play').onclick=()=>setPlaying(!playing)
 const pts=new Map()
 const dist=()=>{const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 const scale=f=>zoom=clamp(zoom*f,.114,3.4)
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);setSpin(false)}
 canvas.onlostpointercapture=e=>pts.delete(e.pointerId)
 canvas.onpointermove=e=>{
  const p=pts.get(e.pointerId)
  if(!p)return
  const dx=e.x-p.x,dy=e.y-p.y,L=pts.size===2?dist():0
  pts.set(e.pointerId,e)
  if(L)scale(L/Math.max(dist(),1))
  if(e.buttons===2||e.shiftKey||L){
   const unit=2*camera.top/canvas.clientHeight*(L?.5:1)
   panY+=dy*unit
   panX-=dx*unit
  }else{yaw-=dx*.34;tilt=clamp(tilt+dy*.23,-65,68)}
  draw()
 }
 canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(e.deltaY*.0014));draw()}
 canvas.ondblclick=()=>angle('auto')
 window.onkeydown=e=>{
  if(!actor||e.target.matches('select')||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(Math.round(position)+(e.key==='ArrowLeft'?-1:1))}
  if(e.code==='Space'){e.preventDefault();setPlaying(!playing)}
  if(e.key==='Escape')angle('auto')
 }
 new ResizeObserver(resize).observe(el('surface'))
}
async function start(){
 setup()
 await change(Object.keys(kinds).find(el))
 if(!actor)return
 controls()
 el('lod').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind))
 if(offline)window.studio=async(id,name,fr,w,h,y,c,s,t=0,x=0,z=0)=>{
  if(kind!==id)await change(id)
  choose(name,false,fr,true)
  setSpin(false)
  panX=panY=0
  zoom=1
  renderer.setSize(w,h,false)
  stage.background=new T.Color(0xe4dfea)
  applyCamera(rad(y),rad(t),x,c,z,s)
  const png=canvas.toDataURL()
  stage.background=null
  return png
 }
 let last=0
 function tick(now){
  const dt=Math.min((now-last)/1000,.1)
  last=now
  if(spin)yaw+=dt*23
  if(playing){
   position=(position+dt*fps*Number(el('speed').value))%duration
   pose()
  }
  if(spin||playing)draw()
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
start().catch(fail)
