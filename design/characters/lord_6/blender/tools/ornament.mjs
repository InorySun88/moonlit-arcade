import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const gold=enamel('Honey gold',0xedb561,.65),bud=enamel('Tea rose',0xc24262,.19,.39)
 const leaf=enamel('Laurel',0x435330,.22,.37),silk=enamel('Salmon',0xffa09b,.11,.4)
 const pearl=enamel('Vanilla',0xffece0,.16,.39),pink=enamel('Peony',0xf47995,.13,.44)
 const wood=enamel('Briar',0x643924,.18,.49),shoe=enamel('Pale bark',0x8b562c,.09,.566)
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(/_Grip_(Porcelain|Nails)|Elbow_Porcelain/.test(p.name)){
     p.mat=leaf
     if(p.name.includes('Nails'))delete p.rgb
   }
   if(/_Silk_0[0-6]\d$/.test(p.name)&&p.mat===1)p.mat=pink
   if(/^Sepal_/.test(p.name)&&p.mat===0)p.mat=bud
   if(p.name==='Root_Bark_064')p.mat=shoe
   if(p.name==='Weapon_Velvet_161')p.mat=wood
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
 const hair=[],wave=[],lace=[],botany=[],creams=[],stem=[],feather=[],ribbon=[],grapes=[],sprigs=[]
 const petal=(x,y,z,a,r,f=.5)=>[8,10,(u,v)=>{
   const b=(u-.5)*.83*Math.sin(PI*v)**.58
   const k=v*(.99+.066*sin(12*u))
   return [x+r*(cos(a)*k+b*sin(a)),y+r*(sin(a)*k-b*cos(a)),z+r*(.28*sin(PI*v)+f*v*v+.16*b*b)]
 }]
 function bloom(out,h,x,y,z,r){
   for(let j=0;j<3;j++)for(let k=0;k<10-j*2;k++){
     const a=tau*k/(10-2*j)+.8*j
     out.push(petal(x,y+.015*r*j,z+.147*j*r,a,r*(1-.237*j),.153+.175*j))
   }
   for(let j=0;j<11;j++)h.push(drop(x+r*.178*sin(j*2.4),y+r*.144*cos(j*2.4),z+.64*r,r*.059,r*.081))
 }
 for(const s of [-1,1]){
   const front=s<0
   for(let j=0;j<6;j++){
     const t=j/5
     const curve=u=>[s*(.083+.133*u+.043*u*sin(13*u+j*.916))+.03*u,.107-(.568+.365*t)*u,.017-.153*u-.11*t+.054*sin(u*11+j)]
     hair.push(line(curve,u=>.0129*(1-u)**.6+.0005,51))
     wave.push(line(u=>{const [x,y,z]=curve(u);return [x+s*.016*(1-u),y,z+.009*(1-u)]},u=>.0028*(1-u)+.0002,54))
   }
   const arm=s<0?'RightArm':'LeftArm'
   const sleeve=[],frills=[]
   for(let j=0;j<7;j++){
     const a=(j-3)*.615
     const edge=(u,t)=>{
       const b=a+(u-.5)*1.12
       let r=.058+.04*t+.011*sin(PI*t)
       return [s*(.018+r*sin(b)),-.023-.061*t+.025*cos(a*1.6)*t+.012*cos(2*PI*u)*t,r*cos(b)]
     }
     sleeve.push([9,12,edge])
     frills.push(line(t=>edge(.46,t),.0013,13))
   }
   add(arm+'_Petals',arm,pink,'04 Costume',sleeve)
   add(arm+'_Veins',arm,pearl,'04 Costume',frills)
   for(let j=0;j<9;j++){
     const a=.48+j*.202
     botany.push(petal(s*(.075+.021*cos(a)),.208+.021*cos(a),.066-.034*j/9,s===1?a:Math.PI-a,.055+.022*sin(j*9),.18))
   }
   bloom(creams,botany,.119*s,.179,.037,.032)
   const skirt=t=>[s*(.135+.178*t+.01*sin(26*t)),.047-.734*t,.128+.082*t-.224*t*t+.014*sin(t*22)]
   lace.push(line(skirt,.0018,61))
   for(let j=0;j<27;j++){
     let [x,y,z]=skirt(j/27)
     lace.push(drop(x,y,z,.0031,.0059))
     if(j%4===2)lace.push(petal(x,y,z,-1.52+s*(j%8===2?.41:-.54),.034,.13))
   }
   for(let j=0;j<4;j++){
     const t=j/4
     const path=u=>[s*(.047+.113*u-.047*sin(PI*u)+.019*t),-.227+.307*u,.128+.045*sin(PI*u)-.063*t-.036*u**7]
     sprigs.push(line(path,.0023,22))
     for(let k=0;k<4;k++)sprigs.push(petal(...path(.167+.196*k),1.57+s*(k%2?.56:-.95),.028,.31))
   }
   const n=s<0?'RightFoot':'LeftFoot',digits=[],bark=[]
   for(let j=-2;j<=2;j++){
      const ray=t=>[s*(.019*j+.021*j*t),-.034-.061*t-.004*sin(PI*t),.013+(.196-.011*Math.abs(j))*t]
      digits.push(line(ray,t=>.019*(1-.657*t),18))
      for(let i=0;i<2;i++)bark.push(line(t=>{
        const [x,y,z]=ray(t)
        return [x+.013*sin(i*PI+t*12),y+.012*(1-t),z]
      },.0015,24))
   }
   digits.push(drop(0,-.055,.009,.057,.052,.077))
   add(n+'_Bark',n,shoe,'06 Roots',digits);add(n+'_Veins',n,gold,'06 Roots',bark)
 }
 const petals=[]
 bloom(petals,botany,-.052,.224,.072,.052)
 bloom(petals,botany,.064,.204,.081,.037)
 add('Ornament_Garden','Head',gold,'02 Hair',botany)
 add('Ornament_Cream','Head',pearl,'02 Hair',creams)
 add('Ornament_Tea','Head',pink,'02 Hair',petals)
 add('Mane_Hair_Curls','Mane',pink,'02 Hair',hair)
 add('Mane_Hair_Silk','Mane',silk,'02 Hair',wave)
 add('Bloom_Lace','Pelvis',gold,'04 Costume',lace)
 const fringe=parts.at(-1)
 for(let j=0;j<fringe.xyz.length/3;j++){
   const y=fringe.xyz[3*j+1],w=Math.min(1,Math.max(0,(.86-y)/.55))
   fringe.joints[4*j+1]=record.Hem;fringe.weights[4*j]=1-w;fringe.weights[4*j+1]=w
 }
 add('Body_Laurel','Ribs',gold,'04 Costume',sprigs)
 const cascade=[]
 for(let j=0;j<3;j++)for(const s of [-1,1]){
   for(let k=0;k<4;k++){
     const a=.415+.327*k
     const path=(u,v)=>{
       const t=(j+v)/3,w=(u-.5)*Math.sin(PI*v)**.71
       const f=a+.556*w+.17*sin(t*6)+.07*j
       const r=.174+.252*t+.032*sin(PI*v)+.008*sin(15*u+j)*sin(PI*v)
       return [s*r*sin(f),.211-.216*j-.322*v+.15*w*w+.016*sin(v*PI)*cos(17*u)+.034*cos(4*f),r*cos(f)*.845-.141*t]
     }
     cascade.push([12,15,path])
   }
 }
 add('Bloom_Flounces','Bloom',silk,'04 Costume',cascade)
 const ruffle=parts.at(-1)
 for(let j=0;j<ruffle.xyz.length/3;j++){
    const w=Math.min(1,Math.max(0,(.416-ruffle.xyz[3*j+1])/.317))
    ruffle.joints[4*j+1]=record.Hem;ruffle.weights[4*j]=1-w;ruffle.weights[4*j+1]=w
 }
 const edges=[]
 for(const [,n,fn] of cascade){
   edges.push(line(t=>fn(.048,t),.0011,27),line(t=>fn(.442,t),.00095,27))
 }
 add('Bloom_Piping','Bloom',pearl,'04 Costume',edges)
 const piping=parts.at(-1)
 for(let j=0;j<piping.xyz.length/3;j++){
    const w=Math.min(1,Math.max(0,(.416-piping.xyz[3*j+1])/.317))
    piping.joints[4*j+1]=record.Hem;piping.weights[4*j]=1-w;piping.weights[4*j+1]=w
 }
 const blossom=[]
 bloom(blossom,grapes,0,.713,.034,.127)
 for(const s of [-1,1]){
   const vine=t=>[s*(.022+.006*cos(12*t))*sin(23*t),-.797+t*1.486,.021*cos(23*t)]
   for(const k of [0,.738]){
     const h=u=>vine(k+.247*u)
     stem.push(line(h,t=>.0095-.0027*t,32))
     ribbon.push(line(t=>{let [x,y,z]=h(t);return [x+.004,y,z+.006]},.0023,29))
     if(k>0)for(let j=0;j<5;j++)feather.push(petal(...h(.23+j*.174),1.57-s*(.68+.24*cos(j*8)),.07,.11))
   }
 }
 for(let j=0;j<30;j++)ribbon.push(line(t=>[0,-.477+.026*j+.002*t,0],role.radius+.0001,1))
 add('Weapon_Corolla','Stem',pink,weapon,blossom)
 add('Weapon_Branches','Stem',wood,weapon,stem)
 add('Weapon_Leaves','Stem',leaf,weapon,feather)
 add('Weapon_Gold','Stem',gold,weapon,[...grapes,...ribbon])
 add('Whip_Handle','Thorn',leaf,weapon,[line(t=>[0,-.104+.324*t,0],role.radius,21)])
 add('Whip_Collar','Thorn',gold,weapon,[-.097,-.076,.116,.143,.207].map(h=>drop(0,h,0,.019,.008)))
 add('Whip_Bud','Thorn',bud,weapon,[drop(0,-.107,0,.019,.018),...Array.from({length:8},(_,k)=>petal(0,.11,0,k*PI/8,.061,.537))])
 for(let k=0;k<2;k++){
   const list=k?Array.from({length:20},(_,j)=>drop(0,0,0,.019-.00035*j,.024,.022-.00043*j)):
     [[12,40,(u,t)=>[.013*cos(u*tau),0,.013*sin(u*tau)]]]
   add(k?'Whip_Knots':'Whip_Vine','Vine0',k?gold:bud,weapon,list)
   const p=parts.at(-1)
   for(let i=0;i<p.xyz.length/3;i++){
     const j=k?1+2*Math.floor(i/121):Math.floor(i/13),a=b['Vine'+j].bind
     const v=V().fromArray(p.xyz,3*i).sub(b.Vine0.bind)
     if(!k)v.multiplyScalar(1-j*.011)
     v.add(a).toArray(p.xyz,3*i)
     p.joints[4*i]=record['Vine'+j]
   }
 }
}
