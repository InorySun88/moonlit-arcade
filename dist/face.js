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
// A grid visits every column of a row at one height; read the landmarks once per row.
let level,plane
const planes=y=>y===level?plane:(plane=sample(rows,level=y))
function shape(a,y,hero=false){
  const [w,front,back,py,pw]=planes(y)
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
    z+=((hero?1:.86)*nose+cheek+lips)*fade(c,0,.52)
  }
  // Keep Yinling's original face landmarks. Lift only the underside toward
  // the ears so a low camera cannot see a flat plane below the chin.
  const lift=4.2*(1-fade(z,-6.4,hero?3.84:5.2))*(1-fade(y,156.8,164.6))
  const h=y+lift+(hero?0:.107*exp(-sq((y-154.37)/.387)))
  const jaw=fade(y,157,155.26)
  if(y===rows[0][0])return [0,h,(front+back)/2,.5,1-(py-32)/1254]
  const dx=pw*u*(1+.021*c*c-.037*exp(-sq((py-616)/111))*(1-.37*u*u))
  // Don't carry the dark outside contour around the underside of the chin.
  return [x,h,z,(627+dx*(1-.26*jaw)*fade(c,-.43,-.23))/1254,1-(py-32*jaw)/1254]
}
const jawShadow=`
      // Keep the shadow under the jaw attached to the face as the head turns.
      float jaw=facePos.z+.64*(facePos.y-155.18)-.18*abs(facePos.x);
      float shade=(1.-smoothstep(4.28,5.27,jaw))*(1.-smoothstep(159.6,162.8,facePos.y));
      lit*=mix(vec3(1.),vec3(.73,.535,.554),shade);
`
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
      transformed.y+=lip*(expression.x*.052*smoothstep(.26,1.26,mx)*(1.-smoothstep(1.44,2.42,mx))
        -expression.y*.116*(1.-smoothstep(.0,1.34,mx))*(1.-smoothstep(157.5,157.82,position.y)));
    `)
    s.fragmentShader=uniforms+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*1254.;
      p.y+=(abs(p.x-627.)-230.)*.054*(1.-smoothstep(130.,226.,abs(p.y-614.)));
      p.y-=(p.y-614.)*.113*smoothstep(71.,158.,abs(p.x-627.))*(1.-smoothstep(78.,174.,abs(p.y-614.)));
      float side=sign(p.x-627.);
      vec2 local=p-vec2(627.+side*241.,609.);
      float t=clamp((abs(p.x-627.)-114.)/282.,0.,1.);
      float aperture=sin(t*3.14159);
      float topY=655.-t*76.-45.*aperture, lowerY=659.-t*74.+44.*aperture;
      float lid=smoothstep(0.,.18,aperture);
      float blink=gaze.z*lid;
      float line=mix(topY,lowerY,blink);
      float eyeWet=lid*smoothstep(line-4.,line+4.,p.y)*(1.-smoothstep(lowerY-2.,lowerY+4.,p.y));
      vec2 sampleP=p;
      sampleP.y-=blink*(lowerY-topY)*smoothstep(484.,line,p.y)*(1.-smoothstep(line,line+9.,p.y));
      sampleP.y+=expression.z*15.*(1.-t)*smoothstep(393.,467.,p.y)*(1.-smoothstep(493.,553.,p.y));
      sampleP.xy-=gaze.xy*eyeWet*(1.-smoothstep(62.,93.,length(local)));
      vec3 paint=texture2D(map,vec2(sampleP.x,1254.-sampleP.y)/1254.).rgb;
      float iris=1.-smoothstep(58.,69.,length(local-gaze.xy));
      // The original inked lid is part of the portrait. Fade its crease
      // into the local skin tone as the lashes sweep over it.
      vec3 skin=texture2D(map,vec2(.506,.73)).rgb;
      float fold=smoothstep(503.,548.,p.y)*(1.-smoothstep(line-17.,line-6.,p.y));
      paint=mix(paint,skin*vec3(.956,.878,.887),blink*.934*fold);
      float liner=1.-smoothstep(2.,6.,abs(p.y-line));
      paint=mix(paint,vec3(.052,.012,.021),liner*blink);
      float fringe=1.-smoothstep(349.,589.,p.y);
      float edge=smoothstep(315.,472.,abs(p.x-627.));
      paint*=vec3(1.,.985,.985)*(1.-.331*fringe-.296*edge);
      paint*=1.-.26*eyeWet*iris-.12*eyeWet;
      float mouth=1.-smoothstep(16.,61.,abs(p.y-1014.));
      paint.g-=.048*mouth*(1.-smoothstep(48.,116.,abs(p.x-627.)));
      paint=mix(vec3(.816,.563,.528),paint,smoothstep(.1,3.46,facePos.z));
      diffuseColor.rgb*=paint;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.8,.24,eyeWet*(1.-gaze.z));
    `).replace('#include <opaque_fragment>',`
      vec3 view=normalize(vViewPosition);
      float facing=max(0.,dot(normal,view));
      float silhouette=1.-smoothstep(.01,.19,facing);
      vec2 spot=local-gaze.xy-vec2(9.+normal.x*22.,-9.+normal.y*15.);
      float wet=eyeWet*(1.-gaze.z)*smoothstep(.1,3.46,facePos.z);
      vec3 lit=mix(outgoingLight,paint*vec3(1.03,.967,.973),.51);
      lit+=wet*(.38*exp(-dot(spot,spot)*.014)+vec3(.022,.001,.003)*iris);
      lit+=pow(1.-facing,3.)*vec3(.063,.039,.073);
      ${jawShadow}
      outgoingLight=mix(lit,lit*vec3(.42,.27,.33),silhouette*.76);
      #include <opaque_fragment>
    `)
  }
  return m
}
// The two atlases use the same landmark grid as the player. Keep eyelid
// motion in face coordinates and apply the atlas offset only on sampling.
function courtFace(map,tile,eyes,expression){
  const m=new T.MeshStandardMaterial({map,roughness:.72})
  if(eyes.scarlet)m.defines.SCARLET_MOON=1
  const centers=[[216,208],[212,205],[211,210],[214,211],[213,207],[211,208],[214,211],[213,215],[211,216],
    [210,208],[212,204],[213,210],[211,203],[213,209],[212,209],[215,212],[214,212],[214,212]]
  const [x,y]=centers[tile]
  const cell=tile%9
  const height=[1.09,1.14,1.13,1.16,.94,1.1,1.1,1.21,.98,1.19,1.11,1.04,.89,1.12,1,1.06,1.09,1.015][tile]
  m.onBeforeCompile=s=>{
    s.uniforms.gaze=eyes
    s.uniforms.portrait={value:new T.Vector4(cell%3,2-Math.floor(cell/3),x*3-627,y*3-609)}
    s.uniforms.opening={value:height}
    s.uniforms.irisTint={value:eyes.iris||new T.Color(0)}
    s.uniforms.expression=expression
    s.uniforms.foxEye={value:tile===9?1:eyes.slit?.68:0}
    const vars='varying vec3 facePos;uniform vec3 expression;\n'
    s.vertexShader=vars+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      facePos=position;
      float corner=smoothstep(.17,1.19,abs(facePos.x))*(1.-smoothstep(1.26,2.,abs(facePos.x)));
      transformed.y+=exp(-pow(abs(facePos.y-157.8)*1.68,2.))*corner*(.095*expression.x-.133*expression.z);
    `)
    s.fragmentShader=vars+'uniform vec4 portrait;uniform vec3 gaze,irisTint;uniform float opening,foxEye;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*1254.;
      float dx=abs(p.x-627.), side=sign(p.x-627.);
      float around=1.-smoothstep(86.,194.,abs(p.y-609.));
      float t=clamp((dx-108.)/283.,0.,1.);
      float lid=sin(3.1415926*t),mask=smoothstep(.025,.32,lid);
      float top=609.+24.-57.*t-46.*lid, bottom=635.-32.*t+41.*lid;
      float blink=max(gaze.z,side<0.?expression.y:0.)*mask;
      float line=mix(top,bottom,blink);
      float wet=mask*smoothstep(line+1.,line+6.,p.y)*(1.-smoothstep(bottom-3.,bottom+4.,p.y));
      vec2 center=vec2(side*243.+627.,609.);
      vec2 local=p-center-gaze.xy;
      float radius=length(local*vec2(1.,1.1));
      vec2 sampleP=p-gaze.xy*wet*(1.-smoothstep(61.,96.,radius));
      sampleP.y-=(bottom-top)*blink*smoothstep(522.,line-4.,p.y)*(1.-smoothstep(line-3.,line+3.,p.y));
      sampleP.y-=(sampleP.y-609.)*(opening-1.)*around;
      // The painted iris sits just under the upper lash line.
      sampleP.x+=(p.x-627.)*.043*around;
      sampleP.y+=expression.z*16.*(1.-t)*smoothstep(410.,464.,p.y)*(1.-smoothstep(497.,556.,p.y));
      sampleP+=portrait.zw;
      sampleP.y-=max(0.,sampleP.y-1050.)*.205;
      sampleP.x-=side*smoothstep(975.,1226.,sampleP.y)*dx*.121;
      vec2 uv=vec2(sampleP.x,1254.-sampleP.y)/1254.;
      vec3 paint=texture2D(map,(clamp(uv,.019,.981)+portrait.xy)/3.).rgb;
      vec3 skin=texture2D(map,(portrait.xy+vec2(.53,.763))/3.).rgb;
      float sideFade=smoothstep(340.,448.,dx);
      float face=smoothstep(.57,3.68,facePos.z);
      paint=mix(paint,skin*vec3(1.,.877,.848),sideFade*.74);
      paint=mix(skin*vec3(.87,.78,.76),paint,face);
      paint*=vec3(1.,.997,.992)*(1.-.226*(1.-smoothstep(290.,573.,p.y))-.155*sideFade);
      vec2 rouge=(p-vec2(627.+side*271.,729.))/vec2(142.,78.);
      paint=mix(paint,vec3(1.,.213,.225),.137*face*exp(-dot(rouge,rouge)));
      vec2 lips=(p-vec2(627.,1006.))/vec2(77.,21.);
      float tint=face*exp(-dot(lips,lips));
      paint=mix(paint,vec3(.91,.067,.102),tint*(.175+.14*foxEye));
      float brow=550.-123.*t;
      float fold=smoothstep(brow,brow+31.,p.y)*(1.-smoothstep(line-17.,line-4.,p.y));
      float crease=exp(-pow(abs((p.y-line+37.)*.104),2.));
      vec3 lidColor=skin*mix(vec3(.981,.907,.904),vec3(.76,.468,.51),smoothstep(brow+22.,line,p.y));
      paint=mix(paint,lidColor*(1.-.083*crease),fold*smoothstep(0.,.557,blink));
      float closed=1.-smoothstep(3.,9.,abs(p.y-line));
      paint=mix(paint,vec3(.036,.009,.025),blink*closed);
      float eye=wet*face*(1.-blink)*(1.-smoothstep(48.,64.,radius));
      float lower=smoothstep(-32.,41.,local.y);
      // Preserve the painted pupil, lid and catchlights over the costume's iris colour.
      float pigment=max(irisTint.r,max(irisTint.g,irisTint.b));
      float luminance=dot(paint,vec3(.36,.54,.1));
      vec3 dye=irisTint*(.08+.43*lower+1.31*luminance);
      paint=mix(paint,dye,eye*min(1.,pigment*4.)*.67*(1.-smoothstep(.49,.82,luminance)));
      paint*=1.-eye*(.21+.43*(1.-lower));
      float pupil=length(local*vec2(1.+1.28*foxEye,.9-.34*foxEye));
      paint=mix(paint,vec3(.044,.007,.015),eye*(1.-smoothstep(13.,22.,pupil))*.75);
      float liner=exp(-pow(abs((p.y-top+3.)*.12),2.))*mask*(1.-blink)*face;
      paint=mix(paint,vec3(.07,.008,.018),liner*.42);
      #ifdef SCARLET_MOON
        // Preserve the atlas ink and seal. The outer lashes, cheek and lip are
        // warmer in her portrait, with a soft shadow under the swept fringe.
        float fringeShade=(1.-smoothstep(340.,566.,p.y-.23*(p.x-627.)))*face;
        paint*=1.-vec3(.085,.206,.206)*fringeShade;
        paint=mix(paint,vec3(.97,.139,.154),.23*face*exp(-.66*dot(rouge,rouge)));
        paint=mix(paint,vec3(.48,.014,.037),.37*tint);
        paint=mix(paint,vec3(.033,.005,.012),.54*liner*smoothstep(.21,.75,t));
      #endif
      diffuseColor.rgb*=paint;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.74,.36,wet*(1.-gaze.z));
    `).replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      vec3 lit=mix(outgoingLight,paint*vec3(1.035,.985,1.01),.62);
      vec2 spot=local-vec2(-17.+normal.x*10.,-11.+normal.y*11.);
      vec2 fleck=local-vec2(21.+normal.x*9.,19.);
      float arc=exp(-pow(abs((radius-42.)*.203),2.));
      lit+=eye*(vec3(1.,.937,.86)*(.75*exp(-dot(spot,spot)*.022)+.44*exp(-dot(fleck,fleck)*.078))
               +lower*arc*(paint*.43+vec3(.139,.055,.027)*foxEye));
      lit+=vec3(.063,.067,.099)*wet*(1.-blink)*exp(-pow(abs((p.y-bottom+5.)*.26),2.));
      lit+=vec3(.104,.039,.042)*tint*exp(-pow(abs(lips.y-.53)*4.,2.));
      #ifdef SCARLET_MOON
        lit+=vec3(.31,.122,.135)*tint*exp(-pow(abs(lips.y-.44)*6.,2.));
        lit+=vec3(.44,.12,.018)*eye*lower*arc;
      #endif
      lit+=vec3(.086,.047,.083)*pow(1.-facing,3.);
      ${jawShadow}
      outgoingLight=lit*mix(vec3(.623,.443,.469),vec3(1.),smoothstep(.0,.156,facing));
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
  const face=court?courtFace(tile<9?tex.faces:tex.muses,tile,eyes,expression):skinMaterial(tex,eyes,expression)
  add(grid(126,133,(u,v)=>{
    const t=u*2-1
    const y=v<.69?154.37+10.26*v/.69:164.63+10.27*(v-.69)/.31
    return shape(t*(.49+.51*t*t)*PI,y,!court)
  },true),face,head)
  const ears=new T.MeshStandardMaterial({map:tex.anime,color:tile===6?0xe3ae96:court?0xffece5:0xffffff,roughness:.77,side:T.DoubleSide})
  const lashes=new T.MeshStandardMaterial({color:0x2f1019,roughness:.73,side:T.DoubleSide})
  lashes.onBeforeCompile=s=>{
    s.uniforms.gaze=eyes
    s.uniforms.wink=court?expression:{value:V()}
    s.vertexShader='attribute vec3 blinkOffset;uniform vec3 gaze,wink;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed+=blinkOffset*max(gaze.z,position.x<0.?wink.y:0.);')
  }
  // Sample both lid edges on the same UV contour. Curl the tips down as the lids meet.
  function fringe(side){
    const row=Array.from({length:49},(_,i)=>{
      const t=i/48,f=sin(PI*t)
      // Invert the portrait UV and eyelid warp, including Yinling's tilt.
      const dx=court?108+283*t:114+282*t
      const point=py=>{
        if(!court)py=614+(py-614)/(1-.113*fade(dx,71,158))-(dx-230)*.054
        let y=162.18-(py-609)/77,a=Math.asin(dx/445)
        for(let j=0;j<2;j++){
          const [,,,u,v]=shape(a,y)
          y+=((1-v)*1254-py)/77
          a+=(dx+627-u*1254)/(449*cos(a))
        }
        return V(...shape(side*a,y,!court).slice(0,3))
      }
      return court?[point(633-57*t-46*f),point(635-32*t+41*f),fade(f,.025,.32)]
        :[point(655-76*t-45*f),point(659-74*t+44*f),fade(f,0,.18)]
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
    if(court)strip(48,3,(u,v)=>[Math.round(u*48),.033*v,.049*(2*v-1)*sin(PI*u),v*.124*sin(PI*u)])
    const last=court?12:13
    for(let j=0;j<=last;j++){
      const t=j/last,i=13+Math.round(t*33),l=court?.122+.22*t*t+(j%3===0?.107:.013):.052+.334*t*t+.15*(j%3===0)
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
