import {armory} from '../../../../../dist/armory.js'
import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const silver=enamel('Filigree',0xf1c688,.654),violet=enamel('Violet glass',0xc50627,.287,.22,[.11,.002,.009])
 const steel=enamel('Nocturne',0x24554e,.436),lace=enamel('Orchid',0x0f7563,.08,.463)
 const moon=enamel('Chrysoprase',0x72f6dc,.32,.32,[.119,.381,.32])
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(/_(130|135|143|148)$/.test(p.name))p.mat=19
   if(/_(44|45|46|47)$/.test(p.name))p.mat=10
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
 for(const s of [-1,1]){
   const side=s<0?'Right':'Left'
   const streams=Array.from({length:4},(_,i)=>[10,25,(u,v)=>{
     const k=sin(PI*u),w=(.047+.065*sin(PI*v))*(1-v**5),fan=1-(1-v)**6
     return [s*(.013+(.03+.029*sin(9*v)+i*.011)*fan+w*(u-.5)),-(.286+.024*i+.037*sin(i*1.619))*v,
       -.032-.034*i*fan-.186*v-.036*v*sin(11*v+2*u)+.014*k]
   }])
   add(side+'_Veil',side+'Veil',lace,'04 Costume',streams)
 }
 const links=[]
 for(const s of [-1,1])for(let j=0;j<3;j++)links.push(line(t=>[s*(.004+.142*t),-.197-j*.018-.062*sin(t*2.719)+.04*t,.131-.066*t*t+j*.006],.002))
 add('Skirt_Chains','Ribs',silver,'04 Costume',links)
 add('Skirt_Drops','Ribs',violet,'04 Costume',[-1,1].map(s=>drop(s*.03,-.24,.138,.012,.032)))
 const curls=[]
 const circle=(x,y,z,r,w=.002,offset=0,arc=tau)=>[56,7,(u,v)=>{
   const a=offset+u*arc
   return [x+(r+w*cos(tau*v))*cos(a),y+(r+w*cos(tau*v))*sin(a),z+w*sin(tau*v)]
 }]
 for(const s of [-1,1]){
   for(let j=0;j<14;j++){
     const phase=.93*j
     curls.push([12,49,(u,v)=>{
       const t=v*13+phase,a=u*tau,rad=sin(PI*v**.72)**.6
       const k=.004+.011*rad,r=k*(1-v**5)
       return [s*(.052+.0059*j+.038*rad+.043*sin(t)*rad+r*cos(a))+.065*v,.154-(.338+.013*j+.057*sin(phase))*v+.029*cos(t*1.41)*rad,-.065-.236*v+.053*rad*cos(t)-.003*j+r*sin(a)]
     }])
   }
 }
  const ametrine=enamel('Roasted sugar',0x813d22,.18,.376)
 add('Mane_Hair_Spirals','Mane',ametrine,'02 Hair',curls.map(([n,m,f])=>[n,m,(u,v)=>{
   const [x,y,z]=f(u,v)
   return [x,y+b.Head.bind.y-b.Mane.bind.y,z-b.Mane.bind.z]
 }]))
 const metals=[],rubies=[]
 function flower(where,size){
   const [x,y,z]=where
   const rose=[],pollen=[]
   for(let a=0;a<11;a++){
      const t=a*2.4,m=size*(1-.039*a)
      rose.push([11,9,(u,v)=>{
        const r=v**.68*m,A=t+.715*(u-.5)*2
        const curl=.58*sin(PI*u)*v+.31*v*v*cos(3*PI*u)
        return [x+cos(A)*r*(.7+.3*sin(PI*u)),y+sin(A)*r,z+.071*size*a+m*curl]
      }])
   }
   for(let i=0;i<7;i++)pollen.push(drop(x+.147*size*sin(6.28*i/7),y+.147*size*cos(6.28*i/7),z+.76*size,.059*size,.1*size))
   return [rose,pollen]
 }
 for(const [n,where,r,j] of [['Camellia',[-.109,.134,.065],.054,'Head'],['Bud',[-.074,.177,.073],.036,'Head'],['Hip',[-.117,.028,.152],.051,'Skirt'],['Rose',[-.151,.004,.166],.034,'Skirt']]){
    const [petals,seeds]=flower(where,r)
    const group=j==='Head'?'02 Hair':'04 Costume'
    add('Ornament_'+n,j,violet,group,petals)
    add('Ornament_'+n+'_Pollen',j,silver,group,seeds)
 }
 for(const s of [-1,1]){
   metals.push(circle(s*.092,.006,.028,.032,.0032))
   for(let k=-1;k<=1;k++){
      metals.push(drop(s*.096+.019*k,-.031+.004*k*k,.03,.006,.01,.002))
   }
   for(let i=0;i<8;i++){
      const t=i*.19
      rubies.push(drop(.084*sin(s*t),-.008-.051*cos(t),.087*cos(t)+.026,.0058,.0088,.002))
   }
 }
 add('Ornament_Hoop','Head',silver,'02 Hair',metals)
 rubies.push(line(v=>[.084*sin(2.76*(v-.5)),-.008-.051*cos(2.76*(v-.5)),.087*cos(2.76*(v-.5))+.026],.0027,52))
 add('Gorget_Coins','Neck',silver,'04 Costume',rubies)
 const coins=[],belt=[]
 for(let k=0;k<3;k++)for(let j=0;j<21;j++){
    const a=-1.113+j*.111,t=a+.191
    const y=.005-.038*k-.034*sin(t*2.66)
    coins.push(drop(.193*sin(a),y,.183*cos(a),.009,.0095,.0032))
 }
 for(let j=0;j<2;j++)belt.push([52,9,(u,v)=>{
    const a=u*tau
    return [(.18+.002*v)*sin(a),.024-.028*j-.034*v-.044*sin(a)+.007*cos(a*6),.161*cos(a)]
 }])
 add('Skirt_Talismans','Skirt',silver,'04 Costume',coins)
 add('Skirt_Belt','Skirt',violet,'04 Costume',belt)
 // Reuse both meshes from the actual specialisation. Keep the stems coaxial with the folded fingers.
 const main=new T.Group(),other=new T.Group(),stage=new T.Group(),mat=[silver,steel,silver,moon]
 const base=mat.map(()=>new T.MeshStandardMaterial())
 const [gold,wrap,blade,fire]=base
 armory(main,other,stage,{gold,wrap,steel:blade,fire}).select('daggers',0xffad44)
 for(const [i,n] of ['Right','Left'].entries()){
   const w=n+'Dagger',s=i?1:-1,h=b[w].bind
   const grip=n+'Ring'
   // The tangent of the ring runs through the gold grip.
   add('Weapon_'+n+'Handle',grip,steel,weapon,[[20,16,(u,v)=>[role.radius*sin(tau*u),.113*(v-.5),role.radius*cos(tau*u)]]])
   add('Weapon_'+n+'Rim',grip,silver,weapon,[circle(s*.156,0,.001,.156,.005),circle(s*.156,0,-.001,.147,.0035)])
   const gems=[]
   for(let i=0;i<13;i++){
      const a=(i-6)*.409
      gems.push(drop(s*(.156+.15*cos(a)),.15*sin(a),.008,.0045,.009,.006))
   }
   add('Weapon_'+n+'Stones',grip,violet,weapon,gems)
   const [bloom,stamen]=flower([s*.023,-.03,.058],.023,'')
   add('Ornament_'+n+'Ankle',n+'Foot',violet,'06 Boots',bloom)
   add('Ornament_'+n+'Bells',n+'Foot',silver,'06 Boots',stamen)
   for(const [j,o] of (i?other:main).children[0].children.entries()){
     const g=o.geometry.clone().scale(.01,.01,.01).translate(h.x,h.y,h.z+.0127)
     const xyz=g.attributes.position.array,tri=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:xyz.length/3},(_,k)=>k)
     // Shorten the trailing pommel and turn the flared quillons inward for the dance grip.
     for(let k=0;k<xyz.length;k+=3){
       const z=xyz[k+2]-h.z
       if(z<-.053)xyz[k+2]=h.z-.053+(z+.053)*.223
       if(z<.2&&j===1)xyz[k+1]=h.y+.343*(xyz[k+1]-h.y)
       if(z<0&&j===5)xyz[k+1]=h.y+.51*(xyz[k+1]-h.y)
     }
     if(o.material===wrap)for(let k=0;k<xyz.length;k+=3){
       xyz[k]=h.x+(xyz[k]-h.x)*role.radius/.0116
       xyz[k+1]=h.y+(xyz[k+1]-h.y)*role.radius/.0116
     }
     const tag=mat[base.indexOf(o.material)]??(o.material.isMeshBasicMaterial?moon:violet)
     const weights=new Float32Array(xyz.length/3*4),joints=new Uint16Array(weights.length)
     for(let k=0;k<weights.length;k+=4){weights[k]=1;joints[k]=record[w]}
     parts.push({name:w+'_'+j,group:'08 '+role.auxName,mat:tag,xyz,tri,weights,joints,shapes:{}})
   }
 }
}
