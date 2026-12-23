import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const moon=enamel('Moon silver',0xe9e9ff,.702,.253),pearl=enamel('Pearl',0xfff4f4,.162,.269)
 const mist=enamel('Snow weave',0xe4e7ff,.108,.462),iris=enamel('Iris',0x6974ad,.306,.361),ink=enamel('Indigo',0x273469,.191,.449)
 const gold=enamel('Champagne',0xe5cca9,.621,.31),frost=enamel('Ice',0x9cc7ff,.39,.227,[.075,.13,.24])
 const silk=enamel('Wisteria',0xd2cfe7,.166,.399),glint=enamel('Rime',0xe8f7ff,.162,.278,[.21,.27,.34])
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(p.name.startsWith('Ice_'))p.mat=p.mat===6?frost:p.mat===9?glint:moon
   if(p.name.startsWith('Weapon_'))p.mat=[ink,moon,frost,glint,moon,iris][Number(p.name.slice(-3))-103]
   if(/Train_Velvet|^Ornament_.*_1(16|23)/.test(p.name))p.mat=mist
   if(/_00[34]$/.test(p.name))p.mat=silk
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

 const flake=(x,y,z,r)=>{
    const set=[drop(x,y,z,r*.175,r*.19)]
    for(let j=0;j<6;j++){
       const a=PI*j/3
       const seed=(t,v=0)=>[x+r*(sin(a)*t+cos(a)*v),y+r*(cos(a)*t-sin(a)*v),z+r*.041*t]
       set.push(thread(t=>seed(t),r*.049,7))
       for(const s of [-1,1])for(const h of [.384,.61])set.push(thread(t=>seed(h+t*.183,s*t*.167),r*.032,4))
    }
    return set
 }
 const tail=[],pin=[],fringe=[],ribbons=[],buds=[],sash=[]
 for(const s of [-1,1]){
    for(let k=0;k<12;k++){
       const path=t=>[s*(.017+.025*sin(PI*t)+.023*cos(14*t+k)),.184+.094*sin(PI*t)+.008*cos(k*2+t*4),.007-.22*t+.006*k]
       tail.push(thread(path,t=>.008+.021*sin(t*PI)*(.29+.71*(k%5)/5),43))
    }
    for(let i=0;i<3;i++){
       fringe.push(thread(t=>[s*(.047+.064*sin(PI*t*.73)+.012*sin(11*t+i)),.197-.279*t+.014*i,.097+.02*sin(t*3.79)-.007*i+.012*cos(t*13+i)],t=>.00061+.006*sin(t*PI),40))
    }
    for(let j=0;j<2;j++)ribbons.push([6,47,(u,t)=>[s*(.064+t*(.219+.051*j)+.051*sin(7*t)+.043*(u-.5)),.208-(.513+.149*j)*t+.016*sin(12*t+2*u),.044-.238*t-.091*sin(6*t)+.03*u]])
    for(let i=0;i<3;i++){
       const x=s*(.108+.008*i),y=.203-.014*i
       const c=t=>[x+s*.011*sin(t*PI),y-(.138+.032*i)*t,.008+.024*t]
       pin.push(thread(c,.0016,14));buds.push(drop(...c(1),.006,.026))
    }
    for(let i=0;i<3;i++){
       sash.push(thread(t=>[s*.184*t,1.076+.053*t-.04*sin(PI*t)+.012*i-b.Ribs.bind.y,.182-.065*t*t+.007*i],.0035,25))
    }
    const cloth=[],trim=[],border=[],flowers=[]
    for(let j=0;j<3;j++){
        const curve=(u,t)=>{
          const l=.612+.075*j+.083*sin(u*PI)
          return [s*((u-.5)*(.084+.178*t)+.143*t+.027*sin(u*5+4*t)),.042-l*t+.042*t*cos(4*u+j),-.011-.121*t+.041*sin(8*u+2*t+j)*t-.029*j*t]
        }
        cloth.push([14,24,curve])
        border.push([14,6,(u,t)=>{const [x,y,z]=curve(u,.819+t*.181);return [x,y,z+.003]}])
        trim.push(thread(t=>curve(0,t),.003,36),thread(t=>curve(1,t),.0027,36),thread(u=>curve(u,1),.003,25))
        if(j===0){
          for(let k=0;k<7;k++){
             const [x,y,z]=curve(.44+.237*sin(1.6*k),.43+.082*k)
             flowers.push(...flake(x,y,z+.004,k%2?.012:.022))
          }
        }
    }
    const n=s<0?'RightSleeve':'LeftSleeve'
    const joint=s<0?'RightElbow':'LeftElbow'
    const round=(u,v)=>[(.045+.013*v)*sin(tau*u),-.167+.141*v,(.046+.012*v)*cos(tau*u)]
    add(joint+'_Cuff',joint,mist,'04 Costume',[[28,11,round]])
    add(joint+'_Piping',joint,gold,'04 Costume',[thread(t=>round(t,0),.0027,33),thread(t=>round(t,.096),.0017,33)])
    for(const [tag,m,forms] of [['Fold',mist,cloth],['Dip',iris,border],['Braid',gold,trim],['Pearl',pearl,flowers]])add(n+'_'+tag,n,m,'04 Costume',forms)
 }
 add('Mane_Hair_Loop','Head',silk,'02 Hair',tail)
 add('Mane_Hair_Ties','Mane',iris,'02 Hair',ribbons)
 add('Fringe_Hair_Spitcurl','Head',silk,'02 Hair',fringe)
 add('Ornament_Pin','Head',gold,'02 Hair',pin)
 add('Ornament_Crystal','Head',frost,'02 Hair',buds)
 add('Ornament_Hair_Snow','Head',glint,'02 Hair',[...flake(.078,.229,.075,.054),...flake(.016,.229,.083,.033)])
 add('Body_Sash','Ribs',gold,'04 Costume',sash)
 add('Skirt_Frost','Skirt',moon,'04 Costume',[...flake(.056,.054,.194,.067),...flake(.118,.039,.165,.029)])
 add('Skirt_Drop','Skirt',frost,'04 Costume',[drop(.056,.054,.208,.014,.017)])
 add('Weapon_Snow','Blade',moon,weapon,flake(0,.206,.03,.054))
 add('Weapon_Crystal','Blade',glint,weapon,[drop(0,.203,.034,.014,.019,.009)])
 add('Weapon_Grip','Blade',iris,weapon,Array.from({length:18},(_,j)=>line(t=>[0,-.109+j*.0157+.014*t,0],.01479,3)))
 add('Weapon_Fuller','Blade',frost,weapon,[-1,1].map(s=>thread(t=>[.109*t*t+s*.0092*(1-t**4),.197+1.018*t,.01*(1-t**7)],t=>.0021*(1-.949*t*t),51)))
 // Slit on the wearer's right. Let the front drape swing from the train and let the outside panels fan out.
 for(const [i,s] of [-1,1].entries()){
    const n=i?'LeftArm':'RightArm'
    const edge=(u,t)=>{
       const a=u*tau,r=.081+.014*t+.004*sin(5*a)
       return [r*cos(a)+s*.009*t,-.052-.063*t+.013*sin(a),r*sin(a)]
    }
    add(n+'_Collar',n,mist,'04 Costume',[[43,7,edge]])
    add(n+'_Trim',n,iris,'04 Costume',[thread(t=>edge(t,0),.0045,43),thread(t=>edge(t,1),.0027,43)])
 }
 // Raised crystal fans. The inner silk is anchored at the obi. The outside follows each fan.
 for(const s of [-1,1]){
    const joint=s<0?'Ice_R':'Ice_L'
    const crystals=[],wire=[],beads=[]
    for(let j=0;j<6;j++){
       const a=.196+j*.246,h=.518-.024*j
       const curve=(u,t)=>{
          const x=.015+t*h*sin(a),y=.381+t*h*cos(a)
          const r=.041*Math.pow(Math.max(0,sin(PI*t)),.7)
          return [s*(x+r*cos(tau*u)*cos(a)),y-r*cos(tau*u)*sin(a),-.103-.056*t+.049*j/5+r*sin(tau*u)]
       }
       crystals.push([6,9,curve]);wire.push(thread(t=>curve(.25,t),.0024,19),thread(t=>curve(.051,t),.0014,19))
    }
    for(let i=0;i<8;i++)beads.push(drop(.389*s,.494-.019*i,-.097,.008,.009))
    beads.push(drop(.389*s,.303,-.097,.012,.036))
    add('Ice_'+joint+'_Beads',joint,moon,'07 Ice',beads)
    add('Ice_'+joint+'_Spikes',joint,frost,'07 Ice',crystals)
    add('Ice_'+joint+'_Rays',joint,glint,'07 Ice',wire)
    const bow=(u,t)=>[s*(.104*t-.107+.028*cos(3*u+t)),.322+.193*t+.059*cos(PI*u)+.037*sin(6*t+u),.164-.32*t+.087*sin(PI*t)*cos(PI*u)]
    add('Ice_'+joint+'_Bow',joint,ink,'07 Ice',[[19,20,bow]])
    add('Ice_'+joint+'_Edge',joint,moon,'07 Ice',[thread(t=>bow(0,t)),thread(t=>bow(1,t))])
    for(const p of parts.slice(-2))for(let i=0;i<p.xyz.length/3;i++){
       const w=Math.min(1,Math.max(0,(p.xyz[i*3+2]+.392)/.266))
       p.joints[4*i+1]=record.Pelvis;p.weights[i*4]=1-w;p.weights[i*4+1]=w
    }
 }
 const layers=[],rims=[],fillets=[]
 for(let k=0;k<5;k++){
    const curve=(u,t)=>{
       const long=k<3,fan=k===4?-.176:.224+.439*k
       const w=(.62+.081*k)*(.88+.31*sin(PI*t))*(1-.43*t**5)
       const a=fan+w*(u-.5)+.102*sin(5*t+1.1*k)
       const d=.157+.047*sin(PI*t)+.048*t+.014*sin(2.22*k+PI*u)+.008*cos(4*u*PI)+.038*t*t
       const r=.181+.098*t+.014*cos(PI*u)+.009*sin(4*PI*t)
       const length=(long?.707-.085*k:.48-.049*k)+.133*sin(u*PI)
       return [r*sin(a),-.023-length*t,d*cos(a)-.026*t]
    }
    layers.push([21,29,curve])
    rims.push(thread(t=>curve(1,t),.0028,48),thread(u=>curve(u,1),.0024,21))
    fillets.push(thread(t=>curve(.66+.21*sin(6*t),t),.0019,36))
 }
 for(const [n,m,forms] of [['Gauze',mist,layers],['Piping',gold,rims],['Iris',iris,fillets]]){
    add('LeftTrain_'+n,'Drape',m,'04 Costume',forms)
    const p=parts.at(-1)
    for(let i=0;i<p.xyz.length/3;i++){
       const v=p.xyz[i*3+1],w=Math.min(1,Math.max(0,(.89-v)/.65))
       p.joints[4*i+1]=record.DrapeHem;p.weights[i*4]=1-w;p.weights[i*4+1]=w
    }
 }
}
