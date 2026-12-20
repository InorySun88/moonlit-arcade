import * as T from './vendor/three.js'
import {PI,tau,sin,cos,grid,join,V,clamp,fade} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'

// A scene captured from the far side of each threshold replaces a second
// loaded district. The frame, shutters, light and foreground are solid.
export function buildPassages(parts){
  const {scene,layout,kit:k,put,m,cube,ring,lanterns,stage}=parts
  const locks=[],gold=0xe4ac6c,bone=0xd4cbbe,blue=0x283757,flint=0x575774
  const glass=grid(36,12,(u,v)=>{
    const a=u*tau,x=cos(a)*v,y=sin(a)*v
    return [x,y,.06*(1-v*v),.5+x*.225,.5+y*.5]
  })
  function gate(t,yaw,g,barred){
    const x=t.x-3.14*sin(yaw),z=t.z-3.14*cos(yaw)
    const p=front(put,x,t.h,z,yaw)
    const keep=g.area===10
    const light=keep?new T.Color(.49,2.92,2.23):new T.Color(4.12,1.36,.31)
    const image=keep?m.westview:m.eastview
    p(cube,m.edge,0,.11,0,4.76,.22,1.19,flint)
    p(cube,m.bronze,0,.24,0,4.8,.048,1.21,gold)
    p(k.ogive,m.stone,0,.27,-.24,2.42,6.81,.36,blue)
    p(k.archivolt,m.edge,0,.24,0,2.34,6.83,.39,bone)
    p(k.giltRib,m.bronze,0,.26,.04,2.27,6.77,.33,gold)
    p(glass,image,0,2.58,.081,1.71,2.19,1,0xffffff)
    for(const r of [1.74,1.86,2.03]){
      p(ring,r===1.86?m.glow:m.bronze,0,2.58,.176,r,r*1.28,1.42,r===1.86?light:gold)
    }
    for(let i=0;i<24;i++){
      const a=tau*i/24
      p(k.garnet,i%3?m.bronze:m.glow,1.94*sin(a),2.58+2.47*cos(a),.26,.069,i%3?.135:.226,.057,i%3?gold:light,0,0,-a)
    }
    p(keep?k.crownMark:k.dialRim,m.bronze,0,5.5,.25,.65,.77,.25,gold)
    for(const s of [-1,1]){
      p(k.clusteredPier,m.edge,2.31*s,0,.16,.306,4.82,.31,bone)
      p(k.pinnacle,m.bronze,2.31*s,4.82,.17,.38,2.19,.38,gold)
      p(k.garnet,m.glow,2.31*s,1.76,.58,.132,.64,.145,light)
    }
    lanterns.push(V(t.x-1.86*sin(yaw),t.h+1.6,t.z-1.86*cos(yaw)))
    layout.block(x,z,.69+1.98*Math.abs(cos(yaw)),.69+1.98*Math.abs(sin(yaw)),6).layer=t.h
    if(!barred)return
    const grid=[]
    for(let i=-4;i<=4;i++)grid.push(cube.clone().scale(.105,4.88,.14).translate(.39*i,2.48,.36))
    for(const h of [.35,1.5,3.48,4.72])grid.push(cube.clone().scale(3.54,.14,.22).translate(0,h,.36))
    grid.push(k.escutcheon.clone().scale(.64,1.65,.2).translate(0,1.74,.53))
    const bars=moving(scene,join(grid),m.bronze,gold,'门闩 · '+g.name)
    const matrix=new T.Matrix4().makeRotationY(yaw)
    let y
    locks.push((dt,pos)=>{
      const near=!stage.value&&Math.hypot(pos.x-x,pos.z-z,pos.y-t.h)<45
      y=y==null||!near||!dt?+g.open:clamp(y+(g.open?dt:-dt))
      bars.visible=near&&y<1
      if(bars.visible)place(bars,matrix.setPosition(x,t.h+5*fade(y,0,1),z))
    })
  }
  if(layout.avenuePost){
    const g=layout.avenuePost
    gate(g.trigger,PI,g,true)
    gate(g.returnCell,PI,g,false)
  }else{
    const {mirrors,seals,ladders}=layout.avenuePlan
    for(const g of mirrors){
      gate(g.origin,-g.side*PI/2,g,false)
      gate(g.landing,PI,g,false)
      gate(g.high,PI,g,false)
      gate(g.lock,0,g,true)
    }
    for(const g of [...ladders,...seals])locks.push(hardware(parts,g))
  }
  return (dt,pos)=>{for(const tick of locks)tick(dt,pos)}
}

const sides=[-1,1],slate=0x47485e,ash=0x85899b,silver=0xceced1,iron=0x323340
const gold=0xdca461,ink=0x15233c,wine=0x812438
const warm=new T.Color(3.1,1.29,.36),cold=new T.Color(.42,1.4,1.91)

// Both ends of a ladder are solid rooms. The brake is on the upper landing.
// Moving the instances never changes the static wall collision on either lip.
function hardware({scene,kit,m,cube,layout,stage,put},g){
  const ladder=g.foot,low=ladder||g.trigger,travel=ladder?g.trigger.h-low.h:5.8
  const {x,z,angle}=ladder?{x:low.x,z:low.z+3.36,angle:PI}:g.edge
  const bar=(x,y,w,h,d)=>cube.clone().scale(w,h,d).translate(x,y,0)
  const rods=[],bands=[]
  if(ladder){
    for(const s of sides){
      rods.push(bar(.62*s,4.86,.138,9.72,.19))
      for(const h of [.21,4.43,8.89,9.52])bands.push(bar(.62*s,h,.197,.13,.24))
      put(kit.grilleSpike,m.bronze,x+s*.97,g.trigger.h,z+.5,.86,1.17,.86,gold)
    }
    for(let i=1;i<=25;i++)bands.push(bar(0,i*.35,1.18,.079,.13))
    put(cube,m.stone,x,low.h+travel/2,z+.73,7.6,travel,.8,slate)
    for(let i=0;i<6;i++)put(cube,m.trim,x,low.h+i*1.48,z+.285,7.56,.18,.12,ash)
    const crest=x<0?kit.crownMark:kit.dialRim
    const face=front(put,x,low.h,z,PI)
    for(const s of sides){
      face(kit.clusteredPier,m.edge,s*2.91,0,-.18,.42,travel+.48,.44,ash)
      face(kit.pinnacle,m.edge,s*2.91,travel+.48,-.18,.52,2.06,.56,silver)
      face(kit.pennon,m.plain,s*1.79,5.44,-.13,.64,2.74,.19,x<0?wine:ink)
      face(crest,m.bronze,s*1.79,6.64,.05,.42,.56,.08,gold)
      for(const h of [.47,4.58,travel+.29])
        face(cube,m.bronze,s*2.91,h,-.18,1,.18,.98,gold)
    }
    face(cube,m.trim,0,travel-.23,-.53,7.64,.39,.97,ash)
    face(cube,m.bronze,0,travel-.49,-.33,7.64,.09,.58,gold)
    face(cube,m.edge,1.27,travel+.51,-.99,.41,1.15,.43,slate)
    face(kit.ratchet,m.bronze,1.27,travel+1.02,-.76,.8,.8,.67,gold)
    for(const side of sides){
      const a=x+side*1.78
      put(kit.ratchet,m.bronze,a,low.h+2.34,z,.61,.61,.31,gold,PI)
      put(kit.garnet,m.glow,a,low.h+2.34,z-.179,.116,.32,.11,x<0?warm:cold)
      put(cube,m.bronze,a,low.h+5.63,z+.062,.058,6.5,.082,gold)
    }
    layout.block(x,z,.79,.19,travel).layer=low.h
  }else{
    for(let i=-6;i<=6;i++){
      rods.push(bar(i*.344,2.61,.137,5.22,.18))
      bands.push(kit.grilleSpike.clone().scale(.79,.82,.79).translate(i*.344,4.61,0))
    }
    for(const h of [.34,1.72,3.74,4.69])bands.push(bar(0,h,4.51,.17,.23))
    const r=angle+(g.edge.cell===low?0:PI)
    const p=front(put,x,low.h,z,r)
    p(kit.escutcheon,m.bronze,2.92,.85,.84,.43,1.26,.21,gold)
    p(kit.eyelet,m.bronze,2.92,1.41,1.03,1.33,1.36,1.8,gold)
    p(kit.garnet,m.glow,2.92,1.66,1.12,.071,.24,.09,cold)
  }
  const base=moving(scene,join(rods),m.bronze,iron,g.name)
  const trim=moving(scene,join(bands),m.bronze,gold,g.name)
  const matrix=new T.Matrix4().makeRotationY(angle)
  let t
  return (dt,pos)=>{
    const visible=!stage.value&&Math.hypot(pos.x-x,pos.y-low.h,pos.z-z)<81
    base.visible=trim.visible=visible
    const target=+g.open
    const next=t==null||!dt||!visible?target:clamp(t+(target?1:-1)*dt/(ladder?1.1:.36))
    if(t===next)return
    t=next
    const open=fade(t,0,1)
    if(ladder){
      // The folded tail hangs in sight, above the character's reach.
      const gap=2.85*(1-open)
      matrix.makeScale(1,1-gap/travel,1).setPosition(x,low.h+gap,z)
    }else matrix.setPosition(x,low.h+travel*open,z)
    place(base,matrix);place(trim,matrix)
  }
}
