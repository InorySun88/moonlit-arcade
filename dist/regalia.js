import * as T from './vendor/three.js'
import {V,PI,tau,cos,sin,abs,max,min,grid,ellipsoid,rings} from './geometry.js'

// Local head coordinates are centimetres. Everything below the collar is modelled in metres.
export function regalia({design,trial,arms,breast,head,hair,neck,torso,animations,cloth,velvet,satin,ivory,black,gold,darkGold,light,iris,core,
  is,has,add,ball,gem,horn,loop,rod,trail,joint}){
  const sides=[-1,1]
  const ranged=is('raven','fox','moth','mermaid','tide','shrine','bishop','gorgon','seal','oracle','lotus','python','spore','sand','weaver','rose','volt','horologe','butterfly','kelpie')
  const flying=has('wings')||is('harpy','imp','butterfly','horologe','beetle','ash','oracle','volt')
  const heavy=is('scorpion','axe','knight','rider','oni','beetle','mantis','coral')
  const full=is('shrine','bishop','maid','queen','damask','kagura','amnesty','seamstress','horizon','edict')
  const steel=has('armor')||is('knight','rider','china','beetle','volt','oni','horologe','queen')
  const natural=is('tide','scorpion','python','mantis','weaver','lotus','sand','rose')
  const box=(o,m,x,y,z,w,h,d,r=0)=>add(o,m,new T.BoxGeometry(w,h,d).rotateZ(r).translate(x,y,z))
  const oval=(o,m,x,y,z,w,h,d,a=0)=>add(o,m,ellipsoid(0,0,0,w,h,d,14).rotateZ(a).translate(x,y,z))
  const arc=(o,m,x,y,z,r,t0,t1,w=.013,thick=1)=>add(o,m,new T.TorusGeometry(r,w,6,36,t1-t0).rotateZ(t0).scale(1,1,thick).translate(x,y,z))
  function flower(o,x,y,z,k,petal=cloth){
    for(let j=0;j<8;j++){
      const a=j*tau/8
      oval(o,petal,x+k*.62*sin(a),y+k*.62*cos(a),z,k*.34,k*.62,k*.23,-a)
    }
    gem(o,core,x,y,z+k*.24,k*.36)
  }
  function crown(parent,x,y,z,r){
    loop(parent,gold,x,y,z,r,r*.048)
    for(let k=0;k<8;k++){
      const a=k*PI/4
      gem(parent,k%2?iris:gold,x+r*cos(a),y+r*sin(a),z,r*.123,1.5)
    }
  }
  for(const {s,arm,elbow,palm} of arms){
    if(!full&&!is('oracle')){
      add(elbow,steel?black:velvet,rings([[-.246,.035,.036],[-.186,.04,.041],[-.081,.052,.051],[-.047,.062,.065]],18))
      for(const h of [-.23,-.067])loop(elbow,gold,0,h,0,h<-.1 ? .039:.059,.005,PI/2)
      gem(elbow,iris,0,-.091,.052,.017,2.1)
    }
    if(steel||is('wolf','bone','coral')){
      for(let i=0;i<3;i++){
        const h=.025-i*.053
        oval(arm,i%2?velvet:cloth,s*.027,h,0,.105-i*.009,.074,.109-i*.006,-s*.36)
        horn(arm,gold,[-s*.037,h,.076,.007],[s*.06,h+.019,.105,.011],[s*(.128-.018*i),h+.042,0,.004])
      }
      horn(arm,steel?gold:ivory,[s*.056,0,.009,.048],[s*.124,.05,0,.035],[s*.17,.136,-.025,.001])
      gem(arm,iris,s*.057,.012,.104,.028,1.2)
    }
    if(is('china'))for(const o of [arm,elbow,palm]){
      const r=o===palm ? .035:.061
      ball(o,ivory,0,0,0,r)
      loop(o,cloth,0,0,0,r,.005,PI/2)
    }
    if(is('shrine')){
      add(elbow,cloth,rings([[-.242,.16,.14],[-.12,.132,.121],[-.01,.106,.09]],26))
      loop(elbow,velvet,0,-.226,0,.156,.017,PI/2)
    }
  }

  // Split coat panels clear the advancing knee. Each boot follows a two-link leg.
  if(!natural&&!full){
    const long=has('cloak')||has('veil')||is('fencer','knight','rider','bone','ash','dream','coral','dancer','volt')
    const hem=is('tiger','bee','cat','wolf','harpy','beetle') ? .27:is('spore') ? .54:.42
    add(torso,velvet,rings([[.783,.171,.121],[.867,.199,.139],[.994,.179,.136],[1.061,.151,.114]],28))
    for(const s of sides){
      const hip=joint(torso,s*.097,.875,0),knee=joint(hip,0,-.437,0),ankle=joint(knee,0,-.416,0)
      const base=is('china','harpy')?ivory:is('gorgon','coral')?cloth:velvet
      add(hip,base,rings([[-.455,.061,.06],[-.397,.068,.072],[-.236,.084,.089],[-.092,.094,.108],[.011,.091,.1]],25))
      const boot=is('china')?ivory:is('gorgon','harpy')?gold:black
      ball(knee,base,0,0,0,.064,.072,.072)
      add(knee,boot,rings([[-.445,.052,.061,.014],[-.37,.042,.045,0],[-.202,.059,.068,-.012],[-.112,.071,.07,-.011],[.003,.063,.059,0]],24))
      for(const [y,r] of [[-.116,.073],[-.363,.046]])loop(knee,gold,0,y,-.003,r,.005,PI/2)
      gem(knee,gold,0,-.025,.06,.046,1.97)
      gem(knee,iris,0,-.011,.081,.022,1.64)
      for(const a of sides){
        horn(knee,steel?gold:darkGold,[0,-.021,.072,.002],[a*.039,-.113,.051,.007],
          [a*.021,-.22,.052,.003],[0,-.332,.049,.001])
        if(steel)horn(knee,gold,[a*.057,-.08,-.03,.012],[a*.081,-.029,-.041,.017],[a*.097,.061,-.053,.001])
        else for(let j=0;j<4;j++){
          const y=-.137-.038*j
          rod(knee,cloth,.0031,[a*.031,y,.049],[0,y-.017,.06],[a*-.029,y-.035,.048])
        }
      }
      gem(knee,iris,0,-.316,.05,.009,2.27)
      ball(ankle,boot,0,-.015,.055,.054,.053,.124)
      ball(ankle,gold,0,-.047,.128,.043,.019,.051)
      trail(ankle,gold,t=>[.055*cos(t*tau),-.051,.052+.123*sin(t*tau)],.004,44)
      if(natural||has('flowers'))flower(ankle,0,.03,.096,.019)
      if(is('harpy'))for(let j=-1;j<=1;j++)horn(ankle,gold,[.025*j,0,.114,.026],[.039*j,.021,.166,.019],[.043*j,-.056,.2,.001])
      animations.push((t,p,a,h,d)=>{
        // Pin the soles during the windup. The hip follows the body's breathing motion.
        const spread=s*(heavy ? .193:.12)
        const dy=(.875+.012+.012*cos(2.1*t)-.061*p-.068)/cos(spread)
        const dz=s*((heavy ? .17:.128)+.126*a-.062*p)
        const u=.437,v=.416,r=min(u+v-.002,Math.hypot(dy,dz))
        const pitch=-Math.atan2(dz,dy)-Math.acos((r*r+u*u-v*v)/(2*u*r))
        hip.rotation.set(pitch+.46*d,0,spread,'ZXY')
        knee.rotation.x=Math.acos((r*r-u*u-v*v)/(2*u*v))+.28*d+(flying ? .36+.23*s:0)
        ankle.rotation.set(-pitch-knee.rotation.x+(flying ? .98:0),0,-spread)
      })
    }
    const mantle=joint(torso,0,1.071,-.009)
    for(let j=0;j<12;j++){
      const phase=(j+.5)*tau/12,len=hem+(long ? .62:.29)*max(0,-cos(phase))
      const panel=(u,v)=>{
        const a=phase+(u-.5)*.606,r=.16+.16*v+.05*v*v+.027*v*sin(6*u+phase)
        return [sin(a)*r,-v*len+.072*v*v*abs(u-.5)*2,cos(a)*r*.87-.18*v**3]
      }
      add(mantle,j%3?cloth:velvet,grid(6,13,panel))
      for(const y of [.86,.97])trail(mantle,gold,t=>panel(t,y),.0044,8)
      if(j%2)gem(mantle,iris,...panel(.5,.89),.019,1.53)
    }
    animations.push((t,p,a)=>{mantle.rotation.x=.046*cos(2*t)+.12*p+.23*a;mantle.rotation.y=.07*sin(t)-.27*p+.49*a})
  }
  if(has('cloak')||is('queen','rider','knight','bishop','volt','ash','dream')){
    const cape=joint(breast,0,.434,-.058)
    const edge=(u,v)=>{
      const x=u*2-1
      return [x*(.21+.621*v),-1.33*v+.196*x*x*v+.027*sin(19*u),-.039-.397*v-.181*v*v+.094*sin(u*29)*(.29+v)]
    }
    add(cape,velvet,grid(52,21,edge))
    for(const u of [0,.04,.96,1])trail(cape,gold,t=>edge(u,t))
    trail(cape,gold,t=>edge(t,.96),.009,54)
    animations.push((t,p,a)=>{cape.rotation.set(.15*sin(t)+.54*a-.14*p,.192*cos(1.4*t)-.45*a,.1*sin(t*2))})
  }

  // Nonhuman lower bodies use separate articulated joints, including the spider's eight legs.
  if(is('python')){
    const coil=joint(torso)
    const curve=t=>{
      const a=t*PI*3.4+.18
      return [sin(a)*(.38+.57*t)*min(1,t*3.8),.982-.78*sin(min(1,t*1.42)*PI/2)+.49*t**10,
        -.068+cos(a)*.524*min(1,t*4),(.148+.077*sin(t*PI))*(1-t**6)+.003]
    }
    horn(coil,cloth,...Array.from({length:60},(_,i)=>curve(i/59)))
    for(let i=1;i<35;i++){
      const [x,y,z,r]=curve(i/36)
      const k=joint(coil,x,y,z),[nx,ny,nz]=curve((i+1)/36)
      k.quaternion.setFromUnitVectors(V(0,0,1),V(nx-x,ny-y,nz-z).normalize())
      loop(k,i%3?velvet:gold,0,0,0,r*.99,.009)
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
    const spider=is('weaver'),shell=joint(torso,0,.635,-.15)
    ball(shell,velvet,0,-.018,-.233,.459,.423,.58,32)
    ball(shell,cloth,0,.03,.096,.331,.324,.312,24)
    for(const s of sides){
      for(let j=0;j<(spider?4:3);j++){
        const a=s*(.287+.159*j),start=joint(shell,.188*s,-.009,.259-.187*j)
        const dz=(1.33-j)*.361,step=joint(start,a,.43,dz)
        horn(start,cloth,[0,0,0,.083],[a*.48,.263,dz*.45,.067],[a,.43,dz,.048])
        ball(step,darkGold,0,0,0,.077)
        horn(step,black,[0,0,0,.068],[s*.207,-.5,dz*.16,.062],[s*.218,-.92,dz*.25,.026],[s*.151,-1.046,dz*.29,.001])
        horn(step,light,[s*.041,-.013,.038,.012],[s*.226,-.52,dz*.16+.054,.007],[s*.202,-.913,dz*.26+.03,.001])
        gem(step,iris,0,.011,.06,.046,1.36)
        animations.push((t,p,a,h,d)=>{
          const stride=.077*sin(t*2.1+j*2.2)+.246*p-.28*a
          start.rotation.set(stride,.063*sin(t+j)+a*dz,s*(.34*d+.091*stride))
          step.rotation.x=-.91*stride
        })
      }
      for(let i=0;i<3;i++)gem(shell,iris,s*(.087+.058*i),0,.402-.031*i,.038,1.2)
    }
  }
  if(is('lotus','rose')){
    const root=is('rose')
    const blossom=joint(torso,0,.74,0)
    if(root)for(const s of sides)for(let i=0;i<4;i++){
      const d=i*.189-.32
      horn(blossom,darkGold,[s*.08,.29,-.05,.137],[s*(.103+i*.044),-.115,d,.091],
        [s*(.25+i*.066),-.395,d+.094,.043],[s*(.219+.078*i),-.614,d-.054,.024],[s*(.457+.124*i),-.714,d,.001])
    }
    for(let i=0;i<19;i++){
      const a=i*tau/19
      const petal=joint(blossom)
      petal.rotation.y=a
      const leaf=(u,v)=>{
        const w=sin(v*PI)**.74
        return [(u-.5)*w*.247,.016+.121*w+.39*v*v-.055*abs(u-.5),.026+.5*v]
      }
      add(petal,i%2?cloth:velvet,grid(9,13,leaf))
      for(const u of [0,1])trail(petal,i%3?gold:light,t=>leaf(u,t),.0038,14)
      animations.push((t,p,a)=>petal.rotation.x=(i%2 ? .65:.08)+.086*sin(t*1.6+i)-.24*p+.57*a)
    }
    if(!root)for(let i=0;i<5;i++)loop(blossom,i%2?light:gold,0,-.69+.094*i,0,.692-.126*i,.008,PI/2)
    animations.push((t,p,a)=>{blossom.rotation.y=.12*sin(t)+a*.82;blossom.position.y=.749+(root?0:.081*sin(t*2)+.11*p)})
  }
  if(is('sand')){
    for(let i=0;i<7;i++){
      const spiral=joint(torso)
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
    const hook=joint(torso,-.03,.56,-.32)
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
    animations.push((t,p,a)=>cage.rotation.set(.141*sin(5*t)-.34*p+1.22*a,.61*sin(1.84*t),-.063*sin(3*t)))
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
      animations.push((t,p,a,h,d)=>tail.rotation.set(.088*sin(t*1.75)+.27*p,-.16*s+.42*sin(1.81*t)+.43*a,s*(.17*sin(t*2.2+s)+.23*p-.23*a-.51*d)))
    }
  }
  if(is('spore')){
    add(head,velvet,rings([[169,4,4,0],[171,20,19,-1],[173,29,25,-1],[179,23,20,0],[188,12,11,0],[191,.2,.2,0]],52,21))
    for(let i=0;i<21;i++){
      const a=i*tau/21
      ball(head,ivory,23*sin(a),177+1.62*cos(i*2),20*cos(a),2.1,1.1,2.1)
      horn(head,ivory,[8*sin(a),170,8*cos(a),.45],[18*sin(a),171,17*cos(a),.57],[28*sin(a),173,24*cos(a),.16])
    }
  }
  if(is('shrine','maid')){
    const maid=is('maid')
    for(let j=-7;j<=7;j++){
      const a=j*.197
      oval(head,ivory,9*sin(a),(maid?172:169)+3.3*cos(a),7.9*cos(a),1.44,maid?3.13:.78,1.2,-a)
    }
    if(maid){
      ball(head,satin,0,174,-9,7.2,7.2,7.1)
      const apron=(u,v)=>{const a=(u-.5)*1.92,r=.194+.58*(1-v)**1.74
        return [sin(a)*r,.17+.866*v-.042*cos(29*u),cos(a)*r*.69+.06*v]}
      add(torso,ivory,grid(43,22,apron))
      for(let j=0;j<18;j++)ball(torso,ivory,...apron(j/17,.04),.043,.036,.032)
    }else{
      gem(head,light,0,172,9,.9,1.91)
      for(const s of sides)flower(head,s*8.7,167,2,2.4,velvet)
    }
  }
  if(is('rider')){
    if(!is('midnight')){
      neck.position.y+=.117;hair.scale.set(.92,.26,.92)
      for(const s of sides)trail(breast,light,t=>[s*.032*sin(t*tau),.55+.139*t,.026*cos(t*tau)],.003)
    }
    loop(head,light,0,181.7,0,12,.45,PI/2)
    loop(head,gold,0,182.1,0,12.8,.24,PI/2)
    if(!is('midnight'))ball(breast,black,0,.525,0,.122,.038,.113)
    loop(breast,light,0,.555,0,.069,.007,PI/2)
    for(let j=0;j<4;j++)gem(breast,light,0,.56+.011*j,0,.005,1.65)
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
    horn(head,velvet,[s*5,172,0,2],[s*14,184,-2,1.56],[s*13,195,-4,.19])
    for(let i=0;i<3;i++)horn(head,cloth,[s*11,181,-1,1.12],[s*(18+i),186+i*2,-3,1.02],[s*(17+3*i),192+i*2,-4,.21])
    for(let i=-1;i<=1;i++)horn(head,velvet,[s*7,164+i,-1,1.82],[s*14,165+i*2,-3,.89],[s*19,168+i*5,-5,.067])
  }
  if(is('rose','lotus','dancer','bone')){
    for(let j=-4;j<=4;j++){
      const a=j*.294
      flower(head,9*sin(a),174.3+1.6*cos(3*a),8*cos(a),j%2?1.7:2.36,is('bone')?ivory:is('rose')?satin:velvet)
    }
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
  if(is('rider','queen','bishop','dream','horologe','oracle','volt','seal')||has('halo')||trial>=0){
    const halo=joint(torso,0,1.49,-.333)
    const r=design.slot===10||!design.motifs&&design.slot===3?.568:.397
    arc(halo,gold,0,0,0,r,.11,6.14,.013)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      gem(halo,i%3?iris:gold,r*sin(a),r*cos(a),0,.026,2.7)
      if(is('horologe','oracle'))box(halo,i%3?gold:light,r*sin(a),r*cos(a),.01,.017,i%3 ? .07:.144,.014,-a)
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
    animations.push((t,p,a)=>{halo.rotation.z=(is('horologe')?-1:1)*(.16*t+.5*p-1.26*a);halo.scale.setScalar(1+.18*p-.1*a)})
  }

  // Place both hands on the moving grip. Solve the two rigid arm segments from each
  // shoulder to the grip with an outward elbow pole, in chest-local coordinates.
  const down=V(0,-1,0),up=V(0,1,0),delta=V(),pole=V(),bend=V(),axis=V(),target=V(),rotation=new T.Quaternion()
  function reach({s,arm,elbow,palm},goal){
    delta.subVectors(goal,arm.position)
    const r=min(.585,max(.034,delta.length())),u=elbow.position.length(),v=.307
    delta.normalize()
    pole.set(s*.79,-1,-.68).addScaledVector(delta,-pole.dot(delta)).normalize()
    const forward=(r*r+u*u-v*v)/(2*r)
    bend.copy(delta).multiplyScalar(forward).addScaledVector(pole,Math.sqrt(max(0,u*u-forward*forward)))
    axis.copy(elbow.position).normalize()
    arm.quaternion.setFromUnitVectors(axis,bend.normalize())
    axis.copy(delta).multiplyScalar(r).addScaledVector(bend,-u).normalize()
    elbow.quaternion.copy(arm.quaternion).invert().multiply(rotation.setFromUnitVectors(down,axis))
    palm.rotation.set(0,0,0)
  }
  const paired=is('tiger','bee','shears','wolf','harpy','mantis','dancer','butterfly','oracle','sand','beetle')
  const two=is('axe','glaive','scorpion','knight','rider','bone','dream','cat','maid','china','imp','kelpie','python','coral','rose','volt','horologe','oni','ash')
  const staff=is('axe','glaive','scorpion','shrine','bishop','spore','rose','python','coral','volt','imp','horologe','oni','maid','bone','ash','dream')
  const blade=is('fencer','queen','cat','rider','knight','china')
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
      const w=heavy ? .077:is('queen','fencer') ? .023:.043
      const spine=is('cat') ? .109:0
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
      if(is('queen'))loop(polearm,gold,.078,.081,0,.122,.012)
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
    }else if(is('axe','glaive','scorpion')){
      const tip=joint(polearm,0,.694,0)
      for(const s of is('axe')?sides:[-1]){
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
        for(let i=0;i<5;i++)box(paper,i===1?velvet:ivory,s*(.057+.066*((i+1)%2)),-.089*i,.05*j,.157,.076,.012,s*(i%2 ? .64:-.64))
        animations.push((t,p,a)=>paper.rotation.z=s*(j*.37+.146*sin(3*t+j)+.55*a))
      }
      const bow=joint(arms[0].palm,0,-.066,0)
      for(const s of sides)horn(bow,darkGold,[0,0,0,.016],[s*.322,.119,0,.019],[s*.665,-.009,0,.006])
      rod(bow,light,.002,[-.665,-.009,0],[0,-.033,0],[.665,-.009,0])
    }else if(is('imp','coral','volt','horologe')){
      const fork=joint(polearm,0,.724,0)
      crescent(fork,is('horologe')?1.04:.71)
      gem(fork,ivory,0,.092,0,.061,4.91)
      gem(fork,light,0,.131,.052,.019,8.1)
      if(is('horologe'))crown(fork,0,.074,0,.188)
      if(is('volt'))for(const s of sides)rod(fork,light,.012,[0,0,0],[s*.139,.22,0],[s*.084,.18,0],[s*.161,.354,0])
    }else if(is('rose','spore')){
      flower(polearm,0,.736,0,.177,satin)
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
      if(seam)animations.push((t,p,a)=>grip.rotation.y=s*(.34+.38*p-.91*a))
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
      crescent(grip,.81)
      grip.rotation.x=-1.04
      const sash=joint(grip,0,.017,-.036)
      const curve=(u,v)=>[s*(.1+v*.54+.27*sin(6*v)),.187*cos(v*5)-v*.51,.33*sin(v*6)+u*.136-.49*v]
      add(sash,s===-1?cloth:velvet,grid(4,30,curve))
      for(const u of [0,1])trail(sash,gold,t=>curve(u,t),.005)
      animations.push((t,p,a)=>sash.rotation.y=s*(.31*sin(t*2)+.33*p-.77*a))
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
        if(is('seal'))box(chip,ivory,0,.234,0,.054,.165,.007)
        else gem(chip,light,0,.216,0,.022,2.1)
      }
      animations.push((t,p,a)=>{orbit.rotation.set(1.3+sin(t)*.46,t*.91+a*1.49,-s*t*1.4);orbit.scale.setScalar(1+.46*p-.25*a)})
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

  const swing=V()
  animations.push((t,p,a,h,d,move,beat,aim)=>{
    const follow=move.endsWith('_pursuit'),release=move.includes('_burst')||move.includes('_limit')||move.startsWith('phase_')
    const off=(follow?-1:1)*cos(beat*PI),breath=sin(1.7*t+design.slot*.77)
    const recoil=sin(beat*PI)**2
    a*=1-recoil*(ranged ? .55:.34)
    p+=recoil*.27
    const side=heavy ? .92:is('cat','dancer','ash','maid','tiger','shears','fox')?1.21:.64
    const cut=off*(p*.8-a)*side
    const thrust=is('fencer','glaive','scorpion','imp','coral','queen','volt','horologe','rider')
    const overhead=is('axe','oni','knight','bone','dream','ash')
    const change=move.endsWith('_skill') ? .44:release?.28:0
    const y=(two ? .061:.105)+.045*sin(design.slot*3.8+design.zone)
    breast.rotation.y=-.117+.137*sin(design.zone+design.slot)+.085*breath+cut*(ranged ? .46:.99)
    breast.rotation.x=.05*breath-.17*p+(heavy ? .39:.219)*a-.193*h+.61*d
    breast.rotation.z=.031*breath-.13*cut+.086*h
    neck.rotation.y=-breast.rotation.y*.64
    if(flying)breast.rotation.x+=.118*a
    const tilt=is('garnet','foundry','axe','glaive','scorpion')?.093:two&&is('horologe','rose','volt','python','imp') ? .058:two?0:.327
    const handY=y+.024*breath+.17*p+(overhead ? .088:.154)*a+.1*change
    polearm.position.set(tilt+cut*.112,handY,.325+.151*a-.023*p)
    const x=torso.parent.scale.y>1.5&&is('coral','queen')?1.09:is('axe','glaive','scorpion','garnet','foundry')?1.82:is('ash','maid','kelpie')?1.22:is('cat')?-.94:is('horologe','rose','volt','python','imp') ? .982:overhead ? .73:is('rider') ? .48:.4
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
    const held=blade||staff||is('kelpie')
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
        const extent=is('gorgon') ? .541:paired ? .467:.412
        const high=is('gorgon') ? .065:cast ? .26:.064
        const phase=paired?s*off:1
        const draw=is('weaver')&&s<0
        target.set(s*(extent+.052*breath+.16*p-(cast ? .12:.346)*a),
          high+.052*sin(2*t+s)+p*.169+.138*a+.048*phase+(release ? .136:0)*p,
          .188+(.285+.092*phase)*a-.16*p+(draw ? .118:0))
      }
      reach(arm,target)
    }
    hair.rotation.z=.047*sin(2*t)+.109*cut
  })
  const orbit=is('rose','spore','lotus','butterfly','oracle')?1:is('horologe','sand','weaver','python')?-1:0
  const lift=is('volt','seal','weaver')?0:is('kelpie','python')?-.48:is('lotus','rose','oracle','spore')?1.16:.53
  return {ranged,flying,heavy,key:design.key,orbit,arc:lift}
}
