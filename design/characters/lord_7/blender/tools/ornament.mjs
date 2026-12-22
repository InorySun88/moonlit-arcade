import {regalia} from '../../../../../dist/magic.js'
import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const gold=enamel('Burnished gold',0xe9ae5b,.646,.31),iron=enamel('Lacquer',0x291e27,.256,.336)
 const pearl=enamel('Ivory dial',0xffeac0,.268,.421),silk=enamel('Garnet train',0x851c2d,.127,.439)
 const red=enamel('Ruby',0xc72e18,.177,.223,[.21,.007,.003]),bright=enamel('Amber',0xffc265,.41,.314,[.41,.143,.027])
 const copper=enamel('Copper',0xb8562b,.201,.372),curls=enamel('Auburn',0x922c1e,.085,.354)
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(/_Grip_(Porcelain|Nails)|Elbow_Porcelain|Thigh_Porcelain|Knee_Porcelain|Patella_Porcelain/.test(p.name)){
     p.mat=iron
     if(p.name.includes('Nails'))delete p.rgb
   }
   if(/Train_Velvet/.test(p.name))p.mat=18
   if(/_14[69]$/.test(p.name))p.mat=gold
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
 const clock=[],sun=[],trim=[],stars=[],hair=[],fringe=[],thorns=[]
 const hoop=(x,y,z,r,w)=>[10,52,(u,v)=>[x+(r+w*cos(tau*u))*sin(tau*v),y+(r+w*cos(tau*u))*cos(tau*v),z+w*sin(tau*u)]]
 const radial=(x,y,z,a,r,to,k)=>[9,6,(u,t)=>{
   const edge=(1-t)*k+.00043,s=r+(to-r)*t
   return [x+s*sin(a)+edge*cos(tau*u)*cos(a),y+s*cos(a)-edge*cos(tau*u)*sin(a),z+edge*sin(tau*u)]
 }]
 for(const [r,w] of [[.028,.0025],[.035,.0019],[.046,.0021]])clock.push(hoop(.006,.216,.135,r,w))
 for(let i=0;i<24;i++){
   const a=i*PI/12
   clock.push(radial(.006,.216,.135,a,.045,i%3?.082:.123,.0051))
   if(!(i%2))stars.push(radial(.006,.216,.143,a,.019,.028,.0017))
 }
 stars.push(radial(.006,.216,.144,-.927,0,.016,.0022),radial(.006,.216,.144,.514,0,.026,.0019))
 for(const s of [-1,1]){
   clock.push(hoop(.088*s,.024,.046,.014,.0033))
   for(let i=0;i<11;i++)clock.push(radial(.088*s,.024,.046,i*tau/11,.012,.027,.0021))
   for(let i=0;i<7;i++){
     const strand=t=>[s*(.069+.064*t+.032*sin(t*7+i*.68)*t),.145-(.145+.012*i)*t,.032+.073*cos(i*.583)-.05*t+.022*sin(11*t+i)]
     hair.push(line(strand,t=>.0115*(1-t*t)+.00043,32))
     fringe.push(line(t=>{const [x,y,z]=strand(t);return [x+.006*s,y,z+.007]},t=>.0023*(1-t)+.0003,31))
   }
   for(let j=0;j<8;j++){
     const path=t=>[s*(.022+j*.0061+(.036+j*.009)*t),.204+.039*t-.008*j,.065-.036*t+.013*sin(PI*t)]
     trim.push([9,13,(u,v)=>{
       let [x,y,z]=path(v)
       return [x,y+.014*sin(PI*v)*sin(tau*u),z+.005*sin(tau*u+.97)*sin(PI*v)]
     }])
     trim.push(line(path,.0015,17))
   }
   for(let j=0;j<5;j++){
      const path=v=>[s*(.092+v*.142),.056-.139*v-j*.011,.105+.057*sin(PI*v)-.006*j]
      thorns.push(line(path,.00117,25))
      for(let i=0;i<9;i++)thorns.push(drop(...path(i/9),.0029,.0049))
   }
 }
 add('Ornament_Diadem','Head',gold,'02 Hair',clock)
 add('Ornament_Time','Head',pearl,'02 Hair',[drop(.006,.216,.135,.029,.029,.006)])
 add('Ornament_Hours','Head',iron,'02 Hair',stars)
 add('Fringe_Hair_Auburn','Head',curls,'02 Hair',hair)
 add('Fringe_Hair_Sheen','Head',copper,'02 Hair',fringe)
 add('Body_Laurel','Ribs',gold,'04 Costume',trim)
 add('Skirt_Chains','Skirt',gold,'04 Costume',thorns)
 for(let i=0;i<3;i++)sun.push(hoop(0,.079,.034,.157+.014*i,.0035))
 for(let j=0;j<13;j++)sun.push(radial(0,.079,.037,(j-6)*PI/12,.167,j%2?.243:.315,.009))
 add('Weapon_Spokes','Sun',gold,weapon,sun)
 add('Weapon_Grip','Sundial',gold,weapon,Array.from({length:37},(_,i)=>line(t=>[0,-.624+.031*i+.002*t,0],role.radius+.00026,1)))
 // Use the actual armory curves and flights. Separate pieces at the nock for editing.
 const main=new T.Group(),other=new T.Group(),stage=new T.Group()
 regalia(main,other,stage).equip('bow',0xffbb56)
 function piece(name,g,mat,joint,scale=.01){
    const xyz=g.attributes.position.array.slice(),count=xyz.length/3
    const pt=V(),joints=new Uint16Array(count*4),weights=new Float32Array(count*4)
    for(let j=0;j<count;j++){
       pt.fromArray(xyz,j*3).multiplyScalar(scale).add(b[joint].bind).toArray(xyz,j*3)
       joints[j*4]=record[joint];weights[4*j]=1
    }
    const tri=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:count},(_,j)=>j)
    parts.push({name,group:weapon,mat,xyz,joints,weights,tri,shapes:{}})
 }
 for(const [i,o] of other.children[0].children.entries())if(o.isMesh)piece('Bow_Frame_'+i,o.geometry,[gold,iron,bright,red,iron][i],'Bow')
 for(const [i,a] of stage.children.filter(o=>o.isGroup).entries())for(const [k,o] of a.children.entries())piece('Arrow_'+i+'_'+k,o.geometry,[bright,gold,red][k],'Bolt'+i,a.scale.x)
 for(const s of [-1,1]){
    add('Bow_String_'+(s<0?'Low':'High'),'Bow',bright,weapon,[[10,1,(u,v)=>[.0019*cos(tau*u),.81*s*(1-v),-.08-.09*v+.0019*sin(tau*u)]]])
    const p=parts.at(-1)
    for(let j=11;j<22;j++)p.joints[j*4]=record.Nock
    const tip=[]
    for(const a of [.68,.747])tip.push(hoop(0,s*a,-.065,.039,.004))
    for(let k=0;k<9;k++)tip.push(radial(0,s*.68,-.065,k*tau/9,.036,.057,.004))
    add('Bow_Dial_'+(s<0?'Low':'High'),'Bow',gold,weapon,tip)
 }
}
