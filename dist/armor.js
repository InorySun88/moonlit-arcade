import * as T from './vendor/three.js'
import {V,PI,cos,sin,abs,min,max,lerp,fade,grid,random} from './geometry.js'

// The outer plates are fitted over the normal outfit, including its lining.
// Only the detached pieces change parent. Restoring an unbroken enemy reuses the same meshes.
export function armor(c){
  const {torso,joint,landing,seed}=c
  const root=torso.parent,rand=random(seed+771),pieces=[]
  c.plate=(owner,s,center,silk=false)=>{
    if(!landing)return owner
    const hinge=joint(owner,...center),shell=joint(hinge,...center.map(x=>-x))
    hinge.name='armor '+pieces.length
    const end=V(s*(.49+.48*rand()),0,.39+rand()*.63)
    const turn=new T.Quaternion().setFromEuler(new T.Euler(-1.46+rand()*.28,s*rand()*PI,rand()*PI,'YXZ'))
    if(silk)turn.setFromEuler(new T.Euler(0,.78*s,0))
    pieces.push({silk,hinge,shell,owner,center,end,turn,delay:.064+.109*rand(),spin:silk?.59:3+rand()*5,
      speed:silk?.18:.78+rand()*1.31,axis:V(rand(),s*.36,s).normalize(),origin:V(),start:new T.Quaternion()})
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
          end.y=.006-bottom*(p.silk?.064:1)
        }
      }
      const rise=max(0,origin.y-end.y),g=p.silk?6.3:9.81
      const hit=(p.speed+Math.sqrt(p.speed*p.speed+2*g*rise))/g
      const after=max(0,t-hit),bounce=min(.18,after)
      hinge.position.lerpVectors(origin,end,min(1,t/(hit+.143)))
      hinge.position.y=t<hit?origin.y+p.speed*t-.5*g*t*t:end.y+.5*g*bounce*(.18-bounce)
      const f=fade(t,0,hit)
      hinge.quaternion.copy(start).slerp(turn,f).multiply(spin.setFromAxisAngle(p.axis,t*p.spin*(1-f)))
      hinge.scale.setScalar(debris)
      if(p.silk)hinge.scale.y*=1-.936*f
    }
  }
}

// A knight loses articulated armour. On a soft costume the detachable parts
// are the embroidered overbodice, sleeve ornaments and train panels.
export function cuirass(c,point,neckline){
  const {look,breast,plate,arms,add,gem,trail,guard,silk,metal,iris,lining,lace,velvet,ivory,beads}=c
  const {cut,key}=look
  const knight=cut==='plate'||cut==='scale'
  const natural=['leaf','feather','rose','shell'].includes(cut)
  const sash=['obi','shrine','gala','china','maid'].includes(cut)
  const dance=['dancer','harness','silk'].includes(cut)
  const accent=natural||key==='dancer'?silk:knight?guard:lining
  for(const {s,arm} of arms){
    const half=plate(breast,s,[.083*s,knight?.201:.127,.061])
    const panel=(u,v)=>{
      const tip=sin(PI*u)
      const a=s*(.031+u*(sash?2.78:1.81)+(.18+.34*v)*tip*v)
      const lo=(dance?.171:sash?.013:.023)+.037*tip+(knight?.044:.023)*u
      const hi=knight?neckline(a)-.021+.013*cos(PI*4*u):
        sash?.139+.045*tip-.026*u:dance?.244+.042*tip:
        key==='queen'||key==='horologe'?.154+.129*tip+.024*u:
        .203+.12*tip+.019*sin(5*PI*u)*natural
      const y=lerp(lo,hi,v)
      const depth=(knight?.022:sash?.024:.016)+.004*sin(PI*v)+.004*tip
      return [...point(a,y,depth),u,v]
    }
    add(half,accent,grid(39,23,panel))
    for(const v of [0,.943,1])trail(half,v===.943?velvet:metal,t=>panel(t,v).slice(0,3),v===1?.0026:.00165,43)
    for(const u of knight?[0,.32,.66,1]:[0,1])trail(half,metal,t=>panel(u,t).slice(0,3),.00165,24)
    if(!knight){
      const chain=t=>panel(.035+.55*t,.84-.532*sin(PI*t)).slice(0,3)
      trail(half,metal,chain,.0013,26)
      beads(half,ivory,chain,.00242,14)
    }
    const p=panel(knight?.31:.303,knight?.49:.312)
    gem(half,metal,...p.slice(0,3),.012,1.41)
    gem(half,iris,p[0]+s*.004,p[1],p[2]+.005,.0087,1.52)

    // Sweep the ridge away from the face. The inner edge sits just above the deltoid.
    const cap=plate(arm,s,[.039*s,-.051,0])
    if(knight){
      const scale=cut==='scale'
      for(let j=0;j<(scale?3:2);j++){
        const pauldron=(u,v)=>{
          const a=(u-.5)*3.76,k=cos(a),ridge=sin(PI*u)**3
          const r=.060+.009*j+.012*v+.012*ridge
          const crest=scale?.019:.043
          return [s*(.003+r*k+crest*ridge*(1-v)**2),.039-.035*j-.063*v-.034*abs(sin(a))
            +crest*ridge*(1-v)-.024*ridge*v*v,r*sin(a)-.01*ridge,u,v]
        }
        add(cap,j%2?lining:guard,grid(36,10,pauldron))
        for(const v of [0,1])trail(cap,metal,t=>pauldron(t,v).slice(0,3),.0021,40)
        for(const u of [.18,.5,.82])trail(cap,u===.5?metal:silk,t=>pauldron(u,t).slice(0,3),.00184,15)
      }
      gem(cap,metal,s*.06,-.017,.061,.012,1.66)
      gem(cap,iris,s*.06,-.017,.068,.008,1.68)
    }else{
      const puff=cut==='maid'||cut==='gala'&&key!=='bishop',wide=puff||cut==='shrine'
      const band=(u,v)=>{
        const a=2*PI*u,k=cos(a),flute=sin(PI*v)
        const w=(wide?(puff?.088:.07):.053)+.004*flute
        return [s*(.012+w*sin(a)),-.076-.043*v+.009*sin(2*a)-.026*max(0,k)*v*v,w*k,u,v]
      }
      add(cap,natural?lining:lace,grid(46,11,band,true))
      for(const v of [0,1])trail(cap,metal,t=>band(t,v).slice(0,3),.00175,57)
      const p=band(.114,.65)
      gem(cap,metal,...p.slice(0,3),.011,1.5)
      gem(cap,iris,p[0]+.004*s,p[1],p[2]+.006,.008,1.54)
      if(natural||key==='queen'||key==='horologe')for(let j=0;j<3;j++){
        const leaf=(u,v)=>{
          const a=.884+j*.59+.34*(2*u-1)*sin(PI*v)**.81
          const w=.053+.025*sin(v*2.24)
          return [s*(.01+w*sin(a)),-.118+.132*v-.034*j*v,w*cos(a),u,v]
        }
        add(cap,j===1?lining:silk,grid(7,14,leaf))
        trail(cap,metal,t=>leaf(.5,t).slice(0,3),.00147,17)
      }
    }
  }
}

// The hanging panels share the train's curved hem so they follow the thighs
// into a kneel. Fins and coils carry the same ornament at the waist.
export function hipPlate(c,parent,s,hem){
  const {guard,metal,iris,silk,lining,look,plate,add,trail,gem}=c
  const natural=['leaf','rose','feather','shell'].includes(look.cut)
  const rigid=['plate','scale','fur'].includes(look.cut)
  const piece=plate(parent,s,hem?[s*.192,-.154,.074]:[s*.171,.91,.105],!rigid)
  const surface=(u,v)=>{
    const tip=sin(PI*u)
    if(hem){
      const span=rigid?.314:natural?.249:.178
      const d=rigid?.39:natural?.64:.813
      const [x,y,z]=hem(.023+u*span+.041*v,v*d*(.722+.278*tip)+.018,0)
      const lift=.007+.014*tip+.007*v
      return [x+s*lift,y,z+lift,u,1-v]
    }
    const a=s*(.158+1.712*u+.402*v),r=.179+.025*tip+.04*v
    return [r*sin(a),1.084-.225*v-.121*tip*v,.776*r*cos(a)+.021,u,1-v]
  }
  const edge=rigid||look.key==='queen'?guard:natural||look.key==='moonfox'?silk:lining
  add(piece,edge,grid(26,21,surface))
  for(const v of [.894,1])trail(piece,metal,t=>surface(t,v).slice(0,3),.0021,32)
  for(const u of [0,1])trail(piece,metal,t=>surface(u,t).slice(0,3),.0019,31)
  gem(piece,iris,...surface(.5,.949).slice(0,3),.009,1.81)
}
