import {armory} from '../../../../../dist/armory.js'
import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const silver=enamel('Filigree',0xd4cde5,.654),violet=enamel('Violet glass',0xb783ed,.257,.19,[.148,.016,.255])
 const steel=enamel('Nocturne',0x392745,.436),lace=enamel('Orchid',0x72388b,.08,.463)
 const moon=enamel('Snowglass',0xe4ccff,.27,.202,[.38,.22,.731]),gauntlet=enamel('Silk gloves',0x2b1f35,.124,.39)
 const staffGroup='08 '+role.weapon
 for(const p of parts){
   if(p.name.includes('_Grip_')&&p.name.includes('Nails')){p.mat=gauntlet;delete p.rgb}
   if(/(Hand_Grip_|Elbow_)Porcelain/.test(p.name))p.mat=gauntlet
   if(/Weapon_Gilt/.test(p.name))p.mat=silver
   if(/Weapon_Amethyst/.test(p.name))p.mat=violet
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
 add('Ornament_Topknot','Head',steel,'02 Hair',[drop(0,.198,-.088,.062,.047,.066)])
 add('Ornament_Pins','Head',silver,'02 Hair',[-1,1].map(s=>line(t=>[s*(.015+.05*sin(t*PI)),.177+.077*t,-.087-.026*t],.004)))
 add('Face_Neck','Head',parts.find(p=>p.name.startsWith('Body_Porcelain')).mat,'01 Portrait',[[36,17,(u,v)=>{
    const r=.036+.013*sin(PI*v)+.012*(1-v)**3-.018*v**6
    return [r*sin(tau*u),-.153+.238*v,r*cos(tau*u)-.011-.009*sin(PI*v)]
 }]])
 const neck=parts.at(-1)
 for(let j=0;j<neck.xyz.length/3;j++){
   const w=Math.min(1,Math.max(0,(1.562-neck.xyz[j*3+1])/.107))
   neck.joints[4*j+1]=record.Ribs;neck.weights[4*j]=1-w;neck.weights[4*j+1]=w
 }
 const ice=[]
 for(let i=0;i<11;i++){
   const a=i*.53-2.65,f=.114+.026*cos(3*a)
   ice.push([7,17,(u,v)=>{
      const w=.008*(1-v)+.001
      const r=.098+.021*sin(PI*v)+w*sin(tau*u)
      return [r*sin(a),.166+f*v,r*cos(a)-.011+w*cos(tau*u)]
   }])
 }
 add('Ornament_Icicles','Head',silver,'02 Hair',ice)
 add('Ornament_Crown','Head',violet,'02 Hair',Array.from({length:11},(_,i)=>{
   const a=i*.53-2.65,r=.102
   return drop(r*sin(a),.267+.026*cos(3*a),r*cos(a)-.011,.0053,.013)
 }))
 const lacework=[],stones=[],edges=[]
 for(const s of [-1,1]){
   for(let j=0;j<=4;j++){
     const arc=.056+j*.018
     const fn=t=>[s*(.006+(arc-.047*sin(PI*t*2))*t),.58+.349*t-j*.019,.022*cos(4*t+j*.89)]
     lacework.push(line(fn,t=>.0068+.006*sin(t*PI)))
     stones.push(drop(...fn(1),.011,.046,.007))
     edges.push(line(t=>[s*.018,t*1.518-.804,.0013],.0013))
   }
   for(let j=0;j<3;j++){
     const h=.619+j*.071,x=.141-j*.014
     lacework.push(line(t=>[s*(x+.009*sin(PI*t)),h-.113*t,.0007],.00175))
     stones.push(drop(s*x,h-.12,0,.0067,.023))
   }
   const side=s<0?'Right':'Left'
   const streams=Array.from({length:4},(_,i)=>[10,25,(u,v)=>{
     const k=sin(PI*u),w=(.047+.065*sin(PI*v))*(1-v**5),fan=1-(1-v)**6
     return [s*(.013+(.03+.029*sin(9*v)+i*.011)*fan+w*(u-.5)),-(.286+.024*i+.037*sin(i*1.619))*v,
       -.032-.034*i*fan-.186*v-.036*v*sin(11*v+2*u)+.014*k]
   }])
   add(side+'_Veil',side+'Veil',lace,'04 Costume',streams)
 }
 add('Weapon_Spires','Staff',silver,staffGroup,lacework)
 add('Weapon_Lights','Staff',violet,staffGroup,stones.concat([drop(0,.93,0,.018,.076),drop(0,.76,.082,.016,.034)]))
 add('Weapon_Inlay','Staff',silver,staffGroup,edges)
 const links=[]
 for(const s of [-1,1])for(let j=0;j<3;j++)links.push(line(t=>[s*(.004+.142*t),-.197-j*.018-.062*sin(t*2.719)+.04*t,.131-.066*t*t+j*.006],.002))
 add('Skirt_Chains','Ribs',silver,'04 Costume',links)
 add('Skirt_Drops','Ribs',violet,'04 Costume',[-1,1].map(s=>drop(s*.03,-.24,.138,.012,.032)))
 // The form's actual hammer uses the merged weapon mesh and contact radius.
 const main=new T.Group(),other=new T.Group(),stage=new T.Group()
 const tag=[silver,steel,silver,moon]
 const mats=tag.map(()=>new T.MeshStandardMaterial())
 const [gold,wrap,metal,fire]=mats
 armory(main,other,stage,{gold,wrap,steel:metal,fire}).select(role.family,0xb88eea)
 const h=b.Bell.bind
 for(const [i,o] of main.children[0].children.entries()){
   const g=o.geometry.clone().rotateX(-PI/2).scale(.01,.01,.01).translate(h.x,h.y+.105,h.z)
   const xyz=g.attributes.position.array,tri=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:xyz.length/3},(_,j)=>j)
   for(let j=1;j<xyz.length;j+=3){
     const x=xyz[j]-h.y
     if(x>.194)xyz[j]-=.163*Math.min(1,(x-.194)/.465)
     if(x<-.147){
        xyz[j]=h.y-.147+.177*(x+.147)
        if(i===1){
          xyz[j-1]=h.x+(xyz[j-1]-h.x)*.775
          xyz[j+1]=h.z+(xyz[j+1]-h.z)*.775
        }
     }
   }
   const mat=tag[mats.indexOf(o.material)]??(o.material.isMeshBasicMaterial?moon:o.material.emissive?.r?violet:steel)
   const weights=new Float32Array(xyz.length/3*4),joints=new Uint16Array(weights.length)
   for(let j=0;j<weights.length;j+=4){weights[j]=1;joints[j]=record.Bell}
   parts.push({name:'Bell_'+i,group:'08 '+role.auxName,mat,xyz,tri,weights,joints,shapes:{}})
 }
}
