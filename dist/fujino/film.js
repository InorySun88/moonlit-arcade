import * as T from '../vendor/three.js'
import {V,fade} from '../geometry.js'
import {readOath,particles} from './particles.js'
import {oath} from './oath.js'
import {barrier} from './barrier.js'
import {arena} from './arena.js'
import {lens} from './lens.js'

// The blades and sparks use display colours. Keep the conversion local to this scene.
function display(material){
  if(!material||material.isShaderMaterial)return
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-oath'
  material.onBeforeCompile=function(shader,r){
    prior.call(this,shader,r)
    shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);')
  }
}

function disposeTree(root){
  const used=new Set()
  root.traverse(o=>{
    if(o.isInstancedMesh)o.dispose()
    if(o.geometry)used.add(o.geometry)
    if(o.material)used.add(o.material)
    if(o.skeleton)used.add(o.skeleton)
    if(o.shadow)used.add(o.shadow)
  })
  for(const item of used)item.dispose()
  root.removeFromParent()
}

// Both tiers use the live facial animation and joint transforms. Replace materials
// only for the draw, so a skipped cut never leaves a gold gaze on the field.
function wardrobe(scene,actor,data){
  const nodes={Root:actor},layer=new T.Group(),outfits=[]
  const floor=new T.Plane(V(0,1,0),.008)
  actor.traverse(o=>{
    if(o.name)nodes[o.name]=o
    if(!o.isMesh)return
    const original=o.material,m=original.clone()
    m.clippingPlanes=[floor]
    if(/^(Blade|Hilt|Lion)$/.test(o.name)){
      m.emissiveMap=m.map;m.emissive.setHex(0x664119)
    }
    outfits.push({o,original,m});o.material=m
  })
  const trace=oath(layer,nodes,data),wall=barrier(layer,nodes,data)
  for(const {o,original,m} of outfits){display(m);o.material=original}
  layer.traverse(o=>display(o.material))
  scene.add(layer)
  return {actor,nodes,trace,wall,
    dress(on){
      for(const suit of outfits){
        const {o,original,m}=suit
        // The explorer caches idle bounds at Fujino's post; the moving Oath
        // bones leave those spheres during camera cuts. Borrow without culling.
        if(on){suit.culled=o.frustumCulled;o.frustumCulled=false}
        else o.frustumCulled=suit.culled
        o.material=on?m:original
      }
    },
    dispose(){
      for(const {m} of outfits)m.dispose()
      disposeTree(layer)
    }
  }
}

function stone(scene,{shapes,rock,maps}){
  const [g,t,n,side,roughness,metalness]=rock
  const body=new T.SkinnedMesh(shapes[g],new T.MeshStandardMaterial({
    map:maps[t],side,roughness,metalness,emissive:0xff8639
  }))
  const bones=Array.from({length:n},()=>new T.Bone())
  body.bind(new T.Skeleton(bones))
  body.castShadow=true;body.frustumCulled=false
  scene.add(body)
  return frame=>{
    body.visible=!!frame[7]
    body.material.emissiveIntensity=frame[9]
    for(let i=0;i<bones.length;i++)bones[i].matrixWorld.fromArray(frame[10],16*i)
  }
}

// Borrow the opponent already standing in the court. Only the camera rig travels.
function ember(scene,{impacts,blasts,final,wall:[,,plane]},skin){
  const carrier=new T.Group(),wall=blasts.at(-1)
  scene.add(carrier)
  let actor,parent
  const suits=[]
  function clear(){
    for(const {m} of suits)m.dispose()
    suits.length=0
  }
  function pose(frame){
    const f=frame[3],hit=impacts.findLast(t=>t<=f),dt=f-(hit??-100)
    const launch=fade(f,final,final+7)*fade(f,wall,wall-5)
    const kick=fade(dt,0,2)*(hit===final?1:fade(dt,10,3))
    const crash=fade(f,wall-1,wall+1)
    if(actor!==skin.scene){
      clear()
      actor=skin.scene
      actor.traverse(o=>{
        if(!o.isMesh)return
        const original=o.material,m=original.clone()
        display(m)
        m.emissive.setHex(0xff8036)
        suits.push({o,original,m})
      })
    }
    parent=actor.parent
    carrier.add(actor);carrier.visible=!!frame[7]
    carrier.position.fromArray(frame[8])
    // Her waist is narrower than the training target. Ease into the blade on each pass.
    const high=fade(Math.abs(f-impacts[1]),13,0),turn=fade(Math.abs(f-impacts[4]),13,0)
    const thrust=fade(f,impacts[6],final)*(1-fade(f,final,final+6))
    carrier.position.x-=.15*high+.055*turn+.32*thrust
    carrier.position.z-=.31*(1-fade(f,final,final+5))+.05*high+.08*thrust
    carrier.position.z+=(plane-.43-carrier.position.z)*fade(f,wall-3,wall)
    carrier.rotation.set(0,Math.PI+.08,0)
    carrier.rotateX(-.12*kick-.55*launch+.14*crash)
    carrier.rotateZ(.07*kick+.28*launch)
    carrier.rotateY(-.43*launch)
    carrier.scale.setScalar(1.1)
    skin.sample('Idle',Math.min(f,wall)/30)
    if(kick)skin.reel(.41*kick-.55*crash,.13*kick,(hit===165?.36:-.16)*kick)
    for(const {o,m} of suits){m.emissiveIntensity=frame[9];o.material=m}
  }
  pose.restore=()=>{
    if(!parent)return
    for(const {o,original} of suits)o.material=original
    parent.add(actor);parent=null
  }
  pose.dispose=clear
  return pose
}

export async function lionOath(renderer,signal,opponent){
  const data=await readOath(signal,!opponent)
  signal.throwIfAborted()
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.028,450)
  const stage=arena(scene),sparks=particles(scene,data),target=opponent?ember(scene,data,opponent):stone(scene,data)
  for(const [g,t,color] of data.walls){
    scene.add(new T.Mesh(data.shapes[g],new T.MeshBasicMaterial({map:data.maps[t],color,side:T.DoubleSide})))
  }
  const moon=new T.DirectionalLight(0xcfe3ff,.12)
  moon.castShadow=true
  Object.assign(moon.shadow.camera,{left:-9,right:9,bottom:-9,top:9,near:1,far:42})
  moon.shadow.camera.updateProjectionMatrix()
  moon.shadow.mapSize.set(1024,1024);moon.shadow.bias=-.00045
  const shadow=new T.Mesh(new T.PlaneGeometry(96,112).rotateX(-Math.PI/2),
    new T.ShadowMaterial({color:0x0c0921,opacity:.51,depthWrite:false}))
  shadow.receiveShadow=true;shadow.renderOrder=-22
  scene.add(moon,moon.target,shadow)
  scene.traverse(o=>display(o.material))
  const view=lens(renderer,scene,camera,data.blur)
  const hip=V(),other=V(),head=V(),delta=V(5,15,-7)
  let costume,sound,playing=false
  function quiet(){
    sound?.pause();playing=false
  }
  function sync(seconds,on){
    if(!on||document.hidden){if(playing)quiet();return}
    if(!sound){
      sound=new Audio(new URL('../art/fujino-oath.m4a',import.meta.url).href)
      document.addEventListener('visibilitychange',quiet)
    }
    if(!playing||Math.abs(sound.currentTime-seconds)>.12)sound.currentTime=seconds
    if(!playing){playing=true;sound.play().catch(()=>{})}
  }
  function draw(skin,seconds,audible=false){
    const frame=data.frames[Math.floor(seconds*60)]
    if(!frame)return false
    sync(seconds,audible)
    const [position,rotation,,f,clock,time,fov]=frame
    const actor=skin.scene,parent=actor.parent
    if(costume?.actor!==actor){
      costume?.dispose()
      costume=wardrobe(scene,actor,data)
    }
    const {nodes,trace,wall}=costume
    const clip=renderer.localClippingEnabled,refresh=renderer.shadowMap.needsUpdate
    scene.add(actor);costume.dress(true)
    try{
      skin.sample('Oathbreaker',time)
      actor.updateMatrixWorld(true)
      nodes.pelvis.getWorldPosition(hip)
      nodes.head.getWorldPosition(head)
      other.fromArray(frame[8]);other.y+=1
      camera.position.fromArray(position);camera.quaternion.fromArray(rotation).normalize()
      camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
      moon.target.position.copy(hip).lerp(other,.43)
      moon.position.copy(moon.target.position).add(delta)
      shadow.visible=camera.position.y>.1
      stage(camera,f,hip,other,frame)
      target(frame);sparks(frame)
      trace(f,camera,hip,other,true,clock,clock===data.final)
      wall(clock,camera,true)
      renderer.localClippingEnabled=true
      renderer.shadowMap.needsUpdate=true
      view.expose(f,f>=data.blasts.at(-1)+6?4.5:head.distanceTo(camera.position),skin.tier==='full')
    }finally{
      renderer.localClippingEnabled=clip;renderer.shadowMap.needsUpdate=refresh
      target.restore?.()
      costume.dress(false);parent.add(actor)
      // Don't keep a previous quality tier in the renderer's transparent draw list.
      const list=renderer.renderLists.get(scene,0)
      list.init();list.finish()
    }
    return true
  }
  const at=clock=>data.frames.findIndex(row=>row[3]>=clock)/60
  const impacts=data.impacts.map(at)
  // The mandatory closing poses are sampled even after a long frame.
  const closing=[data.frames.findLastIndex(row=>row[4]===data.final)/60,
    at(data.blasts.at(-1)),at(data.touch),(data.frames.length-1)/60]
  return {draw,impacts,closing,dispose(){
    quiet()
    if(sound){document.removeEventListener('visibilitychange',quiet);sound.removeAttribute('src');sound.load()}
    costume?.dispose();costume=null
    target.dispose?.()
    view.dispose();disposeTree(scene)
    for(const map of data.maps)map.dispose()
  }}
}
