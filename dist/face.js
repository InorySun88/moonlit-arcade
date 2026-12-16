import * as T from './vendor/three.js'
import {abs,sin,cos,PI,exp,lerp,pow,fade,grid,sample} from './geometry.js'

// Silhouette landmarks are from the approved front and side drawings, in cm.
// Columns are height, half-width, anterior and posterior planes, texture y and half-width.
const rows=[
 [154.37,.036,5.33,5.23,1243,7],[154.6,.68,5.55,3.33,1221,48],
 [155.01,1.49,5.61,1.28,1182,101],[155.82,2.82,5.61,-1.35,1108,194],
 [156.53,3.83,5.83,-3.54,1050,256],[156.97,4.19,6.03,-4.78,1014,287],
 [157.52,4.72,6.03,-5.66,969,326],[158.35,5.32,6.21,-6.72,900,366],
 [159.28,5.79,6.68,-7.95,836,396],[160.34,6.29,6.94,-8.67,748,426],
 [161.28,6.54,6.99,-9.18,678,447],[162.09,6.64,7.01,-9.6,616,454],
 [163.17,6.73,7.32,-9.88,528,458],[164.62,6.74,7.59,-9.93,411,460],
 [166.45,6.61,7.61,-9.89,283,415],[168.07,6.36,7.33,-9.63,185,298],
 [169.61,6.01,6.69,-9.16,139,240],[171.62,5.34,5.52,-7.95,103,176],
 [173.43,4.12,3.71,-6.3,68,98],[174.9,.04,-.77,-.91,32,4]
]
const sq=x=>x*x
function shape(a,y){
  const [w,front,back,py,pw]=sample(rows,y)
  const u=sin(a),c=cos(a),x=u*w,q=abs(x)
  let z=lerp((front+back)/2,front,c>0?pow(c,.71):c)
  if(c>0){
    const bump=(cx,cy,sx,sy)=>exp(-sq((q-cx)/sx)-sq((y-cy)/sy))
    // A short triangular ridge gives the profile its illustrated point.
    const nose=.75*bump(0,159.77,.66,1.12)+.61*bump(0,159.28,.52,.54)
      +.18*bump(0,161.25,.67,1.68)
    const cheek=.18*bump(3.85,160.71,2.41,1.88)-.66*bump(3.42,162.31,2.87,1.23)
      +.39*bump(3.49,162.17,1.99,.91)+.1*bump(3.82,163.62,2.42,.51)
    const lips=.23*bump(0,157.09,1.27,.19)+.16*bump(0,156.74,1.24,.23)
      -.091*bump(0,156.96,1.13,.078)-.071*bump(0,156.42,.79,.24)
    z+=(nose+cheek+lips)*fade(c,0,.52)
  }
  const px=627+pw*u*(1+.021*c*c-.037*exp(-sq((py-616)/111))*(1-.37*u*u))*fade(c,-.43,-.23)
  return [x,y,z,px/1254,1-lerp(371,py,fade(c,-.19,.075))/1254]
}
function skinMaterial(tex,eyes,eyeColor){
  const m=new T.MeshStandardMaterial({map:tex.anime,roughness:.8})
  m.onBeforeCompile=s=>{
    s.uniforms.gaze=eyes
    s.uniforms.irisTint={value:new T.Color(eyeColor||0)}
    s.vertexShader='varying float faceDepth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfaceDepth=position.z;')
    s.fragmentShader='uniform vec3 gaze,irisTint;varying float faceDepth;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*1254.;
      p.y+=(abs(p.x-627.)-230.)*.054*(1.-smoothstep(130.,226.,abs(p.y-614.)));
      p.y-=(p.y-614.)*.113*smoothstep(71.,158.,abs(p.x-627.))*(1.-smoothstep(78.,174.,abs(p.y-614.)));
      float side=sign(p.x-627.);
      vec2 local=p-vec2(627.+side*241.,609.);
      float t=clamp((abs(p.x-627.)-114.)/282.,0.,1.);
      float aperture=sin(t*3.14159);
      float topY=655.-t*76.-45.*aperture, lowerY=659.-t*74.+44.*aperture;
      float lid=smoothstep(0.,.18,aperture);
      float eyeWet=lid*smoothstep(topY-4.,topY+4.,p.y)*(1.-smoothstep(lowerY-2.,lowerY+4.,p.y));
      float blink=gaze.z*lid;
      float line=mix(topY,lowerY,blink);
      vec2 sampleP=p;
      sampleP.y-=blink*(lowerY-topY)*smoothstep(484.,line,p.y)*(1.-smoothstep(line,line+9.,p.y));
      sampleP.xy-=gaze.xy*eyeWet*(1.-smoothstep(62.,93.,length(local)));
      vec3 paint=texture2D(map,vec2(sampleP.x,1254.-sampleP.y)/1254.).rgb;
      float iris=1.-smoothstep(58.,69.,length(local-gaze.xy));
      if(length(irisTint)>0.)paint=mix(paint,irisTint*paint.r+paint.b*.83,iris*eyeWet*(1.-gaze.z));
      float liner=1.-smoothstep(2.,6.,abs(p.y-line));
      paint=mix(paint,vec3(.052,.012,.021),liner*blink);
      float fringe=1.-smoothstep(349.,589.,p.y);
      float edge=smoothstep(315.,472.,abs(p.x-627.));
      paint*=vec3(1.,.985,.985)*(1.-.331*fringe-.296*edge);
      paint*=1.-.26*eyeWet*iris-.12*eyeWet;
      float mouth=1.-smoothstep(16.,61.,abs(p.y-1014.));
      paint.g-=.048*mouth*(1.-smoothstep(48.,116.,abs(p.x-627.)));
      paint=mix(vec3(.816,.563,.528),paint,smoothstep(.1,3.46,faceDepth));
      diffuseColor.rgb*=paint;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.8,.24,eyeWet*(1.-gaze.z));
    `).replace('#include <opaque_fragment>',`
      vec3 view=normalize(vViewPosition);
      float facing=max(0.,dot(normal,view));
      float silhouette=1.-smoothstep(.01,.19,facing);
      vec2 spot=local-gaze.xy-vec2(9.+normal.x*22.,-9.+normal.y*15.);
      float wet=eyeWet*(1.-gaze.z)*smoothstep(.1,3.46,faceDepth);
      vec3 lit=mix(outgoingLight,paint*vec3(1.03,.967,.973),.51);
      lit+=wet*(.38*exp(-dot(spot,spot)*.014)+vec3(.022,.001,.003)*iris);
      lit+=pow(1.-facing,3.)*vec3(.063,.039,.073);
      outgoingLight=mix(lit,lit*vec3(.42,.27,.33),silhouette*.76);
      #include <opaque_fragment>
    `)
  }
  return m
}
// The two atlases use the same landmark grid as the player. Keep eyelid
// motion in face coordinates and apply the atlas offset only on sampling.
function courtFace(map,tile,eyes){
  const m=new T.MeshStandardMaterial({map,roughness:.72})
  const centers=[[216,208],[212,205],[211,210],[214,211],[213,207],[211,208],[214,211],[213,215],[211,216],
    [210,208],[212,204],[213,210],[211,203],[213,209],[212,209],[215,212],[214,212],[214,212]]
  const [x,y]=centers[tile]
  const cell=tile%9
  const height=[1.09,1.14,1.13,1.16,.94,1.1,1.1,1.21,.98,1.19,1.11,1.04,.89,1.12,1,1.06,1.09,1.015][tile]
  m.onBeforeCompile=s=>{
    s.uniforms.gaze=eyes
    s.uniforms.portrait={value:new T.Vector4(cell%3,2-Math.floor(cell/3),x*3-627,y*3-609)}
    s.uniforms.opening={value:height}
    s.vertexShader='varying float faceDepth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfaceDepth=position.z;')
    s.fragmentShader='varying float faceDepth;uniform vec4 portrait;uniform vec3 gaze;uniform float opening;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*1254.;
      float dx=abs(p.x-627.), side=sign(p.x-627.);
      float around=1.-smoothstep(86.,194.,abs(p.y-609.));
      float t=clamp((dx-108.)/283.,0.,1.);
      float lid=sin(3.1415926*t),mask=smoothstep(.025,.32,lid);
      float top=609.+24.-57.*t-46.*lid, bottom=635.-32.*t+41.*lid;
      float blink=clamp(gaze.z,0.,1.)*mask;
      float line=mix(top,bottom,blink);
      float wet=mask*smoothstep(top-4.,top+3.,p.y)*(1.-smoothstep(bottom-3.,bottom+4.,p.y));
      vec2 center=vec2(side*243.+627.,609.);
      float radius=length(p-center-gaze.xy);
      vec2 sampleP=p-gaze.xy*wet*(1.-smoothstep(61.,96.,radius));
      sampleP.y-=(bottom-top)*blink*smoothstep(466.,line,p.y)*(1.-smoothstep(line,line+10.,p.y));
      sampleP.y-=(sampleP.y-609.)*(opening-1.)*around;
      // The painted iris sits just under the upper lash line.
      sampleP.x+=(p.x-627.)*.043*around;
      sampleP+=portrait.zw;
      sampleP.y-=max(0.,sampleP.y-1050.)*.205;
      sampleP.x-=side*smoothstep(975.,1226.,sampleP.y)*dx*.121;
      vec2 uv=vec2(sampleP.x,1254.-sampleP.y)/1254.;
      vec3 paint=texture2D(map,(clamp(uv,.019,.981)+portrait.xy)/3.).rgb;
      vec3 skin=texture2D(map,(portrait.xy+vec2(.53,.763))/3.).rgb;
      float sideFade=smoothstep(340.,448.,dx);
      float face=smoothstep(.57,3.68,faceDepth);
      paint=mix(paint,skin*vec3(1.,.877,.848),sideFade*.74);
      paint=mix(skin*vec3(.87,.78,.76),paint,face);
      paint*=vec3(1.,.997,.992)*(1.-.226*(1.-smoothstep(290.,573.,p.y))-.155*sideFade);
      float closed=1.-smoothstep(2.,6.,abs(p.y-line));
      paint=mix(paint,vec3(.036,.009,.025),blink*closed);
      diffuseColor.rgb*=paint;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.74,.36,wet*(1.-gaze.z));
    `).replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float eye=wet*face*(1.-gaze.z)*(1.-smoothstep(46.,67.,radius));
      vec2 spot=p-center-gaze.xy-vec2(-14.+normal.x*14.,-18.+normal.y*8.);
      vec3 lit=mix(outgoingLight,paint*vec3(.99,.967,.99),.59);
      lit+=eye*(paint*.53+.46*exp(-dot(spot,spot)*.014));
      lit+=vec3(.139,.07,.111)*pow(1.-facing,3.);
      outgoingLight=lit*(1.-.53*(1.-smoothstep(.0,.135,facing)));
      #include <opaque_fragment>
    `)
  }
  return m
}
export function sculptHead({tex,head,add:bind,eyes,eyeColor,tile}){
  const court=tile!=null
  function add(g,mat){
    bind(g.scale(1.051,1,1).translate(0,.81,0),mat,head)
  }
  const face=court?courtFace(tile<9?tex.faces:tex.muses,tile,eyes):skinMaterial(tex,eyes,eyeColor)
  add(grid(126,133,(u,v)=>{
    const t=u*2-1
    const y=v<.69?154.37+10.26*v/.69:164.63+10.27*(v-.69)/.31
    return shape(t*(.49+.51*t*t)*PI,y)
  },true),face,head)
  const ears=new T.MeshStandardMaterial({map:tex.anime,color:tile===6?0xe3ae96:court?0xffece5:0xffffff,roughness:.77,side:T.DoubleSide})
  const lashes=new T.MeshStandardMaterial({color:0x2f1019,roughness:.73,side:T.DoubleSide})
  lashes.onBeforeCompile=s=>{
    s.uniforms.gaze=eyes
    s.vertexShader='uniform vec3 gaze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float t=clamp((abs(position.x)-1.74)/4.22,0.,1.);
      transformed.y-=gaze.z*1.1*sin(3.14159*t);
    `)
  }
  for(const side of [-1,1]){
    add(grid(34,13,(u,v)=>{
      const a=u*PI*2,c=cos(a),x=sin(a)*v
      const y=161.14+2.23*c*v
      const ridge=.29*exp(-sq((v-.85)/.103))
      return [side*(7.12+.57*x+.43*ridge-.24*v*v),y,-.42-1.63*x-.39*c*v,
        (627+side*(533+43*x+21*c*v))/1254,1-(665-123*c*v)/1254]
    },true,side>0),ears,head)
    for(let i=0;i<14;i++){
      const t=.28+.69*i/13,u=1.61+t*3.96,y=161.57+1.09*t+.55*sin(PI*t)
      const [x,,z]=shape(side*Math.asin(u/6.67),y)
      const l=.041+.39*t**2+.15*(i%3===0)
      add(grid(3,7,(a,b)=>{
        const r=(1-b)*.078*(2*a-1)
        return [x+side*b*l,y+r+b*b*l*.69,z-.026+l*b*.89]
      }),lashes,head)
    }
  }
}
