import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const gold=enamel('Burnished gold',0xe8b367,.62),ruby=enamel('Cinnabar',0xc52730,.29,.207,[.073,.003,.005])
 const jade=enamel('Lagoon',0x2cc4b9,.31,.194,[.038,.24,.188]),silk=enamel('Rose silk',0xbd392e,.096,.366)
 const pearl=enamel('Pearls',0xffedda,.344,.213,[.056,.049,.046])
 const scarlet=enamel('Red scales',0xc34355,.19,.38),frost=enamel('Spindrift',0xfeacaa,.175,.302)
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(/_Grip_(Porcelain|Nails)|Elbow_Porcelain|_(137|142|151|156)$/.test(p.name)){
     p.mat=scarlet
     if(p.name.includes('Nails'))delete p.rgb
   }
   if(/_(104|105)$/.test(p.name))p.mat=jade
   if(/_106$/.test(p.name))p.mat=ruby
   if(/_166$/.test(p.name))p.mat=frost
   if(/_(111|116|134)$/.test(p.name))p.mat=17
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
 const hair=[],wave=[],chains=[],ear=[],earGold=[],wrap=[],drips=[],stem=[],tines=[],beads=[],shell=[],fins=[],rim=[]
 const jewel=(x,y,z,r=.0055)=>drop(x,y,z,r,1.03*r)
 // Bent, tapering coral. Branches split from the live spear fork and the original horn mounts.
 const branch=(p,q,r,phase=0)=>{
   const [x,y,z]=p,[a,b,c]=q
   return line(t=>[x+(a-x)*t+r*.64*sin(PI*t)*sin(phase+8*t),y+(b-y)*t,z+(c-z)*t+.43*r*sin(PI*t)*cos(phase+9*t)],t=>r*(.942-.704*t+.153*sin(phase+t*22)),16)
 }
 for(const s of [-1,1]){
   const sign=s<0?'R':'L'
   // The three webs share the base of her pointed ears.
   for(let j=0;j<3;j++){
     const edge=t=>[s*(.071+(.098-.018*j)*t),.069+(.049-j*.027)*t,.003+t*(.01-.006*j)]
     const low=t=>[s*(.071+(.08-.018*j)*t),.069+(.022-j*.027)*t,.003+t*(.004-.006*j)]
     ear.push([18,9,(t,u)=>{
       const a=edge(t),b=low(t)
       return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-.013*t**4*sin(PI*u),a[2]+(b[2]-a[2])*u+.004*sin(PI*u)]
     }])
     earGold.push(line(edge,.002,21))
   }
   for(let j=0;j<4;j++){
     const x=.089+.024*j,y=.164+.017*j
     const from=[s*x,y,.018-j*.007],tip=[s*(x+.03),y+.072,.014]
     wave.push(branch(from,tip,.0075,j),branch([s*(x+.017),y+.043,.013],[s*(x-.005),y+.069,.019],.0048,j+2))
     chains.push(jewel(s*(x+.019),y+.058,.02,.004))
   }
   for(let j=0;j<11;j++)chains.push(jewel(.101*s,.073-j*.013,.028,.004+.001*cos(j)))
   chains.push(drop(s*.101,-.078,.028,.009,.016))
   for(let j=0;j<3;j++)hair.push(line(t=>[s*(.09+.012*sin(35*t+2.094*j)+.019*t),.149-.37*t,.043+.012*cos(35*t+2.094*j)-.177*t],t=>.008*(1-t**6),57))
   for(let j=0;j<11;j++){
      const a=j*4.0837+.718*s
      hair.push([11,47,(u,v)=>{
       const t=a+v*(8+.878*(j%6))+.785*sin(8*v+3*a),p=sin(PI*v),r=(.003+.017*p**.527)*(1-v**7),k=(.063+.077*sin(a))*p**.57
       return [s*(.039+.046*sin(a)+k*sin(t)+r*cos(tau*u))-.121*v, .156-(.805+.143*cos(a))*v-.068*p*sin(t),
        -.074-.196*v-.053*p-.115*p*cos(t)+r*sin(tau*u)]
      }])
   }
   for(let k=0;k<3;k++)for(let j=0;j<=14;j++){
     const u=j/14,angle=u*1.48
     wrap.push(jewel(s*(.006+.179*sin(angle)),.007+.036*u-.042*k-.062*sin(PI*u),.193*cos(angle)+.012,.0054))
   }
   const p=[.073*s,.041,.032],joint=[.153*s,.11,.028],top=[s*.174,.287,.017]
   tines.push(branch(p,joint,.017),branch(joint,top,.014,4))
   for(const [j,y] of [.117,.153,.211].entries()){
     const a=s*(.151+.018*(y-.1)/.18),b=a+s*(j===1?-.049:.051)
     tines.push(branch([a,y,.025],[b,y+.057,.031],.009,j+3),branch([.44*a+.56*b,y+.031,.029],[b+s*.006,y+.039,.04],.0061,j))
   }
   for(let j=0;j<10;j++){
      beads.push(jewel(.154*s,.115-.012*j,.041,.0049))
      beads.push(jewel(s*(.041+.011*j),.086-.034*sin(PI*j/10),.05,.0045))
   }
   drips.push(drop(.154*s,-.019,.041,.009,.021))
   stem.push(branch([s*.013,-.151,.005],[s*.045,.065,.035],.008),branch([s*.031,-.04,.019],[s*.068,.072,.03],.006))
   for(let i=0;i<6;i++){
     const theta=.202*i
     shell.push(line(t=>[s*(.067+.057*t*sin(theta)),.012+.082*t*cos(theta),.183+.018*sin(t*PI)-.025*t],t=>.0024+.0014*sin(t*PI),20))
   }
 }
 for(let j=0;j<7;j++){
   const a=(j-3)*.319
   const edge=(v,u=0)=>{
     const phi=a+u*.319+.608*sin(v*4.13),r=.265*v*(1-.263*a*a)
     return [.018+r*sin(phi),.119*v+.067*v*cos(phi)+.04*sin(v*4.15),.034+.212*v*cos(phi)+.023*sin(PI*u)*v]
   }
   rim.push(line(v=>edge(v),.002,22))
   fins.push([11,27,(u,v)=>{const p=edge(v,u);p[1]-=.044*v**6*sin(PI*u);return p}])
 }
 const necklet=[]
 for(let j=-10;j<=10;j++){
    const a=j*.132
    necklet.push(jewel(.084*sin(a),-.012-.046*cos(a),.102*cos(a)+.022))
 }
 for(let j=-3;j<=3;j++)necklet.push(line(v=>[j*.009*v,-.02+.037*v,.078+.015*v-.006*(j/3)**2],.0035,12))
 const ribbon=(f,r=.0016,steps=47)=>[8,steps,(u,v)=>{
   const t=V().fromArray(f(Math.min(v+.001,1))).sub(V().fromArray(f(Math.max(v-.001,0)))).normalize()
   const a=V().crossVectors(t,Math.abs(t.y)<.958?V(0,1,0):V(0,0,1)).normalize(),d=V().crossVectors(t,a)
   return V().fromArray(f(v)).addScaledVector(a,r*cos(u*tau)).addScaledVector(d,r*sin(u*tau)).toArray()
 }]
 const loops=[]
 for(const s of [-1,1])for(let k=0;k<3;k++)loops.push(ribbon(u=>[s*(.006+.179*sin(u*1.48)),.007+.036*u-.042*k-.062*sin(PI*u),.193*cos(u*1.48)+.012]))
 add('Skirt_GoldThreads','Skirt',gold,'04 Costume',loops)
 add('Gorget_Cord','Neck',gold,'04 Costume',[ribbon(u=>[.084*sin(3.36*u-1.68),-.012-.046*cos(3.36*u-1.68),.102*cos(3.36*u-1.68)+.022])])
 for(const s of [-1,1]){
    stem.push(line(u=>[s*.154,.115-.134*u,.041],.0014))
    stem.push(ribbon(u=>[s*(.041+.111*u),.086-.034*sin(PI*u),.05]))
 }
 add('Gorget_Pearls','Neck',pearl,'04 Costume',necklet)
 add('Skirt_Garlands','Skirt',pearl,'04 Costume',wrap)
 add('Body_Shell','Ribs',gold,'03 Body',shell)
 add('Ornament_Earfin','Head',frost,'01 Portrait',ear)
 add('Ornament_EarRays','Head',gold,'01 Portrait',earGold)
 add('Ornament_Coral','Head',ruby,'02 Hair',wave)
 add('Ornament_Pearls','Head',pearl,'02 Hair',chains)
 add('Mane_Hair_Spiral','Mane',silk,'02 Hair',hair.map(([u,v,fn])=>[u,v,(x,y)=>{
   const [a,h,k]=fn(x,y)
   return [a,h+b.Head.bind.y-b.Mane.bind.y,k-b.Mane.bind.z]
 }]))
 add('Weapon_Coral','Spearhead',ruby,weapon,tines)
 add('Weapon_Lattice','Spearhead',gold,weapon,stem)
 add('Weapon_Pearls','Spearhead',pearl,weapon,beads)
 add('Weapon_Drops','Spearhead',jade,weapon,drips)
 add('Weapon_Haft','Spear',gold,weapon,Array.from({length:50},(_,j)=>line(t=>[0,-.745+.027*j+.003*t,0],role.radius+.00006,3)))
 add('Tail_Fan','TailFin',frost,'07 Tail',fins)
 add('Tail_Rays','TailFin',gold,'07 Tail',rim)
}
