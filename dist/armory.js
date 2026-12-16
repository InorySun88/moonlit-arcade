import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,clamp,grid,ellipsoid,tube,join} from './geometry.js'

const sides=[-1,1],forward=V(0,0,1)
// Draw a tapered streak on the actual parabolic flight path, even when a
// fast projectile is only on screen for two or three frames.
export function flightTrail(parent){
  const uniforms={from:{value:V()},to:{value:V()},bend:{value:new T.Vector2()},
    tint:{value:new T.Color()},travel:{value:0}}
  const mesh=new T.Mesh(grid(1,24,()=>[0,0,0]),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,uniforms,
    vertexShader:`varying vec2 st;uniform vec3 from,to;uniform vec2 bend;uniform float travel;
      void main(){
        st=uv;
        float t=max(0.,travel-uv.y*.74),angle=3.141593*t;
        vec3 p=mix(from,to,t),v=to-from;
        p.xy+=bend*vec2(sin(angle),4.*t*(1.-t));
        v.xy+=bend*vec2(3.141593*cos(angle),4.-8.*t);
        vec4 pos=modelViewMatrix*vec4(p,1.);
        vec2 d=(modelViewMatrix*vec4(v,0.)).xy;
        pos.xy+=vec2(d.y,-d.x)/max(.001,length(d))*(uv.x-.5)*.31*(1.-uv.y);
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`varying vec2 st;uniform vec3 tint;
      void main(){
        float x=abs(st.x-.5),edge=exp(-50.*abs(x-.23));
        vec3 c=tint*(2.3*exp(-9.*x)+.83*edge)+vec3(4.*exp(-56.*x));
        gl_FragColor=vec4(c,(1.-st.y)*smoothstep(0.,.09,st.y));
      }`
  }))
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6
  parent.add(mesh)
  return mesh
}
// All grips share the character's centimetre scale. Only the held family is built.
export function armory(grip,offhand,scene,{gold,wrap,steel,fire}){
  const enamel=new T.MeshStandardMaterial({color:0x241330,roughness:.29,metalness:.52,side:T.DoubleSide})
  const light=new T.MeshBasicMaterial({color:0x9cdeff,side:T.DoubleSide})
  const accents=new T.MeshStandardMaterial({color:0x9a2243,roughness:.32,metalness:.46,emissive:0x470926})
  const sets=new Map(),parts=new Map(),tmp=V(),dir=V(),a=V(),b=V()
  const origin=V(),velocity=V(),point=V()
  const second={start:V(),end:V()}
  let active
  function part(m,g){
    if(!parts.has(m))parts.set(m,[])
    parts.get(m).push(g)
  }
  function group(parent){
    const obj=new T.Group()
    for(const [m,list] of parts){
      const mesh=new T.Mesh(join(list),m)
      mesh.layers.enable(2);obj.add(mesh)
    }
    parts.clear();parent.add(obj)
    return obj
  }
  function gem(m,x,y,z,w,h,d){
    part(m,new T.OctahedronGeometry(1).scale(w,h,d).translate(x,y,z))
  }
  function rod(m,r,z,end,r2=r){
    part(m,new T.CylinderGeometry(r2,r,end-z,12).rotateX(PI*.5).translate(0,0,(z+end)*.5))
  }
  function ring(m,r,w,z){
    part(m,new T.TorusGeometry(r,w,6,32).translate(0,0,z))
  }
  function haft(low,high,r=1.39){
    rod(wrap,r,low,high)
    for(let z=low;z<high-2;z+=4.3)part(gold,new T.TorusGeometry(r,.14,4,14).rotateX(.424).translate(0,0,z+1))
    for(const z of [low,high])rod(gold,r*1.43,z-1,z+1)
    gem(gold,0,0,low-4,r*1.57,r*1.57,5)
  }
  function edge(z,l,w,fork=false){
    // Bevels and narrow inlaid cutting edges remain readable edge-on.
    for(const s of sides){
      const path=[0,.11,.28,.74,.95,1].map((v,i)=>[0,s*w*(fork?[.32,.94,1,.31,.14,0]:[.49,1,.76,.72,.22,0])[i],z+l*v])
      for(let j=1;j<path.length;j++){
        const p=path[j-1],q=path[j]
        for(const k of sides)part(steel,grid(2,1,(u,v)=>{
          const y=p[1]+(q[1]-p[1])*v
          return [k*w*.26*(1-u)*Math.min(1,Math.abs(y)/w*2),u*y,p[2]+(q[2]-p[2])*v]
        },false,s===k))
      }
      part(fire,tube(path,.32,5,20))
      part(light,tube(path.map(([x,y,d])=>[x,y*.883,d]),.48,6,22))
      gem(enamel,s*w*.221,0,z+l*.33,w*.083,w*.23,l*.313)
      gem(light,s*w*.304,0,z+l*.285,w*.053,w*.11,l*.24)
    }
  }
  function wings(z,r){
    for(const s of sides){
      part(gold,tube([[0,0,z],[0,s*.38*r,z-2],[0,s*.72*r,z+2],[0,s*r,z+7]],r*.076,8))
      gem(gold,0,s*.93*r,z+7,1.28,1.77,4.89)
      for(const k of sides)part(accents,ellipsoid(k*1.85,s*1.91,z,1.49,2.12,2.86))
    }
  }
  function make(family){
    const pack={family,near:6,far:46}
    if(family==='daggers'){
      haft(-9,6,1.16);wings(6,8.4);edge(7,47,5.13,true)
      ring(gold,2.48,.47,-11);gem(light,0,0,-13,1.28,1.28,4)
      pack.far=54
    }else if(family==='greatsword'){
      haft(-25,8,1.69);wings(9,21.6);edge(10,133,10.84)
      for(const s of sides){
        part(gold,tube([[0,0,9],[s*3,0,19],[s*3.3,0,38],[s*2.5,0,48]],1.19))
        gem(gold,s*3.8,0,26,1.57,5.23,12)
        gem(accents,s*4.9,0,26,1.42,3.1,7.3)
      }
      pack.far=143
    }else if(family==='hammer'){
      haft(-32,82,1.69)
      rod(gold,3.43,63,70,6.3);rod(steel,6.1,70,92)
      for(const s of sides){
        for(const [m,x,r,h] of [[enamel,9,14,18],[gold,15,14.92,2],[accents,19,15.47,5],[gold,22,16,1.5],[light,23,15.7,1.26],[steel,25.5,16.33,4.63]]){
          part(m,new T.CylinderGeometry(r,r,h,8).rotateY(PI/8).translate(0,s*x,82))
        }
        for(const [m,r] of [[gold,13.8],[enamel,11.9],[light,7.8]]){
          part(m,new T.TorusGeometry(r,.78,6,8).rotateZ(PI/8).rotateX(PI/2).translate(0,s*27.82,82))
        }
        gem(enamel,0,s*27.94,82,8.1,1.14,8.1)
        gem(light,0,s*28.78,82,5.84,1.16,5.84)
        gem(gold,s*13,0,82,3.88,12.5,12.5)
        gem(light,s*16,0,82,2.13,8.7,8.7)
        gem(accents,s*18,0,82,1.73,5.7,5.7)
      }
      gem(gold,0,0,98,5.61,6.3,7.68);pack.near=60;pack.far=99
    }else if(family==='spear'){
      haft(-58,33);rod(steel,1.48,33,114,1.38)
      for(const z of [42,45,76,94,97,100])rod(gold,1.83,z,z+1.7)
      for(const s of sides)part(light,tube([[s*1.41,0,52],[s*1.41,0,106]],.33,6))
      wings(110,10.42);edge(110,51,6.12,true)
      for(const s of sides)part(accents,tube([[0,0,104],[1,s*5,97],[3,s*7,86],[2,s*6,75]],1.2,6))
      pack.near=85;pack.far=161
    }else if(family==='bow'){
      for(const s of sides){
        const limb=[[0,0,0],[0,13*s,3],[0,34*s,6],[0,52*s,1],[0,70*s,-11],[0,81*s,-8]]
        part(gold,tube(limb,2.21,9,32))
        part(enamel,tube(limb.map(([x,y,z])=>[x,y,z+.48]),2.02,9,32))
        part(light,tube(limb.map(([x,y,z])=>[x,y,z+2.38]),.88,7,24))
        part(gold,tube([[0,20*s,4],[0,32*s,15],[0,44*s,15],[0,57*s,9],[0,51*s,5]],1.23,7))
        gem(gold,0,14*s,4,3,8,4);gem(light,0,79*s,-8,2.9,7.32,3.35)
        for(const k of sides)gem(accents,2*k,14*s,4,2.4,5,2.1)
      }
      part(wrap,new T.CylinderGeometry(1.65,1.65,21,12))
      pack.far=67
    }else if(family==='whip'){
      haft(-10,18);wings(13,6.7)
      rod(gold,2.56,18,22,1.24);pack.far=22
    }else{
      haft(-12,16);wings(16,11.25)
      for(const s of sides)part(gold,tube([[0,0,14],[0,12*s,21],[0,16*s,36],[0,11*s,49]],1.6))
      gem(accents,0,0,18,4,4,6);pack.far=36
    }
    const left=family==='bow'
    pack.main=group(left?offhand:grip)
    pack.main.name='Yinling · '+family
    pack.main.position.set(left?-1.67:1.67,-6.52,1.47)
    pack.items=[pack.main]
    if(family==='daggers'){
      pack.other=pack.main.clone()
      pack.other.position.x=-1.67
      offhand.add(pack.other)
      pack.items.push(pack.other)
    }
    if(family==='bow'){
      pack.strings=sides.map(()=>{
        rod(fire,.192,0,1)
        return group(pack.main)
      })
      rod(light,.617,-66,0);gem(fire,0,0,-3,1.9,2.18,8)
      for(const s of sides)gem(gold,0,s*1.18,-59,.62,1.12,5.4)
      pack.arrow=group(scene);pack.arrow.scale.setScalar(.01)
      pack.arrows=[pack.arrow]
      for(let i=0;i<4;i++){
        const echo=pack.arrow.clone()
        echo.scale.setScalar(.0084)
        scene.add(echo);pack.arrows.push(echo)
      }
      pack.trails=pack.arrows.map(()=>flightTrail(scene))
      pack.items.push(...pack.arrows,...pack.trails)
    }
    if(family==='whip'){
      const geo=grid(7,40,()=>[0,0,0])
      const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tint:{value:light.color}},
        vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec2 st;uniform vec3 tint;void main(){
          float k=abs(fract(st.y*28.)-.5),a=sin(st.x*18.85);
          vec3 spine=vec3(.34,.026,.069)+tint*(.41+.44*a);
          gl_FragColor=vec4(mix(spine,vec3(1.4,.87,.37),smoothstep(.37,.4,k)),1.);
        }`})
      pack.lash=new T.Mesh(geo,mat)
      pack.lash.frustumCulled=false;pack.lash.layers.enable(2);scene.add(pack.lash)
      pack.items.push(pack.lash)
    }
    if(family==='special'){
      for(const r of [11,16.2,21.1])ring(r===16.2?light:gold,r,.74,0)
      for(let i=0;i<12;i++)gem(i%3?gold:fire,18*cos(i*PI/6),18*sin(i*PI/6),0,1,1.36,2)
      pack.astrolabe=group(pack.main);pack.astrolabe.position.z=36
      part(light,ellipsoid(0,0,36,6,6,6))
      part(fire,new T.TorusGeometry(8.2,.49,6,32).rotateX(PI/2).translate(0,0,36))
      group(pack.main)
    }
    return pack
  }
  function select(family,color){
    light.color.set(color).multiplyScalar(2.6)
    if(active?.family===family)return
    if(active)for(const obj of active.items)obj.visible=false
    active=null
    if(family==='katana')return
    if(!sets.has(family))sets.set(family,make(family))
    active=sets.get(family)
    for(const obj of active.items)obj.visible=true
  }
  function pose(t,g,mark,start,end){
    const {family,main,near,far,other,strings,arrow,lash,astrolabe}=active
    main.updateWorldMatrix(true,false)
    start.set(0,0,near).applyMatrix4(main.matrixWorld)
    end.set(0,0,far).applyMatrix4(main.matrixWorld)
    if(other){
      other.updateWorldMatrix(true,false)
      second.start.set(0,0,near).applyMatrix4(other.matrixWorld)
      second.end.set(0,0,far).applyMatrix4(other.matrixWorld)
    }
    if(astrolabe)astrolabe.rotation.set(t*1.31,t*2.62+3*(g?.pull||0),t*2.13)
    if(family==='bow'){
      const flight=g?.flight||0,pull=g?.pull||0
      grip.localToWorld(a.set(1.67,-6.52,1.47))
      main.worldToLocal(a)
      a.z=-17+pull*(Math.min(-22,a.z)+17)
      a.x*=pull;a.y*=pull
      for(const [i,line] of strings.entries()){
        tmp.set(0,81*sides[i],-8)
        dir.subVectors(a,tmp)
        line.position.copy(tmp);line.scale.z=dir.length()
        line.quaternion.setFromUnitVectors(forward,dir.normalize())
      }
      main.localToWorld(a)
      main.getWorldPosition(b)
      const raised=g?.raised,fan=g?.move==='fan'||g?.move==='rain',burst=g?.ultimate
      const n=burst?5:fan?3:1
      const draw=!!g&&(flight>0||pull>.064)&&!(g.eyeView&&flight===0)
      // Capture the release once so the arrow doesn't follow the recoiling wrist.
      if(!flight||!active.flying||flight<active.flying){
        dir.subVectors(b,a).normalize()
        origin.copy(b).addScaledVector(dir,.114)
      }
      active.flying=flight
      for(const [i,shot] of active.arrows.entries()){
        const trail=active.trails[i]
        shot.visible=draw&&i<n
        trail.visible=shot.visible&&flight>0
        if(!shot.visible)continue
        const side=i?(i%2?1:-1)*Math.ceil(i*.5):0
        if(!flight){
          dir.subVectors(b,a).normalize()
          dir.x+=side*.107;dir.y+=side*.059
          shot.position.copy(a).addScaledVector(dir,i?.56:.66)
        }else{
          const destination=g.marks?.length?g.marks[i%g.marks.length]:mark
          const lift=raised?1.42+.161*side:.114
          const curve=(burst?.664:.511)*side
          const u=trail.material.uniforms
          u.travel.value=flight;u.bend.value.set(curve,lift)
          u.from.value.copy(origin);u.to.value.copy(destination);u.tint.value.copy(light.color).multiplyScalar(.53)
          point.lerpVectors(origin,destination,flight)
          point.x+=curve*sin(PI*flight)
          point.y+=lift*4*flight*(1-flight)
          velocity.subVectors(destination,origin)
          velocity.y+=4*lift*(1-2*flight)
          velocity.x+=curve*PI*cos(PI*flight)
          dir.copy(velocity)
          shot.position.copy(point)
        }
        shot.quaternion.setFromUnitVectors(forward,dir.normalize())
      }
      start.copy(b);end.copy(arrow.position)
    }
    if(lash){
      // Advance the wave from grip to tip. At contact the last link lands on the target.
      const attr=lash.geometry.attributes.position,reach=g?.reach||0
      dir.subVectors(end,start).normalize()
      a.copy(end)
      const sweep=g?.move==='sweep'||g?.move==='spin'||g?.move==='wheel'
      const turn=t*3.8+(g?.x||0)*2.63
      const w=g?.weight||0
      for(let i=0;i<=40;i++){
        const u=i/40,k=sin(PI*u),wave=sin(4.75*u-turn)
        b.copy(a).addScaledVector(dir,1.89*u)
        b.y-=u*u*1.36
        b.x+=(.35+.71*w)*wave*u
        b.z+=k*.48*cos(turn-u*3.8)
        const coil=1-w
        b.lerp(tmp.set(a.x+.36*sin(tau*u),a.y-1.75*u+.73*u*u+.166*sin(u*tau),a.z+.31*sin(2*PI*u)-.27*u),coil)
        b.lerp(tmp.lerpVectors(a,mark,u),reach)
        const loop=reach*k*(g?.ultimate?.58:.198)
        b.x+=loop*sin(tau*u+turn);b.y+=loop*cos(tau*u+turn)
        b.y=Math.max(.039,b.y)+(sweep?.06:.61)*k*w*(1-reach)
        const r=(.017-.008*u)*(1+.22*cos(u*tau*28))
        for(let j=0;j<=7;j++){
          const theta=tau*j/7
          attr.setXYZ(i*8+j,b.x+r*cos(theta),b.y+r*sin(theta),b.z+r*cos(theta+.77))
        }
      }
      attr.needsUpdate=true
      start.copy(a);end.copy(b)
    }
  }
  return {select,pose,second}
}
