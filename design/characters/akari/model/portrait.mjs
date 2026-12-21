import {PI,sin,cos,tau,lerp,fade,clamp,grid,sample,V,exp,pow,random} from '../../../../dist/geometry.js'
import {sides} from './rig.mjs'
import {colorAt,sweep,stretch,series,sq,morph,unit} from './mesh.mjs'

// Landmarks from V01/V02 and face.png. Chin, lower lip, upper lip, nose,
// cheekbone, eyes, temples, parietal dome. Last columns are texture pixels.
const skull=[
 [138.91,.077,5.08,5.03,1246,7],[139.19,1.15,5.71,3.1,1215,73],
 [139.73,2.13,5.99,.21,1152,139],[140.6,3.36,5.98,-2.63,1068,213],
 [141.39,4.07,6.27,-4.3,997,260],[141.76,4.36,6.41,-4.91,964,286],
 [142.38,4.86,6.58,-5.81,903,309],[143.1,5.35,6.68,-7.11,846,345],
 [144.33,6.01,6.92,-8.3,741,393],[145.62,6.39,7.06,-9.12,625,429],
 [146.78,6.61,7.22,-9.58,541,433],[147.82,6.74,7.39,-9.91,472,445],
 [149.13,6.81,7.53,-10.01,380,468],[150.88,6.86,7.53,-9.9,255,475],
 [153.04,6.62,7.21,-9.29,136,444],[155.3,6.14,6.39,-8.61,74,320],
 [157.64,4.99,4.93,-6.98,49,210],[159.33,3.42,3.31,-5.17,33,126],[160.46,.035,-.68,-.77,20,2]]
const eyelid=[[112,588,589],[140,548,586],[182,516,588],[222,500,594],[263,497,597],
 [307,496,594],[344,500,584],[372,506,568],[394,510,541],[411,511,514]]
function sculpt(a,y){
  const [w,F,B,py,pw]=sample(skull,y),c=cos(a),s=sin(a),x=w*s,X=Math.abs(x)
  let z=lerp((F+B)*.5,F,c>0?pow(c,.69):c)
  if(c>0){
    const bump=(x0,y0,w,h)=>exp(-sq((X-x0)/w)-sq((y-y0)/h))
    const nose=.49*bump(0,144.29,.68,1.25)+.91*bump(0,143.69,.653,.73)+.142*bump(.54,143.26,.28,.35)
    const sockets=-.41*bump(3.33,146.83,2.65,1.44)+.43*bump(3.55,146.66,1.99,.96)+.24*bump(3.76,145.21,2.16,1.34)
    const mouth=.168*bump(0,141.93,1.46,.3)+.216*bump(0,141.43,1.3,.32)-.081*bump(0,141.74,1.69,.145)-.028*bump(0,140.94,.93,.29)
    z+=fade(c,0,.46)*(nose+sockets+mouth+.13*bump(3.64,148.28,2.37,.5))
  }
  const lift=4.97*fade(z,5.3,-6.67)*fade(y,149.1,141.03)
  let dx=pw*s*(1+.018*c*c-.04*fade(y,142,140))
  let row=py
  const back=fade(c,.16,-.12)
  dx=lerp(dx,Math.sign(s)*524,back)
  row=lerp(row,953,back)
  return [x,y+lift,z,(627+dx)/1254,row/1254]
}
function facePixel(x,y){
  let h=146.78+(541-y)/70,a=Math.asin(x/444)
  for(let i=0;i<4;i++){
    const [,,,u,v]=sculpt(a,h)
    h+=(v*1254-y)/70
    a+=(x+627-u*1254)/(433*cos(a))
  }
  return V(...sculpt(a,h).slice(0,3))
}

export function portrait(A,R){
  const {put,line}=A.layer('Face'),head=R.head
  const paint=A.finish('Honey',0xfffcff,.84,0,'face',{vertexColors:true})
  const lash=A.finish('InkLashes',0x321219,.7)
  function surface(blink=0,smile=0){
    return grid(176,188,(u,v)=>{
      const t=u*2-1,a=PI*t*(.46+.54*t*t)
      const y=v<.71?138.91+10.35*v/.71:149.26+(160.46-149.26)*(v-.71)/.29
      const p=sculpt(a,y),[x,h,z,tx,ty]=p,dx=Math.abs(tx*1254-627),py=ty*1254
      if(blink&&z>2&&dx>112&&dx<411&&py>422&&py<628){
        const [up,low]=sample(eyelid,dx)
        const dw=fade(dx,112,135)*fade(dx,411,392)
        const f=clamp((low-py)/Math.max(1,low-up))*fade(py,437,up)
        const adjusted=y-(low-up)*dw*f/70.9
        const eye=sculpt(a,adjusted)
        p.splice(0,3,...eye.slice(0,3))
      }
      if(z>3){
        const lip=exp(-sq((h-141.81)/.8)-sq((Math.abs(x)-1.92)/1.06))
        p[0]+=Math.sign(x)*.19*smile*lip;p[1]+=(x<0?.084+.418*smile:.04+.264*smile)*lip
        p[1]+=.175*smile*exp(-sq((h-145.58)/.9)-sq((Math.abs(x)-3.49)/1.4))
      }
      return p
    },true)
  }
  const skin=surface(),{position:p,normal:n}=skin.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
    const soft=V().fromBufferAttribute(n,i).lerp(unit(x*.083,(y-146.72)*.03,1),.56*fade(z,2.4,5)).normalize()
    n.setXYZ(i,soft.x,soft.y,soft.z)
  }
  colorAt(skin,(x,y,z)=>{
    const a=.24*fade(y,148,155)+.075*fade(Math.abs(x),4.6,7)+.32*fade(z,4.6,-2)*fade(y,146,139)
    return [1-.74*a,1-a,1-a*.88]
  })
  put(morph(skin,['Blink',surface(1)],['Smirk',surface(0,1)]),paint,head)
  for(const s of sides){
    // Cupped pinna, helix and back of ear meet at a common rim.
    function ear(t,r,d){
      const x=sin(t),y=cos(t),f=(.5+.5*y)
      const bump=.33*exp(-sq((r-.86)/.12))
      return [s*(7.01+.72*x*r+(d?bump-.095:-.5*(1-r))-.19*r*r+.18*y*r),
        145.81+2.43*y*r,.13-1.57*x*r-.58*y*r+(d?.21*bump:0),
        (627+s*(557+57*x*r+7*f))/1254,(621-168*y*r)/1254]
    }
    put(grid(36,22,(a,v)=>ear(a*tau,v,true),true,s>0),paint,head)
    put(grid(36,12,(a,v)=>ear(a*tau,v,false),true,s<0),A.skin,head)
    for(let j=0;j<15;j++){
      const t=j/14,dx=206+190*t,len=.073+.242*t*t+(j%4===0?.104:0)
      const [high,low]=sample(eyelid,dx)
      function fan(closed){
        const o=facePixel(s*dx,closed?low:high-8)
        return grid(2,5,(u,v)=>[o.x+s*len*v*(.27+t),o.y+len*v*v*(closed?-.65:.79)+(u-.5)*.092*(1-v),o.z+.035+v*len*.89])
      }
      put(morph(fan(false),['Blink',fan(true)],['Smirk',fan(false)]),lash,head)
    }
  }
  const porcelain=A.finish('Porcelain',0x291729,.17,.28)
  const cuff=t=>[-6.92-.32*sin(t),142.93+.9*cos(t),.63+.65*sin(t)]
  put(stretch(series(19,t=>cuff(.17+t*5.67)),t=>.079+.142*sin(PI*t)**.72,12,38),porcelain,head)
  line(series(9,t=>cuff(4.6+.1*t)),.19,A.bronze,head,12,8)
}

// Each tress has a closed oval section. Thin tracing strands have their own
// centre lines and frames, including where the main lock turns away from camera.
export function hair(A,R){
  const batch=A.layer('Hair'),rng=random(842)
  function put(g,m,b){
    // Sweep the part over the curved crown and spread out the waves below the nape.
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),c=fade(y,151,162)
      const loose=fade(y,146,115),wave=sin(.291*y+.119*x)
      p.setXYZ(i,x*(1+.048*loose),y+c*(.43-.028*sq(z+2.67)-.0077*x*x),
        z+.21*c*fade(z,1,8)-loose*(2.54+1.32*wave+.086*(z+14)))
    }
    g.computeVertexNormals()
    batch.put(g,m,b)
  }
  const copper=A.finish('Copper',0xe6e9ff,.56,.038,'hair',{vertexColors:true,emissive:0x250f1b})
  const wine=A.finish('Undercoat',0x5f1d2a,.63)
  const shine=A.finish('Glints',0xcc5a51,.42,.09)
  const crown=R.head
  const mass=(x,y,z)=>y>141?[R.nape,crown,fade(y,141,150)]:
    y>125?[R.waves,R.nape,fade(y,125,141)]:[R.ends,R.waves,fade(y,105,125),R.limbs[+(x>0)].lock,.74*fade(Math.abs(x),5,17)]
  const fringe=s=>(x,y)=>[R.limbs[+(s>0)].strand,crown,fade(y,140,148)]
  let select=0
  const fiber=[.082,.241,.398,.576,.744,.912]
  function lock(points,axis=[1,0,0],joint=mass,thickness=.41,brightness=1,k=32,twist=0,detail=true){
    const track=points.map(p=>p.slice(0,3))
    const width=points.map((p,i)=>[i/(points.length-1),p[3]])
    const strip=fiber[select++%6],st=.05+rng()*.27,span=.59+rng()*.075
    const surface=(angle,t,small=0)=>{
      const w=Math.max(.012,sample(width,t)[0]*(.25+.75*fade(t,0,.16))*(.18+.82*fade(t,1,.73))),q=twist*sin(PI*t)+.14*sin(t*tau)
      const x=sin(angle)*w,y=cos(angle)*thickness*w
      const u=strip+sin(angle)*.073
      const h=brightness*(.43+.57*Math.abs(cos(angle))**.8)*(.68+.32*fade(t,0,.26))
      return [x*cos(q)-y*sin(q),x*sin(q)+y*cos(q),u,st+t*span,h,h*.951,h*.99]
    }
    put(sweep(track,axis,surface,detail?16:11,k),copper,joint)
    if(!detail)return
    for(const sign of [-1,1]){
      const path=points.map(([x,y,z,w],i)=>{
        const a=typeof axis==='function'?axis(i/(points.length-1)):axis
        const t=i/(points.length-1),r=w*sign*(.89+.27*sin(t*5+select))*(.25+.75*fade(t,0,.16))*(.18+.82*fade(t,1,.73))
        return [x+a[0]*r,y+a[1]*r,z+a[2]*r]
      })
      put(stretch(path,t=>.009+.029*sin(t*PI)**.8,5,k),sign<0&&select%4===1?shine:wine,joint)
    }
  }
  // Hairline recedes above the right ear. A full cap spans the occiput.
  put(grid(72,38,(u,v)=>{
    const a=(u-.5)*tau,h=(1-v)*(1.6-.435*cos(a)+.25*fade(-cos(a),0,.5))
    return [7.51*sin(a)*sin(h),150.7+10.53*cos(h),-1.32+9.41*cos(a)*sin(h),
      .08+.82*u,.18+(1-v)*.72,.52,.41,.49]
  },true),copper,crown)
  // Central overlapping cascades, shorter interior and longer exterior waves.
  for(let j=-6;j<=6;j++){
    const t=j/6,a=Math.abs(t),z=-1.18+1.8*a
    const m=sin(j*3.9),w=3+1.4*rng(),end=99+rng()*8+3*a
    lock([[-.9+5.5*t,160.4,-5.6+1.4*a,.64],[t*7.9,155.5,-10.3+4.1*a,2.4],
      [t*9.4,146.3,-11.8+2.8*a,w*.86],[t*12.8+m,137.1,z-12.8,w],
      [t*16.9-1.5*m,128.8,z-15+m,1.18*w],[t*17.8+2.32*m,120.6,z-16.5,w],
      [t*21.9-1.2*m,111.1,z-19.3+2*m,2.54],[t*23.1+1.1*m,end+1,z-19.8,1.3],
      [t*20.2+2.5*m,end,z-17.7,.017]], [1,0,.28*t],mass,.66,.53,51,.31*m,false)
  }
  for(let j=-5;j<=5;j++){
    const t=j/5,d=Math.abs(t),m=sin(4.29*j+.3),a=cos(3.77*j),h=104+3*m+2*a+3*d
    lock([[-1.33+t,161.8,-3,.19],[t*6,158.6,-8.99+2.7*d,2.34],
      [t*8.5+.5*a,151.9,-12.24+3.15*d,2.65],[t*10.2+1.38*m,144,-13.3+1.7*d,2.48],
      [t*14.9+2*a,135.5,-16.1+2*d,3.3],[t*16.5-1.8*m,128,-18.96+2*d,3.18],
      [t*21.5+1.5*a,120,-20.5+3*d,2.9],[t*20+2*m,h+4,-21.5+m,1.65],
      [t*17.8-2*a,h,-20.95+.8*m,.63],[t*18.2-3.5*a,h+1.2,-18.2,.02]],
      [1,.04,.3*t],mass,.43,.9,61,m*.51)
  }
  for(const s of sides){
    // Crown fans leave a part just to her right. The ear breaks the outline.
    for(let j=0;j<8;j++){
      const t=j/7,Z=6.3-13*t,x=-1.69+.55*t,tuck=s<0?4.85*(1-t):0
      lock([[x,162.47-1.25*t,3.2-7*t,.17],
        [x+3.57*s,161.65-1.2*t,4.25-9*t,1.4],[s*(6.72-.92*t),157.74+.67*t,5.9-12*t,1.58],
        [s*(7.24+1.22*sin(PI*t)),153.33,Z-.55,1.79],[s*(7.3+1.65*t),149.7-j*.24,Z-2.23-.77*tuck,1.59],
        [s*(7.56+1.6*t),145.89-2*t,Z-5.43-tuck,1.38],[s*(8.1+2*t),137.33,Z-9-tuck,.012]],
        [.2*s,0,1],mass,.56,.98,39,.06*s,j%2===0)
    }
    for(let j=0;j<7;j++){
      const t=j/6,f=sin(3.69*j+s),a=cos(5*j+s),Y=104+2*a+f*3
      const z=-6.2-5.7*t
      lock([[s*6.9,151,-3.7-2*t,.4],[s*8.73,146.2,-5-2*t,1.92],
        [s*(9.8+1.44*t),140.6,z-.12,2.29],[s*(10.5+t*6+f),135.2,z-3.1,2.58],
        [s*(13+7*t+2.15*a),128.7,z-3.85,2.7],[s*(13.4+t*11+2*f),120.5,z-4.7,2.59],
        [s*(16.5+11*t+1.82*a),113.04,z-5.3,1.96],[s*(14.95+10*t+3.78*f),Y,z-6.5,1.48],
        [s*(12.1+8.9*t+2*a),Y-1.71,z-4,.55],[s*(10.81+8.72*t+2*a),Y+1.06,z-3,.01]],
        [.91,0,s*.39],mass,.43,.84+.12*t,56,.5*f)
    }
    for(let j=0;j<9;j++){
      const t=j/9,a=sin(j*2.73),v=cos(4*j),end=101+8*t
      const path=[[s*7,151.36,1-5*t],[s*(8.8+t*2),145,-5-4*t],[s*(10+t*3),137,-8-t*2],
        [s*(14.3+t*7+3.7*a),131,-10-t*5],[s*(16.4+7.8*t+3*v),124,-13+v],
        [s*(22.63+6*t+2.1*a),117,-11.7-v*3],[s*(23.39+t*7+2*v),end+1.49,-13.17],
        [s*(20+t*8),end,-15.8],[s*(18+9*t),end+2.7,-17]]
      put(stretch(path,x=>.01+(.05+.034*(j%4))*sin(PI*x),6,55),j%3?wine:shine,mass)
    }
  }
  // Short flyaways around the temple. Longer, narrow outer locks lift
  // away from the heavier layers between the shoulder blades and sash.
  for(const s of sides){
    for(let j=0;j<4;j++){
      const x=s*(5.18+1.09*j),y=128.6+1.6*j
      lock([[x*.95,151,-8.73,.08],[x*1.18,143.5,-12.65-j*.32,.83],
        [x*1.54,135,-17.77+j*.57,1.32],[x*1.91,127,-17.29+j,.95],
        [x*2.58,118.6,-22.45+.63*j,1.21],[x*2.24,111.8,-24.36+j,.86],
        [x*2.39,105.7+j,-19.24+1.56*j,.68],[x*2.52,105.25+j,-14.71+j,.2],
        [x*2.42,107+j,-12.76+j,.01]],[.86,0,s*.54],mass,.59,.92,59,.53*s)
      const w=[ [s*6.17,153.25,2.6-j],[s*7.23,149.14,-.16-j*.67],
        [s*(7.05+.61*j),144.67,-2.47-j*1.37],[s*(5.67+.92*j),140.9,-4.12-j*1.94],
        [s*(6.21+j),136.28,-5.7-2*j] ]
      lock(w.map((p,i)=>[...p,[.08,.28,.52,.32,.012][i]]),[.64,0,s*.79],mass,.78,.75,31,.25*s,false)
      const fine=[[s*(5+j*.57),155,-6+j],[s*(8+.5*j),146,-9-j],
        [s*(9.67+j),137.14,-15-.51*j],[s*(12+2*j),y-2,-18.11-j],
        [s*(13+2.66*j),124.22,-23.43-.32*j],[s*(16.31+3.18*j),115.74,-22-j],
        [s*(15.7+3*j),106+j,-24.66+.42*j],[s*(11+3*j),101.2+j,-19],
        [s*(10.42+3*j),103+j,-16.51]]
      put(stretch(fine,t=>.017+.069*sin(t*PI),6,62),j%3?wine:shine,mass)
    }
  }
  // Forelocks are keyed individually to keep the revealed ear and smile clear.
  const front=[
   [[-1.11,161.4,3.87,.34],[-1.77,158.6,6.29,1.65],[-1.17,154.9,8.19,1.71],[-.33,150,8.44,1.24],[.46,147.93,8.27,.62],[1.66,145.47,8.03,.009]],
   [[-1.67,161.45,3.56,.24],[.17,160.17,5.54,1.46],[1.69,156.8,7.29,1.95],[2.12,152.6,8.37,1.83],[1.64,149.21,8.46,1.02],[-.66,145.53,8.21,.012]],
   [[-1.5,161.56,3.46,.52],[1.92,160.44,5.43,1.99],[3.76,157.44,6.78,2.1],[4.41,153.1,7.37,1.69],[4.21,149.96,7.26,.74],[4.68,147.43,6.38,.036]],
   [[-.68,161.42,3.26,.39],[2.61,160.54,4.07,1.78],[5.37,157.71,5.52,1.87],[6.18,153.01,5.75,1.72],[6.69,149.68,4.42,1.2],[6.46,146.03,4.11,.73],[5.41,144.51,4.24,.016]],
   [[-1.28,161.57,3.09,.46],[-3.45,160.68,5.06,1.61],[-4.94,157.87,6.44,1.76],[-5.79,154.6,6.32,1.39],[-6.36,151.23,4.89,1.04],[-6.7,147.94,3.48,.09]],
   [[-1.39,161.69,3.24,.59],[-2.4,159.2,6.15,1.27],[-3.13,156.62,7.51,1.29],[-4.17,153.64,7.5,.86],[-5.34,150.75,6.39,.36],[-5,147.83,5.83,.015]],
   [[-1.64,160.16,4.91,.15],[-1.58,157.8,7.26,.62],[-2.2,155,8.25,.5],[-2.49,151.94,8.41,.24],[-2.65,149.2,8.25,.016]]]
  front.forEach((p,i)=>lock(p,[1,.035,0],crown,.42,1,41,.09*i))
  for(const s of sides){
    for(let j=0;j<3;j++){
      const k=j*.36
      lock([[-1.48+s*k,162.66,k+.8,.09],[-1.33+s*(2.32+k),161.84,4.17,.8],
        [s*(4.53+k),158.21,6.57,1.05],[s*(5.11+1.42*k),154.8,7.24,.79],
        [s*(5.63+1.6*k),150.96,6.71-k,.49],[s*(6.08+1.2*k),147.42,5.43-k,.24],
        [s*(5.7+k),144.1+k,4.44,.006]],[1,0,-.5*s],crown,.36,.79+.103*j,43,.27*s)
    }
  }
  lock([[6.65,153.6,4.27,.31],[7.62,149.7,3.56,1.19],[7.49,145.57,3.67,1.28],[6.64,142.18,4.54,.87],[5,140.75,4.67,.01]],[1,0,-.62],fringe(1),.43,.92)
  lock([[-6.2,152.43,4.88,.23],[-6.89,148.32,3,.63],[-6.06,145.63,3.87,.39],[-5.28,143.66,4.38,.01]],[1,0,.51],fringe(-1),.56,.87)
  for(const p of [
    [[-1.33,161.54,3.38],[-.52,163.11,2.66],[1.28,163.4,2.83],[5.41,160.11,3.34],[8.69,150.23,4.3],[11.89,146,3.07],[12.48,143.26,-2.24]],
    [[-1.74,161.13,3.64],[-4.14,162.49,2.78],[-7.41,159.47,2.01],[-9.2,150,3.21],[-11.22,145,2.71],[-10.03,140.34,-5.96]],
    [[-2,160.29,6.27],[-1.48,156.56,9.15],[1.07,152.16,9.32],[2.85,150.27,8.67],[4.14,148.45,7.61]],
    [[2.71,159.65,6.23],[3.3,155.74,8.65],[2.41,150.54,9.31],[.15,146.34,8.61],[-1.27,145.23,8.14]]
  ])put(stretch(p,t=>.013+.048*sin(PI*t),6,44),wine,crown)
}
