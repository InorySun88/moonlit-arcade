import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

const el=id=>document.getElementById(id),canvas=document.querySelector('canvas')
const pressed=(id,on)=>el(id).setAttribute('aria-pressed',String(on))
const rad=Math.PI/180
async function start(){
  const compressed=atob(el('data').textContent)
  el('data').remove()
  const bytes=new Uint8Array(compressed.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=compressed.charCodeAt(i)
  const file=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const {scene:model,animations}=await new GLTFLoader().parseAsync(file,'')
  const still=location.hash==='#still'
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:still})
  const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,12)
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  stage.environment=pmrem.fromScene(room,.04).texture
  room.dispose();pmrem.dispose()
  renderer.toneMapping=T.NeutralToneMapping
  renderer.toneMappingExposure=.926
  stage.environmentIntensity=.375
  stage.add(model,new T.HemisphereLight(0xfff6f4,0xe1cee0,.98))
  function light(x,y,z,color,intensity){
    const l=new T.DirectionalLight(color,intensity)
    l.position.set(x,y,z);stage.add(l)
    return l
  }
  const key=light(-2.8,3.9,4.6,0xfff6ed,1.39)
  light(3.2,1.7,3.8,0xeeeaff,.66)
  light(1,3.2,-3,0xffdeee,1.42)
  light(-4,1,-2,0xffd5c1,.53)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  key.castShadow=true;key.target.position.set(0,.88,0);stage.add(key.target)
  Object.assign(key.shadow.camera,{left:-1.08,right:1.08,bottom:-1.04,top:1.04,near:1.5,far:9})
  const shadow=matchMedia('(pointer:coarse)').matches?1024:2048
  key.shadow.mapSize.set(shadow,shadow)
  key.shadow.normalBias=.0017;key.shadow.bias=-.00015;key.shadow.radius=3
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.092,color:0x502634}))
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.001;stage.add(floor)
  const bones=[],hands=[],weapons=[]
  model.traverse(o=>{
    if(o.isBone&&o.userData.rest)bones.push(o)
    if(o.name==='Asanagi'||o.name==='Yunagi')weapons.push(o)
    if(!o.isMesh)return
    if(o.morphTargetDictionary?.Relaxed===0)hands.push(o)
    o.frustumCulled=false
    if(o.material.map)o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    o.castShadow=true;o.receiveShadow=true
  })
  if(hands.length!==4||weapons.length!==2)throw Error('缺少手型或双刀')
  const mixer=new T.AnimationMixer(model)
  const idle=animations.find(a=>a.name==='Idle')
  const loose=new T.AnimationClip('Rest',idle.duration,idle.tracks.filter(t=>!/^((Left|Right)(Arm|Hand|Forearm|Fold|Clavicle|Shin|Thigh|Foot|Tail|Hem)|Pelvis)\./.test(t.name)))
  const clips=[idle,animations.find(a=>a.name==='Butterfly'),loose]
  const actions=clips.map(a=>mixer.clipAction(a))
  const nav=[...document.querySelectorAll('nav button')]
  let view=0,armed=true,move=false,playing=false,spin=false,sec=0,duration=5
  let yaw=0,tilt=0,cx=0,cy=78,cz=0,size=182
  function draw(){
    const u=yaw*rad,v=tilt*rad,target=new T.Vector3(cx,cy,cz).multiplyScalar(.01)
    camera.position.set(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)).multiplyScalar(5).add(target)
    camera.lookAt(target)
    const h=size/200,w=h*canvas.width/canvas.height
    Object.assign(camera,{left:-w,right:w,top:h,bottom:-h})
    floor.visible=tilt>0
    camera.updateProjectionMatrix()
    renderer.render(stage,camera)
  }
  function seek(t){
    sec=t
    mixer.setTime(t===duration?0:t)
    el('time').value=t;el('clock').value=t.toFixed(2)+' s'
  }
  function choose(a,b,t=0){
    armed=a;move=b&&a
    mixer.stopAllAction()
    if(!a)for(const o of bones){
      o.position.fromArray(o.userData.rest);o.quaternion.fromArray(o.userData.rest,3)
    }
    for(const o of hands)o.morphTargetInfluences[0]=a?0:1
    for(const o of weapons)o.visible=a
    const index=!a?2:move?1:0
    duration=clips[index].duration;el('time').max=duration
    actions[index].reset().play()
    seek(t)
    pressed('grip',a);pressed('free',!a);pressed('move',move);pressed('idle',!move)
  }
  function play(flag){
    playing=flag;pressed('play',flag);el('play').textContent=flag?'暂停':'播放'
  }
  function turn(flag){spin=flag;pressed('spin',flag)}
  function preset(i){
    view=i
    document.body.classList.toggle('detail',i===1||i>=4)
    const high=armed?0:5.2
    const views=[
      [0,79+high*.5,176+high,1.4,0,3,136],
      [0,136.5+high,49,0,armed?-1.95:0,5,73],
      [-90,79+high*.5,176+high,0,0,armed?9:0,111],
      [180,79+high*.5,176+high,0,0,0,136],
      [-6,114,50,5,-2,34,94],
      [0,100.3,38,0,0,35,83],
      [-128,87+high,58,15,-7,-5,91],
      armed?[22,9,43,-56,1.8,7.4,100]:[-13,9,34,-55,0,5.5,55]
    ]
    ;[yaw,cy,size,tilt,cx,cz]=views[i]
    const mobile=innerWidth<=820||innerHeight<=580
    const pad=mobile?(innerWidth<=520?102:56):0
    size=Math.max(size*innerHeight/(innerHeight-pad),views[i][6]*innerHeight/innerWidth)
    cy-=size*pad/(2*innerHeight*Math.cos(tilt*rad))
    if(i===1)cy-=.33*Math.max(0,size*(innerHeight-pad)/innerHeight-49)
    nav.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    draw()
  }
  function resize(){
    const dpr=Math.min(2,devicePixelRatio)
    renderer.setSize(Math.floor(innerWidth*dpr),Math.floor(innerHeight*dpr),false)
    preset(view)
  }
  function mark(i=5){play(false);turn(false);choose(true,true,1.5);preset(i)}
  nav.forEach((b,i)=>b.onclick=()=>{
    turn(false)
    if(i===5){mark();return}
    if(i===4&&!armed)choose(true,false)
    preset(i)
  })
  el('grip').onclick=()=>{if(!armed){choose(true,false);preset(view)}}
  el('free').onclick=()=>{if(armed){choose(false,false);preset(view===4||view===5?0:view)}}
  el('move').onclick=()=>{choose(true,true);preset(view===2||view===3?view:0);play(true)}
  el('idle').onclick=()=>{choose(armed,false);preset(view===5?0:view);play(true)}
  el('mark').onclick=()=>mark(view===2?2:5)
  el('play').onclick=()=>{if(!playing&&view===5)preset(0);play(!playing)}
  el('spin').onclick=()=>turn(!spin)
  el('time').oninput=e=>{play(false);seek(+e.target.value);draw()}
  const pts=new Map(),zoom=f=>size=Math.max(11,Math.min(350,size*f))
  function distance(){const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{turn(false);canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)}
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pts.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const p=pts.get(e.pointerId)
    if(!p)return
    const dx=e.x-p.x,dy=e.y-p.y,L=pts.size===2?distance():0
    pts.set(e.pointerId,e)
    if(L)zoom(L/Math.max(distance(),1))
    if(e.buttons===2||e.shiftKey||L){
      const a=yaw*rad,f=size/innerHeight*(L?.5:1)
      cy+=dy*f;cx-=dx*f*Math.cos(a);cz+=dx*f*Math.sin(a)
    }else{yaw-=dx*.34;tilt=Math.min(76,Math.max(-70,tilt+dy*.25))}
    draw()
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0014));draw()}
  canvas.ondblclick=()=>{turn(false);preset(0)}
  window.onresize=resize
  window.onkeydown=e=>{
    if(e.target===el('time'))return
    if(e.key==='ArrowLeft')yaw-=10
    else if(e.key==='ArrowRight')yaw+=10
    else if(e.key==='ArrowUp')zoom(.91)
    else if(e.key==='ArrowDown')zoom(1.1)
    else if(e.key==='Escape')preset(0)
    else return
    draw()
  }
  choose(true,false);resize();el('message').remove()
  let last=0
  document.onvisibilitychange=()=>{last=0}
  function tick(now){
    const dt=last?(now-last)*.001:0;last=now
    if(spin)yaw+=dt*21
    if(playing)seek((sec+dt)%duration)
    if(spin||playing)draw()
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if(still)window.studio=({w=960,h=1200,y=0,c=78,s=180,t=0,x=0,a=true,z=0,b=false,time=0})=>{
    play(false);turn(false);choose(a,b,time)
    renderer.setSize(w,h,false)
    yaw=y;cy=c;size=s;tilt=t;cx=x;cz=z
    stage.background=new T.Color(0xf7f2f1)
    draw()
    return canvas.toDataURL()
  }
}
start().catch(e=>{console.error(e);el('message').textContent='模型加载失败　'+e.message})
