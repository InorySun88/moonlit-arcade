import * as T from './vendor/three.js'
import {V,PI,clamp} from './geometry.js'
import {armory} from './armory.js'
import {copyRig,disposeFilm} from './dagger-film.js'
import {readParticles,particles} from './fujino/particles.js'
import {sunMoon} from './sun-moon.js'

// 60 Hz. All frames start with [body, lens, particle draws, 30 Hz time, blades].
// 赤练 and 一滴 also carry the target transform, enchant, feather matrices and face.
export async function loadDaggerClip(name){
  const length={ThinWing:421,Chilian:623,Yidi:691}[name]
  const data=await readParticles(new URL('./art/yinling/'+name+'.bin',import.meta.url),length,AbortSignal.timeout(12000))
  return (rig,foe,clip)=>{
    const actor=performer(data,rig)
    const shot=name==='ThinWing'?thinWing(actor,foe):sunMoon(actor,clip,name)
    return {...actor,...shot}
  }
}

// Preserve the source materials, UV atlas, blend modes and ribbon endpoints.
// A trail cell stores four corners, two U coordinates and two endpoint alphas
// in the same 20 half-floats as a regular instance.
function effects(root,data,hits=[],flight=[]){
  const clock={value:new T.Vector4()},zero=V(),cuts=new Set()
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
      out highp vec3 veil;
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
        veil=vec3(uv,pt.y);
        vs_TEXCOORD0=${premultiply?'vec4(c.rgb*c.a,c.a)':'c'};
        vs_TEXCOORD1=st*_MainTex_ST.xy+_MainTex_ST.zw;
      }`
    const material=new T.RawShaderMaterial({uniforms,vertexShader,fragmentShader,glslVersion:T.GLSL3,
      transparent:true,depthWrite:false,depthTest,side:cull&&!b.trail?T.FrontSide:T.DoubleSide,forceSinglePass:true,
      blending:T.CustomBlending,blendSrc:src===5?T.SrcAlphaFactor:src===2?T.DstColorFactor:T.OneFactor,
      blendDst:dst===1?T.OneFactor:dst===0?T.ZeroFactor:T.OneMinusSrcAlphaFactor})
    // Full-screen washes are planes facing the moving lens, like the speed lines.
    if(b.cut||b.order>=999900000)cuts.add(material)
    return material
  })
  const backdrop=new T.Group()
  for(const mesh of root.children.slice())if(cuts.has(mesh.material))backdrop.add(mesh)
  root.add(backdrop)
  return (frame,motion=true,eye,zoom=1)=>{
    // Pull the entire matte back with the camera so it cannot cross a performer.
    backdrop.visible=motion
    if(eye&&motion){
      backdrop.position.fromArray(frame[1]).multiplyScalar(-zoom).add(eye)
      backdrop.scale.setScalar(zoom)
    }
    const t=frame[3]/30
    clock.value.set(t/20,t,2*t,3*t)
    draw(frame)
  }
}

function performer(data,rig){
  const root=new T.Group(),cam=new T.PerspectiveCamera(40,16/9,.04,155),focus=V()
  const body=copyRig(rig),bones=data.names.map(n=>body.getObjectByName(n))
  if(bones.some(b=>!b))throw Error('双刀演出骨骼绑定不完整')
  body.scale.setScalar(1/data.scale)
  body.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
  const grips=[new T.Group(),new T.Group()]
  const standard=color=>new T.MeshStandardMaterial({color,metalness:.56,roughness:.22,side:T.DoubleSide})
  const steel=standard(0xd6e5ff)
  armory(...grips,root,{steel,gold:standard(0xfab965),wrap:standard(0x32122a),fire:new T.MeshBasicMaterial({color:0xffb69c})}).select('daggers',0xff735b)
  for(const grip of grips)grip.children[0].position.set(0,0,0)
  root.add(body,...grips)

  function pose(frame){
    const [joints,lens]=frame
    body.visible=!!joints
    if(joints){
      bones[0].position.fromArray(joints)
      for(const [i,b] of bones.entries())b.quaternion.fromArray(joints,3+4*i).normalize()
    }
    cam.position.fromArray(lens)
    focus.fromArray(lens,3)
    if(lens.length>7)cam.up.fromArray(lens,7)
    cam.lookAt(focus);cam.fov=lens[6]
  }
  function dispose(){
    disposeFilm(root)
    for(const map of data.maps)map.dispose()
  }
  return {root,body,cam,focus,grips,steel,data,pose,dispose,maxWiden:3.2,effects:(hits,flight)=>effects(root,data,hits,flight)}
}

function thinWing({root,data,grips,steel,pose,effects},foe){
  root.name='银绫 · 薄翼反击'
  const tint=steel.color.clone()
  const beast=foe.id==='lord_0',height=beast?3.63*.422:1.4
  const fixedFacing=new T.Quaternion().setFromAxisAngle(V(0,1,0),-25*PI/180)
  // Shorten only the contact offsets on a narrower opponent. The last knife,
  // its hit and both detonations share the same chest anchor.
  const targets=data.targets.map(p=>V().fromArray(p))
  const hits=targets.map(p=>beast?V():V(-.68*p.x,0,-.68*p.z))
  const flight=hits.map(()=>V()),fx=effects(hits,flight)
  function draw(f){
    const frame=data.frames[Math.min(420,Math.round(2*f))]
    const [,,,source,blades]=frame
    pose(frame)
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
    fx(frame)
    root.updateMatrixWorld(true)
  }
  const still=[[-6.8,3.4,4.8],[-.5,1,1],43]
  return {draw,fixedFacing,height,still}
}
