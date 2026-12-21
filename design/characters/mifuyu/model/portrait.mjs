import {V,sin,cos,tau,PI,abs,exp,sqrt,fade,lerp,clamp,sample,random,grid,rings} from '../../../../dist/geometry.js'
import {j,limbs,add,shade,mat,sq,series,sides,hair,skin,silver,steel,cord,jade,line,bead,trim,morph,sweep} from './mesh.mjs'
import {cast,polygon} from './sculta.mjs'

// V01/V02: height, half breadth, face plane, occiput, row on face.png.
// Distribute the jaw towards the ear separately from the front of the chin.
const skull=[
 [147.97,.01,6.2,6.13,1245],[148.2,.89,6.53,3.1,1227],[148.91,2.34,6.65,-1.51,1159],
 [149.98,3.89,6.71,-4.61,1061],[150.78,4.61,7.02,-6.2,995],[151.52,5.13,7.09,-7.07,932],
 [152.42,5.7,7.23,-8.43,852],[153.79,6.26,7.28,-9.22,735],[154.93,6.63,7.46,-9.78,644],
 [155.66,6.76,7.59,-10.08,578],[157.04,6.95,7.79,-10.37,470],[158.34,6.92,7.93,-10.42,372],
 [160.4,6.73,7.8,-10.16,219],[162.35,6.28,7.21,-9.59,134],[164.59,5.38,5.8,-8.35,87],
 [166.41,3.78,3.49,-6.42,65],[167.58,.022,-1.29,-1.33,52]]
const lid=[[115,602,603],[163,579,603],[210,563,608],[267,556,612],[313,552,609],
  [352,549,603],[388,546,592],[421,544,573],[446,547,557],[467,551,552]]
const faceMat=mat('Tea light',0xfffdfc,.8,0,'face',true),lash=mat('Lash',0x392129,.78)
function surface(x,y){
  const [w,front,rear]=sample(skull,y),u=clamp(x/w,-1,1),a=sqrt(1-u*u),ax=abs(x)
  const bump=(cx,cy,sx,sy)=>exp(-sq((ax-cx)/sx)-sq((y-cy)/sy))
  const z=lerp((front+rear)/2,front,a**.69)
  const nose=.89*bump(0,153.31,.67,1.34)+.64*bump(0,152.78,.58,.55)+.21*bump(0,154.5,.69,1.77)
  const lips=.341*bump(0,150.94,1.42,.241)+.306*bump(0,150.51,1.33,.245)-.183*bump(0,150.76,1.34,.111)-.154*bump(0,150.14,.9,.19)
  const orbit=.24*bump(3.93,154,2.3,1.42)-.57*bump(3.47,155.68,2.27,1.16)+.37*bump(3.41,155.72,1.54,.62)+.16*bump(3.37,157.15,1.77,.54)
  return z+(nose+lips+orbit)*fade(a,.06,.47)
}
function lidY(px){
  let y=155.66-(px-578)/85
  for(let i=0;i<3;i++)y+=(sample(skull,y)[3]-px)/84
  return y
}
function face(){
  const visage=blink=>grid(168,158,(u,v)=>{
    const t=2*u-1,a=t*(.48+.52*t*t)*PI,c=cos(a),s=sin(a)
    const h=v<.74?147.97+11.7*v/.74:159.67+7.91*(v-.74)/.26
    const [w,f,b,py]=sample(skull,h),x=w*s,dx=abs(x)*78.2
    let y=h
    if(blink&&c>.28&&dx>115&&dx<467&&py>456&&py<671){
      const [hi,lo]=sample(lid,dx)
      const delta=(lo-hi)*clamp((py-453)/(hi-453))*clamp((lo-py)/(lo-hi))
      y=lidY(py+.998*delta)
    }
    const z=c>0?surface(x,y):lerp((f+b)/2,b,-c)
    const lift=4.86*fade(z,5.6,-6)*fade(h,158.1,149.82)
    const wash=fade(c,.53,.11),jaw=fade(h,152.2,148)
    const tx=lerp(627+78.2*x*(1-.26*jaw),627+Math.sign(s)*569,wash)
    const ty=lerp(py,941,wash)
    const shadow=.244*fade(z+1.55*(h-148)-.32*abs(x),5.72,2.44)+.19*fade(h,156,161)+.05*fade(abs(x),4.8,6.7)
    return [x,y+lift,z,tx/1254,ty/1254,1-shadow*.73,1-shadow,1-shadow*.94]
  },true)
  const mask=morph(visage(false),visage(true),'Blink')
  const {normal:n,position:p}=mask.attributes
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),x=p.getX(i),y=p.getY(i)
    const q=V().fromBufferAttribute(n,i).lerp(V(x*.083,(y-155.4)*.06,1).normalize(),.63*fade(z,3,6.2)).normalize()
    n.setXYZ(i,q.x,q.y,q.z)
  }
  // Eyelid motion must not change the shading of the chin, lips or nose.
  mask.morphAttributes.normal[0].copyArray(n.array)
  add('Face',mask,faceMat,j.head)
  for(const s of sides){
    const border=(t,closed)=>{
      const dx=124+334*t,[top,bot]=sample(lid,dx),x=s*dx/78.2
      const y=lidY(closed?bot:top)
      return [x,y,surface(x,y)+.026]
    }
    const lashes=closed=>grid(64,4,(t,v)=>{
      const [x,y,z]=border(t,closed)
      return [x+s*.063*v,y+.096*(2*v-1)*sin(PI*t)**.5,z+v*.126*sin(PI*t)]
    })
    add('Eyelids',morph(lashes(false),lashes(true),'Blink'),lash,j.head)
    for(let i=0;i<16;i++){
      const t=.265+.708*i/15,L=.072+.334*t**2+(i%4?0:.131)
      const cluster=closed=>grid(3,6,(u,v)=>{
        const [x,y,z]=border(t,closed)
        return [x+s*(v*L*(.09+t)+.149*(u-.5)*(1-v)),y+v*v*L*(closed?-.53:.79),z+v*L*.84]
      })
      add('Eyelids',morph(cluster(false),cluster(true),'Blink'),lash,j.head)
    }
    // The ear sits behind the ascending ramus. Keep a small bowl inside the helix.
    const ear=(a,r)=>{
      const q=sin(a)*r,c=cos(a)*r,rim=.39*exp(-sq((r-.85)/.137))
      return [s*(6.88+.56*q+rim+.12*c+.28*r),154.24+c*2.27,-1.39-1.43*q*(1+.26*c)-.67*c]
    }
    bead('Ear',[s*6.27,154.24,-1.49],.43,skin,j.head,2.08,1.35,22)
    const g=grid(50,24,(u,v)=>ear(tau*u,v),true,s===1)
    add('Ear',shade(g,(x,y,z,i)=>{
      const d=.58*fade(Math.floor(i/51),20,8)*fade(y,151.94,153.42)
      return [1-d*.51,1-d,1-d*.92]
    }),skin,j.head)
    line('Ear',series(27,t=>ear(t*PI*1.24-.95,.47+.105*t)),.106,skin,j.head)
    line('Ear',series(14,t=>ear(1.82*t+.46,.36*t+.16)),.085,skin,j.head)
  }
}

// Continue the binding across the seam where the crown becomes the plait.
const gathered=(y,x,z)=>[j.head,j.nape,fade(y,153.1,146.7)*fade(z,-2.96,-7.85)]
const rand=random(2461)
function strand(path,axis,at=j.head,depth=.36,brightness=1,k=27){
  const width=path.map((p,i)=>[i/(path.length-1),p[3]])
  const max=Math.max(...width.map(p=>p[1])),u0=.14+rand()*.69
  const g=sweep(path,axis,(a,t)=>{
    const w=Math.max(.009,sample(width,t)[0]),u=sin(a)
    const tone=clamp(brightness*(1-.27*abs(u)**4)*(.8+.20*fade(t,0,.21))*(1+.35*exp(-sq((t-.334)/.07))),.24,1.18)
    return [u*w,cos(a)*w*depth,u0+u*Math.min(max*.056,.12),t,tone,tone,tone]
  },max<.27?6:max<1?10:14,k)
  if(at===j.head){
    // Keep the silhouette round where parting and fringe overlap at the crown.
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)+1.95
      if(y<161)continue
      const r=Math.sqrt(sq(x/9.14)+sq((y-157.82)/11.82)+sq(z/11.41))
      if(r<=.969)continue
      const f=lerp(1,.986/r,.87*fade(y,161,166)*fade(r,.969,1.015))
      p.setXYZ(i,f*x,157.82+f*(y-157.82),f*z-1.95)
    }
    g.computeVertexNormals()
  }
  add('Locks',g,hair,at===j.head?gathered:at)
}
function crown(){
  const rows=[[146.46,2.12,2.02,-7.32],[148,4.98,4.56,-5.82],[151,6.83,7.58,-4.37],
    [154.18,7.79,9.44,-3.28],[157.88,8.14,10.88,-2.49],[161.61,8.4,10.43,-2.27],
    [164.2,7.48,9.06,-2.17],[166.46,5.84,7.22,-2.03],[168.01,4.03,5.09,-1.96],[169.04,2.21,2.76,-1.95],[169.39,.07,.08,-1.95]]
  const cap=(a,t,h=0)=>{
    const c=cos(a),y=lerp(146.58+7.46*fade(c,-1,-.03)+6.72*fade(c,-.31,.78),169.39,t)
    const [w,d,z]=sample(rows,y)
    return [(w+h)*sin(a),y,z+(d+h)*c]
  }
  add('Crown',grid(102,62,(u,t)=>{
    const p=cap((u-.5)*tau,t)
    return [...p,.5+p[0]*.051,1-t,.78,.75,.84]
  },true),hair,gathered)
  for(const s of sides){
    for(let i=0;i<16;i++){
      const p=i/15,a=s*(.54+p*2.57),angle=t=>lerp(a,s*PI,fade(t,.08,1)*(.91-.048*p))
      const path=series(18,t=>{
        const b=angle(t)
        const [x,y,z]=cap(b,lerp(.945-.36*(1-p),.005,t),.066+.165*sin(t*PI))
        const end=fade(t,.84,1)
        return [lerp(x,.3*s,end),lerp(y,146.4,end),lerp(z,-10,end),.047+(1.33+.22*rand())*sin(t*PI)**.65]
      })
      strand(path,t=>[cos(angle(t)),0,-sin(angle(t))],j.head,.285,.86+.19*rand(),38)
    }
    // Lay the locks across the crown from a shallow side part. Following the
    // scalp tangent here keeps their width out of the silhouette in plan view.
    for(let i=0;i<8;i++){
      const t=i/7,a=s*(.66+1.78*t),z0=4.04-11.83*t+.38*s+.24*sin(i*2.61+s)
      const path=series(24,u=>{
        const b=lerp(a,s*3.11,fade(u,.28,1)*.95)
        const [x,y,z]=cap(b,lerp(.82,.034,fade(u,.32,1)),.14+.28*sin(PI*u))
        const blend=sin(Math.min(1,u/.45)*PI/2),end=fade(u,.78,1)
        const top=169.43-.058*sq(z0+1.94)-.31*fade(u,.115,0)+.068*sin(19*t+s)
        return [lerp(lerp(1.65-.94*t-s*.21+.32*sin(10*t),x,blend),s*.43,end),lerp(lerp(top,y,blend**2.22),146.54,end),
          lerp(lerp(z0,z,fade(u,0,.5)),-10.33,end),(.2+.69*fade(u,0,.17)+.42*sin(u*PI)**.55+.11*sin(t*PI))*fade(u,1,.86)]
      })
      strand(path,u=>{
        const b=lerp(a,s*3.11,fade(u,.28,1)*.95)
        return [cos(b)*fade(u,.04,.51),.06,-s*lerp(1,abs(sin(b)),fade(u,.19,.48))]
      },j.head,.344,.89+.15*t,46)
    }
    // Swept sections turn under the ears and gather above the tie.
    for(let i=0;i<3;i++){
      const f=i*.56
      strand([[s*6.11,160.74+f,-4.31,.11],[s*(7.21+.21*i),155.63+f,-5.64-1.11*i,1.27],
        [s*(6.7-.51*i),152.18+f,-5.01-2.36*i,1.65],[s*(5.12-.75*i),149.38+f,-6.48-2.05*i,1.58],
        [s*(1.88-.47*i),147.67,-8.74-1.03*i,1.02],[s*.96,146.68,-9.75,.1]],[0,-.52,-1],j.head,.73,.88+.041*i,39)
    }
    // A few loose strands sweep behind the comb toward the low tie.
    for(const i of [0,1]){
      const p=[[5.74,164.21,3.51],[7.95,161.97,1.26],[9.1,159.39,-2.06],
        [8.14,157.68,-7.81],[5.84,155.08,-11.72],[3.23,151.55,-12.77],[1.18,148.82,-10.52]]
      strand(p.map(([x,y,z],k)=>[s*(x+.19*i),y+sin(k*1.56+i)*.82*i,z+.58*i,
        [.06,.168,.211,.146,.109,.072,.014][k]*(1-.66*i)]),[0,1,-.24],j.head,.55,1.14,42)
    }
    const lock=limbs[+(s>0)].lock
    const sway=y=>[j.head,lock,fade(y,157.7,150)]
    for(let i=0;i<4;i++){
      const d=i*.31
      strand([[s*(5.41+d),163.81,2.61,.16],[s*(6.45+d),159.74,2.11,.93],
        [s*(6.78+d),155.98,1.02,.97-d*.28],[s*(6.76+d),152.23,1.09,.93-d*.15],
        [s*(7.24+d),147.3,1.34-.18*i,.74-d*.16],[s*(7.09+d),143.8+i*.46,2.31-.19*i,.491],
        [s*(6.28+.64*d),141.77+i*.46,3.52-.27*i,.26],[s*(4.68+.19*i),140.39+i*.33,4.41-.35*i,.013]],
        [.65,0,.83*s],sway,.52,1-.069*i,46)
    }
    for(const i of [0,1]){
      strand([[s*7.1,161.34,-.81-i,.043],[s*(8.08+i*.18),157.2,.42-i,.11],[s*(9.51+.29*i),152.73-i,1.44-i,.078],
         [s*(9.12+.2*i),148.1-i,2.58-i,.044],[s*(8.49+.32*i),146.34-i*1.08,4.35-i,.017]],[1,0,.14],sway,.65,1,31)
      strand([[s*5.57,163.34,4.51+i,.14],[s*6.42,160.44,4.28+i*.52,.78],
         [s*6.82,156.31,3.19+i*.59,.53],[s*6.12,153.64,2.66+i*.46,.274],
         [s*5.42,151.89+i*.42,4.01+i*.49,.012]],[.74,0,.65*s],j.head,.52,1+.05*i,32)
    }
    strand([[s*4.91,165.72,3.13,.21],[s*5.88,162.37,5.55,1.75],[s*6.64,158.9,5.17,1.41],
      [s*7.03,155.9,3.72,1.07],[s*7.42,154.49,2.38,.66],[s*8.04,153.82,-.2,.015]],[.52*s,-.45,.94],j.head,.44,1.07,39)
    strand([[s*3.22,166.57,4.85,.3],[s*4.94,164.24,6.71,1.31],[s*5.84,161.68,6.72,1.21],
      [s*6.23,158.03,5.79,.87],[s*6.72,155.85,4.44,.45],[s*7.18,154.94,2.14,.014]],[.71*s,-.43,.78],j.head,.41,.979,41)
  }
  const fringe=[
   [[2.9,166.8,3,.6],[1.59,167.68,4.2,1.29],[-1.1,166.7,7.21,2.65],[-2.7,162.58,8.32,2.34],[-4.85,158.76,7.78,1.47],[-7.68,155.76,5.09,1.05],[-8.69,154.52,2.54,.03]],
   [[2.49,166.76,4.78,.86],[1.42,165.8,7.61,1.91],[.42,162.8,9,1.48],[-.51,159,9.12,1.24],[-1.27,156.72,8.6,.76],[-2.3,155.08,8.24,.02]],
   [[2.51,166.12,4.31,.82],[2.12,164.54,7.94,1.18],[1.75,161.46,9.12,1.13],[1.19,158.63,8.91,.983],[.2,155.67,8.61,.45],[-1.58,154.04,8.17,.016]],
   [[2.63,165.38,4.28,.42],[2.7,163.19,7.95,.65],[2.15,159.48,8.42,.43],[1.12,156.25,8.49,.24],[-.02,154.96,8.42,.013]],
   [[2.38,166.37,4.74,.47],[3.42,167.16,4.51,1.72],[5.32,164.89,6.13,1.97],[6.18,160.35,6.5,1.38],[6.97,156.73,5.48,.84],[8.02,154,2.95,.54],[8.92,153.11,1.23,.022]],
   [[2.58,166.51,4.08,.41],[4.06,164.84,6.81,1.09],[4.54,161.05,7.73,.63],[5.1,157.62,6.62,.33],[5.47,155.35,6.08,.017]],
   [[2.64,167.01,3.42,.45],[4.77,167.47,3.81,1.49],[6.64,164.48,4.06,1.78],[7.72,160.97,3.46,1.37],[9.76,158.75,2.38,.71],[11.18,158.58,2.09,.019]],
   [[1.24,166.06,3.71,.97],[-2,167.89,4.78,1.87],[-5.26,165.51,5.91,2.27],[-6.56,162.06,5.81,1.39],[-7.91,159.37,4.33,.84],[-9.91,157.68,3.16,.01]]]
  for(const [i,p] of fringe.entries()){
    strand(p,[1,.11,i<4?.17:-.17],j.head,.36,1.025,44)
    for(const v of [-1,1]){
      const wisps=p.map(([x,y,z,w],k)=>[x+v*w*(1.04+.19*sin(k))+.18*v,y+.26*sin(k*1.41),z+.24+.08*k,k===p.length-1?.008:w*.052])
      strand(wisps,[1,.14,.03],j.head,.42,1.08,32)
    }
  }
  for(const s of sides)strand([[1,166.33,4,.03],[1.1+s*2.26,169.1,2.72,.11],[1+s*4.84,167.9,.48,.063],[s*7.18,164.29,-1.77,.011]],[1,.45,0])
}
function braid(){
  const at=(y,x,z)=>y>140?gathered(y,x,z):y>121?[j.braid,j.nape,fade(y,126,141)]:
    y>104?[j.braidEnd,j.braid,fade(y,107,124)]:[j.tuft,j.braidEnd,fade(y,97,104)]
  const mid=y=>sample([[89,-20.45],[97,-20.04],[101,-17.63],[109,-12.81],[116,-11.59],[122,-10.74],[131,-12.57],[141,-12.03],[147,-9.94],[150,-9.53]],y)[0]
  const w=y=>1.45+1.28*fade(y,99,139),ties=[146.78,123.95,100.09]
  // Three interlacing locks with an alternating front/back pass at every crossing.
  for(let i=0;i<3;i++){
    const p=series(112,t=>{
      const y=148.26-48.54*t,a=9.6*PI*t+i*tau/3
      const r=w(y)*(1-.29*exp(-sq(Math.min(...ties.map(h=>abs(h-y)))/2.16)))
      return [r*.71*cos(a),y,mid(y)+r*.395*sin(a*2),r*.55]
    })
    strand(p,[1,0,.21],at,.83,.83+.076*i,170)
  }
  for(const y of ties){
    const r=1.22*w(y)
    // Each wrap follows the local bend of the plait, including the turn over the obi.
    const tie=(a,h)=>[r*sin(a),h,mid(h)+r*.67*cos(a)]
    add('Ties',rings([[y-.99,r],[y+.98,r]],42,9,tie),cord,at)
    for(let i=-2;i<3;i++)trim('Ties',a=>tie(a,y+i*.39+.16*sin(a+i)),.105,i===-2?steel:cord,at)
  }
  for(let i=0;i<14;i++){
    const a=i*tau/14,x=cos(a),z=sin(a)
    strand([[x*.87,100.82,mid(100.82)+z*.46,.36],[x*.96,98.78,mid(98.78)+z*.51,.43],
      [x*1.63,97.05,-20.06+z*.96,.79],[x*2,94.96,-20.88+z*1.2,.68],[x*1.57+.4,91.99+z,-21.22+z*1.13,.38],[x*.8+.68,90.46+2*z,-21.28+z*.62,.014]],[1,0,.17],at,.49,.86+rand()*.23)
  }
}
function comb(){
  const yaw=-61*PI/180,pitch=-19*PI/180,p=V(-9.06,160.14,-2.58)
  const to=(x,y,z)=>V(x,y,z).applyAxisAngle(V(1,0,0),pitch).applyAxisAngle(V(0,1,0),yaw).add(p).toArray()
  const arc=(t,inside)=>{
    const a=lerp(1.98,5.65,t),b=lerp(a,3.815,.66),d=inside*1.88*sin(PI*t)
    return [3.27*cos(a)-d*cos(b),3.27*sin(a)-d*sin(b)]
  }
  const border=[...series(31,t=>arc(t,false)),...series(31,t=>arc(1-t,true)).slice(1,-1)]
  const base=cast('crescent',polygon(border,.26)+' | rot(90,0,0)',steel,null,{at:' | rot(-19,0,0) | rot(0,0,-61) | move(-9.06,2.58,160.14)'})
  add('Crescent',base.rotateX(pitch).rotateY(yaw).translate(...p.toArray()),steel,j.head)
  for(const h of [0,1])line('Crescent',series(44,t=>to(...arc(t,h),.15)),.09,silver,j.head)
  line('Crescent',series(41,t=>to(...arc(t,.46),.16)),.055,silver,j.head)
  for(let i=0;i<8;i++){
    const t=.18+.087*i
    for(const s of sides){
      const p=series(10,u=>to(...arc(t+.055*u,.46+s*.41*u),.18))
      line('Crescent',p,.046,silver,j.head)
    }
    bead('Crescent',to(...arc(t,.46),.19),.091,silver,j.head)
  }
  // The short teeth embed in the hair behind the temple.
  for(let i=0;i<5;i++){
    const [x,y]=arc(.29+.099*i,.69)
    const path=series(8,t=>to(x+t*1.19,y+t*1.76,-.08-t*2.17))
    line('Crescent',path,.084,steel,j.head)
    bead('Crescent',path.at(-1),.084,steel,j.head)
  }
  const hook=to(...arc(.55,0),.17)
  line('Drop',[hook,[hook[0],hook[1]-.59,hook[2]],[hook[0],hook[1]-1.48,hook[2]]],.067,silver,j.jade)
  for(const h of [.13,.63,1.07])bead('Drop',[hook[0],hook[1]-h,hook[2]],.191,silver,j.jade)
  const [x,y,z]=hook
  add('Drop',rings([[-3.58,.04],[-3.41,.4],[-2.99,.574],[-2.48,.51],[-1.83,.31],[-1.33,.075]].map(([h,r])=>[y+h,r,r,z,x]),19,15),jade,j.jade)
  bead('Drop',[x,y-3.62,z],.117,silver,j.jade)
}
export function portrait(){face();crown();braid();comb()}
