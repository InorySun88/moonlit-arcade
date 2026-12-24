import * as T from './vendor/three.js'
import {V,grid,tube,join,rings,sample,tau,PI,sin,cos} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'

const gold=0xffcf81,brass=0xbb7037,ivory=0xffecd3
const pearl=new T.Color(2.4,1.19,.43),blush=new T.Color(3.9,.4,.88)
const roseLight=new T.Color(1.87,.118,.31)
const quarter=PI/2

// The two instruments face one another. The soundbox opens out above
// the aisle, on a foot narrower than the four intersecting paths.
function swans({layout,put,kit,m,lanterns},x,y,z){
  const neck=[[-4.22,17.72],[-2.36,17.21],[.32,15.11],[3.22,12.71],[5.8,12.91]]
  const body=rings([[1.6,1.12,.96,0,0],[3.7,1.41,1.12,0,-.57],[6,1.32,.95,0,-2.77],
    [8.7,.81,.63,0,-4.21],[13,.48,.43,0,-4.12],[16.8,.65,.5,0,-4.25],
    [19,.61,.45,0,-4.96],[20.4,.32,.32,0,-4.82]],12,36)
  const harp=[body,tube([[-4.86,20,0],[-3.97,21.32,0],[-2.39,21.58,0],[-1.35,20.81,0]],.34,10,15),
    new T.SphereGeometry(1,12,8).scale(.84,.51,.46).rotateZ(-.68).translate(-1.32,20.83,0),
    new T.ConeGeometry(.34,1.69,8).rotateZ(-2.54).translate(-.48,19.67,0),
    tube(neck.map(([u,v])=>[u,v,0]),.46,10,28),
    tube([[.12,1.64,0],[.78,3.67,0],[2.34,7.07,0],[5.89,12.94,0],[5.17,13.54,0],[4.72,13.25,0]],.39,9,19)]
  const gilding=[],strings=[],pegs=[]
  for(const s of [-1,1]){
    const edge=neck.map(([u,v])=>[u,v+.09,s*.46])
    gilding.push(tube(edge,.071,5,24),tube([[-.15,2.75,s*.94],[-3.02,6.39,s*.84],[-4.15,9,s*.63],
      [-4.12,13,s*.43],[-4.25,16.8,s*.5],[-4.96,19,s*.45],[-4.82,20.4,s*.32]],.088,5,24))
    gilding.push(tube([[.15,2.04,s*.37],[2.18,7.05,s*.38],[5.84,12.91,s*.38]],.075,5,14))
    for(let i=0;i<5;i++){
      const feather=grid(4,9,(a,b)=>{
        const t=2*a-1,w=sin(PI*b)**.68
        return [-.24-.32*i-(4.57-.18*i)*b**.71+.56*w*t,3+.23*i+(6.81-.96*i)*b,
          s*(1.08-.52*b+.35*w*(1-t*t)+.055*i)]
      })
      gilding.push(feather)
    }
  }
  // Each string ends at the profile of the S-shaped neck.
  for(let i=0;i<23;i++){
    const u=-3.38+i*.38,top=sample(neck,u)[0],low=u<0?2.72-u*1.02:2.72+u*1.82
    strings.push(new T.CylinderGeometry(.041,.041,top-low,5,1,true).translate(u,(low+top)/2,0))
    pegs.push(new T.OctahedronGeometry(.165).scale(1,1,3.88).translate(u,top,0))
  }
  const frame=join(harp),lace=join(gilding),wire=join(strings),pins=join(pegs)
  for(const s of [-1,1]){
    const a=x+5.5*7.6,b=z-s*2.5*7.6
    const p=front(put,a,y,b,-s*quarter)
    layout.block(a,b,2.3,2.24,5).layer=y
    p(kit.plinth,m.edge,0,0,0,2.22,1.51,2.21,0x343452,0,0,0,182)
    for(const h of [.21,1.61])p(kit.ferrule,m.bronze,0,h,0,2.24,.42,2.21,gold,0,0,0,177)
    p(frame,m.bronze,0,0,0,1,1,1,gold,0,0,0,217)
    p(lace,m.bronze,0,0,0,1,1,1,ivory,0,0,0,145)
    p(wire,m.glow,0,0,0,1,1,1,pearl,0,0,0,184)
    p(pins,m.bronze,0,0,0,1,1,1,brass,0,0,0,122)
    for(const d of [-1,1]){
      const angle=d<0?PI:0
      p(kit.garnet,m.glow,-1.16,20.67,d*.44,.115,.24,.14,blush,angle,0,0,135)
      p(kit.sun,m.bronze,0,.94,d*2.22,1.22,.5,.49,gold,angle)
      p(kit.garnet,m.glow,0,.65,d*2.19,.19,.54,.142,blush,angle)
      p(kit.volute,m.bronze,0,1.73,d*1.09,1.88,1.85,.29,gold,angle)
      lanterns.push(V(a+d*2.58,y+1.41,b))
    }
  }
}

// Three overlapping whorls. A curved gold seam follows each petal rim,
// with a separate inner vein to split the illuminated glass.
function chandelier({put,m,kit},x,y,z){
  const p=front(put,x,y,z)
  const frame=[],veins=[]
  const link=new T.TorusGeometry(1,.16,4,8)
  for(const [n,r,h,size] of [[7,.45,16.6,3.72],[11,2.36,17.94,5.12],[16,5.3,19.97,6.4]]){
    function petal(u,v){
      const t=2*u-1,w=sin(v*PI)**.56,a=(t*w*1.14+.34*v)*PI/n
      const d=r+size*(v+.045*w*(1-t*t))
      return [d*sin(a),h+size*(.77*v*v+.11*w*t*t-.056*w),d*cos(a),.28+.44*u,.51+.11*v]
    }
    const glass=grid(6,7,petal),whorl=[]
    const outline=tube(Array.from({length:16},(_,i)=>petal(+(i>8),1-Math.abs(8-i)/8).slice(0,3)),.073,4,19,true)
    const vein=tube(Array.from({length:8},(_,i)=>petal(.5,i/7).slice(0,3)),.043,4,9)
    for(let i=0;i<n;i++){
      const a=i*tau/n+n
      whorl.push(glass.clone().rotateY(a))
      // join() reads surface buffers only. TubeGeometry.clone() first extrudes
      // an unrelated default tube for each seam, then overwrites its buffers.
      frame.push(new T.BufferGeometry().copy(outline).rotateY(a))
      veins.push(new T.BufferGeometry().copy(vein).rotateY(a))
    }
    p(join(whorl),m.ruby,0,0,0,1,1,1,n===7?blush:n===11?roseLight:new T.Color(1.2,.076,.18),0,0,0,203)
  }
  p(join(veins),m.glow,0,-.05,0,1,1,1,blush,0,0,0,140)
  frame.push(...[[2.57,17.87],[5.38,19.87],[9.83,22.07],[11.58,24.87],[11.58,25.38]].map(([r,h])=>
    new T.TorusGeometry(r,.14,5,48).rotateX(quarter).translate(0,h,0)))
  p(join(frame),m.bronze,0,0,0,1,1,1,gold,0,0,0,212)
  p(kit.garnet,m.glow,0,14,0,.96,3.55,1.2,blush,0,0,0,204)
  p(kit.ferrule,m.bronze,0,16.97,0,1.02,.56,1.02,gold,0,0,0,184)
  const prism=new T.OctahedronGeometry()
  for(let i=0;i<16;i++){
    const a=i*tau/16+16,s=sin(a),c=cos(a)
    p(kit.crownMark,m.bronze,11.59*s,24.93,11.59*c,1.33,1.72,.28,gold,a,0,0,159)
    for(const [r,h] of [[9.83,22.07],[5.38,19.87]]){
      p(link,m.bronze,r*s,h-.57,r*c,.34,.69,.48,brass,a,0,0,111)
      p(prism,m.glow,r*s,h-1.92,r*c,.41,i%2?.86:1.18,.41,blush,a,0,0,187)
    }
    if(i%4!==0)continue
    for(let k=0;k<18;k++){
      const r=11.58-.26*k
      p(link,m.bronze,r*s,25.88+1.49*k,r*c,.52,.97,.62,brass,a+k*quarter,0,0,187)
    }
  }
}

function turntable({scene,put,m,kit,layout,stage},x,y,z){
  const border=join([1.34,4.26,10.64,11.09,15.32,15.94].map((r,i)=>
    new T.RingGeometry(r-(i%2?.087:.19),r,96).rotateX(-quarter)))
  put(border,m.bronze,x,y+.032,z,1,1,1,gold,0,0,0,169)
  const leaves=[],lights=[]
  const braid=grid(1,16,(u,v)=>{
    const b=v*PI/6,r=13.26+1.53*sin(12*b)+.114*u
    return [r*sin(b),0,r*cos(b)]
  })
  for(let i=0;i<12;i++){
    const a=tau*i/12
    leaves.push(braid.clone().rotateY(a),braid.clone().rotateY(a+PI/12))
    leaves.push(kit.sun.clone().scale(1.17,2.36,.086).rotateX(-quarter).translate(0,0,13.16).rotateY(a))
    lights.push(new T.OctahedronGeometry(1).scale(.41,.028,1.09).translate(0,.021,13.16).rotateY(a))
    for(const s of [-1,1]){
      const leaf=grid(1,24,(u,v)=>{
        const r=1.52+v*9.12,b=a+s*(.24*sin(v*PI)+(u-.5)*.023)
        return [r*sin(b),0,r*cos(b)]
      })
      leaves.push(leaf)
    }
    lights.push(kit.star.clone().scale(.52,2.38,.057).rotateX(-quarter).translate(0,.012,7.28).rotateY(a))
  }
  const wheel=moving(scene,join(leaves),m.bronze,gold,'舞踏馆 · 旋舞台')
  const gems=moving(scene,join(lights),m.glow,roseLight,'舞踏馆 · 旋舞台石榴石')
  const matrix=new T.Matrix4()
  let angle=0
  return (dt,pos)=>{
    if(!layout.survey.devices[0].open)angle+=dt*.106
    wheel.visible=gems.visible=!stage.value&&Math.hypot(pos.x-x,pos.z-z)<170
    if(!wheel.visible)return
    matrix.makeRotationY(angle).setPosition(x,y+.053,z)
    place(wheel,matrix)
    place(gems,matrix)
  }
}

export function buildStage(parts){
  const {x,h,z}=parts.layout.zones.get(3).center
  swans(parts,x,h,z)
  chandelier(parts,x,h,z)
  return turntable(parts,x,h,z)
}
