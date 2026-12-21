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
  stage.environmentIntensity=.291
  stage.add(model,new T.HemisphereLight(0xfff6f4,0xdfb5c6,.69))
  function light(x,y,z,color,intensity){
    const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);stage.add(l)
    return l
  }
  const key=light(-3.1,4.8,4.3,0xfff4ed,1.96)
  light(4.4,1.2,2.5,0xf0e9ff,.45)
  light(1,2.1,-3.4,0xffe3f9,1.46)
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
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.185,color:0x422542}))
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.001
  stage.add(floor)
  const bell=model.getObjectByName('EveningBell')
  animations.push(T.AnimationClip.parse(JSON.parse(el('relaxed').textContent)))
  const mixer=new T.AnimationMixer(model),actions=animations.map(clip=>mixer.clipAction(clip))
  const nav=[...document.querySelectorAll('nav button')]
  let armed=1,clip=0,time=0,turn=false,play=false,view=0,yaw=0,tilt=0,cy=87,cx=0,cz=0,size=195
  const angles=[[0,87,194,4,-5],[-6,152,51,1,1],[-90,87,194,1,0,8],[180,87,194,1,-4],[-24,113,51,9,-24,21],[-14,16,54,7,-37.1,20.6],[20,35,78,3,0,7]]
  function draw(){
    const u=yaw*Math.PI/180,v=tilt*Math.PI/180,ctr=new T.Vector3(cx,cy,cz).multiplyScalar(.01)
    camera.position.set(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)).multiplyScalar(5).add(ctr)
    camera.lookAt(ctr)
    const h=size/200,w=h*canvas.width/canvas.height
    Object.assign(camera,{left:-w,right:w,top:h,bottom:-h})
    camera.updateProjectionMatrix()
    r.render(stage,camera)
  }
  function pose(){
    mixer.stopAllAction()
    actions[armed?clip:2].play()
    mixer.setTime(time)
    bell.visible=!!armed
    el('pose').setAttribute('aria-pressed',!!armed)
    el('pose').textContent=armed?'持锤':'空手'
    el('knock').setAttribute('aria-pressed',!!clip)
    el('idle').setAttribute('aria-pressed',!clip)
    el('seek').value=time
    el('play').textContent=play?'暂停':'播放'
    el('play').setAttribute('aria-pressed',play)
    el('time').textContent=time.toFixed(2)+' s'
  }
  function preset(i){
    view=i
    ;[yaw,cy,size,tilt,cx=0,cz=0]=angles[i]
    if((i===4||i===5)&&!armed){armed=1;pose()}
    if(!i&&!armed)cx=0
    const width=[112,50,103,112,56,56,54][i]
    size=Math.max(size,width*innerHeight/innerWidth)
    if(innerWidth<=820||innerHeight<=600){
      size=Math.max(size*1.26,width*innerHeight/innerWidth)
      cy+=size*.012
    }
    nav.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    draw()
  }
  function resize(){
    const dpr=Math.min(2,devicePixelRatio)
    r.setSize(Math.floor(innerWidth*dpr),Math.floor(innerHeight*dpr),false)
    canvas.style.width='100%';canvas.style.height='100%'
    preset(view)
  }
  nav.forEach((b,i)=>b.onclick=()=>preset(i))
  el('pose').onclick=()=>{armed=1-armed;clip=0;time=0;pose();preset(view===4||view===5?0:view)}
  el('spin').onclick=()=>el('spin').setAttribute('aria-pressed',turn=!turn)
  el('play').onclick=()=>{play=!play;pose();draw()}
  el('idle').onclick=()=>{clip=0;time=0;play=true;pose();draw()}
  el('knock').onclick=()=>{clip=1;time=0;armed=1;play=true;pose();draw()}
  el('seek').oninput=e=>{time=+e.target.value;play=false;pose();draw()}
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
      const a=yaw*Math.PI/180,f=size/innerHeight*(L?.5:1)
      cy+=dy*f;cx-=dx*f*Math.cos(a);cz+=dx*f*Math.sin(a)
    }else{
      yaw-=dx*.34;tilt=Math.min(70,Math.max(-45,tilt+dy*.23))
    }
    draw()
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0014));draw()}
  canvas.ondblclick=()=>preset(0)
  window.onresize=resize
  window.onkeydown=e=>{
    if(e.target.tagName==='INPUT')return
    if(e.key==='ArrowLeft')yaw-=10
    if(e.key==='ArrowRight')yaw+=10
    if(e.key==='ArrowUp')zoom(.9)
    if(e.key==='ArrowDown')zoom(1.1)
    if(e.key==='Escape')preset(0)
    draw()
  }
  pose();resize();el('msg').remove()
  let last=0
  function tick(now){
    const dt=Math.min((now-last)/1000,.075);last=now
    if(turn)yaw+=dt*21
    if(play){time=(time+dt)%5;mixer.update(dt);el('seek').value=time;el('time').textContent=time.toFixed(2)+' s'}
    if(turn||play)draw()
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if(location.hash==='#still')window.studio=(w,h,y,c,s,t=0,x=0,a=1,z=0,bg=0xf0ebef,sec=0,which=0)=>{
    turn=play=false;clip=which;r.setSize(w,h,false)
    yaw=y;cy=c;size=s;tilt=t;cx=x;armed=a;cz=z;time=sec
    pose()
    stage.background=bg===-1?null:new T.Color(bg)
    draw()
    return canvas.toDataURL()
  }
}
start().catch(e=>{window.failed=e.message;console.error(e);el('msg').textContent='模型加载失败　'+e.message})
