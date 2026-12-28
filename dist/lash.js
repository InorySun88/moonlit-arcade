import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,max,min,clamp,lerp,fade,grid,random} from './geometry.js'

// The lash. Every link points where the handle pointed a moment ago, so a turn of the wrist runs
// down it as a wave, a pirouette winds it into a spiral and a cut unrolls it from grip to tip.
// At contact it is one straight line. `flow` comes from lashing() in staging.js.
const links=64,wake=16,kept=12,width=links+1,trail=.15,up=V(0,1,0)

export function braid(scene,light){
  const geo=grid(7,links,()=>[0,0,0])
  const lash=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tint:{value:light.color},heat:{value:0}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float heat;void main(){
      float k=abs(fract(st.y*28.)-.5),a=sin(st.x*18.85);
      vec3 spine=vec3(.34,.026,.069)+tint*(.41+.44*a+heat*(.5+st.y));
      gl_FragColor=vec4(mix(spine,vec3(1.4,.87,.37),smoothstep(.37,.4,k)),1.);
    }`}))
  // A soft light around it, always turned to the lens: the line has to read from across the hall.
  const glow={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}
  const halo=new T.Mesh(grid(1,links,()=>[0,0,0]),new T.ShaderMaterial({...glow,uniforms:{tint:{value:light.color},heat:{value:0},front:{value:0}},
    vertexShader:`attribute vec3 along;varying vec2 st;uniform float heat;void main(){
      st=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec2 d=(modelViewMatrix*vec4(along,0.)).xy;
      p.xy+=vec2(d.y,-d.x)/max(.0001,length(d))*(uv.x-.5)*(.05+.13*heat);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 st;uniform vec3 tint;uniform float heat,front;void main(){
      float x=abs(st.x-.5)*2.,crest=exp(-90.*pow(st.y-front,2.));
      vec3 c=tint*(.5*exp(-4.*x)*(1.-x))+vec3(1.6*exp(-15.*x))*(.35+crest);
      gl_FragColor=vec4(c,(heat*(.5+.5*st.y)+.12)*(1.-x*x));}`}))
  halo.geometry.setAttribute('along',new T.BufferAttribute(new Float32Array(width*6),3))
  // The sheet of light the whole line sweeps through the air.
  const veil=new T.Mesh(grid(links,wake,()=>[0,0,0]),new T.ShaderMaterial({...glow,uniforms:{tint:{value:light.color},power:{value:0}},
    vertexShader:'attribute float speed;varying vec2 st;varying float k;void main(){st=uv;k=speed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;varying float k;uniform vec3 tint;uniform float power;void main(){
      // Fine threads, brighter towards the tip, that part as they cool.
      float u=st.x,left=1.-st.y,comb=.5+.3*sin(u*57.+2.*sin(u*11.))+.2*sin(u*143.);
      float tip=exp(-pow((u-.965)*34.,2.)),body=smoothstep(.05,1.,u);
      vec3 c=tint*(body*body*(.1+.34*pow(comb,2.+5.*st.y))+.75*tip)+vec3(.42*tip*left+.3*exp(-16.*st.y)*body*comb);
      gl_FragColor=vec4(c,.8*k*power*left*left*(1.-smoothstep(.975,1.,u)));}`}))
  veil.geometry.setAttribute('speed',new T.BufferAttribute(new Float32Array(width*(wake+1)),1))
  for(const m of [lash,halo,veil]){m.frustumCulled=false;scene.add(m)}
  lash.name='whip line';lash.layers.enable(2);halo.renderOrder=6;veil.renderOrder=5

  const points=Array.from({length:width},()=>V()),ways=[],curves=[],rng=random(311),jags=Array.from({length:12},()=>V())
  const a=V(),b=V(),d=V(),back=V(),fore=V(),side=V(),lift=V(),tmp=V(),via=V()
  let last=null,struck=-1
  // Where the handle pointed `ago` seconds back.
  function way(ago,out){
    const t=last-ago
    let i=0
    while(i<ways.length-1&&ways[i].t>t)i++
    const older=ways[i],newer=ways[max(0,i-1)]
    return out.copy(older.d).lerp(newer.d,older===newer?0:clamp((t-older.t)/(newer.t-older.t)))
  }
  function remember(list,most,make){
    const o=list.length<most?make():list.pop()
    o.t=last;list.unshift(o);return o
  }
  function record(){
    const c=remember(curves,kept,()=>({p:new Float32Array(width*3)})).p
    for(let i=0;i<=links;i++)points[i].toArray(c,i*3)
  }
  function bend(t,g,mark,start,end,flow){
    const line=!g?.gardenVine
    if(lash.visible!==line||last===null||t<last||t-last>.3){ways.length=curves.length=0}
    lash.visible=line
    // The garden carries its own skinned thorns. Trace their actual path with the same halo and wake.
    if(g?.gardenVine){
      last=t
      g.gardenVine(mark,g.reach||0,start,end,points)
      record()
      draw(g.weight||0,flow)
      return
    }
    if(t!==last||!ways.length){last=t;remember(ways,48,()=>({d:V()})).d.subVectors(end,start).normalize()}
    a.copy(end)
    fore.subVectors(mark,a);const far=fore.length();fore.y=0;fore.normalize()
    side.crossVectors(up,fore)
    // Without a routine she still winds up, reaches and recovers.
    const live=flow?flow.live:g?.weight||0,reach=flow?0:g?.reach||0
    const lag=flow?.lag??.17,long=2.35*(flow?.grow??1),ring=flow?.ring||0,wrap=flow?.wrap||0,sweep=flow?.dir||[g?.x||0,g?.y||1]
    way(0,d);way(lag,back)
    const haste=clamp((1-d.dot(back))*1.6+ring)
    via.set(0,-sweep[1],0).addScaledVector(side,-sweep[0]).multiplyScalar(-1)
    const held=u=>flow?flow.hold(u):reach
    const reel=held(1)
    points[0].copy(a)
    for(let i=1;i<=links;i++){
      const u=(i-.5)/links,k=held(u)
      way(lag*u,d)
      if(ring){
        // A circle drawn by the arm: level overhead, or upright at her side.
        const q=flow.whirl(lag*1.5*u),p=flow.plane,x=cos(q),y=sin(q)*cos(p),c=cos(flow.yaw),s=sin(flow.yaw)
        tmp.copy(fore).multiplyScalar(x*c-y*s).addScaledVector(side,x*s+y*c).addScaledVector(up,sin(q)*sin(p)+flow.cone*(1-u))
        d.lerp(tmp,ring)
      }
      d.y-=(1-haste)*(.35+1.5*u)
      if(flow?.wave)d.addScaledVector(up,flow.wave*2*sin(u*9-t*15)*u)
      if(k){
        tmp.subVectors(mark,a).divideScalar(max(.01,far))
        d.normalize().addScaledVector(via,sin(PI*k)*.8).lerp(tmp,k)
      }
      d.normalize()
      const p=points[i].copy(points[i-1]).addScaledVector(d,lerp(long,far,k)/links)
      if(p.y<.03){
        // What reaches the floor lies there in a loose curl.
        const q=u*7,flat=Math.hypot(d.x,d.z),k=clamp(1-flat*1.6)*.8
        p.copy(points[i-1]).addScaledVector(tmp.set(d.x,0,d.z).addScaledVector(side,-cos(q)*k).addScaledVector(fore,-sin(q)*k-.1).normalize(),long/links);p.y=.03
      }
    }
    if(reel){
      d.subVectors(mark,points[links]).multiplyScalar(reel)
      for(let i=1;i<=links;i++){const u=i/links;points[i].addScaledVector(d,u*u)}
    }
    if(flow?.flick){
      // An aftershock of the first crack: a crest that runs down the straight line to the mark.
      for(let i=1;i<links;i++){
        const u=i/links,h=flow.flick.size*Math.exp(-(((u-flow.flick.at)/.17)**2))*(1-u**6)*fade(u,0,.4)
        points[i].addScaledVector(up,h).addScaledVector(side,h*flow.flick.side)
      }
    }
    if(wrap>.01){
      // Round and round the mark, tightening as it goes.
      const from=clamp(1-.17*wrap-.2,.35,.8),r=.34-.05*min(1,wrap-.3),angle=Math.atan2(-fore.x,-fore.z)
      const w=fade(wrap,0,.35)
      for(let i=1;i<=links;i++){
        const u=i/links,v=clamp((u-from)/(1-from)),q=angle+1.2-tau*wrap*v
        tmp.set(mark.x+sin(q)*r,mark.y+.34-.74*v*min(1,wrap),mark.z+cos(q)*r)
        if(u<from)tmp.lerpVectors(a,b.set(mark.x+sin(angle+1.2)*r,mark.y+.34,mark.z+cos(angle+1.2)*r),u/from)
        points[i].lerp(tmp,w)
      }
    }
    // At rest it hangs from her hand in loose turns.
    if(live<1)for(let i=0;i<=links;i++){
      const u=i/links
      tmp.set(a.x+.36*sin(tau*u),max(.039,a.y-1.75*u+.73*u*u+.166*sin(u*tau)),a.z+.31*sin(tau*u)-.27*u)
      points[i].lerp(tmp,1-live)
    }
    record()
    if(flow?.jag){
      // Lightning keeps no shape for longer than a blink.
      const beat=Math.floor(t*26)
      if(beat!==struck){struck=beat;for(const j of jags)j.set(rng()-.5,rng()-.5,rng()-.5)}
      for(let i=1;i<links;i++){
        const u=i/links,x=u*(jags.length-1),n=Math.floor(x),amount=flow.jag*.34*fade(u,0,.12)*(1-fade(u,.9,1))
        points[i].addScaledVector(tmp.lerpVectors(jags[n],jags[n+1],x-n),amount)
      }
    }
    // Whatever shape it takes, the line lies on the floor and not under it.
    for(let i=1;i<=links;i++)points[i].y=max(points[i].y,.03)
    draw(live,flow)
    start.copy(a);end.copy(points[links])
  }
  function draw(live,flow){
    const p=lash.geometry.attributes.position,h=halo.geometry.attributes,s=veil.geometry.attributes
    for(let i=0;i<=links;i++){
      const u=i/links,b=points[i],r=(.017-.008*u)*(1+.22*cos(u*tau*28))
      d.subVectors(points[min(links,i+1)],points[max(0,i-1)])
      if(lash.visible)for(let j=0;j<=7;j++){
        const q=tau*j/7
        p.setXYZ(i*8+j,b.x+r*cos(q),b.y+r*sin(q),b.z+r*cos(q+.77))
      }
      for(const j of [0,1]){h.position.setXYZ(i*2+j,b.x,b.y,b.z);h.along.setXYZ(i*2+j,d.x,d.y,d.z)}
    }
    const heat=live*(flow?.heat??.7)
    lash.material.uniforms.heat.value=halo.material.uniforms.heat.value=heat
    halo.material.uniforms.front.value=flow?.front??-1
    veil.visible=heat>.02&&curves.length>2
    if(veil.visible){
      veil.material.uniforms.power.value=heat*(flow?.trail??1)
      const n=curves.length-1,dt=trail/wake
      let k=0
      for(let j=0;j<=wake;j++){
        const t=last-j*dt
        while(k<n-1&&curves[k+1].t>t)k++
        const A=curves[max(0,k-1)].p,B=curves[k].p,C=curves[k+1].p,D=curves[min(n,k+2)].p,gap=max(1e-4,curves[k].t-curves[k+1].t)
        const x=clamp((curves[k].t-t)/gap),x2=x*x,x3=x2*x
        // Catmull-Rom between the kept frames, so a fast crack stays round at any frame rate.
        const wa=.5*(2*x2-x-x3),wb=.5*(2-5*x2+3*x3),wc=.5*(x+4*x2-3*x3),wd=.5*(x3-x2)
        for(let i=0;i<=links;i++){
          const o=i*3,at=j*width+i
          s.position.setXYZ(at,A[o]*wa+B[o]*wb+C[o]*wc+D[o]*wd,A[o+1]*wa+B[o+1]*wb+C[o+1]*wc+D[o+1]*wd,A[o+2]*wa+B[o+2]*wb+C[o+2]*wc+D[o+2]*wd)
          s.speed.setX(at,fade(Math.hypot(B[o]-C[o],B[o+1]-C[o+1],B[o+2]-C[o+2])/gap,3,17))
        }
      }
      s.position.needsUpdate=s.speed.needsUpdate=true
    }
    if(lash.visible)p.needsUpdate=true
    h.position.needsUpdate=h.along.needsUpdate=true
  }
  return {bend,items:[lash,halo,veil]}
}
