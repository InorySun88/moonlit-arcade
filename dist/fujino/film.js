import * as T from '../vendor/three.js'
import {V,fade,clamp} from '../geometry.js'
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

// Lift the gripped blade clear of the tile, then drive the point into it.
// Bend the elbow in rib space without stretching either segment or losing the grip.
function swordPlant(nodes){
  const {right_arm:arm,right_elbow:elbow,right_hand:hand,right_elbow_arc:arc,right_cuff:cuff,Lionheart:sword,neck}=nodes
  const joints=[arm,elbow,hand,arc,cuff,sword,neck],saved=joints.map(()=>new T.Quaternion())
  const u=V(),v=V(),reach=V(),bend=V(),goal=V(),tip=V(),turn=new T.Quaternion()
  let changed=false
  return {
    apply(t){
      for(const [i,bone] of joints.entries())saved[i].copy(bone.quaternion)
      changed=true
      tip.set(0,-1.3498,0).applyMatrix4(sword.matrixWorld)
      goal.set(-.607,.001,27.025).sub(tip).multiplyScalar(fade(t,-12,-7))
      goal.y+=.295*fade(t,-34,-13)-.37*clamp((t+7)/7)**2
      goal.applyQuaternion(nodes.ribs.getWorldQuaternion(turn).invert())
      u.copy(elbow.position).applyQuaternion(arm.quaternion)
      v.copy(hand.position).applyQuaternion(elbow.quaternion).applyQuaternion(arm.quaternion)
      reach.copy(u).add(v).add(goal)
      const a=u.length(),b=v.length(),d=clamp(reach.length(),Math.abs(a-b)+.001,a+b-.001)
      const x=(a*a-b*b+d*d)/(2*d)
      reach.normalize()
      bend.copy(u).projectOnPlane(reach).setLength(Math.sqrt(Math.max(0,a*a-x*x))).addScaledVector(reach,x)
      arm.quaternion.premultiply(turn.setFromUnitVectors(u.normalize(),goal.copy(bend).normalize()))
      turn.setFromUnitVectors(v.normalize(),reach.multiplyScalar(d).sub(bend).normalize())
      elbow.quaternion.premultiply(saved[0]).premultiply(turn)
      hand.quaternion.premultiply(saved[1]).premultiply(saved[0]).premultiply(turn.copy(elbow.quaternion).invert())
      elbow.quaternion.premultiply(turn.copy(arm.quaternion).invert())
      arc.quaternion.identity().slerp(elbow.quaternion,.5)
      cuff.quaternion.identity().slerp(hand.quaternion,.5)
      // Roll the guard in her grip during the recovery. Set the broad edge
      // across the tile before the point lands, then keep it planted.
      const axis=tip.setFromMatrixColumn(sword.matrixWorld,0)
      sword.rotateY((Math.atan2(axis.z,axis.x)-2.67)*fade(t,-31,-13))
      neck.rotateX(-.082*fade(t,-26,-10)+.212*fade(t,-7,2)-.13*fade(t,3,17))
      neck.updateMatrixWorld(true)
      arm.updateMatrixWorld(true)
    },
    restore(){
      if(!changed)return
      for(const [i,bone] of joints.entries())bone.quaternion.copy(saved[i])
      changed=false
    }
  }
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
  return {actor,nodes,trace,wall,plant:swordPlant(nodes),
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

// A rising swing turns the upper body around the waist, leaving the feet
// and the grip intact. Use that same pivot to bend the trail and sparks.
const axis=V(-.86,0,-.51).normalize()
function incline(f){
  return (.44-.06*fade(f,323,329)+.21*fade(f,335,341))*fade(f,315,320)*fade(f,349,344)
}

// The ring and its embers are stored as camera-space 3x4 matrices.
// Turn only those batches around the same waist as the live sword.
function sweepRing(frame,rows,waist,off){
  const {fromHalfFloat:read,toHalfFloat:write}=T.DataUtils
  const view=new T.Quaternion().fromArray(frame[1]).normalize().invert()
  const turn=new T.Quaternion().setFromAxisAngle(axis.clone().applyQuaternion(view),incline(frame[3]))
  const center=waist.clone().sub(V().fromArray(frame[0])).applyQuaternion(view)
  const delta=V(0,off,0).applyQuaternion(view).add(center).sub(center.clone().applyQuaternion(turn))
  const draws=frame[2],v=V()
  let at=frame.start
  for(let i=0;i<draws.length;i+=2){
    const batch=draws[i],end=at+20*draws[i+1]
    if(batch>=126&&batch<=136)for(;at<end;at+=20){
      for(let k=at;k<at+4;k++){
        v.set(read(rows[k]),read(rows[k+4]),read(rows[k+8])).applyQuaternion(turn)
        if(k===at+3)v.add(delta)
        rows[k]=write(v.x);rows[k+4]=write(v.y);rows[k+8]=write(v.z)
      }
    }
    at=end
  }
}

function pursuit({frames,impacts,path,contact,blasts,rows},skin){
  const [open,drop,turn,slam,lift,spin,,finish]=impacts,wall=blasts.at(-1)
  const rise=f=>.38*fade(f,drop-13,drop-3)*fade(f,drop+2,drop)
    +.42*fade(f,slam-9,slam-2)*fade(f,slam+2,slam)
    -.065*fade(f,331.5,334.5)*fade(f,338,334.8)
  const arc=(f,start,end,peak)=>{
    const t=(f-start)/(end-start)
    return 4*peak*t*(1-t)+rise(end)*t
  }
  const pelvis=skin.scene.getObjectByName('pelvis'),spine=skin.scene.getObjectByName('spine')
  const pivots=[]
  for(const frame of frames){
    const f=frame[3],foe=frame[8],bones=frame[10]
    const y=foe[1],up=rise(f)
    const liftView=f<315?up:.31*fade(f,316,321)*fade(f,wall,finish+13)
    if(f>=open&&f<drop)foe[1]=arc(f,open,drop,.62)
    else if(f>=turn&&f<slam)foe[1]=arc(f,turn,slam,.68)
    else if((f>=drop&&f<turn)||(f>=slam&&f<lift-1))foe[1]=up
    else if(f>=lift+10.5&&f<spin)foe[1]=1.46-1.03*((f-lift-10.5)/(spin-lift-10.5))**3
    else if(f>=spin&&f<wall)foe[1]+=(.43+.14*fade(f,spin,finish))*fade(f,wall,finish+13)
    const send=fade(f,finish,finish+.65)*fade(f,finish+10,finish+2)
    foe[1]+=.18*send;foe[2]+=.28*send
    for(let i=13;i<bones.length;i+=16){
      bones[i]+=foe[1]-y;bones[i+1]+=.28*send
    }
    if(f>=315&&f<=350){
      skin.sample('Oathbreaker',frame[5])
      pelvis.updateMatrix()
      const point=spine.position.clone().applyMatrix4(pelvis.matrix)
      pivots.push({f,point})
      if(f>=320&&f<337)sweepRing(frame,rows,point,up-liftView+.15)
    }
    frame[0][1]+=liftView;frame[11][1]+=liftView
    frame[6]+=liftView*5.2
  }
  const q=new T.Quaternion(),r=new T.Quaternion(),point=V(),pivot=V()
  function aim(v,f){
    const angle=incline(f)
    if(angle){
      const k=pivots.findIndex(p=>p.f>=f),a=pivots[k-1],b=pivots[k]
      pivot.lerpVectors(a.point,b.point,(f-a.f)/(b.f-a.f))
      q.setFromAxisAngle(axis,angle)
      point.fromArray(v).sub(pivot).applyQuaternion(q).add(pivot).toArray(v)
      if(v.length>3)r.fromArray(v,3).premultiply(q).toArray(v,3)
    }
    v[1]+=rise(f)
  }
  path.forEach((v,i)=>aim(v,i/4))
  contact.forEach((v,i)=>aim(v,impacts[i]))
  return rise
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
  const suits=[],unlitFlash=new T.Color(0xff8036)
  function clear(){
    for(const {materials} of suits)for(const m of materials)m.dispose()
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
        const original=o.material,originals=[].concat(original),materials=originals.map(src=>{
          const m=src.clone()
          display(m)
          m.emissive?.setHex(0xff8036)
          return m
        })
        suits.push({o,original,originals,materials,paint:Array.isArray(original)?materials:materials[0]})
      })
    }
    parent=actor.parent
    carrier.add(actor);carrier.visible=!!frame[7]
    carrier.position.fromArray(frame[8])
    // Her waist is narrower than the training target. Ease into the blade on each pass.
    const high=fade(Math.abs(f-impacts[1]),13,0),turn=fade(Math.abs(f-impacts[4]),13,0)
    const thrust=fade(f,impacts[6],final)*(1-fade(f,final,final+6))
    carrier.position.x-=.15*high+.055*turn+.32*thrust
    carrier.position.z-=.31*(1-fade(f,final,final+5))+.05*high+.21*thrust
    carrier.position.z+=(plane-.43-carrier.position.z)*fade(f,wall-3,wall)
    carrier.rotation.set(0,Math.PI+.08,0)
    const skid=fade(f,impacts[3],impacts[3]+4)*fade(f,impacts[4]-3,impacts[3]+19)
    const toss=fade(f,impacts[0],impacts[0]+6)*fade(f,impacts[1]+1,impacts[1]-5)
      +fade(f,impacts[2],impacts[2]+5)*fade(f,impacts[3]+1,impacts[3]-4)
      +fade(f,impacts[4],impacts[4]+6)*fade(f,impacts[5]+2,impacts[5]-6)
    carrier.rotateX(-.12*kick-.55*launch+.14*crash-.26*toss)
    carrier.rotateZ(.07*kick+.28*launch+.14*toss)
    carrier.rotateY(-.43*launch)
    carrier.scale.setScalar(1.1)
    skin.sample('Idle',Math.min(f,wall)/30)
    if(kick||toss||skid)skin.reel(.41*kick-.55*crash+.19*toss-.71*skid,.13*kick-.19*skid,(hit===165?.36:-.16)*kick+.35*skid)
    for(const {o,originals,materials,paint} of suits){
      for(let i=0;i<materials.length;i++){
        const m=materials[i]
        if(m.emissive)m.emissiveIntensity=frame[9]
        else m.color.copy(originals[i].color).lerp(unlitFlash,Math.min(1,frame[9]))
      }
      o.material=paint
    }
    return carrier.position
  }
  pose.restore=()=>{
    if(!parent)return
    for(const {o,original} of suits)o.material=original
    parent.add(actor);parent=null
  }
  pose.dispose=clear
  return pose
}

// Each load owns a fresh track. The non-lion cuts keep blade contact and
// the glass fracture, without the packed fireballs or their light pulses.
function plainLaunch({frames,wall},strike,firstBlast,flightCut){
  for(let i=strike+1;i<frames.length;i++){
    const row=frames[i]
    row[2]=[]
    if(i>=firstBlast)row[9]=row[13]=0
  }
  if(!flightCut)return
  // Remove exactly the forward travel of the omitted frames. Move the
  // live target, world-space sentinel matrices and glass together.
  const [start,resume]=flightCut
  const dz=frames[start][8][2]-frames[resume][8][2]
  wall[2]+=dz
  for(let i=resume;i<frames.length;i++){
    const row=frames[i],bones=row[10]
    row[8][2]+=dz
    for(let j=14;j<bones.length;j+=16)bones[j]+=dz
  }
}

export async function lionOath(renderer,signal,opponent,{withLion=true,flightCut}={}){
  const data=await readOath(signal)
  signal.throwIfAborted()
  // Keep the charge at the apex. Play the last contact once and go
  // straight into the launch, skipping the recorded duplicate poses.
  const frames=data.frames,at=clock=>frames.findIndex(row=>row[3]>=clock)
  const apex=at(data.impacts[4]+11),trim=frames.findIndex((row,i)=>i>apex&&!row[7])-apex
  frames.splice(apex,trim)
  const strike=at(data.final),repeat=frames.findIndex(row=>row[3]>data.final)-strike-1
  frames.splice(strike+1,repeat)
  const impacts=data.impacts.map(t=>at(t)/60),blasts=data.blasts.map(at)
  const wallHit=blasts.at(-1),recovery=wallHit+12,wide=wallHit+36
  if(!withLion)plainLaunch(data,strike,blasts[0],flightCut)
  let rise
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.028,450)
  const carrier=new T.Group();scene.add(carrier)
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
  const plant=wide+37,portrait=plant+17,snap=portrait+89,touch=snap+7,etched=touch+20,end=etched+24
  // F598 normally cuts to the blast chase. Hold the existing planted-sword
  // wide camera instead, playing the same follow-through once up to the plant.
  const wideStart=withLion?wide:flightCut?.[1]??598
  const rim=at(data.touch),near=rim-16
  const closing=[...blasts,wallHit+17,wallHit+22,wallHit+29,wide,plant-7,plant,
    snap,touch,touch+6,touch+13,etched,end-1].map(i=>i/60)
  const nextPosition=V(),nextRotation=new T.Quaternion()
  const saved=new T.Quaternion(),parentTurn=new T.Quaternion(),tilt=new T.Quaternion()
  function draw(skin,seconds,audible=false,motion=true){
    const i=Math.floor(seconds*60+1e-6)
    if(i<0||i>=end)return false
    rise??=pursuit(data,skin)
    const seat=i-plant
    let source=i,pose=i
    if(i>=wide){
      // Finish bringing the sword around in the wide shot. Her free hand
      // stays down through the plant and the settling beat.
      source=recovery+(rim-recovery)*clamp((i-wide)/(touch-wide))
      if(i<portrait){
        pose=recovery-10+Math.min(0,seat+9)+10*fade(seat,-9,17)
      }else{
        const lift=Math.min(1,(i-portrait)/(snap-portrait))
        const flick=clamp((i-snap)/(touch-snap))
        pose=recovery+(near-recovery)*lift*(1.74-.74*lift)+(rim-near)*flick**3
      }
    }
    const frame=frames[Math.floor(source)]
    const [position,rotation,,f,clock,,fov]=frame
    let time=i<wide?frame[5]:(pose+trim+repeat)/60
    if(!withLion&&i>=wideStart&&i<plant-9){
      const from=frames[flightCut?.[0]??wideStart][5],to=(recovery-10+trim+repeat)/60
      time=from+(to-from)*(i-wideStart)/(plant-9-wideStart)
    }
    const angle=incline(f)
    sync(seconds,audible)
    const actor=skin.scene,parent=actor.parent
    if(costume?.actor!==actor){
      costume?.dispose()
      costume=wardrobe(scene,actor,data)
    }
    const {nodes,trace,wall}=costume
    const clip=renderer.localClippingEnabled,refresh=renderer.shadowMap.needsUpdate
    carrier.position.y=rise(f)
    carrier.add(actor);costume.dress(true)
    try{
      skin.sample('Oathbreaker',time)
      if(angle){
        saved.copy(nodes.spine.quaternion)
        parentTurn.copy(nodes.pelvis.quaternion)
        tilt.setFromAxisAngle(axis,angle).multiply(parentTurn)
        nodes.spine.quaternion.premultiply(tilt.premultiply(parentTurn.invert()))
      }
      carrier.updateMatrixWorld(true)
      if(i>=wide)costume.plant.apply(seat)
      nodes.pelvis.getWorldPosition(hip)
      nodes.head.getWorldPosition(head)
      other.fromArray(frame[8]);other.y+=1
      camera.position.fromArray(position);camera.quaternion.fromArray(rotation).normalize()
      if(i>=recovery&&i<wideStart){
        // Stay with the pinned target until the jaws close and the mane clears.
        const [p,q]=frames[recovery-1],track=fade(i,recovery-1,wide)
        camera.position.fromArray(p).add(nextPosition.set(-.38,.23,.04).multiplyScalar(track))
        camera.quaternion.fromArray(q).normalize()
        camera.rotateY(.061*track)
        camera.rotateX(-.045*track)
      }else if(i>=wideStart&&i<portrait){
        const track=fade(i,wide,plant+4),kick=!motion||seat<0?0:.051*Math.cos(seat*1.4)*Math.exp(-seat*.49)
        camera.position.set(-2.83+.26*track,1.14-.58*track,23.8+.34*track)
        camera.lookAt(-1.34,.94-.09*track+kick,27.48)
      }else if(!Number.isInteger(source)){
        const [p,q]=frames[Math.ceil(source)],mix=source%1
        camera.position.lerp(nextPosition.fromArray(p),mix)
        camera.quaternion.slerp(nextRotation.fromArray(q).normalize(),mix)
      }
      // Fit the raised tip in the earlier short-flight wide shot.
      camera.fov=flightCut&&i>=wideStart?38:fov
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
      moon.target.position.copy(hip).lerp(other,.43)
      moon.position.copy(moon.target.position).add(delta)
      shadow.visible=camera.position.y>.1
      stage(camera,f,hip,other,frame)
      const focus=target(frame)
      if(focus){other.copy(focus);other.y+=1}
      sparks(frame)
      trace(f,camera,hip,other,true,i<wide?clock:Math.max(frames[wide-1][4],clock),seat,withLion)
      // Hold her pose on the rim while the fracture keeps travelling.
      const glass=i<wide?clock:Math.max(frames[wide-1][4],Math.min(clock,data.touch-1))
      wall(i<touch?glass:frames[rim+Math.min(i,etched)-touch][4],camera,true)
      renderer.localClippingEnabled=true
      renderer.shadowMap.needsUpdate=true
      view.expose(f,i>=portrait?4.5:head.distanceTo(camera.position),skin.tier==='full',motion)
    }finally{
      renderer.localClippingEnabled=clip;renderer.shadowMap.needsUpdate=refresh
      target.restore?.()
      if(angle)nodes.spine.quaternion.copy(saved)
      costume.plant.restore()
      costume.dress(false);parent.add(actor)
      // Don't keep a previous quality tier in the renderer's transparent draw list.
      const list=renderer.renderLists.get(scene,0)
      list.init();list.finish()
    }
    return true
  }
  return {draw,impacts,closing,dispose(){
    quiet()
    if(sound){document.removeEventListener('visibilitychange',quiet);sound.removeAttribute('src');sound.load()}
    costume?.dispose();costume=null
    target.dispose?.()
    view.dispose();disposeTree(scene)
    for(const map of data.maps)map.dispose()
  }}
}
