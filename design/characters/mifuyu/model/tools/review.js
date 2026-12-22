import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {rig,studyPose} from '../motion.mjs'

const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),solo=document.body.dataset.page==='solo'
const takeNames=['Idle','Feather','Walk','Run','Aim','Lineup']
const still=location.hash==='#still',V=(...p)=>new T.Vector3(...p)
const on=(o,value)=>o.setAttribute('aria-pressed',String(value))
const select=(id,i)=>[...$(id).children].forEach((b,k)=>on(b,k===i))
const bind=(id,fn)=>[...$(id).children].forEach((b,k)=>b.onclick=()=>fn(k))
const stageNames=[[0,'起势'],[.22,'闭眼'],[.79,'拂白羽'],[1.91,'辨灰羽'],[2.39,'捏尾'],[2.97,'取箭'],[4.29,'送箭'],[5.35,'搭弦'],[6.08,'引弦'],[7.47,'屏息'],[8.23,'缓放'],[9.98,'卸箭'],[11.14,'归筒'],[12.53,'复位']]
async function decode(text){
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(text):Uint8Array.from(atob(text),v=>v.charCodeAt(0))
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function legacyClips(model,{frames,joints,channels,fps}){
  const clips=[]
  for(const [name,stream] of Object.entries(frames)){
    const values=new Float32Array(await decode(stream)),stride=joints.length*10+channels.length
    const times=Float32Array.from({length:values.length/stride},(_,i)=>i/fps)
    const tracks=[]
    const track=(kind,o,key,at)=>{
      const a=new Float32Array(times.length*at.length)
      for(let i=0;i<times.length;i++)for(let j=0;j<at.length;j++)a[i*at.length+j]=values[i*stride+at[j]]
      tracks.push(new kind(o.uuid+'.'+key,times,a))
    }
    joints.forEach((k,i)=>{
      const o=model.getObjectByName(k),a=i*10
      track(T.VectorKeyframeTrack,o,'position',[a,a+1,a+2])
      track(T.QuaternionKeyframeTrack,o,'quaternion',[a+3,a+4,a+5,a+6])
      if(k.endsWith('String'))track(T.VectorKeyframeTrack,o,'scale',[a+7,a+8,a+9])
    })
    model.traverse(o=>{
      if(!o.morphTargetDictionary)return
      const order=Object.keys(o.morphTargetDictionary).sort((a,b)=>o.morphTargetDictionary[a]-o.morphTargetDictionary[b])
      track(T.NumberKeyframeTrack,o,'morphTargetInfluences',order.map(k=>joints.length*10+channels.indexOf(k)))
    })
    clips.push(new T.AnimationClip(name,-1,tracks))
  }
  return clips
}

async function start(){
  const data=JSON.parse($('payload').textContent)
  $('payload').remove()
  const budget=data.budget,fps=budget.master.fps
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:still})
  renderer.toneMapping=T.NeutralToneMapping
  renderer.toneMappingExposure=.95
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  const environment=pmrem.fromScene(room,.043).texture
  room.dispose();pmrem.dispose()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,14)
  const plaster=new T.MeshStandardMaterial({color:0xdcc9bd,roughness:.79,side:T.DoubleSide})
  const models={}
  const loader=new GLTFLoader()
  const seek=$('seek')
  let mode=solo?1:0,lod=solo?'field':'portrait',clip=solo?2:5,time=0
  let bare=false,clay=false,playing=!still&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  let yaw=solo?-72:0,pitch=0,span=1.96,lens=0,target=V(.04,.9,0),shift=V(),follow=null
  const duration=(i=clip)=>(budget.master.clips[i][2]-budget.master.clips[i][1])/fps
  const moving=()=>clip===2||clip===3
  const scenery=new T.Group()
  if(solo){
    const grid=new T.GridHelper(10,40,0x63807a,0x63807a)
    grid.material.transparent=true
    grid.material.opacity=.29
    scenery.add(grid)
  }
  async function load(key){
    const {scene:model,animations}=await loader.parseAsync(await decode(data[key]),'')
    if(key==='original')animations.push(...await legacyClips(model,data.legacy))
    const stage=new T.Scene(),mixer=new T.AnimationMixer(model)
    stage.environment=environment
    stage.environmentIntensity=.26
    stage.add(model,new T.HemisphereLight(0xfffafa,0xddd9ec,.79))
    for(const [x,y,z,col,power] of [[-2.75,3.55,4.5,0xfff8f2,1.53],[3.4,1.8,3.3,0xe4eaff,.59],[1,2,-3.5,0xffedfb,2.41],[-4,1,-2.1,0xffeddf,.78]]){
      const l=new T.DirectionalLight(col,power)
      l.position.set(x,y,z);stage.add(l)
    }
    if(solo)stage.add(scenery)
    const actions=takeNames.map(name=>mixer.clipAction(animations.find(a=>a.name===name)||animations[0]))
    const meshes=[],ref={},study=rig(model)
    model.traverse(o=>{
      ref[o.name]=o
      if(!o.isMesh)return
      o.frustumCulled=false
      if(o.material.map)o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
      if(o.material.transparent)o.material.depthWrite=false
      const original=key==='original'
      const gear=original?(!o.isSkinnedMesh||o.name.startsWith('Swivel_')):o.userData.gear
      const skin=original?/^(Face|Eyelids|Ear|Neckline|Shoulders)_/.test(o.name):['Portrait','Eyes','Dew','Skin'].includes(o.name)
      meshes.push({o,gear,skin,mat:o.material})
    })
    // A shared soft contact footprint keeps the same scale on both sides.
    const stamp=document.createElement('canvas')
    stamp.width=stamp.height=128
    const ctx=stamp.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#351c42a0');grad.addColorStop(.5,'#5139535f');grad.addColorStop(1,'#51395300')
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
    const shadows=['right_foot','left_foot'].map(k=>{
      const shadow=new T.Mesh(new T.PlaneGeometry(.253,.466),new T.MeshBasicMaterial({map:new T.CanvasTexture(stamp),transparent:true,depthWrite:false}))
      shadow.rotation.x=-Math.PI/2
      stage.add(shadow)
      return {shadow,foot:ref[k]}
    })
    let active=-1,relaxed
    function pose(){
      if(active!==clip||bare!==relaxed){
        relaxed=bare
        mixer.stopAllAction()
        active=clip
        actions[clip].reset().play()
      }
      mixer.setTime(Math.min(time,duration()-1e-6))
      if(bare)studyPose(study,time)
      for(const {o,gear,skin,mat} of meshes){
        o.visible=clay?skin:!bare||!gear
        o.material=clay?plaster:mat
      }
      model.updateMatrixWorld(true)
      for(const {shadow,foot} of shadows){
        const p=foot.localToWorld(V(0,-.089,.045))
        shadow.position.set(p.x,0,p.z)
        shadow.material.opacity=.43*Math.exp(-Math.max(0,p.y)*11)
        shadow.visible=!clay
      }
    }
    models[key]={stage,ref,pose}
    delete data[key]
  }
  for(const k of solo?['field']:['portrait','field','original'])await load(k)
  const visible=()=>mode===0?['original',lod]:mode===3?['art',lod]:[mode===2?'original':lod]
  function reference(){
    // V02 depicts her right side. Never mirror the comb or embroidery.
    const dir=Math.round(yaw/90)
    const index=!bare?0:dir%2?2:dir%4?3:1
    const {src,name,head,sole,center}=data.drawings[index]
    const img=$('drawing')
    if(img.alt!==name){
      img.src=src;img.alt=name
      $('old').querySelector('b').textContent=name
    }
    const unit=canvas.clientHeight/span
    const px=unit*(index?1.6716:1.6605)/(sole-head)
    const u=yaw*Math.PI/180
    const dx=(target.x+shift.x)*Math.cos(u)-(target.z+shift.z)*Math.sin(u)
    img.style.width=1024*px+'px'
    img.style.left=canvas.clientWidth/4-center*px-unit*dx+'px'
    img.style.top=canvas.clientHeight/2+(target.y+shift.y)*unit-sole*px+'px'
  }
  const panels=()=>{
    $('old').hidden=mode===1
    $('old').classList.toggle('art',mode===3)
    $('drawing').hidden=mode!==3
    $('old').querySelector('.stats').hidden=mode===3
    $('old').querySelector('small').textContent=mode===3?'DESIGN':'PR 128'
    if(mode!==3){
      $('drawing').alt=''
      $('old').querySelector('b').textContent=clip===5?'原版 · 待机':'原版'
    }
    $('new').hidden=mode===2
    $('lod').hidden=mode===2
    $('title').textContent=solo?'战斗版':lod==='field'?'新版 · 战斗':'新版 · 近景'
    $('subtitle').textContent=solo?'FIELD  /  60 FPS':'BLENDER  5.2'
    for(const [id,key] of [['old','original'],['new',lod]]){
      const d=budget[key]
      $(id).querySelector('.stats').textContent=d.triangles.toLocaleString('en-US')+' 三角面　·　'+d.bones+' 骨'
    }
    for(const [id,index] of [['mode',mode],['clip',clip],['lod',+(lod==='field')]])select(id,index)
    on($('relax'),bare);on($('clay'),clay)
    $('lens').selectedIndex=lens
    $('play').setAttribute('aria-label',playing?'暂停':'播放')
    $('icon').setAttribute('d',playing?'M4 2h3v12H4zM9 2h3v12H9z':'M4 2l10 6-10 6z')
    seek.max=duration()
  }
  function frame(){
    seek.value=time
    $('clock').value=time.toFixed(2)+' / '+duration().toFixed(2)+' s'
    $('moment').textContent=clip===1?stageNames.findLast(([t])=>time>=t)[1]:
      clip===4?(time<duration()/2?'平引':'仰引'):['待机','','行走','奔跑','','原画定姿'][clip]
    if(solo){
      const stride=clip===2?1.585:2.74
      scenery.scale.z=stride/(clip===2?1.5:2.75)
      scenery.position.z=moving()?-time/duration()*stride:0
    }
    const keys=visible(),width=canvas.width/keys.length,height=canvas.height
    const u=yaw*Math.PI/180,v=pitch*Math.PI/180
    renderer.setScissorTest(true)
    keys.forEach((key,i)=>{
      if(key==='art'){reference();return}
      const {stage,ref,pose}=models[key]
      pose()
      const ctr=(follow?ref[follow].getWorldPosition(V()):target.clone()).add(shift)
      camera.position.set(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)).multiplyScalar(5).add(ctr)
      camera.lookAt(ctr)
      const h=span*.5,w=h*width/height
      Object.assign(camera,{left:-w,right:w,top:h,bottom:-h})
      camera.updateProjectionMatrix()
      const left=Math.floor(i*width),right=Math.floor((i+1)*width)
      renderer.setScissor(left,0,right-left,height)
      renderer.setViewport(left,0,right-left,height)
      renderer.render(stage,camera)
    })
  }
  function preset(angle=yaw){
    yaw=angle;pitch=solo&&lens===0?7:0
    shift.setScalar(0)
    follow=null
    const full=bare?[.842,1.802,0,0]:clip===1?[1.095,2.38,.07,.30]:clip===4?[1.051,2.32,0,.27]:
      moving()?[.915,2.08,.043,-.034]:clip===5?[.899,1.923,0,.024]:[.901,1.937,.043,.024]
    const [cy,s,cx,cz]=[full,[moving()?1.427:1.466,.509,0,0],[0,.365,0,0],[0,.366,0,0],[.289,.746,0,0]][lens]
    target.set(cx,cy,cz)
    if(lens===2||lens===3){
      follow=lens===2?'Qixue':'GreyArrow'
      pitch=7
      if(lens===3)shift.y=-.049
    }
    const minWidth=lens===0?(clip===1||clip===4?1.9:moving()?1.67:1.17):lens===4?1.6:lens===1?.473:.327
    span=Math.max(s,minWidth*canvas.height*visible().length/canvas.width)
    select('angles',[0,-90,180,90].indexOf(yaw))
    panels();frame()
  }
  function change(next){
    if(mode===3&&next!==5&&!(next===0&&bare))mode=0
    time=solo&&moving()&&[2,3].includes(next)?time/duration()*duration(next):0
    clip=next
    if(clip!==0)bare=false
    if(lens>1)lens=0
    if(clip===1||clip===4||clip===5){
      if(clip===5)yaw=0
      clay=false
      if(clip===4&&yaw===0)yaw=59
      lens=0
    }
    preset()
  }
  function resize(){
    const ratio=Math.min(devicePixelRatio,2)
    renderer.setSize(Math.floor(canvas.clientWidth*ratio),Math.floor(canvas.clientHeight*ratio),false)
    preset()
  }
  bind('mode',i=>{
    mode=i
    if(i===3){
      playing=false
      lens=0;clay=false
      change(bare?0:5)
    }else preset()
  })
  bind('lod',i=>{lod=i?'field':'portrait';panels();frame()})
  bind('clip',i=>{playing=true;change(i)})
  bind('angles',i=>{
    if(mode===3&&i!==0&&!bare){clip=0;bare=true;time=0}
    preset([0,-90,180,90][i])
  })
  $('lens').onchange=()=>{
    lens=$('lens').selectedIndex
    if(lens>1)clay=false
    if(lens===2||lens===3){bare=false;if(mode===3)mode=1}
    preset(lens===2?36:lens===3?-31:yaw)
  }
  $('relax').onclick=()=>{
    bare=!bare
    if(bare)change(0)
    else{clay=false;if(mode===3)change(5);else preset()}
  }
  $('clay').onclick=()=>{
    clay=!clay
    lens=clay?1:0
    if(clay){
      bare=clip===0
      if(clip===1||clip===4||clip===5){clip=0;time=0;bare=true}
    }
    preset(clay?-90:yaw)
  }
  $('play').onclick=()=>{playing=!playing;panels()}
  function scrub(t){
    playing=false
    time=Math.max(0,Math.min(duration(),t))
    panels();frame()
  }
  $('prev').onclick=()=>scrub((Math.round(time*fps)-1)/fps)
  $('next').onclick=()=>scrub((Math.round(time*fps)+1)/fps)
  seek.oninput=()=>scrub(seek.valueAsNumber)
  addEventListener('keydown',e=>{
    if(['SELECT','INPUT'].includes(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='Space'){e.preventDefault();$('play').click()}
    else if(e.code==='ArrowRight')$('next').click()
    else if(e.code==='ArrowLeft')$('prev').click()
    else if(e.key==='Escape')preset(0)
    else if(solo&&['KeyW','KeyR'].includes(e.code))change(e.code==='KeyW'?2:3)
  })
  const points=new Map()
  const dist=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  const zoom=f=>span=Math.min(4.8,Math.max(.094,span*f))
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)}
  canvas.onlostpointercapture=e=>points.delete(e.pointerId)
  canvas.onpointermove=e=>{
    const last=points.get(e.pointerId)
    if(!last)return
    const dx=e.x-last.x,dy=e.y-last.y,L=points.size===2?dist():0
    points.set(e.pointerId,e)
    if(L)zoom(L/Math.max(dist(),1))
    if(L||e.buttons===2||e.shiftKey){
      const a=yaw*Math.PI/180
      shift.addScaledVector(V(-dx*Math.cos(a),dy,dx*Math.sin(a)),span/canvas.clientHeight*(L?.5:1))
    }else{
      yaw-=dx*.34;pitch=Math.min(72,Math.max(-51,pitch+dy*.22))
      select('angles',-1)
    }
    frame()
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0014));frame()}
  canvas.ondblclick=()=>{lens=0;preset(0)}
  $('demo').hidden=!/^https?:$/.test(location.protocol)
  addEventListener('resize',resize)
  resize()
  $('loading').remove()
  let last=0
  function tick(now){
    const dt=last?Math.min((now-last)/1000,.12):0;last=now
    if(playing&&!document.hidden){
      time=(time+dt*Number($('speed').value))%duration()
      frame()
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if(still)window.studio=({key='portrait',width=780,height=950,a=0,h=90,s=195,x=0,z=0,v=0,t=0,action=0,loose=false,grey=false,bg=0xedeaee})=>{
    playing=false;mode=key==='original'?2:1;lod=key
    bare=loose;clay=grey;clip=action;time=t
    yaw=a;pitch=v;span=s/100
    follow=null;shift.setScalar(0)
    target.set(x/100,h/100,z/100)
    renderer.setSize(width,height,false)
    models[key].stage.background=bg==null?null:new T.Color(bg)
    frame()
    return canvas.toDataURL()
  }
}
start().catch(e=>{console.error(e);window.failed=e.message;$('loading').textContent='载入失败　'+e.message})
