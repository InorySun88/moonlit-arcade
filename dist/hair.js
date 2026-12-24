import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,lerp,pow,abs,max,exp,fade,grid,sample,sqrt,tube,ellipsoid} from './geometry.js'

// Lock tangents are smoothed before skinning, so a glint travels through
// successive curves without breaking at the edge of a triangle.
function strands(map,color,mode='cap',silver=false){
  const veil=mode==='veil'
  const mat=new T.MeshStandardMaterial({map,color,vertexColors:true,roughness:.71,metalness:0,side:T.DoubleSide,
    alphaTest:mode==='lock'?.27:0,alphaToCoverage:mode==='lock',
    transparent:veil,depthWrite:!veil,forceSinglePass:true})
  mat.customProgramCacheKey=()=>mode+(silver?'S':'')
  mat.onBeforeCompile=s=>{
    if(veil)s.defines.VEIL=1
    if(silver)s.defines.SILVER=1
    const vars='centroid varying vec3 comb,combDir;\n'
    s.vertexShader='attribute vec3 fibre,flow;\n'+vars+s.vertexShader.replace('#include <skinnormal_vertex>',`
      #include <skinnormal_vertex>
      comb=fibre;
      #ifdef USE_SKINNING
        combDir=normalMatrix*mat3(skinMatrix)*flow;
      #else
        combDir=normalMatrix*flow;
      #endif
    `)
    s.fragmentShader=vars+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=comb.x,y=comb.y,seed=fract(comb.z)*10.;
      float u=x+.028*sin(y*7.+seed)+.019*sin(y*13.+x*4.);
      float p=(u+.12*sin(seed))*(28.+seed*3.);
      float aa=1.-smoothstep(.21,.92,fwidth(p));
      float hair=fract(sin(floor(p)*53.17+seed)*4839.641);
      float clump=.5+.35*sin(u*39.+seed)+.15*cos(u*75.+seed);
      float micro=(hair-.5)*aa+.28*(clump-.5);
      #ifdef SILVER
        float groove=sin(u*19.+seed+1.8*sin(y*4.))*.56+sin(u*65.+y*7.)*.27;
        diffuseColor.rgb*=vec3(.97,.967,1.03)*(.967+micro*.347+groove*.116);
      #else
        float silk=sin(u*23.+seed+1.46*sin(y*5.))*.46+cos(u*67.+y*7.3)*.25;
        diffuseColor.rgb*=.937+micro*.48+silk*.127;
        diffuseColor.rgb*=.85+.19*smoothstep(.08,.6,y);
      #endif
      #if defined(USE_ALPHATEST) || defined(VEIL)
        float edge=min(u,1.-u);
        float cover=smoothstep(.002,.225+.21*y,edge);
        float end=.74+.206*clump+.13*(hair-.5)*aa;
        cover*=1.-smoothstep(end-.19,end+.09,y);
        cover*=smoothstep(0.,.074,y)*floor(comb.z)*.082;
        cover*=mix(1.,.05+1.9*hair,aa);
        #ifdef VEIL
          cover*=.48+.67*clump;
        #endif
        diffuseColor.a=clamp(cover,0.,1.);
      #endif
    `).replace('#include <opaque_fragment>',`
      vec3 view=normalize(vViewPosition);
      vec3 t=normalize(combDir);
      float contour=pow(1.-clamp(dot(normal,view),0.,1.),3.);
      float shift=dot(t,normalize(view+vec3(-.28,.78,.06)))+micro*.093;
      float lustre=.442*exp(-shift*shift*83.)+.112*exp(-shift*shift*7.);
      float cool=dot(t,normalize(view+vec3(.82,1.,-.7)));
      #ifdef SILVER
        float ribbon=dot(t,normalize(view+vec3(.41,.56,.017)))+.031*groove;
        float glint=exp(-ribbon*ribbon*124.)*(.18+.147*clump)+exp(-pow(abs((ribbon-.096)*23.),2.))*.115;
        float gloss=exp(-pow(abs((shift-.192)*5.),2.));
        vec3 shadow=vec3(.754,.766,.935);
        outgoingLight*=mix(shadow,vec3(1.035,1.024,1.055),smoothstep(.154,.97,dot(normal,view)));
        outgoingLight+=diffuseColor.rgb*(glint*vec3(.86,.939,1.09)+gloss*vec3(.122,.097,.139));
        lustre=lustre*.745+contour*.103;
      #else
        float band=dot(t,normalize(view+vec3(.38,.61,.031)))+.043*silk;
        float shine=exp(-band*band*113.)*(.256+.42*clump)+.31*exp(-pow(abs((band-.12)*19.),2.));
        vec3 gleam=sqrt(max(diffuseColor.rgb,vec3(.014)));
        outgoingLight+=shine*(gleam*vec3(.92,.73,.82)+vec3(.123,.067,.057));
        lustre+=contour*.16+.066*exp(-pow(abs((shift-.21)*6.),2.));
      #endif
      diffuseColor.rgb=max(vec3(0.),diffuseColor.rgb);
      vec3 fibreLight=mix(diffuseColor.rgb,sqrt(diffuseColor.rgb),.34);
      outgoingLight=outgoingLight*.508+diffuseColor.rgb*.341;
      outgoingLight+=fibreLight*(lustre*(.78+micro*.57)+.17*exp(-cool*cool*42.)+contour*.28)*vec3(.96,.977,1.087);
      #include <opaque_fragment>
    `)
  }
  return mat
}
// BufferGeometry.computeVertexNormals for an indexed Float32 mesh, without a
// Vector3 round trip per corner. Sums round to Float32 at each step, as there.
function vertexNormals(g){
  const p=g.attributes.position.array,index=g.index.array,attribute=g.attributes.normal,n=attribute.array
  n.fill(0)
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,bx=p[b],by=p[b+1],bz=p[b+2]
    const ux=p[c]-bx,uy=p[c+1]-by,uz=p[c+2]-bz,vx=p[a]-bx,vy=p[a+1]-by,vz=p[a+2]-bz
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    n[a]+=x;n[a+1]+=y;n[a+2]+=z
    n[b]+=x;n[b+1]+=y;n[b+2]+=z
    n[c]+=x;n[c+1]+=y;n[c+2]+=z
  }
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2],scale=1/(sqrt(x*x+y*y+z*z)||1)
    n[i]=x*scale;n[i+1]=y*scale;n[i+2]=z*scale
  }
  attribute.needsUpdate=true
}
export function dressHair({tex,head,hair,front,add:bind,print,rand,court,gold,ruby,silk,ribbons}){
  const cut=court?.hair,wavy=cut==='waves',loose=!cut||cut==='long'||cut==='curls'||cut==='bob'||wavy
  function add(g,m,joint){
    const p=g.attributes.position.array
    for(let i=0;i<p.length;i+=3){
      const px=p[i],y=p[i+1],pz=p[i+2],t=fade(y,140,155)
      // Sink the long locks under the swept hair so the cut ends stay inside the cap.
      const root=joint===hair?fade(y,157.8,162):0
      const z=pz-(joint===hair?max(0,pz+4.48)*fade(y,151,158):0)
      const round=1-.19*root-.079*fade(y,161,169)+.021*fade(y,168,173)
      const lift=y>166?fade(y,166,176)*(.38+.69*(1-fade(abs(px),.6,6.7))+.51*exp(-((pz-3)**2)/12)):0
      let x=round*px*(.94+.062*t+.046*fade(y,166,174))
      let h=y+lift+(154.36+(y-152.82)*.903-y)*t,depth=z*(.95-.04*t-.219*root)
      if(!court&&joint===hair){
        const taper=fade(y,142,106)
        x*=1-.268*taper
        depth+=1.75*taper
        h+=taper*(2.54+2.85*fade(abs(x),6,14))
      }else if(!court&&joint===front){
        const fly=fade(y,151,125)
        x+=Math.sign(x)*(.84*sin(PI*fly)-1.86*fly)
        depth+=1.42*fly
      }
      if(court&&joint!==head){
        const f=fade(h,160,135)
        if(cut==='bob'||joint!==hair&&!loose){
          const looseSide=court.part&&joint===front?fade(depth,2.1,5.4)*fade(court.part*x,2.7,6.11):0
          const length=cut==='bob'?.236:.184
          const curl=looseSide*f
          h=158+Math.min(0,h-158)*(length+looseSide*(cut==='updo'?.244:.479))+max(0,h-158)
          x*=1-.26*f+curl*.169
          x+=curl*1.38*sin(h*.51)
          depth+=(joint===front?-3:4.1)*f+curl*(5.77+1.47*cos(h*.61))
        }else if(cut==='curls'||wavy){
          const wave=.269*y+.128*x+.041*z
          x+=(1.88*sin(wave)+Math.sign(x)*(joint===front?1.68:4.14))*f
          depth+=2.33*cos(wave)*f
          if(joint===hair){
            if(wavy){
              x+=Math.sign(x)*f*(3.52+2.2*cos(.313*y))
              depth+=4.28*sin(.31*y+.05*x)*f
            }
            h-=court.length*.59*fade(h,154,108)
          }
        }else if(cut==='long'&&joint===hair)h-=court.length*f
        if(joint===hair&&court.wind){
          const reach=fade(h,156,77)
          x+=reach*(-17.7+sin(y*.16)*3.86-.19*abs(x))
          depth-=reach*(10+4*sin(.171*y))
        }
      }
      p[i]=x;p[i+1]=h;p[i+2]=depth
    }
    vertexNormals(g)
    bind(g,m,joint)
  }
  const color=court?.color,accent=court?.accent
  const hairMat=(tone,mode)=>strands(tex.pearl,tone,mode,!court)
  const silver=hairMat(color||0xf9f6ff,'lock')
  const wisp=hairMat(color||0xfffcff,'veil')
  const carmine=hairMat(accent||0xc41137)
  const pearl=hairMat(color||0xf9f4ff)
  const wine=hairMat(accent||0x991431,'veil')
  const foundation=hairMat(color||0xe5dcf4)
  const base=hairMat(color||0xe3d8ed)
  const fine=new T.MeshStandardMaterial({color:color||0xe7e2e9,roughness:.75,side:T.DoubleSide,transparent:true,opacity:court?.42:.259,depthWrite:false,forceSinglePass:true})
  if(!court)tex.pearl.wrapS=tex.pearl.wrapT=T.MirroredRepeatWrapping
  function fibre(g){
    const strand=13+rand()*.98,vertex=g.attributes.position,attr=[],flow=[]
    for(let i=0;i<vertex.count;i++){
      const u=g.attributes.uv.getX(i),v=g.attributes.uv.getY(i)
      attr.push(u,v,strand)
      flow.push(0,-1,.001)
    }
    g.setAttribute('flow',new T.Float32BufferAttribute(flow,3))
    g.setAttribute('fibre',new T.Float32BufferAttribute(attr,3))
    return g
  }
  // Control points in anatomical space, fourth component is the lock's half width.
  function sheet(path,axis,shade,joint,mat=silver,fullness=15,twist=0,segments=31){
    const c=new T.CatmullRomCurve3(path.map(([x,y,z])=>V(x,y,z)),false,'catmullrom',.44)
    const widths=path.map((p,i)=>[i/(path.length-1),p[3]])
    const U=rand()*3.7,W=path.reduce((v,p)=>max(v,p[3]),0),offset=rand()*.28,tone=rand()*.08+.96
    const info=Array.from({length:segments+1},(_,j)=>{
      const t=j/segments,mid=c.getPoint(t),normal=c.getTangent(t)
      const lat=V(...(typeof axis==='function'?axis(t):axis)).projectOnPlane(normal).normalize()
      lat.applyAxisAngle(normal,twist*t)
      const radial=V().crossVectors(normal,lat).normalize()
      return {lat,mid,radial,normal,w:max(.02,sample(widths,t)[0])}
    })
    const solid=mat===pearl||mat===carmine
    const width=solid?(court?18:W<.76?8:W<1.84?12:16):W<.65?4:8
    // A lock's final normals come from add() after deformation. Author the other
    // attributes directly instead of building, copying and shading an intermediate grid.
    const g=new T.BufferGeometry(),stride=width+1,count=stride*(segments+1)
    const attribute=(name,size)=>{
      const a=new T.Float32BufferAttribute(count*size,size)
      g.setAttribute(name,a)
      return a.array
    }
    const position=attribute('position',3),uv=attribute('uv',2),color=attribute('color',3)
    g.setAttribute('normal',new T.BufferAttribute(new Float32Array(count*3),3))
    const flow=attribute('flow',3),fibreData=attribute('fibre',3)
    // Three reserves 0xffff for primitive restart (largest index is count-1).
    const Index=count>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute
    g.setIndex(new Index(width*segments*6,1))
    const indices=g.index.array,strand=fullness+rand()*.98
    // The section repeats along the lock, so its trigonometry is needed once per column.
    const section=Array.from({length:stride},(_,column)=>{
      const u=column/width,f=solid?sin(tau*u):u*2-1,fu=Math.fround(u)
      return {u,f,fu,bulge:solid?.294*cos(tau*u):.19*(1-f*f),ao:1-(solid?.44:.134)*pow(abs(f),3),
        across:U+(solid?sin(fu*tau)*.5+.5:fu)*W*.103}
    })
    for(let j=0,i=0,k=0;j<=segments;j++){
      const v=j/segments,{lat,mid,radial,w,normal}=info[j]
      const rowShade=shade*tone*(.61+.39*fade(v,0,.16)),fv=Math.fround(v)
      const along=1-offset-fv*(.41+.116*W)
      for(let column=0;column<=width;column++,i++){
        const {u,f,fu,bulge,ao,across}=section[column],q=i*3
        const side=w*f,out=w*(solid?bulge:bulge+.008*sin(11*u+v))
        position[q]=mid.x+lat.x*side+radial.x*out
        position[q+1]=mid.y+lat.y*side+radial.y*out
        position[q+2]=mid.z+lat.z*side+radial.z*out
        color[q]=color[q+1]=color[q+2]=rowShade*ao
        flow[q]=normal.x;flow[q+1]=normal.y;flow[q+2]=normal.z
        // The original atlas remap consumes the already-rounded Float32 grid UVs.
        fibreData[q]=fu;fibreData[q+1]=fv;fibreData[q+2]=strand
        uv[i*2]=across;uv[i*2+1]=along
        if(column<width&&j<segments){
          const b=i+stride
          indices[k++]=i;indices[k++]=b;indices[k++]=i+1
          indices[k++]=b;indices[k++]=b+1;indices[k++]=i+1
        }
      }
    }
    add(g,mat,joint)
  }
  function thread(path,scale,joint){
    const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)),false,'catmullrom',.46)
    const offset=rand()*tau,axis=V(cos(offset),0,sin(offset))
    // Two vertices a row, written directly: add() replaces the normals anyway.
    const g=new T.BufferGeometry(),position=new Float32Array(138),uv=new Float32Array(92),index=new Uint16Array(132)
    for(let j=0,k=0;j<=22;j++){
      const t=j/22,p=curve.getPoint(t)
      for(let u=0;u<2;u++){
        const i=j*2+u,w=scale*(u-.5)*(1-t**4)*(court?1:1.45)
        position[i*3]=p.x+axis.x*w;position[i*3+1]=p.y+axis.y*w;position[i*3+2]=p.z+axis.z*w
        uv[i*2]=u;uv[i*2+1]=t
      }
      if(j<22)for(const n of [0,1,2,2,1,3])index[k++]=j*2+n
    }
    g.setAttribute('position',new T.BufferAttribute(position,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setAttribute('normal',new T.BufferAttribute(new Float32Array(138),3))
    g.setIndex(new T.BufferAttribute(index,1))
    add(g,fine,joint)
  }
  // The cap follows the cranium, ending well above the brows on the front.
  const capRows=[[151.5,7.57,6.6,-4.21],[157,8.19,8.9,-2.41],[162.8,8.59,10.25,-1.48],
    [166,8.44,10.19,-1.34],[169,7.93,9.57,-1.09],[171.86,6.67,8.39,-1.03],[173.9,5.03,6.77,-1.01],[175.2,2.85,4.22,-.66],[175.96,.06,.07,-.27]]
  function cap(a,v){
    const y=lerp(152.1+12.34*fade(cos(a),-.62,.06)+4.57*fade(cos(a),.07,.88),175.96,v)
    const [w,d,z]=sample(capRows,y)
    const x=w*sin(a),back=cos(a)*d+z
    return [x,y,back-1.23*(1-fade(v,0,.34))*fade(cos(a),.22,.88)]
  }
  add(fibre(grid(104,42,(u,v)=>{
    const a=tau*(u-.5),[x,y,z]=cap(a,v),shade=.49+.35*v
    return [x,y,z,u*4,v,shade,shade,shade]
  },true)),foundation,head)
  for(const s of [-1,1]){
    // Swept temples anchored to the occipital knot.
    for(let j=0;j<19;j++){
      const k=j/18,a=.15+k*.99
      const path=[]
      for(let i=0;i<=9;i++){
        const t=i/9,b=s*lerp(a,3.22,t),v=lerp(.96-.32*k,.365,t)+.061*sin(PI*t)
        const [x,y,z]=cap(b,v)
        const round=(.034+rand()*.042)*sin(t*PI)
        path.push([x*(1+round),y+.14*rand(),z*(1+round),.42+1.01*sin(t*PI)])
      }
      sheet(path,t=>[sin(a+2*t)*.47,1,-cos(a+2*t)*.58],.74+rand()*.26,head,silver,19,.21,24)
    }
  }
  // Lifted part and the flow over the crown.
  for(let j=0;j<35;j++){
    const k=j/34*2-1,r=rand(),a=.417*PI*k
    const guide=[]
    for(let i=0;i<=10;i++){
      const t=i/10,b=lerp(.441,-1.58,t),val=1+.025*sin(t*4.7+k*7)-.135*(1-fade(t,0,.241))
      const x=8.67*sin(a*.84)*cos(b)*val-.38+.23*sin(t*PI)
      const y=162.7+(13.88+.24*r-1.36*(1-fade(t,0,.188)))*cos(a*.84)*cos(b)-.36*exp(-((x+.41)**2)/.81)*cos(b)
      const z=-.98+11.79*sin(b)-.32*t
      guide.push([x,y,z,.88+.81*sin(PI*t)])
    }
    sheet(guide,[cos(a*.84),-sin(a*.84),0],.66+.24*r,head,j%4===0?silver:wisp,12,.034,38)
  }
  // From the nape to the waist the main drape is a curved sculpted volume.
  const fall=[[105,5.11,.73,-15.46],[112,10.73,2.34,-16.11],[118,13.68,3.31,-15.72],
    [123,14.56,4.43,-14.64],[132,14.1,4.69,-13.46],[141,13.45,4.68,-11.76],
    [149,9.43,3.71,-10.38],[156,7.89,3.18,-8.32],[162,7.34,2.75,-7.42]]
  function curtain(a,y){
    const [w,d,z]=sample(fall,y),f=sin(a)
    return [f*w+.59*sin(y*.24+a*4),y,z-(d+.59*cos(a*17+y*.18))*cos(a)+f*f*3.74]
  }
  if(loose)add(fibre(grid(96,56,(u,v)=>{
    const a=(u-.5)*tau,y=lerp(113.1+2.84*sin(a*13)+1.83*sin(a*25)+3.42*abs(sin(a)),161.89,v)
    const [x,,z]=curtain(a,y)
    const value=.547-.23*fade(y,149,161)+.086*cos(a*13)
    return [x,y,z,u*4+.06*sin(4*v),v,value,value,value]
  },true,true)),base,hair)
  if(loose)for(let i=0;i<51;i++){
    const a=(i/50-.5)*3.52,k=rand()*tau,p=rand(),b=abs(sin(a)),bottom=95.82+6.71*b+rand()*12.41
    const path=[]
    for(let j=0;j<=15;j++){
      const t=j/15,y=lerp(161.72,bottom,t)
      const theta=a+.114*sin(k+t*8.4)
      const [x,,z]=curtain(theta,max(y,111))
      const arc=sin(a*7.8+2.71+t*9.2),curl=fade(t,.784,1)
      const dx=t*(1.28*sin(k+t*9.6)+1.57*arc+3.39*sin(a))*(.56+t)
      const dz=t*(3.41*sin(6.9*t-1.87)+1.61*cos(t*9+k)+3.17*t)
      path.push([x+dx-2.06*sin(3.7*a+.4)*curl,
        y+curl*(i%5===0?5.14:1.36),z-(1.39+p*2.22)*cos(a)-dz,(1.48+1.21*p)*(1-t**2.33)+.013])
    }
    sheet(path,[1,0,.88*sin(a)],.566+.462*rand(),hair,i%2===0||i%5===0?pearl:wisp,13,rand()*2.37-1.14,39)
    for(let j=0;j<3;j++){
      const w=rand()*tau
      thread(path.map(([x,y,z],q)=>[x+1.24*sin(w+q*.57),y-.63*cos(w),z-.89-.64*cos(w+q*.62)]),.021+rand()*.035,hair)
    }
  }
  // The illustrated silhouette uses groups of tapered locks. Each group
  // has a closed section, a fine highlight layer and a few loose strands.
  function tress(points,axis,joint,shade=.85,twist=0,red=false){
    const [x,y,z]=points[0]
    if(y>174&&z>4){
      points=[[x*.69,174.25,.83,.05],[x*.81,175.32-.162*x*x,2.94,.39],...points]
    }
    const n=points.length*4
    sheet(points,axis,shade,joint,red?carmine:pearl,15,twist,n)
    const veil=points.map(([x,y,z,w],i)=>[x+.19*w*sin(i*1.7),y,z+w*.21,w*1.31])
    sheet(veil,axis,shade*1.13,joint,red?wine:wisp,10,twist+.087,n)
    for(let j=0;j<3;j++){
      const f=rand()*1.92-.96
      thread(points.map(([x,y,z,w],i)=>[x+(f+.15*cos(i+j))*w,y+rand()*.21,z+.38*w+f*axis[2]*w]),.023+rand()*.028,joint)
    }
  }
  // Keep the knots on the head and let the ends swing from the nape.
  if(!loose){
    const braid=cut==='braids',bun=cut==='updo',high=cut==='ponytail'
    for(const side of high||bun?[0]:[-1,1]){
      const count=braid?12:bun?19:high?25:16
      for(let i=0;i<count;i++){
        const a=i*tau/count,phase=i%3*tau/3,curve=[]
        const lift=high?13:braid?0:6,span=(high?75:braid?58:55+court.length*.46)*(1+.082*sin(a*3))
        const n=braid?48:bun?23:18
        for(let j=0;j<=n;j++){
          const t=j/n,f=fade(t,0,.22),w=.1+.9*sin(PI*t)**.36,k=sin(t*PI)
          if(bun){
            const b=t*tau+.59*a,r=5.4+.73*cos(3*b)+1.84*cos(a)
            curve.push([r*sin(b),171+r*cos(b)*1.04+2.1*sin(a),-10.68+2.62*sin(a+2*b),2.14*w])
          }else if(braid){
            const q=6.1*tau*t+phase,h=1-.62*t
            curve.push([side*(6.27+6.35*f+4.7*t+1.61*sin(5.3*t))+(2.55*sin(q)+.57*cos(a))*h,
              163.3-span*t,-4.61-6.8*f-4.1*t+(1.26*cos(q*2)+.74*sin(a))*h,(1.1+h)*w])
          }else{
            const r=high?4.31*(1+f-.5*t*t):(.45+4.2*sin(PI*t)**.61)*(1-.3*t)
            const across=side*(6.5+11.5*sin(PI*t*.85)+4.4*sin(PI*t*2.41)+3.41*t)
            curve.push([across+(high?9:1.1)*sin(4.1*t)+r*cos(a+1.8*t)+2.15*t*sin(a+11*t),
              162+lift-span*t+(high?9.29:16.8)*sin(4.11*t)*Math.exp(-3.1*t)+1.14*w*sin(a),
              -7.54-(high?13.2:6.4)*f-8.6*k+r*sin(a+1.8*t)+5.11*t*cos(8*t+a),(high?2.52:1.83)*w])
          }
        }
        tress(curve,bun?[0,0,1]:[1,0,.43*side],bun?head:hair,.75+.21*rand(),.4*sin(a),i===2)
      }
    }
  }
  for(const s of [-1,1]){
    // A half-up sweep over the ear.
    for(let k=0;k<6;k++){
      const t=k/5
      const path=[
        [s*3.8,173.33,4.08,.183],[s*5.71,170.93+1.15*t,3.71-1.26*t,1.41],
        [s*(8.11-.81*t),166.87+3.01*t,2.37-1.61*t,1.41],
        [s*(8.86-.65*t),163.91+4.38*t,-1.34,1.36],
        [s*(8.72-.75*t),161.71+4.95*t,-5.66,1.73],
        [s*6.14,161.21+3.65*t,-9.64,1.45],
        [s*.41,160.21+2.49*t,-12.34,.51]]
      tress(path,[0,1,0],head,.65+.24*t,s*.26)
    }
    // Long outer sweep hangs behind the shoulder, with curled, uneven tips.
    if(loose)for(let j=0;j<8;j++){
      const t=j/7,p=rand()
      tress([[s*5.13,165.91,-4.44,.27],
        [s*(6.16+.64*t),159.88,-5.38-2.43*t,1.06],
        [s*(7.94+1.39*t),152.88,-5.81-3.99*t,1.92],
        [s*(8.16+4.11*t),145.91,-5.68-4.73*t,2.47],
        [s*(10.07+5.83*t+p),135.86-2.44*p,-6.67-5.58*t,1.69],
        [s*(12.94+4.64*t+3.44*p),126.17-4.82*p,-8.48-8.7*t,1.53],
        [s*(12.78+6.41*t-2.89*p),116.2-5.71*p,-11.21-9.47*t,1.24],
        [s*(9.38+6.08*t+3.66*p),111.18-5.08*p,-9.2-9.51*t,.68],
        [s*(7.92+6.47*t+4.37*p),106.01-6.61*p,-8.33-9.87*t,.01]],
        [1,0,.41*s],hair,.66+.24*p,s*(p-.27))
    }
    // Narrow front lengths fall on either side of the collar.
    for(let j=0;j<3;j++){
      const t=j/2
      const path=[[s*2.27-.36,174.49,4.64,.54],[s*(5.61+.41*t),170.25,6.06-t,1.54],
        [s*(7.07+.82*t),164.19,4.19-1.71*t,1.31],[s*(6.91+.92*t),158.06,3.19-1.62*t,1.13],
        [s*(6.73+1.19*t),152.3,3.12-1.12*t,1.19],[s*(7.81+1.04*t),147.13,6.16-.71*t,1.17],
        [s*(10.63+1.04*t),142.07,8.61-.83*t,1.22],[s*(12.13+1.29*t),137.68,9.94-1.42*t,.96],
        [s*(12.36+.87*t),132.54-2.03*t,9.51-1.41*t,.68],
        [s*(11.26+1.47*t),128.31-3.62*t,8.06-.66*t,.39],
        [s*(9.11+1.27*t),126.71-4.26*t,8.59-.87*t,.009]]
      tress(path,[1,0,-s*.77],front,.81+.096*t,s*(.39-.82*t))
    }
    for(let j=0;j<3;j++){
      const t=j/2
      tress([[s*3.27,172.87,6.87,.63],[s*5.14,169.45,7.52,.91],[s*(6.18+.49*t),165.26,6.3-.79*t,.91],
        [s*(6.54+.44*t),162.02,4.71-.8*t,.62],[s*(6.66+.45*t),159.91-1.49*t,4.08-.84*t,.42],
        [s*(5.69+.49*t),158.62-1.81*t,4.13-.67*t,.017]],[1,0,-s*.51],head,.85+.083*t,.19*s)
    }
  }
  // The underlayer falls from behind the ear and overlaps the nape.
  const atEar=court?front:(y,x)=>hair(y,x)
  for(const s of [-1,1])for(let j=0;j<8;j++){
    const f=j/7,r=rand(),x=8.77-3.11*f*f
    tress([[s*(x-.95),165.08,-2.41-7.14*f,.03],
      [s*(x-.46),162.69,-3.1-7.54*f,1.24],
      [s*(x-.11),159.71,-4.28-7.33*f,1.25],
      [s*(x+.72),154.47,-4.63-8.69*f,1.56],
      [s*(x+1.19+2.13*f),149.19,-5.16-9.68*f,1.31],
      [s*(x+2.74+4.14*f),141.37,-6.55-9.06*f,1.73],
      [s*(x+4.62+4.1*f),135.41,-7.11-9.61*f,.87],
      [s*(x+6.29+r*2.13),127.32+6.36*r,-7.22-8.85*f,.013]],
      [s*(.2+.79*f),0,1],atEar,.76+.14*r,-.16*s)
  }
  // Short locks behind the ear overlap the hairline as the neck turns.
  for(const s of [-1,1]){
    tress([[s*5.42,164,-2.44,.16],[s*7.24,161.41,-2.77,1.09],
      [s*7.31,158.35,-2.52,1.29],[s*6.87,155.01,-2.49,1.47],
      [s*6.23,150.11,-3.12,1.19],[s*6.74,147.17,-4.82,.69],
      [s*9.62,141.4,-7.71,.04]],[s*.29,0,1],atEar,.617,s*.49)
  }
  // The bang over her nose curves to her left. The lower points frame
  // the eyes instead of forming a straight-cut fringe.
  const bangs=[
    [[-.74,174.97,5.1,.41],[-2.98,173.01,7.23,1.39],[-4.42,169.62,7.63,1.63],[-5.78,165.24,6.51,1.16],[-6.53,162.08,4.31,.44],[-6.3,160.27,4.2,.03]],
    [[-.82,175.46,4.37,.42],[-2.02,173.42,7.14,1.04],[-2.94,170.75,8.49,1.19],[-3.69,167.37,9.36,.91],[-4.41,164.39,9.23,.47],[-4.96,163.13,8.86,.02]],
    [[-.81,175.44,4.44,.34],[-1.79,173.54,7.86,1.22],[-2.39,170.38,9.46,1.61],[-2.21,167.09,10.04,1.52],[-1.18,164.51,10.09,.89],[-.03,163.13,9.85,.45],[1.18,162.37,9.72,.03]],
    [[-.53,175.46,4.34,.58],[-.74,173.49,7.99,1.62],[-.93,170.12,9.82,1.96],[-.56,166.76,10.35,1.72],[.73,164.21,10.17,1.06],[1.77,163.19,9.64,.51],[2.39,162.51,8.82,.015]],
    [[-.39,175.33,4.29,.29],[.82,173.71,7.58,1.21],[1.32,170.73,9.52,1.37],[1.21,167.24,9.93,1.16],[1.86,164.87,9.72,.61],[2.84,163.38,9.24,.02]],
    [[-.38,175.36,4.31,.21],[1.78,173.83,7.14,1.47],[2.98,170.55,8.57,1.53],[3.79,167.87,8.74,1.26],[4.68,165.1,8.31,.73],[5.02,162.96,7.94,.014]],
    [[-.27,175.41,4.18,.33],[2.59,174.31,6.33,1.19],[4.91,171.45,7.21,1.31],[5.94,167.82,6.83,1.21],[6.19,164.23,6.21,.97],[5.84,160.79,6.45,.03]]
  ]
  for(const [i,p] of bangs.entries()){
    for(const q of p){
      const f=fade(q[1],170,162)
      if(court){
        const side=i<3?-1:1
        if(court.fringe===4){
          // An uneven falling part leaves the eyes clear under a hat.
          const tip=[1.28,.96,.21,-.83,-.17,1.11,.63][i]||0
          q[0]-=(i<3?.179:1.25)*f
          q[1]+=tip*f
          q[2]+=.32*f
          q[3]*=.88-.22*f
        }else if(court.fringe===5){
          q[0]+=3.26*fade(q[1],171,175)-2.26*f
          q[1]+=f*(i>3?1.51:.24)
          q[2]+=.53*f
        }else if(court.fringe===1){
          // Part the fringe at the temple, keeping its tips on the forehead.
          q[0]+=2.18*fade(q[1],170,175)-3.01*f
          q[1]+=f*(i<3?1.56:.52)
          q[2]+=.36*f
        }else if(court.fringe===2){
          q[0]=lerp(q[0],(i-3)*1.83,f)
          q[1]=lerp(q[1],164.78-.059*(i-3)**2,f)
          q[3]=max(q[3],f*(q===p.at(-1)?.66:1.18))
        }else if(court.fringe===3){
          q[0]=lerp(q[0],side*(4.61+.66*abs(i-3)),fade(q[1],174,163))
          q[1]+=2.19*f
          q[2]-=.86*f
        }else q[1]+=1.24*f
      }else{
        q[0]+=[-.004,.197,.118,-.399,.105,.217,.48][i]*f
        q[1]+=[-.25,.472,-.62,-.23,.37,.01,-.47][i]*f
        q[2]-=(.31+.49*fade(abs(q[0]),6,1))*f
        q[3]*=1-.179*f
      }
    }
    const axis=[1,0,-p[3][0]*.112]
    tress(p,axis,head,.814+rand()*.12,.08)
    if(court&&court.fringe!==3){
      const s=i>2?1:-1
      const wisp=p.map(([x,y,z,w],j)=>{
        const k=j/(p.length-1)
        return [x+s*(.44*w+.84*sin(4.1*k+i)),y+.56*cos(i*5+k)*k,z+.64*k,w*.29]
      })
      sheet(wisp,axis,.93,head,pearl,9,.28*s,21)
      thread(wisp.map(([x,y,z])=>[x+s*.09,y,z+.13]),.026,head)
    }
  }
  if(court)for(const side of [-1,1]){
    // Break up the centre part with tapered flyaways, clear of the pupils.
    if(court.fringe===3)for(let i=0;i<4;i++){
      const f=i/3,m=side>0?1:.83
      const tip=side*(i===1?2.9:5.2+f*1.3)
      const path=[[.29*side,175.5,4.6,.19],[.31+side*(.47+.21*f),174.1,8.32,.87-.44*f],
        [.23+side*(.71+1.72*f),171.49,10.38,.919-.44*f],
        [side*(1.79+1.98*f),168.9+.68*f,10.72-.51*f,.894-.41*f],
        [side*(3.147+1.822*f),167.1+.51*f,10.23-.74*f,.619-.277*f],
        [side*(4.19+1.82*f),166.21-(1.48-.815*f)*m,9.77-.42*f,.309-.096*f],
        [tip,i===1?163.95:164.24-f*1.24,9.33-.73*f,.016]]
      tress(path,[1,0,-.34*side],head,.97+.102*f,side*.36,i===2)
    }
    for(let j=0;j<4;j++){
      const f=j/3,shine=j===1
      const path=[[side*3.13,171.48,8.61,.21],[side*5.9,167.8,8.46,.77],
        [side*(6.84-.34*f),163.7,7.21+.63*f,.44],
        [side*(6.3+.48*f),160.99,7.61+.21*f,.31],
        [side*(5.61+2.36*f),159.56-1.77*f,7.89+.51*f,.19],
        [side*(4.08+4.17*f),159.88-4.18*f,7.41,.012]]
      sheet(path,[1,0,-.46*side],1.084,front,shine?carmine:pearl,13,side*.37,31)
      thread(path.map(([x,y,z])=>[x-.15*side,y+.16,z+.17]),.029,front)
    }
  }
  const streak=[[-.98,175.22,4.46,.11],[-2.63,173.57,7.81,.54],[-4.53,170.22,8.34,.72],
    [-5.47,166.48,7.66,.79],[-6.18,163.01,6.07,.76],[-6.27,160.58,5.06,.78],
    [-5.96,157.37,4.49,.88],[-5.69,153.31,4.64,.83],[-5.77,149.13,6.36,.62],
    [-6.13,146.57,7.31,.39],[-5.47,144.48,8.97,.015]]
  if(!court)for(const [i,k] of streak.entries()){
    const f=fade(i,4,10)
    k[0]-=.37*f+.38*sin(PI*f)
    k[1]-=f*2.31
    k[2]+=.95*f
    k[3]*=.84-.08*f
  }
  tress(streak,[1,0,.38],front,.82,.22,true)
  // Narrow overlapping locks bridge the part to the half-up sweep.
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const f=i/4
    tress([[s*.63,174.93,1.06,.19],[s*2.21,175.21-.71*f,1.52-3.12*f,1.18],
      [s*4.69,173.76-.69*f,1.32-4.69*f,1.5],[s*(6.94-1.48*f),171.38+.43*f,-.37-5.37*f,1.61],
      [s*(8.39-2.94*f),167.87+1.91*f,-3.89-4.89*f,1.67],
      [s*(7.29-2.43*f),165.32+1.74*f,-7.66-2.37*f,1.4],
      [s*(4.06-1.6*f),163.71,-11.32,.83],[.16*s,161.22,-12.16,.1]],
      [s*.28,.33,1],head,.78+.11*rand(),s*1.12)
  }
  // Short stray hairs along the hairline, temple and part.
  for(let i=0;i<84;i++){
    const a=rand()*tau,r=rand()
    const path=[]
    for(let j=0;j<7;j++){
      const t=j/6,[x,y,z]=cap(a+.24*sin(PI*t)+t*.61,1-t*(.54+.37*r))
      const v=sin(t*PI)*r
      path.push([x*(1+.135*v),y+v*.91,z*(1+.108*v)])
    }
    thread(path,.021+rand()*.032,head)
  }
  if(court){
    // Separate the face-framing wisps from the back curtain. Sweep out the
    // longer locks before their tips so the silhouette reads in a wide shot.
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const f=j/6,w=rand(),x=side*(6.58+.84*f)
        const path=[[side*3,172,7.1,.2],[x,166+w,6.2-f,.62],
          [x+side*(.25+w),160+f*2,4.98-f*.8,.42],
          [x+side*(1.12+1.81*w),155-3.46*w,5.28+f,.254],
          [x+side*(3.1*f+4.22*w),152-8.11*w,6.47+f*2.3,.107],
          [x+side*(4.61*f+2.79*w),148-10.1*w,7.54+2.21*w,.013]]
        sheet(path,[1,0,-.5*side],.84+.32*rand(),front,j%3?pearl:carmine,14,side*.3,22)
        thread(path.map(([x,y,z])=>[x+.17*side,y,z+.15]),.029,front)
      }
      // Ringlets come forward around the ears, then roll out over the shoulder.
      if(wavy)for(let i=0;i<3;i++){
        const path=[]
        for(let j=0;j<=25;j++){
          const t=j/25,q=t*(10.3+i)+.97*i+.65*side,f=fade(t,0,.42)
          const y=166-(43+6*i+side*3)*t+1.43*f*cos(q)
          const x=side*(7.27+1.22*i+f*(3.86+i+2.24*sin(q)))
          const z=4.42+f*(7.91+4.69*sin(4.06*t)+2.63*cos(q))-.41*i
          path.push([x,y,z,.022+(1.54-i*.17)*sin(PI*t)**.72])
        }
        tress(path,[1,0,-.48*side],front,.88+i*.047,side*.76,i===2)
      }
      if(!court.wind&&!loose)continue
      const full=court.wind||cut==='curls',n=full?12:8
      for(let i=0;i<n;i++){
        const f=i/(n-1),w=rand(),q=rand()*tau,u=rand(),path=[]
        const length=cut==='bob'?23:51+u*24+(full?7:0)
        for(let j=0;j<17;j++){
          const t=j/16,r=sin(t*PI),lift=fade(t,0,.47)
          const wave=q+9.3*t+(full?sin(t*PI)*1.12:0)
          const k=full?1:.34
          const spread=lift*(.61+.39*r)*k
          const x=side*(6+2.44*w+spread*(3.4+14*f+4.1*sin(wave)+4.1*t))
          const y=161.5-t*length+spread*(1+6*f+4.91*cos(wave*.91))
          const z=-4.1-3.63*u-13*lift+spread*(6*sin(wave-.9)+3.9*f)-t*2.4
          path.push([x,y,z,.017+(.79+.76*w)*sin(PI*t)**.84*(1-.41*t)])
        }
        sheet(path,[1,0,.34*side],.71+.37*rand(),hair,i%7?pearl:carmine,13,q*.43,47)
        for(let j=0;j<3;j++)thread(path.map(([x,y,z,r])=>[x+side*(r+.55*j),y+.31*j,z+.42*j]),.034+rand()*.037,hair)
      }
    }
    return
  }
  // Separate the painted streak into locks of different lengths with a sliver of silver between them.
  for(const side of [-1,1]){
    sheet(streak.map(([x,y,z,w],j)=>{
      const t=j/10,k=sin(PI*t)
      return [x+w*side*.84+side*1.16*t*t,y-2.42*side*t*t,z+.24*k+.46*t,w*(.21+.139*k)]
    }),[1,0,.41],.85,front,side<0?carmine:pearl,14,side*.31,41)
    for(let i=0;i<4;i++){
      const a=[0,.168,.574,1][i],f=side
      const path=[[side*3.42,171.52,7.64,.03],[side*(5.01+.62*a),168.89,7.94-.61*a,.227],
        [side*(6.41+.43*a),163.96,6.51-.62*a,.24],
        [side*(6.78+1.58*a),158.39,5.11+.37*a,.226],
        [side*(6.82+1.55*a),154.31-1.33*a,5.6+.79*a,.179],
        [side*(9.74+2.71*a),148.06-4.22*a,8.13-.78*a,.141],
        [side*(10.87+3.96*a),143.98-6.42*a,9.11-2.52*a,.103],
        [side*(10.12+3.26*a+.45*sin(2.5*i+side)),140.47-7.11*a+1.56*sin(i*2.25+side),10.33-1.64*a,.008]]
      sheet(path,[1,0,-f*.4],.98,front,i===0&&side<0?carmine:pearl,17,f*.23,32)
      thread(path.map(([x,y,z])=>[x+.27*f,y,z+.149]),.034,front)
    }
    // A few broken curls outside the waist silhouette.
    for(let i=0;i<5;i++){
      const a=i*.16,f=side*(1-.17*i),curl=sin(i*2.53+side)
      const path=[[5*side,159,-10,.04],[side*(9.1+1.9*a),148,-11.81-5*a,.31],
        [side*(11.86+2.13*a),136,-15.1-4.51*a,.38],
        [side*(16.88+6*a+1.26*curl),128-8*a,-18.2-3.24*a,.29],[side*(18.43+5.91*a-1.1*curl),117-9.72*a,-19.36-3.63*a,.24],
        [side*(14.14+5.76*a+.42*curl),106-8.31*a+3.62*curl,-21-1.31*a,.199],
        [side*(8.34+6.63*a-3.52*curl),98-10.36*a+5.64*curl,-20.85-4.49*a,.012]]
      sheet(path,[1,0,f],.917,hair,side<0&&i===2?carmine:i<2?pearl:wisp,14,f*.74,32)
    }
  }
  for(const [i,p] of bangs.entries()){
    if(!i||i===6)continue
    for(const side of [-1,1]){
      const path=p.map(([x,y,z,w],j)=>{
        const end=j/(p.length-1)
        return [x+side*(.85*w+.22*end),y+.57*sin(i*1.47+side)*end,z+.37*w+.12*end,.019+.68*w*end*(1-end)]
      })
      sheet(path,[1,0,-p[3][0]*.1],.94,head,pearl,15,.057,26)
    }
  }
  const satin=print(tex.bow,.44,.14)
  // Anchor the knot in the swept hair. The ribbons inherit head motion at the seam only.
  add(ellipsoid(4.06,162.4,-12.44,1.91,1.586,2.78,14),silk,head)
  for(const s of [-1,1]){
    const fold=(u,v)=>{
      const pleat=sin(v*14+1.2*u)
      const x=s*(.64+u*(8.09+.63*sin(v*PI)))
      const y=161.44+(.62+u*4.02)*(2*v-1)+.78*sin(u*2)-1.09*u*u
      const z=-13.41+.035*x*x-(.72+1.47*sin(v*PI))*sin(PI*u)-.53*u*pleat
      return [x+4.13,y+.92,z+x*.147-.86,(354-s*(17+200*u))/720,1-lerp(192+50*u,162-75*u,v)/720]
    }
    add(grid(29,22,fold),satin,head)
    const tail=(u,v)=>{
      const x=s*(.34+u*(.61+1.16*fade(v,0,.21)+sin(v*PI)*2.84)+2.57*v)
      const y=161.37-v*(17.66-3.96*u+.87*cos(7*u)+.782*s)
      const z=-13.71-6.72*v-1.09*fade(v,0,.21)*sin(2.44*PI*u+v*2)+.083*x
      const fold=sin(v*PI),px=354-s*(47+fold*38+(u-.5)*(37+38*fold)+12*v)
      return [x+4.13,y+.92,z+x*.147-.86,px/720,1-(190+(s>0?310:196)*v)/720]
    }
    const ribbon=y=>[ribbons[s<0?0:1],head,fade(y,156.61,162.47)]
    add(grid(17,26,tail),satin,ribbon)
    for(const edge of [0,1]){
      const inset=edge?-.043:.043
      const binding=([x,y,z])=>[x,y,z-.104]
      const rim=t=>binding(fold(t,edge+inset))
      const drop=t=>binding(tail(edge+inset,t))
      const points=fn=>Array.from({length:28},(_,i)=>fn(i/27))
      add(tube(points(rim),.061,5,28),gold,head)
      add(tube(points(drop),.078,5,28),gold,ribbon)
      add(grid(2,27,(u,v)=>binding(tail(edge+inset*(1+2.23*u),v))),silk,ribbon)
      add(grid(27,2,(u,v)=>binding(fold(u,edge+inset*(1+v*2.03)))),silk,head)
    }
  }
  add(grid(26,17,(u,v)=>{
    const a=u*tau,f=(2*v-1)
    const w=(1+.17*f*f+.105*sin(10*v+a))*sqrt(1-f**10)
    return [4.13+f*1.27+.16*sin(a),162.38+1.28*w*sin(a),-14.62-.93*w*cos(a)+.16*f,
      (354-18*f)/720,1-(176-23*sin(a))/720]
  },true),satin,head)
  // The same moon clasp sits in two planes, across the right temple and over the knot.
  function moon(cx,cy,cz,angle,size){
    const c=cos(angle),s=sin(angle)
    const at=(x,y,z)=>[cx+size*(c*x+s*z),cy+size*y,cz+size*(c*z-s*x)]
    const line=(f,r=.067)=>add(tube(Array.from({length:26},(_,i)=>at(...f(i/25))),r*size,6,26),gold,head)
    const gem=(x,y,z,w,h,d,m)=>add(ellipsoid(0,0,0,w*size,h*size,d*size,12).rotateY(angle).translate(...at(x,y,z)),m,head)
    add(grid(41,10,(u,v)=>{
      const a=(u-.5)*4.24-.39,k=sin(u*PI),r=1.67-.61*k*v
      return at(-r*cos(a),r*sin(a),.16*sin(PI*v)*k)
    }),gold,head)
    line(t=>[-1.66*cos((t-.5)*4.24-.39),1.66*sin((t-.5)*4.24-.39),.013])
    for(const x of [-1,1])line(t=>[x*.49*sin(t*PI),2.73*(t-.5),.09])
    gem(0,.06,.09,.425,.68,.32,gold)
    gem(0,.06,.226,.327,.52,.32,ruby)
    for(const [x,y,r] of [[.93,1.32,.163],[1.47,.73,.092],[-.33,-1.99,.14]]){
      gem(x,y,.04,r,1.93*r,r,gold)
      gem(x,y,.04,1.62*r,.61*r,r,gold)
    }
  }
  moon(7.49,166.7,6.27,.81,.948)
  moon(4.13,162.38,-15.82,PI+.14,1.063)
  for(const side of [-1,1]){
    // Chain and a faceted drop set just ahead of the ear.
    const x=side*8.23,z=1.99
    add(tube([[side*7.21,160.1,.55],[x,159.34,1.29],[x,157.48,z]],.085,6,12),gold,head)
    for(const [y,r] of [[159.11,.256],[158.34,.141],[157.55,.214]])
      add(ellipsoid(x,y,z+(157.5-y)*.339,r,r,r,10),gold,head)
    const drop=(a,t,r)=>[x+r*cos(a)*.48*t**.61*sin(PI*t),157.47-t*2.76,z+r*sin(a)*.48*t**.61*sin(PI*t)]
    add(grid(10,6,(u,v)=>drop(u*tau,v,1),true),ruby,head)
    for(const a of [0,PI])add(tube(Array.from({length:9},(_,i)=>drop(a,i/8,1.18)),.059,5,12),gold,head)
  }
}
