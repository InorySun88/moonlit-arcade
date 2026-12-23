import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const silver=enamel('Moonsteel',0xcbcbe1,.68),ruby=enamel('Garnet',0x9b0b36,.36,.18,[.075,0,.004])
 const spirit=enamel('Ice',0x86ceff,.38,.16,[.123,.292,.532]),steel=enamel('Eclipse',0x352f48,.71,.36)
 const sword='08 '+role.weapon
 for(const p of parts){
   if(/Elbow_Porcelain|Knee_Porcelain/.test(p.name))p.mat=steel
   if(p.name==='Weapon_Silk_084')p.mat=spirit
   if(p.name==='Weapon_Ivory_083')p.mat=silver
   if(p.name==='Weapon_Ice_086')p.mat=ruby
   if(p.name.includes('_Grip_')&&p.name.includes('Porcelain'))p.mat=steel
   if(p.name.includes('_Grip_')&&p.name.includes('Nails')){p.mat=silver;delete p.rgb}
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
 const rose=(x,y,z,r)=>Array.from({length:21},(_,j)=>[9,9,(u,v)=>{
    const a=j*2.4+.73*(2*u-1),h=.105+(j/21)**.78,k=h*(.347+.789*v)*r
    return [x+k*sin(a),y+k*cos(a),z+r*(.42*(1-h)+.368*sin(v*2.32)+.18*v*sin(u*PI))]
 }])
 const ash=enamel('Pewter undercut',0x77748d,.04,.51),silk=enamel('Satin silver',0x9892a8,.063,.523)
 const locks=[]
 for(const s of [-1,1])for(let j=0;j<16;j++){
   const arc=1.066+j*.16
   locks.push([10,29,(u,v)=>{
     const w=(u-.5)*.396*(.67+.33*sin(PI*v))*(1-v**6)
     const a=arc+w-.153*v+.116*sin(6.6*v+.48*j)+s*.203*v*v
     const flare=sin(PI*v*.74)**.79
     const r=.004+flare*(.097+.004*sin(j*13.477)+.004*sin(PI*u)+.0015*sin(PI*5*u))+.033*v**4+.013*sin(10.8*v-.724*j)*v**3
     const h=.222-.204*(1-.087*sin(2.37*j))*(1-cos(v*1.95))*.727
     return [s*r*sin(a)+.011*(1-v)-.017*v*v,h-.011*v*v*sin(1.72*j)-.014*v**5*(1-u),r*1.139*cos(a)-.012-.011*v]
   }])
 }
 add('Bob_Hair_Locks','Head',silk,'02 Hair',locks)
 add('Bob_Hair_Lining','Head',ash,'02 Hair',[[60,36,(u,v)=>{
    const a=u*tau,arc=v*(1.35+.812*(1-cos(a)))
    return [.0818*sin(a)*sin(arc),.11+.11*cos(arc),-.012+.104*cos(a)*sin(arc)]
 }]])
 const wings=[],filigree=[]
 for(const s of [-1,1]){
   for(let i=0;i<5;i++)wings.push([9,23,(u,v)=>{
     const p=sin(v*PI)**.619,c=.155+.157*v-i*.011*v,h=.125+.028*sin(v*4.25)+i*.006-.119*v+.039*i*v
     return [s*(c+.022*(u-.5)*p),h+.035*(u-.5)*p,-.016+.098*p+.013*sin(PI*u)*p-.031*v]
   }])
   filigree.push(...rose(s*.157,.103,.082,.031))
   add('Gem_'+(s<0?'R':'L'),'Ribs',ruby,'03 Body',[drop(s*.157,.104,.102,.009,.012)])
 }
 add('Gorget_Wings','Ribs',silver,'03 Body',wings)
 add('Gorget_Roses','Ribs',silver,'03 Body',filigree)
 add('Gorget_Cameo','Ribs',silver,'03 Body',[[9,40,(u,v)=>[.016*cos(tau*v)+.004*sin(tau*u),.173+.024*sin(tau*v),.102+.003*cos(tau*u)]],
   ...[-1,1].map(s=>line(t=>[s*.072*t,.176+.019*t-.042*t*t,.102-.057*t],.0042))])
 add('Gorget_Pendant','Ribs',ruby,'03 Body',[drop(0,.172,.105,.014,.022,.009)])
 add('Weapon_Fuller','Blade',spirit,sword,[-1,1].map(s=>[4,60,(u,v)=>[s*.038*(1-v**2.248)*(.57+.43*u),.197+v*1.017,(.002+.007*(1-u))*(1-v**2)]]))
 add('Weapon_Runes','Blade',silver,sword,[-1,1].flatMap(s=>[line(t=>[s*.027*(1-t*t)*sin(t*16),.194+.731*t,.024-.011*t],t=>.0019*(1-.73*t)),...rose(s*.085,.222,.01,.022)]))
 add('Weapon_Edge','Blade',silver,sword,[-1,1].map(s=>[7,64,(u,v)=>[s*(.037+.009*u)*(1-v**2.248),.197+1.018*v,.002*sin(u*PI)*sin(v*PI)]]))
 add('Weapon_Hilt','Blade',steel,sword,Array.from({length:15},(_,j)=>line(t=>[0,-.123+j*.019+.008*t,0],t=>.0154+.0012*sin(PI*t),4)))
}
