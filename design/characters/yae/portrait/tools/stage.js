// Offline review stage. Lighting and orbit controls adapted from the Moonlit Arcade review stage.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

const el=id=>document.getElementById(id),canvas=document.querySelector('canvas')
const budget=JSON.parse(el('budget').textContent),fps=budget.master.fps
const labels={TwoKnocks:'两叩一顿',Idle:'倚锤',Quiet:'静立',Walk:'持锤走',Run:'持锤跑',
 Crush:'重砸',Sweep:'横扫',Rise:'挑锤',Lift:'双手提锤',Recover:'收势',Carry:'持锤待机',
 'Walk Free':'徒手走','Run Free':'徒手跑',sequence:'援战连演'}
const kinds={portrait:'近景',web:'网页',original:'旧模'}
const sequence=['Lift','Carry','Crush','Sweep','Rise','Recover']
const contact={Crush:42,Sweep:42,Rise:42,TwoKnocks:24,Lift:64}
const expressions={calm:['Quiet',0],guard:['Rise',20],smile:['TwoKnocks',201]}
// Absolute Blender frames. Offsets are in the Y-up scene, in metres.
const markers=[
 [1281,'蓄力 · 右肩','right_arm',.412,-20,7,.047,-.034,.01],
 [1088,'高举 · 腋下','right_arm',.434,-24,6,.017,.048],
 [1077,'提锤 · 左腕','left_hand',.392,15,26],
 [1214,'横扫 · 右腕','right_hand',.391,-6,-5],
 [1237,'回摆 · 袖口','left_hand',.443,23,4],
 [1293,'上挑 · 右腕','right_hand',.354,-20,13],
 [1331,'收锤 · 左腕','left_hand',.354,12,20],
 [1023,'持锤跑 · 肘窝','right_elbow',.424,-42,4],
 [1034,'持锤跑 · 左袖翻边','left_elbow',.347,42,-9,.114,-.25,-.15],
 [1028,'持锤跑 · 左膝','left_shin',.492,18,4],
 [1048,'持锤跑 · 右膝','right_shin',.492,-19,4],
 [1012.5,'持锤跑 · 左靴','left_foot',.352,85,7,0,-.078,.015],
 [1032.5,'持锤跑 · 右靴','right_foot',.352,-85,7,0,-.078,.015],
 [25,'初叩','left_hand',.286,-4,7,-.125,.005],
 [39,'抬指','left_hand',.286,-4,7,-.125,.005],
 [52,'再叩','left_hand',.286,-4,7,-.125,.005],
 [131.5,'顿地前 · 握柄','right_hand',.35,-27,-4,.0123,.092,.0707],
 [1099.5,'重砸 · 握柄','right_hand',.311,-76,-14,.0573,-.0755,-.021],
 [1207.5,'横扫 · 握柄','right_hand',.309,-48,-48,-.0159,-.0594,-.0742],
 [1305.375,'上挑 · 握柄','right_hand',.305,-67,-43,.0492,-.0622,-.0547],
 [133,'顿地 · 晚钟','EveningBell',.517,-24,14,0,.134],
 [142,'余摆 · 铜舌','EveningBell',.239,2,1.6,0,.12,.091],
 [1496,'双手提锤','right_hand',.502,-31,9,.046,.081],
 [1661,'收势换握','right_hand',.565,-12,6,.102,.089],
 [1,'倚锤 · 前襟','pelvis',.511,-2,2,-.023,.028,.116],
 [415,'倚锤 · 侧辫与袖口','plait',.49,58,3,-.025,-.06,-.008],
 [622,'静立 · 垂袖','left_hand',.613,4,4,-.027,-.098,-.034],
 [1189,'横扫 · 起褶','pelvis',.568,-7,20,-.13,.074,.154],
 [1461,'提锤 · 右后衬边','pelvis',.414,-119,5,-.191,-.055,-.032],
 [202,'闭眼笑','head',.399,-2,6,0,.036,.055],
 [216,'抬眼','head',.399,24,6,0,.036,.055],
 [621,'静立 · 鬓发','head',.398,-2,2,0,.027,.055]
]
let marker
const presets=[...document.querySelectorAll('[data-shot]')]
const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,16)
const cache=new Map()
const clay=new T.MeshStandardMaterial({color:0xb6acba,roughness:.69})
const clayBoth=clay.clone()
clayBoth.side=T.DoubleSide
const offline=location.hash==='#still',lightweight=!!el('web')&&!el('portrait')
const rad=T.MathUtils.degToRad,clamp=T.MathUtils.clamp
let renderer,floor,kind,actor,take,parts,playing=false,spin=false,position=0,duration=0,request=0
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
 floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.157,color:0x422542}))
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
 // F621 is the shared head-relative camera reference for all three expression plates.
 if(actions.Quiet){
  actions.Quiet.play()
  mixer.update(0)
  joints.head.updateWorldMatrix(true,false)
  value.calmInverse=joints.head.matrixWorld.clone().invert()
  mixer.stopAllAction()
 }
 cache.set(id,value)
 return value
}
function setClay(on){
 el('clay').setAttribute('aria-pressed',on)
 for(const [object,material,visible] of actor.surfaces){
  object.visible=visible&&!(on&&material.transparent)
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
const cursor=v=>!playing&&Number.isInteger(v*8)?v:Math.round(v)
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
 const frame=cursor(position),base=budget.master.takes.find(c=>c[0]===clip.name)
 el('seek').value=frame
 el('frame').innerHTML='<b>'+frame+'</b> / '+duration+'<span class="unit"> 帧</span>'
 el('time').textContent=(position/fps).toFixed(2)+' s'
 el('label').textContent=labels[clip.name]
 el('action').textContent=clip.name.toUpperCase()+(kind==='original'?'':'　F'+String(base[1]+cursor(p)).padStart(4,'0'))
}
function applyCamera(u,v,cx,cy,cz,span,followHead=false){
 const center=new T.Vector3(cx,cy,cz)
 center.x+=panX*Math.cos(u)
 center.z-=panX*Math.sin(u)
 center.y+=panY
 camera.position.set(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)).multiplyScalar(6).add(center)
 camera.lookAt(center)
 if(followHead)camera.applyMatrix4(new T.Matrix4().multiplyMatrices(actor.joints.head.matrixWorld,actor.calmInverse))
 const h=span*zoom*.5,w=h*canvas.width/canvas.height
 // Fade an edge-on floor shadow before it breaks into disconnected pixels.
 floor.material.opacity=.157*T.MathUtils.smoothstep(Math.abs(Math.sin(v))*canvas.height/(2*h),.35,2.5)
 Object.assign(camera,{left:-w,right:w,top:h,bottom:-h})
 camera.updateProjectionMatrix()
 renderer.render(stage,camera)
}
const comparingArt=()=>take==='TwoKnocks'&&el('compare').value==='art'
const comparingExpression=()=>expressions[el('compare').value]?.[0]===take
function draw(){
 if(!actor)return
 const u=rad(yaw),v=rad(tilt),aspect=canvas.width/canvas.height
 const joint=name=>actor.joints[name]?.getWorldPosition(new T.Vector3())
 let h=1.916,w=1.366,center=new T.Vector3(0,.865,.074)
 const bare=take==='Quiet'||take.endsWith('Free')
 const followHead=preset==='face'&&comparingExpression()
 if(take==='Idle'||take==='TwoKnocks'){
  // The train swings furthest behind her just after the strike (F138).
  // Centre the orbit between that arc and the front corner of the anvil.
  center.set(-.072,.863,-.07)
  w=1.411
  if(comparingArt()){
   // Match the saved Cycles camera. Translate the pivot along the same
   // line of sight so a turn on a narrow screen still includes the train.
   center.set(-.0983986,.8342995,-.07)
   h=1.81621;w=1.464
  }
 }else if(bare){
  if(take==='Quiet'){center.set(.0048,.8566,.0402);h=1.815;w=1.14}
  else{center.z=-.066;w=1.84;h=1.971}
 }else if(['Walk','Run','Carry','Lift','Recover'].includes(take)){
  center.set(-.132,.887,.083);w=1.962;h=2.024
 }else{
  center.set(-.038,1.219,.449);h=2.829;w=3.572
  if(take==='Sweep'){center.y=1.013;h=2.44}
 }
 if(preset==='marker'){
  const [,,bone,span,,,x=0,y=0,z=0]=marker
  center=joint(bone).add(new T.Vector3(x,y,z))
  w=h=span
 }else if(preset==='face'){
  if(followHead){
   center.set(.00018,1.53649,.0791)
   w=h=.3333
  }else{
   center=joint('head').add(new T.Vector3(-.003,.043,.044))
   h=.417;w=.456
  }
 }else if(preset==='arm'){
  center=joint('right_arm').lerp(joint('left_arm'),Math.min(.39,.2*aspect));center.y-=.031;h=.528;w=.545
 }else if(preset==='grip'){
  center=joint('right_hand').lerp(joint('left_hand'),.51);h=.514;w=.612
 }else if(preset==='bell'){
  center=new T.Vector3(0,.124,0).applyMatrix4(actor.joints.EveningBell.matrixWorld)
  h=.539;w=.612
 }
 applyCamera(u,v,center.x,center.y,center.z,Math.max(h,w/aspect),followHead)
}
function resize(){
 const {width,height}=el('surface').getBoundingClientRect()
 // Supersample small comparison panes even on displays with a 1:1 pixel ratio.
 const dpr=Math.min(lightweight?1.5:2,Math.min(width,height)<300?2:devicePixelRatio)
 renderer.setSize(Math.max(1,Math.floor(width*dpr)),Math.max(1,Math.floor(height*dpr)),false)
 draw()
}
function angle(mode){
 preset=mode
 panX=panY=0
 zoom=1
 setSpin(false)
 yaw=({face:-4,arm:-42,grip:-12,bell:-17,side:-90,back:180})[mode]??
  ({Crush:46,Sweep:-38,Rise:-68,Carry:-12,Lift:-27,Recover:-27,Walk:-62,Run:-65,'Walk Free':-74,'Run Free':-74,sequence:-37})[take]??0
 tilt=mode==='auto'?({Crush:4,Sweep:12,Rise:3,sequence:5})[take]??.46:['grip','arm','bell'].includes(mode)?6:mode==='face'?1.27:1
 if(take==='Quiet'&&['auto','side','back'].includes(mode))tilt=.27
 if(mode==='auto'&&comparingArt()){yaw=1.632;tilt=1.377}
 if(mode==='face'&&comparingExpression()){yaw=-.6;tilt=1.628}
 if(mode==='marker'){yaw=marker[4];tilt=marker[5]}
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
 el('hit').textContent=({sequence:'下一击',TwoKnocks:'下一拍',Lift:'双手握定'})[take]||'命中帧'
 duration=parts.reduce((s,k)=>s+k.length,0)
 position=clamp(at,0,duration)
 el('seek').max=duration
 setPlaying(play)
 el('takes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.take===take))
 for(const b of presets)if(['grip','bell'].includes(b.dataset.shot))b.disabled=take==='Quiet'||take.endsWith('Free')
 pose()
 if(!keep)angle('auto')
 else draw()
}
function showReference(id){
 if(id==='art')return choose('TwoKnocks',false)
 // The old asset only has Idle and TwoKnocks.
 const [clip,at]=expressions[id]||['Quiet',0]
 if(kind==='original')choose('Idle',false)
 else choose(clip,false,at)
 angle(expressions[id]?'face':id==='front'?'auto':id)
}
async function change(id){
 const ticket=++request
 el('msg').hidden=false
 let next
 try{next=await load(id)}catch(e){fail(e);return}
 if(ticket!==request)return
 if(actor)stage.remove(actor.model)
 const reference=(kind==='original'||id==='original')&&el('compare').value
 actor=next
 setClay(el('clay').getAttribute('aria-pressed')==='true')
 kind=id
 el('marker').disabled=kind==='original'
 if(kind==='original'&&preset==='marker')preset='auto'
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
  if(['Lift','Crush','Walk','Quiet','sequence'].includes(name))button.dataset.chapter=''
  if(name==='sequence')button.id='sequence'
  button.onclick=()=>{choose(name);button.scrollIntoView({block:'nearest',inline:'nearest'})}
  el('takes').append(button)
 }
 if(reference)showReference(reference)
 else if(take&&available.includes(take))choose(take,playing,position,true)
 else choose('TwoKnocks',false)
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
 for(const [frame,title] of markers)el('marker').add(new Option('F'+String(frame).padStart(4,'0')+'　'+title,frame))
 el('marker').onchange=e=>{
  const frame=Number(e.target.value)
  if(!frame)return
  marker=markers.find(([f])=>f===frame)
  const [clip,first]=budget.master.takes.find(([,a,b])=>frame>=a&&frame<=b)
  e.target.selectedIndex=0
  e.target.blur()
  choose(clip,false,frame-first)
  angle('marker')
  el('takes').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
 }
 el('compare').onchange=e=>{
  const id=e.target.value,ref=el('reference')
  ref.parentElement.hidden=!id
  if(id){
   ref.dataset.study=expressions[id]?'face':id
   ref.src='data:image/webp;base64,'+el('ref-'+id).textContent
   ref.alt=e.target.selectedOptions[0].textContent
   el('badge').textContent=String(e.target.selectedIndex).padStart(2,'0')+'   /   '+ref.alt
   showReference(id)
  }
  resize()
 }
 presets.forEach(b=>b.onclick=()=>angle(b.dataset.shot))
 el('hit').onclick=()=>{
  if(take==='TwoKnocks'){seek([24,51,132].find(t=>t>position+.5)??24);return}
  let elapsed=0,first
  for(const part of parts){
   const frame=elapsed+(take==='sequence'&&part.name==='Lift'?NaN:contact[part.name])
   if(Number.isFinite(frame)){
    first??=frame
    if(frame>position+.5)return seek(frame)
   }
   elapsed+=part.length
  }
  seek(first)
 }
 el('seek').oninput=e=>seek(+e.target.value)
 el('next').onclick=()=>seek(Math.floor(position)+1)
 el('prev').onclick=()=>seek(Math.ceil(position)-1)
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
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();el(e.key==='ArrowLeft'?'prev':'next').click()}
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
  if(take!==name)choose(name,false,fr,true)
  else {position=clamp(fr,0,duration);pose()}
  setSpin(false)
  panX=panY=0
  zoom=1
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
  stage.background=new T.Color(0xd8d0e3)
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
