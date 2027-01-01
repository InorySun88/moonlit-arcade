import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {ellipsoid,fade,join,tube} from './geometry.js'
import {contact} from './magic.js'

// Source frames at 30 fps. The last value is the muzzle / tail reach in model space.
const bite=['TwinBite',48,13,27,4.60],breath=['Crossfire',69,25,29,0],snap=['Snap',30,13,0,4.60]
const moves={
  rimepyre_fang:snap,raid_rimepyre_pursuit:snap,rimepyre_bite:bite,
  rimepyre_sweep:['TailSweep',43,21,0,3.98],rimepyre_guard:['Guard',18,9,0,0],
  phase_1:bite,phase_2:['Plunge',55,25,29,4.61],phase_3:breath,rimepyre_burst:breath
}
function score(clip){
  const [move,frames,first,second,reach]=moves[clip.id]||snap
  const impact=first/30,cadence=(second-first)/30
  for(const h of clip.hits)h.at=second&&h.at>clip.impact+.1?second/30:impact
  Object.assign(clip,{move,span:frames/30,reach,impact,cadence:second?cadence:.206,last:clip.hits.at(-1)?.at??impact})
}

// The mouth sockets follow the animated heads. Aim in the actor's frame so
// both beams cross on the player even after a retreat, rotation or tier swap.
export function crossfire(root){
  const group=new T.Group(),target=new T.Vector3(),ray=new T.Vector3(),up=new T.Vector3(0,1,0)
  group.visible=false;group.name='Crossfire';root.add(group)
  function light(geometry,color){
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false}))
    mesh.layers.enable(2);group.add(mesh)
    return mesh
  }
  // A soft, camera-facing corona leaves the crossing streams visible through
  // its centre. A second, much sharper star blooms on the explosion frame.
  function corona(color){
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{tint:{value:new T.Color(color)},size:{value:0},flare:{value:0}},
      vertexShader:`varying vec2 p;
        uniform float size;
        void main(){
          p=position.xy;
          vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
          center.xy+=size*p;
          gl_Position=projectionMatrix*center;
        }`,
      fragmentShader:`varying vec2 p;
        uniform vec3 tint;
        uniform float flare;
        void main(){
          float r=length(p),a=atan(p.y,p.x+.00001);
          float beams=pow(abs(sin(a*6.+.56)),24.)+.63*pow(abs(sin(a*11.)),68.);
          float core=3.*exp(-r*17.);
          float rim=exp(-r*4.3)+flare*beams*pow(max(0.,1.-r),2.);
          gl_FragColor=vec4(tint*rim+core,1.-smoothstep(.69,1.,r));
        }`
    }))
    mesh.layers.enable(2);group.add(mesh)
    return mesh
  }
  const jets=[0x38dfff,0xff6321].map((color,i)=>{
    const name=i?'AshBreath':'FrostBreath'
    const pearl=corona(color)
    const core=light(new T.CylinderGeometry(.055,.041,1,9,1,true).translate(0,.5,0),i?0xffd38d:0xc4f7ff)
    const flame=new T.Mesh(new T.CylinderGeometry(.34,.17,1,24,18,true).translate(0,.5,0),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{tint:{value:new T.Color(color)},frame:{value:0}},
      vertexShader:`varying vec3 flow;
        void main(){
          vec4 view=modelViewMatrix*vec4(position,1.);
          flow=vec3(uv,dot(normalize(normalMatrix*normal),normalize(-view.xyz)));
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`varying vec3 flow;
        uniform vec3 tint;
        uniform float frame;
        void main(){
          float angle=flow.x*6.283185,along=flow.y*19.-frame*1.35;
          float strand=sin(angle*5.+along+sin(angle*3.-.54*along));
          float wave=sin(2.*along+.64*sin(angle*7.));
          float light=pow(max(flow.z,0.),1.6)*(.44+.19*wave)+pow(.5+.5*strand,8.);
          gl_FragColor=vec4(tint*(.24+light),1.-smoothstep(.79,1.,flow.y+.05*wave));
        }`
    }))
    flame.layers.enable(2);group.add(flame)
    core.name=name+'Core';flame.name=name+'Stream'
    const strip=flame.geometry.attributes.position
    // Two counter-wound ribbons per mouth, irregular at the edges.
    for(let j=0;j<strip.count;j++){
      const u=flame.geometry.attributes.uv.getX(j),v=strip.getY(j)
      const l=.78+.24*Math.sin(Math.PI*4*(u+(i?1:-1)*v))+.08*Math.cos(25*v)
      strip.setXYZ(j,strip.getX(j)*l,v,strip.getZ(j)*l)
    }
    const ring=light(new T.TorusGeometry(1,.022,6,64),color)
    ring.rotation.x=Math.PI/2
    return {name,pearl,core,flame,ring}
  })
  const flash=corona(0xffc77b)
  flash.name='Eclipse'
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}),36)
  const shard=new T.Object3D()
  for(let j=0;j<sparks.count;j++)sparks.setColorAt(j,new T.Color([0x9ceaff,0xff8731,0xffe9b9][j%3]))
  sparks.frustumCulled=false;sparks.layers.enable(2);group.add(sparks)
  function sample(scene,move,q,aim){
    const cast=move==='Crossfire',f=cast?q*69:0
    group.visible=!!scene&&(move==='Charge'||cast&&f>5&&f<55)
    if(!group.visible)return
    const heat=cast?fade(f,5,20)*(1-fade(f,37,44)):Math.sin(q*Math.PI)
    const travel=cast?fade(f,19,25)+.55*fade(f,25,29):0
    if(aim){target.copy(aim);target.y+=1.08;root.worldToLocal(target)}
    else target.set(0,1.12,5.72)
    const burst=fade(f,29,51)
    for(const [i,{name,pearl,core,flame,ring}] of jets.entries()){
      const mouth=scene.getObjectByName(name)
      if(!mouth)continue
      mouth.getWorldPosition(pearl.position);root.worldToLocal(pearl.position)
      pearl.material.uniforms.size.value=.61*heat
      pearl.material.uniforms.flare.value=.8*heat
      ray.subVectors(target,pearl.position)
      const length=ray.length()*travel
      core.visible=flame.visible=length>.001&&heat>0
      core.position.copy(pearl.position);flame.position.copy(pearl.position)
      core.quaternion.setFromUnitVectors(up,ray.normalize())
      flame.quaternion.copy(core.quaternion);flame.rotateY(f*(i?.6:-.6))
      core.scale.set(heat,length,heat);flame.scale.copy(core.scale)
      core.material.opacity=heat;flame.material.uniforms.frame.value=f
      ring.visible=burst>0
      ring.position.set(target.x,.09+.14*i,target.z)
      ring.scale.setScalar(.22+burst*(i?2.21:3.08));ring.material.opacity=1-burst
    }
    const dt=Math.max(0,f-29)/30
    flash.visible=f>=25&&f<39
    flash.position.copy(target)
    flash.material.uniforms.size.value=f<29?.33+.072*(f-25):1.57*(1-fade(f,30,39))
    flash.material.uniforms.flare.value=f<29?.4:2.6*(1-fade(f,29,37))
    sparks.visible=f>=29
    if(sparks.visible){
      for(let j=0;j<sparks.count;j++){
        const a=j*2.4,r=dt*(2+j%6*.76),h=dt*(1+j%7-10*dt)
        shard.position.copy(target);shard.position.x+=Math.sin(a)*r;shard.position.z+=Math.cos(a)*r;shard.position.y+=h
        shard.rotation.set(.22+j*.36,a,dt*5+j)
        shard.scale.set(.045,.16+j%4*.07,.05);shard.updateMatrix()
        sparks.setMatrixAt(j,shard.matrix)
      }
      sparks.instanceMatrix.needsUpdate=true;sparks.material.opacity=1-fade(f,36,55)
    }
  }
  return {sample,release(){
    group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
    sparks.dispose();group.removeFromParent()
  }}
}

function silhouette(){
  const hull=[ellipsoid(0,1.4,0,1,1,1.6)]
  for(const d of [-1,1]){
    const h=d>0?2.85:3.78
    hull.push(tube([[0,1.65,.5],[d,h-.6,.9],[d,h,1.57]],.35),
      ellipsoid(d,h,1.8,.41,.42,.78),tube([[d,h,1.64],[d*1.35,h+.64,.91]],.12),
      ellipsoid(d,1,.98,.42,1,.52),ellipsoid(d,.88,-.95,.42,.9,.59),
      ellipsoid(d*2.42,2.5,-.63,2.1,.99,.28))
  }
  const proxy=new T.Mesh(join(hull),new T.MeshStandardMaterial({color:0x254559,emissive:0x0b1a28}))
  proxy.layers.enable(2)
  return proxy
}

export function rimepyre(root,read,coat,pulse,ash,temper){
  const proxy=silhouette(),fx=crossfire(root),glow=[]
  const eyes=['FrostHead','AshHead'].map(name=>({name,rest:new T.Quaternion()}))
  const mark=new T.Vector3(),pivot=new T.Vector3()
  const soles=['Paw_L','Paw_R','Heel_L','Heel_R','Tail10'].map(name=>{
    const shadow=contact()
    root.add(shadow)
    return {name,shadow}
  })
  root.add(proxy)
  let hurt=-10,prior=0,rising=false,wasLow=0
  const skin=characterModel('raid_rimepyre',root,on=>{
    proxy.visible=!on
    if(!on)glow.length=0
    for(const foot of soles)foot.joint=on?skin.scene.getObjectByName(foot.name):null
    for(const eye of eyes){eye.joint=on?skin.scene.getObjectByName(eye.name):null;eye.tracking=false}
  },mat=>{
    coat(mat)
    if(['Hoarfrost','Ember','Moon'].includes(mat.name))glow.push(mat)
  },read)
  skin.start()
  function pose(t,prep=0,lunge=0,hit=0,dead=0,stun=0,dissolve=0,move='',beat,aim,stage=0,low=0,shatter,frame,q=null){
    if(hit>prior)hurt=t
    prior=hit
    if(low!==wasLow)rising=low<wasLow
    wasLow=low
    if(dead){move='Fall';q=Math.min(1,dead*1.23)}
    else if(low&&!move){move='Recover';q=(rising?70-31*low:17*low)/70}
    else if(!move&&t-hurt<.6){move='Hurt';q=(t-hurt)/.6}
    const energy=move==='Crossfire'?fade(q,.08,.32)*(1-fade(q,.52,.77)):move==='Charge'?Math.sin(q*Math.PI):0
    pulse.value=hit*hit
    ash.value=Math.max(dissolve,fade(dead,.69,1))
    temper.value=(stage>=2?.19:0)+energy*.33
    for(const mat of glow)mat.emissiveIntensity=(1.1+.18*Math.sin(t*4)+energy*4.6)*(1-dead)
    if(proxy.visible)proxy.rotation.x=.1*prep-.15*lunge+.35*dead
    // Undo additive tracking before sampling, even on two identical paused frames.
    for(const eye of eyes)if(eye.tracking){eye.joint.quaternion.copy(eye.rest);eye.tracking=false}
    skin.sample(move||'Idle',t,q===null?null:Math.min(.99999,q))
    if(!move&&aim&&skin.scene){
      root.worldToLocal(mark.copy(aim))
      for(const [i,eye] of eyes.entries()){
        const {joint,rest}=eye
        joint.getWorldPosition(pivot);root.worldToLocal(pivot)
        const sign=i?-1:1,focus=.63+sign*.24*Math.sin(t*3.14)
        const z=Math.max(.15,mark.z-pivot.z),yaw=Math.atan2(mark.x-pivot.x,z)
        const pitch=Math.atan2(pivot.y-mark.y-(i?.63:1.46),z)
        rest.copy(joint.quaternion);eye.tracking=true
        joint.rotateY(T.MathUtils.clamp(yaw-sign*.36,-.27,.27)*focus)
        joint.rotateX(T.MathUtils.clamp(pitch-.21,-.23,.27)*focus)
      }
    }
    for(const {joint,shadow,name} of soles){
      shadow.visible=!!joint&&dead<.74&&root.position.y<.6
      if(!shadow.visible)continue
      joint.getWorldPosition(shadow.position);root.worldToLocal(shadow.position)
      const size=1.97*(1-fade(shadow.position.y+root.position.y,.22,.79))
      shadow.scale.set(size,size*1.19,1)
      shadow.position.z+=name==='Tail10'?0:.18
      shadow.position.y=(.026-root.position.y)/root.scale.y
    }
    fx.sample(skin.scene,move,q,aim)
  }
  return {root,pose,score,height:4.91,lordScale:1.22,shade:1.57,energy:0x79deff,
    windup:'Charge',setback:2.85,surface:2.33,
    eyes:point=>root.localToWorld(point.set(0,3.21,1.84)),
    style:{key:'rimepyre',heavy:true,ranged:false},get filmSkin(){return skin},refreshSkin:skin.refresh,
    release(){
      skin.stop();fx.release()
      for(const {shadow} of soles){shadow.geometry.dispose();shadow.material.dispose()}
      proxy.geometry.dispose();proxy.material.dispose()
      root.removeFromParent()
    }}
}
