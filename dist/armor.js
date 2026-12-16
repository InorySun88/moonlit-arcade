import * as T from './vendor/three.js'
import {V,PI,cos,sin,abs,min,max,lerp,fade,grid,random} from './geometry.js'

// The outer plates are fitted over the normal outfit, including its lining.
// Only the detached pieces change parent. Restoring an unbroken enemy reuses the same meshes.
export function armor(c){
  const {torso,joint,landing,seed}=c
  const root=torso.parent,rand=random(seed+771),pieces=[]
  c.plate=(owner,s,center)=>{
    if(!landing)return owner
    const hinge=joint(owner,...center),shell=joint(hinge,...center.map(x=>-x))
    hinge.name='armor '+pieces.length
    const end=V(s*(.49+.48*rand()),0,.39+rand()*.63)
    const turn=new T.Quaternion().setFromEuler(new T.Euler(-1.46+rand()*.28,s*rand()*PI,rand()*PI,'YXZ'))
    pieces.push({hinge,shell,owner,center,end,turn,delay:.064+.109*rand(),spin:3+rand()*5,
      speed:.78+rand()*1.31,axis:V(rand(),s*.36,s).normalize(),origin:V(),start:new T.Quaternion()})
    return shell
  }
  const v=V(),spin=new T.Quaternion()
  // Once swept away on recovery, debris stays gone on later staggers.
  let debris=1
  return (progress,low)=>{
    debris=progress<1?1:min(debris,fade(low,.04,.79))
    for(const p of pieces){
      const {hinge,shell,owner,center,turn,origin,start,end}=p
      const t=(progress-p.delay)*2.24
      if(t<=0){
        if(hinge.parent!==owner){
          owner.add(hinge);hinge.position.set(...center)
          hinge.quaternion.identity();hinge.scale.setScalar(1)
        }
        hinge.visible=true
        continue
      }
      hinge.visible=debris>0
      if(!hinge.visible)continue
      if(hinge.parent===owner){
        root.attach(hinge)
        origin.copy(hinge.position);start.copy(hinge.quaternion)
        // The underside of this particular curved plate, in its resting orientation.
        if(!end.y){
          let bottom=0
          for(const o of shell.children){
            const a=o.geometry.attributes.position
            for(let j=0;j<a.count;j++)bottom=min(bottom,v.fromBufferAttribute(a,j).add(shell.position).applyQuaternion(turn).y)
          }
          end.y=.006-bottom
        }
      }
      const rise=max(0,origin.y-end.y),g=9.81
      const hit=(p.speed+Math.sqrt(p.speed*p.speed+2*g*rise))/g
      const after=max(0,t-hit),bounce=min(.18,after)
      hinge.position.lerpVectors(origin,end,min(1,t/(hit+.143)))
      hinge.position.y=t<hit?origin.y+p.speed*t-.5*g*t*t:end.y+.5*g*bounce*(.18-bounce)
      const f=fade(t,0,hit)
      hinge.quaternion.copy(start).slerp(turn,f).multiply(spin.setFromAxisAngle(p.axis,t*p.spin*(1-f)))
      hinge.scale.setScalar(debris)
    }
  }
}

// Each half follows the actual bodice profile. Folded seams and split edges expose
// the original embroidery when the armour breaks, with no cut into the body mesh.
export function cuirass(c,point,neckline){
  const {look,breast,plate,arms,add,gem,trail,guard,silk,metal,iris,lining,velvet}=c
  const {cut}=look
  const heavy=['scale','plate','fur','harness'].includes(cut)
  const floral=['leaf','feather','rose','shell'].includes(cut)
  const robe=['obi','shrine','gala','maid','china'].includes(cut)
  const material=floral?silk:robe?lining:guard
  const teeth=floral?3:robe?1:2
  for(const {s,arm} of arms){
    const half=plate(breast,s,[.094*s,.224,.072])
    const cap=plate(arm,s,[.049*s,-.034,0])
    const panel=(u,v)=>{
      const angle=s*(.032+u*(1.813-.21*v)+(.061+.118*robe)*sin(PI*v))
      const y0=.021+.051*sin(u*PI)+.025*cos(teeth*PI*2*u)+.083*robe
      const y1=neckline(angle)+.012+.052*sin(PI*u)+.022*sin(teeth*PI*u)
      const y=lerp(y0,y1,v)
      const lift=.029+.009*sin(PI*v)+.014*abs(cos(PI*teeth*u))*(floral?.68:1)
      return [...point(angle,y,lift),u,v]
    }
    add(half,material,grid(47,29,panel))
    for(const v of [0,.059,.83,1])trail(half,v===.83?velvet:metal,t=>panel(t,v).slice(0,3),v===1?.004:.0025,48)
    for(const u of [0,.38,.62,1])trail(half,metal,t=>panel(u+.064*sin(t*PI)*(u<.5?1:-1),t).slice(0,3),u?.002:.003,28)
    gem(half,metal,...panel(.29,.48).slice(0,3),.021,1.71)
    gem(half,iris,...panel(.29,.48).slice(0,3),.014,1.97)
    const wing=(u,v)=>{
      const k=cos((u-.5)*PI),a=(u-.5)*3.94
      const w=robe?.115:heavy?.109:.086
      const d=.017+(w+.049*v)*sin(.91+1.47*v)
      const crest=(floral?.08:heavy?.054:.034)*k*sin(u*PI*(teeth*2+1))
      return [s*(d*cos(a)+.025+v*.027),.093-.171*v+crest*(1-v)**2-(.024+.053*k)*v*v,d*sin(a),u,v]
    }
    add(cap,guard,grid(42,17,wing))
    for(const v of [0,.21,.84,.99])trail(cap,v===.21?material:metal,t=>wing(t,v).slice(0,3),v===.21?.009:.003,57)
    for(const u of [.28,.5,.72])trail(cap,metal,t=>wing(u,t).slice(0,3),.0025)
    gem(cap,iris,...wing(.39,.57).slice(0,3),.017,1.6)
  }
}

export function hipPlate(c,parent,s,leg){
  const {guard,metal,iris,silk,look,plate,add,trail,gem}=c
  const natural=['leaf','rose','feather','shell'].includes(look.cut)
  const skirt=plate(parent,s,leg?[s*.088,-.123,.056]:[s*.194,.923,.098])
  const surface=(u,v)=>{
    const a=s*(.22+1.98*u+.2*v),r=.11+.016*cos(5*PI*u)+.044*(1-v)+.02*v
    const fringe=(natural?.093:.036)*sin(PI*u)**2-.026*cos(u*PI*4)
    const y=.059-v*(.297+fringe)+.041*cos(PI*u)
    return [r*sin(a)+(leg?0:.104*s),y+(leg?0:.963),r*cos(a)+.029+.03*(1-v),u,v]
  }
  add(skirt,natural?silk:guard,grid(36,19,surface))
  for(const v of [.1,.81,1])trail(skirt,metal,t=>surface(t,v).slice(0,3),.0031,46)
  for(const u of [0,.35,.67,1])trail(skirt,metal,t=>surface(u,t).slice(0,3),.0026)
  gem(skirt,iris,...surface(.354,.39).slice(0,3),.014,1.9)
}
