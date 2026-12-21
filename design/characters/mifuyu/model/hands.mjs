import {sin,cos,tau,PI,abs,exp,fade,lerp,sample,grid,ellipsoid} from '../../../../dist/geometry.js'
import {limbs,add,shade,mat,sq,series,skin,silver,steel,leather,nails,ink,thread,line,bead,trim,armRig,sweep,morph} from './mesh.mjs'
import {armour} from './sculta.mjs'
import {plume} from './costume.mjs'

const bracer=mat('Pine lacquer',0x28504a,.355,.18,'brocade')
const glove=mat('Archery glove',0x443038,.61,.06)
const armRows=[
  [90.94,1.66,2.18,1.79,25.08],[93,1.83,2.15,1.58,24.64],[97,2.26,2.59,.87,23.72],
  [106.69,3.26,3.43,-.91,21.51],[111.77,2.96,3.08,-1.94,20.39],[114.36,3.04,3.12,-1.94,19.75],
  [120,3.39,3.52,-1.48,18.42],[126.39,3.57,3.81,-1.01,16.98],[131.84,3.67,4.15,-.46,15.89],
  [136.13,3.92,4.52,-.15,15.33],[139.1,3.49,4.29,-.26,14.76],[140.83,2.29,3.42,-.32,14.24],[141.59,.14,.28,-.63,13.6]]
function sleeve(limb){
  const {s,elbow}=limb,rig=armRig(limb)
  const arm=(a,y,r=0)=>{
    const [w,d,z,x]=sample(armRows,y)
    return [s*x+(w+r)*sin(a),y,z+(d+r)*cos(a)]
  }
  const g=grid(38,82,(u,v)=>arm(u*tau,lerp(90.94,141.59,.5-.5*cos(PI*v))),true)
  shade(g,(x,y,z)=>{
    const c=.081*exp(-sq((y-112)/6))+.196*fade(abs(x),14.72,11.58)+.095*fade(z,1,-3)+.051*fade(y,138,121)
    return [1-.53*c,1-1.58*c,1-1.26*c]
  })
  add('Shoulders',g,skin,rig)
  if(s>0){
    const k='YugakeGuard'
    const guard=(a,v,r=0)=>{
      const y=lerp(92.47,110.06+1.69*sin(a+.27),v)
      return [...arm(a,y,.47+r+.09*sin(v*PI)),a/PI,v*.71]
    }
    add(k,armour('bracer',(u,v)=>guard((u-.5)*6.214,v),49,26,bracer,.166),bracer,elbow)
    for(const v of [0,.97,1])trim(k,a=>guard(a,v,.118),v===.97?.064:.164,silver,elbow)
    for(const i of [0,1]){
      const ridge=t=>guard(lerp(-2.61,2.86,t),.86-.56*t-i*.21+.025*sin(PI*t),.142)
      line(k,series(50,ridge),.14,silver,elbow)
    }
    const lip=(t,d=0)=>guard(lerp(-1.49,2.28,t),.682+.156*abs(2*t-1)+d,.148)
    for(const d of [0,.023])line(k,series(32,t=>lip(t,d)),d?.065:.147,silver,elbow)
    plume(k,(u,v)=>guard(-.62+u*1.76,.94-.128*u+.06*v,.159),elbow,thread,.031,10)
    for(const a of [-3.11,3.11])line(k,series(31,t=>guard(a,t,.15)),.109,steel,elbow)
  }
  const k='Cuffs',cuff=(a,t,r=0)=>arm(a,91.16+t*3.06,.74+r+.11*sin(PI*t))
  add(k,grid(44,8,(u,v)=>cuff(u*tau,v),true),leather,rig)
  for(const t of [0,.12,.89,1])trim(k,a=>cuff(a,t,.035),t===1||t===0?.164:.056,silver,rig)
  for(const a of [-1.3,.36,1.36])bead(k,cuff(a,.48,.065),.338,steel,rig,.408,.334)
}
function hand({s,hand}){
  const {x,y,z}=hand.bind,right=s<0,key=right?'Pinch':'Grip',k=right?'Release':'Bowhand'
  // Local frame: outside, towards the index finger, away from the wrist.
  const p=(out,h,f)=>[x+s*out,y-f,z+h]
  const palmRows=[[-1.23,1.84,2.18,-.11,-.28],[0,1.76,2.13,0,0],[2,1.63,2.64,.21,-.03],
    [4.8,1.51,3.42,.31,.01],[6.54,1.34,3.58,.14,.16],[7.74,.89,3.31,.24,.28],[8.21,.096,2.82,.31,.26]]
  const palm=(a,t,r=0)=>{
    const f=8.21-t*9.44,[w,d,h,b]=sample(palmRows,f)
    return p(b+(w+r)*sin(a),h+(d+r)*cos(a),f+.38*cos(a)*fade(f,4.3,7.8))
  }
  add(k,grid(31,24,(u,v)=>palm(s*u*tau,v),true),right?glove:skin,hand)
  if(right){
    plume('Glove',(t,v)=>palm(1.03+.91*t+.411*v,.78-.6*t,.034),hand,thread,.039,11)
    for(const a of [.26,2.63])line('Glove',series(20,t=>palm(a+.32*sin(t*3),t,.033)),.051,ink,hand)
  }
  function pose(i,closed){
    if(i===4){
      if(!closed)return [[-.13,1.34,1.45,.84],[-1.29,2.44,2.96,1.29],[-2.05,3.36,4.96,1.01],[-2.41,4.11,6.21,.88],[-2.81,4.31,7.68,.69],[-2.87,4.31,8.11,.09]]
      if(closed===2)return [[0,1.04,1.43,.88],[-1.52,1.9,3.32,1.27],[-2.86,2.15,5.73,1.04],[-2.96,2.01,7.21,.924],[-1.91,1.63,9.65,.741],[-2.11,1.59,10.12,.094]]
      return right?[[0,1.04,1.43,.88],[-1.52,1.9,3.32,1.27],[-2.72,2.43,5.73,1.04],[-3.55,2.63,7.21,.924],[-3.11,1.99,9.63,.766],[-2.75,1.97,10.12,.094]]:
        [[-.24,1.24,1.76,.86],[-1.41,2.49,3.38,1.14],[-2.92,3.27,4.96,1.02],[-4.21,3.21,6.09,.87],[-4.48,2.81,7.91,.77],[-4.59,2.61,8.49,.078]]
    }
    const h=2.83-i*1.733,f=[7.37,7.53,7.21,6.68][i],w=[.926,.94,.897,.808][i]
    if(!closed){
      const L=[7.19,7.81,7.44,6][i],d=(1.5-i)*.38
      return [[.18,h,f-.76,w*.72],[.32,h,f+.21,w],[.16,h+d*.41,f+L*.42,w*.92],[-.47-i*.17,h+d*.84,f+.731*L,w*.79],
        [-1.42-.37*i,h+d,f+.962*L,w*.66],[-1.84-.37*i,h+d,f+L,w*.115]]
    }
    const k=i===3?.52:0
    if(!right)return [[.24,h,f-.66,w*.86],[.34,h,f+.21,w],[.062,h,9.06-k,w*.98],[-1.60,h+.105-.071*i,9.93-.24*k,w*.86],[-3.62+.58*k,h-.034-.114*i,9.56,w*.786],
      [-4.31+.57*k,h-.185-.095*i,8.1+.97*k,w*.706],[-4.27+.52*k,h-.324-.097*i,7.51+1.23*k,w*.086]]
    if(closed===2&&i===0)return [[.21,h,f-.69,w*.84],[.34,h,f+.18,w],[.19,h,9.83,w*.89],[-1.04,2.8,11.47,w*.826],[-2.31,2.66,11.22,w*.71],[-2.63,2.24,10.51,w*.616],[-2.61,2.19,10.12,w*.097]]
    if(closed===2&&i===1)return [[.21,h,f-.69,w*.84],[.34,h,f+.18,w],[.13,h,10.17,w*.89],[-.69,h-.24,11.61,w*.826],[-1.64,h-.42,11.19,w*.72],[-1.48,h-.38,10.49,w*.616],[-1.38,h-.38,10.14,w*.097]]
    if(i<2)return [[.21,h,f-.69,w*.84],[.34,h,f+.18,w],[.11,h,10.06,w*.89],[-1.43,h-.19,11.5,w*.826],[-3.13,h-.41-.06*i,11.37,w*.72],[-3.72,h-.5-.074*i,10.49,w*.616],[-3.71,h-.5,10.14,w*.097]]
    return [[.27,h,f-.78,w*.83],[.33,h,f+.31,w],[-.03,h,9.67-k,w*.89],[-1.85,h,10.85-.46*k,w*.78],
      [-3.28,h,9.16+.42*k,w*.718],[-3.02,h,7.83+k,w*.58],[-2.83,h,7.54+k,w*.09]]
  }
  for(let i=0;i<5;i++){
    const finger=(closed,start,end,r)=>{
      const points=pose(i,closed),n=points.length-1
      const skeleton=points.map((a,l)=>[l/n,...a])
      const path=series(15,t=>p(...sample(skeleton,lerp(start,end,t))))
      const mesh=sweep(path,[0,0,1],(a,t)=>{
        const w=Math.max(.048,sample(skeleton,lerp(start,end,t))[3])+r
        return [sin(a)*w*.93,cos(a)*w]
      },12,20)
      if(!r)shade(mesh,(x,y,z,i)=>{
        const v=Math.floor(i/13)/20
        const blush=.115*fade(v,.62,.94)+.057*exp(-sq((v-.476)/.048))
        return [1-.14*blush,1-1.57*blush,1-1.23*blush]
      })
      return mesh
    }
    function digit(make,mat){
      const g=morph(make(false),make(true),key)
      if(right)morph(g,make(2),'Lift')
      add(k+'Digits',g,mat,hand)
    }
    const part=(start,end,r,mat)=>digit(closed=>finger(closed,start,end,r),mat)
    const cover=right&&(i===4||i<2)
    part(0,1,0,skin)
    if(right)part(0,cover?(i===4?.67:.65):.29,.079,glove)
    const nail=closed=>{
      const points=pose(i,closed),a=points.at(-2),b=points.at(-1)
      const angle=Math.atan2(s*(a[0]-b[0]),b[2]-a[2])
      const f=i===4?-.89:1
      return ellipsoid(0,0,0,.094,.511,.39,10).rotateZ(-angle)
        .translate(...p(a[0]+f*.582*cos(angle),a[1],a[2]+s*f*.582*sin(angle)))
    }
    digit(nail,nails)
  }
}
export function hands(){
  for(const limb of limbs){sleeve(limb);hand(limb)}
}
