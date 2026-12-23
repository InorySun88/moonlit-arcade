import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const gold=enamel('Sun gold',0xf3b858,.788,.26), ruby=enamel('Garnet',0xa20729,.225,.22,[.157,.001,.014])
 const petal=enamel('Damask',0x6d061e,.124,.377),iron=enamel('Lace',0x2b101b,.191,.42)
 const highlight=enamel('Hot edge',0xffcc64,.25,.21,[1,.414,.053])
 const piping=enamel('Oxblood',0x54152c,.14,.377)
 const locks=[0xa43519,0xcf5127,0xd85422].map((v,i)=>enamel('Braid '+i,v,.071,.416))
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(/Elbow_Porcelain|_Grip_Nails|_Grip_Porcelain/.test(p.name))p.mat=iron
   if(/Weapon_Glaze_069/.test(p.name))p.mat=petal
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
 const braid=[[],[],[]],edges=[],ties=[],gems=[],curls=[]
 for(const s of [-1,1]){
    const path=(t,a=0,r=0)=>[s*(.088+.048*sin(t*1.76)+r*cos(a)),.114-.421*t,.03+.129*Math.sin(t*1.97)+.009*t+r*sin(a*2)*.66]
    for(let j=0;j<3;j++){
       const phase=j*tau/3
       braid[j].push(thread(t=>path(t,phase+t*28,.014+.004*sin(PI*t)),t=>.0137+.0022*sin(PI*t)-.008*t**4,132))
       curls.push(thread(t=>[s*(.096+.008*j+.028*sin(t*6.4+j)),-.025+.204*t+.04*sin(t*PI),.103-.114*t+.026*sin(t*4.6+.66*j)],t=>.012*sin(t*PI)+.00054,33))
    }
    const [x,y,z]=path(1)
    ties.push(drop(x,y+.235,z,.022,.012,.018),drop(x,y+.2,z,.008,.014))
    gems.push(drop(x,y+.212,z,.009,.014))
    braid[0].push(thread(t=>[x+.031*sin(4*t),y-.072*t,z-.058*t],t=>.015*(1-t)+.001,26))
    if(s<0)for(let i=0;i<8;i++){
       const a=PI*i/4
       edges.push(thread(t=>[.008*cos(a)+.029*t*cos(a),.142+.007*sin(a)+.033*t*sin(a),.134+.012*sin(t*PI)],t=>.0047*(1-t)+.00025,9))
    }
    ties.push(thread(t=>[s*(.004+.088*t),.139+.045*t,.131-.081*t+.006*sin(PI*t)],.0028))
    for(let i=0;i<2;i++)ties.push(thread(t=>[s*(.151-.245*t),.046-.217*t-i*.015,.052+.071*sin(t*PI)+.026*sin(PI*t)**2+.003*t],.0028,33))
    for(let i=0;i<3;i++)ties.push(thread(t=>[s*(.019+.173*t),-.258-.021*i-.086*sin(t*PI)-.042*t,.158-.059*t+.017*sin(PI*t)],.00145,32))
    const ear=s<0?'Trim_07':'Trim_08'
    add('Ear_Pendant_'+ear,ear,gold,'02 Hair',[thread(t=>[.012*sin(t*tau),-.043+.026*cos(t*tau),.007],.0018),drop(0,-.071,.007,.0059,.008)])
    add('Ear_Pyrope_'+ear,ear,ruby,'02 Hair',[drop(0,-.045,.007,.008,.013,.005)])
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
 add('Gorget_Sunburst','Ribs',gold,'04 Costume',edges)
 add('Body_Chains','Ribs',gold,'04 Costume',ties)
 add('Gorget_Ruby','Ribs',ruby,'04 Costume',[drop(0,.145,.143,.018,.02,.012),...gems])
 const inferno=enamel('Cinnabar',0xf9440c,.14,.347,[.73,.063,.001])
 const plume=(s,base,length,width,phi,root=.031)=>[8,26,(u,v)=>{
    const t=base+length*v,a=sin(v*PI),k=root*(1-t*t)+width*a*(1.3-.71*v+.26*sin(v*7+phi))
    return [s*(k+a*width*(u-.51)),.197+1.017*t,.012*(1-t)+.008*sin(PI*u)*a+.011*sin(v*5+phi)*a]
 }]
 const leaves=[],coals=[],golden=[]
 for(const s of [-1,1]){
   for(let i=0;i<10;i++){
      const t=.011+i*.089
      leaves.push(plume(s,t,.084+.016*(i%3),.012+.012*(i%2),i+.72*s))
      coals.push(plume(s,t,.077+.009*(i%3),.009+.005*(i%2),i+.72*s,.042))
   }
   golden.push(thread(t=>[s*.028*(1-t*t)*sin(t*14),.214+.732*t,.02-.011*t],t=>.0026*(1-.83*t)))
 }
 add('Weapon_Fire','Blade',inferno,weapon,leaves)
 add('Weapon_Embers','Blade',highlight,weapon,coals)
 add('Weapon_Gold','Blade',gold,weapon,golden)
 add('Weapon_Hilt','Blade',piping,weapon,Array.from({length:15},(_,j)=>line(t=>[0,-.123+j*.019+.008*t,0],t=>.0154+.0005*sin(PI*t),4)))
 // Slit on the wearer's right. Let the front drape swing from the train and let the outside panels fan out.
 const layers=[],rims=[],fillets=[]
 for(let k=0;k<5;k++){
    const curve=(u,t)=>{
       const long=k<3,fan=k===4?-.36:-.08+.49*k
       const w=(.62+.081*k)*(.88+.31*sin(PI*t))*(1-.43*t**5)
       const a=fan+w*(u-.5)+.102*sin(5*t+1.1*k)
       const d=.157+.047*sin(PI*t)+.048*t+.014*sin(2.22*k+PI*u)+.008*cos(4*u*PI)+.038*t*t
       const r=.181+.098*t+.014*cos(PI*u)+.009*sin(4*PI*t)
       const length=(long?.79-.061*k:.48-.049*k)+.133*sin(u*PI)
       return [r*sin(a),-.023-length*t,d*cos(a)-.026*t]
    }
    layers.push([21,29,curve])
    rims.push(thread(t=>curve(1,t),.0028,48),thread(u=>curve(u,1),.0024,21))
    fillets.push(thread(t=>curve(.66+.21*sin(6*t),t),.0019,36))
 }
 for(const [n,m,forms] of [['Flame',petal,layers],['Piping',gold,rims],['Vines',inferno,fillets]]){
    add('LeftTrain_'+n,'Drape',m,'04 Costume',forms)
    const p=parts.at(-1)
    for(let i=0;i<p.xyz.length/3;i++){
       const v=p.xyz[i*3+1],w=Math.min(1,Math.max(0,(.89-v)/.65))
       p.joints[4*i+1]=record.DrapeHem;p.weights[i*4]=1-w;p.weights[i*4+1]=w
    }
 }
 const arcs=[]
 for(let j=0;j<37;j++){
    const a=tau*j/37
    arcs.push([7,18,(u,v)=>{
       const t=a+.18*v,r=.537+.054*sin(v*PI)*(.63-u)+.022*sin(7*v+.91*j)+.107*v
       return [r*sin(t),r*cos(t),.022*sin(5*v+j)*sin(u*PI)]
    }])
 }
 add('Halo_Corona','Halo',inferno,'07 Halo',arcs)
}
