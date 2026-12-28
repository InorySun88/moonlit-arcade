import {elbowPole} from './footwork.js'
import * as T from './vendor/three.js'
import {V,PI,tau,cos,sin,abs,max,min,grid,ellipsoid,rings,lerp} from './geometry.js'

// Local head coordinates are centimetres. Everything below the collar is modelled in metres.
export function regalia({design,styleOnly,trial,arms,breast,head,hair,neck,torso,lower,landing,animations,cloth,velvet,satin,ivory,black,gold,darkGold,light,iris,core,
  is,has,add,ball,gem,horn,loop,rod,trail,joint,lining,silk,metal,guard,scales,sweep,crimson}){
  const sides=[-1,1]
  const ranged=is('raven','fox','moth','mermaid','tide','shrine','bishop','gorgon','seal','oracle','lotus','python','spore','sand','weaver','rose','volt','horologe','butterfly','kelpie')
  const flying=has('wings')||is('harpy','imp','butterfly','horologe','beetle','ash','oracle','volt')
  const heavy=is('scorpion','axe','knight','rider','oni','beetle','mantis','coral','bull','ember')
  const orbit=is('rose','spore','lotus','butterfly','oracle')?1:is('horologe','sand','weaver','python')?-1:0
  const lift=is('volt','seal','weaver')?0:is('kelpie','python')?-.48:is('lotus','rose','oracle','spore')?1.16:.53
  if(styleOnly)return {ranged,flying,heavy,key:design.key,orbit,arc:lift}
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
      cape.rotation.set(lerp(.15*sin(t)+.54*a-.14*p,-.06,low),
        (.192-.138*low)*cos(1.4*t)-.45*a+.25*low,(.1-.082*low)*sin(t*2))
      // Let it settle down her back instead of standing out behind her.
      cape.scale.set(1-.34*low,1-.53*low-.072*sin(PI*low),1-.62*low)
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
  if(is('weaver','pincer','scorpion')){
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
        gem(step,guard,0,0,0,.063,1.67)
        loop(step,metal,0,0,0,.051,.0054,PI/2)
        for(let k=0;k<4;k++){
          const q=k*.117
          horn(step,k%2?guard:cloth,[s*(.052+.214*q),-.081-q,dz*.11,.062],
            [s*(.133+.32*q),-.124-q,dz*.18,.043],[s*(.182+.27*q),-.163-q,dz*.21+.067,.001])
        }
        horn(step,black,[0,0,0,.068],[s*.207,-.5,dz*.16,.062],[s*.218,-.92,dz*.25,.026],[s*.151,-1.046,dz*.29,.001])
        horn(step,light,[s*.041,-.013,.038,.012],[s*.226,-.52,dz*.16+.054,.007],[s*.202,-.913,dz*.26+.03,.001])
        gem(step,metal,0,.011,.058,.032,1.84)
        gem(step,iris,0,.011,.075,.019,1.87)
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
      add(spiral,i%3?lining:metal,grid(7,47,(u,v)=>{
        const [x,y,z]=path(v)
        return [x+(u-.5)*.104*sin(10*v+i),y+(u-.5)*(.111+.096*sin(PI*v)),z+.018*sin(u*PI),u,v]
      }))
      trail(spiral,i%2?gold:iris,path,.0023,39)
      for(let j=0;j<26;j++){
        const [x,y,z]=path(j/26)
        gem(spiral,j%3?gold:light,x+.056*sin(9*j),y+.081*sin(j*3.22),z+.096*cos(j),.0037+.002*sin(j),1.67)
      }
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
      if(!is('minuet')){
        for(const s of sides){
          loop(head,metal,s*3.09,162.01,7.83,2.33,.091,0,s*.142)
          rod(head,gold,.095,[s*5.41,162.41,7.51],[s*6.58,162.94,3.27],[s*7.03,162,0])
          gem(head,iris,s*5.36,162.33,7.43,.199)
        }
        trail(head,metal,t=>[(t-.5)*1.61,162.32+.28*sin(t*PI),8.117],.082,14)
      }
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
      const elytra=joint(breast,s*.116,.247,-.193)
      const shell=(u,v)=>{
        const w=(u-.5)*.343*sin(PI*v)**.62
        return [s*(.481*v+.172*sin(v*PI)+w),-.773*v+.217*w,-.146*v+.114*sin(u*PI)*sin(v*PI),u,v]
      }
      add(elytra,silk,grid(31,26,shell))
      for(const u of [0,.44,.5,1])trail(elytra,metal,t=>shell(u,t),.00236,33)
      for(let j=1;j<6;j++)gem(elytra,j%2?iris:metal,...shell(.5,j*.154).slice(0,3),.011,1.98)
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        elytra.rotation.set(.22*cos(3*t)+.52*a,s*.43*cos(3*t),s*(.17+.56*p-.46*a))
        elytra.scale.y=1-.57*low
      })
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
    const smoke=joint(breast,s*.139,.384,-.112)
    for(let j=0;j<4;j++){
      const veil=(u,v)=>{
        const width=(u-.5)*(.111+.077*v)*sin(.01+PI*v*.981)**.762
        return [s*(.071*j+.105*sin(6*v+j)+.192*v+width),
          .061*j-(.72+.146*sin(j*1.717))*v+width*.43,
          -.493*v+.113*sin(v*8+j)+.024*cos(PI*u*4),u,v]
      }
      add(smoke,j%2?lining:silk,grid(12,34,veil))
      trail(smoke,j%2?metal:velvet,t=>veil(1,t),.0018,42)
      for(let k=1;k<=4;k++){
        const [x,y,z]=veil(.82,.195*k)
        gem(smoke,j%3?metal:iris,x+.04*s,y,z+.027,.0057,2.73)
      }
    }
    animations.push((t,p,a,h,d,move,beat,aim,low)=>{
      smoke.rotation.set(.25*sin(2*t)+.64*a,.37*cos(1.77*t+s)+s*(.27*p-.42*a),s*(.27+.74*p+.94*a))
      smoke.scale.y=1-.63*low
    })
  }
  if(is('solar','horizon','edict','umbra')){
    const r=is('solar')?15.4:17.8
    for(const v of [r,r+1.62])arc(head,metal,0,163,-5,v,-.39,PI+.43,.183)
    for(let i=-8;i<=8;i++){
      const a=i*.212,k=r+(i%2?2.84:5.96)
      const inset=is('solar')&&i%2===0?light:metal
      horn(head,inset,[r*sin(a),163+r*cos(a),-5,.231],[(r+.97)*sin(a),163+(r+.97)*cos(a),-5,.609],[k*sin(a),163+k*cos(a),-5,.031])
      if(!(i%3))gem(head,iris,r*sin(a),163+r*cos(a),-4,.518,1.5)
    }
    if(is('horizon','umbra')){
      const veil=joint(head,0,170,-12)
      for(const s of sides){
        const shade=(u,v)=>{
          const a=.47+u*1.78,w=10+v*24+1.6*sin(u*24+4*v)
          return [s*w*sin(a),4*cos(a)-(57+5*cos(19*a))*v,-w*cos(a)-5-22*v,u,v]
        }
        add(veil,lining,grid(39,27,shade))
        for(const u of [0,1])trail(veil,metal,t=>shade(u,t),.12,28)
      }
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        veil.rotation.set(.218+.091*cos(1.62*t)+.59*a,.152*sin(1.6*t),-.083*p+.091*cos(t))
        veil.scale.y=1-.51*low
      })
    }
  }
  if(is('gorgon')){
    const sun=is('aegis'),mercy=is('amnesty')
    for(const s of sides){
      // The temple combs coil around the hair, leaving the eyes and lips clear.
      for(let i=0;i<(sun||mercy?1:3);i++){
        const snake=joint(head,s*5,170,-4)
        const x=s*(3.67+i*3.96),y=7.14-i*4.69,k=sun?.61:mercy?.83:1
        const m=sun?gold:satin
        snake.scale.setScalar(k)
        horn(snake,m,[0,-4,0,1.36],[s*(8+i*2),y-9,-3,1.34],[x+s*5,y+1.6,0,1.02],[x,y+1,4,.92],[x+s*.45,y+3.24,6,.62])
        horn(snake,gold,[s*3.15,-3,.06,.12],[s*(7+i*2),y-9,-2,.11],[x+s*4.41,y+1.6,.7,.108],[x-s*.55,y+1,4,.06])
        oval(snake,m,x+s*.45,y+3.92,6.26,1.14,1.41,1.28,-s*.3)
        loop(snake,metal,x+s*.4,y+2.92,6,.92,.159,PI/2)
        for(const d of sides)ball(snake,sun?black:core,x+s*.63+d*.598,y+4.17,7.22,.16,.19,.11,8)
        if(!sun)animations.push((t,p,a)=>snake.rotation.set(.127*sin(t*3+i)+.37*a,.22*cos(2*t+i)+s*(.21*p-.31*a),.108*sin(1.75*t+i)))
      }
      if(mercy){
        for(let j=0;j<3;j++)flower(head,s*(6.17+j*1.91),172.57-2.6*j,6-j,1.64+.67*(j%2),ivory)
        const curve=t=>[s*(.11+.167*sin(PI*t)+.018*sin(t*4*PI)),.751-.383*t,-.154+.04*cos(5*t)]
        trail(breast,ivory,curve,.0066,44)
        for(let k=1;k<9;k++)gem(breast,gold,...curve(k/9),.0081,1.8)
        flower(breast,...curve(1),.027,ivory)
      }
    }
    if(sun){
      for(let i=-10;i<=10;i++){
        const a=i*.162,r=16.1+(i%2?0:3.39)
        horn(head,metal,[10*sin(a),164+10*cos(a),-5,.38],[13*sin(a),164+13*cos(a),-5,.713],[r*sin(a),164+r*cos(a),-4,.014])
      }
      for(const r of [11.5,12.4])loop(head,gold,0,164,-5,r,.183)
    }else{
      for(const s of sides)trail(head,metal,t=>[s*9*t,168.24+4.51*sin(t*2.85),10.19-5*t*t],.112)
      gem(head,iris,0,168.23,10.68,.75,1.73)
    }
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
  function dial(parent,x,y,z,r){
    const face=joint(parent,x,y,z)
    face.scale.setScalar(r)
    for(const w of [.79,.94,1])loop(face,gold,0,0,0,w,.012)
    for(let i=0;i<60;i++){
      const a=tau*i/60
      const w=i%5?.018:.073
      box(face,i%5?metal:ivory,.872*sin(a),.872*cos(a),0,.021,w*2,.014,-a)
      if(i%5===0)gem(face,iris,sin(a),cos(a),0,.026,1.32)
    }
    for(const k of [0,1]){
      const hand=joint(face,0,0,.03+k*.06)
      const end=k?.92:.688
      horn(hand,gold,[0,-.187,0,.016],[0,.082,0,.049],[0,end*.84,0,.026],[0,end,0,.001])
      gem(hand,iris,0,end*.71,0,.064,1.79)
      animations.push((t,p,a)=>hand.rotation.z=(is('midnight')&&trial===1?1:-1)*((k?-.83:1.28)+t*(k?.121:.01)+k*(1.71*p+4.3*a)))
    }
    gem(face,gold,0,0,.097,.09)
    gem(face,light,0,0,.142,.046,1.18)
  }
  if(is('horologe','midnight','minuet','pendulum','escapement')){
    const cathedral=is('horologe','midnight')
    dial(torso,0,cathedral?1.67:1.61,-.271,cathedral?.467:.303)
  }
  const pearl=is('nerissa','prism','tempest','nymphaea','lapis')
  const storm=design.key==='volt'||is('auger')
  const bare=pearl||storm||is('hyacinth','nocturne','minuet','pendulum','solstice','wyrm')||design.key==='ash'
  const paired=storm||is('tiger','cat','shears','wolf','harpy','mantis','dancer','butterfly','oracle','sand','beetle')
  const two=!bare&&is('ember','bull','gear','grove','drake','tide','frost','axe','glaive','scorpion','knight','rider','bone','dream','china','imp','kelpie','python','coral','rose','volt','horologe','oni','ash')
  const staff=!bare&&design.key!=='oni'&&is('bull','gear','grove','tide','axe','glaive','scorpion','shrine','bishop','spore','rose','python','coral','volt','imp','horologe','oni','maid','bone','ash','dream','amber','sluice','lotus')
  const blade=!bare&&!staff&&!has('fan')&&is('ember','frost','raven','drake','fencer','queen','cat','rider','knight','china','oni')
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
      const w=is('midnight')?.024:is('solar')?.032:is('rider')?.042:heavy?.068:is('queen','fencer')?.023:.043
      const spine=is('cat','raven','frost') ? .109:design.key==='oni'?.197:0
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
      if(design.key==='oni'){
        for(const d of sides){
          const fringe=joint(polearm,0,-.212,0)
          trail(fringe,gold,t=>[.023*sin(4*t),-.253*t,.034*d],.0047,19)
          horn(fringe,crimson,[0,-.211,.034*d,.007],[0,-.255,.034*d,.025],[0,-.398,.041*d,.014])
          animations.push((t,p,a)=>fringe.rotation.z=.433+.207*sin(t*1.55+d)+a*.761)
        }
      }
      if(is('solar')){
        const hilt=joint(polearm,0,top,.029)
        for(const r of [.057,.081])loop(hilt,gold,0,0,0,r,.006)
        for(let j=0;j<7;j++)gem(polearm,light,0,.397+.097*j,.024,.011,2.38)
      }
      if(is('midnight')){
        dial(polearm,0,top,.04,.087)
        for(let i=0;i<5;i++)gem(polearm,gold,0,top+.281+.108*i,.023,.017,1.73)
      }
      if(is('queen')){
        loop(polearm,gold,.066,.07,0,.083,.0064)
        flower(polearm,0,.211,.052,.051,cloth)
      }
      if(is('china'))for(let i=0;i<5;i++)flower(polearm,0,.284+i*.119,.023,.031,velvet)
    }else if(is('sluice')){
      const key=joint(polearm,0,.79,0)
      for(const r of [.114,.141,.171])loop(key,metal,0,0,0,r,.009)
      for(const s of sides){
        horn(key,gold,[0,-.17,0,.016],[s*.226,-.1,0,.036],[s*.201,.088,0,.024],[s*.09,.191,0,.001])
        box(polearm,gold,.064,-.74+.088*s,0,.143,.043,.035)
        const cord=joint(key,s*.198,-.029,0)
        rod(cord,metal,.004,[0,0,0],[0,-.178,0])
        horn(cord,crimson,[0,-.159,0,.01],[0,-.236,0,.026],[0,-.29,0,.006])
        animations.push((t,p,a)=>cord.rotation.z=.197*sin(3.87*t+s)+.864*a)
      }
      gem(key,crimson,0,0,0,.056,1.61)
    }else if(is('amber')){
      for(const s of sides)horn(polearm,metal,[0,.652,0,.016],[s*.065,.807,0,.036],[0,1.167,0,.001])
      gem(polearm,light,0,.861,.011,.016,6.27)
      for(let j=0;j<6;j++)loop(polearm,gold,0,.649+j*.033,0,.029,.005,PI/2)
    }else if(is('lotus')){
      flower(polearm,0,.758,.01,.127,silk)
      crescent(polearm,.314,metal)
    }else if(is('calyx')){
      const paddle=(u,v)=>[(u-.5)*.202*sin(PI*v)**.69,.612+.473*v,.016*sin(u*PI),u,v]
      add(polearm,ivory,grid(14,24,paddle))
      for(const u of [0,.5,1])trail(polearm,metal,t=>paddle(u,t),.0032,31)
      trail(polearm,velvet,t=>[.021*sin(19*t),-.71+1.4*t,.021*cos(19*t)],.0065,49)
    }else if(is('keeper')){
      // The last goblet echoes the chained vessel above her chamber.
      const cup=joint(polearm,0,.75,0)
      add(cup,gold,rings([[0,.034],[.04,.094],[.065,.095],[.115,.146],[.246,.169],[.293,.186]]))
      add(cup,velvet,rings([[.06,.094],[.119,.149],[.246,.172],[.28,.185]]))
      for(const [y,r] of [[.052,.096],[.127,.15],[.239,.174],[.287,.187]])loop(cup,gold,0,y,0,r,.007,PI/2)
      ball(cup,crimson,0,.274,0,.18,.007,.18)
      for(const r of [.036,.081,.145])loop(cup,iris,0,.281,0,r,.002,PI/2)
      const drop=joint(cup,0,.337,0)
      gem(drop,iris,0,0,0,.028,1.74)
      animations.push(t=>{drop.position.y=.355+.019*sin(t*2.7)})
      for(let i=0;i<12;i++){
        const a=i*tau/12
        gem(cup,gold,.162*sin(a),.18,.162*cos(a),.017,4.5)
        gem(cup,iris,.18*sin(a),.246,.18*cos(a),.013,1.47)
        const x=11.7*sin(a),z=11.7*cos(a)-2
        gem(head,i%2?gold:ivory,x,175,z,1.14,i%2?3.91:2.33)
        gem(head,iris,x*1.065,175,z*1.065,.58,2.07)
      }
      loop(head,gold,0,174,-2,11.7,.66,PI/2)
      for(const s of sides){
        horn(cup,gold,[s*.142,.124,0,.014],[s*.238,.19,0,.017],[s*.239,.266,0,.014],[s*.188,.248,0,.011])
        gem(cup,iris,s*.227,.121,0,.016,2.71)
        flower(head,10.3*s,165,3,2.96,cloth)
        trail(head,gold,t=>[s*(11+2*t),165-9*t,4],.13,10)
        gem(head,iris,13*s,155,4,.83,2.76)
      }
    }else if(is('bone')){
      const lily=joint(polearm,0,.958,0)
      arc(lily,metal,0,0,0,.19,PI*.481,PI*1.67,.013)
      horn(lily,ivory,[0,-.206,0,.005],[-.191,-.187,0,.039],[-.217,.12,0,.033],[.012,.23,0,.003])
      for(const side of sides){
        flower(lily,side*.047,-.181,.02,.055,ivory)
        trail(lily,gold,t=>[side*.112,-.147-.181*t,.024],.0021,12)
        gem(lily,iris,side*.112,-.337,.024,.016,2.3)
      }
      gem(lily,iris,0,.01,0,.049,1.9)
      for(let j=-4;j<=4;j++)flower(head,12*sin(j*.406),162+15*cos(j*.406),-1,2.87,ivory)
    }else if(is('vesper','cinder')){
      for(const s of is('cinder')?sides:[1])for(let j=-1;j<=1;j++){
        const x=j*.134,y=s*(.72-.098*abs(j))
        if(j)horn(polearm,metal,[0,s*.51,0,.018],[x,s*.502,0,.013],[x,y,0,.011])
        loop(polearm,gold,x,y,0,.047,.008,PI/2)
        rod(polearm,ivory,.021,[x,y,0],[x,y+s*.083,0])
        const flame=joint(polearm,x,y+s*.085,0)
        horn(flame,iris,[0,0,0,.016],[.009,s*.036,0,.025],[-.016,s*.104,0,.001])
        ball(flame,core,0,s*.026,.015,.011,.027,.012)
        animations.push(t=>flame.scale.y=1+.16*sin(t*12+s+j))
      }
    }else if(is('ash','dream')){
      for(const s of is('dream')?sides:[1]){
        const end=joint(polearm,0,s*.749,0)
        if(is('dream')){
          loop(end,gold,0,0,0,.091,.0053)
          arc(end,ivory,0,.065,0,.142,.691,4.759,.018)
          gem(end,iris,0,0,.043,.036,1.91)
          end.rotation.z=s>0?0:PI
          continue
        }
        end.rotation.z=s===1?0:PI
        horn(end,ivory,[-.094,.009,0,.042],[.129,.063,0,.084],[.47,.009,0,.058],[.766,-.266,0,.001])
        horn(end,darkGold,[-.147,.036,0,.019],[.125,.135,0,.031],[.537,.026,0,.024],[.762,-.265,0,.001])
        horn(end,light,[.059,-.012,0,.013],[.25,-.027,0,.012],[.48,-.058,0,.009],[.764,-.262,0,.001])
        crown(end,0,.05,0,.099)
        gem(end,iris,0,.05,.03,.054,1.18)
      }
    }else if(is('maid')){
      add(polearm,ivory,rings([[-1.076,.126,.087],[-.841,.094,.082],[-.599,.047,.046]],32))
      crown(polearm,0,.744,0,.067)
      flower(polearm,0,.73,.018,.058,ivory)
      for(let i=0;i<29;i++){
        const a=i*tau/29
        horn(polearm,i%4?ivory:metal,[.039*sin(a),-.621,.039*cos(a),.009],[.098*sin(a),-.94,.089*cos(a),.014],
          [.149*sin(a),-1.1+.029*cos(3*a),.109*cos(a),.003])
      }
      for(const y of [-.634,-.688])loop(polearm,velvet,0,y,0,.084,.016,PI/2)
      flower(polearm,0,-.67,.076,.053,ivory)
    }else if(is('grove')){
      for(const s of sides){
        const stem=t=>[s*.047*sin(t*16),-.764+1.59*t,.048*cos(t*16)]
        trail(polearm,silk,stem,.009,52)
        for(let j=0;j<6;j++){
          const [x,y,z]=stem(.36+.11*j)
          horn(polearm,velvet,[x,y,z,.004],[x+.049*s,y+.029,z,.022],[x+.096*s,y+.081,z+.008,.001])
        }
        horn(polearm,cloth,[0,.633,0,.018],[s*.097,.746,-.019,.043],[s*.039,.921,-.043,.002])
      }
      flower(polearm,0,.799,.028,.087,satin)
    }else if(is('bull','axe','glaive','scorpion')){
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
    }else if(is('foundry')){
      const bell=joint(polearm,0,.701,0)
      bell.rotation.z=-1.27
      add(bell,darkGold,rings([[-.267,.242,.242],[-.23,.218,.218],[-.162,.171,.171],[.069,.149,.149],[.168,.116,.116],[.217,.036,.036]],42))
      for(const [y,r] of [[-.267,.241],[-.214,.214],[-.145,.172],[.052,.151],[.117,.14],[.191,.088]])loop(bell,gold,0,y,0,r,.008,PI/2)
      for(let j=0;j<12;j++){
        const a=j*tau/12
        gem(bell,j%2?gold:velvet,.152*sin(a),-.043,.152*cos(a),.031,2.72)
      }
      ball(bell,gold,0,-.23,0,.074)
      for(let j=-3;j<=3;j++){
        const x=.142*sin(j*.41),z=.127*cos(j*.41)
        ball(breast,metal,x,.079+.016*sin(j*.91),z,.019,.022,.019)
        loop(breast,darkGold,x,.071+.016*sin(j*.91),z,.018,.0027,PI/2)
      }
    }else if(is('garnet')){
      const block=joint(polearm,0,.672,0)
      for(const s of sides){
        box(block,cloth,s*.151,0,0,.281,.299,.234)
        for(const r of [.067,.211,.28])box(block,gold,s*r,0,0,.026,.321,.254)
        gem(block,iris,s*.276,0,0,.089,1.51)
        gem(block,darkGold,s*.148,0,.127,.074,1.41)
      }
      crown(block,0,0,.124,.125)
      gem(block,iris,0,0,.148,.073,1.4)
    }else if(is('origami')){
      for(const w of [.073,.096])loop(polearm,metal,0,.753,0,w,.0037)
      gem(polearm,crimson,0,.749,0,.047,1.62)
      for(let i=0;i<5;i++){
        const t=i*1.57,crane=joint(breast,(i%2?1:-1)*(.34+.081*i),.582-.132*i,-.115+.059*i)
        const sheet=i%2?crimson:ivory
        horn(crane,sheet,[-.127,.056,0,.001],[0,0,0,.036],[.073,.087,0,.013],[.115,.058,0,.001])
        for(const s of sides){
          const wing=joint(crane)
          add(wing,sheet,grid(2,2,(u,v)=>[(u-.5)*.112*(1-v),.095*v-.013*sin(PI*u),s*.155*v,u,v]))
          trail(wing,metal,v=>[0,.083*v,s*.155*v],.0016,9)
          animations.push(time=>wing.rotation.x=s*.38*sin(t+time*3.71))
        }
        animations.push((time,p,a,h,d,move,beat,aim,low)=>{
          crane.rotation.y=t*.2+time*.36
          crane.position.y=.613-.13*i+.052*cos(time*2+t)+.147*p
          crane.position.z=.05*cos(time+t)+a*.77
          crane.scale.setScalar(1-.47*low)
        })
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
      if(is('horologe')){
        dial(fork,0,.079,0,.154)
        for(let i=-6;i<=6;i++){
          const a=i*PI/12,d=.217+(i%2?.046:.119)
          horn(fork,metal,[.144*sin(a),.079+.144*cos(a),0,.008],[.177*sin(a),.079+.177*cos(a),0,.019],[d*sin(a),.079+d*cos(a),0,.001])
        }
      }else if(is('gear'))crown(fork,0,.074,0,.188)
      if(is('volt'))for(const s of sides)rod(fork,light,.012,[0,0,0],[s*.139,.22,0],[s*.084,.18,0],[s*.161,.354,0])
    }else if(is('spore')){
      const globe=joint(polearm,0,.789,0)
      loop(globe,metal,0,0,0,.141,.008)
      for(const s of sides)loop(globe,iris,0,0,0,.133,.0035,s*.416,s*.688)
      for(let i=0;i<24;i++){
        const r=.114*Math.sqrt(i/24)
        ball(globe,i%5?iris:ivory,r*sin(i*2.4),r*cos(i*2.4),.062*sin(i*4.6),.005+.007*sin(i*2)**2)
      }
      ball(globe,core,0,0,0,.028)
      animations.push((t,p,a)=>globe.rotation.set(.26*sin(t),t*.54+p*2,.77*a))
    }else if(is('rose')){
      flower(polearm,0,.736,0,.139,satin)
      for(const side of sides){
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

  const upright=[]
  for(const {s,arm,elbow,palm} of arms){
    const service=is('maid')&&s===-1
    if(!paired&&s===-1&&!is('weaver')&&!service)continue
    const grip=joint(palm,0,-.067,0)
    if(has('fan')||has('fox')||is('amnesty','hyacinth')||is('minuet')&&!service||is('lapis')&&s<0)continue
    if(service||pearl||storm||is('gorgon','oracle','nocturne','pendulum','solstice','wyrm','edict')||design.key==='ash'){
      // These pieces sit on the hand. Keep them upright after the recovery
      // and guard poses solve the final wrist rotation.
      upright.push({arm,elbow,palm,grip,s})
      if(service){
        const tray=joint(grip,0,.031,0)
        tray.scale.z=.79
        ball(tray,metal,0,0,0,.164,.008,.164)
        for(const r of [.139,.16])loop(tray,gold,0,.007,0,r,.006,PI/2)
        if(is('minuet')){
          dial(tray,0,.093,.029,.076)
          ball(tray,velvet,0,.093,0,.073,.073,.025)
          for(const s of sides)ball(tray,gold,s*.053,.163,0,.031,.017,.021)
        }else{
          for(const x of [-.066,.066]){
            add(tray,ivory,rings([[.009,.032,.032],[.018,.021,.021],[.03,.039,.039],[.071,.048,.048]],26).translate(x,0,0))
            ball(tray,velvet,x,.064,0,.047,.004,.047)
            loop(tray,gold,x,.072,0,.048,.0032,PI/2)
            loop(tray,metal,x+.048,.048,0,.019,.004)
          }
        }
      }else if(storm){
        const spark=joint(grip,0,.069,.014)
        if(is('auger')){
          arc(spark,gold,0,0,0,.127,.44,5.12,.013)
          for(let j=0;j<=12;j++){
            const q=.44+j*.392
            box(spark,metal,.143*cos(q),.143*sin(q),0,.034,.021,.021,q)
          }
        }
        for(let k=0;k<3;k++){
          const path=Array.from({length:11},(_,i)=>[s*(.06*cos(i*2.84+k)+.029*i),i*.034+.066*sin(i*4.2+k*2),.044*cos(i+k)])
          rod(spark,k?iris:light,k?.0029:.0048,...path)
        }
        animations.push((t,p,a)=>{
          spark.rotation.set(.42*sin(9*t+s)+.55*a,1.016*cos(2.5*t+s),.329*sin(3*t+s))
          spark.scale.setScalar(.611+.063*sin(17*t+s)+.52*p+.87*a)
        })
      }else if(is('pendulum')){
        const chain=joint(grip),weight=joint(chain,0,-.419,0)
        rod(chain,gold,.0039,[0,0,0],[0,-.419,0])
        for(let i=0;i<7;i++)gem(chain,metal,0,-.052*i,0,.0071,1.81)
        for(let i=0;i<6;i++)loop(weight,gold,0,0,0,.101,.005,.33,i*.514)
        for(const h of [-1,0,1])loop(weight,metal,0,h*.064,0,h?.082:.101,.004,PI*.5)
        ball(weight,iris,0,0,0,.054)
        ball(weight,core,0,0,0,.04)
        animations.push((t,p,a,h,d,move,beat,aim,low)=>{
          chain.rotation.z=(.584+.328*p)*sin(3.87*t)+s*1.084*a
          chain.scale.y=1-.74*low
        })
      }else if(is('edict')){
        const scroll=joint(grip,0,.119,0)
        const silkSheet=(u,v)=>[(u-.5)*.208,-.283*v,.027*sin(v*6.11)+.008*cos(u*9.51),u,v]
        add(scroll,crimson,grid(16,29,silkSheet))
        for(const u of [.038,.096,.904,.962])trail(scroll,gold,t=>silkSheet(u,t),.0023,31)
        for(const v of [0,1]){
          rod(scroll,metal,.011,[-.146,-.283*v,0],[.146,-.283*v,0])
          for(const d of sides)gem(scroll,gold,.146*d,-.283*v,0,.016)
        }
        for(let j=1;j<=5;j++)gem(scroll,metal,j%2?.012:-.012,-.044*j,.039,.016,.81)
        loop(scroll,gold,0,-.137,.037,.053,.0028)
        animations.push((t,p,a)=>scroll.rotation.set(-.189+.24*a,.187*sin(t*2.1),.22+.16*sin(t*2.33)))
      }else if(is('solstice')){
        for(let j=-3;j<=3;j++){
          const slip=joint(grip,0,0,j*.006)
          slip.rotation.z=j*.303
          box(slip,ivory,0,.104,0,.078,.209,.004)
          loop(slip,crimson,0,.162,.003,.025,.003)
          gem(slip,metal,0,.162,.005,.015,1.47)
          for(const w of [-.029,.029])rod(slip,crimson,.00161,[w,.029,.004],[w,.195,.004])
          if(j%3===0)trail(slip,crimson,t=>[.041*sin(6*t+j),-.19*t,0],.0024,15)
        }
      }else if(pearl){
        const lunar=is('nerissa','nymphaea'),jewel=joint(grip,is('nymphaea')?-.047:0,lunar?.062:.118,0)
        const r=lunar?.036:is('lapis')?.059:.081
        if(lunar){
          ball(jewel,ivory,0,0,0,r,r,r,24)
          ball(jewel,core,-.012,.016,r*.816,.0068)
          loop(jewel,metal,0,0,0,r+.003,.002,1.041,.5)
        }else{
          add(jewel,iris,new T.IcosahedronGeometry(r))
          const shell=new T.IcosahedronGeometry(r*1.036)
          const edge=new T.EdgesGeometry(shell)
          const attr=edge.attributes.position
          for(let i=0;i<attr.count;i+=2)rod(jewel,metal,.0025,V().fromBufferAttribute(attr,i).toArray(),V().fromBufferAttribute(attr,i+1).toArray())
          shell.dispose();edge.dispose()
          for(const s of sides)loop(jewel,light,0,0,0,r*1.58,.0024,.784,s*.43)
        }
        animations.push((t,p,a)=>{
          jewel.position.y=(lunar?.064:.131)+.016*sin(t*2.56)+.082*p
          jewel.rotation.set(.249*cos(t),t*.941,.44*sin(t*1.24)+a)
          jewel.scale.setScalar(1+p*.178-.13*a)
        })
      }else if(is('nocturne')){
        const harp=joint(grip,0,.083,.023)
        arc(harp,metal,0,.061,0,.186,-1.42,3.58,.014)
        for(let k=-3;k<=3;k++){
          const y=.061+.04*k,r=Math.sqrt(.181**2-(.04*k)**2)
          rod(harp,iris,.0019,[-r,y,0],[r,y,0])
          gem(harp,gold,r,y,0,.0097,1.34)
        }
        gem(harp,iris,0,.246,0,.026,1.67)
      }else if(is('gorgon')){
        const sun=is('aegis'),mirror=joint(grip,0,sun?.012:.223,sun?.064:0)
        const r=sun?.164:.11
        if(!sun){
          rod(grip,metal,.011,[0,-.076,0],[0,.172,0])
          gem(grip,iris,0,-.076,0,.018,1.88)
          mirror.scale.y=1.22
          for(const d of sides){
            horn(mirror,gold,[0,-r,0,.011],[d*.142,-.091,0,.009],[d*.108,.07,0,.008],[d*.045,.149,0,.005])
            gem(mirror,iris,d*.046,.15,0,.008,1.43)
          }
        }
        ball(mirror,sun?darkGold:guard,0,0,0,r,r,.028)
        for(const w of [r,r*.91])loop(mirror,metal,0,0,.013,w,.005)
        for(let j=0;j<24;j++){
          const a=j*PI/12
          if(sun)horn(mirror,j%2?metal:ivory,[0,0,.037,.018],[.059*sin(a),.059*cos(a),.03,.016],[(.133-.038*(j%2))*sin(a),(.133-.038*(j%2))*cos(a),.017,.001])
          else ball(mirror,j%3?gold:iris,r*sin(a),r*cos(a),.016,.004,.005,.004,8)
        }
        if(sun)gem(mirror,gold,0,0,.05,.052)
        else for(const d of [-.055,-.03])trail(mirror,ivory,t=>[d+t*.052,-.066+.093*t,.028],.0015,8)
      }else if(is('palimpsest')&&s<0&&trial!==1){
        const book=joint(grip,0,.151,0)
        book.scale.setScalar(trial===2?.74:1)
        for(const d of sides){
          const leaf=joint(book)
          leaf.rotation.z=d*.37
          box(leaf,velvet,d*.089,0,0,.181,.016,.244)
          box(leaf,ivory,d*.087,.023,0,.167,.033,.229)
          for(let j=0;j<9;j++)box(leaf,j===0?crimson:darkGold,d*.086,.04,j*.022-.091,.114-(j%3)*.011,.002,.004)
          for(const z of [-.112,.112])box(leaf,metal,d*.09,-.012,z,.174,.006,.006)
          gem(leaf,gold,d*.09,-.009,0,.026)
        }
        const page=joint(book,0,.038,0)
        add(page,ivory,grid(17,2,(u,v)=>[u*.152,.024*sin(u*PI),(v-.5)*.22,u,v]))
        animations.push((t,p,a)=>{
          book.rotation.set(.63+.22*sin(2*t),t*.39,.21*a)
          page.rotation.z=1.57+1.14*sin(t*1.91+p)
        })
      }else if(is('oracle')){
        const globe=joint(grip,0,.119,0)
        const eclipse=is('horizon')&&trial===0,r=s===-1?.056:.119
        ball(globe,eclipse?black:iris,0,0,0,r*.57)
        if(eclipse){
          loop(globe,crimson,0,0,.009,r*.58,.005)
          gem(globe,light,0,0,r*.56,.021,1.82)
        }
        for(let j=0;j<3;j++){
          const ring=joint(globe)
          ring.rotation.set(j*.73,.15+j*.39,.49)
          const w=r*(1+j*.27)
          loop(ring,j===1?iris:metal,0,0,0,w,.0026)
          gem(ring,j===1?gold:light,w,0,0,.013,1.37)
        }
        animations.push((t,p,a)=>{
          globe.rotation.set(.28*cos(t*1.87)+.67*p,t*.89*s+a*1.38,t*.62)
          globe.position.y=.149+.033*sin(t*2)+.056*p
          globe.scale.setScalar(1+.41*p-.21*a)
        })
      }else{
        const flame=joint(grip,0,.077,0)
        for(const d of sides)horn(flame,d>0?crimson:iris,[0,0,0,.031],[.038*d,.065,0,.034],[.021*d,.102,0,.014],[.044*d,.164,0,.001])
        ball(flame,core,0,.036,0,.028,.052,.024)
        animations.push(t=>flame.scale.y=1+.136*sin(t*12.1))
      }
    }else if(is('cat')&&s<0){
      horn(grip,ivory,[0,0,0,.016],[-.026,-.116,.17,.022],[-.036,-.134,.527,.018],[-.139,-.131,.829,.001])
      loop(grip,gold,0,0,0,.073,.0078)
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        grip.rotation.set(-.116+.33*p-.314*a,-.543+.203*cos(t*1.93)-.336*p+.717*a,.22-.47*a)
        grip.scale.setScalar(1-.811*low)
      })
    }else if(is('tiger','shears')){
      const seam=is('shears')
      if(seam)loop(grip,gold,s*.033,-.012,0,.083,.018)
      const length=seam?.766:.56
      const cutting=(t,u)=>[s*(.047*u+.18*t*t)*(seam?-1:1),.089-.122*t+.027*u,length*t]
      for(const h of sides)add(grip,h===1?ivory:cloth,grid(6,27,(u,v)=>{const p=cutting(v,u*(1-v**3));p[1]+=.016*h*(1-u);return p}))
      trail(grip,light,t=>cutting(t,0),.006)
      gem(grip,iris,0,.068,.068,.039,1.64)
      if(seam)animations.push((t,p,a,h,d,move,beat,aim,low)=>grip.rotation.set(-.63*low,s*(.34+.38*p-.91*a),0))
    }else if(is('mantis')){
      // The curved wings stay folded above the shoulders until the lunge.
      const hinge=joint(breast,.094*s,.331,-.131)
      const arm=joint(hinge,s*.247,.333,-.068)
      horn(hinge,guard,[0,0,0,.024],[.169*s,.207,-.041,.046],[.247*s,.333,-.068,.026])
      const edge=(u,v)=>{
        const width=(u-.5)*(.026+.091*sin(v*PI)**.71)*(1-v**4)
        return [s*(.283*v+.037*sin(4*v)+width),.031-.518*v+.063*sin(v*PI),
          .061*v+.023*sin(PI*u)+v*v*.209,u,v]
      }
      add(arm,silk,grid(10,28,edge))
      for(const u of [0,.5,1])trail(arm,u===1?ivory:metal,t=>edge(u,t),u===1?.0051:.0025,33)
      gem(arm,gold,0,0,0,.039,1.54)
      gem(arm,iris,0,0,.022,.023,1.33)
      for(let j=1;j<7;j++){
        const [x,y,z]=edge(.08,j/9)
        horn(arm,guard,[x,y,z,.012],[x-s*.036,y-.023,z+.006,.001])
      }
      if(is('pincer')&&s>0)dial(grip,0,.116,.087,.086)
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        hinge.rotation.set(.112*sin(2*t)-.82*p+1.57*a,s*(.181+.368*p-.91*a),s*(.144*sin(t)-.394*p+.517*low))
        arm.rotation.x=.177*cos(1.2*t+s)-.71*p-.86*a
      })
    }else if(is('wolf','harpy')){
      for(let i=-1;i<=1;i++){
        horn(grip,ivory,[i*.024,0,0,.016],[i*.038,-.09,.046,.024],[i*.075,-.161,.141,.018],[i*.1,-.214,.238,.001])
        gem(grip,gold,i*.035,-.065,.057,.014)
      }
    }else if(is('beetle')){
      for(let j=0;j<3;j++)loop(palm,gold,0,.039*j,0,.031+j*.002,.0031,PI/2)
      for(let j=0;j<5;j++)gem(palm,iris,s*.027,-.021-j*.022,.016,.0061,1.48)
    }else if(design.key==='butterfly'||is('laurel')){
      const chain=t=>[s*.097*sin(t*3),-.253*t+.049*sin(t*5),.101*t]
      trail(grip,metal,chain,.00191,29)
      for(let i=1;i<=9;i++)gem(grip,i%2?gold:iris,...chain(i/9),.0057,1.99)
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
      add(sash,design.key==='dancer'&&s===1?crimson:silk,grid(9,54,curve))
      if(is('parchment')){
        add(sash,ivory,grid(9,54,(u,v)=>{
          const [x,y,z]=curve(.042+.916*u,v)
          return [x,y,z+.004,u,v]
        }))
        for(const u of [.13,.87])trail(sash,silk,t=>{
          const [x,y,z]=curve(u,t)
          return [x,y,z+.009]
        },.0024,42)
      }
      if(is('stella')){
        ball(grip,iris,s*.149,0,0,.036)
        for(let j=0;j<4;j++)gem(grip,gold,s*.149+.082*sin(j*PI*.5),.082*cos(j*PI*.5),0,.012,1.96)
      }
      if(design.key==='dancer'){
        const braid=(u,v)=>{
          const [x,y,z]=curve(.22+u*.54,v)
          return [x+s*.155*sin(v*11),y-.197*sin(v*4),z-.18*sin(v*8),u,v]
        }
        add(sash,s===1?cloth:crimson,grid(8,54,braid))
        trail(sash,gold,t=>braid(.06,t),.002,55)
      }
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
      const r=.164
      crown(orbit,0,0,0,r)
      gem(orbit,iris,0,0,.072,.051,1.72)
      if(is('seal','sand'))for(let j=0;j<5;j++){
        const chip=joint(orbit)
        chip.rotation.z=tau*j/5
        if(is('seal')){
          box(chip,gold,0,.241,0,.081,.147,.006)
          box(chip,is('edict')?crimson:velvet,0,.241,.001,.074,.139,.007)
          for(const s of sides){
            loop(chip,metal,0,.241,s*.006,.021,.0019)
            gem(chip,iris,0,.241,s*.007,.009,1.67)
            for(const y of [.196,.286])rod(chip,ivory,.0018,[-.023,y,s*.006],[0,y+.012,s*.006],[.023,y,s*.006])
          }
        }
        else gem(chip,light,0,.216,0,.022,2.1)
      }
      animations.push((t,p,a,h,d,move,beat,aim,low)=>{
        orbit.rotation.set(1.3+sin(t)*.46,t*.91+a*1.49,-s*t*1.4)
        orbit.scale.setScalar(1+.46*p-.25*a)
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
    if(is('gorgon','rose','spore','seal','lotus','maid','fencer','shrine','cat','shears','wolf','china')){
      const side=is('maid','shrine','seal','shears','cat')?-1:1
      breast.rotation.y+=rest*(side*.213+.076*breath)
      breast.rotation.z+=rest*side*(.043+.035*cos(1.31*t))
      neck.rotation.y-=rest*side*(.19+.08*sin(t*1.23))
      neck.rotation.z-=rest*side*(.089+.063*sin(t*1.21))
    }
    if(is('dancer','queen','bishop','oracle','wyrm','edict')){
      const sign=is('dancer','bishop')?1:-1
      breast.rotation.z+=rest*sign*(.049+.053*sin(t*1.27))
      neck.rotation.z+=rest*sign*(-.106+.047*sin(t*1.28))
      neck.rotation.y+=rest*(sign*.161+.126*cos(t*1.45))
    }
    if(is('horologe'))breast.rotation.x+=.167*rest
    const giant=torso.parent.scale.y>1.5
    const tilt=is('raven')?.437:is('garnet','foundry','bull','grove','axe','glaive','scorpion')?.093:two&&is('horologe','rose','volt','python','imp') ? .058:two?0:.327
    const handY=y+.024*breath+.17*p+(overhead ? .088:.154)*a+.1*change
    polearm.position.set(tilt+cut*.112,handY,.325+.151*a-.023*p)
    const x=is('solar')?.196:is('raven','tide','gear','knight')?2.31:is('breaker')?.488:is('horologe','coral')?3.92:giant&&is('queen')?2.41:is('bishop')?.23:is('china','frost')?1.31:is('shrine')?.64:is('grove','bull')?1.92:is('ember','drake')?1.47:is('axe','glaive','scorpion','garnet','foundry')?1.82:is('maid')?.38:is('ash','kelpie')?1.22:is('cat')?-.94:is('horologe','rose','volt','python','imp') ? .982:overhead ? .73:is('rider') ? .126:.4
    const flipped=is('rider','solar')?-1:1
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
        if(has('fan')){
          const twin=is('kagura'),flourish=sin(t*(twin?2.22:1.31)+1.73*s)
          const high=design.key==='chorister'||trial===1
          const fan=twin||s===1
          target.x+=rest*((fan?.322:.263)*s+.086*flourish-target.x)
          target.y+=rest*((fan?(high?.322:.151)+.129*flourish:.024)-target.y)
          target.z+=rest*((fan?.293:.122)-target.z)
        }else if(is('maid','gorgon')||design.key==='ash'){
          const offer=is('maid')?s<0:s>0
          const fire=design.key==='ash'
          target.x+=rest*(s*(fire?.104:offer?.377:.206)-target.x)
          target.y+=rest*((fire?.217:offer?.263:.016)+.046*breath-target.y)
          target.z+=rest*((fire?.401:offer?.317:.144)-target.z)
        }else if(is('dancer')){
          const arc=sin(t*1.13+.39)*s
          target.y+=rest*(.243+.286*arc)
          target.z+=rest*.202*arc
        }else if(storm||is('pendulum','solstice','wyrm','edict')){
          const offer=storm||s>0
          target.x+=rest*(s*(offer?.378:.194)-target.x)
          target.y+=rest*((offer?(is('pendulum')?.458:.292)+.093*sin(2*t+s):.022)-target.y)
          target.z+=rest*((offer?.273:.099)-target.z)
        }else if(pearl&&!is('nymphaea')||is('hyacinth','nocturne','laurel')){
          const close=is('nerissa','hyacinth','laurel'),lift=close?.4:.283
          const present=s>0
          target.x+=rest*(s*(present?(close?.158:.346):.221)-target.x)
          target.y+=rest*((present?lift:.085)+.044*breath-target.y)
          target.z+=rest*((present?.247:.115)-target.z)
        }else if(is('mantis','nymphaea')){
          const praying=is('nymphaea')||!is('pincer')
          target.x+=rest*(s*(praying?.046:.181)-target.x)
          target.y+=rest*((praying?.42:.273)+.032*breath+.026*s-target.y)
          target.z+=rest*((praying?.208:.341)-target.z)
        }else if(is('seal','lotus','spore','shrine','fencer','weaver','wolf','bee','harpy','tiger','shears','butterfly')){
          const charm=is('seal','spore','lotus'),stalk=is('wolf','tiger')
          if(s<0){
            const greet=charm||is('origami','shears')
            target.x+=rest*((greet?-.158:is('harpy','weaver')?-.535:-.219)-target.x)
            target.y+=rest*((greet?.434:stalk?.216:.055)+.04*breath-target.y)
            target.z+=rest*((greet?.196:stalk?.358:.117)-target.z)
          }else{
            target.x+=rest*(charm?.09:-.055)
            target.y+=rest*((is('weaver','harpy','butterfly')?.391:stalk?.134:.289)+.071*breath-target.y)
          }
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
  const prop=held?{polearm,reach,two,heel:blade?.269:is('maid')?1.16:is('kelpie')?.63:.861}:null
  const angle=new T.Euler()
  function balance(t,p,a,low){
    for(const {arm,elbow,palm,grip,s} of upright){
      const mirror=is('gorgon')
      angle.set(mirror?-.23+.283*p:.09*a,s*(.29+.147*sin(1.89*t)+.43*a),mirror?.149+.104*cos(t):.026*sin(t))
      grip.quaternion.copy(torso.quaternion).multiply(breast.quaternion).multiply(arm.quaternion)
        .multiply(elbow.quaternion).multiply(palm.quaternion).invert().multiply(rotation.setFromEuler(angle))
      grip.scale.setScalar(1-low*(is('maid')?.97:.58))
    }
  }
  return {ranged,flying,heavy,key:design.key,orbit,arc:lift,prop,balance:upright.length?balance:null}
}
