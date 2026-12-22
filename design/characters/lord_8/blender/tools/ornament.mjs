import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const gold=enamel('Antique rose',0xeaad7c,.788,.26), ruby=enamel('Garnet',0xa20729,.225,.22,[.157,.001,.014])
 const petal=enamel('Damask',0x6d061e,.124,.377),iron=enamel('Lace',0x2b101b,.191,.42)
 const highlight=enamel('Frosted rose',0xf54d73,.39,.21,[.396,.021,.112])
 const piping=enamel('Oxblood',0x54152c,.14,.377)
 const locks=[0x591329,0x701428,0x891e38].map((v,i)=>enamel('Braid '+i,v,.071,.416))
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(/Elbow_Porcelain/.test(p.name))p.mat=iron
   if(/Weapon_Ivory/.test(p.name))p.mat=highlight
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
    const path=(t,a=0,r=0)=>[s*(.094+.037*sin(t*2.32)+r*cos(a)),.114-.514*t,.03+.155*Math.sin(t*1.91)+.009*t+r*sin(a*2)*.66]
    for(let j=0;j<3;j++){
       const phase=j*tau/3
       braid[j].push(thread(t=>path(t,phase+t*28,.012+.004*sin(PI*t)),t=>.0118+.0022*sin(PI*t)-.008*t**4,132))
       curls.push(thread(t=>[s*(.096+.008*j+.028*sin(t*6.4+j)),-.025+.204*t+.04*sin(t*PI),.103-.114*t+.026*sin(t*4.6+.66*j)],t=>.012*sin(t*PI)+.00054,33))
    }
    const [x,y,z]=path(1)
    ties.push(drop(x,y+.235,z,.022,.012,.018),drop(x,y+.2,z,.008,.014))
    gems.push(drop(x,y+.212,z,.009,.014))
    braid[0].push(thread(t=>[x+.02*sin(6*t),y-.101*t,z+.007*sin(7*t)],t=>.015*(1-t)+.001,26))
    const a=.153*s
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
    for(let i=0;i<3;i++)ties.push(thread(t=>[s*t*.176,-.232-.045*t-.028*i-.054*sin(PI*(t+.148)),.207-.077*t+.031*sin(PI*t)],.00182,35))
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
 const cage=[]
 for(const s of [-1,1]){
   for(const r of [.056,.081])cage.push(thread(t=>[s*(.012+r*Math.sin(t*PI)),.136+.078*t+.048*sin(t*PI),r*cos(t*PI)*.86],.0036))
   cage.push(thread(t=>[s*(.036+.064*sin(PI*t)),.171+.039*cos(PI*t),.045*sin(PI*t)],.0038))
 }
 add('Weapon_Quillons','Rapier',gold,weapon,cage)
 add('Weapon_Graver','Rapier',highlight,weapon,[-1,1].map(s=>thread(t=>[s*.016*(1-t**6),.285+.928*t,.006],t=>.00187*(1-t**9),48)))
 add('Weapon_Garnets','Rapier',ruby,weapon,[drop(0,-.063,0,.017,.019),drop(0,.204,.075,.024,.039,.014)])
 add('Weapon_Inlay','Rapier',gold,weapon,[thread(t=>[.0162*sin(t*tau*18),-.05+.226*t,.0162*cos(t*tau*18)],.00066,256)])
 const shawl=(t,v)=>{
    const x=-.135+.054*v+t*(.233+.025*v),depth=.133+.031*Math.sin(4*PI*t+v*6)
    return [x,.039-(.302+.194*t*t)*v,.065+(depth-.063)*Math.sin(PI*t*.81+.23)+.046*(1-v)]
 }
 add('Skirt_BloodSilk','LeftThigh',21,'04 Costume',[[34,36,shawl]])
 const pane=parts.at(-1)
 pane.uv=new Float32Array(pane.xyz.length/3*2)
 for(let j=0;j<pane.uv.length/2;j++)pane.uv.set([(j%35)/34,Math.floor(j/35)/36],j*2)
 add('Skirt_GoldFringe','LeftThigh',gold,'04 Costume',[... [0,.024,.96,1].map(t=>thread(v=>shawl(t,v),.0028)),...[.972,1].map(v=>thread(t=>shawl(t,v),.0025,46))])
 for(const p of parts.slice(-2))for(let j=0;j<p.xyz.length/3;j++){
   const y=p.xyz[3*j+1],a=Math.min(1,Math.max(0,(y-.811)/.137)),w=Math.min(1,Math.max(0,(.607-y)/.123))
   p.weights[j*4]=1-a-w;p.joints[4*j+1]=a?record.Skirt:record.LeftKnee;p.weights[4*j+1]=a+w
 }
 const flower=[],pendant=[],ribbon=[]
 for(const s of [-1,1]){
   const a=.13*s
   for(let j=0;j<21;j++){
     const theta=j*1.831,r=.039*(1-j/22)
     flower.push([7,7,(u,v)=>{
       const w=r+.012*Math.sin(PI*v)+.007*u*v
       const h=theta+(u-.5)*1.48
       return [a+w*cos(h),.118+.83*w*sin(h),.104+.016*v-.013*v**4+.009*sin(u*PI)+.0004*j]
     }])
   }
   pendant.push(thread(t=>[a+s*.036*t,.113-.093*t,.113+.017*cos(4*t)],.0021),drop(a+s*.034,.012,.099,.008,.017))
   for(let i=0;i<2;i++)ribbon.push(thread(t=>[s*(.094+.049*sin(t*PI*1.21+i*.345)),.17-.14*t,-.049-.048*t+.022*cos(t*6)],t=>.0025+.0019*sin(PI*t)))
 }
 add('Body_Petals','Ribs',ruby,'04 Costume',flower)
 add('Body_CollarChains','Ribs',gold,'04 Costume',pendant)
 add('Fringe_Hair_Silk','Head',iron,'02 Hair',ribbon)
}
