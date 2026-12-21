import {sin,cos,abs,max,exp,PI,tau,lerp,fade,sample,grid,rings} from '../../../../dist/geometry.js'
import {material,part,line,trim,bead,sweep,series,circle,sq,sides,skin,leather,velvet,lining,wine,dark,gold,brass,edge,
  hips,head,neck,knot,limbs,train,torso,legSkin,armSkin} from './rig.mjs'
import {cast,lathe,loft} from './sculta.mjs'
const complexion=material('Complexion',0xffffff,skin.roughness,0,null,true),
  wrap=material('Bodice',0xfff3f6,.605,.012,'c01-bodice',true),
  robe=material('Sleeve',0xf9eef5,.624,.028,'c02-sleeves',true),
  collar=material('Gold_vines',0xfff8fa,.55,.065,'c01-bodice'),
  cuff=material('Cuff',0xfff7f4,.58,.045,'c02-sleeves'),
  obi=material('Camellia',0xfffbfc,.55,.065,'a04-obi'),
  skirt=material('Brocade',0xf5e6ef,.69,.023,'c03-skirt',true),
  shoe=material('Kid',0xfff7f8,.51,.11,'c04-boots',true),
  pouch=material('Saddle_leather',0xfff6ef,.62,.038,'a03-keeper'),
  sole=material('Sole',0x231520,.52,.13)
const px=(p,x,y,tone=1)=>[...p.slice(0,3),x/1254,y/1254,tone,tone,tone]
const soft=(x,k)=>Math.sign(x)*abs(x)**k
const gauss=(x,a,w)=>exp(-sq((x-a)/w))
const trunk=[
 [89,11.42,8,-8],[94,16.16,9.45,-12.31],[99,17.1,10.62,-13.56],[105,16.24,11.22,-12.32],
 [112,13.69,10.27,-10.52],[118,11.32,9.36,-8.17],[124,10.03,9.1,-7.34],[130,11.46,10.41,-7.69],
 [133,12.78,10.63,-8.34],[135,13.82,10.64,-8.99],[138,14.74,10.48,-9.54],[141.32,15.25,10.34,-9.74],
 [144,15.21,10.17,-9.44],[147,15.88,9.52,-8.24],[149.26,15.83,8.62,-7.51],
 [150.01,14.42,7.84,-7.41],[151.22,10.86,6.38,-7.38],[152.5,6.82,4.85,-6.74],
 [154.41,4.79,3.42,-6.25],[157.49,4.26,3.03,-5.92],[161.31,4.43,3.2,-5.78],[163.74,3.8,3.97,-5.29]]
// Projection above the ribs. The wrap spans the sternum under tension while
// the two sides of the figure turn in toward it independently.
const projection=[[130,0],[131.9,.21],[133,1.61],[135,5.35],[137.8,7.79],[139.86,8.52],
 [141.73,8.4],[144,7.08],[146.5,4.38],[148.6,1.1],[150.25,0],[151,0]]
const clavicle=x=>149.78+.16*x+.35*gauss(x,3.8,2.1)
function trunkPoint(a,y,cloth=false,r=0){
  const u=sin(a),c=cos(a),fa=fade(y,147.4,155.5)
  let [w,f,b]=sample(trunk,y)
  if(cloth){
    w=lerp(w,16.29-2.12*fa+.37*gauss(y,154.46,.63),fade(y,145.96,149.63))
    // Keep the front lining clear of the clavicles before the collar rolls back.
    f=lerp(f,4.36,fade(y,150.35,155.5));b=lerp(b,-12.1,fa)
  }
  const center=.5*(f+b),[bust]=sample(projection,y)
  const x=(w+r)*u
  let z=center+(.5*(f-b)+r)*soft(c,c<0?.94:.93-.022*bust)
  if(c>0){
    const q=abs(u)*15.25,widen=fade(y,141.77,149.24)
    const hollow=cloth?.25*gauss(q,0,3.63):
      .362*gauss(q,0,.59+2.47*widen)+.363*gauss(q,0,3.68+1.2*widen)
    z+=bust*(1-hollow)*(1-.57*fade(abs(u),.54,1))*fade(c,0,.39)
    const k=abs(x),dy=y-clavicle(k)
    z+=.19*gauss(k,1.68+.31*(y-150),.83)*fade(y,149,154)*fade(y,158,155)
    z+=(.37*gauss(dy,0,.46)-.15*gauss(dy,1.13,.8))*fade(k,.45,2.24)*fade(k,12,9)
    z-=.26*gauss(k,0,1.23)*gauss(y,150.24,.85)
  }else{
    z+=.32*gauss(x,0,1.48)*fade(y,131,148)
    z-=.39*gauss(abs(x),7.13,2.61)*gauss(y,142,5.4)
  }
  return [x,y,z]
}
const crossY=139.74
function neckTop(a){
  const x=abs(sin(a))
  if(cos(a)<0)return 138.29+16.57*x**2.46
  return lerp(crossY,154.86,1-(1-x)**1.175)+.47*sin(x*tau)*gauss(x,.32,.34)
}
function folds(a,y){
  const left=sin(a),t=y-130
  const seam=gauss(t-4.36*left,4.02,1.07)+gauss(t-5.01*left,7.08,1.28)
  const tension=1-.79*gauss(y,140,4.36)*fade(cos(a),.3,.81)
  return .41+tension*(.32*seam+.17*sin(a*11-t*.83)*gauss(t,2.75,4.6)+.09*sin(22*a+.46*t))
}
function blouse(a,y,r=0){return trunkPoint(a,y,true,r+folds(a,y))}
function body(){
  const bind=y=>y<155?torso(y):[neck,head,fade(y,156.2,161)]
  // Concentrate samples where the neckline exposes fast changes of curvature.
  const height=[[0,89],[.33,131],[.52,140],[.82,152],[1,163.74]]
  part('Figure',grid(128,151,(u,v)=>{
    const theta=(u-.5)*tau,a=theta-.82*sin(theta)*gauss(theta,0,.39)
    const [y]=sample(height,v)
    const p=trunkPoint(a,y)
    const x=abs(p[0]),dy=y-clavicle(x),front=fade(cos(a),.13,.82)
    const split=fade(y,141.3,148.5)
    const crease=gauss(x,0,.15+.55*split)*fade(y,145.1,141.1)
    const shade=gauss(x,0,.85+2.27*split)*fade(y,147.84,141.98)
    const hollow=gauss(dy,.82,.52)*fade(x,.3,2.11)+gauss(x,0,1.11)*gauss(y,150.34,.65)
    const seam=gauss(y,neckTop(a),1.29)*fade(y,138,140)
    const curve=gauss(y,144.32+1.37*x-.16*x*x,1.13)*gauss(x,2.36,3.65)
    const occlusion=(.275*crease+.344*shade+.285*hollow+.218*seam+.214*curve)*front*fade(y,135,140)
    const glow=front*(gauss(x,3.44,2.79)*gauss(y,143.31+.37*x,2.59)+.45*gauss(dy,0,.39)*fade(x,.6,2.3))
    const t=(1-.32*fade(y,153,159)*fade(cos(a),-.1,.88))*(1-occlusion)
    return [...p,0,0,t,t**1.48*(skin.color.g+.227*glow),t**1.28*(skin.color.b+.246*glow)]
  },true),complexion,bind)
  // A single turned edge around the open back. The upper lip flares away
  // from the nape. Its lining stays visible even from an elevated camera.
  const liningOffset=-.26
  for(const inner of [0,1]){
    part('Wrap',grid(120,43,(u,v)=>{
      const a=(u-.5)*tau,y=lerp(inner?neckTop(a)-3.42:126,neckTop(a),v)
      const p=blouse(a,y,inner?liningOffset:.03)
      const sheen=gauss(abs(p[0]),7.6,5.1)*gauss(y,140.41,5.1)*max(0,cos(a))
      const t=lerp(.846+.131*sin(16*a+y*.86)*fade(y,145,130),1,sheen)
      if(inner)return [...p,u*2,1-v,t,t,t]
      const q=abs(sin(a)),x=lerp(741,1061,q)-85*fade(y,139,130)
      return px(p,x,lerp(1012,529,fade(y,128,151))-58*gauss(q,.64,.31),t)
    },true,!!inner),inner?lining:wrap,torso)
  }
  part('Wrap',grid(120,3,(u,v)=>{
    const a=(u-.5)*tau
    return blouse(a,neckTop(a),lerp(liningOffset,.03,v))
  },true),lining,torso)
  trim('Edge',a=>blouse(a,neckTop(a),.012),.116,gold,torso,137)
  // Painted embroidery follows the folded band, not the entire torso.
  const hem=(t,v)=>{
    const a=t*PI
    const y=neckTop(a)-v*(3.71+2.11*gauss(abs(a),1.64,.48))
    return blouse(a,y,.235+.14*sin(PI*v))
  }
  const vine=[[0,592,741],[.25,698,617],[.5,814,481],[.75,912,342],[1,972,259]]
  const stitch=(p,t,v)=>{
    const [x,y]=sample(vine,t)
    return px(p,x+64*v+8,y+55*v+6)
  }
  part('Lapels',grid(184,9,(u,v)=>{
    const a=2*u-1,t=abs(a)*3
    return stitch(hem(a,v),.5-.5*cos(PI*t),v)
  },true,true),collar,torso)
  trim('Edge',a=>hem(a/PI,0),.092,edge,torso,152)
  trim('Edge',a=>hem(a/PI,1),.088,wine,torso,152)
  const overlap=(u,v)=>{
    const a=.144-.765*u
    const y=(a>0?neckTop(a):crossY+18.92*a)-v*3.71
    return blouse(a,y,.45+.124*sin(PI*v))
  }
  part('Lapels',grid(46,9,(u,v)=>stitch(overlap(u,v),.43*u,v)),collar,torso)
  for(const i of [0,1])line('Edge',series(36,t=>overlap(t,i)),i?.091:.109,i?dark:gold,torso)
  for(const s of sides){
    for(let j=0;j<3;j++){
      const path=series(12,t=>{
        const p=blouse(s*lerp(.34+.22*j,1.66,t),130.2+j*.52+t*(4.72+j*1.46),.46)
        return [...p,.01+.23*sin(t*PI),.01+.41*sin(t*PI)]
      })
      part('Fold',sweep(path,[0,0,1],8,27),velvet,torso)
    }
  }
}
const sleeveShape=[
 [91.86,3.46,3.18],[93,3.42,3.23],[97.4,3.58,3.62],[102.6,3.98,4.42],
 [109,4.35,4.97],[112.56,4.24,4.64],[115.7,4.09,4.37],[118.7,4.27,4.41],
 [122.54,4.2,4.67],[128.43,4.76,5.14],[134.77,5.08,5.46],[140.48,5.55,6.11],
 [145.66,5.71,6.18],[148.32,5.23,5.64],[150.76,3.38,3.74],[151.77,1.61,1.8],[152.19,.06,.08]]
function sleeves(s){
  const bone=armSkin(s),name=s<0?'RightSleeve':'LeftSleeve'
  const X=15.25*s,Z=-.2
  const point=(a,y,k=0)=>{
    const [w,d]=sample(sleeveShape,y),p=y+1.39*sin(a+.39)*sin(.124*y)+1.14*cos(a*2+y*.087)
    const elbow=.61*gauss(p,117,5.11)*(sin(p*2.15)+.27*sin(p*4))
    const r=k+elbow+.34*sin(1.04*y+a*2)*gauss(y,133,9.48)+.23*sin(a*9+.18*y)*fade(y,97,104)*fade(y,152,145)
    return [X+sin(a)*(w+r),y,Z+cos(a)*(d+r)]
  }
  part(name,grid(46,86,(u,v)=>{
    const y=lerp(91.98,152.15,v),a=(u-.5)*tau
    const tone=.91+.087*sin(2.15*y+a*4.61)*gauss(y,117,5.16)
    const [x,w]=sample([[92,235,62],[98,254,61],[103,286,55],[111,321,60],[117,339,64],[124,361,68],[137,386,85],[146,389,96],[152.2,397,41]],y)
    const sx=x-w*s*sin(a)
    return px(point(a,y),s<0?sx:1254-sx,lerp(1105,79,v),tone)
  },true),robe,bone)
  part(name,grid(54,17,(u,v)=>{
    const [x,y,z]=point(u*tau,lerp(92.03,98.22,v),.082)
    return px([x,y,z],224+42*v+68*sin(u*tau*2),1144-158*v-8*cos(u*tau*2))
  },true),cuff,bone)
  part(name,grid(48,5,(u,v)=>point(tau*u,92.06+.63*sin(v*PI/2),-.91*v),true,true),lining,bone)
  for(const [y,r] of [[92.01,.122],[92.36,.058],[97.95,.061]])trim(name,a=>point(a,y,.135),r,gold,bone,44)
  for(let j=0;j<6;j++){
    const path=series(12,t=>{
      const a=t*3.6-1.9+j*2.73,y=[105,113,118,123,132,140][j]+(t-.5)*(j>0&&j<4?3:9)*s*cos(j*PI)
      const r=sin(PI*t)**.69
      return [...point(a,y,.033),.61*r,.265*r]
    })
    part(name,sweep(path,[0,1,0],8,28),velvet,bone)
  }
  part('Wrist',rings([[92.29,2.18,1.78,Z,X],[93.31,2.44,1.9,Z,X],[94.31,2.68,2.33,Z,X],[100,2.91,2.83,Z,X]],24,9),skin,bone)
}

const hip=[
 [14,30.76,21.52,.91,-4.5],[30,28.03,20.49,1.66,-4],
 [49,25.09,18.97,2.73,-3.3],[66,22.72,17.36,2.74,-2.36],[83,20.56,15.86,1.56,-1.28],
 [93,19.27,14.17,.22,-.39],[99,18.88,14.75,-.64,0],[105,17.8,13.68,-.35,0],
 [113,14.68,11.03,.25,0],[118,11.84,9.98,.41,0],[120,11.39,9.36,.61,0]]
const slit=[[14,-.126,-1.02],[38,-.102,-1.13],[60,-.14,-1.12],[79,-.25,-.983],[92,-.414,-.663],[96,-.527,-.527],
  [106,-.328,-.328],[115,-.22,-.22],[120,-.14,-.14]]
const skirtBind=(y,x,z)=>y>104?torso(y):[hips,train,.97*fade(y,96,24)*fade(z,20,-2.6)]
function drape(a,y,d=0){
  const [w,h,z,x]=sample(hip,y),c=cos(a),u=sin(a)
  const ripple=.53*sin(12*a+.022*y)+.34*sin(19*a-.016*y+.34*cos(8*a))+.24*sin(29*a-.032*y)
  const pleat=ripple*(.32+1.16*fade(y,104,17))+.29*sin(10*a-.042*y)*fade(y,98,40)
  const swag=cos((y+13*u)*.62+sin(4*a))*.46*gauss(y,108,9)
    +.47*sin(.39*y-4.91*u*u+1.45*u)*gauss(y,89,24)
  const gather=.19*cos((y+7.1*u)*1.36)*gauss(y,113,4)
  const r=(pleat+swag+gather)*(1-.68*gauss(y,98,12)*fade(c,.43,-.3))+d
  return [x+(w+r)*u,y,z+(h+r)*c]
}
function skirtPoint(u,v,d=0){
  const [l,r]=sample(slit,lerp(16,119,v))
  const a=lerp(l,tau+r,u)
  const y=lerp(16.4+.53*cos(11*a)+.36*sin(6*a)+1.76*fade(u,.78,1),119.04,v)
  return drape(a,y,d)
}
function gown(){
  // Three cuts around the circumference. Sample the embroidered hem on
  // the left panels, and the much narrower vine along the opposite opening.
  const panel=[[0,498,915,301,318],[.07,502,925,250,346],[.2,511,907,292,368],[.34,514,883,341,402],
    [.52,517,858,381,431],[.66,523,826,411,451],[.82,533,794,435,466],[.93,552,786,451,503],[1,586,754,487,556]]
  const cuts=[0,.3125,.725,.9125,1]
  for(let j=0;j<4;j++){
    part('Skirt',grid([50,66,30,14][j],92,(t,v)=>{
      const u=lerp(cuts[j],cuts[j+1],t)
      const p=skirtPoint(u,v)
      const [a,b,c,d]=sample(panel,v),h=lerp(1206,50,v),r=fade(t,.23,.91)
      if(j===0)return px(p,lerp(a,b,t),h-25*r*(1-v))
      if(j===1)return px(p,lerp(a,b,1-t),h-25*(1-r)*(1-v),.916)
      if(j===2){
        const x=a+(.5-.5*cos(tau*t*.75))*194
        return px(p,x,lerp(657,65,v),.689)
      }
      return px(p,lerp(c,d,t),h-41*(1-v),.826)
    }),skirt,skirtBind)
  }
  part('Skirt',grid(30,8,(t,v)=>{
    const p=skirtPoint(lerp(cuts[2],cuts[3],t),v*.032,.049)
    return px(p,535+247*t,1201-44*v,.879)
  }),skirt,skirtBind)
  part('Skirt',grid(160,70,(u,v)=>{
    const p=skirtPoint(u,v,-.27),k=.75+.21*sin(22*u*tau+2*v)
    return [...p,u,v,k,k,k]
  },false,true),lining,skirtBind)
  for(const u of [0,1]){
    part('Turnback',grid(4,94,(t,v)=>skirtPoint(u,v,-.27*t)),lining,skirtBind)
    line('SkirtEdge',series(102,t=>skirtPoint(u,t,.036)),.116,gold,skirtBind,7,140)
    line('SkirtEdge',series(100,t=>skirtPoint(u+(u?-.004:.005),t,.066)),.051,brass,skirtBind,6,126)
  }
  part('Turnback',grid(160,3,(u,t)=>skirtPoint(u,0,-.27*t)),lining,skirtBind)
  line('SkirtEdge',series(195,u=>skirtPoint(u,0)),.147,gold,skirtBind,7,230)
  for(let j=0;j<2;j++){
    const path=series(17,t=>{
      const a=.005+1.56*t,y=115-3.22*j-7.31*sin(t*2.17)
      const k=sin(t*PI)
      return [...drape(a,y,.07),.84*k,.43*k]
    })
    part('Fold',sweep(path,[0,1,0],9,32),velvet,skirtBind)
  }
}
function legs(s){
  const right=s<0,a=right?-24:3.6,z=right?8:-3,x=right?-15.2:5.7,k=right?8.5:.3
  const leg=[[10,2.94,3.14,z,a],[16,3.08,3.32,z,a],[22,3.43,3.69,z-.2,lerp(a,x,.11)],
    [30,4.54,5.04,z-.47,lerp(a,x,.32)],[38,5.28,5.81,z-1.09,lerp(a,x,.56)],
    [44,5.22,5.66,k-1.46,lerp(a,x,.74)],[50,4.61,4.82,k-.45,lerp(a,x,.89)],
    [54,4.44,4.85,k+.37,x],[57,4.98,5.38,k+.02,lerp(x,8.2*s,.074)],
    [67,6.08,6.88,lerp(k,1,.26),lerp(x,8.2*s,.29)],[77,7.34,7.96,lerp(k,1,.56),lerp(x,8.2*s,.49)],
    [85,7.91,8.65,lerp(k,1,.87),lerp(x,8.2*s,.78)],[94,8.3,9.31,-.24,8.17*s],[101,7.84,8.72,-1,8.02*s]]
  part('Legs',rings(leg,46,73,(a,y,w,d,z,x)=>{
    const b=sin(a),c=cos(a),kneecap=gauss(y,54,2.31)*max(c,0)**3
    const t=1-.064*gauss(y,54,4.81)-.25*fade(y,83,97)
    const shin=gauss(y,33,12)*max(c,0)**11
    return [x+b*w,y,z+d*c+.36*kneecap+.23*shin,0,0,t,t*t,t**1.8]
  }),skin,legSkin(s))
  boots(s,a,z,leg)
}

function boots(s,cx,cz,leg){
  const name=s<0?'RightBoot':'LeftBoot',foot=limbs[s].foot,bind=legSkin(s)
  const yaw=s<0?-.25:.307
  const local=(x,y,z)=>[cx+x*cos(yaw)+z*sin(yaw),y,cz+z*cos(yaw)-x*sin(yaw)]
  const pin=(a,y)=>{
    const [w,d,z]=sample([[0,.79,.96,-2.81],[1,.77,.91,-2.81],[4.6,.78,.87,-2.84],[6.73,1.09,1.29,-2.79],[8.21,2.26,2.12,-2.62],[8.62,2.82,2.55,-2.35]],y)
    return local(w*sin(a),y,z+d*cos(a))
  }
  const profile=series(15,t=>[t*8.62,circle(22,a=>{const [x,,z]=pin(a,t*8.62);return [x,z]})])
  part(name,cast(name+'Heel',loft(profile),leather),leather,foot)
  for(const y of [.34,8.33])trim(name,a=>pin(a,y),.063,brass,foot,24)
  // A curved sole supports the ball of the foot and the heel peg independently.
  const soleEdge=(a,r=0,h=0)=>{
    const c=cos(a),b=sin(a),z=6.87+12.16*c+1.06*fade(c,.86,1)
    const w=3.67+1.32*gauss(c,.53,.43)+1.31*gauss(c,-.86,.16)-.59*gauss(c,.97,.15)
    const x=(w+r)*soft(b,1.02+1.05*fade(c,.58,1))-s*.56*fade(c,.49,.98)
    const y=8.17*fade(z,11.04,-.92)+.198*fade(z,15,19)+h
    return [x,y,z+r*c]
  }
  part(name,grid(60,6,(u,v)=>{
    const a=tau*u,[x,y,z]=soleEdge(a,.07*sin(PI*v),v*.86)
    return local(x,y,z)
  },true),sole,foot)
  part(name,grid(60,15,(u,v)=>{
    const [x,,z]=soleEdge(tau*u)
    const q=lerp(6.87,z,v)
    return local(x*v,8.17*fade(q,11.04,-.92)+.198*fade(q,15,19),q)
  },true,true),sole,foot)
  for(const h of [.26,.87])trim(name,a=>local(...soleEdge(a,.046,h)),.071,h>.5?gold:leather,foot,62)
  const vamp=(a,v,r=0)=>{
    const c=cos(a),b=sin(a)
    const [x,y,z]=soleEdge(a,-.025,.76),inset=fade(v,.18,1)
    const X=lerp(x,3.56*b,inset)+(.193*sin(PI*v)+r)*b
    const Z=lerp(z,.11+4.06*c,inset**1.46)+(.231*sin(PI*v)+r)*c
    const Y=lerp(y,13.51,v*(1-.489*c*fade(c,0,1)*(1-v)))+.54*sin(PI*v)+r*.46
    return local(X,Y,Z)
  }
  part(name,grid(60,33,(u,v)=>{
    const a=tau*u
    return px(vamp(a,v),317+(74+18*fade(v,.63,.11))*sin(a),lerp(1156,763,v)-25*(1-cos(a)))
  },true),shoe,bind)
  const calf=(a,y,r=0)=>{
    const [w,d,z,x]=sample(leg,y)
    const g=fade(y,13.42,17.8),b=sin(a),c=cos(a)
    const wrinkle=.253*sin(2.1*y+2.17*b)*gauss(y,18.77,3.49)+.18*cos(2.53*y-.69*c)*gauss(y,22.43,3.1)
    const k=.54+wrinkle+.22*fade(y,30,33)+r
    const p=local(b*lerp(3.56,w+k,g),y,c*lerp(4.06,d+k,g)+.11*(1-g))
    p[0]+=g*(x-cx);p[2]+=g*(z-cz)
    return p
  }
  part(name,grid(51,39,(u,v)=>{
    const a=u*tau,y=lerp(13.43,32.61,v)
    return px(calf(a,y),317+(72+18*fade(v,.51,.97))*sin(a),lerp(783,111,v))
  },true),shoe,bind)
  part(name,grid(48,4,(u,v)=>calf(u*tau,32.61-.59*v*v,-.78*v),true),lining,bind)
  for(const y of [32.13,32.62])trim(name,a=>calf(a,y,.075),y>32.6?.109:.046,gold,bind,48)
  line(name,[...series(26,t=>vamp(0,t,.079)),...series(24,t=>calf(0,13.6+t*19,.044))],.056,gold,bind,6,61)
  for(const h of sides){
    const curve=series(16,t=>calf(h*(.12+.33*sin(t*PI)),lerp(29.07,31.41,t)+.34*sin(t*PI*2),.071))
    line(name,curve,.069,gold,bind)
    bead(name,curve[9],.145,edge,bind)
    line(name,series(14,t=>vamp(h*(.076+.64*t),.233+.11*sin(PI*t),.118)),.072,gold,foot)
  }
  bead(name,vamp(0,.29,.147),.224,edge,foot,.191,.173)
}


function belt(){
  const rows=[[117.55,12.53,10.44,.61],[121.17,11.69,9.57,.68],[124.6,11.28,9.23,.97],[128,12.61,10.11,1.53],[132.26,13.24,10.56,1.67]]
  const loop=(a,y,r=0)=>{
    const [w,h,z]=sample(rows,y)
    return [(w+r)*sin(a),y-.49*sin(a+.41)*sin(.58*y),z+(h+r)*soft(cos(a),.86)]
  }
  part('Obi',grid(90,34,(u,v)=>{
    const a=(u-.5)*tau,y=lerp(117.55,132.26,v)
    let x=sin(a)*419
    if(x>169)x=169-(x-169)*.227
    return px(loop(a,y),626+x,lerp(817,324,v)+abs(sin(a))**4*lerp(-42,47,v))
  },true),obi,torso)
  for(const y of [117.57,132.22]){
    part('Obi',grid(90,3,(u,t)=>loop(t*tau,y,-1.25*t),true),dark,torso)
    trim('Braid',a=>loop(a,y,.044),.177,gold,torso,98)
    trim('Braid',a=>loop(a,y+(y<120?.46:-.46),.088),.058,edge,torso,98)
  }
  for(const s of sides){
    const beltY=a=>124.39+.51*s+.31*sin(a-.53)
    trim('Obijime',a=>loop(a,beltY(a),.46),.502,dark,torso,95)
    for(let i=0;i<3;i++)trim('Obijime',a=>{
      const t=43*a+i*tau/3,p=loop(a,beltY(a),.46+.292*cos(t))
      p[1]+=.284*sin(t)
      return p
    },.249,wine,torso,264)
    const center=loop(.78,124.51,1.08)
    for(let j=0;j<2;j++)trim('Knot',a=>{
      const x=s*(1.15+1.18*cos(a))
      return [center[0]+.8*x,center[1]+(1.16+.29*j)*sin(a)-.29*s,center[2]-.64*x+.47*j+.29*sin(2*a)]
    },.344,wine,knot,36)
    const path=[[center[0]+s*.13,124.73,center[2]+.48],[8.96+s*.43,122.79,8.47],
      [9.32+s*.55,118.38,8.67],[10.12+s*.55,115.21,9.79],[10.54+s*.62,112.96+s*.69,10.35]]
    line('Tails',path,.253,wine,knot,9,28)
    const [x,y,z]=path.at(-1)
    const plug=cast(s>0?'longAglet':'shortAglet',lathe([[-2.86,.29],[-2.79,.36],[-.45,.319],[-.31,.359],[-.26,.32],[-.1,.343],[0,.292]],18),gold,{at:' | move('+[x,-z,y].join()+')'})
    part('Tails',plug.translate(x,y,z),gold,knot)
    bead('Tails',[x,y-2.83,z],.297,edge,knot,.137,.291)
  }
}
function keeper(){
  // Strap stitched to the right wrap, on a ring above the open sleeve.
  const a=-1.036,q=drape(a,103.37,1.48)
  const [x,y,z]=q
  const strip=series(9,t=>[...drape(a+.13*(1-t),109.3-t*5.99,.63+.76*t),1.38,.43])
  part('Keeper',sweep(strip,[1,0,1],15,23),leather,hips)
  for(const s of sides)line('Keeper',strip.map(([x,y,z])=>[x+s*.86-.25,y,z+.84*s+.296]),.052,brass,hips)
  const rivets=[drape(a+.08,107.83,1.43),[x-1.03,y-9.83,z+3.25]]
  for(const [i,r] of rivets.entries()){
    const disc=cast(i?'snap':'strapStud',lathe([[-.19,.42],[-.04,.509],[.094,.466],[.2,.305],[.24,.045]],18),gold,{at:' | rot(90,0,0) | move('+[r[0],-r[2],r[1]].join()+')'})
    part('Keeper',disc.rotateX(PI/2).translate(...r),gold,hips)
  }
  trim('Keeper',t=>[x+1.73*sin(t),y-1.19+1.96*cos(t),z+.96*sin(t)+.29],.204,gold,hips,40)
  function pocket(a,t,r=0){
    const radius=2.77-.42*t+r
    return [x-.65-.42*t+radius*sin(a),y-2.74-9.23*t-.96*cos(a)*(1-t),z+.69+.21*t+radius*cos(a)]
  }
  for(const d of [0,-.31]){
    part('Keeper',grid(48,21,(u,v)=>px(pocket(tau*u,v,d),567+47*sin(tau*u),lerp(695,1024,v)),true,d===0),d?sole:pouch,hips)
  }
  for(const k of [-1,1]){
    for(let i=0;i<12;i++){
      const start=.046+i*.077
      line('Keeper',[pocket(k<0?-1.14:.415,start,.042),pocket(k<0?-1.14:.415,start+.042,.042)],.039,brass,hips,5,2)
    }
  }
  // A folded tab closes around the suspension ring on the rear wall.
  const tab=[[x-.58,y-2.31,z-1.74,.67,.165],[x-.36,y-1.66,z-.66,.69,.19],
    [x-.02,y-2.29,z+.5,.74,.207],[x-.1,y-3.38,z+.4,.71,.21],[x-.49,y-4.81,z-1.84,.67,.153]]
  part('Keeper',sweep(tab,[1,0,0],12,23),leather,hips)
  for(const v of [0,1]){
    trim('Keeper',a=>pocket(a,v,-.13),.17,gold,hips,48)
    trim('Keeper',a=>pocket(a,v+(v?-.047:.05)),.052,brass,hips,44)
  }
  for(const a of [.334,.439])line('Keeper',series(15,t=>pocket(a,t,.062)),a>.4?.053:.111,a>.4?brass:gold,hips)
}
export function costume(){
  body()
  for(const s of sides){legs(s);sleeves(s)}
  gown()
  belt()
  keeper()
}
