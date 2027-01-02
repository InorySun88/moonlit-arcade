import * as T from './vendor/three.js'
import {armory} from './armory.js'
import {V,clamp,fade,lerp,random,PI,tau,sin,cos} from './geometry.js'
import D from './burial-motion.js'
import {burialClock} from './shadow-clock.js'

// Only the body and bones are shared with the playable model. Never take
// the equipped weapons, the first-person overlays or the driver's pose.
function copyRig(source){
  const root=new T.Group(),bones=new Map()
  function copyBone(node){
    const b=node.clone(false)
    if(b.isBone)bones.set(b.name,b)
    if(!/^(Left|Right)Weapon$/.test(node.name))for(const c of node.children)b.add(copyBone(c))
    return b
  }
  const rig=copyBone(source.getObjectByName('YinlingRig'))
  rig.position.set(0,0,0);rig.quaternion.identity()
  root.add(rig)
  let skeleton
  for(const node of source.children){
    if(!node.isSkinnedMesh||node.userData.firstPersonOnly)continue
    const mesh=node.clone(false),original=node.skeleton
    skeleton??=new T.Skeleton(original.bones.map(b=>bones.get(b.name)),original.boneInverses)
    mesh.bind(skeleton,node.bindMatrix)
    mesh.material=node.material.clone()
    mesh.layers.set(0);mesh.layers.enable(2)
    mesh.visible=true
    mesh.morphTargetInfluences?.fill(0)
    root.add(mesh)
  }
  skeleton.pose()
  return root
}

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const floats=s=>new Float32Array(bytes(s).buffer)
const cameras=floats(D.camera), face=floats(D.expression), alpha=floats(D.alpha), throwPath=floats(D.blades)
const sample=(row,stride,k,f)=>lerp(row[Math.floor(f)*stride+k],row[Math.ceil(f)*stride+k],f%1)
const readVec=(out,row,stride,k,f)=>out.set(sample(row,stride,k,f),sample(row,stride,k+1,f),sample(row,stride,k+2,f))
const q2=new T.Quaternion()
const readQuat=(out,row,stride,k,f)=>out.fromArray(row,Math.floor(f)*stride+k).slerp(q2.fromArray(row,Math.ceil(f)*stride+k),f%1).normalize()
const rose=[1,.145,.275], ice=[.16,.77,1], gold=[1,.65,.25]
// Raw authoring sampler: without a performance score, frame N is the original
// source frame N. Battle staging supplies explicit clocks for every earned image.
const authoredFrame=f=>f
export function createBurial(source,display=()=>{},capacity=1,contacts=[],clocks=[],shotFrame=authoredFrame){
  const scene=new T.Group(),cam=new T.PerspectiveCamera(38,16/9,.012,120)
  scene.name='银绫 · 蝶葬'
  let effects=true,free=false,yaw=0,tilt=0,range=1
  const seed=random(6504), pulse=(f,c,d)=>Math.exp(-(((f-c)/d)**2))
  const sheen={value:0}
  function echo(shader){
    display(shader)
    shader.uniforms.sheen=sheen
    shader.fragmentShader='uniform float sheen;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=1.-abs(dot(normalize(vViewPosition),normal));
      float value=dot(outgoingLight,vec3(.26,.61,.13));
      outgoingLight=mix(outgoingLight,vec3(.045,.20,.58)*value+vec3(.012,.045,.13),.72)
                   +vec3(.10,.60,1.)*(.08+.68*pow(rim,2.1)+sheen);
      #include <opaque_fragment>`)
  }
  function portrait(shader){
    display(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.4);
      outgoingLight+=vec3(.135,.186,.26)*rim;
      #include <opaque_fragment>`)
  }
  const standard=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
  const basis=V(),spin=new T.Quaternion()
  const [lead,twin]=[D.lead,D.twin].map(track=>track.map(floats))
  const [floatsMain,,leadTrace]=lead,echoTrace=twin[2]
  function actor(root,isTwin){
    root.scale.setScalar(1/D.scale)
    scene.add(root)
    const nodes=D.names.map(key=>root.getObjectByName(key))
    if(nodes.some(n=>!n))throw Error('骨骼绑定不完整')
    const head=root.getObjectByName('Head'), hips=root.getObjectByName('Hips')
    const eyes=[],mats=new Set()
    root.traverse(o=>{
      if(!o.isMesh)return
      o.frustumCulled=false
      if(o.morphTargetDictionary)eyes.push(o)
      if(o.name==='Silver')o.material.color.multiply(new T.Color(.79,1,1.08))
      if(isTwin){
        o.material.transparent=true
        o.material.onBeforeCompile=echo
        mats.add(o.material)
      }else o.material.onBeforeCompile=portrait
    })
    const sockets=['LeftWeapon','RightWeapon'].map(n=>root.getObjectByName(n))
    const grips=[new T.Group(),new T.Group()]
    const steel=standard(isTwin?0x37cbff:0xd6e5ff,.56,.22)
    const fire=new T.MeshBasicMaterial({color:isTwin?0x64e8ff:0xffb69c})
    armory(grips[1],grips[0],scene,{steel,fire,wrap:standard(0x32122a,.24,.47),gold:standard(isTwin?0x5de4ff:0xfab965,.54,.31)}).select('daggers',isTwin?0x6addff:0xff735b)
    for(const grip of grips){
      scene.add(grip)
      grip.children[0].position.set(0,0,0)
      grip.scale.setScalar(.00494)
      grip.traverse(m=>{
        if(!m.isMesh)return
        m.material.onBeforeCompile=display
        if(isTwin){m.material.transparent=true;mats.add(m.material)}
      })
    }
    const center=V(),focus=V()
    function draw(f,weight,[loc,rot]){
      root.visible=weight>.01
      for(const g of grips)g.visible=root.visible
      if(!root.visible&&isTwin)return
      for(const m of mats)m.opacity=weight
      readVec(hips.position,loc,3,0,f).multiplyScalar(D.scale)
      for(let i=0;i<nodes.length;i++)readQuat(nodes[i].quaternion,rot,nodes.length*4,i*4,f)
      const blink=sample(face,3,0,f),strain=sample(face,3,1,f),resolve=sample(face,3,2,f)
      for(const o of eyes){
        const morph=(n,val)=>{const i=o.morphTargetDictionary[n];if(i!==undefined)o.morphTargetInfluences[i]=val}
        morph('Grip',isTwin?1:fade(f,26,29))
        morph('Blink',blink)
        morph('Resolve',.16+.68*resolve+.54*strain)
        morph('Breath',.04+.28*strain+.15*resolve)
        morph('Up',.23+.39*fade(f,235,242))
      }
      root.updateMatrixWorld(true)
      focus.setFromMatrixPosition(head.matrixWorld)
      center.setFromMatrixPosition(hips.matrixWorld)
      for(let i=0;i<2;i++){
        const g=grips[i],slot=sockets[i]
        slot.matrixWorld.decompose(g.position,g.quaternion,basis)
        if(!isTwin&&f<29){
          const k=fade(f,29,27)
          g.position.lerp(readVec(basis,throwPath,16,3*i,f),k)
          g.quaternion.slerp(readQuat(spin,throwPath,16,6+4*i,f),k)
        }
        g.rotateZ(-PI/2)
        if(!isTwin&&effects&&f>100&&f<198)g.visible=sample(throwPath,16,14+i,f)>.18
      }
    }
    return {draw,root,focus,center,grips}
  }
  const heroine=actor(copyRig(source),false)
  const ghosts=Array.from({length:capacity},(_,i)=>{
    const image=actor(copyRig(source),true)
    image.root.name='蝶葬 · 影 '+(i+1)
    image.frameAt=clocks[i]??authoredFrame
    image.tint=[ice,[.47,.58,1],[.57,.4,1],[.1,1,.88],[.84,.56,1]][i]
    return image
  })
  // Opposite sides use the two original paths between the camera cuts.
  const crossing=(i,f)=>i%2&&f>=103&&f<198
  let copies=-1
  // Fan out on either side of the lead, orbit on separate radii, then
  // cross behind her on the finishing dash. Each image samples this path on its own contact clock.
  function formation(n){
    copies=n
    for(const [i,g] of ghosts.entries()){
      g.root.visible=i<n
      for(const h of g.grips)h.visible=i<n
      if(i>=n)continue
      const lane=(i%2?-1:1)*(1+(i>>1)),row=Math.abs(lane)
      const sweep=i===0?0:(i%2?1:-1)*Math.ceil(i/2)*tau/(n+.55)
      const path=g.path??=new Float32Array(301*4),trace=g.trace??=new Float32Array(echoTrace.length)
      for(let f=0;f<=300;f++){
        const spread=n>1?fade(f,29+i,46+i*1.5):0
        const ring=fade(f,99,106)*fade(f,198,191)
        const after=fade(f,233,239)
        const fan=spread*(1-ring),turn=ring*sweep-.13*lane*fan*(1-.7*after)
        const c=cos(turn),s=sin(turn)
        // Pivot around the hips as they split, around the enemy in flight.
        const [hips,,tips]=crossing(i,f)?lead:twin
        const hx=hips[f*3],hz=hips[f*3+2]
        const x=lerp(.73*lane-.61,-.57*lane+.24,after)*fan+(1-ring)*((1-c)*hx-s*hz)
        const z=lerp(.19*(1-row)+(lane<0?.13:0),-.31*(row-1),after)*fan+(1-ring)*((1-c)*hz+s*hx)
        const y=i?ring*(.06+.105*(i%3))*(.7+.3*sin(.23*f+i)):0
        path.set([x,y,z,turn],f*4)
        for(let j=f*18;j<(f+1)*18;j+=3){
          trace[j]=x+c*tips[j]+s*tips[j+2]
          trace[j+1]=y+tips[j+1]
          trace[j+2]=z-s*tips[j]+c*tips[j+2]
        }
      }
      g.blades=new T.CubicInterpolant(timeline,trace,18)
    }
    weave()
  }
  function flash(f){return pulse(f,D.hits[0],1.1)+pulse(f,D.hits[1],1.55)}
  const focus=V(),look=V(),origin=V(0,.74,0)
  function cameraPose(f){
    if(free){
      const target=readVec(look,floatsMain,3,0,f)
      target.y+=.035
      let distance=1.95
      if(f<34){
        const arc=fade(f,34,23)*(.64+.36*fade(f,0,8))
        target.y+=.58*arc
        distance+=1.93*arc
      }
      if(f>=98&&f<199){
        target.set(0,1.32,0)
        distance=6.2
      }
      cam.position.set(sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)).multiplyScalar(distance*range).add(target)
      cam.position.y=Math.max(.06,cam.position.y)
      cam.lookAt(target);cam.fov=39;focus.copy(target)
    }else{
      const t=D.cuts.some(([a])=>Math.ceil(f)===a&&f<a)?Math.floor(f):f
      readVec(cam.position,cameras,7,0,t)
      readQuat(cam.quaternion,cameras,7,3,t)
      cam.fov=40
      focus.copy(heroine.focus)
      if(f<89){
        const body=fade(f,27,40)
        cam.fov=44+2*body-2*fade(f,5,0)
        cam.rotateX(.028*body-.214*fade(f,11,0)-.052*pulse(f,26,2)+.032*pulse(f,65,14)+.068*fade(f,5,0)-.042*pulse(f,5,2))
        cam.position.addScaledVector(basis.set(0,0,1).applyQuaternion(cam.quaternion),.1+.037*body-.035*fade(f,5,0))
        if(f<29)focus.copy(heroine.grips[0].position).lerp(heroine.grips[1].position,.5)
      }else if(f<103){
        cam.fov=35
      }else if(f<198){
        cam.fov=40
        cam.rotateX(.018)
        const wide=pulse(f,151,8)
        cam.position.addScaledVector(basis.set(0,0,1).applyQuaternion(cam.quaternion),.17+.3*wide)
        cam.position.y+=.15+.17*wide
        cam.rotateX(-.019-.025*wide)
        focus.copy(origin)
      }else if(f<232){
        const landing=fade(f,207,201)
        cam.fov=41+3*landing
        cam.position.y+=.54*landing+.23*fade(f,201,199)-.1*pulse(f,202.5,1.55)
        cam.position.z+=.78*landing+.07
        cam.rotateX(-.019+.05*landing)
      }else if(f<237){
        // Keep the approach visible past the boss's haunches.
        const u=fade(f,232,237)
        cam.position.set(-4.05+.46*u,1.09,1.72+.8*u)
        focus.set(0,.81,-1.69+1.41*u)
        cam.fov=47;cam.lookAt(focus);cam.rotateZ(-.11)
      }else{
        cam.fov=43
        cam.position.z+=.142*fade(f,237,241)
        cam.rotateX(.005)
        if(effects&&f>=240&&f<248){
          cam.rotateX(.012*sin(4.3*(f-240))*fade(f,248,240))
          cam.rotateY(.006*cos(5.7*(f-240))*fade(f,248,240))
        }
      }
    }
    if(copies>1){
      const width=Math.ceil((copies-1)/2)
      if(!free){
        const group=fade(f,27,49)*fade(f,104,99)+fade(f,198,211)*fade(f,232,224)
        const offset=width*(group*(f>=89&&f<103?1.38:.87)+.11*fade(f,237,243))
        cam.position.addScaledVector(basis.set(0,0,1).applyQuaternion(cam.quaternion),offset)
        cam.fov+=width*(f>=89&&f<198?2.5:group*2.4)
        cam.position.y=Math.max(.16,cam.position.y)
      }else if(f<98||f>=199){
        cam.position.sub(focus).multiplyScalar(1+.32*width).add(focus)
        cam.position.y=Math.max(.06,cam.position.y)
      }
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  }
  // All streaks use local endpoints. Animation time alone determines the buffers,
  // including on a backwards seek or after changing views.
  const fx=new T.Group()
  scene.add(fx)
  const timeline=Uint16Array.from({length:301},(_,i)=>i)
  const bladePath=new T.CubicInterpolant(timeline,leadTrace,18)
  const lightGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  for(const [name,n] of [['A',3],['B',3],['ink',4],['spec',3]])
    lightGeo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(n*2400),n).setUsage(T.DynamicDrawUsage))
  const lightMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor,
    vertexShader:`
    attribute vec3 A,B,spec;
    attribute vec4 ink;
    varying vec4 tint;
    varying vec2 local;
    varying vec2 info;
    void main(){
      local=position.xy;tint=ink;info=spec.yz;
      vec4 a=modelViewMatrix*vec4(A,1.);
      vec4 b=modelViewMatrix*vec4(B,1.);
      vec4 p=a;
      float width=spec.x*length(modelMatrix[0].xyz);
      if(spec.y<.5){
        vec2 d=b.xy*abs(a.z)-a.xy*abs(b.z);
        vec2 normal=vec2(-d.y,d.x)*inversesqrt(max(.0000000001,dot(d,d)));
        p=mix(a,b,uv.x);
        p.xy+=normal*position.y*width;
      }else{
        p.xy+=position.xy*width;
      }
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`
    varying vec4 tint;
    varying vec2 local,info;
    void main(){
      vec2 p=abs(local);
      float shape=info.x, burn=info.y, core=0., aura=0.;
      if(shape<.5){
        float edge=max(fwidth(local.y),.005);
        float d=p.y;
        float thick=.052+burn*.09;
        float taper=mix(1.,1.-smoothstep(.0,1.,p.x),burn);
        aura=exp(-d*4.6)*taper*.69;
        core=(1.-smoothstep(.0,thick+edge*.58,d))*taper*min(1.,thick*2.5/edge);
      }else{
        float r=length(p);
        aura=exp(-r*4.7)*(1.-smoothstep(.72,1.,r))*.64;
        core=exp(-r*22.);
        if(shape<1.5){
          core+=exp(-p.y*66.)*pow(1.-p.x,3.)+.7*exp(-p.x*85.)*pow(1.-p.y,4.);
        }else if(shape>2.5){
          core=1.-smoothstep(.0,.33,r);
          aura*=1.6;
        }
      }
      vec3 c=tint.rgb*(aura+1.1*core)+vec3(.88,.86,1.)*core*(.58+.42*burn);
      gl_FragColor=vec4(c*tint.a,1.);
    }`
  })
  const streaks=new T.Mesh(lightGeo,lightMat)
  streaks.frustumCulled=false;streaks.renderOrder=12;fx.add(streaks)
  const buffers=lightGeo.attributes
  let count=0
  function ink(a,b,color,width,power,kind=0,taper=0){
    if(power<.005||width<1e-5)return
    const i=count++
    buffers.A.setXYZ(i,a.x,a.y,a.z)
    buffers.B.setXYZ(i,b.x,b.y,b.z)
    buffers.ink.setXYZW(i,...color,power)
    buffers.spec.setXYZ(i,width,kind,taper)
  }
  const star=(v,c,w,k,shape=1)=>ink(v,v,c,w,k,shape)
  const p0=V(),p1=V(),p2=V(),p3=V(),p4=V(),p5=V()
  function trails(f,trace,body,weight,shadow){
    if(!weight)return
    for(let i=0;i<2;i++){
      if(!body.grips[i].visible)continue
      const color=shadow?body.tint:i?rose:gold
      const air=fade(f,30,25),thrust=fade(f,213,228)*fade(f,247,240)
      const turn=Math.max(air,.88*pulse(f,33,7),.63*pulse(f,47,8),.82*pulse(f,83,11),.72*pulse(f,205,6),thrust)
      const N=18,span=1.6+turn*2.7,idx=6*i
      p0.copy(body.grips[i].position)
      p1.set(0,0,.26676).applyQuaternion(body.grips[i].quaternion).add(p0)
      star(p1,color,.073+turn*.048,weight*(.64+turn*.37+.18*sin(.31*f+i)))
      star(p0.lerp(p1,.26),color,.123,weight*(.43+.25*turn),2)
      ink(p0,p1,color,.029,weight*(.22+.2*turn),0,.45)
      if(f<1)continue
      p0.copy(body.grips[i].position)
      for(let n=1;n<=N;n++){
        const past=trace.evaluate(Math.max(0,f-n*span/N))
        p2.fromArray(past,idx);p3.fromArray(past,idx+3)
        const dist=p1.distanceTo(p3)
        if(dist>.187&&f<229)break
        const speed=clamp(dist*N/span*6)
        const gain=weight*((1-(n-1)/N)**1.6)*speed
        ink(p1,p3,color,.022,gain*(.52+turn*.65))
        ink(p4.copy(p0).lerp(p1,.83),p5.copy(p2).lerp(p3,.83),color,.085,gain*.38)
        ink(p4.copy(p0).lerp(p1,.55),p5.copy(p2).lerp(p3,.55),color,.014,gain*.26)
        p1.copy(p3);p0.copy(p2)
      }
    }
  }
  const wireData=D.wires.filter((_,i)=>!(i%2)).map(([birth,x,y,z,,u,v,w])=>{
    const point=V(x,y,z),dir=V(u,v,w).normalize()
    const length=point.length()+1.76
    const end=point.clone().addScaledVector(dir,length)
    if(end.y<.035)end.y=.035
    return {birth,point,end,dir,color:rose}
  })
  function bind(f){
    if(f<110||f>237)return
    const stop=fade(f,234,229)
    for(const [i,{birth,point,end,dir,color}] of wireData.entries()){
      const age=f-birth
      if(age<0)break
      const u=clamp(age/5.5),r=1-(1-u)**2
      const power=(.45+.43*Math.exp(-age*.058)+.12*cos(age*.18+i))*stop
      p0.lerpVectors(point,end,r)
      const begin=p1.copy(point).addScaledVector(dir,-.34)
      ink(begin,p0,color,.048,power*.95)
      ink(begin,p0,color,.14,power*.36)
      const t=(age*.026+i*.71)%1
      p2.lerpVectors(point,p0,t)
      star(p2,color,.149,.72*power)
      star(point,color,.33,power*.77)
      star(p0,color,.38+.32*(1-r),power*(.52+1.65*(1-u)))
      if(age<8){
        ink(p2.copy(p0).addScaledVector(dir,-.56),p3.copy(p0).addScaledVector(dir,.28),color,.088,1.6*stop,0,1)
        star(p0,color,.57,2.2*(1-u),2)
        for(let j=0;j<7;j++){
          const a=(j*1.618+i+.1*age)*tau,z=.04+.022*age
          const offset=V(sin(a),sin(2*a+.3),cos(a)).multiplyScalar(z)
          ink(p2.copy(point).add(offset),p3.copy(point).addScaledVector(offset,1.68),color,.009,1-age/8,0,.72)
        }
      }
      if(age>3){
        const glint=(age*.061+i*.32)%1
        p3.lerpVectors(point,end,glint)
        ink(p4.copy(p3).addScaledVector(dir,-.19),p5.copy(p3).addScaledVector(dir,.19),color,.035,power*.76,0,1)
      }
    }
  }
  const motes=Array.from({length:310},()=>[seed()*tau,1.8+seed()*9.6,seed()*4,.004+seed()**3*.049,seed()])
  function dust(f){
    const t=f/30
    for(const [a,r,y,w,s] of motes){
      p0.set(sin(a+t*.045)*r,(y+t*(.035+s*.18))%4,cos(a+t*.045)*r-2.3+.22*sin(s*15+t*.61))
      if(p0.distanceToSquared(cam.position)<.14)continue
      star(p0,s>.36?gold:ice,w,.21+.61*(.5+.5*cos(a*4+t*(1+2*s)))**3,3)
    }
  }
  const warp=[]
  for(const [at,hide] of D.visible){
    if(warp.some(o=>o.at===at))continue
    const index=hide?at-1:at
    warp.push({at,loc:V().fromArray(floatsMain,index*3)})
  }
  function glints(f){
    for(const {at,loc} of warp){
      const age=f-at
      if(age< -1||age>9)continue
      const k=fade(age,9,0),grow=fade(age,-1,5)
      star(loc,rose,.62+.16*grow,1.35*k)
      for(let j=0;j<15;j++){
        const a=j*2.4+at,r=.07+.26*grow,h=sin(j*11.5+at)
        p0.set(r*sin(a),h*r,r*cos(a)).add(loc)
        p1.copy(p0);p1.y+=h*.26
        ink(p0,p1,j%2?gold:rose,.016,k,0,1)
      }
    }
  }
  // Each echo leaves a single strand along the line from its own blade
  // to the contact. Rebuild only when the selected formation changes.
  const replies=[]
  function weave(){
    replies.length=0
    for(const {frame,shadowIndex,step} of contacts){
      if(shadowIndex>copies)continue
      const i=shadowIndex-1,g=ghosts[i],angle=(step*5+i)*2.39996
      const pin=V(.41*cos(angle),1.02+.63*sin(angle),.32*sin(angle*1.61))
      const point=readVec(V(),g.trace,18,3+6*((step+i)%2),g.frameAt(frame-2))
      const dir=pin.clone().sub(point).normalize()
      const end=pin.clone().addScaledVector(dir,2.9)
      if(end.y<.04)end.copy(pin).addScaledVector(dir,(.04-pin.y)/dir.y)
      replies.push({frame,point,pin,end,dir,color:g.tint,angle,i,step})
    }
  }
  function answers(f){
    if(f<111||f>270)return
    for(const {frame,point,pin,end,dir,color,angle,i,step} of replies){
      const age=f-frame,closing=frame>=240
      if(age< -2||age>(closing?9:234-frame))continue
      const glow=fade(age,-2,0)*fade(age,7,0)
      if(closing){
        // Answer the lead's crosscut with one short double slash per image.
        const side=step%2?-1:1,a=side*(.45+.105*i)
        const length=3.2*fade(age,-2,1)
        p0.set(0,.95+.13*sin(angle),.84)
        p1.set(cos(a),sin(a),.07*side)
        p2.copy(p0).addScaledVector(p1,-length)
        p3.copy(p0).addScaledVector(p1,length)
        ink(p2,p3,color,.084,glow*1.22,0,.82)
        ink(p2,p3,color,.26,glow*.35,0,1)
      }else{
        // Let the travelling tip reach the target on the number's exact frame.
        const light=fade(f,234,229)
        const power=(.64+.11*cos(age*.15+angle))*light*copies**(-.32)
        if(age<0)p0.lerpVectors(point,pin,fade(age,-2,0))
        else p0.lerpVectors(pin,end,fade(age,0,3))
        ink(point,p0,color,.034,power+.57*glow)
        star(p0,color,.18,power+.85*glow)
        if(age>3){
          p2.lerpVectors(point,end,(age*.036+i*.11+step*.26)%1)
          ink(p3.copy(p2).addScaledVector(dir,-.18),p4.copy(p2).addScaledVector(dir,.18),color,.047,power,0,1)
        }
      }
      if(!glow)continue
      star(pin,color,.39,glow*1.44,2)
      for(let j=0;j<5;j++){
        const a=angle+j*2.3999,t=.12+.054*age
        p4.set(cos(a),sin(a),sin(a*3)).multiplyScalar(t)
        ink(p5.copy(pin).addScaledVector(p4,.48),basis.copy(pin).add(p4),color,.016,glow)
      }
    }
  }
  function lights(f,w){
    count=0
    dust(f)
    trails(f,bladePath,heroine,w,false)
    for(let i=0;i<copies;i++)trails(ghosts[i].localFrame,ghosts[i].blades,ghosts[i],ghosts[i].weight,true)
    bind(f);answers(f);glints(f);finish(f)
    lightGeo.instanceCount=count
    for(const name of ['A','B','ink','spec']){
      const at=buffers[name]
      at.clearUpdateRanges();at.addUpdateRange(0,count*at.itemSize);at.needsUpdate=true
    }
  }

  // Two four-petal fans on separate depth planes. The outer fan opens on the second hit.
  const flower=new T.Group()
  fx.add(flower)
  for(let layer=0;layer<2;layer++){
    const fan=new T.Group()
    const mat=new T.ShaderMaterial({
      uniforms:{age:{value:0},layer:{value:layer}},
      side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
      blending:T.CustomBlending,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor,
      vertexShader:`
        uniform float age,layer;
        varying vec2 v;
        void main(){
          v=uv;
          float u=uv.x*2.-1.,t=uv.y;
          float spread=1.-exp(-age*.197);
          float length=(3.63+1.68*layer)*(.06+.94*spread+age*.003);
          float w=pow(max(.0,sin(t*3.14159)),.69)*(.205+.18*t+.027*sin(13.*t));
          float x=u*w+.11*t*t*sin(4.*t+.8*layer+.033*age);
          float y=t-.047*u*u*t;
          float z=t*t*(.3+.2*cos(.043*age+layer))-.22*u*u*w+.018*sin(17.*u+age*.06)*t;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(vec3(x,y,z)*length,1.);
        }`,
      fragmentShader:`
        uniform float age,layer;
        varying vec2 v;
        void main(){
          float u=abs(2.*v.x-1.),r=v.y;
          float edge=min(1.-u,2.2*min(r,1.-r));
          float veins=sin(34.*u+r*7.+layer)*.055+sin(89.*u-r*4.+age*.08)*.026;
          float streak=pow(.5+.5*cos(13.*u+sin(12.*r+.09*age)),5.);
          float rise=1.-smoothstep(.0,1.,r);
          float shimmer=exp(-abs(r-fract(age*.044+u*.017))*43.);
          float fade=(1.-smoothstep(21.+16.*layer,57.,age))*smoothstep(.0,.045,edge);
          float lip=exp(-edge*12.)*.67;
          vec3 color=mix(vec3(.96,.07,.31),vec3(1.,.54,.62),rise);
          color*=.34+.3*rise+veins+.064*streak+.11*shimmer;
          color+=vec3(1.,.34,.48)*(lip+.11*streak+exp(-u*9.)*.3);
          color+=vec3(1.,.85,.74)*exp(-age*.125)*rise;
          gl_FragColor=vec4(color*fade*(.94-.19*layer),1.);
        }`
    })
    const petal=new T.PlaneGeometry(1,1,24,36)
    for(let j=0;j<4;j++){
      const m=new T.Mesh(petal,mat)
      m.frustumCulled=false
      m.rotation.z=j*PI/2
      m.renderOrder=3-layer;fan.add(m)
    }
    fan.position.set(0,1.2,layer?-2:-.5)
    flower.add(fan)
  }
  function blossom(f){
    flower.visible=f>=240&&f<299
    if(!flower.visible)return
    flower.children.forEach((fan,i)=>{
      const age=f-D.hits[i]
      fan.visible=age>=0
      fan.rotation.z=(i?PI/4:0)+.05+(i?-1:1)*.12*sin(age*.057)
      fan.children[0].material.uniforms.age.value=Math.max(0,age)
    })
  }
  const petalShape=new T.PlaneGeometry(1,1,5,7)
  const petals=new T.InstancedMesh(petalShape,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec3 tint;
      varying vec2 st;
      void main(){
        st=uv;tint=instanceColor;
        float x=position.x*2.,t=uv.y;
        float w=.47*pow(max(0.,sin(t*3.14159)),.55)*(.6+.48*t);
        vec3 p=vec3(x*w,t-.49-.105*exp(-x*x*8.)*t*t,.12*x*x+.28*t*t);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying vec2 st;
      void main(){
        vec3 c=mix(tint,vec3(1.,.68,.71),pow(st.y,2.)*.74);
        c+=vec3(.28,.17,.16)*pow(abs(2.*st.x-1.),3.);
        gl_FragColor=vec4(c,.82);
      }`
  }),460)
  petals.frustumCulled=false;petals.renderOrder=9
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage);fx.add(petals)
  const obj=new T.Object3D()
  const drift=Array.from({length:460},(_,i)=>{
    const tone=seed()
    petals.setColorAt(i,new T.Color().setRGB(.64+.36*tone,.025+.24*tone,.17+.18*tone))
    return [seed()*tau,seed(),seed(),seed(),seed(),seed()]
  })
  function falling(f){
    const t=f/30
    petals.count=f>=240?460:96
    for(let i=0;i<petals.count;i++){
      const [a,r,h,s,b,v]=drift[i]
      let size
      if(i<96){
        const radius=2+6*r
        obj.position.set(cos(a+.11*t)*radius+.35*sin(t+v*4),.05+(4*h+12-t*(.37+.29*s))%4,sin(a+.11*t)*radius-2)
        size=.013+.048*b
      }else{
        const age=clamp((f-240-v*6)/30,0,2)
        const dist=(1-Math.exp(-age*2.25))*(1.1+6.7*r)
        const turn=a+age*(.23+s*.64)
        obj.position.set(cos(turn)*dist,.88+(h*.86+.07)*dist-age*age*1.31,sin(turn)*dist-1.25+age*1.84)
        size=(.033+.136*b)*fade(age,0,.13)*fade(obj.position.y,-.1,.15)
      }
      const gap=obj.position.distanceTo(cam.position)
      size*=fade(gap,.38,1.28)
      obj.rotation.set(4*b+(s*2+.87)*t,7*s+t*(1+v*3),a+t*(1.5+r))
      obj.scale.setScalar(size);obj.updateMatrix()
      petals.setMatrixAt(i,obj.matrix)
    }
    petals.instanceMatrix.needsUpdate=true
  }
  const rays=Array.from({length:128},()=>[seed()*tau,.56+seed()*.92,seed(),seed(),seed()])
  function finish(f){
    if(f<216)return
    const charge=fade(f,216,229)*fade(f,237,230)
    if(charge){
      for(let i=0;i<62;i++){
        const [a,r,v,s,h]=rays[i],p=(s+f*.081)%1
        const d=(.38+r*.55)*(1.1-p*.65)
        p0.set(cos(a)*d,.37+sin(a)*d,-7.8-2.2*(1-p))
        p1.copy(p0).addScaledVector(basis.set(-p0.x,.38-p0.y,1),.7*p)
        ink(p0,p1,i%3||!copies?rose:ice,.012+h*.023,.68*charge*sin(p*PI),0,1)
      }
      star(p0.set(0,.38,-8.44),rose,1.86,charge*1.25)
    }
    if(f>=230&&f<264){
      const flash1=pulse(f,232,1.22)
      star(p0.set(0,1.2,.45),gold,3.8,flash1*1.45)
      for(let n=0;n<2;n++){
        const side=n?-1:1,k=n?2:0
        const tint=n?gold:rose
        const t=f-235-k
        const opacity=fade(t,-1,1)*fade(t,24,5)
        if(!opacity)continue
        const len=1.3+4.2*fade(t,0,5)
        const center=p4.set(0,.71,1.4+side*.82)
        const dir=p5.set(side*.89,.47,-.1*side)
        p0.copy(center).addScaledVector(dir,-len)
        p1.copy(center).addScaledVector(dir,len)
        ink(p0,p1,tint,.43,1.58*opacity,0,1)
        ink(p0,p1,gold,.08,1.89*opacity,0,1)
        for(let j=0;j<6;j++){
          const offset=p2.set(0,(.09+j*.034)*(j%2?-1:1),.05*j)
          ink(p3.copy(p0).add(offset),basis.copy(p1).add(offset),tint,.013+j*.007,opacity*.67,0,1)
        }
      }
    }
    if(f<240)return
    const age=(f-240)/30
    for(let i=0;i<rays.length;i++){
      const [a,r,h,s,v]=rays[i]
      const t=clamp((age-.155*s)/(.46+v*.99))
      if(!t||t>=1)continue
      const d=(1-(1-t)**2)*5*r
      const dir=p2.set(cos(a),sin(a),h*.82)
      p0.set(0,1,0).addScaledVector(dir,d)
      p1.copy(p0).addScaledVector(dir,-(1-t)*(.08+v*.88))
      ink(p0,p1,i%4||!copies?gold:ice,.014+s*.024,(1-t)*.82,0,.94)
      if(i%3===0)star(p0,gold,.093,.79*(1-t),3)
    }
    const fadeOut=fade(f,290,246)
    star(p0.set(0,1,0),rose,4.1,1.58*fadeOut,2)
    star(p0,copies?ice:gold,3.5,.68*fadeOut)
  }
  const feet=Array.from({length:2*(capacity+1)},()=>V())
  function draw(frame,view={}){
    const f=clamp(frame,0,300)
    ;({free=false,yaw=.32,tilt=.1,range=1,effects=true}=view)
    // Sample in the shot's local space. Put both bodies and the trails on
    // the selected foe's mark together, after reading the hand sockets.
    scene.matrixWorld.identity()
    const mainWeight=Number(!effects||!D.visible.findLast(([n])=>n<=f)?.[1])
    const n=clamp(view.copies??capacity,0,capacity)
    if(copies!==n)formation(n)
    const opacity=.87-.048*(n-1),echoWeight=n?sample(alpha,1,0,f)*opacity:0
    sheen.value=.06*(1-echoWeight)
    heroine.draw(f,mainWeight,lead)
    for(let i=0;i<n;i++){
      const g=ghosts[i]
      const local=g.localFrame=g.frameAt(f)
      readVec(g.root.position,g.path,4,0,local)
      g.root.rotation.y=sample(g.path,4,3,local)
      const other=crossing(i,local)
      g.weight=(other?Number(!effects||!D.visible.findLast(([n])=>n<=local)?.[1]):sample(alpha,1,0,local))*opacity
      g.draw(local,g.weight,other?lead:twin)
    }
    cameraPose(shotFrame(f))
    for(let i=0;i<2*(n+1);i++)readVec(feet[i],i<2?leadTrace:ghosts[(i>>1)-1].trace,18,12+i%2*3,i<2?f:ghosts[(i>>1)-1].localFrame)
    fx.visible=effects
    if(effects){lights(f,mainWeight);blossom(f);falling(f)}
    scene.updateMatrixWorld(true)
    return {mainWeight,echoWeight}
  }
  function dispose(){
    scene.removeFromParent()
    const used=new Set()
    scene.traverse(o=>{
      if(!o.isMesh)return
      used.add(o.material)
      used.add(o.isSkinnedMesh?o.skeleton:o.geometry)
      if(o.isInstancedMesh)used.add(o)
    })
    for(const item of used)item.dispose()
  }
  return {root:scene,heroine,ghosts,cam,focus,feet,flash,draw,dispose}
}

// The arena, opponent, feedback and combat clock still belong to the duel.
// Frame the target without writing through to its home, scale or combat pose.
export function createBattleBurial(rig,clip){
  const capacity=clip.sync?.length||0
  const contacts=(clip.impacts||[]).filter(h=>h.shadowIndex).map(h=>({frame:Math.round(h.at*30),shadowIndex:h.shadowIndex,step:h.step,sourceFrame:h.sourceFrame}))
  const clocks=Array.from({length:capacity},(_,i)=>burialClock(i,contacts))
  // A low-render-rate tick can deliver frame 197 after the original close-up
  // starts at 198, putting the struck actor behind the lens on that exact
  // tick. Keep the preceding genuine view for the end of a contact cluster;
  // only the cut moves, never the body, contact, numbers or next action.
  const holds=[]
  for(const [cut] of D.cuts){
    const last=contacts.reduce((prev,h)=>h.frame<cut?Math.max(prev,h.frame):prev,-Infinity)
    if(last>=cut-5)holds.push([cut,last+8])
  }
  const shotFrame=f=>{
    for(const [cut,end] of holds)if(f>=cut&&f<end)return cut-1
    return f
  }
  return createBurial(rig,undefined,capacity,contacts,clocks,shotFrame)
}
export function stageBurial(scene,rig,foe,x,court,clip){
  const shot=createBattleBurial(rig,clip),{root,cam,focus}=shot
  const mark=new T.Group(),size=court?.94:.56
  root.rotation.y=PI
  root.scale.setScalar(size)
  root.position.set(x,.006,court?0:.32)
  // The cut borrows these scene nodes. Wave replacement may release either
  // one before the shot ends; never reattach an object we no longer own.
  function restore(){
    while(mark.children.length)scene.add(mark.children[0])
  }
  function frame(a){
    if(!a||a.root.parent!==scene||a.shadow.parent!==scene)return
    restore()
    const height=a.lordScale?1.92:1.24
    const scale=height*size/(a.height*a.root.scale.y)
    mark.scale.setScalar(scale)
    mark.position.copy(root.position).addScaledVector(a.home,-scale)
    mark.position.z-=size*(a.lordScale?.28:0)
    mark.add(a.root,a.shadow)
    mark.updateMatrixWorld(true)
  }
  scene.add(root,mark)
  frame(foe)
  return {
    mark,frame,
    draw(age,camera,motion){
      shot.draw(age*30)
      if(!motion){
        cam.position.set(-5.2,3.4,-1.4)
        focus.set(0,1,-1.25)
        cam.lookAt(focus);cam.fov=80
      }
      camera.position.copy(cam.position).applyMatrix4(root.matrixWorld)
      camera.quaternion.copy(root.quaternion).multiply(cam.quaternion)
      const widen=clamp(cam.aspect/camera.aspect,1,1.6)
      camera.fov=360/PI*Math.atan(Math.tan(cam.fov*PI/360)*widen)
      return size*cam.position.distanceTo(focus)
    },
    dispose(){
      restore()
      mark.removeFromParent()
      shot.dispose()
    }
  }
}
