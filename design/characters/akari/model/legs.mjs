import {PI,tau,cos,sin,grid,sample,exp,fade,lerp,clamp} from '../../../../dist/geometry.js'
import {series,sq,colorAt} from './mesh.mjs'
import {side,sides} from './rig.mjs'

const rows=[
 [7.3,3.12,3.87,8.52,-1.05],[10,3.06,3.65,8.5,-1.22],[13.3,2.91,3.34,8.48,-1.39],
 [20,3.12,3.66,8.41,-1.85],[29,3.92,4.92,8.33,-1.84],[36.7,4.64,5.45,8.29,-1.17],
 [43.2,4.33,4.96,8.21,.22],[48.9,3.97,4.43,8.16,1.11],[51.64,4.26,4.73,8.15,1.64],
 [55,4.59,5.2,8.13,1.46],[62,5.14,6.24,8.11,.84],[66.56,5.59,6.84,8.04,.49],
 [73.55,6.58,7.76,7.93,.01],[79,7.23,8.06,7.87,-.18],[84.4,7.68,8.41,7.75,-.32],
 [90.25,7.67,8.69,7.34,-.94],[94.2,7,8.85,6.86,-1.03],[98.1,6.23,8.34,6.08,-1.04]]
const soleSections=[[-6.19,.001,4.12,6.22],[-5.51,2.15,4,10.46],[-3.85,2.97,3.93,12.77],
 [-1.67,3.26,3.67,13.46],[.82,3.16,2.95,12.54],[3.22,3.14,1.71,10.65],[5.56,3.48,.62,8.21],
 [8.41,3.99,0,6.13],[11.27,4.13,0,5.25],[13.52,3.81,0,4.81],[15.44,2.63,.15,4.15],[16.37,1.15,.43,3.38],[16.55,.001,.49,2.18]]
export function legs(A,R,parts){
  const {leather,black,seam,gold,bronze}=A
  const boots=A.finish('FittedLeather',0xe4d5e0,.53,.078,'c04-boots',{vertexColors:true})
  // The central seam narrows to a saddle between the two separate leg openings.
  const pelvis=A.layer('Shorts')
  const seamAt=(a,t)=>{
    const y=lerp(85.75+1.1*Math.abs(sin(a)),105,t)
    const [w,d,z]=sample([[85.72,10.8,3.26,-.3],[87.1,12.65,6.24,-.67],[90,14.52,8.59,-.66],
      [93.7,14.28,10.13,-.82],[98.8,12.52,9.32,-.63],[104,10.25,8.28,-.5]],y)
    return [w*sin(a),y,z+d*cos(a)-.69*cos(a)*exp(-sq(sin(a)/.105))*fade(y,97,86)]
  }
  pelvis.put(grid(84,39,(u,v)=>seamAt(u*tau,v),true),leather,R.pelvis)
  for(const a of [0,PI])pelvis.line(series(22,t=>seamAt(a,t)),.092,black,R.pelvis)
  for(const L of R.limbs){
    const {s,knee,hip,ankle}=L
    const {put,line,rim}=A.layer(side(s)+'Leg')
    const bind=(x,y)=>y>81?[hip,R.pelvis,fade(y,84.4,96.5)]:
      y>20?[knee,hip,fade(y,46.2,56.4)]:[ankle,knee,fade(y,9.4,17.66)]
    function form(a,y,h=0){
      const [w,d,x,z]=sample(rows,y),S=sin(a),C=cos(a),m=Math.abs(S)
      const kneeCap=.42*exp(-sq((y-51.71)/2.47))*fade(C,.4,1)
      const inner=.28*exp(-sq((y-56.6)/3.02))*fade(-s*S,.4,1)
      return [s*x+(w+h+inner)*S,y,z+(d+h)*C+kneeCap-.21*exp(-sq((y-37)/5.73))*m]
    }
    const leg=grid(64,35,(u,v)=>form(u*tau,lerp(65,91,v)),true)
    put(colorAt(leg,(x,y,z)=>{
      const o=.235*fade(y,79.66,85)+.126*fade(Math.abs(x),4.6,.4)+.11*fade(y,68.6,65.7)+.065*fade(z,.6,-6.2)
      return [1-o*.71,1-o,1-o*.91]
    }),A.richSkin,bind)
    function cuff(a,t,d=0){
      const y=lerp(83.11+.62*sin(a)*s,97.3,t)
      const fold=.128*sin(2*y+s*6*sin(a))*exp(-sq((y-86.84)/2.73))
      return form(a,y,.29+d+fold)
    }
    put(grid(68,34,(u,v)=>cuff(tau*u,v),true),leather,bind)
    put(grid(60,6,(u,v)=>cuff(tau*u,v*.118,.089),true),A.boot,bind)
    for(const t of [0,.117])rim(a=>cuff(a,t,.113),.066,t?seam:black,bind)
    put(grid(54,2,(u,v)=>cuff(tau*u,0,.09-.51*v),true),black,bind)
    line(series(26,v=>cuff(s*.34,v,.078)),.052,black,bind)
    const boot=A.layer(side(s)+'Boot')
    function shaft(a,y,extra=0){
      const C=cos(a),S=sin(a)
      const q=1.9*y+3.87*S+1.86*C
      const folds=exp(-sq((y-51.1)/5.27))+.86*exp(-sq((y-14.6)/5.5))
      const d=.285+extra-.93*fade(y,12.2,7.36)+folds*(.292*sin(q)+.141*sin(1.39*q+5*S)+.12)
      const [x,yy,z]=form(a,y,d)
      const u=.274+.059*S*(.69+.31*fade(y,24,44))
      const v=.033+(67.8-y)*.01312
      return [x,yy,z,u,v]
    }
    boot.put(grid(66,123,(u,v)=>shaft(tau*u,lerp(7.36,67.4,v)),true),boots,bind)
    const top=(a,v,h=.125)=>shaft(a,65.63+v*2.06-.73*exp(-sq(sin(a)*17))*fade(cos(a),0,.51),h)
    boot.put(grid(92,6,(u,v)=>top(tau*u,v),true),leather,bind)
    boot.put(grid(92,3,(u,v)=>top(tau*u,1,.125-.54*v),true),black,bind)
    for(const v of [0,1])boot.rim(a=>top(a,v,.143),.058,bronze,bind,96)
    for(const a of [0,PI,s*PI/2]){
      boot.line(series(110,t=>shaft(a,lerp(10.8,65.8,t),.039)),a===0?.061:.042,a===0?bronze:seam,bind,6,128)
    }
    const binding=(a,v)=>shaft(a,10.95+v*1.18+.47*cos(a),.137)
    boot.put(grid(60,7,(u,v)=>binding(tau*u,v),true),leather,bind)
    for(const v of [0,1])boot.rim(a=>binding(a,v),.068,v?seam:bronze,bind,60)
    const X=s*8.5
    // Build the shoe around longitudinal last sections, with separate welt,
    // heel cup, arch and ground-contact tread under the ball of the foot.
    function last(u,v,d=0){
      const z=lerp(-6.19,16.55,v),[w,bottom,height]=sample(soleSections,z)
      const a=(u-.5)*tau,C=cos(a),S=sin(a),sn=(x,p)=>Math.sign(x)*Math.abs(x)**p
      const h=clamp(.5+.5*sn(C,.75))
      const y=lerp(Math.max(0,bottom)+.8,height,h)+.22*exp(-sq((z-5.34)/2.71))*sin(3.6*z+1.14*S)*h
      return [X+sn(S,.8)*(w+d)*(.786+.214*fade(h,0,.4)),y,z]
    }
    const vamp=grid(60,74,last,true,true)
    boot.put(colorAt(vamp,(x,y,z)=>{
      const shade=.22*fade(y,4.6,1.8)+.125*fade(z,1,-4)+.085*sq(sin(z*.86))*fade(z,4,10)
      return [1-shade*.75,1-shade,1-shade*.7]
    }),A.boot,ankle)
    function base(u,t){
      const z=lerp(-6.19,16.55,u),[w,bottom]=sample(soleSections,z)
      const channel=.173*fade(z,7.81,8.49)*fade(z,13.39,12.72)*fade(Math.abs(t),.93,.78)
      return [X+w*t,Math.max(0,bottom)+channel,z]
    }
    boot.put(grid(64,12,(u,v)=>base(u,v*2-1)),black,ankle)
    boot.put(grid(64,12,(u,v)=>{const p=base(u,v*2-1);p[1]+=1.39;return p},false,true),leather,ankle)
    for(const k of sides){
      const sole=(u,v)=>{
        const p=base(u,k)
        p[0]+=k*.082*sin(v*PI)*Math.sqrt(sin(u*PI));p[1]+=v*1.42
        return p
      }
      boot.put(grid(64,9,sole,false,k===1),black,ankle)
      boot.line(series(63,u=>sole(u,.895)),.117,gold,ankle,8,74)
      for(const d of [0,.011]){
        boot.line(series(34,t=>last(.5+k*.306*t,.734-.083*t+d,.043)),d?.049:.075,d?seam:black,ankle)
      }
    }
    for(const v of [0,1]){
      const cap=(u,t)=>{
        const p=base(v,2*u-1)
        p[1]+=1.42*t
        return p
      }
      boot.put(grid(4,3,cap),black,ankle)
      boot.line([cap(0,.895),cap(1,.895)],.119,gold,ankle,8,2)
    }
    for(let j=0;j<8;j++){
      const z=8.71+j*.54
      boot.line([[-2.96,.112,z],[0,.115,z+.231],[2.96,.112,z]].map(([x,h,d])=>[x+X,h,d]),.108,A.boot,ankle,8,9)
    }
    boot.put(parts[+(s>0)].Heel.translate(X,0,-2.76),black,ankle)
    boot.rim(a=>[X+2.51*sin(a),.36,-2.76+2.87*cos(a)],.062,bronze,ankle)
  }
}
