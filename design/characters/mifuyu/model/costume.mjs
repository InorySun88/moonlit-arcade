import {sin,cos,tau,PI,abs,exp,fade,lerp,clamp,sample,grid,rings} from '../../../../dist/geometry.js'
import {j,limbs,torso,add,drape,shade,mat,sq,series,sides,ring,skin,silver,steel,cord,jade,ink,green,lining,leather,ivory,dark,thread,line,bead,trim,legRig} from './mesh.mjs'
import {cast,armour,loft} from './sculta.mjs'

const lacquer=mat('Raven lacquer',0x382837,.28,.35,'brocade')
const damask=mat('Black damask',0x433443,.57,.11,'brocade')
const pleats=mat('Snow at dawn',0xfffaff,.73,0,'c03-hakama',true)
const welt=mat('Oiled welt',0x271921,.57)
const hide=mat('Cordovan',0x4a343b,.41,.15,null,true)
const edge=(k,f,r,m,at,n=32)=>line(k,series(n,f),r,m,at,6,n)
const rows=[
 [83,7.6,5.87,0],[89,13.3,9.49,-1.32],[95,15.23,10.53,-1.13],[102,13.66,9.61,-.29],
 // V02: the shoulder blade sits close to the arm. Keep the front of the
 // ribs under the lacquer while bringing the back in above the obi.
 [109,10.91,8.13,.34],[114,10.38,7.33,1.15],[119,11.56,7.29,1.98],[123,13.18,7.21,2.31],
 [127,14.02,7.24,2.08],[131,14.4,7.15,1.83],[135,14.15,6.74,1.49],[138.61,14.54,6.15,.57],
 // V02: keep the nape upright under the skull, flaring only at the shoulder.
 [140.43,13.17,5.35,-.01],[141.31,10.64,4.71,.36],[142.31,6.46,4.16,1.05],[143.57,4.08,3.81,1.41],
 [145.8,3.08,3.56,1.44],[147.4,2.95,3.47,.46],[149.59,3.08,3.69,-1.07],[152.4,4.13,4.19,-1.37],[155,4.48,5.3,-1.95]]
export function form(a,y,d=0,wrap=0){
  const [w,h,z]=sample(rows,y),s=sin(a),c=cos(a),x=w*s,u=abs(x)
  // The diagonal wrap compresses the right side. The lacquer keeps its own curve.
  const bust=(4.98-.81*fade(-x,0,3.9))*exp(-sq((u-6.54)/6.42)-sq((y-129.31)/6.14))
  const bridge=1.68*exp(-sq(u/4.66)-sq((y-128.82)/5.41))
  const clavicle=.46*exp(-sq((y-139.67-.12*u+1.03*exp(-sq(u/1.7)))/.51))*fade(u,.23,1.65)*fade(u,10,6.1)
  const tendon=.32*exp(-sq((u-1.02-.256*(y-140))/.48))*fade(y,138.9,141)*fade(y,147.7,144.8)
  const shoulder=.65*exp(-sq((u-7)/3.85)-sq((y-135.28)/4.63))
  const throat=.44*exp(-sq((y-147)/2.65)-sq(x/1.9))
  const f=c>0?c**.8*(bust+bridge*wrap+clavicle+tendon+throat):c*shoulder
  const slope=1.07*fade(u,3.6,7.1)*fade(y,138.61,142.36)
  return [(w+d)*s,y,z-slope+(h+d)*c+f]
}
function body(){
  const g=rings(rows.slice(4),112,108,(a,y)=>form(a,y,-.65*fade(y,114,109)))
  shade(g,(x,y,z)=>{
    const u=abs(x),front=fade(z,1,5.6)
    const c=.09*fade(y,140,128)+.265*fade(y,143.3,149.5)+.06*fade(u,11.44,15)
     +front*(.18*exp(-sq((y-139.14-.12*u+1.03*exp(-sq(u/1.7)))/.43))*fade(u,.35,2)*fade(u,9.85,6.8)
     +.26*exp(-sq((u-.48-.32*(y-139))/.51)-sq((y-142.12)/3.13))
     +.21*exp(-sq(x/1.07)-sq((y-139.27)/.77))
     +.176*exp(-sq(x/(.48+.045*sq(y-131)))-sq((y-130)/4.87)))+.075*fade(z,-1,-7)
    return [1-c*.58,1-c*1.47,1-c*1.26]
  })
  add('Neckline',g,skin,torso)
}
// A feather with a central shaft and individually cut barbs. The same small motif
// reappears in the fastening, the lacquer breastplate and the arrow case.
export function plume(k,f,at,m=silver,r=.046,n=12){
  edge(k,t=>f(t,0),r*1.34,m,at,24)
  for(let i=0;i<n;i++)for(const s of sides){
    const u=.018+i*.79/n,h=sin(PI*(u+.097))**.55
    edge(k,t=>f(u+(.18+.032*h)*t,s*h*t**1.63),r*(1-.19*u),m,at,6)
  }
}
function wrap(){
  const k='Kosode',e=(fn,r=.098,m=silver)=>edge(k,fn,r,m,torso,55)
  // Ivory under-wrap. Cut away the panel at the open back.
  const inside=(a,t,extra=0)=>{
    const y=lerp(113.3,121.4+8.35*fade(cos(a),-.73,.79)-3.34*sin(a)+2.65*fade(-sin(a),.4,.89),t)
    return form(a,y,.38+extra+(.17+.14*cos(y*3.29+7*sin(a)))*sin(t*PI),.87)
  }
  add(k,grid(96,39,(u,v)=>inside((u-.5)*tau,v),true),lining,torso)
  trim(k,a=>inside(a,1),.118,ivory,torso,100)
  trim(k,a=>inside(a,.96,.014),.05,thread,torso,100)
  // Shoulder tape and back strap wrap around the rib cage, under the green panel.
  const band=(a,v)=>form(a,128.05+v*2.13+.91*cos(a),.43+.435*fade(sin(a),-.1,-.65),.8)
  add(k,grid(114,6,(u,v)=>band((u-.5)*tau,v),true),leather,torso)
  for(const v of [.033,.967])trim(k,a=>band(a,v),.054,steel,torso,110)
  const strap=(u,v)=>{
    const [x,y,z]=sample([[0,10.73,128.54,-3.5],[.25,9.96,137.2,-4.85],[.36,9.68,140.62,-4.91],[.49,9.37,141.85,-.72],[.62,9.42,140.53,4.38],[.8,9.77,137.21,7.18],[1,10.14,134.1,10.21]],v)
    return [x+(u-.5)*1.28,y,z+(u-.5)*(.69*fade(v,.47,.17)-.61*fade(v,.5,.94))]
  }
  add(k,grid(6,36,strap),leather,torso)
  for(const u of [.04,.96])e(v=>strap(u,v),.048,steel)
  // Sheet follows measured chest sections. A metal lip is rolled along each edge.
  const plate=(u,v,d=0)=>{
    const a=lerp(-.19+.176*v,1.689-.04*v,u),y=lerp(124.92-2.13*sin(u*PI)+4.41*u*u,130.49+5.83*sin(u*PI)**.92-.11*u,v)
    const p=form(a,y,.91+(.295+.24*sin(PI*u))*sin(PI*v)+d,.78)
    return [...p,.64+.162*u,.58-.163*v]
  }
  add('Kyudo',armour('kyudo',plate,57,28,lacquer,.192),lacquer,torso)
  for(const v of [0,1]){
    e(u=>plate(u,v,.054),.154,v?steel:ink)
    e(u=>plate(u,v?.974:.016,.1),.059,silver)
  }
  e(t=>plate(1,t,.065),.128,ink)
  plume('Kyudo',(u,v)=>plate(.208+u*.492,.225+.547*u*u+.099*v,.13),torso,thread,.039,16)
  for(const v of [0,1]){
    const p=plate(.454,1,.2)
    if(!v)bead('Kyudo',p,.29,silver,torso)
    else{
      const [x,y,z]=p
      edge(k,t=>[x+.84*sin(t*tau),y+.89+.68*cos(t*tau),z+.05-.4*sin(t*tau)-.59*cos(t*tau)],.143,steel,torso)
      line(k,[strap(.5,.78),[x,y+.49,z+.07],p],.401,leather,torso)
    }
  }
  // Green sash is one surface over the shoulder from the front to the back waist.
  const gusset=(a,y,d=0)=>form(-PI*.5+a,y,.912+d,.72)
  add(k,grid(25,20,(u,v)=>[...gusset(.84*u-.42,114+v*12.58),u,v,.8,.8,.8]),green,torso)
  for(let i=0;i<3;i++)for(const side of sides){
    const lacing=t=>gusset(.135*side*(1-2*t),118.66+i*2.51+2.44*t,.214+sin(PI*t)*.29)
    e(lacing,.096,cord);bead(k,lacing(0),.186,steel,torso)
  }
  drape('Sash',(raised,reach)=>{
    const k='Sash',e=(fn,r,m)=>edge(k,fn,r,m,torso,82)
    function sash(u,v,d=0){
      const front=v<=.5,t=front?v*2:(1-v)*2
      const fold=sin(t*PI)**1.28*(.43+.39*cos(24*t+u*9)+.23*sin(u*16+t*14))
      const anchor=h=>{
        const a=lerp(-1.87+.46*fade(h,.23,.81),.924-1.23*h,u)
        const y=115.23+23.67*h-1.37*(1-u)*h
        const relief=.55*fold+.39*fade(h,.1,.55)*fade(h,.97,.59)+.16*cos(12*u+2*h)
        const r=.95+d+(front?relief:.35*relief)
        const p=form(front?a:PI-a,y,r,.95)
        p[0]-=2.1*fade(h,.57,.95)*(1-u)
        p[2]+=(front?2.75:-.76)*fade(h,.41,.95)*(1-u)
        return p
      }
      const p=anchor(t)
      // The bearing edge arcs over the shoulder cap, including deltoid thickness.
      if(t>.52){
        const blend=fade(t,.52,.8),a=(1-t)*PI*1.704,rib=sin(PI*u)
        const outer=raised?lerp(front?-10.42:-12.68,-12.91,fade(t,.76,.998)):-15.9-.73*(1-cos(a))+(front?0:1.82*fade(t,.993,.71))
        const x=lerp(outer,-5.81-.96*(1-cos(a)),u)
        const y=141.05+1.83*u+.33*rib+.22*sin(18*u+.31)*fade(u,.76,0)-7.58*(1-cos(a))
        // The posterior deltoid pushes the armhole back when reaching for the quiver.
        const ease=reach?1.38:raised?.68:-1.19*fade(t,.894,.79)
        const back=6+.54*u+.19*rib+ease*fade(u,.71,.06)
        const z=-.51+(front?(5.23+2.93*u+1.69*rib+d)*sin(a)+1.98*fade(t,.88,.59)
          :-(back+d)*sin(a)-.45*fade(t,.92,.61))
        p[0]=lerp(p[0],x,blend)
        p[1]=lerp(p[1],y+d,blend)
        p[2]=lerp(p[2],z,blend)
      }
      if(raised)p[0]+=(front?4.84:3.06)*fade(t,.48,.67)*fade(t,.81,.53)*(1-u)
      if(p[1]<141.27){
        const [w]=sample(rows,p[1]),r=d+(front?1.42+.22*fold:1.03+.13*fold),a=Math.asin(clamp(p[0]/(w+r),-1,1))
        const z=form(front?a:PI-a,p[1],r,.93)[2]
        const blend=fade(p[1],141.27,138.8)*fade(abs(p[0])-w,1.87,1.19)
        p[2]=lerp(p[2],front?Math.max(p[2],z):Math.min(p[2],z),blend)
      }
      const shade=.79+.09*sin(u*PI)-.28*sq(sin(PI*t))*fade(u,.38,0)+.18*fold+.081*cos(24*t+u*9)
      return [...p,u*.68,v*1.2,shade,shade,shade]
    }
    add(k,grid(52,126,sash),green,torso)
    for(const u of [.004,.819,.991]){
      e(t=>sash(u,t,.047),u===.819?.098:.157,silver)
      e(t=>sash(u+.012,t,.058),.049,thread)
    }
    for(let i=0;i<2;i++){
      const pine=(u,v)=>sash(.21+.499*u,.416-.052*i-.037*u+.017*v,.092)
      plume(k,pine,torso,thread,.037,10)
      for(let q=0;q<4;q++)bead(k,pine(.42+q*.091,.28+.13*sin(q*2)),.22,ivory,torso,.162)
    }
  })
}
function obi(){
  const k='Obi',belt=(a,v,r=0)=>{
    const y=lerp(104.29+.53*cos(3*a)+3.86*exp(-sq((sin(a)-.26)/.157))*fade(cos(a),.3,.93),
      116.51+.89*abs(sin(a*3+.25))-.43*exp(-sq(a/.13)),v)
    return [...form(a,y,.99+1.31*v**4+.26*(1-v)**3+r),a/PI,v*.64]
  }
  add(k,grid(132,21,(u,v)=>belt((u-.5)*tau,v),true),damask,torso)
  for(const v of [.005,.032,.966,1])trim(k,a=>belt(a,v,.047),v>.01&&v<.99?.055:.136,v===1?thread:silver,torso,126)
  for(const h of [-.86,.86])for(const i of [0,1,2]){
    trim(k,a=>{const u=a*52+tau*i/3;return form(a,110.95+h+.294*cos(u),1.56+.317*sin(u))},.289,i?cord:dark,torso,280)
  }
  const y=111.32,z=10.29
  bead(k,[0,y,z],1.72,steel,torso,1.9,.47)
  bead(k,[0,y,z+.32],1.16,jade,torso,1.37,.46)
  for(const i of [0,1]){
    const quill=(t,v,d=0)=>{
      const w=(.043+sin(PI*t)**.89)*1.19
      return [-2.38+t*(8.27-i*1.13)-.5*v*w,y-2.37+t*(4+i*2.89)+w*v-.98*sin(PI*t)*(1-i),
        z+.69+.206*i+w*(1-abs(v))*.29-1.28*t*t+d]
    }
    add(k,armour('clasp'+i,(u,v)=>[...quill(.018+.964*u,v*2-1),u,v],28,6,silver,.13),silver,torso)
    plume(k,(t,v)=>quill(t,v,.094),torso,steel,.048,12)
  }
  // Layered split jacket. Each side is weighted to its own hip and thigh.
  for(const {s,flap,thigh} of limbs){
    const rig=(y,x,z)=>[j.pelvis,thigh,.43*fade(y,102,86),flap,.61*fade(y,104,90)*fade(x*s,0,11)*fade(z,-3,6)]
    for(const l of [0,1]){
      const tail=(u,t,d=0)=>{
        const center=lerp((s<0?.32:.89)+l*.47,1.26,t)
        const start=l?.19:s>0?-.27+.76*(1-t):-.43+.77*(1-t)
        const a=lerp(start,3.38-.24*l,u)
        const drop=abs(a-center)
        const y=lerp(92.94-l*4.76+4.34*drop+1.21*sin(a*2.93)-8.41*fade(a,1.73,3.12),110-l,t)
        const r=.68+(1-t)**1.21*(5.65-l*1.59+.64*cos(a*2))+d+.29*sin(u*17.3-6*t)+.39*cos(44*u-7*t)*sin(t*PI)+.26*(1-s)*fade(a,.29,-.1)
        const p=form(s*a,y,r)
        p[2]+=(1-t)*.72*cos(a)+(s<0?.72:0)*fade(a,.71,.04)
        const light=(l?.74:.91)+.091*cos(44*u-7*t)*sin(t*PI)-.19*t**3
        return [...p,u*1.67,t*.76,light,light,light]
      }
      add(k,grid(61,24,tail,false,s<0),green,rig)
      for(const u of [0,1])edge(k,t=>tail(u,t,.048),.128,l?thread:silver,rig)
      for(const v of [0,.04])edge(k,u=>tail(u,v,.043),v?.048:.143,v?thread:silver,rig,65)
    }
  }
}
export function costume(){body();wrap();obi();limbs.forEach(hakama);limbs.forEach(boots)}

function hakama(limb){
  const {s,thigh,hem,shin}=limb,rig=legRig(limb)
  const cloth=y=>y>70?rig(y):[shin,hem,.94*fade(y,47,21),thigh,fade(y,35,66)]
  const k='Umanori'
  const folds=(u,v,inset=0)=>{
    const a=(u-.5)*tau,t=1-v,S=sin(a),C=cos(a)
    const high=102.91-.93*C,low=18.13-.69*C+1.47*s*S+1.18*cos(2*a+.71*s)
    const y=lerp(low,high,v),c=fade(y,84,101)
    const [w,d,x,z]=sample([[16,14.66,15.79,15.47,-.76],[35,13.12,14.4,13.77,.63],[53,11.32,13.09,11.94,1.08],
      [75,9.55,10.76,9.64,-.38],[89,7.72,10.47,7.59,-.81],[96,7.51,9.74,7.41,-.62],[103,6.7,9.3,6.6,-.24]],y)
    // Narrow ridge, broad trailing face, deep fold, then the next knife edge.
    const angle=22*u+.172*t+.058*cos(3*a+t)+.061*sin(a*6)
    const q=angle-Math.floor(angle),f=sample([[0,.79],[.074,.76],[.286,-.82],[.356,-.89],[.885,.57],[1,.79]],q)[0]
    const r=f*(.49+.85*t)*fade(y,103,90)+.282*cos(6*a+2*v)*t-inset
    const px=s*x+(w+r)*S,pz=z+(d+r)*C
    const tx=lerp(196,202,t),width=51+110*t**.91
    const sx=tx+s*width*(.50+.432*S*s),sy=lerp(519+5*C-10*S*s,73,v)
    const shade=.97+.14*f-.31*c-.112*fade(s*S,-.46,-.96)
    return [px,y,pz,sx/390,sy/585,shade,shade,shade]
  }
  add(k,grid(22*8,38,folds,true),pleats,cloth)
  add(k,grid(22*8,38,(u,v)=>folds(u,v,.34),true,true),dark,cloth)
  for(const v of [0,1])add(k,grid(176,1,(u,t)=>folds(u,v,.34*t),true,!v),steel,cloth)
  // The support layer connects the two panels below the belt at the crotch.
  if(s===1){
    const shell=rings([[77.1,2.98,2.77,-1],[80.81,6.01,6.54,-1],[87,9.51,9.13,-.82],[94,12.2,10.19,-.73],[99,12.07,10.03,-.56],[103,11.64,9.41,0],[108,10.82,8.51,0]],86,22,(a,y,w,d,z)=>{
      const r=.46*cos(22*a-.027*y)
      return [(w+r)*sin(a),y,z+(d+r)*cos(a),.32+.135*sin(a),.215+(102-y)*.007,.84,.84,.84]
    })
    add('Seat',shell,pleats,j.pelvis)
  }
  const thighShape=[[8.9,2.61,2.99,-.19,9.79],[14,2.84,3.31,-.35,9.61],[27,4.56,4.87,.03,9.33],[35,5.05,5.7,.13,9.16],
    [43,4.19,4.44,.54,9],[50.5,4.02,4.64,1.6,8.9],[59,5.17,5.05,1.39,8.79],[71.4,6.49,6.96,.46,8.16],[82,5.98,6.8,-.32,7.87],[91.3,5.98,6.91,-1,7.94],[98,5.1,7.21,-.55,7]]
  add('Gaiters',rings(thighShape.map(([y,w,h,z,x])=>[y,w,h,z,s*x]),26,37),dark,rig)
}
export function buckle(k,point,m,rig,w=1.5,h=1.23,r=.128){
  const corners=ring(24,a=>point(w*Math.sign(sin(a))*abs(sin(a))**.44,h*Math.sign(cos(a))*abs(cos(a))**.44))
  line(k,corners,r,m,rig,6,32,true)
  line(k,[point(-w-.17,0),point(.446,.025)],r*.72,m,rig)
}
function boots(limb){
  const {s,foot}=limb,k='Boots',x0=s*9.8
  const local=(x,y,z)=>[x+x0,y,z]
  const rows=[[1.08,3.71,5.26,12.27,-.36],[1.74,4.79,8.11,9.94,-.13],[2.53,4.91,8.61,9.54,-.16],[3.35,4.83,10.09,7.91,-.24],
    [4.27,4.52,11.28,5.74,-.22],[4.91,4.37,11.83,5.06,-.09],[5.69,4.01,10.44,3.57,-.054],[7.41,3.72,7.31,1.26,.073],
    [9.02,3.62,5.76,.12,.08],[10.39,3.53,4.58,-.61,0],[12.97,3.56,4.01,-.86,.07],[15.22,3.6,4.21,-.75,0],[20.34,3.67,4.21,-.23,0],[25.11,4.53,4.67,-.082,-.15]]
  const upper=(a,y,r=0)=>{
    const [w,d,z,x]=sample(rows,y),p=sin(a),q=cos(a)
    const crease=.124*cos(3*y+3*p)*exp(-sq((y-12.5)/3.31))
    return local(x*s+(w+r+crease)*p*(1+.11*q),y,z+(d+r+crease)*q)
  }
  add(k,shade(grid(44,69,(u,v)=>upper(u*tau,lerp(1.12,24.66,v**1.58)),true),(x,y,z)=>.84+.14*sin(2*y+x)*fade(y,8,11)),hide,foot)
  const contour=(x,z,rx,rz,power=.78)=>ring(36,a=>[x0+s*x+rx*Math.sign(sin(a))*abs(sin(a))**power,z+rz*Math.sign(cos(a))*abs(cos(a))**power])
  const toe=(d,z=11.92)=>contour(-.18,z,4.84+d,6.17+d,.82)
  const heel=d=>contour(.14,-3.23,3.21+d,3.44+d,.72)
  for(const [id,stack] of [['toe',[[0,toe(-.27)],[.26,toe(-.035)],[1.06,toe(.12)],[1.55,toe(.089)],[1.76,toe(.01)]]],
    ['heel',[[0,heel(-.41)],[.3,heel(-.28)],[.49,heel(-.26)],[4.16,heel(.19)],[4.64,heel(.46)]]]]){
    add(k,cast(id+foot.name,loft(stack),welt),welt,foot)
    for(const [y,path] of [stack[1],stack.at(-1)])line(k,path.map(([x,z])=>[x,y,z]),.078,y<1?steel:thread,foot,6,44,true)
  }
  const arch=(u,v)=>{
    const z=lerp(-6.14,9.71,v),c=fade(z,1,8.38),w=3.11+c*1.5
    return local(s*.11+w*cos(tau*u),4.49-3.13*c+.681*sin(tau*u),z)
  }
  add(k,grid(21,31,arch,true),welt,foot)
  for(const u of [0,.5])edge(k,t=>arch(u,t),.089,thread,foot)
  for(const [y,h] of [[9.43,.924],[14.36,1.014]]){
    const band=(a,v,d=0)=>upper(a,y+h*v-.79*cos(a),.33+d)
    add(k,grid(42,6,(u,v)=>band(tau*u,2*v-1),true),leather,foot)
    for(const v of [-1,1])trim(k,a=>band(a,v),.077,steel,foot)
    buckle(k,(x,t)=>band(s*.493+x/4,t/h,.26),silver,foot,1.39,1.175,.157)
    for(let i=0;i<3;i++)bead(k,band(s*(1.11+.19*i),0,.02),.119,ink,foot)
  }
  for(const sgn of sides)edge(k,t=>upper(sgn*lerp(.98,.16,t),2.87+5.49*t,.047),.06,steel,foot)
  edge(k,t=>upper(lerp(-1.4,1.4,t),3.16+2.2*sin(t*PI),.02),.071,thread,foot)
  trim(k,a=>upper(a,24.46,.01),.11,steel,foot)
}
