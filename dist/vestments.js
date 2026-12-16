import * as T from './vendor/three.js'
import {PI,tau,sin,cos,abs,max,lerp,grid,rings,ellipsoid} from './geometry.js'
import {corset} from './yinling.js'

// The front embroidery uses the same pattern and UVs as 银绫. All positions
// below the neck are in local metres. Hairpins follow the head in centimetres.
export function vestments({tex,head,breast,torso,arms,seed,fox,secret,trial,is,has,material,add,ball,gem,horn,loop,trail,beads,joint,animations,cloth,velvet,skin,gold,darkGold,black,ivory,iris}){
  const armor=has('armor')&&!is('harpy','tiger','gorgon')||is('knight','rider','oni','bull','gear','china','drake','volt','beetle','coral','bone','mantis','wolf','glaive','wyrm')
  const flower=has('flowers')||has('petals')||has('leaves')||is('lotus','spore','rose','grove','moth','butterfly','frost')
  const court=secret||has('cloak')||has('veil')||is('queen','bishop','maid','dream','thread','ash','oracle','horizon','claret')
  const robe=fox||has('fan')||is('shrine','seal','cat','fox','dancer','tide','frost','edict')
  const metal=trial===1||is('knight','bone','wolf','frost','tide','rime','hoarfrost','escapement')?material(0xdaeeff,null,.68,.29):gold
  const lace=material(court?0xfff4eb:cloth.color,tex.collar,.09,.53)
  const tracery=material(0xffedc1,tex.filigree,.48,.36)
  tracery.alphaTest=.32
  const corsage=material(cloth.color,tex.bodice,armor?.42:.14,armor?.32:.49)
  corsage.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float satin=dot(sampledDiffuseColor.rgb,vec3(1.62,.62,.48));
      float embroidery=smoothstep(.018,.11,sampledDiffuseColor.g);
      diffuseColor.rgb=mix(diffuse*(.17+.87*sqrt(satin)),sampledDiffuseColor.rgb,embroidery*.78);
    `)
  }
  const sides=[-1,1]
  function stone(o,x,y,z,r,petal=false){
    const count=petal?8:4
    for(let i=0;i<count;i++){
      const a=i*tau/count
      add(o,petal?i%2?cloth:velvet:metal,ellipsoid(0,r*.99,0,r*(petal?.49:.29),r*.86,r*.29,12).rotateZ(a).translate(x,y,z))
    }
    ball(o,metal,x,y,z,r*.83,r*.83,r*.48,15)
    gem(o,iris,x,y,z+r*.42,.58*r,1.36)
    ball(o,ivory,x-r*.12,y+r*.21,z+r*.84,.113*r)
  }
  // A fitted lining keeps the neckline continuous in side views.
  add(breast,skin,rings([[.289,.104,.078],[.391,.143,.079],[.435,.128,.063],[.46,.081,.053],[.5,.047,.047],[.592,.046,.043]],58,33))
  add(breast,velvet,rings([[-.093,.18,.137,-.013],[.029,.159,.122,0],[.114,.117,.088,0],[.24,.102,.083,0],[.357,.147,.101,0],[.411,.156,.084,0],[.445,.159,.078,0],[.461,.112,.07,0],[.475,.064,.056,0]],62,45))
  const body=(a,v,extra=0)=>{
    const [x,y,z,u,w]=corset(a,v)
    return [x*.0131+extra*sin(a),(y-107.2)*.0115,z*.01245+extra*cos(a),u,w]
  }
  add(breast,corsage,grid(92,64,(u,v)=>body((u-.5)*tau,v),true))
  add(breast,tracery,grid(44,42,(u,v)=>[...body((u-.5)*2.08,v,.0023).slice(0,3),u,v]))
  for(const v of [.014,.988])trail(breast,metal,t=>body(t*tau,v,.002).slice(0,3),.0026,112)
  for(const s of sides){
    for(const band of [.65,1.04])trail(breast,band<1?metal:darkGold,t=>body(s*(band-.19*sin(t*PI)),t,.0026).slice(0,3),.002,42)
    for(let j=0;j<9;j++){
      const v=.103+j*.072
      ball(breast,metal,...body(s*(.65-.19*sin(v*PI)),v,.004).slice(0,3),.0039,.0041,.0037,8)
    }
  }
  const belt=(a,v)=>{
    const f=sin(a),h=.042+.077*v+.031*abs(f)-.021*cos(2*a)
    return [(.181-.022*v)*f,h,(.137-.013*v)*cos(a)]
  }
  add(breast,armor?black:velvet,grid(88,12,(u,v)=>belt(tau*u,v),true))
  for(const v of [.02,.91])trail(breast,metal,t=>belt(tau*t,v),.0039,100)
  stone(breast,0,.069,.143,.032,flower)
  stone(breast,0,.39,.119,.022,flower||robe)
  // A high collar, folded lapels, feathered gorget or a wide lace ruff.
  const collar=(u,v)=>{
    const a=(u-.5)*tau,b=1-cos(a),edge=.5+.5*cos(a*24+sin(3*a))
    const r=.052+v**1.7*((court?.038:.016)*b+.015*edge)+(1-v)*.041
    return [r*sin(a),.45+(.061+(court?.043:.009)*b)*v+.012*edge*v*v,r*.91*cos(a),.5+.196*sin(a),.31+.357*v]
  }
  add(breast,armor?velvet:lace,grid(156,21,collar,true))
  trail(breast,metal,t=>collar(t,.963).slice(0,3),.0024,200)
  loop(breast,metal,0,.483,0,.062,.004,PI/2)
  stone(breast,0,.476,.069,.012)
  for(const s of sides){
    if(robe){
      const band=(u,v)=>{
        const a=s*(1.18-1.74*v)+.3*(u-.5),h=.98-.872*v
        const p=body(a,h,.007+(s>0?.002:0))
        return [p[0],p[1]+.058*(1-v)**4,p[2]+.017*(1-v)**4]
      }
      add(breast,fox||is('shrine','cat','frost')?ivory:velvet,grid(8,40,band))
      for(const u of [0,1])trail(breast,metal,t=>band(u,t),.0033,40)
    }else if(armor){
      for(let j=0;j<3;j++){
        const scale=(u,v)=>{
          const a=s*(.03+1.68*u),h=.36+.157*j+.227*v+.147*u+.034*sin(4*PI*u)
          const [x,y,z]=body(a,Math.min(.99,h),.009+.006*j+.012*(1-v)**3)
          return [x,y,z]
        }
        add(breast,j===1?velvet:cloth,grid(34,13,scale))
        for(const v of [.024,.13])trail(breast,v<.1?metal:darkGold,t=>scale(t,v),.0027,42)
        gem(breast,metal,...scale(.26,.074),.009,1.49)
      }
    }else{
      const strap=t=>[s*(.044+.129*t),.391+.052*t-.021*sin(t*PI),.129-.077*t+.043*sin(PI*t)]
      beads(breast,ivory,strap,.0048,19)
      for(let j=0;j<6;j++){
        const a=.16+j*.138,[x,y,z]=strap(a)
        gem(breast,j%2?iris:metal,x,y-.011,z,.0049,1.92)
      }
      trail(breast,metal,t=>[s*.136*t,.389+.062*t*t,.139-.073*t*t],.0026,31)
    }
    if(flower||is('raven','harpy','fox','wolf','tiger','bison')){
      for(let j=0;j<13;j++){
        const n=j/12,u=.47+2.31*n,y=.446+.026*sin(u),r=.107+.073*sin(u),z=.11*cos(u)
        const m=is('bison','wolf')?ivory:j%4?cloth:velvet
        horn(breast,m,[s*r*.53,y-.058,z,.011],[s*r,y-.02,z,.029],[s*(r+.087),y+.023+.046*n,z-.061,.002])
        horn(breast,j%3?metal:iris,[s*r,y-.018,z+.023,.0031],[s*(r+.067),y+.021+.028*n,z-.034,.0007])
      }
    }
    if(has('wings')||flower||has('ice')||has('pearls')||is('thread','shrine','oracle')){
      const comb=joint(head,s*7.78,167.78,.18)
      comb.rotation.y=s*.69
      stone(comb,0,.24,.7,1.72,flower)
      for(let j=0;j<5;j++){
        const dx=s*(.69+.82*j),h=4.6+1.44*cos(j+seed)
        horn(comb,j%2?metal:cloth,[0,0,0,.19],[dx,h*.66,-1,.82],[dx*1.34,h,-1.88,.045])
        gem(comb,j%2?ivory:iris,dx,h*.66,-.24,.34,1.32)
      }
    }
    const earring=joint(head,s*7.69,160.78,1.97)
    for(let j=0;j<3;j++){
      const q=1.44+j*1.73
      loop(earring,metal,0,-q,0,.64,.098,0,j%2*.92)
      ball(earring,j===1?iris:ivory,0,-q-.79,0,.367)
    }
    gem(earring,iris,0,-7,0,.62,1.89)
    animations.push((t,p,a,h)=>earring.rotation.set(.21*sin(t*2.4+s)+.57*a-.26*p,.21*sin(t*3),s*(.155+.087*sin(t*2.7)+.27*a+.42*h)))
  }
  for(const {s,arm,elbow,palm} of arms){
    const sleeve=(a,v)=>{
      const puff=sin(PI*v)**.76,f=.0036*cos(14*a+.39*v)*puff
      const r=.069+.037*puff+f
      return [s*.019*v+r*sin(a),.037-.211*v,r*cos(a),.5+.305*sin(a),.3+.4*(1-v)]
    }
    add(arm,armor?velvet:cloth,grid(76,31,(u,v)=>sleeve(u*tau,v),true))
    for(const v of [.41,.88,.97]){
      trail(arm,metal,t=>sleeve(t*tau,v).slice(0,3),.003,84)
    }
    for(let i=0;i<9;i++){
      const a=i*tau/9
      const trim=t=>sleeve(a+.023*sin(t*6),t).slice(0,3)
      trail(arm,metal,trim,.0019,22)
      ball(arm,metal,...trim(.68),.0049,.005,.0049,8)
    }
    stone(arm,s*.057,-.065,.096,.022,flower)
    const cuff=(u,v)=>{
      const a=tau*u,f=.5+.5*cos(17*a)
      const r=.039+(.031+.009*f)*v**2
      return [r*sin(a),-.173-v*(.064+.013*f),r*cos(a),.48+.17*sin(a),.34+.26*v]
    }
    add(elbow,armor?black:lace,grid(114,16,cuff,true))
    for(const v of [.41,.93])trail(elbow,metal,t=>cuff(t,v).slice(0,3),.0021,124)
    if(robe||court||has('sash')||has('silk')){
      const ribbon=joint(elbow,-s*.048,-.136,-.05)
      const fall=(u,v)=>{
        const w=(.039+.041*sin(PI*v)+.046*v)*(.75+u*.22)
        return [s*(.22*v+.142*sin(PI*v*1.68)+w*(2*u-1)),-v*(has('sash')?.773:.556)+.031*sin(6*u)*v,
          -.45*v-.11*sin(7*v)+.09*(u-.5)+.016*sin(13*u+6*v)]
      }
      add(ribbon,s>0?cloth:velvet,grid(16,36,fall))
      for(const u of [.027,.927])trail(ribbon,metal,t=>fall(u,t),.0032,42)
      stone(ribbon,...fall(.5,.91),.015)
      animations.push((t,p,a,h)=>ribbon.rotation.set(.133*cos(t*1.86)+.48*p-.85*a,.25*sin(t*2+s)+s*(.48*p-.37*a),s*(.27+.094*cos(t*1.48)+.33*a+.49*h)))
    }
    for(let j=0;j<2;j++)loop(palm,j?metal:velvet,0,-.007-j*.004,0,.029+j*.003,.0026,PI/2)
    // Hanging hip jewels and a brocade side panel follow the turn of the waist.
    if(!is('tide','mantis','weaver','scorpion','rose','lotus','python','sand')){
      const panel=joint(torso,s*.151,1.075,.016)
      const span=armor?.337:robe?.57:.48
      const clothPoint=(u,v)=>{
        const a=(u-.5)*1.32,r=.187+.18*v+.016*sin(11*u)*v
        return [s*(-.151+.016+r*cos(a)),.009-v*span+.142*v*abs(u-.5),r*sin(a)-.066*v*v]
      }
      add(panel,velvet,grid(23,26,clothPoint))
      add(panel,tracery,grid(22,23,(u,v)=>{
        const [x,y,z]=clothPoint(u*.83+.085,v)
        return [x+s*.003,y,z,u,1-v]
      }))
      for(const u of [0,.057,.943,1])trail(panel,metal,t=>clothPoint(u,t),.0026)
      for(const v of [.898,.989])trail(panel,metal,t=>clothPoint(t,v),.003)
      for(let i=0;i<=4;i++){
        const [x,y,z]=clothPoint((i+.5)/5,.981)
        gem(panel,i===2?iris:metal,x,y-.016,z,.012,i===2?2.29:1.45)
      }
      animations.push((t,p,a)=>panel.rotation.set(.038*cos(1.78*t)+.14*p+.22*a,s*(.079*sin(t*2+s)-.18*p+.59*a),s*(.046+.018*sin(t*2.2)+.31*p+.136*a)))
    }
  }
}
