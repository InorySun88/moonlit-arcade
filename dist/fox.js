import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,abs,max,lerp,fade,grid} from './geometry.js'
import {placeLimb} from './footwork.js'
import {rosette} from './atelier.js'

const sides=[-1,1]

// Scarlet Moon (designs/lord_0.webp). Sculpt in head-local centimetres so the
// painted features, the raised lashes and both ends of their blink stay together.
export function scarletFace(g){
  const {position,blinkOffset}=g.attributes,open=V(),closed=V()
  function sculpt(p){
    const {x,y,z}=p,q=abs(x),front=fade(z,.6,4.2)
    const eye=front*fade(y,160,162)*fade(y,166.6,164.6)
    const mouth=front*fade(q,3.1,1.5)*fade(abs(y-157.8),1.38,.42)
    const cheek=fade(abs(y-160.8),2.37,.38)*fade(abs(q-3.6),2.9,.2)*front
    p.x*=1-.059*fade(y,162.3,157.2)-.102*eye*fade(q,6.7,4)-.061*mouth
    p.y+=.059*(q-3.4)*eye+.055*mouth*fade(q,.6,1.53)
    p.z+=.23*cheek-.143*eye*fade(abs(q-3.35),2.7,.81)
      +front*fade(q,1.37,0)*(.16*fade(abs(y-158.95),.97,0)-.225*fade(abs(y-160.14),1.43,0))
      +.113*mouth-.15*fade(y,157.2,155.3)*front
  }
  for(let i=0;i<position.count;i++){
    open.fromBufferAttribute(position,i)
    if(blinkOffset)closed.fromBufferAttribute(blinkOffset,i).add(open)
    sculpt(open)
    position.setXYZ(i,open.x,open.y,open.z)
    if(blinkOffset){
      sculpt(closed);closed.sub(open)
      blinkOffset.setXYZ(i,closed.x,closed.y,closed.z)
    }
  }
}

// The two bosses share the weave. Keep the fan and peony appliqués cinnabar.
function peonies({material,tex},reverse,indigo=false){
  const m=material(0xffffff,tex.brocade,.13,.39)
  if(indigo)m.defines.WISTERIA_SILK=1
  m.onBeforeCompile=s=>{
    s.uniforms.reverseSilk={value:reverse?1:0}
    s.fragmentShader='uniform float reverseSilk;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vMapUv;
      vec3 pattern=texture2D(map,uv).rgb;
      float petal=smoothstep(.041,.46,pattern.g+.22*pattern.r);
      float lightThread=smoothstep(.17,.62,pattern.g);
      float hem=1.-smoothstep(.06,.64,uv.y);
      #ifdef WISTERIA_SILK
      vec3 silk=mix(vec3(.028,.005,.094),vec3(.131,.038,.337),.081+pattern.r);
      vec3 violet=mix(silk,vec3(.242,.065,.511),hem*.255);
      vec3 lilac=mix(vec3(.344,.208,.652),vec3(.762,.606,1.),.101+pattern.r);
      vec3 gold=vec3(1.32,.726,.218);
      vec3 flowers=mix(vec3(.81,.006,.048),gold,smoothstep(.055,.26,pattern.g));
      vec3 outer=mix(violet,flowers,(.46+.54*hem)*petal);
      diffuseColor.rgb=mix(mix(lilac,gold,petal),outer,reverseSilk);
      vec3 sheen=vec3(.094,.044,.195);
      #else
      vec3 dye=mix(vec3(.344,.002,.021),vec3(.926,.015,.046),.14+pattern.r);
      vec3 pale=mix(vec3(.991,.848,.894),vec3(.753,.433,.588),hem*.447);
      vec3 ink=mix(dye,vec3(1.29,.697,.186),petal);
      vec3 ivory=mix(pale,dye,(.068+.913*hem)*petal);
      diffuseColor.rgb=mix(ink,ivory,reverseSilk);
      vec3 sheen=vec3(.155,.066,.084);
      #endif
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.463,.237,lightThread);
    `).replace('#include <opaque_fragment>',`
      float satin=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4);
      outgoingLight+=diffuseColor.rgb*.136+satin*sheen;
      outgoingLight+=vec3(.325,.129,.028)*lightThread*(1.-reverseSilk);
      #include <opaque_fragment>
    `)
  }
  return m
}

function crown(c){
  const {head,add,ball,gem,trail,metal,horn,crimson,wine,ivory,iris,animations,joint}=c
  if(c.peony){
    // Plum blossom seal, painted just above the bridge of the nose.
    for(let j=0;j<5;j++){
      const a=j*tau/5
      const petal=(u,v)=>{
        const w=.42*(u-.5)*sin(PI*v)**.69
        return [.68*v*sin(a)+w*cos(a),166.08+.68*v*cos(a)-w*sin(a),
          7.675+.029*sin(PI*v)-.036*cos(a)*v]
      }
      add(head,crimson,grid(7,10,petal))
    }
    ball(head,metal,0,166.08,7.688,.118)
  }
  for(const s of sides){
    // A pair of gilded combs at the temples leaves her brow mark exposed.
    const comb=joint(head,8.21*s,168.88,1.96)
    comb.rotation.y=.52*s
    for(let j=0;j<5;j++){
      const a=.266+j*.281
      const petal=(u,v)=>{
        const w=(u-.5)*1.54*sin(PI*v)**.69,r=v*(j%2?5.3:6.58)
        return [s*(r*sin(a)+w*cos(a)),r*cos(a)-w*sin(a),.52*sin(PI*v)*sin(PI*u)-v*1.1]
      }
      add(comb,j%2?wine:metal,grid(9,17,petal))
      trail(comb,metal,t=>petal(0,t),.095,19)
    }
    if(c.peony){
      rosette(comb,[1.65*s,.44,1.17],2.72,[0,0,s*.59],c,crimson,wine)
      for(let i=0;i<6;i++){
        const a=i*.55-.91
        trail(comb,metal,t=>[s*(2.84+a),-.21-3.28*t-.67*sin(i),.71-.31*t],.116,7)
      }
      const garland=t=>[s*(.21+4.28*t),-.31-4.71*sin(PI*t),.727+.88*sin(PI*t)]
      trail(comb,metal,garland,.067,14)
      c.beads(comb,ivory,garland,.197,22)
    }else{
      rosette(comb,[.81*s,.34,.28],1.87,[0,0,s*.59],c,crimson,wine)
    }
    gem(comb,metal,1.33*s,0,1.3,.74,1.22)
    gem(comb,iris,1.33*s,0,1.65,.46,1.35)
    const stream=joint(comb,1.99*s,-.28,.61)
    for(let j=0;j<3;j++){
      const h=9.21+j*2.86
      const line=t=>[s*(j*.622+.32*sin(t*4)),.36-h*t,1.03*t-.4*j]
      trail(stream,metal,line,.087,17)
      for(let k=0;k<4;k++)ball(stream,k%2?ivory:crimson,...line(.14+.216*k),.248,.248,.248,c.scarlet?10:18)
      gem(stream,j%2?metal:crimson,...line(1),.455,2.46)
    }
    for(let j=0;j<2;j++){
      const path=t=>[s*(1.44+11*t+2.36*sin(PI*t)),2.1+2.12*sin(PI*t*1.7)-t*(3+13*j),-t*18]
      horn(stream,crimson,[...path(0),.45],[...path(.31),.862],[...path(.64),.594],[...path(1),.014])
    }
    animations.push((t,p,a,h)=>stream.rotation.set(.13*sin(t*2+s)+.195*a,s*.185,s*(.136+.096*sin(t*2.4)+.29*h)))
  }
}

export function moonDress(c,point){
  const {breast,add,metal,velvet,crimson,ivory,iris,gem,ball,beads,trail,plate,arms,joint}=c
  const silk=c.silk=peonies(c,true,c.peony)
  const red=c.fanSilk=peonies(c,false)
  const lining=c.lining=c.peony?peonies(c,false,true):red
  const sash=c.peony?c.leather:c.wine
  if(c.peony)sash.color.set(0x27154c)
  crown(c)
  const edge=a=>{
    const k=abs(sin(a))
    const dip=.249+.138*fade(k,0,.729)**.63-.062*fade(k,.72,1)
    return lerp(.311+.034*k,dip,fade(cos(a),.06,.69))
  }
  const wrap=(a,v,d=0)=>point(a,lerp(-.051,edge(a),v),.006+d+.0015*cos(39*v+a*4)*(1.2-v))
  add(breast,silk,grid(c.scarlet?96:142,c.scarlet?44:69,(u,v)=>[...wrap((u-.5)*tau,v),u*2,(c.peony?.173:.37)+.31*cos((u-.5)*PI*2)-.333*v],true))
  // Two crossing silk edges follow the actual neckline over the fitted lining.
  for(const s of sides){
    const fold=(u,v)=>{
      const a=s*PI*u
      return [...point(a,edge(a)-(.024+.019*abs(sin(a)))*(1-v),.01+.003*sin(v*PI)),u,v]
    }
    add(breast,lining,grid(81,7,fold))
    for(const v of [0,1])trail(breast,metal,t=>fold(t,v).slice(0,3),v?.00173:.00127,83)
    if(c.peony){
      // Embroider nested petals onto the curved fabric, following its normals.
      const motif=(a,y,size)=>{
        for(let j=0;j<12;j++){
          const inner=j>=7,angle=j*tau/(inner?5:7)
          const petal=(u,v)=>{
            const r=(inner?.57:1)*size*v
            const w=(u-.5)*size*(inner?.61:.83)*sin(v*PI)**.64
            const x=(r*sin(angle)+w*cos(angle))/.156
            return point(s*(a+x),y+r*cos(angle)-w*sin(angle),.011+(inner?.002:0)+.002*sin(v*PI))
          }
          add(breast,inner?crimson:red,grid(8,10,petal))
          trail(breast,metal,t=>petal(0,t),.00073,12)
        }
        ball(breast,metal,...point(s*a,y,.014),.0037)
      }
      if(s<0){
        motif(.822,.327,.03)
        motif(1.032,.283,.018)
        motif(.593,.296,.012)
      }else{
        motif(.938,.228,.021)
        motif(1.144,.243,.012)
      }
      const overlap=(u,v)=>{
        const a=s*(.112+1.55*u-.698*(1-v)*(1-u)**3)
        const y=.221-.061*u+.066*sin(PI*u)*v+.044*(v-1)
        return [...point(a,y,.016+.002*v+(s>0?.003:0)),u,.52+.198*v]
      }
      add(breast,s<0?lining:silk,grid(54,11,overlap))
      for(const h of [.87,1])trail(breast,h===1?lining:metal,t=>overlap(t,h).slice(0,3),.00152,57)
    }else{
      for(let j=0;j<4;j++){
        const tuck=t=>point(s*(.035+1.59*t),.271-.021*j-.048*t+.019*sin(t*PI),.0092)
        trail(breast,j===1?metal:silk,tuck,j===1?.0011:.00213,39)
      }
    }
    // Silk narrows over the clavicle and wraps all the way behind her neck.
    const halter=(u,v)=>{
      const a=s*(.718+.374*v+2.11*v**4+(.164+.392*v)*(u-.5))
      const y=.369+.119*fade(v,0,.789)-.008*sin(PI*v)
      return [...point(a,y,.006+.002*sin(PI*u)),u,v]
    }
    add(breast,lining,grid(11,55,halter))
    for(const u of [0,1])trail(breast,metal,t=>halter(u,t).slice(0,3),.00155,58)
    const chain=t=>point(s*(.034+.786*t),.415+.052*t-.016*sin(PI*t),.01)
    trail(breast,metal,chain,.00145,34)
    beads(breast,ivory,chain,.00238,16)
    trail(breast,metal,t=>point(s*t*1.146,.419+.066*t,.009),.00144)
    const half=plate(breast,s,[.068*s,.128,.08])
    const obi=(u,v)=>{
      const a=s*PI*u,tip=fade(cos(a),.216,1)
      const y=.029+.129*v+tip*(-.025+.061*v+.012*sin(u*PI*3))
      return [...point(a,y,.015+.0054*sin(v*PI)+.002*cos(a*6)),u,v]
    }
    add(half,sash,grid(69,23,obi))
    for(const v of [0,.058,.924,.993])trail(half,metal,t=>obi(t,v).slice(0,3),v===.993?.003:.00146,75)
    for(let j=0;j<3;j++){
      const filigree=t=>obi(.028+t*(.66-j*.155),.46+.117*j-.267*sin(PI*t)).slice(0,3)
      trail(half,j===1?velvet:metal,filigree,j===1?.0031:.00191,32)
      if(j===0)beads(half,metal,filigree,.0034,25)
    }
    for(let j=0;j<6;j++){
      const leaf=(u,v)=>{
        const a=.014+.047*j+(.055+.141*j/6)*v+.038*sin(v*PI)*(u-.5)
        const [x,y,z]=obi(a,.38+.098*j+.25*v-.147*sin(PI*v))
        const depth=.003+.006*sin(v*PI)*sin(PI*u)
        return [x+s*depth*sin(a*PI),y,z+depth*cos(a*PI),u,v]
      }
      add(half,j%2?metal:lining,grid(9,17,leaf))
      trail(half,metal,t=>leaf(0,t).slice(0,3),.00139,24)
    }
    if(c.peony){
      for(const sign of sides){
        trail(half,metal,t=>point(s*(.541-.427*cos(t*tau)),.091+sign*(.024+.021*sin(t*tau)),.023),
          .0028,27)
      }
    }
    gem(half,metal,s*.021,.104,.119,.012,1.72)
    gem(half,iris,s*.021,.104,.125,.008,1.67)
  }
  const collar=(u,v)=>point(u*tau,.48+.014*v-.006*cos(u*tau),.005)
  add(breast,sash,grid(46,6,collar,true))
  for(const v of [0,1])trail(breast,metal,t=>collar(t,v),.00156,55)
  for(const [y,r,lift] of [[.473,.008,.009],[.416,.012,.011],[.138,.016,.025],[.061,.009,.022]]){
    const [,,z]=point(0,y,lift)
    gem(breast,metal,0,y,z,r,1.61)
    gem(breast,crimson,0,y,z+.55*r,r*.73,1.51)
    ball(breast,ivory,-r*.2,y+.42*r,z+1.019*r,r*.108)
  }
  for(const item of arms){
    const {arm,elbow,s}=item
    for(const [owner,y,r] of [[arm,-.124,.052],[elbow,-.209,.029]]){
      const band=(u,v)=>{
        const a=tau*u,k=r+.002*sin(3*a)+.002*sin(v*PI)
        return [s*(owner===arm?.014:0)+k*sin(a),y+.033*(v-.52)+.01*cos(3*a),k*cos(a),u,v]
      }
      add(owner,lining,grid(48,10,band,true))
      for(const v of [0,1])trail(owner,metal,t=>band(t,v).slice(0,3),.00223,54)
      for(let j=0;j<9;j++){
        const a=(j+.5)/9
        gem(owner,metal,...band(a,.59).slice(0,3),.007,1.85)
      }
    }
    const tie=joint(arm,s*.014,-.131,0)
    const robe=plate(tie,s,[s*.078,-.199,-.061],true)
    // A long hanging sleeve folds back to expose its painted reverse.
    const sleeve=(u,v)=>{
      const a=u*tau,f=sin(a),q=cos(a)
      const ripple=.011*cos(11*a+3*v)*sin(PI*.79*v)
      const radius=.055+(c.peony?.103:.069)*v+.039*v*v+ripple
      return [s*(f*radius+.134*v+.038*sin(v*5.2)), -v*((c.peony?.692:.442)+.089*f+.033*sin(a*3)),
        q*(radius*.776+.011)-.229*v*v-.038*v+.036*sin(v*6)*v,.005+u*.99,1-v]
    }
    add(robe,lining,grid(72,36,sleeve,true))
    const scroll=(u,v)=>{
      const a=u*.569-.208
      const [x,y,z]=sleeve(a,v)
      return [x+s*.009*sin(tau*a),y-.064*v*v,z+.011*cos(tau*a),u,1-v]
    }
    add(robe,silk,grid(43,36,scroll))
    for(const v of [.951,1])trail(robe,metal,t=>sleeve(t,v).slice(0,3),.0025,93)
    for(const u of [0,1])trail(robe,metal,t=>scroll(u,t).slice(0,3),.002,44)
    trail(robe,crimson,t=>scroll(t,.998).slice(0,3),.0035,67)
    const ribbon=t=>[s*(.049+.22*t+.122*sin(PI*t)),.004-.312*t+.118*sin(5*t),-.72*t]
    const streamer=(u,v)=>{
      const [x,y,z]=ribbon(v)
      return [x+.043*(u-.5),y+.106*(u-.5)*cos(v*6.7),z+.047*(u-.5),u,1-v]
    }
    add(robe,lining,grid(8,41,streamer))
    for(const u of [0,1])trail(robe,metal,t=>streamer(u,t).slice(0,3),.0016,45)
    if(c.peony){
      rosette(arm,[s*.053,-.114,.019],.025,[.04,s*.89,-.19],c,crimson,c.wine)
    }
    item.tie=tie
  }
}

// Hold the fan by its pivot. Its pleats share an angular coordinate with
// the ribs, including the two lacquered end guards.
export function foldingFan(c,owner){
  const {joint,add,trail,gem,ball,metal,black,crimson,lining}=c
  const fan=joint(owner,.011,-.065,.003)
  const blade=(u,v)=>{
    const a=(u-.5)*2.46,r=.093+.199*v+.004*cos(18*PI*u)*v
    return [r*sin(a),r*cos(a),.0067*cos(u*36*PI)*(.48+.52*v),u,.085+.899*v]
  }
  // The pleats run radially. Keep every angular sample along the scalloped edge.
  add(fan,c.fanSilk||lining,grid(144,c.scarlet?4:22,blade))
  for(const v of [.036,.928,1])trail(fan,metal,t=>blade(t,v).slice(0,3),v===1?.00247:.00142,162)
  for(let j=0;j<=18;j++){
    const edge=!j||j===18,u=j/18,a=(u-.5)*2.46
    trail(fan,black,t=>{
      const r=.012+t*(edge?.286:.105)
      return [r*sin(a),r*cos(a),.005]
    },edge?.005:.00325,c.scarlet?2:13)
    trail(fan,metal,t=>{
      const r=.06+.23*t
      return [r*sin(a),r*cos(a),.0061+.0019*t]
    },edge?.00205:.00119,c.scarlet?2:16)
    if(!(j%2))gem(fan,metal,...blade(u,.783).slice(0,3),.005,1.65)
  }
  ball(fan,metal,0,0,0,.017,.018,.014)
  ball(fan,crimson,0,0,.011,.009)
  return fan
}

const goal=V(),pole=V()
const euler=new T.Euler(),rot=new T.Quaternion(),basis=new T.Quaternion()
function rotation(x,y,z){return rot.setFromEuler(euler.set(x,y,z,'YXZ'))}

// Work in the actor's frame, so both the giant and her human-sized soul
// keep the fan facing the viewer without twisting the wrist.
export function fanDance(c){
  const {arms,breast,neck,torso,eyes,expression,animations,front,hair}=c
  const [right,left]=arms
  const fan=c.fan=foldingFan(c,right.palm)
  const spark=c.joint(left.palm,-.093,-.087,.018)
  const heart=t=>{
    const a=t*tau
    return [.046*sin(a)**3,.003*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),.005*sin(2*a)]
  }
  const flame=new T.MeshBasicMaterial({color:0xff348d,transparent:true,opacity:.41,blending:T.AdditiveBlending,depthWrite:false})
  c.trail(spark,flame,heart,.0084,61)
  c.trail(spark,c.light,heart,.0039,61)
  c.trail(spark,c.core,t=>heart(.036+.54*t).map((x,i)=>i===2?x+.0036:x),.00164,32)
  for(let i=0;i<6;i++)c.gem(spark,i%2?c.light:c.core,.067*sin(i*2.26),.059*cos(i*2.26),.008*sin(i*3.4),.0038,2)
  let veil=0,beckon=0
  animations.push((t,p,a,h,d,move,beat,aim,low)=>{
    const giant=torso.parent.scale.y>1.5
    const ease=(1-p)*(1-a)*(1-h)*(1-low),period=c.peony?5.71:6.82,time=t*tau/period
    veil=fade(cos(time+.31),.18,.963)*ease
    beckon=fade(cos(time-1.17),.41,.984)*ease
    const sway=sin(1.53*t)
    breast.rotation.set(.017+.029*sway+.108*beckon-.154*p+.189*a-.21*h,
      -.266+.121*cos(time)-.49*p+.7*a,-.089+.034*sway-.111*veil+.15*h)
    neck.rotation.set((giant?.437:.071)+.041*sin(t*1.78)-.093*veil-.14*a+.12*p,
      .291-.191*cos(time+.11)-.148*a,.076+.094*cos(time+.78)-.123*beckon)
    hair.rotation.x-=giant?.206:.018
    front.rotation.y+=.057*sin(1.63*t)
    eyes.value.x+=4.91*sin(time+.56)
    const wink=fade(abs((t%period)-1.27),.234,.074)*ease
    expression.value.set(.71+.29*beckon,wink,max(.85*p,a,h))
    const dance=c.peony?ease:0
    if(c.peony){
      breast.rotation.y+=dance*(.21+.263*sin(time))
      neck.rotation.y-=dance*(.21+.216*sin(time))
      neck.rotation.z+=dance*(.117-.184*beckon)
    }
    const lift=giant?-.103:0
    goal.set(-.389+.187*veil-.051*p+.261*a,.192+lift+.028*sway+(giant?-.059:.099)*veil+.17*p,.219-.048*veil+.201*a)
    if(c.peony)goal.addScaledVector(pole.set(-.048*beckon,.139*veil-.147,.045),dance)
    placeLimb(right.arm,right.elbow,right.palm,goal,pole.set(-1.1,-1.16,-.46),rotation(.04,-.32,1.13))
    goal.set(.292+.04*cos(time)+.092*beckon+.127*p,.092+.071*beckon+.029*sway+.083*a,.149+.234*beckon+.254*a)
    if(c.peony)goal.addScaledVector(pole.set(.036,.167+.086*beckon,-.036),dance)
    placeLimb(left.arm,left.elbow,left.palm,goal,pole.set(.97,-1.19,-.35),rotation(-.681+.201*beckon,1.093+.202*beckon,-.914-.786*beckon))
  })
  return (t,p,a,low,stage)=>{
    const giant=torso.parent.scale.y>1.5
    const pitch=(giant?.552:.093)+.137*sin(2.64*t)+.27*p-.44*a
    // Remove the complete animated arm rotation only from the cloth and fan.
    // The pivot and cuff still follow the hand and upper arm.
    basis.copy(torso.quaternion).multiply(breast.quaternion)
    for(const {arm,tie,s} of arms){
      tie.quaternion.copy(basis).multiply(arm.quaternion).invert()
        .multiply(rotation(.032+.12*sin(1.9*t+s)+.26*a,-s*.136,s*(.091+.128*cos(1.72*t)+.21*p)-.7*(c.motion?.state.weight||0)*c.motion.state.drag))
      tie.scale.y=1-(c.peony?.68:.37)*low
    }
    fan.quaternion.copy(basis).multiply(right.arm.quaternion).multiply(right.elbow.quaternion)
      .multiply(right.palm.quaternion).invert().multiply(rotation(lerp(pitch,.81,low),
        -.04+.141*sin(t*1.37)-.336*p,lerp((c.peony?1.793:.48)+.118*cos(t*2)-.643*veil+.746*p-1.01*a,.92,low)))
    c.motion?.hold(basis,right)
    const attack=c.motion?.state
    if(attack?.weight)beckon=lerp(beckon,attack.kiss?1:0,attack.weight)
    spark.visible=!stage&&beckon>.05
    if(spark.visible){
      spark.scale.setScalar(beckon*(.95+.05*sin(11*t)))
      spark.position.x=-.084-.026*beckon
      spark.quaternion.copy(basis).multiply(left.arm.quaternion).multiply(left.elbow.quaternion)
        .multiply(left.palm.quaternion).invert().multiply(rotation(giant?.38:0,.16*sin(t*3),.24*cos(t*4)))
    }
    if(stage>=2)expression.value.set(0,0,stage===2?.94:.51)
  }
}

// Each tail has its own curved spine. The main plume and the guard hairs
// follow that same spine, with staggered highlights and a pale rose tip.
export function foxFur(c,sweep,satin,full){
  const {tex,torso,head,add,material,joint,horn,wine,ivory,metal,trail,animations}=c
  const fur=material(c.peony?0xffdee1:0xfff8ff,tex.pearl,.03,.624)
  fur.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float u=vMapUv.x,v=vMapUv.y;
      float phase=119.*u+.44*sin(11.*v+7.*u)+1.12*cos(4.*v);
      float hairs=sin(phase)*.081+sin(2.3*phase)*.048+cos(.372*phase)*.097;
      float tip=smoothstep(.72,.994,v+.26*hairs);
      vec3 tint=mix(vec3(.512,.378,.617),vec3(1.07,1.152,1.305),smoothstep(0.,.67,v));
      diffuseColor.rgb*=(tint+hairs)*mix(vec3(1.),vec3(1.18,.85,.926),tip);
    `).replace('#include <opaque_fragment>',`
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.145,.087,.196)*edge*edge+vec3(.079,.024,.052)*tip;
      outgoingLight+=diffuseColor.rgb*(.116+.238*edge+.125*tip);
      #include <opaque_fragment>
    `)
  }
  for(const s of sides){
    const ear=joint(head,s*6.47,172.71,-1.56)
    ear.rotation.order='YXZ'
    const shell=(u,v)=>{
      const a=tau*u,w=(1-v)**.764*(3.68+1.01*sin(PI*v))
      return [w*sin(a)+s*(1.31*v-.81*sin(PI*v)),v*12.06-.91,w*.718*cos(a)-2.31*v,u,v]
    }
    add(ear,satin,grid(36,24,shell,true))
    const inner=(u,v)=>{
      const [x,y,z]=shell((u-.5)*.33,.154+v*.781)
      return [x,y,z+.091,u,v]
    }
    add(ear,wine,grid(14,19,inner))
    for(let j=-6;j<=6;j++){
      const f=j/6,base=f*2.22,h=3.47+f*.93+1.29*sin(2.241*j)
      const light=j%3===0?ivory:fur
      horn(ear,light,[base,.15,1.91,.13],[base*.88,1.67,2.026,.512],
        [base*.77+.27*s,h*.791,2.15-.071*h,.251],[base*.72+.78*s,h,1.97-.086*h,.008])
    }
    for(let j=0;j<6;j++){
      const side=j%2
      trail(ear,j===0?metal:satin,t=>{
        const [x,y,z]=shell((side?.202:-.202)+.005*j,.2+.779*t)
        return [x+.091*s*sin(t*PI),y,z+.146]
      },.058,21)
    }
    if(!full)ear.scale.setScalar(.827)
    animations.push((t,p,a,h,d)=>{
      const twitch=.123*fade(cos(t*1.54+s),.958,1)*sin(21*t)
      ear.rotation.set(-.08+.045*cos(2.45*t)+.18*h,.23*s,
        -s*(.254+.053*cos(t*1.75+s)+.166*p+.266*d+twitch),'YXZ')
    })
  }
  const n=full?4:2,tails=c.tails=[]
  const glow=new T.MeshBasicMaterial({color:c.peony?0xff3f9d:0xff4a2e,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false})
  glow.color.multiplyScalar(2.2)
  for(let i=-n;i<=n;i++){
    const f=i/n,k=abs(f),theta=f*(c.peony?1.84:1.61)
    const tail=joint(torso,.055*f,.822,-.24)
    tail.name='plume '+i
    const bank=sin(2.281*i+.37),u=sin(theta),v=cos(theta)
    const length=(full?1.41:1.113)+.096*bank
    function spine(j){
      const core=j<0,phase=j*2.4
      const strand=core?1:.914+.083*cos(3.192*j)
      return Array.from({length:17},(_,l)=>{
        const t=l/16,p=t*strand,m=sin(PI*p)
        const h=length*(p+.041*m)
        const arc=p*(.22*sin(7.48*p+bank*.76)-.157*f)+.114*bank*m+
          (c.peony?.36*p**3*sin(12.4*p+.39*i):0)
        const w=(core?.166:.179)*m**.718*(.414+p*1.24)
        const curl=phase+2.37*p
        const across=arc+(core?0:w*cos(curl)+.043*p**5*cos(j*1.8))
        const z=-.317*p-.27*m+.117*bank*p-.148*k+.041*sin(8*p+i)*p
        return [.935*u*h+v*across,1.068*v*h-u*across,
          z+(core?0:w*.788*sin(curl)),.00035+(core?w:(.021+.021*sin(phase)**2)*sin(PI*t)**.643)]
      })
    }
    add(tail,fur,sweep(spine(-1),23,63,.881))
    for(let j=0;j<11;j++)add(tail,fur,sweep(spine(j),c.scarlet?6:7,c.scarlet?24:36,.836))
    if(full){
      // Fox fire at the tip, lit only while she gathers a spell.
      const [x,y,z]=spine(-1)[16],flame=joint(tail,x,y,z)
      flame.visible=false
      flame.userData.rest=flame.position.clone()
      horn(flame,glow,[0,-.045,0,.012],[0,0,0,.05],[.012,.075,0,.031],[-.012,.19,0,.001])
      horn(flame,c.core,[0,-.034,0,.008],[0,-.002,0,.033],[.007,.053,0,.02],[-.004,.125,0,.001])
      tails.push({tail,f,flame,phase:i*2.1})
    }
    animations.push((t,p,a,h,d,move,beat,aim,low)=>{
      const wave=c.peony?1.714*t-.81*i:t*1.44+.933*i
      tail.position.y=.82+.51*low+.017*sin(wave)
      tail.rotation.set(-.013+.093*sin(wave)-p*.156+.152*a-.39*low,
        -.061*f+.105*cos(t*1.29+1.7*i),.087*sin(wave*.83)+.073*cos(wave*1.31)+f*(.24*a-.118*p+.165*low))
    })
  }
}
