import * as T from './vendor/three.js'
import {dryShader,groundReceiverTest,mirrorFadeEnd,registerDepthSortedDust} from './ground-reflection.js'
import {V,random} from './geometry.js'

const noise=`
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`
// Long, wind-sheared layers in world space. The same cloud crosses the
// sky, the clock and the royal chamber even as the viewer moves below it.
const ridgeMist=noise+`
float vapour(vec3 eye,vec3 ray,float distanceToSurface,float time){
  if(ray.y<.035||distanceToSurface<174.||eye.y>378.)return 0.;
  float hit=(273.-eye.y)/ray.y;
  vec2 uv=(eye.xz+hit*ray.xz)*vec2(.0042,.0091)+vec2(-.006,.002)*time;
  float cloud=.52*noise2(uv)+.3*noise2(uv*2.71)+.18*noise2(uv*7.48);
  float depth=eye.z+hit*ray.z+(.5-cloud)*231.;
  float bank=smoothstep(-1080.,-842.,depth)*(1.-smoothstep(-744.,-557.,depth));
  return bank*smoothstep(.21,.67,cloud)*smoothstep(hit-126.,hit+65.,distanceToSurface);
}
`
const vertex=`
varying vec3 P, N, tint;
varying vec2 UV;
uniform float time;
void main(){
  mat3 m=mat3(instanceMatrix);
  vec3 pos=position,dir=normal;
  #ifdef TURN
    float turn=time*.31/max(.54,length(m[0]));
    mat2 rotor=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    pos.xy=rotor*pos.xy;
    dir.xy=rotor*dir.xy;
  #endif
  vec4 world=instanceMatrix*vec4(pos,1.);
  N=normalize(m*(dir/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  tint=instanceColor;
  #ifdef USE_COLOR
    tint*=color;
  #endif
  UV=uv;
  #ifdef DRAPE
    world.xyz+=N*(sin(world.y*3.8+world.x*.8+time*1.77)*.067+.073*sin(world.x*2.7+time*1.09))*pow(1.-uv.y,1.2);
  #endif
  #ifdef FLAME
    float phase=instanceMatrix[3].x*14.72+instanceMatrix[3].z*11.9;
    float flicker=sin(8.4*time+phase)+.5*sin(19.63*time+phase*.481);
    world.y+=flicker*.128*uv.y;
    world.x+=sin(4.5*time+uv.y*3.+phase)*.134*uv.y*uv.y;
    world.z+=cos(7.1*time+phase)*.1*uv.y;
  #endif
  #ifdef PETAL
    vec3 origin=instanceMatrix[3].xyz;
    float seed=origin.x*17.31+origin.z*8.69;
    float ph=fract(seed+time*(.066+.021*sin(seed)));
    float turn=seed+time*2.87+.81*sin(time*3.31+seed);
    mat2 spin=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    vec3 local=world.xyz-origin;
    local.yz=spin*local.yz;
    N.yz=spin*N.yz;
    float size=smoothstep(0.,.08,ph)*(1.-smoothstep(.93,1.,ph))*smoothstep(.72,1.31,distance(cameraPosition,origin+vec3(0.,6.*(1.-ph),0.)));
    vec3 drift=vec3(.67*sin(time*.85+seed)+1.98*(ph-.5),6.*(1.-ph)+.099*sin(turn),.69*cos(time*.74+seed));
    world.xyz=origin+drift+local*size;
  #endif
  P=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragment=`
varying vec3 P,N,tint;
varying vec2 UV;
uniform sampler2D pattern,mirror,depthMap;
uniform mat4 mirrorMatrix,lightMatrix;
uniform vec3 moon,lamps[10],torchPos,torchDir,hero,haze;
uniform float tapers[10];
uniform vec3 cutaway;
uniform float district;
uniform float time,torch,limit,wet,plane,shadowSize,indoors,depthOnly;
`+ridgeMist+`
float visible(vec3 p){
  vec3 coord=(lightMatrix*vec4(p,1.)).xyz*.5+.5;
  float border=max(abs(coord.x-.5),abs(coord.y-.5));
  if(border>.499||shadowSize<1.)return .8;
  float sun=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    float d=texture2D(depthMap,coord.xy+vec2(float(i),float(j))/shadowSize).r;
    sun+=smoothstep(-.00031,.00025,d-coord.z+.00023);
  }
  return mix(sun/9.,.76,smoothstep(.41,.5,border));
}
float shine(vec3 n,vec3 l,vec3 v,float gloss){
  return pow(max(0.,dot(normalize(l+v),n)),gloss);
}
void main(){
  if(P.y<limit) discard;
  vec3 n=normalize(N);
  if(!gl_FrontFacing)n=-n;
  vec3 dir=cameraPosition-P;
  float dist=length(dir);
  // Only cut foreground masonry in the main follow view. Measure in the
  // vertical plane through the player so a rail below the aim point counts too.
  if(cutaway.y>0.&&limit<plane&&dist<8.&&P.y>hero.y-.52){
    vec3 arm=cameraPosition-hero,rel=P-hero;
    float reach=max(.001,length(arm.xz)),along=dot(rel.xz,arm.xz)/reach;
    float t=along/reach;
    float tread=dot(rel.xz,cutaway.xz)+.02+.16*step(.01,dot(cutaway.xz,cutaway.xz));
    float sill=max(mix(-.46,arm.y-.14,t),tread);
    if(along>0.&&t<1.&&rel.y>sill){
      float side=length(rel.xz-t*arm.xz);
      if(side<mix(cutaway.y,1.5,t)&&rel.y<mix(2.12+cutaway.y,arm.y+1.5,t))discard;
    }
  }
  // The first of two draws of large masonry: every discard above, then depth alone.
  if(depthOnly>0.){gl_FragColor=vec4(0.);return;}
  vec3 v=dir/dist;
  bool avenue=district<=1.&&(P.x<140.||P.z< -39.);
  vec3 albedo=tint;
  vec3 extra=vec3(0.);
  float gloss=26.,spec=.048,ao=1.,puddle=0.;
  vec2 coord=UV;
  #ifdef ROCK
    vec3 axis=abs(N);
    coord=axis.y>max(axis.x,axis.z)?P.xz:axis.z>axis.x?P.xy:P.zy;
    coord*=.277;
  #endif
  #ifdef FLOOR
    coord=P.xz*.316;
    #ifndef SEAL
      if(district==4.){
        vec2 square=floor(mat2(1.,1.,-1.,1.)*P.xz/1.344);
        albedo*=mix(vec3(.46,.29,.37),vec3(1.77,1.51,1.49),mod(square.x+square.y,2.));
      }
    #endif
    #ifdef SEAL
      coord=UV;
    #endif
  #endif
  #ifdef ORNAMENT
    coord=UV;
  #endif
  #ifdef MARBLE
    coord=P.xz*.64+P.y*.321;
  #endif
  #ifdef TEXTURED
    #ifdef RUBY
      // Emissive lancets use a single pane across the full [-1,1] arch.
      if(tint.r>1.)coord.x=coord.x*.5+.5;
    #endif
    vec3 tex=texture2D(pattern,coord).rgb;
    #ifdef GLASS
      extra=tex*vec3(.9,1.41,1.76)*.83;
      #ifdef RUBY
        extra=tex.bgr*vec3(1.26,.46,.581);
        if(tint.r>1.)extra=tint*(.23+2.42*tex.bgr)+vec3(1.,.59,.31)*tex.r*tex.g;
      #endif
      albedo*=.17;
    #else
      albedo*=tex;
    #endif
    #if defined(ROCK) || defined(FLOOR) || defined(MARBLE) || defined(ORNAMENT)
      vec2 stepSize=vec2(.00127,0.);
      float ht=dot(tex,vec3(.28,.57,.15));
      vec2 grad=vec2(ht-texture2D(pattern,coord+stepSize).g,ht-texture2D(pattern,coord+stepSize.yx).g);
      vec3 right=abs(n.x)>.69?vec3(0,0,1):vec3(1,0,0);
      vec3 up=abs(n.y)>.7?vec3(0,0,1):vec3(0,1,0);
      #ifdef FLOOR
        float puddleMask=noise2(P.xz*1.07)*.63+noise2(P.xz*2.81)*.23+noise2(P.xz*11.)*.14;
        puddle=smoothstep(.434,.535,puddleMask)*smoothstep(.022,.082,ht)*wet;
        float edge=max(abs(fract(P.x/7.6+.5)-.5),abs(fract(P.z/7.6+.5)-.5));
        float vicinity=distance(P.xz,hero.xz);
        ao=(1.-.15*smoothstep(.39,.5,edge))*(1.-.79*exp(-vicinity*vicinity*5.3));
        albedo*=.93-.31*puddle;
        gloss=66.+puddle*125.;
        spec=.28+puddle*.54;
        grad*=mix(.88,.085,puddle);
        #ifdef SEAL
          grad*=.28;
          albedo*=1.21;
          albedo.r+=.033*ht;
          extra+=tex*vec3(.21,.14,.08)*(.86+.19*cos(time*1.7-length(UV-.5)*28.));
        #endif
        grad+=.0055*vec2(sin(42.*P.x+6.3*P.z+time*.46),sin(76.*P.z+sin(18.*P.x)+time*.93));
      #else
        ao=.85+.15*smoothstep(.03,.27,ht);
        albedo*=.84+.28*noise2(P.xz*.69+P.y*.232);
        spec=.07;
      #endif
      n=normalize(n+(right*grad.x+up*grad.y)*min(2.28,14./max(1.,dist)));
    #endif
  #endif
  #ifdef PICTURE
    extra=albedo*.22;
    spec=.11;
  #endif
  #if defined(CARPET) && defined(TEXTURED)
    spec=.029;
    if(district==1.)albedo=tint*(.86+2.09*tex.r);
    else if(district<0.)albedo=tint*(.34+1.47*tex.r);
    else albedo*=1.31;
    ao*=1.-.79*exp(-dot(P.xz-hero.xz,P.xz-hero.xz)*5.3);
  #endif
  #ifdef JOINERY
    vec2 surface=abs(n.y)>.7?P.xz:vec2(P.x+P.z,P.y);
    if(UV.x<-.5){
      float knot=noise2(surface*vec2(1.2,3.3));
      albedo*=.84+.31*noise2(vec2(surface.x,27.*surface.y+3.*knot));
      spec=.055;
    }else if(UV.x>.8){
      albedo*=.69+.33*noise2(surface*12.);
      spec=.63;
      gloss=72.;
    }else if(UV.x>.2){
      albedo*=1.08+.14*noise2(surface*42.);
      spec=.043;
    }else{
      albedo*=.74+.43*noise2(surface*16.);
      spec=.12;
    }
  #endif
  #ifdef BRASS
    gloss=78.;
    spec=.77;
    albedo*=.53+.56*noise2(P.xy*47.2+P.zy*2.);
    if(avenue){
      vec2 metal=P.xy+P.zy*vec2(.81,.34);
      float age=.58*noise2(metal*1.6)+.42*noise2(metal*9.);
      if(tint.g>tint.r)albedo=mix(albedo,vec3(.47,.22,.083),.56*smoothstep(.56,.82,age));
      if(district<0.)albedo=mix(albedo,vec3(.03,.28,.22),.54*smoothstep(.56,.8,age));
      albedo*=.58+age*.78;
      gloss=50.;
    }
  #endif
  #ifdef DRAPE
    spec=.089;
    if(UV.y<.035*hash(vec2(floor(UV.x*123.),3.))+.079*pow(abs(2.*UV.x-1.),.35))discard;
  #endif
  float cosine=max(0.,dot(n,moon));
  float shadow=visible(P+N*.012);
  float fres=pow(1.-max(0.,dot(n,v)),3.);
  vec3 fill=mix(vec3(.086,.08,.109),vec3(.253,.367,.563),n.y*.5+.5);
  vec3 lit=fill*ao*mix(vec3(1.),haze,.45);
  vec3 silver=vec3(.58,.84,1.22);
  if(avenue){
    lit=ao*mix(vec3(.068,.103,.183),vec3(.259,.416,.742),n.y*.5+.5);
    silver=vec3(.68,.92,1.56);
    lit+=vec3(.147,.214,.331)*max(0.,dot(n,vec3(-.34,.11,.93)));
    // Moonlit ribs and roof edges stay legible against the indigo stone.
    float skyLight=smoothstep(5.,76.,P.y);
    lit*=mix(vec3(1.),vec3(.64,.69,.76),skyLight);
    lit+=vec3(.498,.73,1.286)*skyLight*max(0.,dot(n,vec3(-.81,.42,-.33)));
    extra+=fres*fres*vec3(.036,.06,.119)*skyLight;
    #ifdef BRASS
      extra+=fres*vec3(.45,.285,.135);
    #endif
  }
  // The cellar loses its blue skylight over the first two flights.
  // Leave the local oil lamps, torches and brazier highlights intact.
  lit*=mix(vec3(1.),vec3(.62,.43,.36),indoors);
  silver*=1.-.9*indoors;
  lit+=silver*(.13+1.23*shadow)*cosine;
  extra+=silver*shine(n,moon,v,gloss)*shadow*spec*1.5;
  extra+=fres*spec*vec3(.096,.154,.224);
  for(int i=0;i<10;i++){
    vec3 gap=lamps[i]-P;
    float falloff=dot(gap,gap);
    if(falloff>39.)continue;
    vec3 l=normalize(gap);
    vec3 flux=(district<0.&&tapers[i]<.5?vec3(.19,1.08,.89):vec3(1.,.365,.119))*(1.-smoothstep(6.,39.,falloff))*(2.39+.101*sin(time*8.34+lamps[i].z))/(.27+falloff);
    lit+=flux*(.12+max(0.,dot(n,l)));
    extra+=spec*flux*shine(n,l,v,gloss)*1.49;
  }
  if(torch>.0){
    vec3 diff=torchPos-P,l=normalize(diff);
    float d=dot(diff,diff),focus=dot(-l,torchDir);
    vec3 light=vec3(1.,.774,.506)*torch*(.055+.945*smoothstep(.79,.99,focus))*42./(3.+d);
    lit+=light*(.24+.76*max(0.,dot(n,l)));
    extra+=light*spec*shine(n,l,v,gloss);
  }
  vec3 color=lit*albedo*ao+extra;
  #ifdef FLOOR
    vec4 screen=mirrorMatrix*vec4(P,1.);
    vec2 st=screen.xy/screen.w*.5+.5;
    float mirrorAmount=wet*(1.-smoothstep(.06,${mirrorFadeEnd},abs(P.y-plane)))*smoothstep(0.,.065,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
    if(mirrorAmount>0.){
      st+=n.xz*vec2(.042,.133)/(1.+dist*.154);
      vec3 reflection=texture2D(mirror,st).rgb;
      color=mix(color,reflection*vec3(.79,.86,.97),mirrorAmount*(.06+puddle*.45+fres*.25));
    }
  #endif
  #ifdef FLAME
    float burn=clamp(UV.y+.104*sin(time*7.87+P.y*7.54)+.134*noise2(P.xz*10.),0.,1.);
    color=mix(vec3(7.,3.2,.477),tint*1.96,smoothstep(.32,1.,burn));
    color+=vec3(2.51,.95,.309)*pow(max(0.,dot(n,v)),3.);
  #endif
  #ifdef TIDE
    float run=smoothstep(.3,.98,1.-abs(n.y));
    vec2 flow=mix(P.xz,vec2(P.x+P.z,P.y),run);
    vec2 samplePoint=flow*vec2(4.,2.)+vec2(.24,1.18+run*3.9)*time;
    float wakes=noise2(samplePoint+noise2(flow*2.3-time))+.65*noise2(2.*samplePoint);
    float foam=pow(min(1.,wakes*.74),5.)+run*.13;
    vec3 foamLight=district==0.&&tint.r>tint.g*2.?vec3(.55,.066,.07):vec3(.48,1.37,1.54);
    color=mix(color,tint*(.14+.21*wakes)+foamLight*foam,.82);
  #endif
  #ifdef LUMEN
    color=tint*(1.+.099*sin(time*9.+P.x*2.47+P.z*2.08));
  #endif
  #ifdef VISTA
    color=albedo;
    #ifdef PORTAL
      float rim=length((UV-.5)*vec2(4.44,2.));
      color+=vec3(.09,.2,.29)*pow(rim,4.)*(1.3+.64*sin(time*2.46-rim*28.));
    #endif
  #endif
  // Keep valley fog at street level instead of pulling it up to the player
  // when looking down from the ninety-metre redoubt.
  float datum=avenue?min(plane,0.):plane;
  float valley=1.-smoothstep(avenue?-26.:-6.,1.4,P.y-datum);
  float ground=1.-smoothstep(-.28,1.53,P.y-datum);
  float drift=noise2(P.xz*.18+time*vec2(.046,-.025));
  float density=.000479+.00014*drift;
  if(avenue)density*=.0024;
  float fog=(1.-exp(-density*dist*dist))*.79;
  fog+=ground*.36*smoothstep(1.,18.,dist)*drift+.11*valley;
  vec3 mist=mix(vec3(.034,.066,.127),vec3(.092,.173,.317),smoothstep(-.22,.6,-v.y));
  if(avenue){
    float horizon=1.-smoothstep(0.,.47,abs(v.y+.06));
    mist=mix(vec3(.036,.062,.136),vec3(.099,.177,.309),horizon);
    float height=P.y-datum;
    fog+=.39*(1.-smoothstep(-7.,43.,height))*smoothstep(35.,278.,dist);
    fog+=.13*smoothstep(25.,185.,dist)+.17*(1.-smoothstep(-31.,.9,height));
    // Keep the palace above the cloud bank legible at over 1.3 km.
    fog*=1.-.37*smoothstep(530.,756.,height);
    float backlight=smoothstep(.08,.41,-v.y)*smoothstep(120.,570.,dist);
    mist=mix(mist,vec3(.187,.257,.51),.43*backlight);
    if(plane<0.)mist=mix(mist,vec3(.013,.033,.045),smoothstep(0.,29.,-plane));
  }
  #if defined(GLASS) || defined(LUMEN)
    fog*=avenue?mix(.51,.77,smoothstep(344.,804.,dist)):.51;
  #endif
  mist+=vec3(.041,.068,.107)*valley;
  mist=mix(mist,vec3(.021,.016,.027),indoors);
  fog+=indoors*.74*smoothstep(12.,56.,dist);
  color=mix(color,mist*haze,min(.96,fog));
  if(avenue){
    float veil=(1.-indoors)*vapour(cameraPosition,-v,dist,time)*mix(.86,.41,smoothstep(371.,425.,P.y));
    color=mix(color,vec3(.233,.345,.616),veil);
  }
  gl_FragColor=vec4(color,1.);
}`

export function lighting(scene,tex){
  const U={haze:{value:V(1,1,1)},district:{value:0},pixels:{value:1},time:{value:0},limit:{value:-200},torch:{value:0},torchDir:{value:V()},torchPos:{value:V()},lamps:{value:Array.from({length:10},()=>V(0,-80,0))},moon:{value:V(.67,.83,-.63).normalize()},hero:{value:V()},mirror:{value:null},depthMap:{value:null},mirrorMatrix:{value:new T.Matrix4()},lightMatrix:{value:new T.Matrix4()},wet:{value:1},plane:{value:0},shadowSize:{value:0}}
  U.cutaway={value:V()}
  U.indoors={value:0}
  U.depthOnly={value:0}
  U.tapers={value:new Float32Array(10)}
  const make=(flags,map)=>{
    if(map){map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true}
    const defines={}
    for(const key of flags.split(' '))defines[key]=1
    if(map)defines.TEXTURED=1
    const m=new T.ShaderMaterial({defines,uniforms:{...U,pattern:{value:map||null}},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
    return defines.FLOOR||defines.SEAL?m:dryShader(m)
  }
  // Two draws for broad masonry: depth alone, then colour against that finished depth. Both keep the
  // program of the plain surface, switched by a uniform: only then do they land on the same depth, bit
  // for bit, on every driver. With depth already in place the colour draw writes none, so the GPU may
  // drop hidden pixels before shading even though the program can discard.
  const early=new Map()
  function twice(m){
    const {defines,vertexShader,fragmentShader,side}=m
    const copy=(options,uniforms)=>new T.ShaderMaterial({defines,vertexShader,fragmentShader,side,uniforms:{...m.uniforms,...uniforms},...options})
    early.set(m,{depth:dryShader(copy({colorWrite:false},{depthOnly:{value:1}})),colour:copy({depthWrite:false})})
    for(const copy of Object.values(early.get(m)))copy.userData.plain=m
    if(!defines.FLOOR)dryShader(early.get(m).colour)
    return m
  }
  const surfaces={
    enamel:Object.assign(make('JOINERY'),{vertexColors:true}),
    fracture:Object.assign(make('ORNAMENT JOINERY',tex.slate),{vertexColors:true}),
    stone:twice(make('ROCK',tex.wall)),edge:make('MARBLE',tex.slate),trim:make('ORNAMENT',tex.carving),
    flame:make('FLAME'),turn:make('BRASS TURN'),tide:make('TIDE'),floor:twice(make('FLOOR',tex.slate)),seal:make('FLOOR SEAL',tex.sigil),bronze:make('BRASS'),plain:make('PAINT'),glow:make('LUMEN'),falling:make('PETAL'),
    glass:make('GLASS',tex.glass),ruby:make('GLASS RUBY',tex.glass),cloth:make('DRAPE',tex.banner),carpet:make('CARPET',tex.velvet),
    triumph:make('VISTA',tex.triumph),westview:make('VISTA PORTAL',tex.westview),eastview:make('VISTA PORTAL',tex.eastview),
    artworks:[0,1,2,3].map(i=>make('PICTURE',tex['painting'+i]))
  }
  surfaces.steps=[...early.values()].flatMap(Object.values) // these outlive a district too
  const sky=new T.Mesh(new T.SphereGeometry(144,64,24),new T.ShaderMaterial({
    uniforms:{time:U.time,indoors:U.indoors,haze:U.haze,district:U.district,vesper:{value:tex.vesper},image:{value:tex.night},stage:{value:0}},side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
    fragmentShader:ridgeMist+`varying vec3 ray;uniform vec3 haze;uniform sampler2D image,vesper;uniform float stage,district,time,indoors;
    void main(){
      vec3 d=normalize(ray);
      float a=atan(d.x,-d.z)-(stage>.5?0.:.91);
      a=atan(sin(a),cos(a));
      float alt=asin(clamp(d.y,-1.,1.))+(stage>.5?.083:0.);
      if(district<=1.&&stage<.5){
        float az=atan(d.x,-d.z);
        float t=.164+.83*alt;
        if(t>.72)t=.72+.275*(1.-exp(-3.64*(t-.72)));
        vec2 st=vec2(1.-abs(mod(.554+az*.63662,2.)-1.),clamp(t,.003,.997));
        vec3 night=texture2D(vesper,st).rgb;
        vec3 moon=normalize(vec3(.279,.592,-1.));
        float r=distance(d,moon),glow=exp(-r*8.);
        float lit=dot(night,vec3(.259,.58,.161));
        // A single eclipsed moon, independent of the panorama's wrapped edges.
        float disk=1.-smoothstep(.046,.048,r);
        float eclipse=smoothstep(.039,.041,distance(d,normalize(moon+vec3(.013,.006,0.))));
        night=night*1.33+vec3(.235,.36,.692)*(.12+1.57*lit)*glow;
        night+=vec3(.726,1.12,1.58)*disk*(.19+2.81*eclipse)*(.45+lit);
        // Blend into a polar projection before the azimuth degenerates.
        vec3 zenith=texture2D(vesper,vec2(.352,.684)+d.xz*.34).rgb;
        night=mix(night,zenith*.54+vec3(.006,.014,.041),smoothstep(.696,1.28,alt));
        night=mix(vec3(.021,.043,.087),night,smoothstep(-.198,-.047,alt));
        night=mix(night,vec3(.233,.345,.616),vapour(cameraPosition,d,3100.,time)*.86);
        gl_FragColor=vec4(mix(night,vec3(.008,.007,.014),indoors),1.);
        return;
      }
      float u=.5+a/1.468;
      if(abs(a)>.726){
        float strip=.341+.151*cos((abs(a)-.726)*4.58);
        u=.5+sign(a)*strip;
      }
      float cloud=alt+smoothstep(.54,1.,abs(a))*(.041*sin(a*5.+alt*8.)+.019*cos(a*9.-alt*5.)+.013*sin(a*14.));
      vec2 uv=clamp(vec2(u,.277+(cloud+.073)/.4893),.002,.998);
      vec3 bg=texture2D(image,uv).rgb;
      bg=mix(bg,texture2D(image,vec2(1.-uv.x,uv.y)).rgb,.5*smoothstep(2.71,3.141593,abs(a)));
      bg*=1.09+smoothstep(.59,.96,bg.b)*1.6;
      float fade=smoothstep(.188,.297,alt);
      bg=mix(bg,vec3(.005,.012,.034),fade);
      bg=mix(bg,vec3(.039,.077,.136),1.-smoothstep(-.23,-.082,alt));
      bg=bg*haze+max(vec3(0.),haze-1.)*bg.b*.28;
      if(stage>1.5)bg=mix(bg,vec3(bg.b*1.67,bg.g*.25,bg.r*.38),smoothstep(.04,.28,bg.b));
      gl_FragColor=vec4(bg,1.);
    }`
  }))
  dryShader(sky.material)
  sky.frustumCulled=false;sky.renderOrder=-10
  scene.add(sky)
  return {U,surfaces,sky,early,gateSun:{}}
}

// Dust motion is shader-only and bounded to <0.88 units. Keep points in
// their original additive-blend order, but don't submit whole blocks that
// lie outside the shader's depth range in this actual (main or mirror) view.
function depthLimitDust(points){
  const g=points.geometry,positions=g.attributes.position.array,n=positions.length/3
  if(n<2048)return
  const step=128,boxes=[],mask=new Uint8Array(Math.ceil(n/step)).fill(2)
  const index=new T.BufferAttribute(n>65535?new Uint32Array(n):new Uint16Array(n),1)
  index.setUsage(T.DynamicDrawUsage);g.setIndex(index)
  for(let start=0;start<n;start+=step){
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for(let i=3*start,end=3*Math.min(n,start+step);i<end;i+=3){
      const x=positions[i],y=positions[i+1],z=positions[i+2]
      x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z)
      x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z)
    }
    boxes.push((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,(x1-x0)/2,(y1-y0)/2,(z1-z0)/2)
  }
  let filled=0,px=NaN,py=NaN,pz=NaN,pt=NaN
  points.onBeforeRender=(_renderer,_scene,camera)=>{
    const m=camera.matrixWorldInverse.elements,x=m[2],y=m[6],z=m[10],t=m[14]
    if(x===px&&y===py&&z===pz&&t===pt)return
    px=x;py=y;pz=z;pt=t
    const ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z)
    let changed=false
    for(let i=0,k=0;i<mask.length;i++,k+=6){
      const center=x*boxes[k]+y*boxes[k+1]+z*boxes[k+2]+t
      const radius=ax*boxes[k+3]+ay*boxes[k+4]+az*boxes[k+5]
      const keep=+(center+radius>=-43&&center-radius<=1)
      if(keep!==mask[i]){mask[i]=keep;changed=true}
    }
    if(!changed)return
    // Every packed block is a run of consecutive indices. Only the last source
    // block can be short, and it is always last in the packed result too.
    const out=index.array
    let written=0,first=n,last=0
    for(let b=0;b<mask.length;b++)if(mask[b]){
      const begin=b*step,end=Math.min(n,begin+step)
      if(written<filled&&out[written]===begin){written+=end-begin;continue}
      first=Math.min(first,written)
      for(let i=begin;i<end;i++)out[written++]=i
      last=written
    }
    filled=Math.max(filled,written)
    g.setDrawRange(0,written)
    // Three clears this range on upload. Several camera passes may run first.
    const pending=index.updateRanges[0]
    if(pending&&written&&pending.start+pending.count>written){
      // Don't upload an invisible tail. Treat its slots as unknown until they
      // re-enter the draw. Keep a nonempty range: zero ranges means full upload.
      filled=written
      pending.start=Math.min(pending.start,written-1)
      pending.count=written-pending.start
    }
    if(!last)return // A shorter draw can reuse the entire resident prefix.
    if(pending){
      const start=Math.min(pending.start,first)
      pending.count=Math.max(pending.start+pending.count,last)-start
      pending.start=start
    }else index.addUpdateRange(first,last-first)
    index.needsUpdate=true
  }
  registerDepthSortedDust(points)
}

// The light around each wick, airborne dust and scattered window light
// write no depth, so the same geometry can be drawn into the floor mirror.
export function atmosphere(scene,map,world,U,fieldAirMaterials={}){
  const rand=random(118)
  const material=(vertexShader,fragmentShader)=>dryShader(new T.ShaderMaterial({
    uniforms:{time:U.time,limit:U.limit,pixels:U.pixels},
    vertexShader,fragmentShader,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true
  }))
  function install(mesh){
    mesh.frustumCulled=false
    mesh.layers.enable(2)
    scene.add(mesh)
  }
  function lights(positions,sizes,embers){
    const g=new T.BufferGeometry()
    g.setAttribute('position',positions)
    g.setAttribute('size',sizes)
    const key=embers?"ember":"dust"
    const shader=fieldAirMaterials[key]??=material(`
      uniform float time,limit,pixels;
      attribute float size;
      varying vec3 intensity;
      void main(){
        vec3 p=position;
        float phase=p.x*19.71+p.z*13.+p.y*1.4;
        float width;
        #ifdef EMBER
          float flutter=.9+.095*sin(time*5.4+phase)+.085*sin(time*11.64+phase*.89);
          p.y+=.007*flutter;
          width=size*.87;
          intensity=vec3(1.,.376,.077)*flutter;
        #else
          p+=vec3(.54*sin(phase+time*.35),.58*sin(time*.3+phase*.43),.37*sin(time*.56+phase));
          width=size;
          intensity=mix(vec3(.24,.37,.63),vec3(1.1,.63,.31),.52+.48*sin(phase))*(.65+.55*sin(phase+time*1.32));
        #endif
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(width*pixels*projectionMatrix[1][1]/max(.18,-2.*mv.z),1.,288.);
        intensity*=smoothstep(.42,1.24,-mv.z)*(1.-smoothstep(9.,42.,-mv.z));
        if(p.y<limit||mv.z>=-.2||mv.z<-42.)gl_Position=vec4(3.,3.,3.,1.);
      }
    `,`
      varying vec3 intensity;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float d=dot(uv,uv);
        #ifdef EMBER
          float k=.115*exp(-d*6.)+.32*exp(-d*64.)+.44*exp(-d*270.);
        #else
          float k=exp(-d*5.)*.65;
        #endif
        gl_FragColor=vec4(intensity*k,1.);
      }
    `)
    if(embers)shader.defines.EMBER=1
    const points=new T.Points(g,shader)
    if(!embers)depthLimitDust(points)
    install(points)
  }
  // Fill the final GPU attributes in seed order. The chapel rain and beams use the same RNG afterwards.
  function cloud(count){
    const positions=new T.Float32BufferAttribute(3*count,3),sizes=new T.Float32BufferAttribute(count,1)
    const p=positions.array,s=sizes.array
    let i=0
    return {positions,sizes,add(x,y,z,size){
      const j=3*i
      p[j]=x;p[j+1]=y;p[j+2]=z;s[i++]=size
    }}
  }
  const embers=cloud(world.flames.length)
  for(const [x,y,z,size] of world.flames)embers.add(x,y,z,size)
  lights(embers.positions,embers.sizes,true)
  const density=map.curtain||map.survey?6:23
  const dust=cloud((map.tiles.size??map.tiles.length)*density+world.stages.length*245)
  for(const c of map.tiles.values())for(let j=0;j<density;j++)
    dust.add(c.x+7.6*(rand()-.5),c.h+.51+rand()*5.3,c.z+7.6*(rand()-.5),.009+rand()**2*.044)
  for(const x of world.stages)for(let i=0;i<245;i++)
    dust.add(x+12*rand()-6,.16+4.3*rand(),rand()*10-6,.01+rand()*.04)
  lights(dust.positions,dust.sizes,false)
  if(map.chapel){
    // One draw for the uncovered pool. Drop heads and tails share a phase
    // so the wrap never produces a streak the full height of the court.
    const drops=[],ends=[],rain=new T.BufferGeometry()
    for(let i=0;i<1024;i++){
      const x=(rand()-.5)*29.8,y=rand()*23,z=(rand()-.5)*37.4
      drops.push(x,y,z,x,y,z)
      ends.push(0,.23+rand()*.58)
    }
    rain.setAttribute('position',new T.Float32BufferAttribute(drops,3))
    rain.setAttribute('tail',new T.Float32BufferAttribute(ends,1))
    const lines=new T.LineSegments(rain,material(`
      uniform float time,limit;
      attribute float tail;
      varying float strength;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-14.*time,23.)+tail;
        p.x-=tail*.14;
        vec4 world=modelMatrix*vec4(p,1.);
        strength=step(limit,world.y)*(1.-smoothstep(12.,54.,distance(cameraPosition,world.xyz)));
        strength*=(1.-smoothstep(20.,23.,p.y))*(1.-tail);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,`
      varying float strength;
      void main(){gl_FragColor=vec4(vec3(.079,.143,.23)*strength,1.);}
    `))
    lines.position.copy(map.chapel.basin)
    lines.layers.enable(2)
    scene.add(lines)
  }
  // A camera-facing cross section follows each slanted shaft into the nave.
  const g=new T.BufferGeometry(),p=[],coords=[],indices=[],axes=[]
  for(const [x,y,z,dx,dz] of world.beamSites){
    for(let i=0;i<3;i++){
      const k=p.length/3,offset=(i-1)*1.06,r=rand()
      const a=[x+dz*offset,y+5.86,z-dx*offset],b=[a[0]-dx*4.73-.92,y-.03,a[2]-dz*4.73+.64]
      for(const v of [0,1])for(const u of [-1,1]){
        p.push(...(v?b:a))
        coords.push(u,v,.43+.56*r)
        axes.push(b[0]-a[0],b[1]-a[1],b[2]-a[2])
      }
      indices.push(k,k+1,k+2,k+1,k+3,k+2)
    }
  }
  g.setIndex(indices)
  for(const [key,array] of Object.entries({position:p,coord:coords,axis:axes}))g.setAttribute(key,new T.Float32BufferAttribute(array,3))
  install(new T.Mesh(g,fieldAirMaterials.beam??=material(`
    uniform float limit;
    attribute vec3 coord,axis;
    varying vec3 data;
    varying float alpha;
    void main(){
      vec3 side=normalize(cross(axis,position-cameraPosition)+.000001);
      vec3 world=position+coord.x*side*mix(.52,1.68,coord.y)*coord.z;
      vec4 v=viewMatrix*vec4(world,1.);
      float d=length(v.xyz);
      alpha=smoothstep(1.8,5.16,d)*(1.-smoothstep(13.,28.,d))*step(limit,world.y);
      gl_Position=projectionMatrix*v;
      data=coord;
    }
  `,noise+`
    uniform float time;
    varying vec3 data;
    varying float alpha;
    void main(){
      float fog=noise2(vec2(data.x*1.24+time*.085,data.y*3.71));
      float falloff=pow(max(0.,1.-abs(data.x)),1.74)*sin(3.14159*data.y);
      float streak=noise2(vec2(data.x*16.+time*.032,data.z*127.));
      gl_FragColor=vec4(vec3(.018,.037,.068)*falloff*alpha*(.31+.64*fog+.56*streak)*data.z,1.);
    }
  `)))
}

// Render the mirrored scene only for the landing under the camera. The last pass
// grades in linear space, with a depth-aware circle of confusion for portraits.
export function pipeline(renderer,scene,camera,lights,renderMasonrySun,groundHook=T.Object3D.prototype.onBeforeRender){
  // Sun, wet floor and colour all use the same pose and district transforms.
  scene.matrixWorldAutoUpdate=false
  const {U,sky}=lights,halfFloat=renderer.extensions.has('EXT_color_buffer_float')
  const colorType=halfFloat?T.HalfFloatType:T.UnsignedByteType
  const color=new T.WebGLRenderTarget(1,1,{type:colorType,depthTexture:new T.DepthTexture(1,1)})
  const mirror=new T.WebGLRenderTarget(1,1,{type:colorType})
  const emptyGround=groundReceiverTest(lights,vertex,fragment,mirror.texture,groundHook)
  const sun=new T.OrthographicCamera(-13,13,13,-13,.1,74), reflected=new T.PerspectiveCamera()
  // The world shadow pass only samples depth; keep its unused color attachment single-channel.
  const shadow=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthTexture:new T.DepthTexture(1,1)})
  // These targets belong only to this pipeline. Retire their attachments in the
  // generation that created them; their descriptors are reused on restoration.
  const canvas=renderer.domElement
  let gpuLost=false
  canvas.addEventListener?.('webglcontextlost',()=>{
    gpuLost=true
    color.dispose();mirror.dispose();shadow.dispose()
  })
  canvas.addEventListener?.('webglcontextrestored',()=>{gpuLost=false})
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
  const quad=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const settings={rift:{value:new T.Vector4()},transition:{value:0},exposure:{value:1},focus:{value:0},pixel:{value:new T.Vector2()},image:{value:color.texture},depths:{value:color.depthTexture},time:U.time,grain:{value:1}}
  settings.clipPlanes={value:new T.Vector2()}
  settings.insertLens={value:new T.Vector2()}
  const pass=new T.ShaderMaterial({
    uniforms:settings,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:noise+`
      varying vec2 st;
      uniform float exposure,focus,time,grain,transition;
      uniform vec4 rift;
      uniform vec2 pixel,clipPlanes,insertLens;
      uniform sampler2D image,depths;
      #include <packing>
      float zAt(vec2 q){return -perspectiveDepthToViewZ(texture2D(depths,q).x,clipPlanes.x,clipPlanes.y);}
      void main(){
        vec2 uv=st,edge=vec2(0.);
        float energy=0.,seam=0.;
        if(rift.w>0.){
          // Three short-lived offsets split the actual colour buffer around the victim.
          vec2 p=(st-rift.xy)*vec2(pixel.y/pixel.x,1.);
          float t=rift.z;
          for(int j=0;j<3;j++){
            float dt=t-(j==0?0.:j==1?.134:.389);
            float angle=j==0?-.663:j==1?.982:.178;
            vec2 axis=vec2(cos(angle),sin(angle)),n=vec2(-axis.y,axis.x);
            float v=dot(p,axis)*(j==1?-1.:1.),d=dot(p,n)+(j==1?.028:j==0?-.033:0.);
            float pulse=step(0.,dt)*(1.-smoothstep(.036,.42,dt));
            float trail=1.-smoothstep(.045,.54,dt);
            float cut=pulse*(1.-smoothstep(-.05,.065,v-dt*14.-.115));
            float range=1.-smoothstep(.14,j==2?.62:.39,abs(v));
            float w=abs(d);
            edge+=n*sign(d)*.007*cut*range*exp(-7.*w);
            energy+=cut*range*(.31*exp(-54.*w)+1.22*exp(-430.*w));
            seam+=range*step(0.,dt)*trail*exp(-899.*w);
          }
          uv=clamp(uv+edge*rift.w,0.,1.);
        }
        vec3 c=texture2D(image,uv).rgb;
        if(insertLens.x>0.){
          vec2 stepUV=(st-.5)*insertLens.x*.023;
          c*=3.;
          for(int i=1;i<8;i++)c+=texture2D(image,uv-stepUV*float(i)).rgb;
          c*=.1;
        }
        float z=zAt(st);
        float radius=focus>0.?smoothstep(.225,2.45,abs(z-focus))*min(5.4,.0044/pixel.y):0.;
        if(radius>.02){
          vec3 blurred=c;
          float weights=1.;
          for(int j=1;j<=16;j++){
            float f=float(j),a=f*2.39996;
            vec2 p=st+vec2(cos(a),sin(a))*sqrt(f/16.)*radius*pixel;
            vec3 s=texture2D(image,p).rgb;
            float w=(1.+min(.91,dot(s,vec3(.223))))*smoothstep(.13,.5,abs(zAt(p)-focus));
            blurred+=s*w;
            weights+=w;
          }
          c=blurred/weights;
        }
        vec3 glow=vec3(0.);
        for(int j=0;j<10;j++){
          float n=float(j)+.5;
          vec2 dv=vec2(cos(n*2.4),sin(n*2.4))*(.1+n*n*.3)*pixel;
          vec3 b=texture2D(image,st+dv).rgb;
          glow+=max(vec3(0.),min(b-vec3(.57),vec3(1.6)))*.018;
        }
        float falloff=dot(st-.5,st-.5);
        vec3 x=(c+glow)*exposure*(1.075-.94*falloff);
        x=max(vec3(0.),(x*(1.97*x+.156))/(x*(1.92*x+1.04)+.229)-.005);
        x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.035);
        if(rift.w<0.){
          vec2 p=(st-rift.xy)*vec2(pixel.y/pixel.x,1.);
          float t=rift.z;
          float spark=exp(-abs(t-.006)*24.);
          float gleam=smoothstep(-.45,-.219,t)*(1.-smoothstep(-.19,-.018,t));
          float back=smoothstep(.122,.76,abs(z-focus));
          x=mix(x,x*vec3(.14,.251,.45),back*.91);
          x*=1.-smoothstep(.044,.58,falloff)*.64;
          float ray=exp(-abs(p.y+.015*p.x)*254.-abs(p.x)*4.);
          float star=exp(-length(p)*17.)+ray+exp(-abs(p.x-p.y*.55)*118.-abs(p.y)*13.)*.65;
          x+=vec3(.47,.858,1.26)*star*(spark*1.8+.582*gleam);
        }else if(rift.w>0.){
          float still=(1.-smoothstep(.382,.794,rift.z))*rift.w;
          float light=clamp(energy,0.,1.);
          x*=mix(vec3(1.),vec3(.34,.585,.801),still*(1.-light));
          x+=energy*vec3(.184,.727,1.141)+vec3(.872,1.,1.)*seam;
        }
        if(transition!=0.){
          float q=abs(transition),cut=sin(q*3.14159);
          bool lord=transition<0.;
          vec2 p=st-.5;
          p.x*=pixel.y/pixel.x;
          vec3 light=lord?vec3(1.,.115,.175):vec3(.255,.827,1.);
          float edge=lord?length(p)-.204:p.y-.29*p.x;
          float radius=(1.-cut)*1.55;
          float mask=smoothstep(radius-.12,radius+.054,abs(edge));
          vec3 zoom=vec3(0.);
          for(int i=1;i<=8;i++)zoom+=texture2D(image,.5+(st-.5)*(1.-float(i)*.024*cut)).rgb;
          x=mix(x,min(zoom*.125,vec3(1.)),cut*.84);
          x*=1.-cut*.62;
          x=mix(x,vec3(.003,.004,.017),mask*cut);
          x+=light*cut*(exp(-78.*abs(abs(edge)-radius))+.27*exp(-14.*abs(abs(edge)-radius)));
          x+=.342*cut*exp(-5.*abs(edge))*light;
        }
        gl_FragColor=vec4(x,1.);
        #include <colorspace_fragment>
        if(insertLens.y>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.019,.021,.051),insertLens.y);
        gl_FragColor.rgb+=grain*(hash(gl_FragCoord.xy+mod(floor(time*17.),251.))-.5)/226.;
      }`
  })
  quad.add(new T.Mesh(new T.PlaneGeometry(2,2),pass))
  sun.layers.set(1)
  reflected.layers.set(2)
  reflected.userData.viewer=camera // The eyes in a reflection follow the same viewer.
  const drawSun=()=>renderer.render(scene,sun)
  const lastLight=V()
  // Three replaces renderer.properties on context restore: the old depth texture contents are gone.
  let sunContext=null,gateDirty=false
  const sunFrustum=new T.Frustum()
  const touchesSun=o=>o.visible&&o.layers.test(sun.layers)&&sunFrustum.intersectsObject(o)
  // The gate notifies before and after changing its instance bounds. Either
  // footprint can affect the cached depth; hidden or remote casters cannot.
  lights.gateSun.changed=group=>{
    if(gateDirty||!sunContext||sunContext!==renderer.properties)return
    for(let p=group;p;p=p.parent){
      if(!p.visible)return
      if(p===scene){if(group.children.some(touchesSun))gateDirty=true;return}
    }
  }
  const direction=V(),target=V(),res=new T.Vector2()
  // Lit programs are compiled for an exact point light count. Walking has two, and a guard, a chest
  // or battle adds a third. Hold that slot with a black light so nothing relinks mid-play.
  const spare=new T.PointLight(0,0)
  // Only the post ambush reserves its maximum of three additional enemy lanterns.
  // Keep the lights themselves: their reach, flicker and shadows must not change.
  let padding
  let pointLights=0
  const countLight=o=>{if(o.isPointLight&&o!==spare)pointLights++}
  scene.add(spare)
  // An enemy takes its materials with it, and three.js then deletes their programs. Hold one use of
  // each enemy program, so the next fight or the same guard in the arena does not link them again.
  const keptPrograms=new WeakSet()
  let newestProgram
  function keepEnemyPrograms(){
    const programs=renderer.info?.programs
    if(!programs||programs.at(-1)===newestProgram)return
    newestProgram=programs.at(-1)
    for(const p of programs)if(!keptPrograms.has(p)&&p.cacheKey.includes('-wraith')){keptPrograms.add(p);p.usedTimes++}
  }
  function holdLightCount(){
    if(padding)padding.visible=false
    pointLights=0;scene.traverseVisible(countLight)
    spare.visible=pointLights<3
    if(lights.waveLanterns){
      const missing=Math.max(0,6-pointLights-Number(spare.visible))
      if(missing&&!padding){padding=new T.Group();scene.add(padding)}
      if(padding){
        while(padding.children.length<missing)padding.add(new T.PointLight(0,0))
        padding.visible=missing>0
        for(let i=0;i<padding.children.length;i++)padding.children[i].visible=i<missing
      }
    }else if(padding){scene.remove(padding);padding=null}
  }
  // A page can cover the scene while a new model waits behind it. Each call links, uploads or draws
  // one mesh of it into the colour target, which the next real frame clears; the canvas and the live
  // shadow map stay as they are. Returns false while there is nothing to do.
  const stage=new T.PerspectiveCamera(),stageLayer=6,anywhere=new T.Sphere()
  let rehearsed=new WeakMap(),context=renderer.properties
  stage.layers.set(stageLayer)
  function rehearse(root){
    // A true result leaves the hidden model queued for rehearsal after restore.
    if(gpuLost)return true
    // A restored context starts with new properties and no programs.
    if(context!==renderer.properties){context=renderer.properties;rehearsed=new WeakMap()}
    const shown=root.visible,meshes=[],lit=[]
    root.visible=true
    root.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
    root.visible=shown
    const mesh=meshes.find(o=>!rehearsed.has(o))||meshes.find(o=>!rehearsed.get(o).done)
    if(!mesh)return false
    const step=rehearsed.get(mesh),materials=[mesh.material].flat()
    holdLightCount()
    renderer.setRenderTarget(color)
    if(!step){
      rehearsed.set(mesh,{done:false,textures:materials.flatMap(m=>Object.values(m).filter(v=>v?.isTexture&&v.image))})
      renderer.compile(mesh,camera,scene)
    }else if(step.textures.length)renderer.initTexture(step.textures.pop())
    else if(materials.every(m=>renderer.properties.get(m).currentProgram?.isReady()!==false)){
      step.done=true
      scene.traverseVisible(o=>{if(o.isLight)lit.push(o)})
      const maps=lit.map(o=>o.shadow?.map),sphere=mesh.boundingSphere
      for(const o of [mesh,...lit])o.layers.enable(stageLayer)
      for(const o of lit)if(o.shadow)o.shadow.map=null
      // A skinned mesh keeps the sphere of its first pose for sorting: leave that to the real frame.
      if(sphere!==undefined)mesh.boundingSphere=anywhere
      root.visible=true
      renderer.shadowMap.needsUpdate=quality>0
      renderer.render(scene,stage)
      root.visible=shown
      if(sphere!==undefined)mesh.boundingSphere=sphere
      for(const [i,o] of lit.entries())if(o.shadow){o.shadow.map?.dispose();o.shadow.map=maps[i]}
      for(const o of [mesh,...lit])o.layers.disable(stageLayer)
    }
    renderer.setRenderTarget(null)
    return true
  }
  let quality=1
  function resize(q=quality){
    // False when the canvas already has this size: setting it again would clear the picture.
    const w=renderer.domElement.clientWidth||innerWidth,h=renderer.domElement.clientHeight||innerHeight
    const ratio=Math.min([1,1.5,2][q],devicePixelRatio,Math.sqrt([1020000,2210000,3980000][q]/(w*h)))
    const fit=[q,w,h,ratio].join()
    if(fit===fitted)return false
    fitted=fit
    if(q!==quality)rehearsed=new WeakMap()
    quality=q
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false); renderer.getDrawingBufferSize(res)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    const samples=halfFloat?[0,2,4][q]:0
    // setSize rebuilds size changes, but at the same size a change in MSAA also needs new attachments.
    if(samples!==color.samples&&color.width===res.x&&color.height===res.y)color.dispose()
    color.samples=samples
    color.setSize(res.x,res.y)
    mirror.setSize(Math.ceil(res.x*(q===2?.57:.34)),Math.ceil(res.y*(q===2?.57:.34)))
    settings.pixel.value.set(1/res.x,1/res.y)
    U.shadowSize.value=[768,1536,2048][q]
    shadow.setSize(U.shadowSize.value,U.shadowSize.value)
    sunContext=null
    return true
  }
  let fitted=''
  function render(t,plane,focus,exposure,reflections,transition=0,rift=null,ordinaryWalk=null){
    if(gpuLost)return
    if(rift)settings.rift.value.copy(rift)
    else settings.rift.value.w=0
    if(camera.userData?.insertLens)settings.insertLens.value.copy(camera.userData.insertLens)
    else settings.insertLens.value.set(0,0)
    settings.transition.value=transition
    // Close over the last exploration frame, then open onto the live battle.
    if(transition&&Math.abs(transition)<.5){
      renderer.render(quad,eye)
      return
    }
    holdLightCount()
    scene.updateMatrixWorld()
    U.time.value=t;U.plane.value=plane
    U.wet.value=reflections&&quality!==0?1:0
    settings.clipPlanes.value.set(camera.near,camera.far)
    settings.focus.value=quality===0?0:focus
    settings.exposure.value=exposure
    // Only portrait blur and the victory cut read scene depth. Skip its MSAA resolve otherwise.
    color.resolveDepthBuffer=settings.focus.value>0||settings.rift.value.w<0
    camera.updateMatrixWorld()
    camera.getWorldDirection(direction)
    target.copy(camera.position).addScaledVector(direction,4)
    const recenter=sunContext!==renderer.properties||target.distanceTo(lastLight)>1.25
    if(recenter||gateDirty){
      if(recenter){
        sun.position.copy(target).addScaledVector(U.moon.value,33)
        sun.lookAt(target);sun.updateMatrixWorld()
        U.lightMatrix.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
        sunFrustum.setFromProjectionMatrix(U.lightMatrix.value)
      }
      scene.overrideMaterial=depth
      try{
        renderer.setRenderTarget(shadow)
        if(renderMasonrySun)renderMasonrySun(sun,drawSun);else drawSun()
      }finally{scene.overrideMaterial=null}
      if(recenter)lastLight.copy(target)
      sunContext=renderer.properties;gateDirty=false
    }
    U.depthMap.value=shadow.depthTexture
    if(U.wet.value&&camera.position.y>plane+.05&&!emptyGround(scene,camera,plane,ordinaryWalk)){
      reflected.position.copy(camera.position)
      reflected.position.y=2*plane-camera.position.y
      reflected.up.set(0,-1,0)
      direction.y*=-1
      reflected.lookAt(target.copy(reflected.position).add(direction))
      reflected.projectionMatrix.copy(camera.projectionMatrix)
      reflected.updateMatrixWorld()
      U.mirrorMatrix.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
      U.limit.value=plane+.001
      U.mirror.value=null
      U.pixels.value=mirror.height
      renderer.setRenderTarget(mirror)
      renderer.render(scene,reflected)
      U.limit.value=-200
      U.mirror.value=mirror.texture
    }
    U.pixels.value=color.height
    renderer.shadowMap.needsUpdate=quality>0
    renderer.setRenderTarget(color)
    renderer.render(scene,camera)
    keepEnemyPrograms()
    renderer.setRenderTarget(null)
    renderer.render(quad,eye)
  }
  sky.layers.enable(2)
  resize()
  return {render,resize,rehearse}
}
