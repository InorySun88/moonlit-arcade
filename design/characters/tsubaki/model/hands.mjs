import {V,sin,cos,tau,PI,exp,lerp,grid,sample,join,ellipsoid} from '../../../../dist/geometry.js'
import {T,part,morph,limbs,skin,nail,unit,sweep,sq} from './rig.mjs'

// In the approved right wrist frame the pommel is above the little finger.
// +d runs *through* the grip from the bud to the ferrule; +u points at the thumb.
export const centre=V(-4.08,-8.35,3.17),d=unit(.167,-.798,.579),
  u=unit(-d.y,d.x,0),v=V().crossVectors(d,u).normalize()
export const grip=(t,x=0,z=0)=>centre.clone().addScaledVector(d,t).addScaledVector(u,x).addScaledVector(v,z)
export const outlet=grip(13.24)
const phalanx=[6.87,7.51,7.14,5.92],width=[.864,.887,.837,.729]
function fingerPath(s,i,closed){
  const thumb=i===4
  if(closed&&s<0){
    if(thumb)return [[.76,-1.22,.08,1.26],[-.47,-4.31,2.39,1.37],
      [...grip(.19,2.32,1.12).toArray(),1.16],[...grip(1.97,2.36,-.012).toArray(),1.03],
      [...grip(3.61,1.74,-1.31).toArray(),.882],[...grip(4.1,1.37,-1.47).toArray(),.548],
      [...grip(4.36,1.11,-1.57).toArray(),.076]]
    const w=width[i],t=[2.62,.82,-.89,-2.53][i]
    return [[.26,2.62,1],[-1.45,2.06,.985],[-2.21,.57,.94],[-2,-1.25,.902],
      [-.72,-2.086,.866],[.54,-2.05,.727],[1.32,-1.63,.065]].map(([x,z,r],j)=>{
      const a=i===3?.838:.936
      return [...grip(t+(j-1)*(.099-i*.026),x*a-.09,z*(i===3?1:.949)).toArray(),r*w]
    })
  }
  // Palm coordinates: +Y to fingertips, +Z volar. Left thumb at -X.
  if(thumb){
    const p=closed?[[-1.4,2,.04,1.22],[-2.99,3.95,.68,1.43],[-4.24,5.38,1.68,1.24],
      [-5.47,6.39,2.33,.985],[-5.84,7.54,3.18,.897],[-5.76,8.62,3.68,.664],[-5.61,9.09,3.83,.062]]
      :[[-1.43,2.61,.21,1.244],[-2.84,4.06,.76,1.274],[-3.86,5.69,1.37,1.064],
        [-4.22,7.44,1.82,.942],[-4.14,9.14,2.51,.79],[-3.97,10.06,2.83,.61],[-3.86,10.55,3.04,.051]]
    return p.map(([x,...rest])=>[x*s,...rest])
  }
  const L=phalanx[i],w=width[i],k=i-1.5,x=s*k*1.738
  const y=[8.87,9.26,8.94,8.03][i]
  const z=.038+.12*k*k
  const curl=closed?[1.64,2.19,2.78,2.75][i]:1.03+i*.39+.18*s
  return [[-.263,0,1.013],[.129,-.18,.982],[.43,-.206,.899],[.72,.17,.811],[.887,.551,.731],[.977,.841,.499],[1.028,1.006,.046]]
    .map(([f,g,r])=>[x+s*k*(f*(closed?.48:.342))+(closed?.11*f*s:0),
      y+f*L-.32*curl*f*f,z+g*curl+(closed?.92*f:.93*f*f),w*r])
}
function palm(s,closed){
  const gripShape=closed&&s<0
  return grid(36,28,(a,t)=>{
    const x=sin(tau*a),z=cos(tau*a)
    if(gripShape){
      // Cross sections from the wrist to the four MCP joints.
      const rows=[[0,0,-.05,0,2.43,1.98],[.21,-.49,-1.97,.53,2.94,2.25],
        [.49,-1.26,-4.15,1.66,3.36,2.24],[.77,-2.64,-5.56,3.04,3.61,1.56],
        [.91,-3.69,-6.11,3.96,3.49,1.16],[1,-4.22,-6.61,4.09,2.92,.151]]
      const [cx,cy,cz,w,h]=sample(rows,t)
      const across=unit(1-t*.923,-t*1.06,.716*t),deep=unit(-.52*t,.52*t,1)
      const wMove=Math.min(1,t*1.265)
      const p=V(cx-.7*wMove,cy-.88*wMove,cz+1.34*wMove).addScaledVector(across,w*x).addScaledVector(deep,h*z)
      return p.toArray()
    }
    const [w,h,y,offset]=sample([[0,2.37,1.93,-.06,0],[.21,2.86,1.88,1.91,.09],[.49,3.45,1.74,4.72,.04],
      [.77,3.58,1.41,7.24,0],[.91,3.53,1.01,8.37,.01],[1,3.24,.087,9.42,.046]],t)
    const m=1+.079*exp(-sq((x+.58)/.42)-sq((t-.56)/.29))
    return [s*w*x,y-.64*x*x*t-.41*x*t,z*h*m+offset+.38*t*x*x]
  },true,s>0)
}
function hand(s,closed){
  const holding=s<0&&closed
  const parts=[palm(s,closed),ellipsoid(0,0,0,2.42,2.38,2.01,20)],nails=[]
  for(let i=0;i<5;i++){
    const path=fingerPath(s,i,closed),thumb=i===4
    const axis=holding?(thumb?u:d).toArray():thumb?[s,0,.4]:[1,0,0]
    parts.push(sweep(path,axis,12,23))
    const [a,b]=path.slice(-3,-1).map(p=>V(...p)),along=b.clone().sub(a).normalize()
    const normal=(holding?(thumb?u.clone():v.clone().negate()):thumb?unit(-s,0,-.43):V(0,0,-1)).projectOnPlane(along).normalize()
    const side=V().crossVectors(normal,along)
    const r=path.at(-3)[3]
    nails.push(grid(8,7,(u,t)=>{
      const x=u*2-1
      return a.clone().lerp(b,.12+.94*t).addScaledVector(side,.676*r*x*(1-.36*(2*t-1)**4))
        .addScaledVector(normal,r*(1.041-.218*t-.216*x*x)+.089*sin(PI*t)).toArray()
    },false,true))
  }
  const flesh=join(parts),tint=[]
  for(const [i,g] of parts.entries())for(let j=0;j<g.attributes.position.count;j++){
    const t=g.attributes.uv.getY(j)
    const rose=i<2?0:.126*exp(-sq((t-.867)/.175))+.073*exp(-sq((t-.33)/.119))
    const shade=i<2?.87+.13*Math.min(t*2,1):.97-.085*exp(-sq((t-.23)/.11))
    tint.push(shade,shade-rose,shade-.72*rose)
  }
  flesh.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  return [flesh,join(nails)].map(g=>g.translate(15.25*s,92.2,-.2))
}
export function hands(){
  for(const s of [-1,1]){
    const open=hand(s,false),closed=hand(s,true),label=s<0?'RightGrip':'LeftCup'
    for(const [i,m] of [skin,nail].entries())part(label,morph(closed[i],open[i],'Relax'),m,limbs[s].hand)
  }
}
