import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const el=id=>document.getElementById(id),canvas=document.querySelector('canvas')
async function start(){
  const bin=atob(el('data').textContent)
  el('data').remove()
  const bytes=new Uint8Array(bin.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=bin.charCodeAt(i)
  const file=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const {scene:model,animations}=await new GLTFLoader().parseAsync(file,'')
  const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:location.hash==='#still'})
  const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,12)
  const pmrem=new T.PMREMGenerator(r),room=new RoomEnvironment()
  stage.environment=pmrem.fromScene(room,.045).texture
  room.dispose();pmrem.dispose()
  r.toneMapping=T.NeutralToneMapping
  r.toneMappingExposure=.94
  stage.environmentIntensity=.32
  stage.add(model,new T.HemisphereLight(0xfff6f4,0xe2cce1,.85))
  function light(x,y,z,color,intensity){
    const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);stage.add(l)
    return l
  }
  const key=light(-2.45,4,4.3,0xfff4ed,1.48)
  light(3.4,1.7,3.5,0xf0e9ff,.61)
  light(1,2.1,-3.4,0xffe3f9,1.91)
  light(-4,1,-2.1,0xffdbbd,.65)
  r.shadowMap.enabled=true
  r.shadowMap.type=T.PCFShadowMap
  key.castShadow=true
  key.target.position.set(0,1,0);stage.add(key.target)
  Object.assign(key.shadow.camera,{left:-1.15,right:1.15,bottom:-1.15,top:1.15,near:2,far:9})
  key.shadow.mapSize.set(2048,2048)
  key.shadow.normalBias=.002;key.shadow.bias=-.00016;key.shadow.radius=3
  model.traverse(o=>{
    if(!o.isMesh)return
    o.frustumCulled=false
    if(o.material.map)o.material.map.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy())
    if(o.material.transparent)o.material.depthWrite=false
    o.castShadow=!o.material.transparent
    o.receiveShadow=true
  })
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.145,color:0x422542}))
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.001
  stage.add(floor)
  const mixer=new T.AnimationMixer(model),actions=animations.map(clip=>mixer.clipAction(clip))
  const nav=[...document.querySelectorAll('nav button')]
  const seek=el('seek'),offset=new T.Vector3(),find=name=>model.getObjectByName(name)
  const gear=[find('Qixue'),find('GreyArrow'),find('Quiver'),...model.children.filter(o=>o.name.startsWith('Swivel_'))]
  const arms=['left','right'].map(k=>['arm','elbow','hand'].map(i=>find(k+'_'+i)))
  const relax=model.children.filter(o=>o.name.includes('Digits')||o.name.startsWith('Sash_'))
  const still=location.hash==='#still'
  let armed=true,clip=0,time=0,turn=false,play=!still&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  let view=0,yaw=0,tilt=0,cy=90,cx=0,cz=0,size=198,follow=null
  const moments=[[0,'起势'],[.24,'闭眼'],[.89,'拂白羽'],[1.91,'辨灰羽'],[2.47,'捏尾'],[3,'抽箭'],[4.22,'侧身'],[5.28,'搭箭'],[6.07,'引弦'],[7.47,'屏息'],[8.23,'缓收'],[9.98,'卸箭'],[11.83,'归筒'],[12.53,'复位']]
  const pressed=(id,on)=>el(id).setAttribute('aria-pressed',String(on))
  function draw(){
    const u=yaw*Math.PI/180,v=tilt*Math.PI/180,ctr=new T.Vector3(cx,cy,cz).multiplyScalar(.01)
    if(follow)follow.getWorldPosition(ctr).add(offset)
    camera.position.set(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)).multiplyScalar(5).add(ctr)
    camera.lookAt(ctr)
    const h=size/200,w=h*canvas.width/canvas.height
    Object.assign(camera,{left:-w,right:w,top:h,bottom:-h})
    camera.updateProjectionMatrix()
    r.render(stage,camera)
  }
  function pose(){
    const duration=animations[clip].duration
    mixer.setTime(time)
    if(!armed){
      for(const [i,[arm,elbow,hand]] of arms.entries()){
        const s=i?-1:1
        arm.rotation.set(-.037+.015*Math.sin(time*1.79+i),-.024*s,.031*s)
        elbow.rotation.set(-.071,.079*s,-.049*s)
        hand.rotation.set(.104,.41*s,-.016*s)
      }
      for(const m of relax)m.morphTargetInfluences.fill(0)
    }
    seek.value=time
    el('clock').value=time.toFixed(1)+' / '+duration.toFixed(1)+' s'
    el('moment').textContent=clip?moments.findLast(([t])=>t<=time)[1]:'待机'
  }
  function controls(){
    for(const [id,on] of Object.entries({armed,bare:!armed,feather:clip===1,idle:clip===0,spin:turn}))pressed(id,on)
    el('play').textContent=play?'暂停':'播放'
  }
  function switchTo(equipped,action,seconds=0){
    armed=equipped;clip=action;time=seconds
    mixer.stopAllAction()
    actions[clip].reset().play()
    for(const o of gear)o.visible=armed
    seek.max=animations[clip].duration
    pose();controls()
  }
  function preset(i){
    view=i
    if(i>=6&&!armed)switchTo(true,0)
    const full=clip?[108,229,12]:armed?[90,193,4]:[84,181,0]
    const angles=[[0,...full],[-90,...full],[180,...full],[0,149.2,48,0],[-90,150,45,0],[90,150,45,0],[31,0,38,0],[-34,0,37,0]]
    ;[yaw,cy,size,cx]=angles[i]
    tilt=i>=6?6:0
    cz=i===1?5:i===4||i===5?-.5:0
    follow=i===6?find('Qixue'):i===7?find('GreyArrow'):null
    offset.set(0,i===7?-.046:0,0)
    size=Math.max(size,(i<3?(clip?163:117):i<6?43:34)*canvas.height/canvas.width)
    nav.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    draw()
  }
  function resize(){
    const dpr=Math.min(2,devicePixelRatio)
    r.setSize(Math.floor(canvas.clientWidth*dpr),Math.floor(canvas.clientHeight*dpr),false)
    preset(view)
  }
  nav.forEach((b,i)=>b.onclick=()=>preset(i))
  el('armed').onclick=()=>{switchTo(true,clip,time);preset(view)}
  el('bare').onclick=()=>{switchTo(false,0);preset(view>=6?0:view)}
  el('feather').onclick=()=>{play=true;switchTo(true,1);preset(0)}
  el('idle').onclick=()=>{play=true;switchTo(armed,0);preset(0)}
  if(location.protocol==='http:'||location.protocol==='https:'){
    el('field').hidden=false
    el('field').onclick=()=>location.assign('../demo.html')
  }
  el('spin').onclick=()=>{turn=!turn;controls()}
  el('play').onclick=()=>{play=!play;controls()}
  seek.oninput=()=>{
    play=false;time=Math.min(seek.valueAsNumber,animations[clip].duration-.0001)
    pose();controls();draw()
  }
  const pts=new Map()
  const dist=()=>{const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  const zoom=t=>size=Math.max(12,Math.min(356,size*t))
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)}
  canvas.onlostpointercapture=e=>pts.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const p=pts.get(e.pointerId)
    if(!p)return
    const dx=e.x-p.x,dy=e.y-p.y,L=pts.size===2?dist():0
    pts.set(e.pointerId,e)
    if(L)zoom(L/Math.max(dist(),1))
    if(e.buttons===2||e.shiftKey||L){
      const a=yaw*Math.PI/180,f=size/canvas.clientHeight*(L?.5:1)
      const move=new T.Vector3(-dx*f*Math.cos(a),dy*f,dx*f*Math.sin(a))
      if(follow)offset.addScaledVector(move,.01)
      else{cy+=move.y;cx+=move.x;cz+=move.z}
    }else{
      yaw-=dx*.34;tilt=Math.min(70,Math.max(-45,tilt+dy*.23))
    }
    draw()
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0014));draw()}
  canvas.ondblclick=()=>preset(0)
  window.onresize=resize
  window.onkeydown=e=>{
    if(e.target===seek)return
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();el('play').click()}
    if(e.key==='ArrowLeft')yaw-=10
    if(e.key==='ArrowRight')yaw+=10
    if(e.key==='ArrowUp')zoom(.9)
    if(e.key==='ArrowDown')zoom(1.1)
    if(e.key==='Escape')preset(0)
    draw()
  }
  switchTo(true,0);resize();el('msg').remove()
  let last=0
  function tick(now){
    const dt=last?Math.min((now-last)/1000,.125):0;last=now
    if(turn)yaw+=dt*21
    if(play){time=(time+dt)%animations[clip].duration;pose()}
    if(turn||play)draw()
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if(still)window.studio=(w,h,y,c,s,t=0,x=0,a=1,z=0,bg=0xeeeaf0,sec=0)=>{
    r.setSize(w,h,false)
    play=turn=false;follow=null
    yaw=y;cy=c;size=s;tilt=t;cx=x;cz=z
    switchTo(a!==-1,a===0?1:0,sec)
    stage.background=bg===-1?null:new T.Color(bg)
    draw()
    return canvas.toDataURL()
  }
}
start().catch(e=>{window.failed=e.message;console.error(e);el('msg').textContent='模型加载失败　'+e.message})
