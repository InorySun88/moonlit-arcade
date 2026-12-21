import {OrbitControls} from "three/addons/controls/OrbitControls.js"
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const el=id=>document.getElementById(id),canvas=document.querySelector('canvas')
async function start(){
  if(/^https?:$/.test(location.protocol))el('demo').hidden=false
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
  stage.environmentIntensity=.38
  stage.add(model,new T.HemisphereLight(0xfff6f4,0xe2cce1,.98))
  function light(x,y,z,color,intensity){
    const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);stage.add(l)
    return l
  }
  const key=light(-2,4,4.3,0xfff4ed,1.38)
  light(3.4,1.7,3.5,0xf0e9ff,.61)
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
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.145,color:0x422542}))
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.001
  stage.add(floor)
  const controls=new OrbitControls(camera,canvas)
  controls.minZoom=.3;controls.maxZoom=14;controls.autoRotateSpeed=2.8
  const nav=[...document.querySelectorAll('nav button')],mixer=new T.AnimationMixer(model)
  const actions=animations.map(a=>mixer.clipAction(a))
  const nodes={}
  model.traverse(n=>nodes[n.name]=n)
  const {ReverseSand:staff}=nodes
  const {timeline,time,play}=Object.fromEntries(['timeline','time','play'].map(k=>[k,el(k)]))
  const pressed=(id,yes)=>el(id).setAttribute('aria-pressed',yes)
  let armed=true,view=0,index=0,clock=0,playing=false,slow=false
  function pose(){
    mixer.setTime(clock)
    staff.visible=armed
    if(!armed){
      for(const side of ['R_','L_']){
        for(const k of ['arm','elbow','hand','cape'])nodes[side+k].quaternion.identity()
        nodes[side+'Digits_Blush'].morphTargetInfluences[0]=0
        nodes[side+'cape'].position.y=.1185
        nodes[side+'elbow'].rotation.x=-.055
        nodes[side+'hand'].rotation.z=side==='R_'?.093:-.093
      }
    }
    timeline.value=clock;time.value=clock.toFixed(2)+' / '+animations[index].duration.toFixed(2)+' s'
    model.updateMatrixWorld(true)
  }
  function render(){r.render(stage,camera)}
  function select(i,run=false){
    index=i;clock=0;playing=run
    if(index)armed=true
    pressed('idle',!index);pressed('tune',!!index)
    pressed('armed',armed);pressed('bare',!armed)
    el('label').textContent=index?'拨环校星':armed?'逆砂 · 待机':'空手 · 待机'
    play.textContent=playing?'暂停':'播放'
    mixer.stopAllAction();actions[i].reset().play()
    timeline.max=animations[i].duration
    pose();render()
  }
  const views=[
    [0,.76,1.665,1,-.055,0],[-90,.76,1.665,1,0,.036],[180,.76,1.665,1,-.055,0],
    [-12,1.292,.527,.5,-.021,.033],[-26,1.068,.393,6,-.194,.176],
    [-5,1.264,.448,1,-.215,.25],[12,.691,.822,0,0,0],[-34,.136,.33,7,0,.033]]
  function preset(i){
    view=i
    if((i===4||i===5)&&!armed){armed=true;select(0)}
    let [yaw,y,h,pitch,x,z]=views[i]
    if(!armed&&i<=2)x=0
    const aspect=innerWidth/innerHeight,portrait=aspect<=.8
    if(portrait){
      h=Math.max(h*1.595,[.87,.661,.87,.571,.51,.486,.754,.426][i]/aspect)
      y-=h*.048
    }else if(aspect<1.48)h*=Math.max(1,1.31/aspect)
    const a=yaw*Math.PI/180,v=pitch*Math.PI/180
    controls.target.set(x,y,z)
    camera.zoom=1
    camera.position.set(Math.sin(a)*Math.cos(v),Math.sin(v),Math.cos(a)*Math.cos(v)).multiplyScalar(4).add(controls.target)
    Object.assign(camera,{left:-h*aspect/2,right:h*aspect/2,top:h/2,bottom:-h/2})
    camera.updateProjectionMatrix();controls.update()
    nav.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    render()
  }
  function resize(){
    r.setPixelRatio(Math.min(2,devicePixelRatio))
    r.setSize(innerWidth,innerHeight,false);preset(view)
  }
  nav.forEach((b,i)=>b.onclick=()=>preset(i))
  el('armed').onclick=()=>{armed=true;select(index,playing);preset(view)}
  el('bare').onclick=()=>{armed=false;select(0,playing);preset(view===4||view===5?0:view)}
  el('idle').onclick=()=>select(0,true)
  el('tune').onclick=()=>{const reframe=!armed;select(1,true);if(reframe)preset(view)}
  play.onclick=()=>{playing=!playing;play.textContent=playing?'暂停':'播放'}
  el('slow').onclick=()=>pressed('slow',slow=!slow)
  el('spin').onclick=()=>pressed('spin',controls.autoRotate=!controls.autoRotate)
  timeline.oninput=()=>{playing=false;play.textContent='播放';clock=+timeline.value;pose();render()}
  canvas.ondblclick=()=>preset(0)
  window.onresize=resize
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape')preset(0)
    if(e.target===timeline||e.target.tagName==='BUTTON')return
    if(e.key===' '){e.preventDefault();play.click()}
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      camera.position.sub(controls.target).applyAxisAngle(camera.up,e.key==='ArrowLeft'?-.184:.184).add(controls.target)
      controls.update()
    }
    if(['ArrowUp','ArrowDown'].includes(e.key)){
      camera.zoom=T.MathUtils.clamp(camera.zoom*(e.key==='ArrowUp'?1.09:1/1.09),.3,14)
      camera.updateProjectionMatrix();render()
    }
  })
  controls.addEventListener('change',render)
  select(0);resize();el('loading').remove()
  let last=0
  function tick(now){
    const dt=Math.min((now-last)/1000,.074);last=now
    if(playing){clock=(clock+dt*(slow?.5:1))%animations[index].duration;pose()}
    if(controls.autoRotate)controls.update(dt)
    else if(playing)render()
    requestAnimationFrame(tick)
  }
  if(location.hash==='#still')window.studio=(w,h,yaw,y,size,tilt=0,x=0,held=true,z=0,t=0,clip=0)=>{
    armed=!!held;select(clip)
    clock=t;pose()
    r.setPixelRatio(1);r.setSize(w,h,false)
    const a=yaw*Math.PI/180,v=tilt*Math.PI/180,ctr=new T.Vector3(x,y,z)
    camera.position.set(Math.sin(a)*Math.cos(v),Math.sin(v),Math.cos(a)*Math.cos(v)).multiplyScalar(4).add(ctr)
    camera.lookAt(ctr)
    camera.zoom=1
    Object.assign(camera,{left:-size*w/h*.5,right:size*w/h*.5,top:size*.5,bottom:-size*.5})
    camera.updateProjectionMatrix()
    stage.background=new T.Color(0xf1eef3);render()
    return canvas.toDataURL('image/png')
  }
  requestAnimationFrame(tick)
}
start().catch(e=>{el('loading').textContent='载入失败 · '+e.message;console.error(e)})
