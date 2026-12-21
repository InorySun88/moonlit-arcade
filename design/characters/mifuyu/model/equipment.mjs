import * as T from '../../../../dist/vendor/three.js'
import {sin,cos,tau,PI,lerp,fade,sample,grid,tube} from '../../../../dist/geometry.js'
import {scene,j,node,add,mat,series,sides,ring,silver,steel,ink,dark,thread,ivory,leather,line,bead,trim,morph} from './mesh.mjs'
import {cast,lathe,loft,polygon,armour} from './sculta.mjs'
import {plume,buckle} from './costume.mjs'
import {grip,bowInHand,brace,span,tip,tipName,retreat,shafts,seated,arrowLength} from './archery.mjs'

const ebony=mat('Ebony',0x281f2b,.38,.24),hide=mat('Worn doeskin',0xe0c5ac,.66,.03,'brocade'),
  old=mat('Weathered vanes',0x776878,.81),pale=mat('Fresh vanes',0xffeeee,.76),
  hemp=mat('Waxed hemp',0x382832,.71),black=mat('Stamped leather',0x463643,.55,.07,'brocade')
// Sculta displays rigid pieces in a common inspection pose. The bow stands
// beside the archer, the quiver sits at her right hip and the heads face down.
const bowAt=' | rot(0,0,74.14) | move(41.29,-18.23,100.7)'
const caseAt=' | rot(26.586,0,0) | rot(0,3.67,0) | move(-22.43,-4.61,88.8)'
function limb(bow,s){
  const name=tipName(s),k='Limb'+name,at=node(bow,name+'Limb')
  const profile=[[9.94,0,1.89,1.84],[12.48,.94,2.22,2.06],[17.28,4.03,2.483,2.61],[24.26,7.1,2.44,2.92],
    [30.17,7.38,2.13,2.65],[37,5.02,1.71,2.17],[46.17,-1.29,1.41,1.75],
    [54,-8.32,1.29,1.447],[59.88,-12.06,1.21,1.17],[span,-brace,1.14,1.08]]
  const shortening=span-Math.abs(tip(s,1).y)
  function surface(a,t,r=0){
    const y=lerp(profile[0][0],span,t),[z,w,d]=sample(profile,y)
    return [(w+r)*sin(a),s*y,z+(d+r)*cos(a)]
  }
  const deform=(g,mat)=>{
    // Two independent modes keep the ivory insert and every filament
    // exactly on the same deforming cross-sections as the ebony.
    for(const mode of ['Flex',name+'Fold']){
      const h=g.clone(),p=h.attributes.position
      for(let i=0;i<p.count;i++){
        const t=fade(Math.abs(p.getY(i)),10.42,span+9)/fade(span,10.42,span+9)
        if(mode==='Flex')p.setZ(i,p.getZ(i)-retreat*t)
        else p.setY(i,p.getY(i)-s*shortening*t**1.28)
      }
      h.computeVertexNormals()
      morph(g,h,mode)
    }
    add(k,g,mat,at)
  }
  deform(grid(32,67,(u,t)=>surface(tau*u,t),true,s<0),ebony)
  for(const side of sides){
    const inlay=(u,t)=>surface(side*(1.032+.534*(u*2-1)*(.014+sin(PI*t)**1.3)),t,.039)
    deform(grid(11,58,inlay,false,s*side<0),ivory)
    for(const u of [.02,.975])deform(tube(series(48,t=>inlay(u,t)),.071,6,56),steel)
    for(let i=0;i<3;i++){
      const feather=(u,t)=>surface(side*(.39+i*.65+.45*t+(u-.5)*.77*(1-t**1.6)),.023+t*(.21-.039*i),.147+.052*sin(u*PI))
      deform(grid(6,19,feather,false,s*side<0),ivory)
      deform(tube(series(18,t=>feather(.02,t)),.058,5,21),steel)
    }
  }
  const end=node(bow,name+'Tip',0,s*span,-brace)
  const thimble=[[-1.89,1.21],[-1.68,1.52],[-1.42,1.583],[-1.21,1.38],[-.12,1.36],[.06,1.54],[.28,1.51],[.43,1.24],[2.84,.924]]
  const rows=thimble.map(([h,w])=>[s*h,w]).sort((a,b)=>a[0]-b[0])
  add('Ferrule',cast('tip'+name,lathe(rows),steel,null,{at:' | move(0,12.8,'+(s*span)+')'+bowAt}),steel,end)
  for(const y of [-1.43,.13])trim('Ferrule',a=>[1.54*sin(a),y*s,1.54*cos(a)],.124,silver,end)
  const feather=(t,a,d=0)=>{
    const r=(1-t)**.71*(1.31+1.9*sin(t*PI))+.024
    return [(r+d)*sin(a)*.91,s*(t*13.76+.531),.26+t*t*9.76+(r+d)*cos(a)*1.14]
  }
  const shell=series(28,t=>[s*(13.76*t+.531),ring(24,a=>{
    const [x,,z]=feather(t,a)
    return [x,z]
  })]).sort((a,b)=>a[0]-b[0])
  add('Wing',cast('wing'+name,loft(shell),ivory,null,{at:' | move(0,12.8,'+(s*span)+')'+bowAt}),ivory,end)
  for(const h of sides){
    const barb=(u,v)=>feather(.016+.977*u,h*(1.49+v*1.34),.044)
    plume('Wing',barb,end,steel,.044,9)
    for(const v of [0,1])line('Wing',series(28,t=>barb(t,v)),.058,v?thread:silver,end)
    line('Wing',series(12,t=>feather(.019+.24*t,h*(.43+t*1.04),.056)),.148,ebony,end)
  }
  const threadNode=node(bow,name+'String')
  add('Hemp',new T.CylinderGeometry(.086,.086,100,8,1).translate(0,50,0),hemp,threadNode)
  for(const h of [1.6,98])add('Serving',new T.CylinderGeometry(.137,.137,3.2,9,1).translate(0,h,0),steel,threadNode)
}
function qixue(){
  const bow=node(j.left_hand,'Qixue',...grip.toArray())
  bow.quaternion.copy(bowInHand)
  const h=[[-7.96,1.47],[-7.52,1.58],[-4.1,1.48],[-.1,1.427],[3.85,1.48],[7.5,1.58],[7.96,1.47]]
  add('Grip',cast('grip',lathe(h,42),hide,(x,y,z)=>[.26+.19*x,.27+.036*y],{at:bowAt}),hide,bow)
  for(const s of sides){
    const rows=[[7.28,1.51],[7.5,1.872],[7.8,1.89],[8.1,1.605],[9.56,1.83],[10.5,2.21],[10.82,2.23],[11.12,2.04]]
      .map(([y,w])=>[s*y,w]).sort((a,b)=>a[0]-b[0])
    add('Grip',cast('collar'+tipName(s),lathe(rows,38),steel,null,{at:bowAt}),steel,bow)
    for(const [y,r] of [[7.54,1.83],[8.01,1.73],[10.42,2.12],[10.965,2.194]])trim('Grip',a=>[r*sin(a),s*y,r*cos(a)],.136,silver,bow,30)
    for(let i=0;i<7;i++){
      const f=(t,v)=>{
        const a=t*tau/7+i*tau/7,h=8.31+1.74*v,r=1.74+.37*v
        return [r*sin(a),s*h,r*cos(a)]
      }
      line('Grip',series(14,t=>f(t,.27+.51*sin(t*PI))),.078,thread,bow)
      bead('Grip',f(.5,.32),.137,silver,bow)
    }
    line('Lacing',series(160,t=>{
      const y=lerp(-7.52,7.52,t),a=t*6*tau*s,r=sample(h,y)[0]+.016
      return [r*sin(a),y,r*cos(a)]
    }),.046,s>0?thread:ivory,bow,5,210)
    limb(bow,s)
  }
  // Arrow shelf on the open side of the riser, above the index knuckle.
  line('Shelf',[[-1.29,4.39,0],[-2.02,4.91,0],[-2.41,5.04,0],[-2.79,5.21,0]],.153,steel,bow)
  return bow
}

function arrow(at,index){
  const k=shafts[index],shaft=(start,end,w,r,m)=>{
    add(k,new T.CylinderGeometry(r,w,end-start,14).rotateX(PI/2).translate(0,0,(start+end)/2),m,at)
  }
  shaft(.43,66.8,.283,.32,leather)
  shaft(.26,1.41,.347,.333,thread)
  // The nock is an actual fork. Origin is the string contact inside the slot.
  for(const s of sides)line(k,[[.194*s,0,.39],[.244*s,0,.07],[.277*s,0,-.464]],.132,ivory,at)
  for(const z of [1.47,1.81,13.81,14.18,14.7,65.35,66.21])shaft(z,z+.28,.384,.384,steel)
  shaft(66.5,68,.486,.39,steel)
  const point=[[0,arrowLength],[.95,66.28],[0,67.1],[-.95,66.28]]
  const head=cast('broadhead'+index,polygon(point,.21)+' | rot(90,0,0)',silver,null,{at:' | rot(180,0,0) | move('+((1-index)*1.26)+',0,21.4)'+caseAt})
  add(k,head.rotateX(PI/2),silver,at)
  for(const a of [PI/2,-PI/6,7*PI/6]){
    const feather=(v,t)=>{
      const b=a+.19*t,d=index===2?.127*sin(t*161)+.09*cos(t*35):.039*sin(t*154)
      const r=.19+v*(1.62+.43*sin(t*PI)-1.32*t**3+d)
      return [r*cos(b),r*sin(b),3.54+10.32*t-v*1.42]
    }
    add(k,grid(4,47,feather),index===2?old:pale,at)
    line(k,series(16,t=>feather(1,t)),.035,index===2?ink:steel,at,4,22)
    for(let i=1;i<18;i++)line(k,[feather(0,i/18),feather(1,(i-.75)/18)],.017,index===2?dark:thread,at,4,1)
  }
}
function casework(){
  const k='Quiver',at=node(j.pelvis,k,-22.43,-5.2,4.61)
  at.rotation.set(.464,.027,-.064)
  const radius=[[ -51.82,2.56],[-48.48,2.75],[-20,3.25],[-8,3.93],[-1,4.59],[1.2,4.91]]
  const sleeve=(a,t,r=0)=>{
    const y=lerp(-51.72,1.37*sin(a)-1.15*cos(a),t),w=sample(radius,y)[0]+r
    return [w*1.082*sin(a),y,w*cos(a),a/PI,.97*(1-t)]
  }
  for(const d of [0,-.36])add(k,grid(42,36,(u,t)=>sleeve((u-.5)*tau,t,d),true,d<0),d?dark:black,at)
  const rim=(a,d=0)=>sleeve(a,1,d)
  const mouth=(u,v)=>sleeve((u-.5)*6.264,.964+.036*v,.06)
  add(k,armour('rim',mouth,50,6,steel,.127,caseAt),steel,at)
  trim(k,a=>rim(a,-.194),.333,silver,at)
  for(const t of [.949,.985,.036,.191,.226,.336,.371])trim(k,a=>sleeve(a,t,.019),.118,t>.9?steel:thread,at)
  for(const t of [.191,.336]){
    add(k,grid(36,4,(u,v)=>sleeve(u*tau,t+.035*v,.14),true),leather,at)
    buckle(k,(x,y)=>sleeve(.55+x*.32,t+.02+y/51,.231),steel,at,1.32,1.1,.125)
  }
  const base=[[-55,.27],[-54.45,.82],[-51.39,2.76],[-49.55,3.04],[-49.29,2.93]]
  add(k,cast('caseFoot',lathe(base),steel,null,{at:caseAt}),steel,at)
  for(const y of [-51.37,-49.83])trim(k,a=>[2.99*sin(a),y,2.99*cos(a)],.168,silver,at)
  for(const a of [-2.69,-1.33,.11,1.84]){
    const b=t=>a+.062*sin(PI*t)
    line(k,series(24,t=>sleeve(b(t),t,.06)),.053,thread,at)
    for(let i=0;i<4;i++)plume(k,(u,v)=>sleeve(b(u)+u*.87+v*.26,.408+.136*i+.118*u+.024*v,.093),at,thread,.034,9)
  }
  // A double tab and swivel suspend the mouth from the right hip.
  for(const a of [1.19,1.96]){
    const pt=rim(a,.02).slice(0,3)
    line(k,[pt,[5.26,2.7,0],[5.55,4.39,-.67]],.71,leather,at)
    bead(k,pt,.413,silver,at)
  }
  trim('Swivel',a=>[-16.97+1.67*sin(a),94.11+1.83*cos(a),6.62+.75*sin(a)],.336,silver,j.pelvis)
  line('Swivel',[[-17.1,95.63,6.67],[-15.58,98.74,8.04],[-11.24,103.83,8.96],[-8.49,108.65,6.34]],.82,leather,j.pelvis)
  return at
}
export function equipment(){
  qixue()
  const quiver=casework()
  for(const [i,name] of shafts.entries()){
    const at=node(i===2?scene:quiver,name)
    if(i!==2){
      const pose=seated(i)
      at.position.copy(pose.base).multiplyScalar(.01)
      at.quaternion.copy(pose.rotation)
    }
    arrow(at,i)
  }
}
