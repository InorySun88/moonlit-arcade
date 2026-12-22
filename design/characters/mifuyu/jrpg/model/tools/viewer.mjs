/* global DATA */
import {WebGLRenderer,Scene,OrthographicCamera,Vector3,AnimationMixer,LoopOnce,
  Mesh,MeshBasicMaterial,PlaneGeometry,CanvasTexture,GridHelper,DoubleSide} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {prepare,advance,offset} from './transition.mjs'

const id=s=>document.getElementById(s)
const buttons=name=>document.querySelectorAll('[data-'+name+']')
function mark(name,value){
 for(const b of buttons(name))b.setAttribute('aria-pressed',String(b.dataset[name]===String(value)))
}
function select(name,fn){
 for(const b of buttons(name))b.onclick=()=>fn(b.dataset[name])
}
function toggle(name,fn){
 const el=id(name)
 el.onclick=()=>{const on=el.getAttribute('aria-pressed')!=='true';el.setAttribute('aria-pressed',on);fn(on)}
}
const presets={
 body:[490,765,0,1618,997],
 face:[485,181,20,389,454],
 hand:[828,583,178,346,330],
 sleeve:[208,738,42,996,740]
}
async function start(){
 const {field,budget}=DATA,canvas=id('canvas'),aside=document.querySelector('aside')
 const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setPixelRatio(Math.min(2,Math.max(1.5,window.devicePixelRatio||1)))
 const camera=new OrthographicCamera(-1,1,1,-1,.1,25)
 const scene=new Scene(),controls=new OrbitControls(camera,canvas)
 controls.enablePan=false
 controls.minPolarAngle=1.11
 controls.maxPolarAngle=1.88
 controls.minZoom=.74
 controls.maxZoom=4.5
 controls.rotateSpeed=.61
 controls.autoRotateSpeed=1.74
 const initialAngle=field?-1.32*180/Math.PI:0
 let view='body',angle=initialAngle,shown,active,clip,phase=0,playing=false,speed=1,shift,distance=0
 let unhair=false,wire=false,dirty=true,both=false
 const models={},target=new Vector3(),anchor=new Vector3()
 const initial=field?'Walk':'Lineup'
 function framing(){
  if(view==='sleeve'&&(clip?.travel||active==='Draw'))return [208,738,42,1070,1160]
  if(view!=='body')return presets[view]
  if(active==='Draw')return [596,614,0,1940,1515]
  if(active==='Greet')return [490,716,0,1710,1110]
  if(clip?.travel)return [490,717,0,1778,2090]
  return presets.body
 }
 controls.addEventListener('change',()=>{
  dirty=true
  if(!field)id('ref').style.transform='scale('+camera.zoom+')'
 })
 document.addEventListener('click',()=>{dirty=true})
 if(!field){
  id('ref').src='data:image/jpeg;base64,'+DATA.reference
  if(innerHeight>innerWidth){document.body.classList.add('solo');id('compare').setAttribute('aria-pressed','false')}
 }
 const pad=document.createElement('canvas')
 pad.width=pad.height=256
 const ctx=pad.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,127)
 grad.addColorStop(0,'#4d252c62')
 grad.addColorStop(.48,'#65344630')
 grad.addColorStop(1,'#65344600')
 ctx.fillStyle=grad
 ctx.fillRect(0,0,256,256)
 const shadow=new Mesh(new PlaneGeometry(.67,.43),new MeshBasicMaterial({map:new CanvasTexture(pad),transparent:true,depthWrite:false,side:DoubleSide}))
 shadow.rotation.x=-Math.PI/2
 shadow.position.set(0,-.001,.056)
 scene.add(shadow)
 let grid
 if(field){
  grid=new GridHelper(7,28,0xac8271,0xac8271)
  grid.material.transparent=true
  grid.material.opacity=.22
  scene.add(grid)
 }
 function resize(){
  dirty=true
  const total=canvas.clientWidth,h=canvas.clientHeight,w=both?total/2:total
  if(!w||!h)return
  const [x,y,,height,width]=framing()
  const span=Math.max(height,width*h/Math.min(aside.clientWidth||w,w))
  const scale=h/span
  renderer.setSize(total,h,false)
  camera.top=span/1800
  camera.right=camera.top*w/h
  camera.left=-camera.right
  camera.bottom=-camera.top
  camera.updateProjectionMatrix()
  if(!field){
   Object.assign(id('ref').style,{height:1536*scale+'px',transformOrigin:(x*scale)+'px '+(y*scale)+'px',left:aside.clientWidth/2-x*scale+'px',top:h/2-y*scale+'px'})
  }
 }
 function aim(){
  const [x,y,d]=framing()
  target.set((x-490)/900,(1518-y)/900,d/900)
  anchor.copy(target)
  controls.target.copy(target)
  const a=angle*Math.PI/180
  const pitch=field?(clip.travel ? .064 : .168):0
  camera.position.set(Math.sin(a),Math.tan(pitch),Math.cos(a)).multiplyScalar(4).add(target)
  camera.zoom=1
  controls.update()
  mark('view',view);mark('angle',angle)
  resize()
 }
 function surface(m){
  m.frustumCulled=false
  const mat=m.material
  if(mat.map)mat.map.anisotropy=Math.min(12,renderer.capabilities.getMaxAnisotropy())
  // Preserve the packed unlit colours. A small view-space ink edge follows
  // the skinned surface, including the rear of the bell sleeves.
  mat.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 contour;\n'+s.vertexShader.replace('#include <defaultnormal_vertex>',
       '#include <defaultnormal_vertex>\ncontour=normalize(transformedNormal);')
   s.fragmentShader='varying vec3 contour;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 n=normalize(contour);
    float facing=abs(n.z);
    vec3 shade=mix(vec3(.32,.18,.19),vec3(.94,.82,.81),smoothstep(.005,.26,facing));
    shade=mix(shade,vec3(1.),smoothstep(.22,.64,facing));
    outgoingLight*=shade*(.95+.09*dot(n,normalize(vec3(-.35,.72,.67))));
    #include <opaque_fragment>`)
  }
 }
 async function load(tier){
  const bytes=Uint8Array.from(atob(DATA.models[tier]),s=>s.charCodeAt(0))
  const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'')
  const model=gltf.scene,clips=new Map(gltf.animations.map((c,i)=>[c.name,{clip:c,...gltf.parser.json.animations[i].extras}]))
  const bones={}
  model.traverse(m=>{
   if(m.isSkinnedMesh)surface(m)
   if(m.isBone)bones[m.name]=m
  })
  scene.add(model);model.visible=false
  const settle=prepare(model,bones,clips.get('Walk').clip,clips.get('Run').clip)
  const focus={}
  for(const [key,bone] of Object.entries({face:bones.Head,hand:bones.HandL,sleeve:bones.Sleeve2})){
   focus[key]={bone,rest:bone.getWorldPosition(new Vector3())}
  }
  models[tier]={model,clips,mixer:new AnimationMixer(model),tier,settle,focus}
 }
 function style(){
  for(const item of Object.values(models))item.model.traverse(m=>{
   if(!m.isSkinnedMesh)return
   m.visible=!unhair||!['Hair','Jewels'].includes(m.name)
   m.material.wireframe=wire
  })
 }
 function play(on){
  playing=on&&active!=='Lineup'
  id('play').textContent=playing?'暂停':'播放'
  id('play').disabled=id('scrub').disabled=active==='Lineup'
 }
 function change(name,resume=name!=='Lineup',pos=0,blend=false){
  const next=shown.clips.get(name)
  if(blend&&playing&&clip?.travel&&next.travel&&name!==active){
   const weight=Number(active==='Run')
   shift??={weight,velocity:0,lag:Array(4).fill(weight)}
   pos=(phase+1+(weight-Number(name==='Run'))*offset)%1
  }else{
   shift=null
   distance=pos*(next.travel||0)
  }
  active=name;phase=pos;clip=next
  for(const m of Object.values(models)){
   m.mixer.stopAllAction()
   const start=key=>{
    const action=m.mixer.clipAction(m.clips.get(key).clip).reset().setEffectiveWeight(1).setLoop(LoopOnce,1).play()
    action.clampWhenFinished=action.paused=true
    return action
   }
   m.action=start(name)
   if(shift){
    m.walk=start('Walk')
    m.run=start('Run')
   }
  }
  mark('clip',name);play(resume)
  id('meter').textContent=both?'近景与轻量同步':field&&clip.travel?(clip.travel/clip.clip.duration).toFixed(2)+' m/s　·　'+Math.round(120/clip.clip.duration)+' 步/分':
     budget[shown.tier].triangles.toLocaleString('en-US')+' 三角面'
 }
 function switchModel(key){
  both=key==='both'
  shown=models[both?'portrait':key]
  document.body.classList.toggle('both',both)
  if(both)document.body.classList.add('solo')
  id('compare').setAttribute('aria-pressed',String(!document.body.classList.contains('solo')))
  id('edition').textContent=both?'01　PORTRAIT':'02　BLENDER'
  for(const m of Object.values(models))m.model.visible=m===shown
  mark('tier',key)
  id('tier').textContent=(shown.tier==='portrait'?'近景':'轻量')+'模型'
  change(active||initial,active?playing:field,phase)
  resize()
 }
 function render(dt=0){
  const run=Number(active==='Run')
  if(playing){
   const elapsed=dt*speed
   const increment=shift?advance(shift,run,elapsed):elapsed/clip.clip.duration
   phase=(phase+increment)%1
   if(clip.travel){
    const length=key=>shown.clips.get(key).travel
    distance+=increment*(shift?length('Walk')+(length('Run')-length('Walk'))*shift.weight:clip.travel)
   }
   if(shift&&Math.abs(shift.weight-run)<.00035&&Math.abs(shift.lag.at(-1)-run)<.0006){
    const travelled=distance
    change(active,true,phase)
    distance=travelled
   }
  }
  for(const m of Object.values(models))if(m===shown||both){
   if(shift){
    const t=(phase+run*offset)%1
    m.walk.time=t*m.walk.getClip().duration
    m.run.time=((t+1-offset)%1)*m.run.getClip().duration
    m.walk.setEffectiveWeight(1-shift.weight)
    m.run.setEffectiveWeight(shift.weight)
    m.mixer.update(0)
    m.settle(shift,m.walk.time,m.run.time)
   }else{
    m.action.time=phase*clip.clip.duration
    m.mixer.update(0)
   }
  }
  if(grid)grid.position.z=-(distance%.25)

  if(view!=='body'){
   const focus=shown.focus[view]
   const moved=focus.bone.getWorldPosition(new Vector3()).sub(focus.rest).add(anchor)
   camera.position.add(moved.clone().sub(controls.target))
   controls.target.copy(moved)
  }
  controls.update(dt)
  if(both){
   const w=canvas.clientWidth/2,h=canvas.clientHeight
   renderer.setScissorTest(true)
   for(const [i,m] of [models.portrait,models.field].entries()){
    models.portrait.model.visible=!i
    models.field.model.visible=!!i
    renderer.setScissor(i*w,0,w,h)
    renderer.setViewport(i*w,0,w,h)
    renderer.render(scene,camera)
   }
   renderer.setScissorTest(false)
   renderer.setViewport(0,0,2*w,h)
  }else renderer.render(scene,camera)
  dirty=false
  id('scrub').value=phase
  id('clock').textContent=active==='Lineup'?'定姿':(phase*clip.clip.duration).toFixed(2)+' / '+clip.clip.duration.toFixed(2)
 }
 for(const tier of Object.keys(DATA.models))await load(tier)
 switchModel(field?'field':'portrait')
 aim()
 function stopSpin(){controls.autoRotate=false;id('spin').setAttribute('aria-pressed','false')}
 function chooseAngle(a){stopSpin();angle=Number(a);aim()}
 select('tier',switchModel)
 select('angle',chooseAngle)
 select('clip',name=>{
  const fit=Boolean(clip.travel)!==Boolean(shown.clips.get(name).travel)||
     ['Draw','Greet'].some(c=>c===name||c===active)
  change(name,name!=='Lineup',0,true)
  if(fit)aim();else resize()
 })
 select('view',key=>{view=key;chooseAngle(0)})
 toggle('compare',checked=>{
  document.body.classList.toggle('solo',!checked)
  if(both)switchModel('portrait')
  else resize()
 })
 toggle('hair',v=>{unhair=v;style()})
 toggle('wire',v=>{wire=v;style()})
 toggle('spin',v=>{controls.autoRotate=v;if(v)mark('angle',null)})
 id('reset').onclick=()=>{
  for(const name of ['hair','wire','spin'])if(id(name).getAttribute('aria-pressed')==='true')id(name).click()
  if(!field){document.body.classList.toggle('solo',innerHeight>innerWidth);switchModel('portrait')}
  view='body';speed=1;id('rate').textContent='1×';change(initial,field);chooseAngle(initialAngle)
 }
 id('play').onclick=()=>play(!playing)
 id('rate').onclick=()=>{speed=speed===1?.5:speed===.5?.25:1;id('rate').textContent=speed+'×'}
 id('scrub').oninput=e=>{
  if(shift)change(active,false,Number(e.target.value))
  else{play(false);phase=Number(e.target.value);distance=phase*(clip.travel||0)}
  render()
 }
 controls.addEventListener('start',()=>{stopSpin();mark('angle',null)})
 canvas.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   chooseAngle(controls.getAzimuthalAngle()*180/Math.PI+(e.key==='ArrowRight'?15:-15))
  }else if(e.code==='Space'){e.preventDefault();play(!playing)}
 })
 new ResizeObserver(resize).observe(canvas)
 id('msg').hidden=true
 render()
 document.body.dataset.ready='true'
 let last=performance.now()
 renderer.setAnimationLoop(now=>{
  const dt=Math.max(0,Math.min(.09,(now-last)*.001))
  last=now
  if(playing||dirty||controls.autoRotate)render(dt)
 })
}
start().catch(e=>{id('msg').textContent='载入失败 · '+e.message;console.error(e)})
