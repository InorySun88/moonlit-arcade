import * as T from './vendor/three.js'
import {abs,sin,cos,PI,exp,lerp,pow,fade,grid,sample,V} from './geometry.js'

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
// A rounded chin, cheek planes and a shallow bridge keep the profile soft at grazing angles.
const portrait=[
 [154.37,.04,5.09,4.86,1243,7],[154.53,.91,5.48,3.71,1221,62],
 [155.01,1.82,5.64,1.19,1182,123],[155.82,2.94,5.74,-1.25,1108,196],
 [156.53,3.73,5.955,-3.41,1050,234],[156.97,4.09,6.06,-4.22,1014,253],
 [157.52,4.56,6.12,-5.51,969,291],[158.35,5.17,6.36,-6.72,900,347],
 [159.28,5.84,6.71,-7.95,836,396],[160.34,6.24,6.97,-8.67,748,426],
 ...rows.slice(10)
]
function shape(a,y,hero=false){
  const [w,front,back,py,pw]=sample(hero?portrait:rows,y)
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
    if(hero){
      const bridge=.62*bump(0,159.87,.79,1.36)+.355*bump(0,159.36,.61,.58)
        +.136*bump(.48,159.14,.43,.38)+.13*bump(0,161.2,.88,1.76)
      const plane=.181*bump(3.69,160.3,2.12,1.68)-.54*bump(3.45,162.54,2.41,1.38)
        +.48*bump(3.36,162.04,1.97,1.08)+.145*bump(3.83,163.47,2.2,.65)
      z+=(bridge+plane+.8*lips-.084*bump(0,158.69,.72,.38))*fade(c,0,.51)
    }else z+=(nose+cheek+lips)*fade(c,0,.52)
  }
  if(hero){
    const eye=fade(y,159.36,160.66)*(1-fade(y,164.25,166.21))*fade(c,0,.39)
    const dx=lerp(u*pw*(1+.021*c*c),457*u,eye)
    const line=609+(162.08-y)*59.6-(abs(dx)-237)*.117
    const v=lerp(py,line,eye)
    return [x,y+.107*fade(y,155.61,154.37),z,(627+dx*fade(c,-.43,-.23))/1254,1-lerp(371,v,fade(c,-.19,.075))/1254]
  }
  const px=627+pw*u*(1+.021*c*c-.037*exp(-sq((py-616)/111))*(1-.37*u*u))*fade(c,-.43,-.23)
  return [x,y,z,px/1254,1-lerp(371,py,fade(c,-.19,.075))/1254]
}
function skinMaterial(tex,eyes,expression){
  const m=new T.MeshStandardMaterial({map:tex.anime,roughness:.8})
  m.onBeforeCompile=s=>{
    s.uniforms.gaze=eyes
    s.uniforms.expression=expression
    const uniforms='uniform vec3 gaze,expression;varying vec3 facePos;\n'
    s.vertexShader=uniforms+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      facePos=position;
      float mx=abs(position.x),lip=exp(-pow(abs(position.y-157.78)*1.42,2.));
      transformed.y+=lip*(expression.x*.17*smoothstep(.26,1.26,mx)*(1.-smoothstep(1.44,2.42,mx))
        -expression.y*.116*(1.-smoothstep(.0,1.34,mx))*(1.-smoothstep(157.5,157.82,position.y)));
    `)
    s.fragmentShader=uniforms+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*1254.;
      float dx=abs(p.x-627.),side=sign(p.x-627.);
      float face=smoothstep(.7,3.68,facePos.z);
      float t=clamp((dx-112.)/272.,0.,1.),arch=sin(t*3.141593);
      float top=655.-78.*t-45.*arch, bottom=660.-68.*t+42.*arch;
      float close=gaze.z*face*smoothstep(.0,.29,arch);
      float line=mix(top,bottom,close);
      float lid=face*smoothstep(.02,.34,arch);
      float wet=lid*smoothstep(line+3.,line+12.,p.y)*(1.-smoothstep(bottom-4.,bottom+5.,p.y))*(1.-smoothstep(.63,.97,close));
      vec2 center=vec2(627.+side*244.,614.);
      vec2 local=p-center-gaze.xy;
      float r=length(local*vec2(1.,1.16));
      vec2 sampleP=p;
      sampleP.y-=(line-top)*smoothstep(504.,line,p.y)*(1.-smoothstep(line+4.,line+12.,p.y));
      sampleP.y+=expression.z*15.*(1.-t)*smoothstep(393.,467.,p.y)*(1.-smoothstep(493.,553.,p.y));
      sampleP.xy-=gaze.xy*wet*(1.-smoothstep(67.,102.,r));
      vec3 paint=texture2D(map,vec2(sampleP.x,1254.-sampleP.y)/1254.).rgb;
      vec3 skin=texture2D(map,vec2(.506,.73)).rgb;
      float outside=smoothstep(347.,456.,dx);
      paint=mix(paint,skin*vec3(.99,.88,.85),outside*.83);
      paint=mix(skin*vec3(.946,.791,.776),paint,face);
      float seam=1.-smoothstep(3.,8.,abs(p.y-line));
      float fold=smoothstep(510.,559.,p.y)*(1.-smoothstep(line-24.,line-6.,p.y));
      paint=mix(paint,skin*vec3(.973,.907,.907),.83*fold*close);
      paint=mix(paint,vec3(.049,.009,.021),seam*close);
      float fringe=1.-smoothstep(329.,580.,p.y);
      vec2 cheek=(p-vec2(627.+side*274.,739.))/vec2(121.,76.);
      float blush=exp(-dot(cheek,cheek))*face;
      paint*=vec3(1.,.984,.977)*(1.-.255*fringe-.179*outside);
      paint=mix(paint,vec3(1.,.206,.222),blush*.192);
      vec2 tip=(p-vec2(627.,829.))/vec2(24.,47.);
      paint=mix(paint,skin*vec3(1.03,.872,.85),face*.54*exp(-dot(tip,tip)));
      vec2 mouth=vec2(p.x-627.,p.y-1014.);
      float lip=exp(-mouth.x*mouth.x*.00026-mouth.y*mouth.y*.00184)*face;
      paint=mix(paint,vec3(.94,.089,.144),.322*lip);
      float gap=expression.y*exp(-mouth.x*mouth.x*.00049);
      paint=mix(paint,vec3(.147,.017,.036),face*smoothstep(.0,.18,gap)*(1.-smoothstep(2.,5.+7.*gap,abs(mouth.y-2.-3.*gap))));
      float iris=1.-smoothstep(60.,70.,r);
      float lower=smoothstep(-32.,48.,local.y);
      paint*=1.-wet*(.17+.49*iris*(1.-lower));
      paint*=mix(vec3(1.),vec3(.975,.53,.748),wet*iris);
      float pupil=1.-smoothstep(16.,26.,r);
      paint*=1.-.492*pupil*wet;
      paint+=wet*iris*vec3(.082,.008,.015)*lower*(1.-pupil);
      diffuseColor.rgb*=paint;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.82,.32,wet+lip*.69);
    `).replace('#include <opaque_fragment>',`
      vec3 view=normalize(vViewPosition);
      float facing=clamp(dot(normal,view),0.,1.);
      vec3 lit=mix(outgoingLight,paint*vec3(1.075,1.,1.022),.59);
      vec2 spot=local-vec2(-18.+normal.x*11.,-8.+normal.y*13.);
      vec2 fleck=local-vec2(27.+normal.x*14.,26.);
      float arc=exp(-pow(abs((r-48.)*.179),2.));
      lit+=wet*iris*(vec3(1.,.925,.93)*(.93*exp(-dot(spot,spot)*.021)+.66*exp(-dot(fleck,fleck)*.063))
        +vec3(.235,.055,.036)*arc*lower);
      vec2 shine=mouth-vec2(8.,15.);
      lit+=vec3(.22,.137,.12)*lip*exp(-dot(shine*vec2(.079,.28),shine*vec2(.079,.28)));
      lit+=vec3(.07,.103,.164)*wet*exp(-pow(abs((p.y-bottom+6.)*.26),2.));
      lit+=vec3(.146,.108,.129)*pow(1.-facing,3.);
      lit*=1.-.139*(1.-smoothstep(155.33,157.43,facePos.y));
      outgoingLight=lit*mix(vec3(.651,.458,.501),vec3(1.),smoothstep(.005,.152,facing));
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
      float wet=mask*smoothstep(line+1.,line+6.,p.y)*(1.-smoothstep(bottom-3.,bottom+4.,p.y));
      vec2 center=vec2(side*243.+627.,609.);
      float radius=length(p-center-gaze.xy);
      vec2 sampleP=p-gaze.xy*wet*(1.-smoothstep(61.,96.,radius));
      sampleP.y-=(bottom-top)*blink*smoothstep(522.,line-4.,p.y)*(1.-smoothstep(line-3.,line+3.,p.y));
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
      float brow=550.-123.*t;
      float fold=smoothstep(brow,brow+31.,p.y)*(1.-smoothstep(line-17.,line-4.,p.y));
      float crease=exp(-pow(abs((p.y-line+37.)*.104),2.));
      vec3 lidColor=skin*mix(vec3(.981,.907,.904),vec3(.76,.468,.51),smoothstep(brow+22.,line,p.y));
      paint=mix(paint,lidColor*(1.-.083*crease),fold*smoothstep(0.,.557,blink));
      float closed=1.-smoothstep(3.,9.,abs(p.y-line));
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
      vec2 fleck=p-center-gaze.xy-vec2(24.+normal.x*12.,19.);
      lit+=eye*(paint*.49+.5*exp(-dot(spot,spot)*.014)+.47*exp(-dot(fleck,fleck)*.06));
      lit+=vec3(.072,.094,.13)*wet*exp(-pow(abs((p.y-bottom+5.)*.24),2.));
      lit+=vec3(.139,.07,.111)*pow(1.-facing,3.);
      outgoingLight=lit*(1.-.53*(1.-smoothstep(.0,.135,facing)));
      #include <opaque_fragment>
    `)
  }
  return m
}
export function sculptHead({tex,head,add:bind,eyes,expression,tile}){
  const court=tile!=null
  function add(g,mat){
    bind(g.scale(1.051,1,1).translate(0,.81,0),mat,head)
  }
  const face=court?courtFace(tile<9?tex.faces:tex.muses,tile,eyes):skinMaterial(tex,eyes,expression)
  add(grid(126,133,(u,v)=>{
    const t=u*2-1
    const y=v<.69?154.37+10.26*v/.69:164.63+10.27*(v-.69)/.31
    return shape(t*(.49+.51*t*t)*PI,y,!court)
  },true),face,head)
  const ears=new T.MeshStandardMaterial({map:tex.anime,color:tile===6?0xe3ae96:court?0xffece5:0xffffff,roughness:.77,side:T.DoubleSide})
  const lashes=new T.MeshStandardMaterial({color:0x2f1019,roughness:.73,side:T.DoubleSide})
  lashes.onBeforeCompile=s=>{
    s.uniforms.gaze=eyes
    s.vertexShader='attribute vec3 blinkOffset;uniform vec3 gaze;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed+=blinkOffset*gaze.z;')
  }
  // Sample both lid edges on the same UV contour. Curl the tips down as the lids meet.
  function fringe(side){
    const row=Array.from({length:49},(_,i)=>{
      const t=i/48,f=sin(PI*t)
      if(court){
        // Invert the portrait atlas mapping near the eye, before each head's jaw and brow adjustment.
        const dx=108+283*t
        const point=py=>{
          let y=162.18-(py-609)/77,a=Math.asin(dx/445)
          for(let j=0;j<2;j++){
            const [,,,u,v]=shape(a,y)
            y+=((1-v)*1254-py)/77
            a+=(dx+627-u*1254)/(449*cos(a))
          }
          return V(...shape(side*a,y).slice(0,3))
        }
        return [point(633-57*t-46*f),point(635-32*t+41*f),fade(f,.025,.32)]
      }
      const dx=112+272*t
      const point=py=>V(...shape(side*Math.asin(dx/457),162.08-(py-609+(dx-237)*.117)/59.6,true).slice(0,3))
      return [point(655-78*t-45*f),point(660-68*t+42*f),fade(f,0,.29)]
    })
    function strip(cols,rows,path){
      const offsets=[]
      const g=grid(cols,rows,(u,v)=>{
        const [i,x,y,z]=path(u,v)
        const [p,q,k]=row[i]
        offsets.push((q.x-p.x)*1.051*k,(q.y-p.y)*k-1.34*y,(q.z-p.z)*k+z*.084)
        return [p.x+side*x,p.y+y,p.z+z+.021]
      })
      g.setAttribute('blinkOffset',new T.Float32BufferAttribute(offsets,3))
      add(g,lashes)
    }
    strip(48,3,(u,v)=>[Math.round(u*48),.033*v,.049*(2*v-1)*sin(PI*u),v*.124*sin(PI*u)])
    for(let j=0;j<13;j++){
      const t=j/12,i=13+Math.round(t*33),l=.122+.22*t*t+(j%3===0?.107:.013)
      strip(2,5,(u,v)=>[i,v*l*(.19+t),v*v*l*.63+(u-.5)*(1-v)*.087,v*l*.74])
    }
  }
  for(const side of [-1,1]){
    add(grid(34,13,(u,v)=>{
      const a=u*PI*2,c=cos(a),x=sin(a)*v
      const y=161.14+2.23*c*v
      const ridge=.29*exp(-sq((v-.85)/.103))
      return [side*(7.12+.57*x+.43*ridge-.24*v*v),y,-.42-1.63*x-.39*c*v,
        (627+side*(533+43*x+21*c*v))/1254,1-(665-123*c*v)/1254]
    },true,side>0),ears,head)
    fringe(side)
  }
}
