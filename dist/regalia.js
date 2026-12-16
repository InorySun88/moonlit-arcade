import {elbowPole} from './footwork.js'
import * as T from './vendor/three.js'
import {V,PI,tau,cos,sin,abs,max,min,grid,ellipsoid,rings,lerp} from './geometry.js'

// Local head coordinates are centimetres. Everything below the collar is modelled in metres.
export function regalia({design,trial,arms,breast,head,hair,neck,torso,lower,landing,animations,cloth,velvet,satin,ivory,black,gold,darkGold,light,iris,core,
  is,has,add,ball,gem,horn,loop,rod,trail,joint,lining,silk,metal,guard,scales,sweep}){
  const sides=[-1,1]
  const ranged=is('raven','fox','moth','mermaid','tide','shrine','bishop','gorgon','seal','oracle','lotus','python','spore','sand','weaver','rose','volt','horologe','butterfly','kelpie')
  const flying=has('wings')||is('harpy','imp','butterfly','horologe','beetle','ash','oracle','volt')
  const heavy=is('scorpion','axe','knight','rider','oni','beetle','mantis','coral','bull','ember')
  const box=(o,m,x,y,z,w,h,d,r=0)=>add(o,m,new T.BoxGeometry(w,h,d).rotateZ(r).translate(x,y,z))
  const oval=(o,m,x,y,z,w,h,d,a=0)=>add(o,m,ellipsoid(0,0,0,w,h,d,14).rotateZ(a).translate(x,y,z))
  const arc=(o,m,x,y,z,r,t0,t1,w=.013,thick=1)=>add(o,m,new T.TorusGeometry(r,w,6,36,t1-t0).rotateZ(t0).scale(1,1,thick).translate(x,y,z))
  function flower(o,x,y,z,k,petal=cloth){
    // Fold each petal up from a tight spiral. The small hairpins and the
    // open bloom at the end of the vine share a silhouette at both scales.
    for(let j=0;j<17;j++){
      const f=j/16,a=j*2.4+.15
      add(o,petal,grid(8,10,(u,v)=>{
        const t=u-.5,w=sin(PI*v)**.56
        const r=k*(.073+v*(.186+.794*f)+.2*w)
        const b=a+t*w*(1.812-.94*f)+.47*v
        const cup=.043+.72*v*(1.33-.71*f)-t*t*.41+.13*w-.14*v**5+.053*sin(10*u+j)
        return [x+r*sin(b),y+r*cos(b),z+k*cup,u,v]
      }))
    }
    for(let i=0;i<9;i++)ball(o,i%3?gold:ivory,x+.144*k*sin(i*2.4),y+.15*k*cos(i*2.4),z+.44*k,.072*k)
    gem(o,iris,x,y,z+.49*k,.112*k)
  }
  function crown(parent,x,y,z,r){
    loop(parent,gold,x,y,z,r,r*.048)
    for(let k=0;k<8;k++){
      const a=k*PI/4
      gem(parent,k%2?iris:gold,x+r*cos(a),y+r*sin(a),z,r*.123,1.5)
    }
  }
  if(is('china'))for(const {arm,elbow,palm} of arms)for(const o of [arm,elbow,palm]){
    const r=o===palm?.029:o===arm?.049:.035
    ball(o,ivory,0,0,0,r)
    loop(o,cloth,0,0,0,r,.003,PI/2)
  }
  if(is('queen')){
    // A raised velvet collar frames the braids and leaves the jawline clear.
    for(const s of sides){
      const petal=(u,v)=>{
        const a=.79+2.53*u,h=.054+.15*sin(PI*u)**.78
        const w=.124+.113*v+.017*sin(7*a)*v
        return [s*w*sin(a),.403+v*h-.039*cos(a),w*cos(a)-.046*v,u,v]
      }
      add(breast,lining,grid(47,21,petal))
      for(const v of [.88,1])trail(breast,v===1?metal:silk,t=>petal(t,v),.0024,56)
      for(let j=0;j<5;j++)trail(breast,silk,t=>petal(.08+.17*j+.079*sin(3*t),t),.00215,29)
      flower(breast,.149*s,.425,.061,.034,cloth)
    }
  }
  if(has('cloak')||is('queen','rider','knight','bishop','volt','ash','dream')){
    const cape=joint(breast,0,.434,-.058)
    cape.name='cloak'
    const edge=(u,v)=>{
      const x=u*2-1
      return [x*(.21+.621*v),-1.33*v+.196*x*x*v+.027*sin(19*u),-.039-.397*v-.181*v*v+.094*sin(u*29)*(.29+v)]
    }
    add(cape,is('queen','bishop')?silk:lining,grid(73,37,(u,v)=>[...edge(u,v),u*2,1-v]))
    for(const u of [0,.026,.974,1])trail(cape,metal,t=>edge(u,t),.0023)
    for(const v of [.945,.991])trail(cape,metal,t=>edge(t,v),.0031,99)
    animations.push((t,p,a,h,d,move,beat,aim,low)=>{
      cape.rotation.set(lerp(.15*sin(t)+.54*a-.14*p,(landing?.pitch||0)*-.92+.663,low),
        (.192-.138*low)*cos(1.4*t)-.45*a+.25*low,(.1-.082*low)*sin(t*2))
      cape.scale.y=1-.632*low-.072*sin(PI*low)
    })
  }

  // Nonhuman lower bodies use separate articulated joints, including the spider's eight legs.
  if(is('python')){
    const coil=joint(lower)
    const curve=t=>{
      const a=t*PI*3.4+.18
      return [sin(a)*(.38+.57*t)*min(1,t*3.8),.982-.78*sin(min(1,t*1.42)*PI/2)+.49*t**10,
        -.068+cos(a)*.524*min(1,t*4),(.148+.077*sin(t*PI))*(1-t**6)+.003]
    }
    add(coil,scales(cloth.color),sweep(Array.from({length:60},(_,i)=>curve(i/59)),41,182,1,4.9))
    for(let i=1;i<35;i++){
      const [x,y,z,r]=curve(i/36)
      const k=joint(coil,x,y,z),[nx,ny,nz]=curve((i+1)/36)
      k.quaternion.setFromUnitVectors(V(0,0,1),V(nx-x,ny-y,nz-z).normalize())
      if(i%3===0)loop(k,gold,0,0,0,r*.99,.006)
      for(let j=0;j<6;j++){
        const q=j*PI/3+i*.14
        gem(k,i%3?darkGold:iris,r*.967*cos(q),r*.967*sin(q),0,r*.155,1.42)
      }
    }
    for(let j=0;j<10;j++){
      const [x,y,z,r]=curve(j/42)
      oval(coil,gold,x,y,z+.92*r,r*.63,.04,.026,.17)
    }
    animations.push((t,p,a)=>coil.rotation.y=.087*sin(t)+.2*p-.28*a)
  }
  if(is('weaver','mantis','scorpion')){
    const spider=is('weaver'),shell=joint(lower,0,.635,-.15),toe=V()
    const carapace=scales(velvet.color),mantis=is('mantis')
    ball(shell,carapace,0,-.018,-.233,mantis?.301:.442,.401,.58,37)
    ball(shell,silk,0,.03,.096,.31,.324,.292,33)
    for(let i=0;i<5;i++){
      const plate=(u,v)=>{
        const a=(u-.5)*(mantis?3.52:4.31),peak=cos(a*3+PI*i)
        const y=.33-.129*i-.146*v+.019*peak
        const r=(Math.sqrt(max(0,.114-y*y))+.033*(1-v)+.02*cos(a*2))
        return [r*sin(a),y,.089+r*cos(a),u,.93-.39*v]
      }
      add(shell,i%2?lining:guard,grid(52,16,plate))
      for(const v of [.13,.98])trail(shell,v>.8?metal:velvet,t=>plate(t,v).slice(0,3),.0041,67)
      gem(shell,i===2?iris:metal,0,.245-.129*i,plate(.5,.748)[2]+.013,.046,1.56)
    }
    for(const s of sides){
      for(let j=0;j<(spider?4:3);j++){
        const a=s*(.287+.159*j),start=joint(shell,.188*s,-.009,.259-.187*j)
        const dz=(1.33-j)*.361,step=joint(start,a,.43,dz)
        horn(start,cloth,[0,0,0,.083],[a*.48,.263,dz*.45,.067],[a,.43,dz,.048])
        ball(step,metal,0,0,0,.064)
        for(let k=0;k<4;k++){
          const q=k*.117
          horn(step,k%2?guard:cloth,[s*(.052+.214*q),-.081-q,dz*.11,.062],
            [s*(.133+.32*q),-.124-q,dz*.18,.043],[s*(.182+.27*q),-.163-q,dz*.21+.067,.001])
        }
        horn(step,black,[0,0,0,.068],[s*.207,-.5,dz*.16,.062],[s*.218,-.92,dz*.25,.026],[s*.151,-1.046,dz*.29,.001])
        horn(step,light,[s*.041,-.013,.038,.012],[s*.226,-.52,dz*.16+.054,.007],[s*.202,-.913,dz*.26+.03,.001])
        gem(step,iris,0,.011,.06,.046,1.36)
        animations.push((t,p,a,h,d,move,beat,aim,low)=>{
          const stride=(.077*sin(t*2.1+j*2.2)+.246*p-.28*a)*(1-low)
          start.rotation.set(stride,.063*sin(t+j)+a*dz+low*dz*s*.61,s*(.16*low+.091*stride))
          step.rotation.x=-.91*stride
          step.rotation.z=-s*.42*low
          // Fold the segmented shin slightly on the loaded side instead of burying the tip.
          toe.set(s*.151,-1.046,dz*.29).applyQuaternion(step.quaternion).add(step.position).applyQuaternion(start.quaternion)
          step.scale.y=1+min(0,toe.y+shell.position.y+start.position.y-.007)
        })
      }
      for(let i=0;i<3;i++){
        const x=s*(.087+.058*i),z=.46-.027*i
        oval(shell,metal,x,.051,z,.029,.042,.022,-s*.608)
        oval(shell,iris,x,.058,z+.014,.018,.034,.016,-s*.608)
      }
    }
  }
  if(is('lotus','rose')){
    const root=is('rose')
    const blossom=joint(lower,0,.74,0)
    if(root){
      // Two leg-shaped trunks twist into pale roots. Small leaves break up
      // the outer arc, and the layered blossom opens around the waist.
      for(const s of sides){
        const limb=t=>[s*(.085+.082*t+.035*sin(5*t)),.257-.925*t,.068*s+.029*sin(t*6)]
        horn(blossom,darkGold,[...limb(0),.104],[...limb(.24),.094],[...limb(.53),.049],
          [...limb(.729),.057],[...limb(1),.032])
        for(let j=0;j<7;j++){
          const a=tau*j/7
          const rootAt=t=>{
            const [x,y,z]=limb(min(1,1.18*t))
            const k=.104-.068*t+.157*max(0,6*t-5),b=a+3.96*t
            return [x+k*sin(b),y-.061*max(0,6*t-5),z+k*cos(b)]
          }
          const twig=Array.from({length:12},(_,i)=>[...rootAt(i/11),.017-.016*i/11])
          horn(blossom,darkGold,...twig)
          trail(blossom,metal,rootAt,.0025,26)
          if(j%2)flower(blossom,...rootAt(.427+j*.049),.021,satin)
        }
      }
      for(let j=0;j<16;j++){
        const a=.67+(tau-1.34)*j/15
        for(let i=0;i<3;i++){
          const leaf=(u,v)=>{
            const t=(i+v)/3,w=(u-.5)*sin(v*PI)**.67
            const b=a+.45*w+.12*sin(t*6),r=.177+.274*t*t+.022*sin(v*PI)+.032*u
            return [sin(b)*r,.299-.293*i-.431*v+.052*w*w,cos(b)*r-.122*t,u,1-v]
          }
          add(blossom,i===0&&j%4===0?silk:satin,grid(9,17,leaf))
          trail(blossom,ivory,t=>leaf(.08,t),.0014,23)
        }
      }
    }
    for(let i=0;i<19;i++){
      const a=i*tau/19
      const petal=joint(blossom)
      const front=max(0,cos(a))
      petal.rotation.y=a
      const leaf=(u,v)=>{
        const w=sin(v*PI)**.74
        return [(u-.5)*w*(.337-.056*front),.016+.082*w+(.385-.209*front)*v*v-.044*abs(u-.5)+.011*w*cos(21*u),
          .026+(.47-.095*front)*v]
      }
      add(petal,root&&i%3===1?satin:i%2?silk:lining,grid(15,22,leaf))
      for(const u of [.28,.5,.72])trail(petal,u===.5?metal:cloth,t=>leaf(u,t),.0024,21)
      for(const u of [0,1])trail(petal,i%3?metal:ivory,t=>leaf(u,t),.0015,27)
      animations.push((t,p,a,h,d,move,beat,aim,low)=>petal.rotation.x=
        lerp((root?(i%2?1.56:.91):i%2?.65:.08)+.086*sin(t*1.6+i)-.24*p+.57*a,1.12+.32*cos(3*a+i),low))
    }
    if(!root)for(let i=0;i<5;i++)loop(blossom,i%2?light:gold,0,-.69+.094*i,0,.692-.126*i,.008,PI/2)
    animations.push((t,p,a)=>{blossom.rotation.y=.12*sin(t)+a*.82;blossom.position.y=.749+(root?0:.081*sin(t*2)+.11*p)})
  }
  if(is('sand')){
    for(let i=0;i<7;i++){
      const spiral=joint(lower,0,.116)
      const path=t=>{const a=t*7.7+i*.84,r=.088+.23*t+.094*sin(t*PI*2)
        return [sin(a)*r,t,cos(a)*r]}
      add(spiral,i%2?gold:cloth,grid(4,42,(u,v)=>{
        const p=path(v);p[1]+=(u-.5)*.223;return p
      }))
      trail(spiral,light,path,.006)
      animations.push((t,p,a)=>spiral.rotation.y=t*(1.2+i*.12)+p*.68+2.6*a)
    }
  }

  // Signature features stay readable in silhouette, including from the side of the arena.
  if(is('scorpion')){
    const hook=joint(lower,-.03,.56,-.32)
    const path=t=>[-.62*sin(t*2.18),.72-.68*cos(PI*t*1.12),-.14-.66*sin(t*4.14)]
    const tangent=V()
    for(let i=0;i<11;i++){
      const q=i/11,r=.113-.052*q,link=joint(hook,...path(q))
      link.quaternion.setFromUnitVectors(V(0,1,0),tangent.set(...path(q+.04)).sub(link.position).normalize())
      oval(link,i%2?cloth:velvet,0,.059,0,r,.161,r)
      loop(link,gold,0,.11,0,r,.009,PI/2)
      gem(link,iris,0,.081,r,.033,2.21)
    }
    const point=joint(hook,...path(1))
    horn(point,gold,[0,.07,-.06,.071],[0,.04,.14,.13],[0,-.044,.281,.074],[.066,-.286,.352,.002])
    horn(point,iris,[-.029,.082,-.02,.028],[-.055,.028,.176,.058],[-.021,-.11,.284,.012])
    for(const s of sides){
      const claw=joint(torso,s*.226,.745,.11)
      horn(claw,cloth,[0,0,0,.083],[s*.32,.035,.17,.067],[s*.404,.162,.338,.122])
      for(const h of sides)horn(claw,h>0?velvet:gold,[s*.42,.166,.288,.083],[s*.43,h*.129+.17,.44,.073],[s*.372,h*.058+.18,.63,.003])
      animations.push((t,p,a)=>claw.rotation.set(.25*sin(t+s)-.47*p,s*(.42*p-.86*a),s*.17*sin(t)))
    }
    animations.push((t,p,a)=>hook.rotation.set(.061*sin(3*t)-.247*p+1.51*a,.28*sin(t*1.83),-.15*cos(t*2)-.37*a))
  }
  if(is('bee')){
    const cage=joint(torso,0,.91,-.183)
    for(let i=0;i<8;i++){
      const r=.062+.162*sin((i+.5)*PI/8)
      oval(cage,i%2?velvet:gold,0,-.079*i,-.061*i,r,.132,r)
    }
    horn(cage,iris,[0,-.47,-.36,.081],[0,-.61,-.48,.037],[0,-.869,-.597,.001])
    animations.push((t,p,a,h,d,move,beat,aim,low)=>{
      cage.rotation.set(lerp(.141*sin(5*t)-.34*p+1.22*a,1.044,low),.61*sin(1.84*t),-.063*sin(3*t))
    })
  }
  if(is('wolf','cat','kelpie','tiger')){
    const cat=is('cat','tiger'),horse=is('kelpie')
    for(const s of cat&&!is('tiger')?sides:[1]){
      const tail=joint(torso,0,.911,-.122)
      const fur=horse||cat?satin:ivory
      if(horse)for(let i=-7;i<=7;i++)horn(tail,fur,[.009*i,0,0,.031],[i*.01,-.131,-.28,.048],[.17+i*.014,-.557,-.536,.03],[.3+i*.023,-.84,-.424,.002])
      else{
        horn(tail,fur,[0,0,0,.063],[s*.298,-.371,-.36,cat ? .066:.212],[s*.797,-.16,-.312,cat ? .061:.178],
          [s*.883,.31,-.13,cat ? .052:.087],[s*.73,.446,-.116,cat ? .046:.002])
        if(cat){
          if(is('tiger'))for(let i=0;i<4;i++){
            const band=joint(tail,s*.838,-.078+i*.109,-.302+.049*i)
            loop(band,black,0,0,0,.052,.012,PI/2+.38)
          }
          ball(tail,gold,s*.83,.397,-.124,.068)
          gem(tail,iris,s*.752,.426,-.123,.053)
        }else for(let j=0;j<11;j++)horn(tail,satin,[.169,-.31,-.27,.081],[.554,-.25+.112*sin(j),-.28+.154*cos(j),.086],[.86+.055*sin(j),.144+.1*cos(j),-.211,.002])
      }
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        tail.position.y=.911+.074*low
        tail.rotation.set(lerp(.088*sin(t*1.75)+.27*p,horse?1.318:.584,low),
          -.16*s+(.42-.29*low)*sin(1.81*t)+.43*a,s*lerp(.17*sin(t*2.2+s)+.23*p-.23*a-.51*d,.356+.093*sin(t),low))
      })
    }
  }
  if(is('spore')){
    const cap=(u,v)=>{
      const a=tau*u,r=(.24+28.3*v)**.99*(1+.052*sin(7*a)+.033*cos(13*a))
      return [r*sin(a),172.4+18.47*(1-v**2.4)+v*(1.12*sin(6*a)+.49*cos(14*a)),r*.94*cos(a)-.89,u*3,v]
    }
    add(head,lining,grid(110,39,cap,true))
    for(const v of [.86,.975])trail(head,metal,t=>cap(t,v).slice(0,3),.171,139)
    for(let i=0;i<45;i++){
      const a=i*tau/45
      const [x,y,z]=cap(i/45,.992)
      horn(head,i%2?ivory:velvet,[7*sin(a),170,7*cos(a),.72],[18*sin(a),171,17*cos(a),1.09],[x,y,z,.22])
      if(i%2)gem(head,iris,x,y-.48,z,.282,3.1+(i%7)*.35)
      const b=.58+.216*cos(7*a),p=cap(i/45,b)
      ball(head,ivory,p[0],p[1],p[2],.84+.55*sin(i*5),.79,.86)
    }
  }
  if(is('shrine','maid')){
    const maid=is('maid')
    if(maid){
      const frill=(u,v)=>{
        const a=(u-.5)*2.43,r=8.24+3.61*v+.91*(1-cos(21*a))*v
        return [r*sin(a),166.81+r*cos(a),6.94-3.76*v+.958*sin(21*a),u*2,v]
      }
      add(head,ivory,grid(114,14,frill))
      for(const v of [0,.16])trail(head,velvet,t=>frill(t,v).slice(0,3),.25,81)
      for(const s of sides)flower(head,8.94*s,170.5,5.63,1.74,velvet)
      ball(head,satin,0,174,-9,7.2,7.2,7.1)
    }else{
      for(let j=-7;j<=7;j++){
        const a=j*.197
        oval(head,ivory,9*sin(a),169+3.3*cos(a),7.9*cos(a),1.44,.78,1.2,-a)
      }
      gem(head,light,0,172,9,.9,1.91)
      for(const s of sides)flower(head,s*8.7,167,2,2.4,velvet)
    }
  }
  if(is('rider')){
    loop(head,light,0,181.7,0,12,.45,PI/2)
    loop(head,gold,0,182.1,0,12.8,.24,PI/2)
    if(!is('midnight')){
      // Dullahan. Blue spirit threads emerge inside the scalloped gorget.
      neck.position.y+=.135
      hair.scale.set(.991,.273,.99)
      const collar=(u,v)=>{
        const a=tau*u,k=.5+.5*cos(a*12)
        const r=.056+.026*(1-v)**2+.014*v**3+.007*k*v
        return [r*sin(a),.462+(.085+.026*k)*v-.019*cos(a),r*cos(a),u*2,v]
      }
      add(breast,guard,grid(120,17,collar,true))
      for(const v of [.09,.882,1])trail(breast,v===.882?light:metal,t=>collar(t,v),.00184,148)
      for(let j=0;j<12;j++)gem(breast,j%3?metal:iris,...collar(j/12,.73).slice(0,3),.0059,1.9)
      add(breast,black,rings([[.458,.053,.052],[.546,.05,.05],[.552,.003,.003]],36))
      const mist=joint(breast,0,.546,0)
      for(let i=0;i<6;i++){
        const path=t=>{
          const a=t*3.44+i*tau/6,r=.034-.015*t+.008*sin(PI*t+i)
          return [r*sin(a),.098*t,r*cos(a)]
        }
        trail(mist,i%2?iris:light,path,i%2?.00175:.001,24)
        gem(mist,core,...path(.22+.128*i),.00237,2.18)
      }
      loop(mist,light,0,.005,0,.051,.00277,PI/2)
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        neck.position.y=.656+(.008*sin(2.5*t)+.021*p)*(1-low)
        mist.rotation.y=.82*t+1.13*p
      })
    }
  }
  if(is('butterfly','mantis','beetle','bee'))for(const s of sides){
    const antenna=joint(head,s*5,172,-2)
    horn(antenna,black,[0,0,0,.73],[s*3,10,1,.46],[s*9,15,3,.36],[s*12,14,4,.087])
    ball(antenna,iris,s*12,14,4,1.43,1.93,1.41)
    if(is('beetle')){
      const elytra=joint(breast,s*.116,.396,-.193)
      oval(elytra,cloth,s*.423,.111,0,.629,.193,.134,s*.53)
      horn(elytra,gold,[0,0,.044,.019],[s*.46,.169,.143,.015],[s*.92,.42,.04,.003])
      animations.push((t,p,a)=>elytra.rotation.set(.22*cos(3*t),s*.43*cos(3*t),s*(.17+.56*p-.46*a)))
    }
  }
  if(is('coral'))for(const s of sides){
    horn(head,velvet,[s*6,172,0,1.44],[s*12,178,-2,1.05],[s*11,184,-4,.084])
    for(let i=0;i<3;i++){
      const x=s*(14.1+i*1.61),h=177+2.46*i
      horn(head,i===1?gold:velvet,[s*8,172,-1,.68],[s*11,175+1.3*i,-2,.62],[x,h,-3,.49],[x-s*.31,h+2.51,-4,.042])
      ball(head,ivory,x,h+2.26,-4,.305)
    }
    for(let i=0;i<4;i++){
      const fin=(u,v)=>[s*(6.1+v*(9.87+1.29*cos(i))+.41*u),164.5+v*(3.41*i-4.38)+1.83*u*sin(PI*v),
        -1.1-5.91*v+.91*sin(v*PI)*sin(PI*u)]
      add(head,i%2?silk:velvet,grid(6,16,fin))
      trail(head,metal,t=>fin(0,t),.087,17)
      ball(head,ivory,s*(7.33+.81*i),170+.93*i,3.6,.428)
    }
    flower(head,s*8.64,169.3,3.19,1.91,velvet)
  }
  if(is('rose','lotus','dancer','bone')){
    for(let j=-4;j<=4;j++){
      const a=j*.294
      const full=is('rose'),w=full?1.55:1
      flower(head,9.73*sin(a),(full?175.82:173.91)+1.26*cos(3*a),9.26*cos(a),
        w*(j%2?1.74:2.25),is('bone')?ivory:full?satin:velvet)
    }
  }
  if(is('rose'))for(const s of sides){
    for(let j=0;j<6;j++){
      const a=j*.94-.67
      const edge=(u,v)=>{
        const w=.051*(u-.5)*sin(v*PI)**.804
        return [s*(.081+.168*v+w),.388+.063*cos(v*2.6+a)-.034*v,.056*sin(a)+.089*v*sin(a)+w*cos(a)]
      }
      add(breast,j%2?satin:silk,grid(9,15,edge))
      trail(breast,j%2?ivory:metal,t=>edge(.5,t),.00148,22)
    }
    flower(breast,.161*s,.41,.078,.055,satin)
    flower(breast,.204*s,.387,.059,.035,ivory)
  }
  if(is('ash'))for(const s of sides){
    const smoke=joint(breast,s*.14,.397,-.097)
    for(let j=0;j<7;j++){
      const x=s*(.203+.044*j),y=.45-.086*j
      horn(smoke,j%2?velvet:black,[0,0,0,.063],[x*.6,y*.43,-.139,.067],[x,y,-.216,.003])
      gem(smoke,j%2?gold:iris,x,y+.041,-.216,.014,2.34)
    }
    animations.push((t,p,a)=>smoke.rotation.set(.25*sin(2*t)+.64*p,-s*(.13*sin(t)+.44*p-.49*a),s*.41*a))
  }
  if(is('gorgon'))for(const s of sides)for(let i=0;i<5;i++){
    const snake=joint(head,s*5,170,-6)
    const x=s*(13.5+i*3.52),y=18-i*7.76
    horn(snake,cloth,[0,0,0,2.16],[x*.38,y+5,1,2.09],[x,y,2,1.37],[x*.83,y-.34,5,1.04])
    ball(snake,cloth,x*.83,y,6,1.93,1.37,2.61)
    for(const d of sides)ball(snake,core,x*.83+d*.92,y+.473,7.87,.295)
    animations.push((t,p,a)=>snake.rotation.set(.33*sin(t*3+i)+.64*a,.37*cos(2*t+i)+s*(.27*p-.6*a),.18*sin(1.75*t+i)))
  }
  if(is('dream','oracle','volt','seal')||has('halo')||trial>=0){
    const halo=joint(torso,0,1.49,-.333)
    const r=design.slot===10||!design.motifs&&design.slot===3?.568:.397
    const arcane=is('oracle')
    arc(halo,metal,0,0,0,r,.11,6.14,.0048)
    arc(halo,arcane?iris:metal,0,0,-.005,r-.022,.39,5.64,.002)
    if(arcane){
      for(const s of sides)arc(halo,metal,0,0,0,r+.042,s*PI*.483-1.338,s*PI*.483+1.338,.0023)
      for(let j=0;j<36;j++)ball(halo,j%3?metal:light,(r-.036)*sin(j*tau/36),(r-.036)*cos(j*tau/36),0,.0034)
    }
    for(let i=0;i<12;i++){
      const a=i*tau/12
      const k=i%3?.011:.016
      add(halo,i%3?iris:metal,new T.OctahedronGeometry(k).scale(1,2.13,1).rotateZ(-a).translate(r*sin(a),r*cos(a),0))
      if(arcane&&!(i%3))for(const side of sides)trail(halo,metal,t=>{
        const x=.036*side*sin(PI*t)**2,y=r+.126*t-.043
        return [x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),.008]
      },.0022,17)
      if(is('dream','seal')&&i%3===0){
        const chip=joint(halo,.559*sin(a),.559*cos(a),0)
        if(is('seal'))crown(chip,0,0,0,.103)
        else for(const s of sides)horn(chip,iris,[0,0,0,.007],[0,s*.087,0,.048],[0,s*.11,0,.05])
      }
    }
    if(trial>=0)for(let i=0;i<=trial;i++){
      const a=joint(halo,0,0,-.1*i)
      arc(a,light,0,0,0,.66+.085*i,.25,5.4,.008)
      a.rotation.z=i*2.1
      gem(a,core,.66+.085*i,0,0,.041,2)
    }
    animations.push((t,p,a,h,d,move,beat,aim,low)=>{halo.position.y=1.49+.172*low;halo.rotation.z=.16*t+.5*p-1.26*a;halo.scale.setScalar(1+.18*p-.1*a)})
  }

  // Place both hands on the moving grip. Solve the two rigid arm segments from each
  // shoulder to the grip with an outward elbow pole, in chest-local coordinates.
  const down=V(0,-1,0),up=V(0,1,0),delta=V(),pole=V(),bend=V(),axis=V(),target=V(),rotation=new T.Quaternion()
  function reach({s,arm,elbow,palm},goal){
    delta.subVectors(goal,arm.position)
    const r=min(.585,max(.034,delta.length())),u=elbow.position.length(),v=.307
    delta.normalize()
    elbowPole(pole,s,delta).normalize()
    const forward=(r*r+u*u-v*v)/(2*r)
    bend.copy(delta).multiplyScalar(forward).addScaledVector(pole,Math.sqrt(max(0,u*u-forward*forward)))
    axis.copy(elbow.position).normalize()
    arm.quaternion.setFromUnitVectors(axis,bend.normalize())
    axis.copy(delta).multiplyScalar(r).addScaledVector(bend,-u).normalize()
    elbow.quaternion.copy(arm.quaternion).invert().multiply(rotation.setFromUnitVectors(down,axis))
    palm.rotation.set(0,0,0)
  }
  const paired=is('tiger','bee','shears','wolf','harpy','mantis','dancer','butterfly','oracle','sand','beetle')
  const two=is('ember','bull','gear','grove','drake','tide','frost','axe','glaive','scorpion','knight','rider','bone','dream','cat','maid','china','imp','kelpie','python','coral','rose','volt','horologe','oni','ash')
  const staff=is('bull','gear','grove','tide','axe','glaive','scorpion','shrine','bishop','spore','rose','python','coral','volt','imp','horologe','oni','maid','bone','ash','dream')
  const blade=is('ember','frost','raven','drake','fencer','queen','cat','rider','knight','china')
  const polearm=joint(breast)
  const crescent=(o,r,m=gold)=>{
    for(const s of sides){
      horn(o,m,[0,0,0,.035],[s*.082*r,.036*r,0,.054*r],[s*.221*r,.083*r,0,.023],[s*.292*r,.251*r,0,.001])
      horn(o,light,[0,.038*r,.012,.011],[s*.124*r,.089*r,.012,.008],[s*.263*r,.2*r,0,.001])
    }
    gem(o,iris,0,.052*r,0,.048*r,1.76)
  }
  if(blade||staff){
    const r=heavy ? .024:.016
    const bottom=blade?-.246:is('maid')?-.924:-.827
    const top=blade ? .197:.753
    rod(polearm,black,r,[0,bottom,0],[0,top,0])
    for(const y of [bottom,bottom+.059,-.197,.18,top-.046,top])loop(polearm,gold,0,y,0,r*1.25,.006,PI/2)
    for(const d of sides)rod(polearm,gold,.003,[d*r,bottom,0],[d*r,top,0])
    gem(polearm,gold,0,bottom,0,r*1.58,1.6)
    if(blade){
      const w=is('rider')?.042:heavy?.077:is('queen','fencer')?.023:.043
      const spine=is('cat','raven','frost') ? .109:is('drake')?-.054:0
      const path=t=>[spine*t*t,top+1.018*t,0]
      for(const s of sides){
        add(polearm,s<0?ivory:cloth,grid(2,22,(u,v)=>{
          const [x,y]=path(v)
          return [x+s*u*w*(1-v**6),y,.021*(1-u)*(1-v**9)]
        }))
        horn(polearm,gold,[0,top,0,.028],[s*.114,top+.035,0,.024],[s*.231,top+.116,0,.003])
      }
      trail(polearm,light,t=>[path(t)[0],path(t)[1],.024],.007)
      gem(polearm,iris,0,top,.031,.039,1.47)
      if(is('queen')){
        loop(polearm,gold,.066,.07,0,.083,.0064)
        flower(polearm,0,.211,.052,.051,cloth)
      }
      if(is('china'))for(let i=0;i<5;i++)flower(polearm,0,.284+i*.119,.023,.031,velvet)
    }else if(is('ash','bone','dream')){
      for(const s of is('dream')?sides:[1]){
        const end=joint(polearm,0,s*.7,0)
        end.rotation.z=s===1?0:PI
        horn(end,ivory,[-.094,.009,0,.042],[.129,.063,0,.084],[.47,.009,0,.058],[.766,-.266,0,.001])
        horn(end,darkGold,[-.147,.036,0,.019],[.125,.135,0,.031],[.537,.026,0,.024],[.762,-.265,0,.001])
        horn(end,light,[.059,-.012,0,.013],[.25,-.027,0,.012],[.48,-.058,0,.009],[.764,-.262,0,.001])
        crown(end,0,.05,0,.099)
        gem(end,iris,0,.05,.03,.054,1.18)
      }
    }else if(is('maid')){
      add(polearm,darkGold,rings([[-1.076,.201,.138],[-.841,.123,.106],[-.599,.047,.046]],32))
      for(let i=0;i<29;i++){
        const a=i*tau/29
        horn(polearm,i%2?gold:darkGold,[.039*sin(a),-.621,.039*cos(a),.009],[.142*sin(a),-.94,.112*cos(a),.014],
          [.261*sin(a),-1.1+.06*cos(3*a),.16*cos(a),.003])
      }
      for(const y of [-.634,-.688])loop(polearm,velvet,0,y,0,.084,.016,PI/2)
      flower(polearm,0,-.67,.076,.053,ivory)
    }else if(is('bull','grove','axe','glaive','scorpion')){
      const tip=joint(polearm,0,.694,0)
      for(const s of is('axe','bull')?sides:[-1]){
        const edge=(u,v)=>{
          const c=v*PI
          return [s*(.028+.144*sin(c)+u*(.221-.093*sin(c))),(.5-v)*.58+.062*u-.088*cos(2*c),.044*sin(u*PI)]
        }
        add(tip,cloth,grid(16,33,edge))
        for(const i of [0,.84,1])trail(tip,i===1?ivory:gold,t=>edge(i,t),.008)
      }
      gem(tip,iris,0,.241,0,.063,4.18)
    }else if(is('garnet','foundry')){
      const block=joint(polearm,0,.672,0)
      for(const s of sides){
        box(block,cloth,s*.151,0,0,.281,.299,.234)
        for(const r of [.067,.211,.28])box(block,gold,s*r,0,0,.026,.321,.254)
        gem(block,iris,s*.276,0,0,.089,1.51)
        gem(block,darkGold,s*.148,0,.127,.074,1.41)
      }
      crown(block,0,0,.124,.125)
      gem(block,iris,0,0,.148,.073,1.4)
    }else if(is('oni')){
      add(polearm,velvet,rings([[.256,.026,.026],[.37,.107,.107],[.866,.119,.119],[.92,.042,.042]],24))
      for(let j=0;j<6;j++){
        loop(polearm,gold,0,.372+.094*j,0,.116,.009,PI/2)
        for(let i=0;i<6;i++){
          const a=i*PI/3+j*.36
          horn(polearm,j%2?gold:iris,[.091*sin(a),.407+j*.091,.091*cos(a),.046],[.181*sin(a),.446+j*.091,.181*cos(a),.001])
        }
      }
    }else if(is('shrine')){
      for(const s of sides)for(let j=0;j<2;j++){
        const paper=joint(polearm,0,.69,0)
        for(let i=0;i<5;i++)box(paper,i===1?velvet:ivory,s*(.044+.033*((i+1)%2)),-.069*i,.029*j,.113,.046,.005,s*(i%2 ? .64:-.64))
        animations.push((t,p,a)=>paper.rotation.z=s*(j*.37+.146*sin(3*t+j)+.55*a))
      }
      const bow=joint(arms[0].palm,0,-.066,0)
      for(const s of sides)horn(bow,darkGold,[0,0,0,.016],[s*.322,.119,0,.019],[s*.665,-.009,0,.006])
      rod(bow,light,.002,[-.665,-.009,0],[0,-.033,0],[.665,-.009,0])
    }else if(is('gear','tide','imp','coral','volt','horologe')){
      const fork=joint(polearm,0,.724,0)
      crescent(fork,is('horologe')?1.04:.71)
      gem(fork,ivory,0,.092,0,.061,4.91)
      gem(fork,light,0,.131,.052,.019,8.1)
      if(is('horologe','gear'))crown(fork,0,.074,0,.188)
      if(is('volt'))for(const s of sides)rod(fork,light,.012,[0,0,0],[s*.139,.22,0],[s*.084,.18,0],[s*.161,.354,0])
    }else if(is('rose','spore')){
      flower(polearm,0,.736,0,.139,satin)
      if(is('rose'))for(const side of sides){
        const vine=t=>[side*.057*sin(t*15),-.792+t*1.539,.061*cos(t*15)]
        trail(polearm,silk,vine,.013,64)
        for(let j=0;j<6;j++){
          const [x,y,z]=vine(.12+.143*j)
          horn(polearm,silk,[x,y,z,.003],[x+side*.05,y+.027,z,.025],[x+side*.082,y+.083,z,.001])
          if(j%2)flower(polearm,x,y,z+.036,.032,satin)
        }
      }
      for(const s of sides)horn(polearm,cloth,[0,.372,0,.007],[s*.101,.471,0,.045],[s*.136,.567,0,.001])
    }else{
      crown(polearm,0,.739,0,.163)
      for(const s of sides)arc(polearm,iris,s*.097,.74,0,.123,-1.5,2.19)
      gem(polearm,iris,0,.735,0,.083,1.47)
      gem(polearm,core,0,.761,.079,.022,2.71)
    }
  }

  for(const {s,palm} of arms){
    if(!paired&&s===-1&&!is('weaver'))continue
    const grip=joint(palm,0,-.067,0)
    if(has('fan')||has('fox'))continue
    if(is('tiger','shears','bee')){
      const seam=is('shears')
      if(seam)loop(grip,gold,s*.033,-.012,0,.083,.018)
      const length=seam?.766:is('bee')?.371:.56
      const cutting=(t,u)=>[s*(.047*u+.18*t*t)*(seam?-1:1),.089-.122*t+.027*u,length*t]
      for(const h of sides)add(grip,h===1?ivory:cloth,grid(6,27,(u,v)=>{const p=cutting(v,u*(1-v**3));p[1]+=.016*h*(1-u);return p}))
      trail(grip,light,t=>cutting(t,0),.006)
      gem(grip,iris,0,.068,.068,.039,1.64)
      if(seam)animations.push((t,p,a,h,d,move,beat,aim,low)=>grip.rotation.set(-.63*low,s*(.34+.38*p-.91*a),0))
    }else if(is('mantis')){
      horn(grip,cloth,[0,0,0,.067],[s*.141,-.156,.141,.103],[s*.251,.103,.357,.081],[s*.163,.275,.58,.001])
      horn(grip,ivory,[s*.06,-.094,0,.022],[s*.143,-.07,.207,.05],[s*.16,.052,.359,.022],[s*.163,.275,.58,.001])
      for(let j=0;j<6;j++)horn(grip,gold,[s*.172,-.068+.025*j,.173+j*.045,.022],[s*.108,.007+.022*j,.222+j*.045,.001])
    }else if(is('wolf','harpy')){
      for(let i=-1;i<=1;i++){
        horn(grip,ivory,[i*.024,0,0,.016],[i*.038,-.09,.046,.024],[i*.075,-.161,.141,.018],[i*.1,-.214,.238,.001])
        gem(grip,gold,i*.035,-.065,.057,.014)
      }
    }else if(is('beetle')){
      ball(grip,cloth,0,-.175,0,.132,.141,.134)
      for(let i=0;i<7;i++)gem(grip,gold,.122*sin(i*tau/7),-.175,.122*cos(i*tau/7),.038,1.3)
      rod(grip,gold,.018,[0,0,0],[0,-.182,0])
    }else if(is('dancer','butterfly')){
      if(is('dancer')){
        const ring=(u,v)=>{
          const a=tau*v,r=.139+.027*u+.015*cos(3*a)*u
          return [s*(.145+r*sin(a)),r*cos(a),.009*sin(PI*u),u,v]
        }
        add(grip,metal,grid(6,64,ring))
        for(let j=0;j<7;j++)gem(grip,j%2?iris:velvet,...ring(.54,j/7).slice(0,3),.011,1.4)
      }else crescent(grip,.81)
      grip.rotation.x=-1.04
      const sash=joint(grip,0,.017,-.036)
      const curve=(u,v)=>{
        const w=(u-.5)*(.037+.12*sin(PI*v)**.65)
        return [s*(.034+v*.76+.301*sin(6*v)+w*sin(v*8)),
          .248*sin(v*7)-v*.42+w*cos(v*8),.373*sin(v*6)+w*sin(v*10)-.49*v,u,.97-v*.94]
      }
      add(sash,s===-1?silk:lining,grid(9,54,curve))
      for(const u of [0,1])trail(sash,metal,t=>curve(u,t),.00255,57)
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        sash.rotation.y=s*(.31*sin(t*2)+.33*p-.77*a)
        sash.scale.setScalar(1-.54*sin(PI*low))
      })
    }else if(is('weaver')){
      if(s===1){
        for(const j of sides)horn(grip,velvet,[0,0,0,.021],[j*.311,.079,0,.03],[j*.596,-.017,0,.01])
        rod(grip,iris,.004,[-.596,-.017,0],[0,-.147,0],[.596,-.017,0])
        for(let j=0;j<4;j++)arc(grip,light,0,.012,0,.081+.038*j,0,PI)
      }
    }else if(!staff&&!blade){
      const orbit=joint(grip,0,-.239,0)
      const r=is('gorgon') ? .249:.164
      crown(orbit,0,0,0,r)
      if(is('gorgon'))ball(orbit,cloth,0,0,0,r,r,.046)
      if(is('lotus'))flower(orbit,0,0,.018,.13,velvet)
      gem(orbit,iris,0,0,.072,.051,1.72)
      if(is('seal','sand','oracle'))for(let j=0;j<5;j++){
        const chip=joint(orbit)
        chip.rotation.z=tau*j/5
        if(is('seal')){
          box(chip,ivory,0,.217,0,.041,.132,.006)
          for(let j=-2;j<=2;j++)box(chip,velvet,0,.217+.019*j,.004,.021,.006,.003,sin(j*2)*.68)
        }
        else gem(chip,light,0,.216,0,.022,2.1)
      }
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        orbit.rotation.set(1.3+sin(t)*.46,t*.91+a*1.49,-s*t*1.4)
        orbit.scale.setScalar(1+.46*p-.25*a)
        if(is('gorgon')){
          orbit.position.y=-.239+.236*low
          orbit.scale.multiplyScalar(1-.37*low)
        }
      })
    }
  }
  if(is('kelpie')){
    const chain=joint(polearm)
    for(let i=0;i<26;i++){
      const y=i*.055-.611
      loop(chain,i%3?gold:iris,.19*y*y,y,.045*sin(i*.47),.034,.006,0,i%2?1.57:0)
    }
    const end=joint(chain,.122,.792,0)
    crescent(end,.83)
  }
  if(is('shrine','bishop','seal','oracle','sand','weaver','spore','python','gorgon','volt','horologe','dream')){
    // A suspended casting circle opens during the tell and closes on release.
    const seal=joint(torso,0,1.13,.676)
    loop(seal,light,0,0,0,.52,.005)
    for(let j=0;j<6;j++){
      const a=tau*j/6
      rod(seal,iris,.004,[.52*sin(a),.52*cos(a),0],[.52*sin(a+tau/3),.52*cos(a+tau/3),0])
      gem(seal,core,.52*sin(a),.52*cos(a),0,.027,1.66)
    }
    animations.push((t,p,a)=>{seal.scale.setScalar(max(.001,p*(1-a*.84)));seal.rotation.z=t+1.49*a})
  }

  const held=blade||staff||is('kelpie')
  if(held)polearm.name='prop'
  const swing=V()
  animations.push((t,p,a,h,d,move,beat,aim)=>{
    const follow=move.endsWith('_pursuit'),release=move.includes('_burst')||move.includes('_limit')||move.startsWith('phase_')
    const off=(follow?-1:1)*cos(beat*PI),breath=sin(1.7*t+design.slot*.77)
    const recoil=sin(beat*PI)**2
    a*=1-recoil*(ranged ? .55:.34)
    p+=recoil*.27
    const side=heavy ? .92:is('cat','dancer','ash','maid','tiger','shears','fox')?1.21:.64
    const cut=off*(p*.8-a)*side
    const thrust=is('tide','gear','raven','frost','fencer','glaive','scorpion','imp','coral','queen','volt','horologe','rider')
    const overhead=is('bull','ember','grove','axe','oni','knight','bone','dream','ash')
    const change=move.endsWith('_skill') ? .44:release?.28:0
    const y=(is('china','tide','bull')?.022:two ? .061:.105)+.045*sin(design.slot*3.8+design.zone)
    breast.rotation.y=-.117+.137*sin(design.zone+design.slot)+.085*breath+cut*(ranged ? .46:.99)
    breast.rotation.x=.05*breath-.17*p+(heavy ? .39:.219)*a-.193*h+.61*d
    breast.rotation.z=.031*breath-.13*cut+.086*h
    neck.rotation.y=-breast.rotation.y*.64
    const rest=(1-p)*(1-a)*(1-h)*(1-d)
    if(flying)breast.rotation.x+=.118*a
    if(is('dancer','queen','bishop','oracle')){
      const sign=is('dancer','bishop')?1:-1
      breast.rotation.z+=rest*sign*(.049+.053*sin(t*1.27))
      neck.rotation.z+=rest*sign*(-.106+.047*sin(t*1.28))
      neck.rotation.y+=rest*(sign*.161+.126*cos(t*1.45))
    }
    if(is('horologe'))breast.rotation.x+=.167*rest
    const giant=torso.parent.scale.y>1.5
    const tilt=is('garnet','foundry','bull','grove','axe','glaive','scorpion')?.093:two&&is('horologe','rose','volt','python','imp') ? .058:two?0:.327
    const handY=y+.024*breath+.17*p+(overhead ? .088:.154)*a+.1*change
    polearm.position.set(tilt+cut*.112,handY,.325+.151*a-.023*p)
    const x=is('horologe','coral')?3.92:giant&&is('queen')?2.41:is('bishop')?.23:is('china','frost','gear')?1.31:is('shrine')?.64:is('tide','grove','bull')?1.92:is('ember','drake')?.797:is('axe','glaive','scorpion','garnet','foundry')?1.82:is('ash','maid','kelpie')?1.22:is('cat')?-.94:is('horologe','rose','volt','python','imp') ? .982:overhead ? .73:is('rider') ? .126:.4
    const flipped=is('rider')?-1:1
    const forward=thrust ? 1.48:1
    const lateral=thrust ? 0:off*(overhead ? .24:.49)
    swing.set((1-a)*(x+cut*.59+.5*change)+a*(lateral-forward*sin(breast.rotation.y)),
      (.86-change+.63*p)*(1-a)*flipped+(heavy ? .087:.149)*a,
      (.046-.24*p)*(1-a)+a*forward*cos(breast.rotation.y)).normalize()
    if(aim&&a&&(blade||staff)){
      target.copy(aim);target.y+=1.06
      breast.worldToLocal(target).sub(polearm.position)
      swing.lerp(target.normalize(),a).normalize()
    }
    // Constrain the grip itself before bending either arm, keeping both hands in contact.
    if(held)for(let i=0;i<2;i++)for(const {s,arm} of arms)if(two||s===1){
      target.copy(polearm.position).addScaledVector(swing,two ? .131*s:0).sub(arm.position)
      const r=target.length()
      if(r>.57)polearm.position.addScaledVector(target,.57/r-1)
    }
    polearm.quaternion.setFromUnitVectors(up,swing)
    for(const arm of arms){
      const {s}=arm
      if((two||s===1)&&held){
        target.copy(polearm.position).addScaledVector(swing,two ? .131*s:0)
      }else{
        const cast=ranged
        const extent=is('gorgon','lotus','shrine','seal')||giant&&is('oracle') ? .541:paired ? .467:.412
        const high=is('gorgon') ? .065:is('lotus','seal')||giant&&is('oracle')?.137:cast ? .26:.064
        const phase=paired?s*off:1
        const draw=is('weaver')&&s<0
        target.set(s*(extent+.052*breath+.16*p-(cast ? .12:.346)*a),
          high+.052*sin(2*t+s)+p*.169+.138*a+.048*phase+(release ? .136:0)*p,
          .188+(.285+.092*phase)*a-.16*p+(draw ? .118:0))
        if(is('dancer')){
          const arc=sin(t*1.13+.39)*s
          target.y+=rest*(.243+.286*arc)
          target.z+=rest*.202*arc
        }else if(is('oracle')){
          target.y+=rest*(s<0?.197+.099*breath:-.077)
          target.z+=rest*(s<0?.216:-.17)
        }else if(is('bishop','queen')){
          target.x+=rest*(is('queen')?-.133:.094)
          target.y+=rest*(is('queen')?.099:-.17)
          target.z+=rest*(.088+.087*breath)
        }
      }
      reach(arm,target)
    }
    hair.rotation.z=.047*sin(2*t)+.109*cut
  })
  const orbit=is('rose','spore','lotus','butterfly','oracle')?1:is('horologe','sand','weaver','python')?-1:0
  const lift=is('volt','seal','weaver')?0:is('kelpie','python')?-.48:is('lotus','rose','oracle','spore')?1.16:.53
  const prop=held?{polearm,reach,two,heel:blade?.269:is('maid')?1.16:is('kelpie')?.63:.861}:null
  return {ranged,flying,heavy,key:design.key,orbit,arc:lift,prop}
}
