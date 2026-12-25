import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const gold=enamel('Antique rose',0xeaad7c,.788,.26), ruby=enamel('Garnet',0xa20729,.225,.22,[.157,.001,.014])
 const petal=enamel('Damask',0x6d061e,.124,.377),iron=enamel('Lace',0x2b101b,.191,.42)
 const highlight=enamel('Spun silk',0xf54d73,.39,.21,[.396,.021,.112])
 const piping=enamel('Oxblood',0x54152c,.14,.377)
 const locks=[0xb396aa,0xd8becc,0xeddce2].map((v,i)=>enamel('Braid '+i,v,.071,.416))
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(/Thigh_Porcelain/.test(p.name))p.mat=materials.findIndex(m=>m.name.startsWith('M22_'))
   if(/Weapon_Ivory/.test(p.name))p.mat=gold
   if(/Weapon_Gilt/.test(p.name))p.mat=gold
 }
 function add(name,joint,mat,group,grids){
   const xyz=[],tri=[],weights=[],joints=[],point=V()
   for(const [u,v,fn] of grids){
     const base=xyz.length/3
     for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
       const k=base+(u+1)*j+i
       point.fromArray(fn(i/u,j/v)).add(b[joint].bind)
       xyz.push(...point.toArray());joints.push(record[joint],0,0,0);weights.push(1,0,0,0)
       if(j<v&&i<u)tri.push(k,k+1,k+u+1,k+u+1,k+1,k+u+2)
     }
   }
   parts.push({name,group,mat,xyz:Float32Array.from(xyz),tri:Uint32Array.from(tri),weights:Float32Array.from(weights),joints:Uint16Array.from(joints),shapes:{}})
 }
 const drop=(x,y,z,r,h,depth=r)=>[10,10,(u,v)=>[x+r*sin(PI*v)*cos(tau*u),y-h*cos(v*PI),z-depth*sin(v*PI)*sin(tau*u)]]
 const line=(curve,r=.0015,n=40)=>[9,n,(u,v)=>{
    const [x,y,z]=curve(v),w=typeof r==='function'?r(v):r
    return [x+w*sin(tau*u),y,z+w*cos(tau*u)]
 }]
 add('Face_Neck','Head',parts.find(p=>p.name.startsWith('Body_Porcelain')).mat,'01 Portrait',[[36,17,(u,v)=>{
    const r=.036+.013*sin(PI*v)+.012*(1-v)**3-.018*v**6
    return [r*sin(tau*u),-.153+.238*v,r*cos(tau*u)-.011-.009*sin(PI*v)]
 }]])
 const neck=parts.at(-1)
 for(let j=0;j<neck.xyz.length/3;j++){
   const w=Math.min(1,Math.max(0,(1.562-neck.xyz[j*3+1])/.107))
   neck.joints[4*j+1]=record.Ribs;neck.weights[4*j]=1-w;neck.weights[4*j+1]=w
 }
 function thread(fn,r=.0018,count=24){
   const frames=[]
   let normal=V(1,0,0)
   for(let j=0;j<=count;j++){
      const t=j/count,at=V(...fn(t)),tan=V(...fn(t+.0001)).sub(V(...fn(t-.0001))).normalize()
      const n=normal.clone().projectOnPlane(tan)
      if(n.lengthSq()<.001)n.copy(V(0,0,1).projectOnPlane(tan))
      normal=n.normalize()
      frames.push([at,n,tan.clone().cross(n)])
   }
   return [8,count,(u,v)=>{
      const [p,n,a]=frames[Math.round(v*count)],w=typeof r==='function'?r(v):r
      return p.clone().addScaledVector(n,w*cos(u*tau)).addScaledVector(a,w*sin(u*tau)).toArray()
   }]
 }
 const braid=[[],[],[]],edges=[],ties=[],laces=[],gems=[],petals=[],curls=[]
 for(const s of [-1,1]){
    const path=(t,a=0,r=0)=>[s*(.094+.037*sin(t*2.32)+r*cos(a)),.114-.572*t,.03+.155*Math.sin(t*1.91)+.009*t+r*sin(a*2)*.66]
    for(let j=0;j<3;j++){
       const phase=j*tau/3
       braid[j].push(thread(t=>path(t,phase+.7+t*32,.012+.004*sin(PI*t)),t=>.0118+.0022*sin(PI*t)-.008*t**4,132))
       curls.push(thread(t=>[s*(.096+.008*j+.028*sin(t*6.4+j)),-.025+.204*t+.04*sin(t*PI),.103-.114*t+.026*sin(t*4.6+.66*j)],t=>.012*sin(t*PI)+.00054,33))
    }
    const [x,y,z]=path(1)
    ties.push(drop(x,y+.235,z,.022,.012,.018),drop(x,y+.2,z,.008,.014))
    gems.push(drop(x,y+.212,z,.009,.014))
    braid[0].push(thread(t=>[x+.037*sin(6*t),y-.148*t,z-.05*t],t=>.015*(1-t)+.001,26))
    const a=.143*s
    for(let j=0;j<15;j++){
      const h=tau*j/15,v=.032*(1-j/22)
      petals.push(drop(a+v*cos(h),.119+v*sin(h),.092+.009*j/15,.011,.012,.013))
    }
    for(let i=0;i<7;i++){
       const y=-.131-i*.031
       laces.push(thread(t=>[s*(1-2*t)*(.037-.002*i),y-.031*t,.138-.007*i+.016*sin(t*PI)],.0026,11))
       edges.push(drop(s*(.037-.002*i),y,.138-.007*i,.0046,.0048))
    }
    edges.push(thread(t=>[s*(.039-.014*t),-.128-.216*t,.136-.045*t],.0031))
    for(let i=0;i<3;i++)ties.push(thread(t=>[s*t*.176,-.232-.045*t-.028*i-.054*sin(PI*(t+.148)),.17-.062*t+.031*sin(PI*t)],.00182,35))
    const sleeve=[],border=[]
    for(const h of [.13,.15])border.push(thread(t=>[.052*sin(t*tau),-h+.009*sin(8*t*tau),.049*cos(t*tau)],.0022,72))
    for(let i=0;i<21;i++){
       const a=tau*i/21
       sleeve.push(thread(t=>[(.045+.013*t)*sin(a+t*.28),-.092-.059*t-.014*t*cos(a),(.04+.018*t)*cos(a+t*.28)],t=>.0062*(1-.94*t),16))
    }
    const n=s<0?'Right':'Left'
    add(n+'Elbow_Lace',n+'Elbow',iron,'04 Costume',sleeve)
    add(n+'Elbow_Border',n+'Elbow',gold,'04 Costume',border)
 }
 for(const [j,strands] of braid.entries()){
    add('Fringe_Hair_Braid_'+j,'Head',locks[j],'02 Hair',strands)
    const p=parts.at(-1)
    for(let i=0;i<p.xyz.length/3;i++){
       const w=Math.min(1,Math.max(0,(1.582-p.xyz[i*3+1])/.167))
       p.joints[4*i+1]=record.Ribs;p.weights[i*4]=1-w;p.weights[i*4+1]=w
    }
 }
 add('Fringe_Hair_Curls','Head',locks[1],'02 Hair',curls)
 add('Body_Rose','Ribs',petal,'04 Costume',petals)
 add('Body_Lacing','Ribs',gold,'04 Costume',edges)
 add('Body_Silk','Ribs',piping,'04 Costume',laces)
 add('Body_Clasp','Ribs',gold,'04 Costume',ties)
 add('Body_Garnet','Ribs',ruby,'04 Costume',gems)
 const rosewood=enamel('Rosewood',0x4c1d2a,.22,.43)
 const silk=enamel('Carmine thread',0xc01242,.27,.29,[.14,0,.021])
 const china=enamel('Bisque',0xffe2c8,.04,.379)
 const brass=enamel('Brass ferrules',0xd8a159,.68,.21)
 function tube(a,b,r=.008,n=7){
   return thread(t=>a.map((x,k)=>x+(b[k]-x)*t),r,n)
 }
 for(const [i,n] of ['Right','Left'].entries()){
   const s=i?1:-1,h=n+'Hand',loom=n+'Loom',d=n+'Doll'
   const bow=Array.from({length:2},(_,k)=>[14,14,(u,v)=>{
      const w=(k?-1:1),r=.018*v*sin(u*tau)
      return [s*(.09+.044*v),.15+w*.036*v+r,-.003+.032*v*cos(u*tau)+.009*sin(v*PI)]
   }])
   for(let j=0;j<4;j++)bow.push([7,39,(u,v)=>[s*(.104+.086*v+.029*sin(6*v+.42*j)+.015*(u-.5)),.144-(.335+.061*j)*v,-.034-.124*v+.049*sin(5*v+j)+.008*sin(u*PI)]])
   add(n+'_Hair_Bow','Head',petal,'02 Hair',bow)
   add(n+'_Hair_Clasp','Head',gold,'02 Hair',[drop(.107*s,.149,.009,.012,.016)])
   const drape=[],edge=[]
   for(let k=0;k<3;k++){
     const hem=(u,v)=>{
       const a=tau*u,r=.053+(.031+.016*k+.014*sin(8*a))*v
       return [s*.015+s*v*(.025+.022*k)+r*sin(a),-.112-(.099+.067*k+.016*cos(8*a)+.076*s*sin(a))*v,-.007+r*cos(a)-.011*v]
     }
     drape.push([48,9,hem]);edge.push(thread(u=>hem(u,1),.0021,96))
   }
   add(n+'Arm_Frill',n+'Arm',i?petal:piping,'04 Costume',drape)
   add(n+'Arm_Lace',n+'Arm',brass,'04 Costume',edge)
   const anchor=V(...role.anchors[i])
   const axis=V(.32*s,1,-.211).normalize(),y=V(0,0,1).cross(axis).normalize(),z=axis.clone().cross(y)
   const loop=(r,w,angle)=>[8,32,(u,v)=>{
      const t=tau*v,rr=r+w*cos(u*tau)
      return anchor.clone().addScaledVector(y,rr*sin(t)).addScaledVector(z,rr*cos(t)).addScaledVector(axis,w*sin(tau*u)+angle).toArray()
   }]
   add(n+'Hand_Thimble',h,brass,weapon,[loop(role.radius,.0013,0),loop(role.radius,.0011,.005)])
   add(n+'Hand_Ruby',h,ruby,weapon,[drop(anchor.x-.007*s,anchor.y+.002,anchor.z+.003,.0034,.004)])
   // A skinned thread connects the index finger to the moving controller without a bone stretch.
   function tether(k,start,A,end,B){
      const v=b[end].bind.clone().add(V(...B)).sub(b[start].bind)
      add(n+'Cord_'+k,start,silk,weapon,[tube(A,v.toArray(),.00129,1)])
      const p=parts.at(-1)
      for(let j=0;j<p.xyz.length/3;j++){
         const w=Math.floor(j/9)
         p.joints[4*j+1]=record[end];p.weights[4*j]=1-w;p.weights[4*j+1]=w
      }
   }
   tether('Command',h,role.anchors[i],loom,[0,.039,0])
   for(const [j,p] of role.pins.entries()){
     const z=p[0]*.482
     tether('Pin'+j,loom,[p[0],0,j%2?z:-z],n+'Pin'+j,[0,.019,0])
   }
   const corners=[]
   for(const k of [-1,1])for(const l of [-1,1])corners.push(drop(.249*k,0,.12*l,.027,.025),drop(.249*k,-.021,.12*l,.011,.016))
   add(n+'Cross_Gold',loom,brass,weapon,[...corners,thread(t=>[.034*cos(tau*t),.023+.034*sin(tau*t),0],.0048,40)])
   add(n+'Cross_Cabochon',loom,ruby,weapon,[drop(0,.021,0,.026,.023)])
   add(n+'Doll_Bodice',d,i?rosewood:petal,weapon,[drop(0,-.052,0,.032,.056,.023)])
   add(n+'Doll_Bisque',d+'_Head',china,weapon,[drop(0,.029,0,.031,.038,.03)])
   add(n+'Doll_Eyes',d+'_Head',iron,weapon,[-1,1].map(t=>drop(.012*t,.029,.028,.004,.005,.003)))
   add(n+'Doll_Hair',d+'_Head',i?rosewood:locks[2],weapon,[drop(0,.045,-.007,.034,.028,.032),
     ...[-1,1].map(t=>drop(t*.028,.025,-.009,.011,.029,.018))])
   add(n+'Doll_Collar',d,brass,weapon,[drop(0,-.007,.002,.026,.009,.019),drop(0,-.026,.024,.005,.009)])
   if(!i)add(n+'Doll_Dress',d,petal,weapon,[[44,11,(u,v)=>{
     const a=tau*u,r=.028+v*(.049+.009*sin(9*a))
     return [r*sin(a),-.06-.07*v,r*cos(a)]
   }]])
   else add(n+'Doll_Coat',d,rosewood,weapon,[-1,1].map(t=>[14,13,(u,v)=>[t*(.029*u-.006+.032*v),-.06-.076*v,.005-.044*v+.009*sin(PI*u)]]))
   for(const t of [-1,1]){
     const k=t<0?'R':'L',arm=d+'_Arm_'+k,leg=d+'_Leg_'+k
     add(arm,arm,china,weapon,[tube([0,0,0],[t*.051,-.049,0],.007),tube([t*.051,-.049,0],[t*.073,-.103,.007],.006),drop(t*.073,-.103,.007,.008,.011)])
     add(arm+'_Sleeve',arm,i?rosewood:petal,weapon,[tube([0,0,0],[t*.044,-.043,0],w=>.011+.009*sin(PI*w),13)])
     add(leg,leg,i?iron:china,weapon,[tube([0,0,0],[.017*t,-.069,.013]),tube([.017*t,-.069,.013],[.027*t,-.137,0]),drop(.017*t,-.069,.013,.009,.009)])
     add(leg+'_Boot',leg,rosewood,weapon,[drop(.027*t,-.136,.007,.011,.017,.022)])
     tether(k,loom,[t*.17,0,.036],arm,[t*.073,-.103,.007])
   }
   tether('Head',loom,[0,0,0],d+'_Head',[0,.061,0])
 }
}
