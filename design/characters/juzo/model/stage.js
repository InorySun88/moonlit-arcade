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
  r.toneMappingExposure=.99
  stage.environmentIntensity=.46
  stage.add(model,new T.HemisphereLight(0xfff8f1,0xe4e0f5,1.07))
  function light(x,y,z,color,intensity){
    const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);stage.add(l)
    return l
  }
  const key=light(-2,4,4.3,0xfff7ed,1.38)
  light(3.4,1.7,3.5,0xf0e9ff,.61)
  light(1,2.1,-3.4,0xffefd6,1.55)
  light(-4,1,-2.1,0xcadfff,.85)
  r.shadowMap.enabled=true
  r.shadowMap.type=T.PCFShadowMap
  key.castShadow=true
  key.target.position.set(0,1,0);stage.add(key.target)
  Object.assign(key.shadow.camera,{left:-1.15,right:1.15,bottom:-1.15,top:1.15,near:2,far:9})
  const shadowSize=Math.min(innerHeight,innerWidth)<600?1024:2048
  key.shadow.mapSize.set(shadowSize,shadowSize)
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
  const gun=model.getObjectByName('Ballista'),actor=model.children.filter(o=>o.isSkinnedMesh)
  const hand=model.getObjectByName('right_hand')
  const nav=[...document.querySelectorAll('nav button')],poses=[...document.querySelectorAll('.poses button')]
  const seek=el('seek'),play=el('play'),spin=el('spin'),time=el('time')
  const still=location.hash==='#still'
  let mode=0,view=0,yaw=0,tilt=0,cx=0,cy=107,cz=0,size=233,sec=0
  let turn=false,playing=false,solo=false,track=true
  function draw(){
    const u=yaw*Math.PI/180,v=tilt*Math.PI/180,ctr=new T.Vector3(cx,cy,cz).multiplyScalar(.01)
    camera.position.set(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)).multiplyScalar(5).add(ctr)
    camera.lookAt(ctr)
    const h=size/200,w=h*canvas.width/canvas.height
    Object.assign(camera,{left:-w,right:w,top:h,bottom:-h})
    camera.updateProjectionMatrix()
    r.render(stage,camera)
  }
  function fit(){
    // Leave the long ends in frame as the rear hand moves around his right side.
    const a=T.MathUtils.smoothstep(sec,.62,1.56)*(1-T.MathUtils.smoothstep(sec,1.95,2.77))
    const b=T.MathUtils.smoothstep(sec,1.81,2.57)
    const frames=[
      [107,233,-10,-8,166],[95,204,0,0,106],[93,209,3,33,216],
      [107+25*a-14*b,233+52*a-24*b,-10-23*a+13*b,-8+41*b,179+47*a+37*b]]
    // Keep the centre of the palm in frame as it leaves the strap and rolls over the stock.
    const aim=mode===2||mode===3&&sec>2.19
    let grip=mode===1?[100,54,-37,2,41]:[130,50,-5,20,56]
    if(view===4&&mode>=2){
      const p=hand.localToWorld(new T.Vector3(0,-.07,0)).multiplyScalar(100)
      const swing=mode===3?1-T.MathUtils.smoothstep(sec,2.06,2.86):0
      grip=[p.y+4,53+22*swing,p.x,p.z,67+24*swing]
      if(track&&mode===3&&!turn){
        const side=T.MathUtils.smoothstep(sec,.4,1.18)*(1-T.MathUtils.smoothstep(sec,2.53,3.34))
        const back=T.MathUtils.smoothstep(sec,1.24,1.85)
        yaw=-21-side*(67+65*back)
        tilt=10-side*(29-15*back)
      }
    }
    const detail=[
      aim?[159,60,6,5,49]:[165,58,0,1,46],grip,
      [99,47,16,16,42]]
    let width
    ;[cy,size,cx,cz,width]=solo?[0,221,0,0,144]:view<3?frames[mode]:detail[view-3]
    if(innerWidth<innerHeight&&innerWidth<=1000){
      size=Math.max(size*1.31,width*innerHeight/innerWidth*1.1)
      cy-=size*.032
    }else{
      const margin=innerHeight<=660?208:310
      size=Math.max(size,width*innerHeight/Math.max(innerWidth*.64,innerWidth-margin))
    }
  }
  function pose(){
    mixer.setTime(Math.min(sec,actions[mode].getClip().duration-.00001))
    if(solo){gun.position.set(0,0,0);gun.quaternion.identity();gun.scale.setScalar(1)}
    seek.value=sec
    time.value=sec.toFixed(2)+' / '+Number(seek.max).toFixed(2)
    if(track&&mode===3&&!solo&&(view<3||view===4))fit()
  }
  function pause(value){
    playing=!value&&!solo
    play.textContent=playing?'暂停':'播放'
    play.setAttribute('aria-pressed',playing)
  }
  function rotation(value){
    if(value&&view===4)track=false
    turn=value
    spin.setAttribute('aria-pressed',turn)
  }
  function activate(){
    mixer.stopAllAction()
    actions[solo?0:mode].reset().play()
    actor.forEach(o=>o.visible=!solo)
    floor.visible=!solo
    seek.max=Math.round(100*actions[mode].getClip().duration)/100
    play.hidden=seek.hidden=time.hidden=solo
    poses.forEach((button,i)=>button.setAttribute('aria-pressed',!solo&&mode===[0,2,1,3][i]))
    el('weapon').setAttribute('aria-pressed',solo)
    el('weapon').textContent=solo?'回人物':'弩炮'
    pose()
  }
  function preset(i){
    rotation(false)
    if(i===6){
      solo=!solo
      i=0
      pause(true);sec=0;activate()
    }else if(solo&&i>2){solo=false;activate()}
    view=i;track=true
    document.body.toggleAttribute('data-detail',i>2)
    nav.slice(0,6).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    yaw=[0,-90,180,-12,mode===1?-72:-21,14][i]
    tilt=i<3?0:i===4&&mode>=2?10:4
    fit();draw()
  }
  function select(next){
    const before=playing
    mode=next;solo=false;sec=0
    activate()
    pause(!(mode===3||before))
    preset(0)
  }
  function resize(){
    const dpr=Math.min(2,devicePixelRatio)
    r.setSize(Math.floor(innerWidth*dpr),Math.floor(innerHeight*dpr),false)
    fit();draw()
  }
  function jump(t){
    sec=Math.max(0,Math.min(Number(seek.max),t))
    pause(true);pose();draw()
  }
  nav.forEach((b,i)=>b.onclick=()=>preset(i))
  poses.forEach((b,i)=>b.onclick=()=>select([0,2,1,3][i]))
  spin.onclick=()=>rotation(!turn)
  play.onclick=()=>{
    if(sec>=Number(seek.max)-.0001)sec=0
    pause(playing)
  }
  seek.oninput=()=>jump(+seek.value)
  const pts=new Map()
  const dist=()=>{const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  function zoom(t){track=false;size=Math.max(11,Math.min(580,size*t))}
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    rotation(false);canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)
  }
  canvas.onlostpointercapture=e=>pts.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const p=pts.get(e.pointerId)
    if(!p)return
    if(view===4)track=false
    const dx=e.x-p.x,dy=e.y-p.y,L=pts.size===2?dist():0
    pts.set(e.pointerId,e)
    if(L)zoom(L/Math.max(dist(),1))
    if(e.buttons===2||e.shiftKey||L){
      track=false
      const a=yaw*Math.PI/180,f=size/innerHeight*(L?.5:1)
      cy+=dy*f;cx-=dx*f*Math.cos(a);cz+=dx*f*Math.sin(a)
    }else{
      yaw-=dx*.34;tilt=Math.min(78,Math.max(-69,tilt+dy*.23))
    }
    draw()
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0014));draw()}
  canvas.ondblclick=()=>preset(0)
  window.onresize=resize
  window.onkeydown=e=>{
    if(e.target===seek||e.target.tagName==='BUTTON')return
    if(e.key==='ArrowLeft')yaw-=10
    else if(e.key==='ArrowRight')yaw+=10
    else if(e.key==='ArrowUp')zoom(.9)
    else if(e.key==='ArrowDown')zoom(1.1)
    else if(e.key==='Escape')preset(0)
    else if(e.code==='Space'&&!solo)play.click()
    else return
    e.preventDefault();draw()
  }
  activate();resize();pause(still||matchMedia('(prefers-reduced-motion: reduce)').matches)
  el('msg').remove()
  let last=0
  function tick(now){
    const dt=Math.min((now-last)/1000,.083);last=now
    if(turn)yaw+=dt*20
    if(playing){
      sec+=dt
      if(sec>=+seek.max){
        if(mode===3){sec=+seek.max;pause(true)}
        else sec%=+seek.max
      }
      pose()
      draw()
    }else if(turn)draw()
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if(still)window.studio=(w,h,y,c,s,t=0,x=0,a=0,z=0,bg=0xf0ebef,at=0)=>{
    r.setSize(w,h,false)
    track=false;solo=a===4;mode=solo?0:a;sec=at
    yaw=y;cy=c;size=s;tilt=t;cx=x;cz=z
    activate()
    stage.background=bg===-1?null:new T.Color(bg)
    draw()
    return canvas.toDataURL()
  }
}
start().catch(e=>{window.failed=e.message;console.error(e);el('msg').textContent='模型加载失败　'+e.message})
