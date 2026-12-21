import {V,PI,tau,cos,sin,abs,grid} from '../../../../dist/geometry.js'
import {T,part,trim,line,bead,series,circle,limbs,material,brass,gold,edge,dark} from './rig.mjs'
import {cast,lathe,loft} from './sculta.mjs'
import {grip,d,u,v} from './hands.mjs'

const leather=material('Oxblood',0x87243c,.39,.087,null,true)
export function handle(){
  // Everything, including the ferrule datum, is in one right-hand frame.
  const b=limbs[-1].hand,label='Kaeritoge',origin=V(-15.25,92.2,-.2)
  const place=(t,x=0,z=0)=>grip(t,x,z).add(origin).toArray()
  const ring=(t,r,a)=>place(t,r*sin(a),r*cos(a))
  const basis=new T.Matrix4().makeBasis(u,d.clone().negate(),v).setPosition(...place(0))
  const at=' | move(-38,-18,92)'
  function solid(name,cmd,m){
    part(label,cast(name,cmd,m,{at}).applyMatrix4(basis),m,b)
  }
  solid('handle',lathe([[-10.95,1.28],[-10.7,1.31],[-9.8,1.21],[-1,1.195],[4.36,1.23],[5.29,1.33]],36),dark)
  solid('ferrule',lathe([[-13.24,1.08],[-13.21,1.38],[-13.13,1.49],[-13.01,1.49],[-12.94,1.407],
    [-12.79,1.402],[-12.74,1.45],[-10.95,1.45],[-10.87,1.51],[-10.71,1.51],[-10.64,1.41]],40),gold)
  solid('calyx',lathe([[4.65,1.39],[4.7,1.48],[5.03,1.48],[5.23,1.35],[5.48,1.47],[5.62,1.42]],36),gold)
  solid('bud',lathe([[5.29,1.02],[5.66,1.48],[6.37,1.86],[7.24,1.89],[8.09,1.65],[8.68,1.19],[8.99,.57],[9.09,.13]],32),brass)
  // Overlapping tapered leaves, each verified independently by Sculta.
  for(let j=0;j<2;j++)for(let i=0;i<5;i++){
    const a=(i+.5*j)*tau/5
    const rows=series(9,t=>{
      const r=(j?1.22:1.16)+sin(PI*t*.84)*(j?.56:.94)-j*.8*t**3
      const w=(.19+sin(PI*t)**.72)*(j?.85:1.09),th=.125+.26*sin(PI*t)
      return [5.29+j*1.74+t*(j?2.08:2.81),circle(12,k=>{
        const x=w*sin(k),z=r+th*cos(k)-.252*x*x
        return [z*sin(a)+x*cos(a),z*cos(a)-x*sin(a)]
      })]
    })
    solid('petal'+j+i,loft(rows),j?edge:gold)
  }
  part(label,grid(56,83,(u,t)=>{
    const a=u*tau,k=t*4.44
    const seams=abs(sin(PI*(k+2*u))*sin(PI*(k-2*u)))**.32
    const c=.43+.57*seams
    return [...ring(-4.68+15.41*t,1.224+.082*seams,a),u,t,c,c,c]
  },true),leather,b)
  for(const s of [-1,1])for(let j=0;j<2;j++)line(label,series(60,t=>ring(-4.68+15.41*t,1.31,s*4.44*t*PI+j*PI)),.037,dark,b,5,80)
  for(const [t,r] of [[-5.12,1.434],[-4.69,1.44],[10.78,1.496],[11.21,1.469],[12.79,1.428],[13.09,1.49]]){
    trim(label,a=>ring(t,r,a),.051,t===11.21?brass:edge,b,38)
  }
  bead(label,place(-9),.366,gold,b)
}
