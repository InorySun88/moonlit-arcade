import * as T from './vendor/three.js'
import {V,PI,tau,cos,sin,abs,min,max,lerp,fade,sample,exp,grid,rings,clamp} from './geometry.js'
import {scarletSleeve,scarletHand} from './hizuki-body.js'

const bell=t=>exp(-t*t),sides=[-1,1]
const bodice=[
  [-.069,.166,.124,-.005,0],[.012,.146,.109,-.004,0],[.077,.121,.093,0,0],
  [.121,.093,.077,.003,0],[.169,.088,.071,.004,0],[.228,.097,.079,.002,0],
  [.252,.113,.086,.003,.007],[.279,.134,.098,.006,.036],
  [.312,.146,.11,.007,.059],[.343,.15,.107,.006,.065],
  [.367,.146,.096,.006,.052],[.389,.138,.083,.004,.028],
  [.413,.141,.067,-.001,.007],[.431,.134,.06,-.002,0],
  [.447,.108,.049,-.004,0],[.466,.052,.041,-.005,0],
  [.488,.037,.037,-.004,0],[.53,.035,.036,0,0],[.56,.039,.038,-.001,0]]
export function scarletSurface(a,y,lift=0){
  const [w,d,z,h]=sample(bodice,y),v=sin(a),f=cos(a),r=abs(v),fr=fade(f,.08,.642)
  const dome=bell((r-.494)/.446)+.169*bell((r-.307)/.277)-.278*bell(r/.147)
  const hollow=.0274*bell((y-.344)/.061)*fade(r,.671,1)
  const x=(w+lift+.078*h*fr-hollow)*v
  const base=d+lift+.00204*fr*bell((y-.428+.011*r)/.007)
  return [x,y-.0041*fade(r,.56,.988)*fade(y,.394,.431),z+f*base+h*fr*dome]
}

function embroidery(m,reverse){
  m.name='Hizuki · '+(reverse?'ivory silk':'peony brocade')
  m.roughness=reverse?.552:.448;m.metalness=reverse?.021:.115
  m.customProgramCacheKey=()=>'hizuki-silk-'+Number(reverse)
  m.onBeforeCompile=s=>{
    s.uniforms.reverseSilk={value:reverse?1:0}
    s.fragmentShader='uniform float reverseSilk;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      // Mirror motifs across the centre seam without changing the shared sampler.
      vec2 weave=1.-abs(2.*fract(.5*vMapUv)-1.);
      vec3 jacquard=texture2D(map,weave).rgb;
      float gilding=smoothstep(.052,.371,jacquard.g+.164*jacquard.r);
      float hem=1.-smoothstep(.236,.577,vMapUv.y);
      float glitter=smoothstep(.053,.722,jacquard.g);
      float nap=(1.-smoothstep(.41,2.,fwidth(vMapUv.x)*1630.))*sin(1630.*vMapUv.x)*.033;
      float thread=mix(.921,1.,jacquard.r)+nap;
      vec3 red=mix(vec3(.224,.0017,.026),vec3(.918,.013,.064),.168+1.19*jacquard.r);
      vec3 metalThread=mix(vec3(1.12,.425,.083),vec3(1.39,.962,.518),glitter);
      vec3 ground=mix(vec3(.778,.633,.745),vec3(1.01,.884,.902),jacquard.r);
      vec3 shadow=mix(vec3(.446,.045,.119),vec3(.858,.312,.233),glitter);
      vec3 paint=mix(vec3(.719,.017,.068),vec3(1.,.422,.171),glitter);
      vec3 pale=mix(ground,mix(shadow,paint,hem),(.479+.472*hem)*smoothstep(.036,.246,jacquard.g+.097*jacquard.r));
      vec3 crimson=mix(red,metalThread,gilding);
      diffuseColor.rgb*=thread*mix(crimson,pale,reverseSilk);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.301,glitter*.8);
    `).replace('#include <opaque_fragment>',`
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.64);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb,.331);
      outgoingLight*=1.-.119*reverseSilk;
      outgoingLight=mix(outgoingLight,min(outgoingLight,diffuseColor.rgb*1.153+vec3(.676,.376,.382)),.642);
      outgoingLight+=edge*vec3(.119,.061,.072)+vec3(.167,.063,.023)*glitter*(1.-reverseSilk);
      #include <opaque_fragment>`)
  }
}

export function scarletBodice(c,P){
  const full=c.full
  const {breast,arms,silk,lining,fanSilk,add,metal,crimson,wine,trail,plate,joint}=c
  const {wire,bead}=c.hizukiGold
  embroidery(silk,true);embroidery(lining,false)
  if(fanSilk!==lining)embroidery(fanSilk,false)
  const lace=new T.MeshStandardMaterial({color:0xffdfdd,roughness:.569,side:T.DoubleSide})
  lace.name='Hizuki · cord'
  let clasp
  const edge=a=>{
    const t=abs(sin(a)),b=.274+.118*fade(t,0,.625)**.416-.059*fade(t,.649,1)
    return lerp(.303+.031*t,b,fade(cos(a),.142,.69))
  }
  const outer=(a,t,h=0)=>P(a,lerp(.106,edge(a),t),.0052+h+.0014*cos(31*a+t*3)*fade(t,.55,1))
  add(breast,silk,grid(full?84:59,full?31:19,(u,v)=>[...outer((u-.5)*tau,v),abs(u-.5)*6.54-.081,.164+.735*v-.184*fade(abs(u-.5),.061,.115)],true))
  const strip=(group,m,fn,n=81,thick=.00155)=>{
    add(group,m,grid(Math.round(n*(full?.45:.333)),full?5:3,fn))
    for(const v of [0,1])trail(group,metal,t=>fn(t,v).slice(0,3),thick,n)
  }
  for(const s of sides){
    const neckline=(u,v)=>{
      const a=s*PI*u
      return [...P(a,edge(a)-(.014+.009*abs(sin(a)))*(1-v),.009+.0032*sin(v*PI)),.026+.968*u,.32+.058*v]
    }
    strip(breast,lining,neckline,118,.00161)
    trail(breast,metal,t=>neckline(t,.82).slice(0,3),.00079,98)
    if(full)trail(breast,metal,t=>neckline(t,.179).slice(0,3),.00068,98)
    for(let i=0;i<6;i++){
      const seam=t=>{
        const a=s*(.072+.226*i+.079*sin(t*PI)+.073*t*t)
        const y=.19+(.963*edge(a)-.19)*t
        return P(a,y,.0072)
      }
      trail(breast,lace,seam,.00112,38)
    }
    for(const k of [0,1]){
      const gather=t=>{
        const a=s*1.539*t
        return P(a,.248-.023*k-.026*t+.025*sin(t*PI),.0092+.0015*k)
      }
      trail(breast,k?metal:lace,gather,.00121,61)
    }
    const halter=(u,v)=>{
      const a=s*(.714+.387*u+2.084*u**4+(.147+.291*u)*(v-.5))
      const y=.384+.098*fade(u,.018,.819)-.0027*sin(PI*u)
      return [...P(a,y,.0058+.0024*sin(PI*v)),u,.516+.092*v]
    }
    strip(breast,crimson,halter,71,.00122)
    if(full)trail(breast,metal,t=>halter(t,.312).slice(0,3),.00077,57)
    // The two halves detach at the original belt pivots.
    const sash=plate(breast,s,[s*.068,.128,.08])
    if(s>0)clasp=sash
    const obi=(u,v,h=0)=>{
      const a=s*PI*u,front=fade(cos(a),.093,1)
      const y=.067+.133*v+front*(.01+.028*v+.007*sin(u*PI*3))+.006*cos(PI*2*v+3*a)
      return [...P(a,y,.014+.0034*sin(PI*v)+h),u,v]
    }
    add(sash,wine,grid(full?30:20,full?15:9,obi))
    for(const v of full?[0,.044,.929,1]:[0,1])trail(sash,metal,t=>obi(t,v,.0013).slice(0,3),v===1?.0024:.00125,83)
    const lacing=t=>obi(.947,.073+.879*t,.0021).slice(0,3)
    trail(sash,metal,lacing,.00129,38)
    for(let j=0;j<7;j++){
      const p=lacing(j/6)
      bead(sash,...p,.0029,honey)
      if(j!==6)trail(sash,crimson,u=>obi(.947+.053*u,.073+.879*(j+(s>0?.55*u:1-.55*u))/6,.0048).slice(0,3),.00169,16)
    }
    // A crimson cord crosses the rolled gold piping and the two chains.
    const cord=t=>obi(.009+.739*t,.476-.267*sin(PI*t)+.081*t,.0035).slice(0,3)
    trail(sash,crimson,cord,.00293,72)
    wire(sash,t=>obi(.009+.739*t,.499-.267*sin(PI*t)+.081*t,.0047).slice(0,3),.00087,honey,65)
    for(const j of [0,1]){
      const line=t=>obi(.106+.544*t,.463+.005*j-.119*sin(PI*t)+.166*j*t-.223*(1-j)*t,.004+j*.0016).slice(0,3)
      links(c,sash,line,41+j*3,.00203)
    }
    const stem=t=>obi(.092+.383*t,.529+.317*t-.057*sin(PI*t),.0054).slice(0,3)
    wire(sash,stem,.00171,honey,52)
    for(let j=0;j<7;j++){
      const t=.021+.124*j,flip=j%2?1:-1
      const leaf=(u,v)=>{
        const d=.0237*sin(PI*u)**.721*(v-.5)
        const a=.092+.383*t+.069*u+flip*d
        const h=.529+.317*t-.057*sin(PI*t)+.052*u+flip*(.109*u+.031*sin(PI*u)-2.28*d)
        return obi(a,h,.0057+.0034*sin(PI*u)*sin(PI*v))
      }
      add(sash,j%4===2?crimson:metal,grid(full?7:4,full?3:2,leaf))
      wire(sash,t=>leaf(t,.461).slice(0,3),.00081,pale,14)
      if(j%3===0)bead(sash,...stem(t),.00307,honey)
    }
  }
  const choker=(u,v)=>P(u*tau,.469+.0181*v-.0029*cos(u*tau),.0036+.0011*sin(v*PI))
  add(breast,wine,grid(full?42:25,full?4:3,choker,true))
  for(const v of [0,1])trail(breast,metal,t=>choker(t,v),.00131,86)
  for(const s of sides){
    for(let i=0;i<3;i++)bead(breast,...choker(s*(.044+.067*i),.483),.00151,pale)
    wire(breast,t=>{
      const u=s*(.198+.027*sin(t*tau))
      return P(u*tau,.471+.0077*cos(t*tau),.0065)
    },.00138,honey,32)
  }
  for(let i=0;i<2;i++){
    const line=t=>{
      const a=(t-.5)*(2.379+.146*i),v=abs(2*t-1)
      const y=.404+.012*i+.058*v**1.379+.0017*sin(t*5)
      return P(a,y,.0077+.0017*i)
    }
    links(c,breast,line,i?36:43,i?.00168:.00224)
  }
  // The centre buckle belongs to a detachable sash. Its stone and the
  // swinging chain must leave with it, while the necklace stays put.
  for(const [y,r,offset] of [[.477,.0057,.0055],[.407,.0104,.0098],[.19,.0146,.022],[.151,.0046,.023],[.11,.0093,.023]]){
    const z=P(0,y,offset)[2],slope=(P(0,y+.002,offset)[2]-P(0,y-.002,offset)[2])/.004
    const anchor=y>.32?breast:clasp
    lozenge(c,anchor,[0,y,z],0,r,slope)
    if(y===.407){
      wire(breast,t=>[.0037*sin(t*tau),.422+.0054*cos(t*tau),z-.0091+.0038*cos(t*tau+PI)],.00126,pale,24)
    }
  }
  for(const s of sides){
    const [x,y,z]=P(s*.326,.156,.022)
    lozenge(c,clasp,[x,y,z],s*.792,.00976,-.081)
    const bridge=t=>{
      const a=s*.326*sin(PI*t)**.83,h=.202-.091*t
      return P(a,h,.024+.001*sin(t*PI))
    }
    wire(clasp,bridge,.00168,honey,39)
    wire(clasp,t=>P(s*(.499-.363*t),.196-.072*t+.021*sin(2*PI*t),.020),.00111,pale,28)
    for(const u of [.181,.514,.832])bead(clasp,...bridge(u),.00243,pale,.00249,.0025,12)
    for(let j=0;j<3;j++)bead(clasp,...P(s*(.151+.117*j),.171+.0098*j,.024),.00156,honey)
  }
  // Engraved brass follows the actual sleeve opening rather than the wrist twist.
  for(const item of arms){
    scarletHand(c,item)
    const {arm,s,sleeveBones}=item
    for(const [owner,y,r,w] of [[sleeveBones[0],-.121,.0491,.0344],[sleeveBones[2],-.213,.03,.0267]]){
      const band=(u,v)=>{
        const a=tau*u,k=r+.00153*cos(6*a)+.00153*sin(PI*v)
        return [(owner===sleeveBones[0]?.0112*s:0)+k*sin(a),y+w*(v-.5)+.004*cos(5*a),.003+k*cos(a),.551+u,.386+.297*v]
      }
      strip(owner,lining,band,75,.00177)
      for(let j=0;j<11;j++){
        const a=(j+.5)/11
        const thread=t=>band(a+.046*(t-.5),.483+.277*cos(PI*2*t)).slice(0,3)
        wire(owner,thread,.00108,[1,.628,.19],14)
        if(j%2===0)bead(owner,...band(a,.515).slice(0,3),.00282,[1,.856,.651],.00286,.00268,9)
      }
    }
    const tie=joint(arm,s*.014,-.131,0)
    const robe=plate(tie,s,[s*.078,-.199,-.061],true)
    scarletSleeve(c,item,tie,robe)
    item.tie=tie
  }
}

// Thigh-length crossed apron over pale pleated silk. Two full-length
// trains still use the court rig's original panel pivots and break order.
export function scarletSkirt(c){
  const full=c.full
  const {torso,add,lining,silk,ivory,metal,crimson,wine,trail,joint,plate}=c
  const {bead,rose,drop}=c.hizukiGold
  const waist=c.waist=joint(torso,0,1.054,0)
  const hips=c.hips=[],lift=fitApron(waist,hips,joint,c)
  const hem=(u,v,k=0)=>{
    const a=(u-.5)*tau,front=fade(cos(a),-.039,.888),w=sin(a),r=cos(a)
    const fold=(sin(11*a+.491*v)+.459*sin(19*a-.703*v))*v**1.49
    const flounce=k*(.0031*cos(39*a+.89*v)+.0019*sin(57*a-v))*fade(v,.64,1)
    const radius=.079+.101*fade(v,.081,.693)+.028*v*v+.0053*fold+flounce-.0089*k
    const length=.17-.017*front+.028*front*(1-fade(abs(a-.128),.024,.779))+.008*front*sin(3*a+.317)+.003*sin(6*a)+k*(.024+.0041*sin(34*a))
    const y=.116-(length+.013)*v+.01*w-.0034*cos(a*2+.16)
    const z=-.003+.82*radius*r+.012*v*front
    return [w*(radius+.0072*v*v*fade(abs(w),.678,.959)),y,z,-.022+1.472*u,.977-v*.864]
  }
  const ground=[[-.073,.119,.08,.005],[-.062,.145,.095,.004],[-.051,.15,.101,-.005],
    [-.012,.13,.089,-.009],[.049,.091,.071,0],[.083,.058,.048,0]]
  add(waist,wine,rings(ground,full?36:22,full?12:8))
  for(const k of [1,0]){
    const skirt=(u,v)=>hem(u,v,k)
    add(waist,k?silk:lining,grid(k?(full?96:68):(full?66:44),full?24:15,skirt,true,true))
    for(const v of k?[.936,.979]:full?[.941,.979,.999]:[.941,.999]){
      const m=k?(v>.95?crimson:metal):v>.96?metal:crimson
      trail(waist,m,t=>skirt(t,v).slice(0,3),v>.95?.00192:.00139,k?383:258)
    }
  }
  const overlap=(u,v)=>{
    const a=.306+.393*u+(.123-.142*u)*(1-v)
    const t=.051+(.856+.068*sin(PI*.881*u)-.148*u)*v
    const [x,y,z]=hem(a,t)
    const q=(a-.5)*tau,d=.0043+.0041*sin(v*PI)
    return [x+d*sin(q),y,z+d*cos(q),1.376*u+.259,.839-.723*v]
  }
  add(waist,lining,grid(full?40:26,full?17:11,overlap))
  for(const v of [.96,.991])trail(waist,metal,t=>overlap(t,v).slice(0,3),.00154,126)
  // Drapes begin as pleats under the belt and turn back over themselves
  // below the hip. The front edge and the train touch the ground separately.
  for(const s of sides){
    const panel=joint(waist)
    panel.name=s<0?'left train':'right train'
    const wave=s<0?1.07:-.417
    const surface=(u,v,k=0)=>{
      const bell=sin(PI*u),t=v,fall=fade(t,.026,.271)
      const edge=.739+.805*fade(t,.078,.548)+.083*sin(3.07*PI*t+wave)
      const a=lerp(edge,PI+.029,u)
      const arc=sin(a),flute=sin(11.47*a+.921*v+.4*sin(13*v))+ .42*sin(21.86*a+.62*v)
      const cascade=sin((s>0?5.317:7.065)*PI*v+.714+wave+u*2.72)
      const ripple=(.028*cascade+.011*sin(v*32.47+.271+wave))*fade(u,.319,0)
      const fan=fade(t,.154,1),train=fade(t,.829,1)
      const r=.069+.116*fall+.097*fan+.049*t+.03*flute*t+.012*sin(5*a+v*3+wave)*fall
      const out=.942+.058*sin(wave+9.351*u+2.637*PI*t)
      const opening=fade(t,.031,.207)*fade(t,.559,.316)*fade(u,.418,0)
      // Overlap the two panels beyond the last pleat as the train swings.
      const lap=(.012+.044*fall+.031*train)*fade(u,.842,1)
      const x=arc*r*(1-.407*fade(u,.388,0)*fan)-lap+opening*(s<0?.051:.044)+
        (s>0?.027:0)*Math.exp(-((t-.578)**2)/.016)*fade(u,.222,0)+
        (.079*fan+.244*train*out)*bell**.841+ripple*fall+.0128*flute*fall
      const hem=(.012+.023*max(0,sin(13.671*PI*u+.753*wave+t*7.11))**2+.005*sin(7.291*PI*u+wave))
      const length=1.097-.004*flute-.006*bell
      const y=.078-t*length+.029*fall*sin(5.11*a-2*v)*sin(PI*t)+hem*fade(t,.675,.983)
      const z=r*cos(a)*.788-.208*fan-.301*train+.131*fade(u,.413,0)*fan+
        .148*fade(u,.417,0)*train+.039*cascade*fade(u,.48,0)*fall-.009+flute*.019*fall+.127*s*lap
      const lift=k*(.019+.039*sin(v*PI))
      return [s*(x+lift),y+.009*k,z+lift,u*1.098+.098,1.128-1.127*t]
    }
    add(panel,lining,grid(full?55:34,full?48:29,surface,false,s>0))
    const border=(u,v)=>{
      const q=u*(.056+.079*v),p=surface(q,v)
      return [p[0]+s*.0051,p[1],p[2]+.009,u*.419+.211,.962-.907*v]
    }
    add(panel,lining,grid(full?7:4,full?48:29,border,false,s>0))
    for(const u of full?[0,.081,.937,1]:[0,1]){
      trail(panel,u===1?wine:metal,t=>border(u,t).slice(0,3),u===0?.0038:.00167,169)
    }
    for(const v of full?[.943,.966,.992]:[.943,.992])trail(panel,v>.96?metal:crimson,t=>surface(t,v).slice(0,3),v>.95?.00241:.0041,252)
    // Silk reverse curled around the long opening, seen between gold hems.
    const facing=(u,v)=>{
      const [x,y,z]=surface(u*.201+.014,.028+.968*v)
      const curl=.007+.044*sin(PI*u)*(.298+.702*fade(v,.141,.426))
      return [x-s*curl,y+.01*cos(u*PI),z-.0081+.033*sin(PI*u),.231+.47*u,.952-.936*v]
    }
    add(panel,lining,grid(full?9:5,full?33:22,facing,false,s<0))
    trail(panel,metal,t=>facing(0,t).slice(0,3),.00221,129)
    const outer=plate(panel,s,[s*.192,-.154,.074],true)
    const flounce=(u,v)=>{
      const h=(s<0?.674:.758)+.122*sin(PI*u)+.057*sin(2*PI*u+wave)
      const [x,y,z]=surface(.019+u*.397,v*h+.026)
      const curl=sin(PI*v),phi=v*(s<0?24.421:18.41)+u*6.764+wave,f=sin(phi)
      const lift=.028+.021*f+.019*sin(14.417*u+5*v+wave)
      const sag=.034*cos(phi)*curl+.029*cos(9*u+v)*v
      return [x+s*(.006+curl*lift+.012*v),y+sag,z+.006+.021*curl+.027*f*v-(s>0?.056:.023)*fade(v,.06,.324)*fade(v,.737,.452),u*.526+.231,.943-.838*v]
    }
    add(outer,lining,grid(full?30:20,full?28:19,flounce,false,s>0))
    for(const v of [.935,.989])trail(outer,metal,t=>flounce(t,v).slice(0,3),.00239,163)
    for(const u of [.009,.059])trail(outer,metal,t=>flounce(u,t).slice(0,3),.00217,91)
    const liningEdge=(u,v)=>{
      const [x,y,z]=flounce(u*.182+.019,.071+.924*v)
      return [x-s*(.009+.017*sin(PI*u)),y-.013*v,z-.016,.113+.436*u,.962-.891*v]
    }
    add(outer,silk,grid(full?8:4,full?22:16,liningEdge,false,s<0))
    trail(outer,crimson,t=>liningEdge(0,t).slice(0,3),.00217,111)
    // Gather each side over the peony brocade and let the white silk
    // descend along its own train panel, beneath the roots of the tails.
    const inlay=(u,v)=>{
      const a=1.057+2.091*u,h=.631-.066*sin(PI*u)+.374*v
      const [l,m,n]=hem(.5+s*a/tau,h)
      const [x,y,z]=surface(.093+.906*u,.163+.178*v)
      const d=sin(PI*v),k=fade(v,.011,.994)
      const r=(.012+.005*sin(41*u-3*v))*d-.021*fade(v,.543,.197)
      return [lerp(l,x,k)+s*r*sin(a),lerp(m,y,k),lerp(n,z,k)+r*cos(a),u,.853-.473*v]
    }
    add(panel,lining,grid(full?27:18,full?12:6,inlay,false,s>0))
    const sash=(u,v)=>{
      const a=1.348+1.805*u,f=sin(PI*v),q=fade(u,.012,.658)
      const [x,y,z]=hem(.5+s*a/tau,.28+.406*v+.231*sin(u*2.67))
      const d=.0065*f+.0037*sin(12.76*v+3*u)
      const r=.215+.023*v+d,b=-.069-.069*v+.004*sin(9.37*u)
      return [lerp(x+s*(d+.018),s*r*sin(a),q),lerp(y,b,q),
        lerp(z-.017,(r*.787+.028)*cos(a)-.015,q),.293+.324*u,.675-.233*v]
    }
    add(waist,silk,grid(full?20:13,full?8:5,sash,false,s<0))
    for(const v of [0,.09,.968])trail(waist,v===0?crimson:ivory,t=>sash(t,v).slice(0,3),.0017,83)
    const streamer=(u,v)=>{
      const d=sin(PI*v),t=.167+v*(.117+.017*s+.031*sin(PI*.72*u)+.009*sin(11.6*u+.4*s))
      const q=.995-.226*u-.068*sin(PI*.863*v)
      const [x,y,z]=surface(q,t)
      const f=.012*sin(4.87*PI*u+.834*v)+.006*cos(9.21*PI*u-1.68*v)
      const k=fade(v,0,.317),b=(.062*u-.002+.038*sin(PI*v))
      const offset=.021*d+.011+f
      return [lerp(s*b,x+s*(offset+.013*d),k),lerp(-.095+.028*u-.377*v,y,k),
        lerp(-.228+.017*u-.663*v,z-offset-.009*d,k),.358+.341*u,.873-.537*v]
    }
    add(panel,silk,grid(full?16:10,full?31:17,streamer,false,s<0))
    for(const u of [.014,.986])trail(panel,ivory,t=>streamer(u,t).slice(0,3),.00192,117)
    const loop=(u,v)=>{
      const t=sin(u*PI),ring=cos(u*PI)
      const d=.051+.013*sin(PI*v)+.006*sin(4*PI*v+.939*u)
      return [s*(.012+t*(.079+.02*v)), -.105+.017*t+(.067+.029*t)*(v-.476),
        -.201+ring*t*d-.018*v-.008*sin(v*PI),.291+.373*u,.512+.265*v]
    }
    add(waist,silk,grid(full?16:11,full?9:5,loop,false,s<0))
  }
  add(waist,silk,grid(full?18:11,full?11:7,(u,v)=>{
    const a=tau*u,k=.032-.006*sin(v*PI)+.0024*sin(14*v)
    return [k*sin(a),-.146+.087*v,-.207+.043*cos(a),.71+.088*u,.329+.207*v]
  },true))
  // The knot is offset over her fan-side hip.
  const line=t=>{
    const [x,y,z]=hem(.343+.023*t+.017*sin(t*PI),.437+.509*t)
    return [x-.008,y+.005,z+.011]
  }
  rose(waist,...line(0),.027,.18)
  links(c,waist,line,22,.00216)
  for(let k=1;k<9;k++)bead(waist,...line(k/9),.0021)
  drop(waist,...line(1),.0081)
  const hemFit=settleTrain(waist,torso),soles=c.soles=[]
  c.conformSkirt=()=>{lift();hemFit();for(const fit of soles)fit()}
  return waist
}

// The trim and both layers share the same weights. Follow the thighs in
// the frame of the belt, so crossing the legs lifts the cloth sideways too.
function fitApron(waist,hips,joint,c){
  const folds=sides.map(s=>{const o=joint(waist);o.name='Lap '+s;return o})
  const joints=[waist,...folds],inverses=joints.map(()=>new T.Matrix4())
  waist.bindHem=g=>{
    const p=g.attributes.position,indices=new Uint8Array(p.count*4),weights=new Float32Array(indices.length)
    for(let i=0;i<p.count;i++){
      const d=fade(p.getX(i),-.073,.073)
      const w=fade(p.getZ(i),-.024,.145)*fade(p.getY(i),.055,-.084)
      indices[i*4+1]=1;indices[i*4+2]=2
      weights[i*4]=1-w;weights[i*4+1]=w*(1-d);weights[i*4+2]=w*d
    }
    g.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
    return {joints,inverses}
  }
  const inverse=new T.Quaternion(),v=V(),wrist=V()
  return ()=>{
    inverse.copy(waist.quaternion).invert()
    c.arms[0].palm.getWorldPosition(wrist)
    waist.worldToLocal(wrist)
    const press=fade(wrist.x,.113,.282)*fade(wrist.y,.043,-.051)*fade(wrist.z,.305,.156)
    for(let i=0;i<2;i++){
      v.set(0,-1,0).applyQuaternion(hips[i].quaternion).applyQuaternion(inverse)
      const flex=max(0,Math.atan2(v.z,-v.y)-.523)
      const f=folds[i]
      f.rotation.x=-.605*flex**1.321
      f.position.set(.222*v.x*fade(flex,0,.849),.004*flex,.033*flex)
      f.scale.set(1-(i?.218*press:0),1,1-(i?.172*press:.119*fade(flex,.838,.954)))
    }
  }
}

// Follow the existing skirt pose. Constrain the edge to the soles' plane
// in the actor frame, so the entire train follows a jump.
function settleTrain(waist,torso){
  const transform=new T.Matrix4(),local=new T.Matrix4()
  const panels=waist.children.filter(p=>p.name.endsWith('train'))
  let hems,first
  return ()=>{
    first??=panels[0].children.find(m=>m.isMesh)
    if(!hems||hems[0][0].a!==first.geometry.attributes.position)hems=panels.map(panel=>panel.children.filter(m=>m.isMesh).map(mesh=>{
      const a=mesh.geometry.attributes.position,indices=[],rest=[]
      for(let i=0;i<a.count;i++)if(a.getY(i)<-.64){
        indices.push(3*i+1);rest.push(a.getY(i))
      }
      a.setUsage(T.DynamicDrawUsage)
      return {a,indices,rest}
    }).filter(part=>part.indices.length))
    torso.updateMatrix();waist.updateMatrix()
    local.multiplyMatrices(torso.matrix,waist.matrix)
    for(let k=0;k<panels.length;k++){
      const p=panels[k];p.updateMatrix()
      const m=transform.multiplyMatrices(local,p.matrix).elements
      if(m[5]<.097)continue
      for(const {a,indices,rest} of hems[k]){
        const A=a.array
        for(let i=0;i<indices.length;i++){
          const offset=indices[i],y=rest[i]
          const ground=(.0047-m[13]-m[1]*A[offset-1]-m[9]*A[offset+1])/m[5]
          A[offset]=max(ground,y+fade(y,-.64,-1.014)*(ground+1.014))
        }
        a.needsUpdate=true
      }
    }
  }
}

// Silk on eighteen lacquer ribs. The folded span still belongs to the
// gameplay joint, including the existing close, thrust and opening poses.
export function scarletFan(c,fan){
  const full=c.full
  const {black,metal,fanSilk,crimson,add,trail,gem}=c
  const {wire,bead}=c.hizukiGold
  // The ribs lean away from the cheek, all starting at the same wrist pin.
  const open=(x,y,z)=>[x,.023+y,z+.156*y]
  const blade=(u,v,h=0)=>{
    const a=(u-.5)*2.221
    const r=.0678+.2127*v+.0034*cos(18*PI*u)*v
    const pleat=1-4*abs(u*18-Math.round(u*18))
    const z=(.0034+.0043*v)*pleat+.0034*sin(PI*v)+h
    return [...open(r*sin(a),r*cos(a),z),.031+.929*u,.221+.753*v]
  }
  add(fan,fanSilk,grid(full?72:36,full?12:8,blade))
  for(const [a,b] of [[0,.039],[.896,.913],[.969,1]]){
    add(fan,crimson,grid(full?72:36,full?2:1,(u,v)=>blade(u,lerp(a,b,v),.00071)))
    for(const v of [a,b])trail(fan,metal,t=>blade(t,v,.0013).slice(0,3),v===1?.00183:.00071,216)
  }
  trail(fan,black,t=>[0,.033*t,.0024],.00946,4)
  for(const y of [.017,.022]){
    wire(fan,t=>[.00961*sin(t*tau),y,.0024+.00961*cos(t*tau)],.00113,[.786,.257,.049],19)
  }
  // The solid pivot conceals the narrow ends of the spokes.
  for(let j=0;j<=18;j++){
    const u=j/18,edge=!j||j===18
    const spoke=(t,k=0,z=0)=>{
      const a=(u-.5)*2.221
      return open(t*sin(a)+k*cos(a),t*cos(a)-k*sin(a),z+.0031+.0044*fade(t,.036,.104))
    }
    const body=(u,v)=>{
      const t=.0018+v*(edge?.282:.099)
      const w=edge?.00511:.00221+.00139*sin(v*PI)-.00042*v
      const angle=u*tau
      const x=sin(angle),z=cos(angle)
      return spoke(t,w*x*(1+.271*z*z),.00279*z*(1+.348*x*x))
    }
    add(fan,black,grid(full?6:4,full?9:4,body,true))
    trail(fan,metal,t=>spoke(.021+.076*t,0,.00312),edge?.00111:.00064,23)
    for(const side of full?[-1,1]:[1]){
      const path=t=>blade(u,.067+.919*t,side*.0009).slice(0,3)
      trail(fan,metal,path,.00098,34)
    }
    const p=spoke(.071,0,.0033)
    bead(fan,...p,.00184,[1,.642,.189],.00225,.00164,11)
    if(edge)for(const k of [-1,1])trail(fan,metal,t=>body(k*.173,.098+.895*t),.00083,47)
    if(j===18)continue
    wire(fan,t=>blade((j+t)/18,.974-.062*sin(t*PI),.0018).slice(0,3),.00091,[1,.741,.286],16)
    const crest=blade((j+.5)/18,.916,.00236)
    gem(fan,metal,crest[0],crest[1],crest[2],.00371,1.24)
  }
  bead(fan,0,0,.002,.01374,[.31,.122,.064],.01374,.01211,28)
  bead(fan,0,0,.013,.00978,[.911,.557,.176],.00978,.00464,22)
  bead(fan,0,0,.017,.0068,[.644,.016,.052],.0068,.00358,19,c.hizukiGold.enamel)
  return fan
}

const honey=[1,.528,.119],pale=[1,.816,.524]
// Alternating hammered links. Keep the arc of each strand independent.
function links(c,owner,path,n,r){
  const {wire}=c.hizukiGold
  if(!c.full)return wire(owner,path,r*.493,honey,n*2)
  const p=V(),q=V(),along=V(),side=V(),axis=V(0,0,1)
  for(let i=0;i<n;i++){
    p.fromArray(path(i/n));q.fromArray(path((i+1)/n))
    const h=p.distanceTo(q)*.717
    along.subVectors(q,p).normalize()
    side.crossVectors(axis,along).normalize().applyAxisAngle(along,i%2?1.097:-.324)
    p.lerp(q,.5)
    const link=t=>{
      const a=h*cos(t*tau),b=r*sin(t*tau)
      return [p.x+along.x*a+side.x*b,p.y+along.y*a+side.y*b,p.z+along.z*a+side.z*b]
    }
    wire(owner,link,r*.322,i%3?honey:pale,13)
  }
}

function lozenge(c,owner,position,s,r,slope=0){
  const {bead,wire,enamel}=c.hizukiGold
  const [x,y,z]=position
  const at=(u,v,h=0)=>[x+r*u,y+r*v*1.493,z+r*(h-.24*s*u+1.493*slope*v)]
  const form=(t,scale=1,h=.236)=>{
    const k=Math.floor(t*4),a=PI*k*.5,b=a+PI*.5,f=t*4-k
    return at(scale*lerp(sin(a),sin(b),f),scale*lerp(cos(a),cos(b),f),h)
  }
  wire(owner,t=>form(t,1.093,.19),r*.098,honey,28)
  wire(owner,t=>form(t,.967,.274),r*.061,pale,24)
  for(const q of sides)for(const d of sides){
    const facet=(u,v)=>{
      const w=1-v,t=v*u
      const l=.249+.47*w+.121*t*(1-v)
      const color=q*d>0?[.741,.001,.019]:[.291,.001,.017]
      const k=.411+.698*u+.105*q-.128*d
      return [...at(v*(1-u)*q,t*d,l),u,v,...color.map((x,i)=>x*k+v*.067*(i===0?1:.096))]
    }
    c.add(owner,enamel,grid(5,4,facet))
  }
  bead(owner,...at(.015,1.158,.217),.168*r,pale,.181*r,.16*r,11)
  bead(owner,...at(-.317,.231,.497),.093*r,[1,.855,.776],.184*r,.061*r,11,enamel)
  bead(owner,...at(-.073,.057,.744),.053*r,[1,.52,.554],.063*r,.04*r,8,enamel)
}

// Cross sections in joint-local metres. Shape the inside line separately
// from the flare of the quadriceps and the high outer curve of the calf.
const upperLeg=[
  [-.438,.0422,.0486,-.0058,-.0148],[-.391,.0382,.0444,.0003,-.0165],
  [-.36,.0371,.0437,.0046,-.0192],[-.323,.0383,.0465,.0072,-.0246],
  [-.285,.0391,.0473,.0068,-.0281],[-.224,.0426,.0528,.0063,-.0265],
  [-.171,.0485,.0596,.0048,-.0245],[-.108,.0559,.0684,.001,-.0207],
  [-.056,.0639,.0762,-.0019,-.0191],[.002,.0696,.08,-.004,-.0152],
  [.051,.0689,.081,-.006,-.0149],[.084,.031,.046,-.008,-.007]
]
const lowerLeg=[
  [-.476,.026,.035,0,0],[-.421,.0265,.037,0,-.0006],
  [-.379,.0242,.0339,-.001,-.0018],[-.322,.0217,.0295,-.0012,-.0033],
  [-.264,.0204,.0282,-.0014,-.0061],[-.214,.0219,.0298,-.0016,-.0067],
  [-.163,.0257,.0345,-.0036,-.0074],[-.108,.0318,.0409,-.008,-.0074],
  [-.071,.0376,.0459,-.0105,-.0092],[-.033,.0421,.05,-.0118,-.0121],
  [-.004,.0424,.0491,-.0096,-.0144],[.037,.034,.037,-.006,-.019]
]
export function scarletLeg(s,shin=false){
  const profile=shin?lowerLeg:upperLeg
  return (a,y,d=0)=>{
    const [w,r,z,x]=sample(profile,y)
    return [s*x+(w+d)*sin(a),y,z+(r+d)*cos(a)]
  }
}

// Fit a cubic between the thigh and calf end rings. Matching their
// tangents keeps the patella smooth when the shared knee solver turns.
export function scarletKnee(thigh,calf,skin,s,span){
  const lo=calf.attributes.position,hi=thigh.attributes.position
  const dl=.11/(lo.getY(lo.count-1)-lo.getY(lo.count-44))
  const dh=.11/(hi.getY(43)-hi.getY(0))
  const fold=grid(42,16,(u,t)=>{
    const a=u*tau,i=Math.round(u*42),k=lo.count-43+i
    const arc=(l,r,v,w)=>lerp(l,r,t*t*(3-2*t))+t*(1-t)*((1-t)*dl*(l-v)+t*dh*(r-w))
    const x=arc(lo.getX(k),hi.getX(i),lo.getX(k-43),hi.getX(i+43))
    const z=arc(lo.getZ(k),hi.getZ(i),lo.getZ(k-43),hi.getZ(i+43))
    const relief=sin(t*PI)**2
    const cap=.0011*max(0,cos(a))**3-.0023*max(0,-cos(a))**2
    return [x+.0012*sin(a)*relief,.11*(t-.5),z+cap*relief,u,t]
  },true)
  // Distance along the leg from the shared knee. Evaluate the same
  // shading profile at the two matching rings of each moving joint.
  skin.vertexColors=true
  for(const [g,offset] of [[thigh,span],[fold,0],[calf,0]]){
    const p=g.attributes.position,uv=g.attributes.uv
    const rgb=new Float32Array(3*p.count)
    for(let i=0;i<p.count;i++){
      const a=tau*uv.getX(i),y=p.getY(i)+offset,front=max(0,cos(a))
      const turn=1-front,inner=max(0,-s*sin(a))
      const edge=.413*turn+.132*inner**3*fade(y,.104,.351)
      const shade=edge+.222*fade(y,.324,.447)+.137*fade(y,-.227,-.31)
      const patella=bell((y-.122)/.046)*(.373+.627*front)
      const rim=bell((y-.118+.013*s*sin(a))/.037)*bell((turn-.342)/.184)
      const kneecap=.879*patella+.692*rim+.338*bell((y-.09)/.014)*front**5
      const gleam=.554*bell((y-.14)/.0087)*front**69+.113*bell((y-.128)/.026)*front**12+.103*bell((y-.243)/.089)*front**13+.106*bell((y+.04)/.098)*front**11
      rgb[3*i]=.931-1.058*shade-.134*kneecap+gleam
      rgb[3*i+1]=1.086-1.557*shade-.224*kneecap+1.17*gleam
      rgb[3*i+2]=1.026-1.388*shade-.198*kneecap+1.11*gleam
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
  }
  const normal=fold.attributes.normal.array
  normal.set(calf.attributes.normal.array.subarray(-43*3))
  normal.set(thigh.attributes.normal.array.subarray(0,43*3),43*16*3)
  return fold
}

function flex(g,a,b,offset,weight){
  const p=g.attributes.position,ids=new Uint8Array(4*p.count),weights=new Float32Array(ids.length)
  for(let i=0;i<p.count;i++){
    const w=weight(p.getY(i),p.getX(i),p.getZ(i))
    ids[4*i+1]=1;weights[4*i]=1-w;weights[4*i+1]=w
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  return {joints:[a,b],inverses:[new T.Matrix4(),new T.Matrix4().makeTranslation(0,offset,0)]}
}

export function scarletChains(c,hip,leg,s,thigh){
  c.hips.push(hip)
  if(s<0){
    // On landing, the closed hand rests on the outer thigh. Compress the
    // soft tissue at the knuckles without displacing the hand or the fan.
    const pressure=c.joint(hip),p=V(),m=new T.Matrix4(),hand=c.arms[0].palm
    pressure.name='Fan contact'
    thigh.hizukiRig=flex(thigh,hip,pressure,0,(y,x)=>fade(y,-.383,-.342)*fade(y,-.209,-.289)*fade(x,.049,-.041))
    c.soles.push(()=>{
      hand.updateWorldMatrix(true,false);hip.updateWorldMatrix(true,false)
      m.copy(hip.matrixWorld).invert().multiply(hand.matrixWorld)
      p.set(.026,-.084,-.03).applyMatrix4(m)
      const [w,r,z,x]=sample(upperLeg,p.y)
      const edge=w*Math.sqrt(max(0,1-((p.z-z)/r)**2))+x
      pressure.position.x=fade(p.x,0,-.025)*fade(p.y,-.221,-.292)*fade(p.y,-.392,-.341)*clamp(edge+p.x+.0041,0,.013)
    })
  }
  const {wire,bead}=c.hizukiGold
  for(let j=0;j<2;j++){
    const band=t=>{
      const a=tau*t*s,y=-.009-.0029*j-.034*max(0,cos(a))**1.66+.003*sin(s*a)
      return leg(a,y,.0024+.0006*j)
    }
    wire(hip,band,.00091,honey,78)
    for(let i=0;i<58;i+=c.full?3:8)bead(hip,...band(i/58),.00191,i%3?honey:pale,.0019,.00184,8)
  }
  const chain=t=>leg(s*(-1.311+2.793*t),-.011-.064*sin(PI*t)+.0034*t,.0031)
  wire(hip,chain,.00104,honey,44)
  for(let i=0;i<42;i+=c.full?3:8)bead(hip,...chain(i/41),.00146,i%3?honey:pale,.00151,.00143,8)
  const gem=chain(.49)
  gem[1]-=.0134;gem[2]+=.0003
  lozenge(c,hip,gem,s,.00827)
}

export function scarletBoot(c,knee,ankle,s,leg){
  const full=c.full
  const {add,trail,lining,metal,wine,joint,crimson}=c,{bead,wire}=c.hizukiGold
  const foot=joint(ankle),cuff=joint(knee)
  foot.name='Fitted boot '+s
  cuff.name='Brocade cuff '+s
  // The front of the cuff reaches down to the instep. Blend over the
  // longer seam there so it stays closed when the shared ankle bends.
  cuff.bindHem=g=>flex(g,knee,foot,-ankle.position.y,(y,_,z)=>clamp((-.326-y)/(.061+.765*max(0,z))))
  const sections=[[-.052,.00182,.036,.038],[-.045,.0166,.035,.046],[-.027,.0269,.033,.05],
    [-.01,.0284,.029,.054],[.009,.029,.016,.051],[.026,.0297,-.017,.043],
    [.048,.0293,-.061,.018],[.07,.0281,-.082,-.003],[.091,.0301,-.089,-.023],
    [.112,.03,-.091,-.042],[.136,.0225,-.0912,-.058],[.159,.0108,-.091,-.074],[.174,.00043,-.0907,-.088]]
  const vamp=(a,z,offset=0)=>{
    const [w,b,t]=sample(sections,z)
    const q=cos(a),k=sin(a),point=fade(z,.059,.174)
    const x=w*k*(1+.122*q*q)+offset*k+s*(.0013-.0017*point)
    const h=lerp(b,t,(.5+.5*q)**1.08)+(.0027-.0024*point)*point*max(0,q)**7+offset*q
    return [x,h,z]
  }
  // The fitted cuff starts on the throat of the shoe and ends on the shin.
  const edge=a=>-.294+.026*cos(a)+.003*cos(4*a)-.013*abs(sin(a))
  const sleeve=(u,v,d=0)=>{
    const a=(u-.5)*tau,y=edge(a),b=fade(v,.652,1)
    const lift=.0046+.0014*cos(4*a+v)*sin(PI*v)+.0023*b+.0006*sin(11*v+3*a)+d
    const [x,h,z]=leg(a,y,lift)
    const [xf,yf,zf]=vamp(1.4*sin(a),.005+.053*cos(a),.0016+d)
    const bend=v*(1-v)
    return [lerp(xf,x,v)-.012*sin(a)*bend,lerp(yf+ankle.position.y,h,v),lerp(zf,z,v)-bend*(.004-.012*cos(a)),.021+u*1.073,.327+.601*v]
  }
  add(cuff,lining,grid(full?33:24,full?18:13,sleeve,true))
  for(const [t,r] of full?[[.011,.0013],[.876,.0013],[.949,.00106],[.998,.00217]]:[[.011,.0013],[.949,.00106],[.998,.00217]])
    trail(cuff,metal,u=>sleeve(u,t,.00079).slice(0,3),r,118)
  for(const d of sides){
    const inset=(u,v)=>{
      const x=.5+d*(.215-.058*v+.027*sin(PI*v)),a=x+.051*(u-.5)
      return sleeve(a,.013+.848*v,.0021+.0012*sin(PI*u))
    }
    add(cuff,wine,grid(full?4:2,full?16:10,inset))
    for(const u of [0,1])trail(cuff,metal,t=>inset(u,t).slice(0,3),.00097,52)
    for(let i=0;i<4;i++){
      const stem=t=>inset(.5+.342*sin(t*tau),.1+.19*i+.14*t).slice(0,3)
      wire(cuff,stem,.00098,pale,15)
    }
  }
  const chain=t=>leg((t-.5)*tau,-.248+.0017*cos(t*4*tau),.00163)
  wire(cuff,chain,.00119,honey,115)
  for(let i=0;i<43;i+=full?3:8)bead(cuff,...chain(i/43),.00224,i%3?honey:pale,.00201,.00216,8)
  const jewel=chain(.5-s*.012)
  lozenge(c,knee,jewel,s,.0061)
  // Toe box and heel follow the same last and continuous red sole.
  const leather=c.lacquer??=new T.MeshStandardMaterial({color:0x660c26,metalness:.186,roughness:.364,side:T.DoubleSide})
  leather.name='Hizuki · lacquer'
  add(foot,leather,grid(full?20:15,full?28:18,(u,v)=>vamp(u*tau,lerp(-.053,.174,v)),true))
  const outsole=(u,v)=>{
    const k=2*u-1,z=lerp(-.052,.174,v)
    const [w,b]=sample(sections,z)
    return [k*w*(1.013-.131*fade(z,.078,.167))+s*(.0013-.0017*fade(z,.059,.174)),b-.00424+.0155*abs(k)**1.36*fade(z,.174,.108),z]
  }
  add(foot,wine,grid(full?8:5,full?24:16,outsole))
  for(const side of sides){
    const rim=(u,v)=>{
      const [x,y,z]=outsole(side<0?0:1,u)
      const p=vamp(side*(2.087-.379*fade(z,.057,.105)),z)
      return [lerp(x,p[0],v)+side*.00129*sin(PI*v)*fade(u,1,.882),lerp(y,p[1],v),z]
    }
    add(foot,crimson,grid(full?27:17,full?4:2,rim))
    trail(foot,metal,t=>rim(t,.166),.00111,86)
    trail(foot,metal,t=>rim(t,.853),.00083,86)
    trail(foot,metal,t=>vamp(side*t*1.874,.041-.06*t+.006*sin(t*PI),.00119),.00132,38)
    const point=t=>vamp(side*t*1.762,.113-.017*t+.008*sin(t*PI),.00117)
    trail(foot,metal,point,.00143,43)
    for(let j=0;j<6;j++)bead(foot,...point((j+.5)/6),.00128,pale,.00125,.0013,9)
  }
  for(const end of [0,1])add(foot,end?metal:crimson,grid(full?6:4,full?3:2,(u,v)=>{
    const [x,y,z]=outsole(u,end)
    return [x,lerp(y,vamp((u-.5)*PI,z)[1],v),z]
  }))
  const stiletto=[[-.0957,.0049,.0057,-.0334],[-.088,.0052,.0061,-.033],
    [-.034,.0052,.0064,-.0325],[.008,.0071,.0084,-.031],[.021,.013,.0126,-.029],[.031,.0235,.02,-.024],[.038,.025,.021,-.022]]
  add(foot,leather,rings(stiletto,full?13:8,full?17:11))
  for(const [y,r,h,d] of [[-.0942,.00516,.00638,-.0334],[-.087,.00539,.0069,-.0331],[.021,.0131,.0128,-.029]]){
    trail(foot,metal,t=>[r*sin(t*tau),y,d+h*cos(t*tau)],.001,35)
  }
  const welt=t=>vamp(PI,t*.083-.051,-.0003)
  trail(foot,crimson,welt,.00171,27)
  // Check the contact surface in actor space. Fitting the leather leaves
  // the shared ankle, foot target and game pose untouched during a fall.
  const support=[[-.006,-.0957,-.038],[.006,-.0957,-.038]]
  for(let j=0;j<=24;j++){
    for(const u of [0,.5,1])support.push(outsole(u,j/24))
    for(const k of sides){
      const z=lerp(-.052,.174,j/24)
      support.push(vamp(1.532*k,z,.001),vamp(2.087*k,z,.0027))
    }
  }
  const normal=V(),floor=V(),m=new T.Matrix4()
  const at=n=>{
    let h=0
    for(const [x,y,z] of support)h=min(h,n.x*x+n.y*y+n.z*z)
    return h
  }
  c.soles.push(()=>{
    ankle.updateWorldMatrix(true,false)
    const e=m.copy(c.torso.parent.matrixWorld).invert().multiply(ankle.matrixWorld).elements
    normal.set(e[1],e[5],e[9]).normalize()
    const height=e[13]
    foot.quaternion.identity()
    foot.position.set(0,0,0)
    const clearance=height+at(normal)
    if((clearance>=.0003&&normal.y>.996)||clearance>=.0014)return
    floor.copy(normal)
    if(normal.z<0){
      const z=max(normal.z,min(0,(.096-height)/.175)),xy=Math.sqrt(max(0,1-z*z))/max(.0001,Math.hypot(normal.x,normal.y))
      floor.set(xy*normal.x,xy*normal.y,z).normalize()
      foot.quaternion.setFromUnitVectors(floor,normal)
    }
    foot.position.copy(normal).multiplyScalar(max(0,.0014-height-at(floor)))
  })
}
