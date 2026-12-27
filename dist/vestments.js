import {cuirass} from './armor.js'
import {scarletSurface} from './hizuki-silk.js'
import {scarletBody} from './hizuki-body.js'
import {moonDress} from './fox.js'
import {PI,tau,sin,cos,abs,min,max,exp,lerp,fade,sample,grid,rings,ellipsoid} from './geometry.js'
import {rosette,seam} from './atelier.js'

const sides=[-1,1]
const sq=x=>x*x
// y, half width, half depth, offset. A single continuous surface from waist
// to neck is shared by the lining, neckline, stays, piping and jewels.
const torsoRows=[
  [-.125,.158,.124,-.006],[-.065,.168,.121,-.009],[.013,.139,.104,-.002],
  [.091,.111,.085,.004],[.158,.102,.076,.003],[.218,.109,.079,.001],
  [.263,.127,.091,.006],[.306,.144,.106,.014],[.342,.147,.105,.011],
  [.38,.14,.085,.002],[.408,.149,.065,-.001],[.427,.149,.057,-.001],
  [.448,.111,.052,-.004],[.472,.049,.041,-.004],[.49,.039,.039,-.003],[.57,.041,.041,.001]
]
function jewelry(o,{add,ball,gem,metal,iris,ivory},x,y,z,r){
  for(let i=0;i<4;i++)add(o,metal,ellipsoid(0,r*.91,0,r*.21,r*.86,r*.19,10).rotateZ(i*PI/2).translate(x,y,z))
  gem(o,metal,x,y,z,r,1.32)
  gem(o,iris,x,y,z+.33*r,r*.78,1.37)
  ball(o,ivory,x-.21*r,y+.34*r,z+.679*r,r*.126)
}
function headdress(c){
  const {head,look,metal,guard,ivory,iris,silk,lining,velvet,crimson,light,add,ball,horn,loop,gem,trail,beads,joint,animations}=c
  const {key,cut}=look
  const ice=key==='bishop',mage=key==='oracle',empress=key==='queen'
  const holy=key==='bishop'||key==='raven'||key==='frost',marine=cut==='shell'
  const floral=['grove','rose','herbarium','myrtle','dancer','queen','lotus','nymphaea','bone','brimstone','laurel'].includes(key)
  const clock=key==='horologe'||key==='gear',vampire=key==='queen'||key==='claret'||key==='ruby'
  const inset=vampire?crimson:iris
  if((c.tiara||clock)&&!empress&&key!=='dancer'){
    const band=(a,d=0,y=0)=>[sin(a)*(9.1+d),171.36+1.34*sin(a)**2+y,cos(a)*(10.54+d)-.67]
    for(const h of [0,1.11])trail(head,metal,t=>band((t-.5)*2.85,0,h),.142,57)
    for(let i=-4;i<=4;i++){
      const a=i*.281,s=i>=0?1:-1
      const peak=(ice?9.48:holy?5.97:clock?3.62:mage?2.09:vampire?2.78:3.11)*(i%2?.62:1)*(1-.102*abs(i))
      const leaf=(u,v)=>{
        const width=(ice?.069:mage?.089:.12)*sin(PI*v)**.73
        const angle=a+width*(u*2-1)+s*.116*v*abs(a)
        return band(angle,.51+.82*v+1.07*sin(v*PI)*sin(PI*u),peak*v+.47)
      }
      if(!ice)add(head,holy?ivory:guard,grid(7,13,leaf))
      else gem(head,i%2?metal:inset,...leaf(.5,.8),.348,4.13)
      for(const u of [0,1])trail(head,metal,t=>leaf(u,t),.091,14)
      gem(head,i%2?ivory:inset,...band(a,.67,1.27),.559,1.42)
      ball(head,ice?ivory:metal,...leaf(.5,1),ice?.33:.24)
    }
    const jewel=clock?2:holy?1.55:1.22
    for(const s of sides){
      trail(head,metal,t=>band(s*.81*t,1.11,-.2-2.21*(1-t)**2),.096,23)
      beads(head,ivory,t=>band(s*(.21+t*.86),.844,-.335-1.08*sin(PI*t)),.107,17)
    }
    jewelry(head,c,0,170.24,10.82,jewel)
    if(mage){
      for(const s of sides)trail(head,metal,t=>band(s*t*1.32,1.14,-.44-2.33*sin(PI*t)),.067,25)
      gem(head,iris,0,168.89,11.12,.46,2.72)
    }
    if(clock)for(const r of [2.71,3.16]){
      loop(head,metal,0,175.1,11.07,r,.18)
      for(let j=0;j<12;j++)gem(head,j%3?metal:inset,r*cos(j*PI/6),175.1+r*sin(j*PI/6),11.08,.279,1.66)
    }
  }
  // Hairpins, tassels and ribbons follow the knots at the temples.
  for(const s of sides){
    if(floral||vampire||cut==='obi'||cut==='shrine'){
      const pin=joint(head,s*8.2,169.81,3.119)
      pin.rotation.y=s*.699
      const bloom=vampire||key==='dancer'?crimson:key==='rose'?ivory:floral?lining:silk
      rosette(pin,[0,0,0],empress&&s===-1?3.51:2.39,[0,0,s*.511],c,bloom,velvet)
      if(empress||key==='dancer'){
        rosette(pin,[s*2.83,1.61,-.31],1.539,[.22,.21*s,-s*.71],c,bloom,c.wine)
        for(let j=0;j<5;j++)horn(pin,j%2?metal:lining,[0,.4,0,.12],[s*(3.5+j*.25),3.82-j,-1,.66],
          [s*(4.19+j*.51),7.11-j*1.8,-2.7,.021])
      }
      for(let j=0;j<3;j++){
        const h=6+2.61*j
        horn(pin,j%2?metal:bloom,[0,0,0,.08],[s*(3+j),2.46-j,0,.51],[s*(5+j),3.61-j,-1.7,.049])
        const line=t=>[s*(1.79+.472*j+.53*sin(t*3)),1.51-t*h,-.86+.312*j]
        trail(pin,metal,line,.084,17)
        for(let i=1;i<6;i++)ball(pin,i%2?ivory:metal,...line(i/6),.212)
        gem(pin,inset,...line(1),.47,2.19)
      }
      if(cut==='shrine'||vampire){
        const knot=joint(pin,1.15*s,-1,-1.81)
        const silkEnd=(u,v)=>[s*(2.19*sin(9*v)+10*v)+(u-.5)*2.32,-29*v+2.11*u*v**5,-6.3*v+1.21*cos(8*v)]
        add(knot,vampire?crimson:lining,grid(8,32,silkEnd))
        for(const u of [0,1])trail(knot,metal,t=>silkEnd(u,t),.068,41)
        animations.push((t,p,a)=>knot.rotation.set(.24+.19*sin(t*2.16+s)+.49*a,s*.19,s*(.18+.14*cos(t*1.87)+.44*p)))
      }
    }
    if(key==='laurel'||key==='hyacinth'||key==='nymphaea'||key==='spore'||key==='butterfly'||key==='basilisk'){
      const wreath=key==='laurel',violet=key==='hyacinth',bloom=key==='nymphaea'||key==='spore'
      if(s<0||wreath||violet){
        const flower=wreath?(c.trial===1?ivory:c.trial===2?velvet:crimson):violet||bloom?lining:metal
        const crest=joint(head,s*8.16,key==='spore'?169:171,4.62)
        crest.rotation.y=s*.571
        for(let i=0;i<(wreath?4:2);i++){
          const x=wreath?-i*2.29*s:s*2.31*i,y=wreath?i*1.31:i*1.18
          rosette(crest,[x,y,0],i?1.63:2.751,[.064,.21*s,-s*.563],c,flower,velvet)
          for(const j of sides)horn(crest,metal,[x,y,0,.137],[x+1.346*j,y+1.824,0,.57],[x+2.751*j,y+3.17,-.711,.027])
        }
        if(violet||bloom)for(let j=0;j<4;j++){
          const p=[1.19*s,-4.24-1.964*j,1.13+j*.23]
          gem(crest,j%2?iris:ivory,...p,.408,1.96)
          loop(crest,metal,...p,.791,.098)
        }
      }
    }
    if(key==='dancer'){
      loop(head,metal,s*8.02,157.32,2.08,2.36,.151,.12,s*.376)
      gem(head,iris,s*8.02,154.92,2.11,.423,2.8)
    }
    if(marine||holy||key==='oracle'||key==='volt'||key==='thread'){
      for(let i=0;i<3;i++){
        const tip=joint(head,s*8.78,169,-.1)
        tip.rotation.z=-s*(.28+i*.567)
        loop(tip,metal,0,2.34,1.27,1.31,.121)
        gem(tip,i===1?iris:ivory,0,4.26,1.25,.647,3.24)
        gem(tip,light,0,5.81,1.29,.25,1.71)
      }
    }
  }
}
export function vestments(c){
  const {look,breast,arms,head,skin,metal,silk,lining,lace,guard,crimson,wine,ivory,iris,velvet,cloth,black,
    add,ball,horn,trail,joint,loop,gem,beads,animations,seed}=c
  const {cut,build,key}=look
  const plate=cut==='plate',shell=cut==='shell',kimono=cut==='shrine'||cut==='obi'
  const heavy=plate||cut==='fur',dancer=cut==='dancer'||cut==='harness'
  const royal=cut==='gala',flower=cut==='leaf'||cut==='feather'
  const rose=cut==='rose',maid=cut==='maid',high=cut==='china'||key==='maid'
  const moon=key==='moonfox',queen=key==='queen',clock=key==='horologe'
  const mage=cut==='star',ice=key==='bishop',performer=key==='dancer'
  const feminine=build==='regal',slender=build==='slim',athletic=build==='strong'
  const breadth=athletic?1.047:slender?.946:build==='lithe'?.985:1
  const fulness=feminine?1.23:slender?.69:build==='lithe'?.83:1
  const point=(a,y,lift=0)=>{
    const [w,d,z]=sample(torsoRows,y),s=sin(a),f=cos(a),m=abs(s),fr=fade(f,0,.64)
    const waist=exp(-sq((y-.152)/.109)),round=exp(-sq((y-.321)/.052))*fr
    const size=lift+.0023*fr*exp(-sq((y-.43+.013*m)/.007))
    const x=s*(w*(breadth-.041*waist*+feminine)+.007*round*fulness+size)
    const rise=(moon?.054:feminine?.049:.043)*exp(-sq((m-.459)/.41))-.018*exp(-sq(m/.102))
    const depth=z+(d+size)*f+round*fulness*rise+.006*waist*fr
    return [x,y-.006*fade(m,.51,1)*fade(y,.4,.43),depth]
  }
  if(c.scarlet){
    scarletBody(c,scarletSurface)
    return moonDress(c,scarletSurface)
  }
  // Skin remains continuous at the shoulder socket for overhead gestures.
  add(breast,skin,grid(92,78,(u,v)=>point((u-.5)*tau,lerp(dancer?-.04:.237,.542,v)),true))
  if(moon){
    moonDress(c,point)
    return sleeves(c)
  }
  headdress(c)
  const lower=a=>dancer?.228+.021*abs(sin(a))-.014*cos(2*a):-.053+.08*abs(sin(a))-.013*cos(a)
  const neckline=a=>{
    const m=abs(sin(a)),f=cos(a),front=fade(f,.05,.9)
    if(key==='minuet')return .342+.035*abs(sin(a*2))-.016*m
    if(high)return .459-.052*m**3
    if(kimono)return .447-front*(cut==='shrine'?.063:.108)*max(0,1-1.5*m)-.047*m**3
    if(mage||ice||performer||clock||queen||flower||shell){
      const low=clock?.259:queen||shell?.268:ice||mage?.285:flower?.279:.293
      const crest=.371+(ice?.008:performer?.004:0)
      return lerp(.309+.018*m,low+(crest-low)*fade(m,0,.443)**.68-.05*fade(m,.5,1),fade(f,.14,.69))
    }
    const dip=royal||rose?.042:heavy?.017:.029
    return lerp(.35-.028*cos(a),.353+(.016+dip*.35)*sin(m*PI)-dip*exp(-sq(m/.177)),front)-.015*m**4
  }
  const dress=(a,v,d=0)=>{
    const y=lerp(lower(a),neckline(a),v)
    const ripple=.0019*sin(a*18+y*6)*fade(y,.28,.06)
    return [...point(a,y,(heavy?.011:.0058)+d+ripple),.5+.489*sin(a),.015+.969*v]
  }
  add(breast,ice||clock?lining:silk,grid(116,84,(u,v)=>dress((u-.5)*tau,v),true))
  if(c.landing)cuirass(c,point,neckline)
  // Deep tonal side panels narrow the waist and widen at the hip.
  for(const s of sides){
    if(!dancer){
      const stay=(u,v)=>{
        const bias=.63-.224*sin(v*PI)+.274*v**3
        const a=s*(bias+u*(1.39-.38*v))
        return [...dress(a,.015+v*(.84+.143*u),.0024).slice(0,3),u,v]
      }
      seam(c,breast,lining,metal,stay,38,22,.00175)
      if(!kimono)for(let j=0;j<8;j++)ball(breast,metal,...stay(.042,.127+j*.083).slice(0,3),.0034,.004,.0039,8)
    }
    if(kimono){
      const lapel=(u,v)=>{
        const a=s*(1.41-2.24*v+.354*(u-.5))
        return [...point(a,.436-.291*v-.021*u,.0096+(s>0?.0046:0)),u,v]
      }
      seam(c,breast,cut==='shrine'?ivory:lining,metal,lapel,49,10)
      if(s>0)for(let i=0;i<8;i++){
        const [x,y,z]=lapel(.437+.24*sin(i*3.67),.18+.097*i)
        for(let j=0;j<5;j++){
          const a=j*tau/5
          ball(breast,key==='sakura'?ivory:i%2?crimson:metal,x+.0041*sin(a),y+.0041*cos(a),z+.0027,.0031,.0036,.0019,7)
        }
      }
      const obi=(u,v)=>{
        const a=(u-.5)*tau,h=.061+.094*v+.01*cos(a*2)
        return [...point(a,h,.018+.003*cos(v*16)),u,v]
      }
      if(s===1){
        add(breast,lining,grid(72,17,obi,true))
        for(const v of [.058,.152,.61,.94])trail(breast,metal,t=>obi(t,v).slice(0,3),v===.61?.004:.0018,82)
        jewelry(breast,c,0,.116,.121,.02)
      }
    }else if(plate||cut==='scale'){
      const outer=c.plate(breast,s,[s*.096,.234,.079])
      for(let i=0;i<3;i++){
        const scale=(u,v)=>{
          const a=s*(.009+u*1.64),q=.054*sin(u*PI)+.129*u
          return [...dress(a,min(1,.36+.132*i+.239*v+q),.005+.005*i+.009*(1-v)**2).slice(0,3),u,v]
        }
        add(outer,i===1?guard:silk,grid(32,10,scale))
        for(const v of [.01,.117])trail(outer,metal,t=>scale(t,v).slice(0,3),v<.1?.003:.0016,35)
      }
    }else if(!high){
      const strap=(u,v)=>{
        const a=s*(.778+.248*v+(.102+.07*v)*(u-.5))
        const [x,y,z]=point(a,lerp(neckline(a),.449,v),.009)
        return [x+.001*s*v,y,z-.009*v**6,u,v]
      }
      if(mage||ice||clock){
        const halter=(u,v)=>{
          const a=s*(.859+.369*v+(u-.5)*(.19+.227*v))
          return [...point(a,.347+.139*v,.008+.002*sin(PI*u)),u,v]
        }
        seam(c,breast,lining,metal,halter,29,8,.00151)
      }else if(!dancer&&!flower&&!shell&&!performer&&!queen)seam(c,breast,lace,royal||rose?metal:null,strap,25,5,.0014)
      if(!dancer&&!flower){
        const rows=rose||royal?3:2
        for(let j=0;j<rows;j++){
          const chain=t=>{
            const a=s*(.024+1.18*t),y=.24+.037*t-.086*sin(t*PI*.87)-.032*j
            return point(a,y,.014+j*.003)
          }
          trail(breast,j%2?metal:ivory,chain,j%2?.00168:.00127,32)
          beads(breast,j?metal:ivory,chain,j===1?.0029:.0023,22)
          gem(breast,j===0?iris:metal,...chain(.436),.0051,1.77)
        }
      }
    }
  }
  // Let the materials meet at different seams on each garment.
  for(const s of sides){
    if(rose||cut==='lace'||cut==='stay'||cut==='harness'){
      const dark=rose||cut==='lace'
      for(let i=0;i<(dark?7:3);i++){
        const strap=t=>{
          const y=(dark?.042:.235)+i*(dark?.026:.019)+.036*t
          return point(s*(.229-.458*t),y,.016+.0012*sin(PI*t))
        }
        trail(breast,dark?velvet:metal,strap,dark?.00244:.0037,13)
        ball(breast,metal,...strap(0),.0043)
      }
      if(rose||queen)for(let j=0;j<12;j++){
        const a=(.193+j*.088)*s
        const lace=t=>point(a+s*.085*t,neckline(a)+.014*sin(t*PI),.014)
        trail(breast,black,lace,.00203,11)
        ball(breast,j%3?wine:metal,...lace(.5),.0024)
      }
    }
    if(shell||flower||cut==='scale'){
      const leaf=cut==='leaf'
      for(let j=0;j<(leaf?6:4);j++){
        const petal=(u,v)=>{
          const a=s*(.136+.196*j+v*(.15+.064*j))+(u-.5)*(.417-.027*j)*sin(v*PI)**.69
          const height=key==='rose'?.022:shell?.013:leaf?.048:.027
          const y=.231+j*.008+v*(neckline(a)-.231-j*.008+height+.012*cos(3*j))
          return [...point(a,y,.012+.005*j+.012*sin(u*PI)*sin(v*PI)),u,v]
        }
        add(breast,j%2?lining:silk,grid(10,17,petal))
        for(const u of [0,.5])trail(breast,u?metal:velvet,t=>petal(u,t).slice(0,3),.00166,24)
        if(shell)ball(breast,ivory,...petal(.5,.916).slice(0,3),.0058)
      }
    }
    if(cut==='star'||royal||maid||cut==='china'||plate){
      const edging=(u,v)=>{
        const a=s*(.061+1.71*v+.183*(u-.5))
        const h=maid?(key==='minuet'?.326+.029*v:.298+.128*v):plate?.427-.12*v+.023*cos(v*PI*2):.46-.178*v+.033*sin(v*2*PI)
        return [...point(a,h+(u-.5)*.047,.016+(maid?.012:.004)*sin(PI*u)+.005*cos(v*63)),u,v]
      }
      seam(c,breast,maid?ivory:plate?guard:lining,metal,edging,65,9,.00168)
      for(let i=0;i<9;i++)ball(breast,i%3?ivory:iris,...edging(.5,i/10).slice(0,3),.0038)
    }
    if(cut==='fur'||cut==='feather'){
      for(let j=0;j<22;j++){
        const f=j/21,x=.06+.086*f,y=.419+.029*sin(f*PI*1.36),z=-.043+.069*f
        horn(breast,j%3?cut==='fur'?ivory:silk:lining,[s*x,y,z,.015],
          [s*(x+.05),y+.029,z,.022],[s*(x+.05+.062*f),y+.04-.081*f+.029*sin(j*5.3),z+.01,.0005])
      }
    }
    if(cut==='dancer'||cut==='harness'||key==='dancer'){
      for(let j=0;j<3;j++){
        const chain=t=>point(s*(.15+1.67*t),.258-.142*sin(PI*t*.83)-j*.028,.018)
        trail(breast,metal,chain,.0017,47)
        for(let k=1;k<10;k+=2)gem(breast,k%3?metal:iris,...chain(.095*k),.0059,1.97)
      }
    }
  }
  // Scalloped openwork, a matching choker, and a tiny suspended stone.
  const laceEdge=rose||cut==='lace'||maid
  if(laceEdge||flower||shell){
    const border=(u,v)=>{
      const a=(u-.5)*tau,w=.5+.5*cos(a*(flower?26:52))
      const h=neckline(a)-.012+(flower?.014+.031*w:.017+.009*w)*v
      return [...point(a,h,.009+.005*v*v),u*4,.989-.187*(1-v)]
    }
    add(breast,laceEdge?lace:lining,grid(220,12,border,true))
    trail(breast,laceEdge?velvet:metal,t=>border(t,.98).slice(0,3),.00124,312)
  }
  if(mage||ice||queen||performer||clock||key==='rose'||shell){
    // A thin double border follows the cut of each bodice instead of spanning the cleavage.
    for(const s of sides){
      const edging=(u,v)=>{
        const a=s*1.57*u
        return [...point(a,neckline(a)-.016+.019*v,.012+.003*sin(PI*v)),u,v]
      }
      add(breast,queen?wine:ice?guard:lining,grid(52,7,edging))
      for(const v of [0,1])trail(breast,metal,t=>edging(t,v).slice(0,3),.0016,69)
      const line=t=>edging(.023+.749*t,.52).slice(0,3)
      beads(breast,shell||ice?ivory:metal,line,.00233,23)
    }
  }
  if(key==='ember'||key==='horologe'||key==='amber'||key==='solstice'||key==='rider'){
    const height=key==='solstice'||key==='rider'?.386:.314
    for(let i=0;i<12;i++){
      const a=i*PI/6
      const petal=(u,v)=>{
        const w=(u-.5)*sin(v*PI)**.71,k=.015+v*(i%2?.021:.047)
        return point(k*sin(a)*4.65+w*.076*cos(a),height+k*cos(a)-.011*w*sin(a),.023+.004*sin(PI*u))
      }
      add(breast,i%3?metal:ivory,grid(6,12,petal))
    }
    jewelry(breast,c,...point(0,height,.024),.016)
  }
  if(!kimono){
    trail(breast,metal,t=>dress(t*tau,1,.002).slice(0,3),heavy?.003:.0018,121)
    jewelry(breast,c,0,neckline(0)+.002,point(0,neckline(0),.016)[2],plate?.021:.013)
  }
  const collar=(u,v)=>{
    const a=tau*u,frill=maid||royal&&!ice||cut==='china'
    const y=.466+.034*v-(mage||ice||clock?.04:.014)*cos(a)*(1-v)
    const r=.002*cos(26*a)+v*v*(frill?.012:.002)
    return [...point(a,y,.005+r),u,.99-.298*(1-v)]
  }
  if(!kimono&&(!shell||key==='coral')&&!flower){
    add(breast,lace,grid(120,12,collar,true))
    for(const v of [.07,.92])trail(breast,metal,t=>collar(t,v).slice(0,3),.00165,106)
  }
  for(const s of sides){
    const chain=t=>point(s*t*1.41,.431+.048*t**.79,.009)
    trail(breast,metal,chain,.00145,31)
    if(royal||shell||flower||kimono)beads(breast,ivory,chain,.0037,22)
    const earring=joint(head,s*7.54,160.1,1.39)
    const len=4.4+(seed%4)*.77
    loop(earring,metal,0,-.84,0,.72,.094)
    beads(earring,metal,t=>[0,-1.31-(len-1.31)*t,0],.16,10)
    gem(earring,iris,0,-len,0,.53,2.06)
    ball(earring,ivory,.05,-len+.28,.3,.145)
    animations.push((t,p,a,h)=>earring.rotation.set(.15*sin(t*2.4+s)+.55*a-.26*p,.21*sin(t*3),s*(.11+.063*sin(t*2.7)+.21*a+.42*h)))
  }
  jewelry(breast,c,...point(0,.43,.012),.011)
  gem(breast,iris,...point(0,.412,.013),.0051,1.67)
  if(rose||key==='queen'){
    jewelry(breast,c,0,.474,.061,.017)
    for(const s of sides){
      const cord=t=>point(.56*s*t,.472-.11*t,.011)
      trail(breast,velvet,cord,.0054)
      trail(breast,metal,t=>point(.56*s*t,.472-.11*t,.017),.0012)
    }
  }
  sleeves(c)
}

function sleeves(c){
  const {look,breast,arms,skin,metal,silk,lining,lace,guard,crimson,ivory,velvet,iris,
    add,ball,horn,trail,joint,gem,animations}=c
  const {key,cut}=look
  const plate=cut==='plate',rose=cut==='rose',royal=cut==='gala',maid=cut==='maid'
  const shell=cut==='shell',flower=cut==='leaf'||cut==='feather',kimono=cut==='shrine'||cut==='obi'
  const heavy=plate||cut==='fur',high=cut==='china'||key==='maid'
  // Each shoulder and arm is built over the same tapered limb.
  for(const item of arms){
    const {s,arm,elbow}=item
    const rows=[[-.32,.012,.015,0,s*.027],[-.292,.031,.034,0,s*.027],
      [-.248,.035,.037,0,s*.024],[-.153,.041,.046,.002,s*.017],[-.064,.047,.05,0,s*.008],
      [-.009,.052,.055,0,0],[.022,.045,.046,0,-s*.008],[.04,.024,.03,0,-s*.016],[.043,.004,.004,0,-s*.02]]
    if(key==='briar')for(const row of rows)row[4]=0
    const exposed=!(high||cut==='shrine'||royal&&key!=='bishop'||plate)
    ball(breast,exposed?skin:silk,arm.position.x*.91,.407,.002,.055,.043,.051,25)
    add(arm,exposed?skin:silk,rings(rows,30,39))
    add(elbow,skin,rings([[-.253,.021,.023],[-.21,.023,.025],[-.112,.032,.036],[-.061,.037,.039],[0,.032,.034],[.025,.014,.016]],28,27))
    if(key==='moonfox')continue
    if(['coral','horologe','bishop','queen','rose','oracle'].includes(key)){
      const sleeve=(u,v)=>{
        const a=u*tau,y=-.303+.198*v+.013*cos(a*3)*v
        const [w,d,z,x]=sample(rows,y)
        return [x+(w+.002)*sin(a),y,z+(d+.003)*cos(a),u,v]
      }
      add(arm,c.roseScale||(key==='rose'?silk:key==='horologe'?guard:lining),grid(46,19,sleeve,true))
      for(const v of [.868,.99])trail(arm,metal,t=>sleeve(t,v).slice(0,3),.00183,54)
    }
    if(cut==='fur'){
      for(let j=0;j<24;j++){
        const a=j*tau/24
        horn(arm,j%3?ivory:lining,[.029*s*sin(a),.03,.038*cos(a),.008],
          [.061*s*sin(a),.002,.064*cos(a),.015],[.074*s*sin(a),-.064-.026*sin(7*a),.076*cos(a),.0005])
      }
    }else if(kimono||maid||royal&&key!=='bishop'){
      const puff=maid||royal
      const sleeve=(u,v)=>{
        const a=u*tau,r=puff?.052+.036*sin(PI*v)**.68:.056+.03*v*v
        const ripple=.0041*cos(a*17)*sin(v*PI)
        return [s*.021*v+(r+ripple)*sin(a),(key==='minuet'?-.047:.014)-v*(puff?.195:.286),cos(a)*(r+ripple),u,1-v]
      }
      add(arm,cut==='shrine'?ivory:silk,grid(70,26,sleeve,true))
      if(maid){
        const ruffle=(u,v)=>{
          const a=u*tau,r=.054+v*(.026+.0075*cos(19*a))
          return [r*sin(a),(key==='minuet'?-.051:.009)+v*(.017+.011*cos(19*a)),r*cos(a),u,v]
        }
        add(arm,lace,grid(84,7,ruffle,true))
        trail(arm,metal,t=>ruffle(t,1),.0014,92)
      }
      for(const v of [.83,.965])trail(arm,puff?ivory:velvet,t=>sleeve(t,v).slice(0,3),.005,80)
    }else{
      const cuff=(u,v)=>{
        const a=tau*u,y=-.13+.047*v+.009*cos(a*3)
        const [w,d,,x]=sample(rows,y)
        return [x+(w+.003)*sin(a),y,(d+.005)*cos(a),u,.984-.184*v]
      }
      add(arm,lace,grid(60,9,cuff,true))
      if(rose)for(const j of [-1,1])trail(arm,velvet,t=>{
        const a=tau*t*j,y=-.116-.137*t
        const [w,d,,x]=sample(rows,y)
        return [x+(w+.001)*sin(a),y,(d+.003)*cos(a)]
      },.0029)
      else for(const v of [0,1])trail(arm,metal,t=>cuff(t,v).slice(0,3),.002,69)
      gem(arm,iris,s*.061,-.113,.013,.0095,1.48)
    }
    if(rose||kimono||maid||flower||shell){
      const node=joint(arm,s*.053,-.108,.015)
      node.rotation.y=s*.888
      if(rose||flower||maid)rosette(node,[0,0,0],rose?.02:.026,[0,0,0],c,rose?crimson:silk,velvet)
      else jewelry(node,c,0,0,.007,.013)
      if(kimono)for(let j=0;j<2;j++)trail(arm,metal,t=>{
        const a=t*tau,r=.066+.009*j
        return [s*.011+r*sin(a),-.097-.022*j+.009*cos(2*a),r*cos(a)]
      },.0023,44)
    }
    const armlet=(u,v)=>{
      const a=tau*u,base=.026+.017*v+.01*v**5+.004*(1-v)**7
      const y=-.238+.187*v+.025*v*v*cos(2*a)+.005*cos(a*3)
      return [base*sin(a),y,(base+.002)*cos(a),u,v]
    }
    if(cut==='star'||key==='bishop'||key==='dancer'){
      const veil=joint(arm,s*.055,-.106,-.006)
      const fall=(u,v)=>{
        const w=(u-.5)*(.059+.255*v)+.023*sin(PI*v*3)
        return [s*(w+.071*v+.044*sin(5*v)), -v*(.436+.062*cos(u*5)+.11*u),
          -.029-.264*v+.071*v*cos(u*13+v*4),u,1-v]
      }
      add(veil,silk,grid(36,27,fall))
      for(const u of [0,1])trail(veil,metal,t=>fall(u,t).slice(0,3),.00187,33)
      trail(veil,metal,t=>fall(t,1).slice(0,3),.0021,41)
      item.veil=veil
    }
    if(kimono||royal&&key!=='bishop'){
      const sleeve=(u,v)=>{
        const a=u*tau,r=.046+(kimono?.069:.036)*(1-v)**1.5+.005*cos(14*a)
        return [r*sin(a),-.239+.259*v,-(kimono?.068:.033)*(1-v)+r*cos(a),u,v]
      }
      const cuff=joint(elbow)
      if((s<0?c.landing?.right:c.landing?.left)==='floor'){
        animations.push((t,p,a,h,d,move,beat,aim,low)=>cuff.scale.set(1-.41*low,1-.35*low,1-.41*low))
      }
      add(cuff,cut==='shrine'?ivory:silk,grid(48,24,sleeve,true))
      for(const v of [.03,.081])trail(cuff,lining,t=>sleeve(t,v).slice(0,3),.005,54)
    }else{
      const glove=c.roseScale||(maid||cut==='silk'||cut==='gala'||key==='queen'?lace:guard)
      if(key==='dancer'){
        for(const v of [.054,.114,.72])trail(elbow,metal,t=>armlet(t,v).slice(0,3),.0032,47)
        continue
      }
      add(elbow,glove,grid(48,25,armlet,true))
      for(const v of [.025,.128,.879,.989])trail(elbow,metal,t=>armlet(t,v).slice(0,3),.0022,54)
      for(const j of sides)trail(elbow,metal,t=>armlet(.5+j*t*.92,t).slice(0,3),.0015,48)
      if(heavy)jewelry(elbow,c,0,-.079,.047,.016)
    }
  }
}
