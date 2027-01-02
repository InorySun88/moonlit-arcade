import * as T from './vendor/three.js'
import {V,PI,clamp} from './geometry.js'
import {armory} from './armory.js'
import {copyRig,disposeFilm} from './dagger-film.js'
import {readParticles,particles} from './fujino/particles.js'

// 60 Hz, including the two disappearances, the slow vault and the closing hold.
// Frames carry [body, lens, particle draws, source time in 30 Hz frames, blades].
export async function loadThinWing(){
  const data=await readParticles(new URL('./art/yinling/ThinWing.bin',import.meta.url),421,AbortSignal.timeout(12000))
  return (rig,foe,clip)=>thinWing(data,rig,foe,clip)
}

// Preserve the source materials, UV atlas, blend modes and ribbon endpoints.
// A trail cell stores four corners, two U coordinates and two endpoint alphas
// in the same 20 half-floats as a regular instance.
function effects(root,data,hits,flight){
  const clock={value:new T.Vector4()},zero=V()
  const draw=particles(root,data,b=>{
    const [program,maps,values,depthTest,cull,src,dst]=data.params[b.m]
    const [premultiply,fragmentShader]=data.shaders[program]
    const uniforms={_Time:clock,_TimeEditor:{value:new T.Vector4()},offset:{value:hits[b.hit]||flight[b.blade]||zero}}
    for(const [name,i] of Object.entries(maps))uniforms[name]={value:data.maps[i]}
    for(const [name,value] of Object.entries(values))uniforms[name]={value}
    const vertexShader=`
      precision highp float;
      uniform mat4 modelViewMatrix,projectionMatrix;
      uniform vec4 _MainTex_ST;
      uniform vec3 offset;
      in vec3 position;
      in vec2 uv;
      in vec4 color,rowX,rowY,rowZ,rgba,tile;
      out mediump vec4 vs_TEXCOORD0;
      out highp vec2 vs_TEXCOORD1;
      void main(){
        ${b.trail?`
        bool end=uv.y<.5;
        vec3 pt=end?(uv.x<.5?rowZ.xyz:rgba.xyz):(uv.x<.5?rowX.xyz:rowY.xyz);
        vec4 c=vec4(tile.rgb,end?rgba.w:rowZ.w);
        vec2 st=vec2(end?rowY.w:rowX.w,uv.x);`:`
        vec4 p=vec4(position,1.);
        vec3 pt=vec3(dot(rowX,p),dot(rowY,p),dot(rowZ,p));
        vec4 c=rgba*color;
        vec2 st=uv*tile.xy+tile.zw;`}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt+offset,1.);
        vs_TEXCOORD0=${premultiply?'vec4(c.rgb*c.a,c.a)':'c'};
        vs_TEXCOORD1=st*_MainTex_ST.xy+_MainTex_ST.zw;
      }`
    return new T.RawShaderMaterial({uniforms,vertexShader,fragmentShader,glslVersion:T.GLSL3,
      transparent:true,depthWrite:false,depthTest,side:cull&&!b.trail?T.FrontSide:T.DoubleSide,forceSinglePass:true,
      blending:T.CustomBlending,blendSrc:src===5?T.SrcAlphaFactor:T.OneFactor,
      blendDst:dst===1?T.OneFactor:T.OneMinusSrcAlphaFactor})
  })
  return frame=>{
    const t=frame[3]/30
    clock.value.set(t/20,t,2*t,3*t)
    draw(frame)
  }
}

function thinWing(data,rig,foe,clip){
  const root=new T.Group(),cam=new T.PerspectiveCamera(40,16/9,.04,155),focus=V()
  root.name='银绫 · 薄翼'
  const body=copyRig(rig),bones=data.names.map(n=>body.getObjectByName(n))
  if(bones.some(b=>!b))throw Error('薄翼骨骼绑定不完整')
  body.scale.setScalar(1/data.scale)
  body.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
  const grips=[new T.Group(),new T.Group()]
  const standard=color=>new T.MeshStandardMaterial({color,metalness:.56,roughness:.22,side:T.DoubleSide})
  const steel=standard(0xd6e5ff),tint=steel.color.clone()
  armory(...grips,root,{steel,gold:standard(0xfab965),wrap:standard(0x32122a),fire:new T.MeshBasicMaterial({color:0xffb69c})}).select('daggers',0xff735b)
  for(const grip of grips)grip.children[0].position.set(0,0,0)
  root.add(body,...grips)

  const beast=foe.id==='lord_0',height=beast?3.63*.422:1.4
  const fixedFacing=new T.Quaternion().setFromAxisAngle(V(0,1,0),-25*PI/180)
  // Shorten only the contact offsets on a narrower opponent. The last knife,
  // its hit and both detonations share the same chest anchor.
  const targets=data.targets.map(p=>V().fromArray(p))
  const hits=targets.map(p=>beast?V():V(-.68*p.x,0,-.68*p.z))
  const flight=hits.map(()=>V()),fx=effects(root,data,hits,flight)
  const echoes=wingEchoes(root,cam,data,clip,targets,hits)
  function draw(f){
    const frame=data.frames[Math.min(420,Math.round(2*f))]
    const [pose,lens,,source,blades]=frame
    body.visible=!!pose
    if(pose){
      bones[0].position.fromArray(pose)
      for(const [i,b] of bones.entries())b.quaternion.fromArray(pose,3+4*i).normalize()
    }
    cam.position.fromArray(lens)
    focus.fromArray(lens,3)
    cam.lookAt(focus);cam.fov=lens[6]
    const seal=beast&&foe.root.getObjectByName('Seal')
    if(seal)root.worldToLocal(seal.getWorldPosition(hits[4])).sub(targets[4])
    for(const [i,[start,end]] of data.flight.entries())flight[i].copy(hits[i]).multiplyScalar(clamp((source-start)/(end-start)))
    for(const [i,g] of grips.entries()){
      const a=blades[i]
      g.visible=!!a
      if(!a)continue
      g.position.fromArray(a,1).add(flight[a[0]])
      g.quaternion.fromArray(a,4).normalize()
      g.scale.setScalar(a[8]*.312/54)
      steel.color.fromArray(a,9).multiply(tint)
    }
    echoes.widen(f,focus)
    fx(frame)
    root.updateMatrixWorld(true)
  }
  function dispose(){
    disposeFilm(root)
    for(const map of data.maps)map.dispose()
  }
  const still=[[-6.8,3.4,4.8],[-.5,1,1],43]
  return {root,cam,focus,draw,fixedFacing,height,still,maxWiden:3.2,dispose,...echoes}
}

// Lend this cut the projections that really paid a mirrored hit. Their skeletons
// sample the same authored clip on their individual combat clocks. The camera
// and blade endpoints follow the actual target; hiding the owner's field rig
// must not hide a live projection or create extra hit receipts.
function wingEchoes(stage,cam,data,clip,targets,hits){
  const active=[],side=V(),chest=V(),hip=V(),place=V(),oldDir=V(),delta=V(),dest=V(),up=V(0,1,0)
  const turn=new T.Quaternion(),inverse=new T.Quaternion()
  function bindEchoes(party){
    const ids=clip.sync||[],actors=party.filmCast(ids)
    for(const [i,a] of actors.entries()){
      const contacts=clip.impacts?.filter(h=>h.shadow===ids[i]&&!h.refund)||[]
      const owner=a?.root,rig=owner?.getObjectByName('YinlingRig'),body=rig?.parent
      if(!contacts.length||!body)continue
      const bones=data.names.map(n=>rig.getObjectByName(n))
      if(bones.some(b=>!b))continue
      a.pose()
      const grips=['RightWeapon','LeftWeapon'].map(n=>rig.getObjectByName(n)?.getObjectByName('Yinling · daggers'))
      const saved=[],initial=[owner.position.clone(),owner.quaternion.clone(),owner.scale.clone(),owner.visible]
      for(const node of [body,...grips])if(node){
        saved.push([node,node.parent,node.position.clone(),node.quaternion.clone(),node.scale.clone(),node.visible])
        owner.add(node);node.position.set(0,0,0);node.quaternion.identity()
      }
      body.scale.setScalar(1/data.scale);rig.position.set(0,0,0);rig.quaternion.identity()
      body.children.find(o=>o.isSkinnedMesh)?.skeleton.pose()
      active.push({i,a,owner,body,bones,grips,saved,initial,contacts,phase:clip.shadowPhases[i]})
    }
  }
  function drawEchoes(age,pending){
    if(!active.length)return
    chest.copy(targets[4]).add(hits[4])
    side.set(1,0,0).applyQuaternion(cam.quaternion).setY(0).normalize()
    for(const {i,owner,body,bones,grips,contacts,phase} of active){
      const landed=pending?.findLast(([h])=>h.shadow===owner.name&&!h.refund)?.[0]
      const at=landed?.at??age
      const nearest=contacts.reduce((n,h)=>Math.min(n,Math.abs(at-h.at)),Infinity)
      const frame=data.frames[Math.max(0,Math.min(420,Math.round((at-phase)*60)))]
      const [pose,,,source,blades]=frame
      owner.visible=nearest<.24&&!!pose
      if(!owner.visible)continue
      const sign=i%2?1:-1,scale=i<2?.73:.62
      const flank=i===4?-.12:sign*(i<2?.98:1.33)
      hip.fromArray(pose).multiplyScalar(1/data.scale).setY(0)
      oldDir.copy(chest).sub(hip)
      place.copy(chest).setY(i===4?.91:i<2?0:.43).addScaledVector(side,flank)
      dest.copy(chest).sub(place)
      turn.setFromAxisAngle(up,Math.atan2(dest.x,dest.z)-Math.atan2(oldDir.x,oldDir.z))
      place.addScaledVector(hip.applyQuaternion(turn),-scale)
      inverse.copy(turn).invert()
      owner.position.copy(place);stage.localToWorld(owner.position)
      owner.quaternion.copy(stage.quaternion).multiply(turn)
      owner.scale.copy(stage.scale).multiplyScalar(scale)
      body.visible=true;bones[0].position.fromArray(pose)
      for(const [k,b] of bones.entries())b.quaternion.fromArray(pose,3+4*k).normalize()
      for(const [k,g] of grips.entries())if(g){
        const blade=blades[k];g.visible=!!blade
        if(!blade)continue
        const index=blade[0],[start,end]=data.flight[index]
        // Start at this thrower's own hand; arrive at the same chest contact.
        const t=clamp((source-start)/(end-start))
        dest.copy(targets[index]).add(hits[index]).sub(place).applyQuaternion(inverse).divideScalar(scale)
        delta.copy(dest).sub(targets[index])
        g.position.fromArray(blade,1).addScaledVector(delta,t)
        g.quaternion.fromArray(blade,4).normalize()
        g.scale.setScalar(blade[8]*.312/54)
      }
      owner.updateMatrixWorld(true)
    }
  }
  function widen(f,focus){
    if(!active.length)return
    const gap=clip.impacts.reduce((n,h)=>Math.min(n,Math.abs(f/30-h.at)),Infinity)
    const blend=clamp((.48-gap)/.22)
    if(!blend)return
    chest.copy(targets[4]).add(hits[4])
    focus.lerp(chest,blend*.69)
    const distance=cam.position.distanceTo(focus),room=active.length>2?5.15:4.35
    if(distance<room)cam.position.lerp(focus,blend*(1-room/Math.max(.1,distance)))
    cam.position.y=Math.max(.32,cam.position.y)
    cam.lookAt(focus)
  }
  function releaseEchoes(){
    for(const {a,owner,initial,saved} of active){
      for(const [node,parent,p,q,s,v] of saved){
        parent.add(node);node.position.copy(p);node.quaternion.copy(q);node.scale.copy(s);node.visible=v
      }
      a.pose();owner.position.copy(initial[0]);owner.quaternion.copy(initial[1]);owner.scale.copy(initial[2])
      owner.visible=initial[3];owner.updateMatrixWorld(true)
    }
    active.length=0
  }
  return {bindEchoes,drawEchoes,releaseEchoes,widen}
}
