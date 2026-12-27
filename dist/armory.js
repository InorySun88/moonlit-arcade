import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,max,min,fade,clamp,grid,ellipsoid,tube,join} from './geometry.js'
import {braid} from './lash.js'

const sides=[-1,1],forward=V(0,0,1)
// Draw a tapered streak on the actual parabolic flight path, even when a
// fast projectile is only on screen for two or three frames.
export function flightTrail(parent){
  const uniforms={from:{value:V()},to:{value:V()},bend:{value:new T.Vector2()},
    tint:{value:new T.Color()},travel:{value:0},reach:{value:.74},size:{value:1},taper:{value:1},glow:{value:1}}
  const mesh=new T.Mesh(grid(1,24,()=>[0,0,0]),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,uniforms,
    vertexShader:`varying vec2 st;uniform vec3 from,to;uniform vec2 bend;uniform float travel,reach,size,taper;
      void main(){
        st=uv;
        float t=clamp(travel-uv.y*reach,0.,1.),angle=3.141593*t;
        vec3 p=mix(from,to,t),v=to-from;
        p.xy+=bend*vec2(sin(angle),4.*t*(1.-t));
        v.xy+=bend*vec2(3.141593*cos(angle),4.-8.*t);
        vec4 pos=modelViewMatrix*vec4(p,1.);
        vec2 d=(modelViewMatrix*vec4(v,0.)).xy;
        pos.xy+=vec2(d.y,-d.x)/max(.001,length(d))*(uv.x-.5)*.31*size*(1.-uv.y*taper);
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float glow,taper;
      void main(){
        float x=abs(st.x-.5),edge=exp(-50.*abs(x-.23));
        vec3 c=tint*(2.3*exp(-9.*x)+.83*edge)+vec3(4.*exp(-56.*x));
        gl_FragColor=vec4(c,(1.-st.y*taper)*smoothstep(0.,.09,st.y)*glow);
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
      for(let i=0;i<15;i++){
        const echo=pack.arrow.clone()
        echo.scale.setScalar(.0084)
        scene.add(echo);pack.arrows.push(echo)
      }
      pack.trails=pack.arrows.map(()=>flightTrail(scene))
      pack.items.push(...pack.arrows,...pack.trails)
    }
    if(family==='whip'){
      pack.lash=braid(scene,light)
      pack.items.push(...pack.lash.items)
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
  // Staged shots. Several arrows may be in the air at once, each on the path its beat wrote for it.
  // from and to are metres from the mark: x across, y up, z beyond it. self: from her own feet instead.
  // dir holds the line of the nock.
  const ahead=V(),target=V(),lead=V(),feet=V()
  function offset(out,[x,y,z],mark){
    return out.set(mark.x-x*ahead.z+z*ahead.x,max(.04,mark.y+y),mark.z+x*ahead.x+z*ahead.z)
  }
  function fly(g,mark){
    const {arrows,trails}=active
    let next=0
    let body=offhand
    while(body.parent&&body.parent!==scene)body=body.parent
    body.getWorldPosition(feet)
    ahead.subVectors(mark,b).setY(0).normalize();lead.copy(dir)
    for(const {m,release,index} of g.shots){
      const {n=1,loft=.114,bend=.5,size=1,spread=.107,wide=0,stay=0,line=0,hang=0,from,to,self,hues}=m.b.arrow||{}
      const flight=release/m.travel,past=release-m.travel
      if(release>=0&&!from)m.origin??=b.clone().addScaledVector(lead,.114)
      for(let i=0;i<n&&next<arrows.length;i++){
        const shaft=arrows[next],trail=trails[next++],u=trail.material.uniforms,side=i?(i%2?1:-1)*Math.ceil(i*.5):0
        const w=(i?.0084:.01)*(1+.5*(size-1))
        shaft.scale.set(w,w,min(w,.0112))
        if(release<0&&!from){
          shaft.visible=g.pull>.064;trail.visible=false
          dir.copy(lead);dir.x+=side*spread*ahead.z;dir.z-=side*spread*ahead.x;dir.y+=side*spread*.4
          shaft.position.copy(a).addScaledVector(dir,i?.56:.66)
          shaft.quaternion.setFromUnitVectors(forward,dir.normalize())
          continue
        }
        const goal=self&&to?feet:!to&&g.marks?.length?g.marks[(i+index)%g.marks.length]:mark
        if(to)offset(target,to,goal)
        else target.copy(goal)
        if(wide&&i){
          // The strays of a volley come down around the mark.
          target.x+=side*wide*ahead.z+.4*wide*sin(i*2.4);target.z+=.55*wide*cos(i*2.4)-side*wide*ahead.x
          if(from)target.y=.1
        }
        if(from){
          offset(origin,from,self?feet:goal)
          // An arrow that waited beside her leaves from there, wherever she goes next.
          if(self&&!to&&release>=0)origin.copy(m.origin??=origin.clone())
          if(wide)origin.addScaledVector(tmp.subVectors(target,goal).setY(0),.7)
        }else origin.copy(m.origin)
        const f=release<0?0:clamp(flight-(wide&&i?.07*(i%3):0)),curve=bend*side
        u.from.value.copy(origin);u.to.value.copy(target);u.bend.value.set(curve*ahead.z,loft)
        u.tint.value.copy(light.color).multiplyScalar(.53)
        if(hues)u.tint.value.set(hues[i%hues.length]).multiplyScalar(1.3)
        u.size.value=line?size*.45:size;u.reach.value=line?1:.74;u.taper.value=line?.2:1
        u.travel.value=line?min(1,f):past>0?f+past/.13*.74:f
        u.glow.value=line&&past>0?1-clamp(past/line):1
        trail.visible=release>=0&&(line?past<line:u.travel.value<1.74)
        shaft.visible=past<stay||past<=0
        if(past>0)shaft.scale.multiplyScalar(1-fade(past,stay*.7,stay))
        else if(hang)shaft.scale.multiplyScalar(fade(release,-hang,.12-hang))
        point.lerpVectors(origin,target,f)
        point.x+=curve*ahead.z*sin(PI*f);point.y+=loft*4*f*(1-f)
        velocity.subVectors(target,origin)
        velocity.x+=curve*ahead.z*PI*cos(PI*f);velocity.y+=4*loft*(1-2*f)
        shaft.position.copy(point);shaft.quaternion.setFromUnitVectors(forward,velocity.normalize())
      }
    }
    for(;next<arrows.length;next++)arrows[next].visible=trails[next].visible=false
  }
  // A twirl turns the weapon about the grip, in the plane of its edge. A throw carries it away from
  // the hand, in metres: x to her left, y up, z towards the mark.
  const away=V(),bearer=new T.Quaternion(),turn=new T.Quaternion(),side=V(1,0,0)
  function loosen(item,held,trick){
    item.position.copy(held)
    if(!trick)return
    item.quaternion.multiply(turn.setFromAxisAngle(side,trick.spin))
    if(trick.choke)item.translateZ(-trick.choke)
    if(!trick.x&&!trick.y&&!trick.z)return
    item.parent.updateWorldMatrix(true,false)
    let body=item.parent
    while(body.parent&&body.parent!==scene)body=body.parent
    away.set(trick.x,trick.y,trick.z).applyQuaternion(body.getWorldQuaternion(bearer))
    away.add(item.parent.localToWorld(tmp.copy(item.position)))
    away.y=Math.max(.05,away.y)
    item.position.copy(item.parent.worldToLocal(away))
  }
  function pose(t,g,mark,start,end,trick,offTrick,flow){
    const {family,main,near,far,other,strings,arrow,lash,astrolabe}=active
    if(trick||offTrick||active.loose){
      active.loose=!!(trick||offTrick)
      for(const item of other?[main,other]:[main]){
        item.quaternion.identity()
        loosen(item,item.userData.held??=item.position.clone(),item===main?trick:offTrick)
      }
    }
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
      if(g?.shots){
        dir.subVectors(b,a).normalize()
        fly(g,mark)
        start.copy(b)
        if(pull>.064)end.copy(b).addScaledVector(dir,.3)
        else main.localToWorld(end.set(0,81,-8))
        return
      }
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
          u.reach.value=.74;u.size.value=u.taper.value=u.glow.value=1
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
    if(lash)lash.bend(t,g,mark,start,end,flow)
  }
  return {select,pose,loosen,second}
}
