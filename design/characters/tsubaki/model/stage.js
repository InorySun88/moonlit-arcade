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
  r.toneMappingExposure=.948
  stage.environmentIntensity=.38
  stage.add(model,new T.HemisphereLight(0xfffaf8,0xe6c8db,.841))
  function light(x,y,z,color,intensity){
    const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);stage.add(l)
    return l
  }
  const key=light(-2,4,4.3,0xfff4ed,1.51)
  light(3.4,1.7,3.5,0xf0e9ff,.545)
  light(1,2.1,-3.4,0xffe3f9,1.46)
  light(-4,1,-2.1,0xffdbbd,.65)
  r.shadowMap.enabled=true
  r.shadowMap.type=T.PCFShadowMap
  key.castShadow=true
  key.target.position.set(0,1,0);stage.add(key.target)
  Object.assign(key.shadow.camera,{left:-2.12,right:1.56,bottom:-1.66,top:1.58,near:2,far:9})
  const shadow=innerHeight<600?1024:2048
  key.shadow.mapSize.set(shadow,shadow)
  key.shadow.normalBias=.0014;key.shadow.bias=-.00016;key.shadow.radius=3
  model.traverse(o=>{
    if(!o.isMesh)return
    o.frustumCulled=false
    if(o.material.map)o.material.map.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy())
    if(o.material.transparent)o.material.depthWrite=false
    o.castShadow=!o.material.transparent
    o.receiveShadow=true
  })
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.205,color:0x422542}))
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.001
  stage.add(floor)
  const mixer=new T.AnimationMixer(model),actions=animations.map(clip=>mixer.clipAction(clip))
  const nav=[...document.querySelectorAll('nav button')],props=[],relaxed=[],hands=[]
  model.traverse(n=>{
    if(n.isMesh&&n.name.startsWith('Kaeritoge_'))props.push(n)
    if(n.userData.relaxed)relaxed.push(n)
    if(n.morphTargetDictionary?.Relax!==undefined)hands.push(n)
  })
  const still=location.hash==='#still',slider=el('time')
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
  let armed=true,clip=0,seconds=0,rate=1,spin=false,view=0
  let playing=!still&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  let yaw=0,tilt=0,zoom=1,panX=0,panY=0,follow,distance,rect
  const focus=new T.Vector3(),center=new T.Vector3()
  const selected=(id,yes)=>el(id).setAttribute('aria-pressed',yes)
  function update(){
    selected('armed',armed);selected('bare',!armed)
    selected('idle',!clip);selected('return',!!clip);selected('spin',spin)
    el('play').textContent=playing?'Ⅱ':'▶'
    el('play').setAttribute('aria-label',playing?'暂停':'播放')
    el('speed').textContent=rate+'×'
    nav.forEach((button,i)=>button.setAttribute('aria-pressed',view===i))
  }
  function sample(){
    const duration=animations[clip].duration
    const action=actions[clip]
    action.time=Math.min(seconds,duration-.000001)
    mixer.update(0)
    if(!armed){
      for(const n of relaxed)n.quaternion.fromArray(n.userData.relaxed)
      for(const m of hands)m.morphTargetInfluences[0]=1
    }
    slider.value=seconds
    el('clock').textContent=seconds.toFixed(2)+' / '+duration.toFixed(2)
  }
  function motion(index,equip,sec=0){
    clip=index;armed=equip;seconds=sec
    mixer.stopAllAction()
    // The right grip is static in both clips. Undo the unarmed override
    // explicitly, since the mixer has no right-hand morph track to reset.
    for(const m of hands)m.morphTargetInfluences[0]=0
    actions[index].reset().play()
    for(const m of props)m.visible=armed
    slider.max=animations[index].duration
    sample()
    update()
  }
  const forward=new T.Vector3()
  function draw(){
    if(follow){
      const pivot=model.getObjectByName(follow)
      center.copy(focus).multiplyScalar(.01)
      pivot.localToWorld(center)
    }else center.copy(focus).multiplyScalar(.01)
    const u=yaw*Math.PI/180,v=tilt*Math.PI/180
    forward.set(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v))
    camera.position.copy(center).addScaledVector(forward,5)
    camera.lookAt(center)
    const [width,height,cx,cy]=rect,unit=distance*zoom*.01
    Object.assign(camera,{left:(-cx-panX)*unit,right:(width-cx-panX)*unit,top:(cy+panY)*unit,bottom:(cy+panY-height)*unit})
    camera.updateProjectionMatrix()
    r.render(stage,camera)
  }
  function preset(i){
    if((i===4||i===5)&&!armed)motion(0,true)
    view=i
    const box=el('frame').getBoundingClientRect()
    const presets=[
      [0,3,armed?6:-1,90,7,188,armed?102:77],
      [-90,2,0,90,14,188,103],
      [180,2,armed?6:0,90,1,188,105],
      [0,1,0,158.2,-.5,47,49],
      [-12,8,-3,-8,1.8,32,30,'RightHand'],
      [12,8,8,.5,0,32,34,'LeftHand'],
      [-23,7,-9,18,6,41,60]]
    let x,y,z,h,w
    ;[yaw,tilt,x,y,z,h,w,follow]=presets[i]
    if(clip&&i<3)[x,y,z,h,w]=[-56,90,57,204,259]
    focus.set(x,y,z)
    rect=[innerWidth,innerHeight,box.x+box.width*.5,box.y+box.height*.5]
    distance=Math.max(h/box.height,w/box.width)
    panX=panY=0;zoom=1
    update()
    draw()
  }
  function resize(){
    const dpr=Math.min(2,devicePixelRatio)
    r.setSize(Math.floor(innerWidth*dpr),Math.floor(innerHeight*dpr),false)
    preset(view)
  }
  function toggle(){
    if(seconds>=animations[clip].duration)seconds=0
    playing=!playing
    update()
  }
  nav.forEach((b,i)=>b.onclick=()=>preset(i))
  el('armed').onclick=()=>{if(!armed){motion(0,true,seconds);preset(view)}}
  el('bare').onclick=()=>{if(armed){motion(0,false,clip?0:seconds);preset(view===4||view===5?0:view)}}
  el('spin').onclick=()=>{spin=!spin;update()}
  el('play').onclick=toggle
  el('idle').onclick=()=>{playing=true;motion(0,armed);preset(0)}
  el('return').onclick=()=>{playing=true;motion(1,true);preset(0)}
  el('speed').onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;update()}
  slider.oninput=()=>{
    playing=false
    seconds=Number(slider.value)
    sample();update();draw()
  }
  const pointers=new Map()
  function separation(){
    const [a,b]=pointers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  const magnify=f=>zoom=clamp(zoom*f,.054,3.25)
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,e)
  }
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    const dx=e.x-p.x,dy=e.y-p.y,L=pointers.size===2?separation():0
    pointers.set(e.pointerId,e)
    if(L)magnify(L/Math.max(1,separation()))
    if(L||e.shiftKey||e.buttons===2){
      panX+=dx*(L?.5:1);panY+=dy*(L?.5:1)
    }else{
      yaw-=dx*.4;tilt=clamp(tilt+dy*.255,-68,78)
    }
    draw()
  }
  canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(e.deltaY*.0012));draw()}
  canvas.ondblclick=()=>{spin=false;preset(0)}
  window.onresize=resize
  window.onkeydown=e=>{
    if(e.key==='Escape'){spin=false;preset(0);return}
    if(e.target.matches('button,input'))return
    if(e.key==='ArrowLeft')yaw-=10
    if(e.key==='ArrowRight')yaw+=10
    if(e.key==='ArrowUp')magnify(.92)
    if(e.key==='ArrowDown')magnify(1.09)
    if(e.code==='Space'){e.preventDefault();toggle()}
    draw()
  }
  motion(0,true);resize()
  el('msg').remove()
  let last=performance.now()
  function tick(now){
    const dt=clamp((now-last)/1000,0,.17)
    last=now
    if(spin)yaw+=dt*22
    if(playing){seconds=(seconds+dt*rate)%animations[clip].duration;sample()}
    if(spin||playing)draw()
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  // The review plates and the interactive view use exactly the same imported scene.
  if(still)window.studio=(w,h,y,c,s,t=0,x=0,a=1,z=0,bg=0xf0ebef,sec=0)=>{
    playing=spin=false
    motion(a===0?1:0,a!==2,sec)
    r.setSize(w,h,false)
    rect=[w,h,w/2,h/2];distance=s/h;zoom=1;panX=panY=0
    follow=null;focus.set(x,c,z);yaw=y;tilt=t
    stage.background=bg===-1?null:new T.Color(bg)
    draw()
    return canvas.toDataURL()
  }
}
start().catch(e=>{window.failed=e.message;console.error(e);el('msg').textContent='载入失败　'+e.message})
