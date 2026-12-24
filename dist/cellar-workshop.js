import * as T from './vendor/three.js'
import {PI,tube,grid} from './geometry.js'

// Each fitting is one indexed mesh. Four bytes per vertex carry its stain
// and surface finish, so the hooks, drawer pulls and glass can share a draw.
export const wood=1,metal=2,cloth=3,stone=4,glass=5,light=6,fire=7,leaf=8,jewel=9,carving=10,brocade=11,rime=12
export const oak=0x944b26,walnut=0x5c291b,ebony=0x2c1618,iron=0x392f36
export const gold=0xffc777,brass=0xc38842,copper=0xc66b35,ivory=0xffedcd
export const velvet=0x97142a,wine=0x610c24,green=0x356151,ash=0xb6a293,coal=0x271320
export const sides=[-1,1],half=PI/2

// Unlike the static metal parts the flame needs a local height for bending.
// Reserve finish values 16..72 for the 0..1 gradient, keeping a single draw.
export const tongue=grid(6,8,(u,v)=>{
  const a=2*PI*u,r=(.473+.552*Math.sin(4.01*v+.213))*(1-.56*v)
  return [r*Math.sin(a)+.42*v*Math.sin(v*8),v,r*Math.cos(a)]
},true)

// Use the same torch, moon, lamps, mirror clipping, camera cutaway and fog as
// the rest of the castle. Finish calculations are confined to these meshes.
function varnish({plain,stone,trim,cloth}){
  const {vertexShader,fragmentShader,side}=plain
  const uniforms={...plain.uniforms,masonry:stone.uniforms.pattern,relief:trim.uniforms.pattern,damask:cloth.uniforms.pattern}
  const varying='varying vec3 localPoint; varying float finish;\n'
  const vertex=varying+'attribute vec4 enamel;\n'+vertexShader.replace('tint=instanceColor;',`
    tint=instanceColor*pow(enamel.rgb,vec3(2.2));
    localPoint=position;
    finish=floor(enamel.a*255.+.5);
    if(finish>=16.&&finish<75.){
      float t=(finish-16.)/56.;
      float phase=world.x*3.78+world.z*5.73;
      world.x+=sin(phase+time*5.7+t*4.)*.139*t*t;
      world.z+=cos(phase-time*4.3)*.067*t*t;
      world.y+=sin(phase+time*8.1)*.121*t;
    }
  `).replace('UV=uv;',`
    UV=vec2(-1.);
    if(finish>=80.){
      float corner=floor((finish-80.)/16.);
      UV=vec2(mod(corner,2.),floor(corner*.5));
      finish=mod(finish,16.);
    }
  `)
  const fragment=varying+'uniform sampler2D masonry,relief,damask;\n'+fragmentShader.replace('vec2 coord=UV;',`
    vec2 coord=UV;
    vec3 q=localPoint;
    vec2 plank=vec2(q.x+.7*q.z,q.y+.32*q.z);
    float age=noise2(plank*3.9);
    float grain=noise2(plank*vec2(26.,39.));
    float pores=noise2(plank*vec2(112.,97.));
    float dust=noise2(plank*1.3+grain*.17);
    // Spill from the suspended shade and the pair of candle arms. The
    // real torch and ten nearest lamps still contribute their own highlights.
    vec2 lamp=vec2(q.x,q.y-5.02);
    vec2 candles=vec2(abs(q.x)-2.73,q.y-3.14);
    float warm=1./(.48+dot(lamp,lamp))+1.32/(.3+dot(candles,candles));
    float rim=pow(1.-max(0.,dot(n,v)),3.);
    // A narrow polished lip catches light at the upper edges of a plank,
    // with a dark joint below. Fade it out on distant subpixel fittings.
    vec2 pixel=fwidth(UV);
    if(UV.x>=0.){
      vec2 st=min(UV,1.-UV);
      vec2 edge=(1.-smoothstep(vec2(0.),.004+1.32*pixel,st))*(1.-smoothstep(.06,.38,pixel));
      float bevel=max(edge.x,edge.y);
      albedo*=1.-bevel*(.28+.18*dust);
      extra+=tint*(.13*edge.x+.56*edge.y)*smoothstep(.5,1.,UV.y);
    }
    vec3 ref=reflect(-v,n);
    float strip=abs(fract((ref.x+ref.z)*1.762+.14+age*.052)-.5);
    float glint=(1.-smoothstep(.009,.115,strip))*(1.-smoothstep(.15,.57,abs(ref.y)));
    float skylight=.5+.5*cos(ref.y*6.46+1.62);
    float horizon=ref.y+(grain-.5)*.056+.04*age;
    float belt=1.-smoothstep(.014,.11,abs(horizon-.19));
    float crest=1.-smoothstep(.005,.041,abs(horizon+.28));
    if(finish<.5){
      albedo*=.88+.19*grain;
    }else if(finish<1.5){
      float fibre=noise2(plank*vec2(2.2,29.)+age*1.27);
      float band=sin(plank.y*127.+dust*19.+age*7.+grain*1.8);
      albedo*=.29+.21*pores+.98*fibre;
      albedo*=.96+.22*band;
      extra+=tint*(rim*.134+.039*skylight);
      gloss=34.;spec=.19;
    }else if(finish<2.5){
      // Tarnish sits in the low points. The vaulted ceiling, narrow
      // windows and red floor return different colours on a turned pot.
      float tarnish=smoothstep(.54,.89,.47*age+.23*pores+.30*dust);
      albedo*=.20+.21*grain+.19*age+.16*pores;
      gloss=68.;spec=.94;
      vec3 polish=mix(albedo,tint,.64)*(1.-.54*tarnish);
      vec3 brassSky=mix(vec3(.21,.071,.035),vec3(.144,.137,.191),smoothstep(-.24,.12,horizon));
      extra+=polish*(brassSky*(.28+skylight)+.38*rim+.84*belt+.39*crest);
      extra+=vec3(1.,.869,.632)*polish*(1.92*glint+.731*warm*belt);
      extra+=vec3(.184,.194,.207)*(rim*.34+glint)*(.61+.39*skylight);
    }else if(finish<3.5){
      vec2 weave=plank*72.;
      vec2 fold=q.xy*vec2(9.,7.)+age*.26;
      float braid=cos(fold.x)*cos(fold.y);
      float thread=1.-smoothstep(.008,.165,abs(braid-.41));
      albedo*=.41+.19*age+.24*pores+.24*thread+.25*sin(weave.x)*sin(weave.y);
      extra+=tint*(rim*.41+.104*skylight+.058*thread);
    }else if(finish<4.5){
      float block=texture2D(masonry,plank*vec2(.201,.21)).r;
      albedo*=(.09+.25*age+.19*grain+.26*pores+.26*dust)*(.16+block*2.21);
      albedo*=.51+.45*smoothstep(.42,1.,q.z)+.48*warm;
      spec=.09;
    }else if(finish<5.5){
      spec=.87;gloss=92.;
      albedo*=.46+.28*age+.27*skylight;
      extra+=tint*(.068+.18*skylight)+vec3(.24,.32,.36)*(rim+glint+crest*.51);
      extra+=vec3(.96,.81,.49)*belt*(.076+.19*warm);
      extra+=vec3(.23,.29,.28)*pow(max(0.,1.-abs(ref.y-.53)),26.);
    }else if(finish<7.5){
      float flicker=sin(time*6.3+P.x*5.7)+.37*sin(time*11.1+P.z*2.8);
      extra=tint*(finish>6.5?4.8+.7*flicker:2.1+.09*flicker);
    }else if(finish<8.5){
      albedo*=.78+.35*age;
      extra=tint*.16;
    }else if(finish<9.5){
      // The solder and variations in coloured glass stay with the window.
      vec2 lead=vec2(q.x*3.1+q.y*1.84,q.x*3.1-q.y*1.84);
      vec2 xy=abs(fract(lead)-.5);
      float cell=hash(floor(lead));
      float grout=1.-smoothstep(.432,.492,max(xy.x,xy.y));
      vec3 pane=tint*(.33+.47*age+.75*cell+.21*pores);
      extra=mix(vec3(.025,.028,.033),pane,grout);
      albedo*=grout*.65;
      spec=.59;gloss=70.;
    }else if(finish<10.5){
      // The ornament follows the two centres of the pointed arch.
      vec2 arc=(vec2(abs(q.x),q.y)+vec2(.834,-4.347))/vec2(3.806,3.455);
      vec2 st=vec2(atan(arc.y,arc.x)*4.77,clamp((length(arc)-1.)*6.41,.013,.987));
      float fillet=texture2D(relief,st).r;
      albedo*=.083+fillet*fillet*5.47;
      extra+=vec3(.178,.087,.025)*smoothstep(.47,.73,fillet);
      spec=.17;
    }else if(finish<11.5){
      vec2 st=q.z>.94?vec2(abs(q.x)*.556,q.y*.145):q.z<.239?vec2(.5+.91*q.x,.38*q.y):vec2(.5+.198*q.x,.143*q.y);
      vec3 silk=texture2D(damask,st).rgb;
      albedo*=.34+.39*age+.37*grain+.16*sin(49.*q.x);
      albedo+=silk*silk*vec3(1.22,1.15,.58);
      extra+=silk*vec3(.138,.061,.032)+rim*tint*.32;
      gloss=28.;spec=.17;
    }else if(finish<12.5){
      vec2 facets=vec2(q.x-q.z*.83,q.y+.31*q.z);
      float strata=noise2(facets*vec2(2.61,5.37)+age*.61);
      float seam=abs(strata+.18*grain-.56);
      float fissure=(1.-smoothstep(.003,.034,seam))*smoothstep(.27,.83,dust);
      albedo*=.13+.55*strata+.27*grain;
      extra+=tint*(.11+.36*strata+.28*rim)+vec3(.41,.68,.81)*(.76*fissure+.29*glint+.17*pores);
      gloss=47.;spec=.55;
    }else{
      float t=(finish-16.)/56.;
      float heat=noise2(plank*vec2(11.,4.)-vec2(time,time*3.9));
      float burn=smoothstep(.03,1.,t+.22*rim+.28*heat-.14);
      albedo=vec3(0.);
      extra=mix(vec3(6.,2.31,.214),tint*vec3(1.52,.48,.094),burn)*(.72+.47*heat);
    }
  `).replace('vec3 color=lit*albedo*ao+extra;',`
    // Warm bounce under the arched hoods. The masonry masks the upper vault.
    float bounce=.043+.096*smoothstep(.1,1.75,q.y)+warm*.95;
    lit+=vec3(1.,.54,.267)*bounce*(.74+.26*n.y);
    lit*=.67+.38*smoothstep(.31,1.28,q.z);
    if(finish<5.5||finish>=8.&&finish<13.){
      float under=mix(.75,1.,smoothstep(-.87,.06,n.y));
      extra*=under*mix(.48,1.,smoothstep(.22,1.01,q.z));
      ao*=under*mix(.73,1.,smoothstep(.25,1.12,q.z));
    }
    float vault=smoothstep(5.92,8.32,q.y);
    lit+=vec3(.68,.43,.292)*vault*(.68+.25*cos(q.x*2.44)*cos(q.y*3.72));
    extra+=tint*vec3(.084,.055,.041)*vault;
    lit*=1.-.68*smoothstep(8.16,10.81,q.y);
    ao*=mix(.46,1.,smoothstep(.03,.56,q.y));
    vec3 color=lit*albedo*ao+extra;
  `)
  return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side,uniforms})
}

// Integrate a short turbulent column in local space. The depth pass uses
// just the mouth of the vent, so the transparent vapour casts no box shadow.
function vapour(cube,{uniforms}){
  const g=cube.clone()
  g.computeBoundingBox()
  g.computeBoundingSphere()
  g.setAttribute('volume',g.attributes.position.clone())
  const point=g.attributes.position
  for(let i=0;i<point.count;i++)point.setXYZ(i,0,-.5,0)
  const cloud=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
    attribute vec3 volume;
    varying vec3 origin,local,ray,colour;
    void main(){
      vec4 world=instanceMatrix*vec4(volume,1.);
      origin=instanceMatrix[3].xyz;
      local=volume;
      ray=volume-(inverse(instanceMatrix)*vec4(cameraPosition,1.)).xyz;
      colour=instanceColor;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,fragmentShader:`
    varying vec3 origin,local,ray,colour;
    uniform float time,limit;
    void main(){
      if(origin.y<limit)discard;
      vec3 d=normalize(ray);
      vec3 t=(.5-sign(d)*local)/max(abs(d),vec3(.0001));
      float stepSize=min(t.x,min(t.y,t.z))*.1;
      float phase=dot(origin.xz,vec2(.375,.147));
      float sum=0.;
      for(int i=0;i<10;i++){
        vec3 p=local+(float(i)+.5)*stepSize*d;
        float y=p.y+.5;
        float v=12.*y-time*3.15+phase;
        vec2 q=p.xz+(.021+.063*y)*vec2(sin(v),cos(.83*v));
        q+=vec2(.018*sin(28.*q.y+2.*v),.022*cos(31.*q.x+v*1.71));
        float r=.087+.198*y+.041*sin(v*1.69);
        sum+=(1.-smoothstep(.02,r,length(q)))*(.72+.28*sin(v+q.x*21.))
          *smoothstep(0.,.089,y)*(1.-smoothstep(.31,.98,y));
      }
      gl_FragColor=vec4(colour,.86*(1.-exp(-sum*stepSize*4.1)));
    }`})
  return (p,x,y,h,width,colour)=>p(g,cloud,x,y+h*.5,1.023,width,h,width,colour,0,0,0,29)
}
export function workshop({kit,m,cube,proxies}){
  const material=varnish(m),steam=vapour(cube,m.plain)
  const cache=new Map()
  const rod=new T.CylinderGeometry(1,1,1,8)
  const rivet=new T.CylinderGeometry(1,1,1,5)
  const ball=new T.SphereGeometry(1,7,5)
  const hoop=new T.TorusGeometry(1,.068,4,15)
  const eye=new T.TorusGeometry(1,.087,3,10)
  const tile=new T.PlaneGeometry()
  const cone=new T.CylinderGeometry(.11,1,1,8)
  const egg=new T.OctahedronGeometry()
  const lathe=(profile,n=9)=>new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n)
  const bottle=lathe([[0,0],[1,.02],[.99,.59],[.84,.68],[.39,.74],[.37,1],[0,1]],7)
  const matrix=new T.Matrix4(),normalMatrix=new T.Matrix3()
  const angles=new T.Euler(0,0,0,'YXZ'),quat=new T.Quaternion()
  const point=new T.Vector3(),scale=new T.Vector3()

  // Cylinder caps repeat their centre for UVs, and the castle's reliefs
  // often arrive as triangle soup. Index each source once, retaining hard
  // edges. Only the box and tile use UVs and both are already indexed.
  const sources=new WeakMap()
  const floats=new Float32Array(6),words=new Int32Array(floats.buffer)
  function source(g){
    if(sources.has(g))return sources.get(g)
    const {position:p,normal:n}=g.attributes
    const vertices=[],indices=[]
    const remap=[]
    // Hash the six floats and settle collisions by value. Adding zero folds
    // -0 into +0, which === also treats as the same coordinate.
    const a=p.array,b=n.array
    let mask=63
    while(mask<p.count*2)mask=mask*2+1
    const slots=new Int32Array(mask+1).fill(-1)
    for(let i=0;i<p.count;i++){
      const j=i*3
      for(let k=0;k<3;k++){floats[k]=a[j+k]+0;floats[k+3]=b[j+k]+0}
      let h=0
      for(let k=0;k<6;k++){h=Math.imul(h^words[k],0x9e3779b1);h^=h>>>15}
      for(h&=mask;slots[h]>=0;h=(h+1)&mask){
        const q=vertices[slots[h]]*3
        if(a[q]===a[j]&&a[q+1]===a[j+1]&&a[q+2]===a[j+2]&&b[q]===b[j]&&b[q+1]===b[j+1]&&b[q+2]===b[j+2])break
      }
      if(slots[h]<0){
        slots[h]=vertices.length
        vertices.push(i)
      }
      remap.push(slots[h])
    }
    const order=g.index?.array
    for(let j=0;j<(order?.length??p.count);j+=3){
      const a=remap[order?order[j]:j],b=remap[order?order[j+1]:j+1],c=remap[order?order[j+2]:j+2]
      if(a!==b&&a!==c&&b!==c)indices.push(a,b,c)
    }
    const data={vertices,indices}
    sources.set(g,data)
    return data
  }

  // One set of growing scratch serves every model in turn. A build that
  // makes another model meanwhile finds it taken and starts its own.
  let spare=null
  const empty=()=>({position:new Float32Array(0),normal:new Int8Array(0),enamel:new Uint8Array(0),
    culled:new Uint8Array(0),index:new Uint32Array(0),distant:new Uint32Array(0)})
  function grow(data,n){
    const v=new data.constructor(n);v.set(data);return v
  }
  // Three's setIndex picks the same width by looking for 65535 and above.
  function indices(data,n){
    let wide=false
    for(let i=0;i<n&&!wide;i++)wide=data[i]>=65535
    return new (wide?T.Uint32BufferAttribute:T.Uint16BufferAttribute)(data.subarray(0,n),1)
  }
  function make(name,build){
    if(cache.has(name))return cache.get(name)
    // Grow only construction scratch. Three copies the used prefix into tight, model-owned attributes.
    const scratch=spare||empty()
    spare=null
    let {position,normal,enamel,culled,index,distant}=scratch,count=0,length=0,far=0
    function part(g,x,y,z,w,h,d,c,surface=0,rz=0,rx=0,ry=0){
      matrix.compose(point.set(x,y,z),quat.setFromEuler(angles.set(rx,ry,rz)),scale.set(w,h,d))
      normalMatrix.getNormalMatrix(matrix)
      const p=g.attributes.position.array,n=g.attributes.normal.array,first=count
      // Box and tile UVs have exactly four corners. Store their two bits
      // above the finish index rather than keeping a UV buffer per mesh.
      const uv=g===cube||g===tile?g.attributes.uv:null
      const {vertices,indices:order}=source(g)
      const end=count+vertices.length
      if(position.length<end*3){
        const n=Math.max(128,end,2*position.length/3)
        position=grow(position,n*3);normal=grow(normal,n*3);enamel=grow(enamel,n*4)
      }
      if(culled.length<vertices.length)culled=new Uint8Array(vertices.length)
      // The same products and sums, in the same order, as Vector3's
      // applyMatrix4 (affine, so w is 1) and applyNormalMatrix.
      const e=matrix.elements,f=normalMatrix.elements
      const ax=e[0],ay=e[1],az=e[2],bx=e[4],by=e[5],bz=e[6],cx=e[8],cy=e[9],cz=e[10],tx=e[12],ty=e[13],tz=e[14]
      const nax=f[0],nay=f[1],naz=f[2],nbx=f[3],nby=f[4],nbz=f[5],ncx=f[6],ncy=f[7],ncz=f[8]
      const red=c>>16,green=(c>>8)&255,blue=c&255
      for(let i=0;i<vertices.length;i++){
        const j=vertices[i],q=j*3,k=count*3
        const px=p[q],py=p[q+1],pz=p[q+2],u=n[q],v=n[q+1],t=n[q+2]
        position[k]=ax*px+bx*py+cx*pz+tx
        position[k+1]=ay*px+by*py+cy*pz+ty
        position[k+2]=az*px+bz*py+cz*pz+tz
        const nx=nax*u+nbx*v+ncx*t,ny=nay*u+nby*v+ncy*t,nz=naz*u+nbz*v+ncz*t
        const unit=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
        normal[k]=Math.round(nx*unit*127);normal[k+1]=Math.round(ny*unit*127);normal[k+2]=Math.round(nz*unit*127)
        // Distant reliefs test the transformed normal BEFORE int8 rounding. This table is only for this part.
        culled[i]=+(nz*unit<.01)
        const paint=uv?80+16*uv.getX(j)+32*uv.getY(j)+surface:
          g===tongue?16+Math.round(py*56):surface
        const k4=count++*4
        enamel[k4]=red;enamel[k4+1]=green;enamel[k4+2]=blue;enamel[k4+3]=paint
      }
      const start=length
      if(index.length<length+order.length)index=grow(index,Math.max(length+order.length,2*index.length))
      for(let i=0;i<order.length;i++)index[length++]=first+order[i]
      if(!proxies)return
      // Keep lights, silhouettes and long ties in the far mesh. Omit
      // tiny appliqués and the backs of shallow reliefs.
      if(!g.boundingBox)g.computeBoundingBox()
      const {min:a,max:b}=g.boundingBox
      if(surface!==fire&&surface!==light&&Math.max((b.x-a.x)*w,(b.y-a.y)*h,(b.z-a.z)*d)<.25)return
      const flat=(b.z-a.z)*d<.16&&rx===0&&ry===0
      if(distant.length<far+order.length)distant=grow(distant,Math.max(far+order.length,2*distant.length))
      for(let i=start;i<length;i+=3){
        if(flat&&culled[index[i]-first])continue
        distant[far++]=index[i];distant[far++]=index[i+1];distant[far++]=index[i+2]
      }
    }
    const box=(x,y,z,w,h,d,c=walnut,f=wood,r=0)=>part(cube,x,y,z,w,h,d,c,f,r)
    const sphere=(x,y,z,w,h,d,c,f=0,r=0)=>part(ball,x,y,z,w,h,d,c,f,r)
    const pin=(x,y,z,r,h,c=brass,f=metal,a=0)=>part(r<.094?rivet:rod,x,y,z,r,h,r,c,f,a)
    const disc=(x,y,z,r,d,c=brass,f=metal)=>part(r<.097?rivet:rod,x,y,z,r,d,r,c,f,0,half)
    const rim=(x,y,z,w,h,c=brass,d=w)=>part(w<.354&&h<.354?eye:hoop,x,y,z,w,h,d,c,metal)
    const bar=(x,y,u,v,z,w,c=brass,f=metal,d=w)=>box((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),w,d,c,f,Math.atan2(v-y,u-x))
    const bend=(points,r,c,f=metal,n=10)=>part(tube(points,r,4,n),0,0,0,1,1,1,c,f)
    function flask(x,y,z,h,c=green){
      const r=h*.186
      part(bottle,x,y,z,r,h,r,c,glass)
      pin(x,y+h*.968,z,r*.478,.114*h,brass)
      box(x,y+.32*h,z+r*.973,r*1.36,h*.246,.013,ivory,0)
    }
    function candle(x,y,z,h=.5){
      pin(x,y+.043,z,.133,.086,brass)
      pin(x,y+.052+h*.5,z,.069,h,ivory,0)
      part(egg,x,y+.173+h,z,.06,.138,.056,0xffb947,fire,.11)
    }
    function drop(x,y,z,r,c=gold){
      part(egg,x,y,z,r,r*1.42,r,c,metal)
    }
    build({part,tongue,box,sphere,pin,disc,rim,bar,bend,flask,candle,drop,lathe,cube,tile,rod,hoop,ball,egg,cone,kit})
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(position.subarray(0,count*3),3))
    g.setAttribute('normal',new T.Int8BufferAttribute(normal.subarray(0,count*3),3,true))
    g.setAttribute('enamel',new T.Uint8BufferAttribute(enamel.subarray(0,count*4),4,true))
    g.setIndex(indices(index,length))
    g.name='Cellar / '+name
    if(far&&length-far>3*96){
      const proxy=new T.BufferGeometry()
      for(const [k,v] of Object.entries(g.attributes))proxy.setAttribute(k,v)
      proxy.setIndex(indices(distant,far))
      proxy.name=g.name+' (far)'
      proxies.set(g,proxy)
    }
    spare={position,normal,enamel,culled,index,distant}
    cache.set(name,g)
    return g
  }
  function draw(p,g,x=0,y=0,z=0,w=1,h=1,d=1,range=30,tint=0xffffff,angle=0){
    p(g,material,x,y,z,w,h,d,tint,angle,0,0,range)
  }
  // The follow camera cuts vertical objects between the lens and the hero.
  // A raised inlay is also above that threshold, but should remain whole.
  const paving=new Map()
  function underfoot(mat){
    if(!paving.has(mat)){
      const {vertexShader,fragmentShader,defines,uniforms,side}=mat
      paving.set(mat,new T.ShaderMaterial({vertexShader,fragmentShader,defines,side,
        uniforms:{...uniforms,cutaway:{value:new T.Vector3()}}}))
    }
    return paving.get(mat)
  }
  return {make,draw,material,underfoot,steam}
}
