import * as T from './vendor/three.js'
import {PI,tau,sin,cos,max,min,abs,exp,lerp,clamp,fade,grid,sample,random} from './geometry.js'

const sq=x=>x*x, bell=x=>exp(-x*x)
const sides=[-1,1]
const tint=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
const sRGB=hex=>new T.Color(hex).toArray()
function paint(name,roughness=.58,metalness=0,map=null){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,map,side:T.DoubleSide})
  m.name='Hizuki · '+name
  return m
}

// Head-local centimetres. Planes through the chin, mandibular turn,
// zygoma, temples and occiput. The last column controls frontal flatness.
const skull=[
 [154.133,.05,5.54,5.431,1],[154.284,.621,5.886,4.398,.92],
 [154.698,1.368,6.153,2.426,.85],[155.228,2.202,6.221,-.369,.75],
 [156.023,3.209,6.045,-2.948,.705],[156.68,4.107,6.037,-4.396,.678],
 [157.45,4.927,6.148,-5.607,.68],[158.22,5.552,6.39,-6.8,.65],
 [159.2,6.058,6.67,-7.96,.652],[160.29,6.491,6.904,-8.91,.664],
 [161.36,6.781,6.992,-9.47,.69],[162.5,6.997,7.053,-9.89,.715],
 [163.53,7.057,7.302,-10.1,.75],[164.61,7.082,7.594,-10.23,.785],
 [165.94,7.062,7.727,-10.21,.803],[167.44,6.973,7.71,-10.03,.82],
 [168.97,6.746,7.235,-9.659,.863],[170.51,6.396,6.442,-9.081,.891],
 [171.916,5.814,5.217,-8.24,.93],[173.19,4.805,3.92,-6.875,.97],
 [174.273,3.34,2.285,-5.11,1],[174.91,1.87,.724,-3.341,1],[175.186,.03,-1.202,-1.245,1]]
let previous,section
function ring(y){
  return y===previous?section:(section=sample(skull,previous=y))
}
function expressionLine(x){
  const t=x/1.86
  return 157.631+.166*t*t+.198*t**4.77+.043*bell((x-.48)/.42)-.021*bell(x/.24)
}
function relief(q,y){
  const shape=(x,h,w,d)=>exp(-sq((q-x)/w)-sq((y-h)/d))
  // Continuous orbital rim, a shallow socket, malar pad, rounded temple.
  const orbit=-.802*shape(3.433,162.625,2.94,1.557)+.284*shape(3.43,162.607,1.922,.946)
    +.129*shape(3.7,164.21,2.429,.629)+.197*shape(4.183,161.06,2.049,1.462)
    -.038*shape(4.85,158.22,1.462,.97)-.188*shape(5.28,162.714,.879,1.129)
  const ridge=.101*shape(0,161.86,.669,1.345)+.396*shape(0,160.837,.745,1.081)
    +.829*shape(0,160.057,.736,.68)+.168*shape(0,159.974,.457,.279)
    +.086*shape(.513,159.663,.379,.306)-.031*shape(.713,159.738,.152,.145)
    +.172*shape(.028,159.57,.287,.303)-.049*shape(0,159.202,.44,.184)
  let lips=0
  if(q<2.7&&y<159.52){
    const d=y-expressionLine(q)
    lips=(.171*bell((d-.136)/.237)+.224*bell((d+.24)/.373)-.06*bell(d/.074))*bell(q/1.347)
         -.071*shape(0,157.06,.784,.217)+.102*shape(0,157.7,1.994,.746)
         -.117*shape(1.812,157.98,.229,.231)+.052*shape(.202,158.416,.199,.445)
  }
  return ridge+orbit+lips+.048*shape(0,155.342,1.31,.64)
}
function depth(q,y){
  const [w,f,b,e]=ring(y),c=Math.sqrt(max(0,1-sq(q/w)))
  return (f+b)*.5+(f-b)*.5*c**e+relief(q,y)*fade(c,0,.53)
}
function rouge(q,y,z){
  const shape=(x,h,w,d)=>exp(-sq((q-x)/w)-sq((y-h)/d))
  const cheek=shape(4.29,160.953,2.527,1.32),bridge=shape(.15,159.815,1.175,.912)
  const crease=shape(3.65,163.51,2.176,.809),eye=shape(3.556,162.638,2.37,.897)
  const inner=shape(1.67,162.67,.85,1.055),ledge=shape(4.055,161.965,1.73,.53)
  const nose=shape(.492,159.514,.403,.182)+.487*shape(.03,159.305,.41,.232)
  const lip=shape(.17,157.658,1.51,.596),corner=shape(1.73,157.92,.401,.327)
  const under=shape(0,156.858,.976,.213)
  const warmth=(cheek*.741+bridge*.433+inner*.396+ledge*.718+corner*.45)
  const side=fade(q,4.42,7.1),rim=fade(y,165.7,169.81),edge=(side*.397+rim*.37)
  const jaw=(1-fade(z+.63*(y-155.446)-.16*q,3.18,5.37))*(1-fade(y,158.9,163.2))
  const shadow=crease*.454+eye*.511+.331*inner+.494*ledge+.446*under+.214*nose+.271*shape(.062,159.509,.219,.127)
  const v=fade(z,-.7,3.6)
  const a=shadow*v+.1*side+.57*edge+.824*jaw
  return [
    max(.24,.963-.278*a-.039*lip),
    max(.039,.986-.528*a-v*(.264*warmth+.353*lip)),
    max(.051,.916-.411*a-v*(.191*warmth+.153*lip))
  ]
}
function skinPoint(u,v){
  const a=2*u-1, phi=PI*a*(.416+.584*a*a),c=cos(phi)
  const y=v<.656?154.133+10.873*v/.656:165.006+(175.186-165.006)*(v-.656)/.344
  const [w,f,b,e]=ring(y),x=w*sin(phi),q=abs(x)
  const z=c>=0?(f+b)*.5+(f-b)*.5*c**e+relief(q,y)*fade(c,0,.53):(f+b)*.5+(f-b)*.5*c
  const h=y+4.47*fade(z,4.986,-6.887)*fade(y,164.264,156.817)
  // The cheek on her shared portrait supplies the skin undertone. All features
  // are now independent surfaces, including the eyelids in the closed pose.
  const col=rouge(q,h,z)
  const root=fade(h+.163*sq(x+.879),165.484,170.097)*fade(z,1,5.71)
  col[0]*=1-.087*root;col[1]*=1-.173*root;col[2]*=1-.145*root
  return [x,h,z,(210+3.52*x)/1254,1-(256.8-clamp((y-160.7)*3.99,-12,15))/1254,...col]
}

function expressions(m,eyes,expression,blink=false,iris=false){
  m.customProgramCacheKey=()=>'hizuki-'+m.name
  m.onBeforeCompile=s=>{
    s.uniforms.gaze=eyes;s.uniforms.emote=expression
    s.vertexShader='uniform vec3 gaze,emote;\n'+(blink?'attribute vec3 blinkOffset;\n':'')+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float q=abs(position.x);
      float u=min(q/1.808,1.06);
      float smile=(.095*(emote.x-.71)-.31*emote.z)*u*u*(.42+.58*u*u*u)*(1.-smoothstep(1.86,2.85,q));
      float lip=(position.y-157.8)*1.43;
      transformed.y+=smile*exp(-lip*lip)*smoothstep(2.4,4.21,position.z);
      float arch=(position.y-164.43)*1.46;
      transformed.y-=.36*emote.z*exp(-arch*arch)*smoothstep(.64,1.67,q)*(1.-smoothstep(2.1,4.27,q))*smoothstep(.4,3.52,position.z);
      ${blink?'transformed+=blinkOffset*max(gaze.z,position.x<0.?emote.y:0.);':''}
      ${iris?'vMapUv=(transformed.xy-vec2(sign(position.x)*(3.253-.141*smoothstep(4.066,5.124,q)),162.705)-gaze.xy)/5.4+.5;':''}
    `)
    const ink=m.name==='Hizuki · liner'
    const base=iris?.814:ink?.838:m.name==='Hizuki · skin'?.587:m.name==='Hizuki · lips'?.754:.496
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float silkEdge=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb,${base})+silkEdge*${ink?'vec3(.006,.001,.001)':'vec3(.035,.012,.016)'};
      outgoingLight*=mix(vec3(1.),vec3(.348,.138,.129),smoothstep(.396,.924,silkEdge));
      ${iris?'outgoingLight+=vec3(.917,.783,.682)*(1.-diffuseColor.a)*smoothstep(.083,.371,vColor.g); diffuseColor.a=1.;':''}
      #include <opaque_fragment>`)
  }
  return m
}

// Amber glass, a dark tapered pupil, copper limbal ring, radial fibres and two catchlights.
function amberMap(){
  const n=256,data=new Uint8Array(n*n*4)
  const white=[237,212,214]
  for(let i=0;i<n*n;i++){
    const x=((i%n+.5)/n-.5)*4.673,y=((Math.floor(i/n)+.5)/n-.5)*5.384+.048
    const dx=1.059*x,dy=.854*y,r=Math.sqrt(dx*dx+dy*dy)
    let c=white,glint=0
    if(r<1.071){
      const a=Math.atan2(y,x)
      const rays=sin(46*a+4*r+.99*sin(25*a))+.541*sin(119*a-7*r)+.6*cos(21*a+1.43*sin(31*a))+.523*cos(12*a+2.71*sin(6*a)-r)
      const arc=y+.475-.201*x*x+.031*sin(x*10.41)+.022*cos(21.66*x+2.1),fire=fade(y,.14,-.315)
      c=tint([150,22,10],[255,129,17],fire)
      c=tint(c,[255,216,103],.97*bell(arc/.201))
      c=c.map((v,j)=>v+(rays*(23+38*fire)+13*bell((r-.461)/.051))*fade(r,.191,.623)*(j===1?1:.55))
      c=tint(c,[138,44,29],fade(r,.884,.984))
      c=tint(c,[78,18,28],fade(r,.903,.983))
      const slit=Math.hypot(x*(2.024+.553*fire),1.368*(y-.048))+.513*abs(x)*fire
      c=tint(c,[83,1,8],fade(slit,.629,.493))
      c=tint(c,[62,2,7],fade(slit,.521,.383))
      c=tint(c,white,fade(r,1.032,1.07))
      const strip=bell((x+.56)/.121)*bell((y-.13-.021*x)/.036)
      const pair=fade(Math.hypot(x-.148,y-.067),.092,.019)+.479*fade(Math.hypot(x-.607,y-.023),.089,.037)
      const glass=.448*bell(arc/.067)*fade(r,.961,.748)*(.679+.326*cos(19*x+1.22*sin(x*7)))+.68*bell((x-.681)/.042)*bell((y+.282)/.043)+.72*bell((x-.634)/.071)*bell((y+.456)/.139)+.456*bell((r-.831)/.045)*fire
      const rim=bell((r-.857)/.057)*fade(x,.596,.722)*fade(y,.323,.142)
      glint=clamp(.654*strip+.879*pair+1.188*rim+.134*glass)
      const flare=1.035*strip+1.89*pair+glass+1.011*rim+.695*bell((x+.591)/.061)*bell((y+.357)/.068)+.57*bell((x-.427)/.038)*bell((y+.248)/.047)+.824*bell((x-.349)/.054)*bell((y+.416)/.052)+.159*bell((x+.29)/.271)*bell((y+.192)/.097)
      c=tint(c,[255,247,226],clamp(flare))
    }
    for(let j=0;j<3;j++)data[4*i+j]=clamp(c[j],0,255)
    // The iris is opaque. Store the catchlights in the spare channel
    // so the upper lid can shade the iris without dulling the reflections.
    data[4*i+3]=255-237*glint
  }
  const map=new T.DataTexture(data,n,n)
  map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter
  map.generateMipmaps=true;map.needsUpdate=true;map.name='Hizuki amber'
  return map
}

// In the drawing the inner canthus sits below the outer. The mid-lid has
// more fullness than the two corners. Every eye layer shares both edges.
const lid=[
  [0,162.257,162.257],[.069,162.557,162.24],[.194,162.819,162.206],
  [.399,163.037,162.138],[.555,163.119,162.102],[.68,163.146,162.192],[.765,163.142,162.267],
  [.841,163.108,162.352],[.916,163.094,162.537],[.982,163.052,162.849],
  [1,162.974,162.974]]
function aperture(t){
  const q=1.582+3.672*t,d=max(0,sin(PI*t))
  const [top,base]=sample(lid,t)
  return {q,top:top+.076*d,base:base-.028*d,closed:162.165-.173*d+.52*t**4.35,d}
}
function wing(t){
  return .016+.289*fade(t,.007,.343)+.122*sin(PI*t)+.154*bell((t-.786)/.169)-.034*fade(t,.849,1)
}

export function scarletHead({head,add,tex,eyes,expression,full,remesh}){
  const skin=expressions(paint('skin',.674,0,tex.muses),eyes,expression)
  skin.defines.SCARLET_MOON=1
  skin.side=T.FrontSide
  add(head,skin,grid(full?206:156,full?152:108,skinPoint,true))
  const iris=expressions(paint('amber',.413,0,remesh?null:amberMap()),eyes,expression,true,true)
  if(!remesh){
    // Aim once per draw in head space, including when the camera or the giant moves.
    const view=new T.Vector3(),center=new T.Vector3(0,162.7,6),local=new T.Matrix4()
    iris.onBeforeRender=(_renderer,_scene,pass)=>{
      const camera=pass.userData.viewer??pass
      local.copy(head.matrixWorld).invert()
      if(camera.isOrthographicCamera)view.setFromMatrixColumn(camera.matrixWorld,2).transformDirection(local)
      else view.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(local).sub(center).normalize()
      // Ease back to neutral at profile instead of pinning the pupils to the corners.
      const follow=fade(view.z,.04,.58)
      eyes.value.x=follow*clamp(view.x*1.542,-.737,.737)
      eyes.value.y=follow*clamp(view.y*.416,-.246,.246)
    }
    iris.addEventListener('dispose',()=>iris.map.dispose())
  }
  const ink=expressions(paint('liner',.934),eyes,expression,true)
  const detail=expressions(paint('detail',.658),eyes,expression)
  const lips=expressions(paint('lips',.422),eyes,expression)
  const rand=random(8125)
  // To keep the lid tracking the globe, its end position is sampled
  // from the same surface as the open position, down to the lash tips.
  function film(m,n,k,fn,flip=false){
    const moving=m===iris||m===ink
    const offset=moving?new Float32Array((n+1)*(k+1)*3):null
    let i=0
    const g=grid(n,k,(u,v)=>{
      const [x,y,h,c]=fn(u,v,0),z=depth(abs(x),y)+h
      if(moving){
        const [bx,by,bh]=fn(u,v,1)
        offset[i++]=bx-x;offset[i++]=by-y;offset[i++]=depth(abs(bx),by)+bh-z
      }
      return [x,y,z,u,v,...c]
    },false,flip)
    if(moving)g.setAttribute('blinkOffset',new T.BufferAttribute(offset,3))
    add(head,m,g)
  }
  const liner=sRGB(0x250308),smoke=sRGB(0x6b131c),cherry=sRGB(0xb54e51),flesh=sRGB(0xffb6ad),gleam=sRGB(0xffe5d9)
  function dot(m,x,y,w,d,rot,h,c,shift=0){
    film(m,full?10:7,1,(u,v,b)=>{
      const dx=w*cos(u*tau)*v,dy=d*sin(u*tau)*v
      return [x+dx*cos(rot)-dy*sin(rot),y+dy*cos(rot)+dx*sin(rot)+b*shift,h+.008*(1-v*v),c]
    },true)
  }
  for(const s of sides){
    film(iris,full?64:27,full?19:8,(t,v,b)=>{
      const {q,top,base,closed,d}=aperture(t)
      const y=b?closed:lerp(base,top,v)
      const shadow=fade(v,.311,.921)*.818+.816*fade(d,.656,.137)+.311*fade(t,.682,.863)*fade(v,.431,.89)+.331*fade(t,.235,.076)+.096*fade(t,.65,.911)+.058*bell((t-.613)/.147)*fade(v,.305,.754)+.087*fade(v,.157,.01)+.223*fade(t,.587,.785)+.471*fade(t,.431,.256)*fade(v,.164,.848)
      const density=shadow*(.71+.447*shadow)
      const c=[1.07*exp(-.793*density),1.041*exp(-1.176*density),1.082*exp(-1.109*density)]
      return [s*q,y,.067+d*(.091+.091*sin(PI*v))*(1-b),c]
    },s<0)
    // Draw the lid margin and its turned-up tip as one continuous strip.
    film(ink,full?76:37,full?7:4,(u,v,b)=>{
      const t=1.419*u,{top,closed,d}=aperture(min(t,1))
      const q=1.582+3.672*t+.155*fade(t,.851,1.419)
      const w=clamp((t-.826)/.593),k=fade(t,b?.847:.825,b?1.021:1.067)
      const body=wing(t)*(b?.717:1)*(1-.084*fade(t,.779,1))
      const h=(.418+.051*sin(PI*w))*(1-w)**2.51*(b?.843:1)
      const y=(b?closed:top)+body*(v-(b?.227:.135))
      const tip=(b?162.411:163.089)+(b?.556*w+.471*w*w:-.229*w+1.296*w*w)+(v-.211)*h-(1-b)*(.197-.223*v)*bell((t-.996)/.069)
      const z=.089+.144*d+.043*sin(PI*v)+(.085+.616*w)*w
      return [s*q,lerp(y,tip,k),z,tint(tint(liner,smoke,fade(v,.67,1)*.271),cherry,.476*fade(t,.16,0))]
    },s<0)
    // The fine point inside the corner arches off the heavy lash.
    film(ink,full?11:8,full?3:2,(u,v,b)=>{
      const t=.367*u,{q,d,top,closed}=aperture(t)
      const point=fade(t,.225,.013)*(1-b)
      const y=(b?closed:top)+.27*wing(t)+.07*point+(v-.48)*.141*sin(PI*u)
      return [s*(q-.094*point),y,.097+.141*d,tint(smoke,liner,fade(u,.012,.435))]
    },s<0)
    // Fold above the lash roots and a lip of light under the fold.
    film(ink,full?43:24,full?5:3,(t,v,b)=>{
      const {q,d,top}=aperture(t)
      const y=top+.192+.088*sin(PI*t)+1.021*wing(t)+(.152*d+.038)*(v-.661)-b*(.211+.291*d)
      const c=tint(tint(flesh,smoke,.926*bell((v-.588)/.431)),flesh,1-d**.32)
      return [s*(q-.192*fade(t,.513,.007)),y,.046+.012*sin(PI*v),tint(c,flesh,b*.617)]
    },s<0)
    film(ink,full?33:26,full?4:3,(t,v,b)=>{
      const {q,d,base,closed}=aperture(t)
      const y=(b?closed:base)-(.134*d+.256*fade(t,.462,.847)+.018)*(1-v)*fade(t,1,b?.88:.957)+.021
      const c=tint(tint(flesh,cherry,.14),tint(cherry,smoke,.314+.573*t),fade(v,.036,.708)*fade(t,.132,.406))
      return [s*q,y,-.007+(.082+.087*d)*fade(v,0,.933),c]
    },s<0)
    film(ink,full?44:24,full?4:2,(u,v,b)=>{
      const t=.218+.781*u,{q,base,closed}=aperture(t)
      const f=fade(u,.004,.194),w=(.017+.133*u+.151*u**4+.073*fade(u,.644,.771)*fade(u,.963,.841))*f*(1-(b?1:.257)*fade(t,.813,.998))
      const y=(b?closed:base)+.019+(.046+.036*(1-b))*fade(t,.85,.995)-w*(1-v)
      return [s*q,y,.159+.093*sin(t*PI)+.051*u,tint(cherry,liner,.33+.598*u**.874)]
    },s<0)
    for(let j=0;j<8;j++){
      const t=[.583,.727,.754,.771,.809,.863,.904,.942][j]+rand()*.018
      const {q,top,d,closed}=aperture(t)
      const w=.032+rand()*.044+.062*t,span=.076+rand()*.131+.226*t
      const curl=.166+rand()*.159+.046*(j%3===0)
      film(ink,full?9:5,full?3:1,(u,v,b)=>{
        const x=q+span*(.497*u+1.189*u*u)*t+(v-.5)*w*1.911*(1-u)**1.072
        const y=(b?closed:top)+(.121+.093*d)*(b?.421:1)+((span+curl*.502)*u-curl*u*(1-u))*(b?-.547:1)
        return [s*x,y,.263+.51*u+.082*sin(PI*u),tint(liner,smoke,u*.313)]
      },s>0)
    }
    for(let j=0;j<5;j++){
      const t=[.608,.667,.731,.809,.871][j]+rand()*.013
      const {q,base,closed}=aperture(t)
      const len=.118+rand()*.062+.116*t+.061*(j===1||j===3)
      film(ink,full?7:4,full?2:1,(u,v,b)=>{
        const x=q+len*(.969*u*u+.424*u+.175*u*(j%2))*(t-.212)+(v-.5)*(.198+.053*(j%2))*(1-u)**.928
        return [s*x,(b?closed:base)-.021-len*u,.223+.074*u,tint(liner,cherry,.096+.308*u)]
      },s<0)
    }
    for(let j=0;j<9;j++){
      const t=.591+.037*j+.008*sin(8*j),{q,base,closed}=aperture(t)
      const len=.127+.124*sq(cos(7.18*j))
      film(ink,full?6:4,1,(u,v,b)=>{
        const x=q+len*u*(.832*u+.383*sin(1.53*j))+(v-.462)*.072*(1-u)
        return [s*x,(b?closed:base)-.073-len*u,.206+.161*u,tint(smoke,cherry,.212*u)]
      },s<0)
    }
    // Fine root lashes, with a short copper edge just inside the lid.
    for(let j=0;j<19;j++){
      const t=.151+.0467*j+.014*sin(1.859*j)
      const {q,top,closed}=aperture(t)
      const span=.042+.125*sq(sin(j*7.094))+.246*t
      film(ink,full?6:4,1,(u,v,b)=>{
        const x=q+(span+.47*t)*(.52*u*u+.194*u)+(v-.5)*.047*(1-u)
        const y=(b?closed:top)+(.061+.351*wing(t))*(b?.379:1)+span*(.711*u+.422*u*u)*(b?-.626:1)
        return [s*x,y,.216+.244*u+.036*t,tint(liner,smoke,u*.511)]
      },s>0)
    }
    film(ink,full?33:24,2,(t,v,b)=>{
      const {q,top,d,closed}=aperture(t)
      const y=(b?closed:top)+(.906*wing(t)+.013+.092*v*d)*(b?.356:1)
      const c=tint(smoke,sRGB(0xffe3c9),clamp(.316+.675*d*bell((t-.42)/.297)))
      return [s*(q-.112*fade(t,.397,0)),y,.083+.116*d,c]
    },s<0)
    // Particle-size tear line and glints.
    for(const [t,w] of [[.31,.102],[.351,.018],[.677,.064],[.755,.03],[.809,.024]]){
      const {q,base,closed}=aperture(t)
      dot(ink,q*s,base-.067,w,.022,s*(t-.41),.267,gleam,closed-base)
    }
    const brow=[[0,1.142,164.033,.018],[.161,1.718,164.292,.247],[.421,2.88,164.795,.276],[.683,4.191,165.04,.164],[.863,5.028,165.002,.088],[1,5.595,164.843,.004]]
    film(detail,full?29:23,full?5:3,(t,v)=>{
      const [x,y,w]=sample(brow,t)
      const c=tint(sRGB(0x682123),sRGB(0xa05d52),.424*fade(v,.5,.97)+.908*fade(t,.295,.004))
      return [s*x,y+w*(v-.49),.044+.022*sin(PI*v),c]
    },s<0)
    for(let j=0;j<19;j++){
      const t0=rand()*.816,h0=rand()*.069
      film(detail,full?4:3,1,(u,v)=>{
        const [x,y,w]=sample(brow,t0+.16*u)
        return [x*s,y+(.835*u-.527)*w+h0+(v-.5)*.026*sin(PI*u),.082,tint(sRGB(0x6d2925),sRGB(0xb77762),u*.69)]
      },s>0)
    }
    // Gently shaded alar margin and a short dimple at the corner of the mouth.
    film(detail,full?11:8,full?3:2,(u,v)=>{
      const x=.338+.213*u,y=159.553+.071*(u-.54)+.063*u*u
      return [s*x,y+(v-.5)*.053*sin(PI*u),.048,tint(flesh,smoke,sin(PI*u)**.54*.535)]
    },s<0)
    film(detail,full?12:9,2,(u,v)=>{
      const edge=sin(PI*u),x=.231+.205*sin(PI*u*.827)+(v-.5)*.112*edge
      const y=159.398+.331*u
      return [s*x,y,.027,tint(sRGB(0xffb5a8),sRGB(0xbf7c74),.642*edge)]
    },s<0)
    dot(detail,s*1.779,157.974,.077,.072,s*.7,.061,sRGB(0xaa3941))
    for(const [x,y,r] of [[3.733,161.14,.044],[4.68,161.27,.025],[2.363,161.227,.03],[3.914,161.071,.021],[4.527,160.909,.011]])dot(detail,s*x,y,r,r*.7,0,.025,gleam)
  }
  // Vermilion lacquer. Two lip lobes turn away from the central parting.
  for(const s of sides){
    film(lips,full?60:30,full?9:5,(u,v)=>{
      const x=(u-.5)*3.616,q=abs(x),t=clamp(q/1.808),d=expressionLine(q)
      const upper=(.191+.136*bell((q-.401)/.322))*(1-t**1.57)
      const edge=s>0?d+upper+.03*(1-t):lerp(156.978,expressionLine(1.808),t**2.629)
      const y=lerp(d+s*.03*(1-t),edge,v)
      // Coarser cheek triangles stand proud at the corners of the smile.
      const h=(.056+.036*sin(PI*v)*(1-t))*(1-.86*v*v)+.021*t*t*v*v
      const pigment=tint(sRGB(s>0?0xd62f3a:0xf4484a),sRGB(s>0?0xff9e94:0xffb1a8),v**1.416)
      const shade=tint(pigment,sRGB(0x8d181f),.39*t**2)
      return [x,y,h,tint(shade,flesh,.971*fade(v,.542,1)*(1-t**3))]
    },s<0)
  }
  film(detail,full?49:31,full?3:2,(u,v)=>{
    const x=(u-.5)*3.692,q=abs(x),a=expressionLine(q)
    const w=.12+.127*bell(q/.67)-.039*bell((q-1.518)/.442)
    return [x,a+(v-.5)*w,.164,tint(sRGB(0x971829),sRGB(0xbf303b),.29+.44*bell(q/.707))]
  })
  dot(lips,-.023,157.688,.352,.069,.108,.191,sRGB(0xffebe1))
  dot(lips,.411,157.222,.099,.042,.251,.108,sRGB(0xffe9d8))
  dot(lips,.142,157.284,.041,.039,.02,.113,gleam)
  dot(detail,.171,160.302,.117,.204,.442,.038,gleam)
  dot(detail,.212,160.549,.013,.024,.226,.034,gleam)
  // Short highlights along the lower waterline, bridge and lacquer edge.
  film(detail,full?17:12,full?3:2,(u,v)=>{
    const t=sin(PI*u)
    return [.13+.071*u+(v-.5)*.107*t,160.062+.61*u,.044,tint(sRGB(0xfdb6ac),gleam,.83*t)]
  },true)
  film(lips,full?16:12,full?3:2,(u,v)=>{
    const x=-.091+u*.741
    return [x,157.211+x*x*.15+(v-.5)*.034*sin(PI*u),.135,tint(sRGB(0xff978b),gleam,sin(PI*u)**1.5)]
  })
  // A brushed vermilion flame. The two small flecks are offset in height.
  const seal=sRGB(0xa61022),tip=sRGB(0xe3473c)
  film(detail,full?24:16,full?5:3,(u,v)=>{
    const d=max(.001,sin(PI*u))**1.64
    const x=.072*sin(PI*2*u+.823)-.022+(v-.5)*.366*d
    return [x,164.897+u*1.923,.035+.009*sin(v*PI),tint(seal,tip,.32+.48*u)]
  },true)
  for(const s of sides){
    film(detail,full?17:12,full?3:2,(u,v)=>{
      const d=sin(PI*u),x=s*(.072+.216*d+.047*sin(tau*u)+(v-.5)*.081*d)
      return [x,165.283+1.182*u-.081*s,.047,tint(seal,tip,.45+.22*s)]
    },s>0)
    dot(detail,s*.594,165.823+.02*s,.074,.084,-.393,.041,tip)
  }
  dot(detail,-.012,165.971,.044,.121,-.447,.057,sRGB(0xffaf74))
}
