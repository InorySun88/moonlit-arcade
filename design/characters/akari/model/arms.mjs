import * as T from '../../../../dist/vendor/three.js'
import {V,grid,sample,sin,cos,tau,PI,exp,fade,lerp,clamp} from '../../../../dist/geometry.js'
import {side,fromPalm,sides} from './rig.mjs'
import {sq,uv,colorAt,sweep,morph,unit} from './mesh.mjs'

export function sleeves(A,R,parts){
  const {richSkin,gold,bronze,silk,leather,red,black,seam}=A
  for(const [i,L] of R.limbs.entries()){
    const {s,arm,elbow,fold,hand}=L
    const {put,line,rim,bead}=A.layer(side(s)+'Sleeve')
    function bind(x,y,z){
      if(y>126.2)return [arm,L.clav,.92*fade(y,126.2,134.6),R.ribs,fade(s*x,14.2,10.6)]
      return y<107.65?[elbow,fold,fade(y,103.25,107.65)]:[fold,arm,fade(y,107.65,112)]
    }
    const rows=[[85.14,1.94,2.04],[86.3,2.19,2.26],[90.1,2.38,2.56],[94,2.68,2.9],[99,3.11,3.36],[102,3.33,3.51],
      [105.26,3.54,3.63],[107.6,3.88,3.98],[111.4,3.69,3.85],[114.28,3.31,3.42],
      [120.32,3.52,3.73],[125.92,3.89,4.32],[129.8,4.02,4.68],[132.62,3.82,4.26],
      [134.05,3.12,3.58],[134.66,2.19,2.45],[135.1,.73,.95],[135.15,.001,.001]]
    function shape(a,y,d=0){
      const p=y>107.65?arm.origin.clone().lerp(elbow.origin,clamp((132.65-y)/25)):
        elbow.origin.clone().lerp(hand.origin,(107.65-y)/21.4)
      const [w,h]=sample(rows,y),S=sin(a),C=cos(a)
      const fold=(.36*sin(2.43*y-2.1*S+2*C)+.28*cos(1.13*y+4*S))*exp(-sq((y-108.57)/5.35))
      const off=d*fade(y,135.15,134.28)+fold*fade(y,102.5,105.3)+.11*sin(8*a+.16*y)*fade(y,102,115)*fade(y,131,124)
      return [p.x+S*(w+off)-s*1.49*fade(y,132.2,135.15),y,p.z+C*(h+off),...uv(2*a,(136-y)/53)]
    }
    if(s>0){
      const cap=grid(52,37,(u,v)=>shape(u*tau,lerp(126,135.15,v),-.12),true)
      put(colorAt(cap,(x,y,z)=>{
        const o=.16*fade(y,131,127)+.13*fade(z,1,-3.8)
        return [1-o*.65,1-o,1-o]
      }),richSkin,bind)
    }
    const top=a=>s>0?127.64+.58*sin(a):135.15
    put(grid(56,83,(u,v)=>shape(u*tau,lerp(86,top(u*tau),v),.088),true),silk,bind)
    function band(f,w,d,m,b=bind){
      const curve=(a,t)=>shape(a,f(a)+t*w,d+.085*sin(t*PI))
      put(grid(48,Math.max(7,Math.ceil(w*3)),(u,v)=>curve(tau*u,v),true),m,b)
      for(const t of [0,1])rim(a=>curve(a,t),.073,m===red?gold:seam,b,48)
      put(grid(48,3,(u,v)=>shape(tau*u,f(tau*u)+w,d-.32*v),true),A.ox,b)
    }
    if(s>0){
      band(a=>top(a)-3.32,3.08,.21,silk)
      band(a=>top(a)-.8,1.13,.28,red)
    }
    band(()=>86,17.54,.122,silk,elbow)
    band(()=>100.48,1.91,.332,red,elbow)
    band(()=>86.01,.67,.18,gold,elbow)
    for(const y of [90.77,96.02]){
      band(()=>y-.666,1.33,.305,leather,elbow)
      const a=s*.73,pos=shape(a,y,.303).slice(0,3)
      put(parts[i].Buckle.clone().rotateY(a).rotateZ(s*.28).translate(...pos),gold,elbow)
      line([shape(a-.35,y,.52),shape(a+.062,y,.53)],.087,bronze,elbow)
      for(const da of [.61,.81])bead(shape(a+s*da,y,.37).slice(0,3),.107,.105,.115,black,elbow)
    }
    for(const t of sides){
      const at=j=>shape(PI+t*.187,88.1+j*1.88,.31)
      for(let j=0;j<=6;j++){
        bead(at(j).slice(0,3),.145,.146,.154,bronze,elbow)
        if(j<6)line([at(j),shape(PI,89+j*1.88,.32),shape(PI-t*.187,88.1+(j+1)*1.88,.31)],.093,leather,elbow,6,8)
      }
    }
  }
}

// Hand coordinates are measured from the handle centre: a towards the little
// finger and blade, b over the back of the hand, c forward round the handle.
// Both poses use identical topology, including the thenar pad, thumb and nails.
export function hands(A,R){
  const nails=A.finish('Nails',0xf5b0a6,.34)
  for(const limb of R.limbs){
    const {s,hand}=limb
    limb.digits=[]
    let count=0
    const {put}=A.layer(side(s)+'Palm')
    const space=(a,b,c)=>fromPalm(s,a,b,c).add(hand.origin)
    const toWorld=(g,open)=>{
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const a=p.getX(i),b=p.getY(i),c=p.getZ(i),r=Math.hypot(b,c)
        // The soft finger pads compress against the raised diamonds of the wrap.
        const handle=1.184+.085*Math.abs(a)/4.5
        const gain=open?1:Math.max(1,(handle+.003)/Math.max(.001,r))
        const q=space(a,b*gain,c*gain)
        p.setXYZ(i,q.x,q.y,q.z)
      }
      g.computeVertexNormals()
      return g
    }
    const pair=(fn,m=A.richSkin)=>{
      const base=toWorld(fn(false),false),relaxed=toWorld(fn(true),true)
      if(m===A.richSkin){
        const end=count+base.attributes.position.count
        if(count)limb.digits.push([count,end])
        count=end
      }
      morph(base,['Relaxed',relaxed])
      relaxed.attributes.normal.name='Relaxed'
      base.morphAttributes.normal=[relaxed.attributes.normal]
      put(base,m,hand)
    }
    pair(open=>{
      // Slightly oblique palm leads back to the round wrist beneath the cuff.
      const sections=open?
        [[-7.96,2.82,.66,1.33,1.36],[-6.25,2.76,.66,2.02,1.91],[-4.64,2.31,.76,2.38,1.8],
         [-2.8,1.96,.83,3.24,1.68],[-.85,1.63,1.07,3.54,1.46],[.59,1.52,1.04,3.51,1.18],[1.43,1.49,1,2.68,.51],[1.76,1.32,.84,.08,.04]]:
        [[-7.96,2.82,.66,1.33,1.36],[-6.25,2.76,.66,2.01,1.94],[-4.76,1.88,.76,2.84,1.96],
         [-3.38,.85,.84,3.28,2.02],[-2.48,.39,1.2,3.43,1.75],[-1.36,.23,1.82,3.58,1.12],
         [-.22,.16,2.06,3.61,.852],[.68,.18,2.07,3.43,.81],[1.31,.15,1.97,3.12,.55],[1.69,.16,1.93,.07,.06]]
      return grid(40,36,(u,t)=>{
        const a=u*tau,c=lerp(sections[0][0],sections.at(-1)[0],t)
        const [x,b,w,d]=sample(sections,c)
        const tendons=.063*sin(12*a)*fade(t,.4,.89)
        const tone=.96+.04*sin(a)-.14*fade(c,-3,-6.3)
        return [x+w*cos(a),b+(d+tendons)*sin(a),c,u,t,tone,tone-.035,tone-.038]
      },true)
    })
    // Curled fingers follow a contact arc with a smaller radius at the tips.
    for(let j=0;j<=4;j++){
      const thumb=j===4
      function digit(open){
        if(thumb)return open?
          [[1.1,.61,-4.5],[-.61,.31,-3],[-2.26,-.22,-1.35],[-3.05,-.63,.13],[-3.54,-.84,1.57],[-3.74,-.99,2.21]]:
          [[-.17,.22,-4.26],[-2.33,-.56,-3.1],[-3.13,-1.7,-1.57],[-3.17,-2.3,.23],[-2.52,-2.62,1.41],[-1.36,-2.41,2.11]]
        const a=[-2.36,-.54,1.19,2.83][j],w=[.86,.88,.81,.724][j]
        if(open){
          const k=a+1.26,L=[6.61,7.14,6.72,5.64][j],d=(j-1.3)*.41
          return [[.84*k+.23,1.14,-.73],[k+.044*d,1.19,L*.25],[k+.47*d,.896,L*.58],[k+.89*d,.35,L*.86],[k+d,-.44,L+.51]]
        }
        const h=1.152+w*.94
        const d=[-.115,-.055,.09,.13][j],curl=[.12,.2,-.04,-.16][j]
        return [[a+.44*d,2.01,.05],[a+d*.62,2.11+curl,.9],[a+.04,1.36+curl,h-.17],[a-.04,.22+curl,h+.052],
          [a-.09,-1.19,h-.12],[a-.057,-1.93,1.02],[a-.054,-h,.02],[a-.02,-1.74+.26*j,-1.06-.1*j]]
      }
      function width(t,open){
        const r=[.866,.879,.825,.731,1.03][j]
        const q=thumb?1.21-.46*fade(t,.05,.73):1.02-.17*t+.062*cos(6.19*t*PI)
        return r*q*(open?1-.114*fade(t,.36,.941):1)*(.52+.48*fade(t,0,.13))*Math.sqrt(Math.max(.0003,1-sq(Math.max(0,t-.87)/.13)))
      }
      pair(open=>sweep(digit(open),thumb?[1,.4,.13]:[1,0,0],(a,t)=>{
        const radius=width(t,open),crease=.085*exp(-sq((t-.37)*27))+.064*exp(-sq((t-.701)*24))
        const light=.988-.233*sin(a)**4-crease-.117*t-.136*fade(t,.44,.68)
        return [radius*sin(a),radius*cos(a),0,0,light,light-.068*t-crease,light-.07*t-crease]
      },18,30))
      pair(open=>{
        const path=new T.CatmullRomCurve3(digit(open).map(p=>V(...p)))
        return grid(9,10,(u,v)=>{
          const t=.821+.137*v,d=path.getTangent(t)
          const n=thumb?(open?unit(-1,0,0):unit(.1,-1,.21)):open?unit(0,1,.28):unit(0,-1,-.46)
          n.addScaledVector(d,-d.dot(n)).normalize()
          const a=(u-.5)*1.26*Math.sqrt(1-.79*(2*v-1)**4)
          return path.getPoint(t).addScaledVector(n.applyAxisAngle(d,a),width(t,open)+.017).toArray()
        })
      },nails)
    }
  }
}
