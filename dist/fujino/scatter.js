import * as T from '../vendor/three.js'
import {V,fade,tau,random,lerp,clamp} from '../geometry.js'
const {sin,cos,max,abs,pow,sqrt}=Math
const gold=0xffbb3b,cream=0xffeb9a,pink=0xff98e4,lilac=0xb576ff
const add={side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}
function petal(){
 const v=[0,-.59,0,-.26,-.16,.04,-.29,.23,.13,-.15,.46,.16,.02,.36,.13,.14,.44,.13,.28,.22,.11,.24,-.10,.05,0,.05,-.12]
 const c=[],ix=[]
 for(let k=0;k<9;k++){
  const t=(v[3*k+1]+.7)/1.15
  c.push(.38+.62*t,.19+.6*t,.47+.52*t)
  if(k<8)ix.push(k,(k+1)%8,8)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
export function scatter(root,hits,points,sample){
 const rng=random(9783),origin=V(),dummy=new T.Object3D(),up=V(0,1,0)
 const layers=[[],[],[]]
 // Every spark has a deterministic flight so seek, slow motion and normal play match.
 function birth(type,f,life,p,v,scale,c,gravity=0){
  layers[type].push({f,life,p:p.clone(),v:v.clone(),scale,c:new T.Color(c),gravity,spin:rng()*tau})
 }
 const colors=[gold,cream,gold,0xff973c,lilac]
 const temp=V(),golden=()=>colors[Math.floor(rng()*colors.length)]
 function bloom(f,p,n,r=1){
  for(let j=0;j<n;j++){
   const a=rng()*tau,k=(.25+rng())*r,dy=(rng()-.3)*.33
   const v=V(cos(a)*.21,dy,sin(a)*.21).multiplyScalar(k)
   const dist=lerp(.013,.054,rng())*r
   birth(1,f+rng()*.9-.6,4+rng()*11,p,v,dist,golden(),.016)
   if(j%3===0)birth(2,f+rng()*1.6,12+rng()*15,p,v.multiplyScalar(.59),dist*1.83,j%2?gold:lilac,.011)
  }
 }
 for(const [i,f] of hits.entries()){
  const p=V().fromArray(points[i])
  bloom(f,p,i===7?148:i===6?21:46,i===7?1.67:i>4?1.05:.89)
  if([0,1,3,4,6,7].includes(i)){
   const q=p.clone();q.y=i===6?p.y-.12:.046
   const count=i===7?61:25
   for(let j=0;j<count;j++){
    const a=rng()*tau,r=.035+rng()*.092
    birth(0,f+(i===1||i===3?2:.1)+2.8*rng(),18+rng()*27,q,V(r*cos(a),.09+rng()*.154,r*sin(a)),.044+.081*rng(),j%2?lilac:pink,.011)
   }
  }
 }
 for(let i=0;i<116;i++){
  const f=48+i*.356,p=sample(f,1.349)
  if(p.y>.065)continue
  birth(1,f,5+rng()*6,p,V((rng()-.5)*.12,rng()*.12+.04,-.044-rng()*.14),.019+.028*rng(),golden(),.021)
  if(i%3===0)birth(2,f,11+rng()*10,p,V((rng()-.5)*.08,rng()*.12,-.11*rng()),.032+rng()*.061,lilac,.017)
 }
 for(const f0 of hits){
  for(let j=0;j<57;j++){
   const f=max(0,f0-3.8+rng()*5.7)
   const p=sample(f,.81+rng()*.57)
   const vel=sample(f+.15,1.3).sub(p).normalize().multiplyScalar(rng()*.13)
   vel.y+=.02+rng()*.093
   if(j%4===0)birth(0,f,14+rng()*18,p,vel,.04+.053*rng(),j%3?lilac:pink,.009)
   else birth(1,f,6+rng()*11,p,vel,.01+.03*rng(),j%2?cream:gold,.004)
  }
 }
 for(let k=0;k<185;k++){
  const f=rng()*64+249,a=rng()*tau,r=1.03+.78*rng()
  const p=V(-1.22+r*cos(a),.01+rng()*.45,22.12+r*sin(a))
  const v=V(-.031*cos(a)+.042*sin(a),.054+rng()*.057,-.025*sin(a)-.043*cos(a))
  if(k%3===0)birth(0,f,23+rng()*18,p,v,.04+.056*rng(),k%2?pink:lilac,.0019)
  else birth(1,f,12+rng()*17,p,v,.012+rng()*.013,golden(),.0003)
 }
 for(let i=0;i<161;i++){
  const f=i<106?rng()*91-34:rng()*51+347
  const p=V((rng()-.5)*4,1.6+rng()*1.9,rng()*3-1.6+(f>=338?27.78:0))
  birth(0,f,39+rng()*38,p,V(.027+rng()*.03,-.034-rng()*.03,(rng()-.5)*.02),.037+.063*rng(),i%4?lilac:pink,.00036)
 }
 for(let i=0;i<80;i++){
  const f=52+rng()*38
  const p=sample(f,.37+rng()*.94)
  birth(i%2,f,6+rng()*13,p,V((rng()-.5)*.067,.05+rng()*.075,-.04-.12*rng()),i%2?.019:.074,i%2?gold:lilac,.006)
 }
 const meshes=layers.map((data,k)=>{
  const g=k===0?petal():new T.OctahedronGeometry(1,0)
  const m=k===0?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.91,depthWrite:false}):new T.MeshBasicMaterial({...add,opacity:k===1?.91:.59})
  const cloud=new T.InstancedMesh(g,m,data.length)
  root.add(cloud);cloud.frustumCulled=false;cloud.renderOrder=[8,10,9][k]
  return cloud
 })
 return f=>{
  layers.forEach((data,k)=>{
   const cloud=meshes[k]
   let i=0
   for(const {f:t,life,p,v,scale,c,gravity,spin} of data){
    const age=f-t
    if(age<0||age>=life||f>384)continue
    const u=age/life
    const s=scale*fade(u,1,.38)*fade(f,384,371)*(k===1?1:fade(u,0,.13))
    dummy.position.copy(p).addScaledVector(v,age)
    dummy.position.y-=.5*gravity*age*age
    if(dummy.position.y<.003)continue
    if(k===1){
     temp.copy(v);temp.y-=gravity*age
     dummy.quaternion.setFromUnitVectors(up,temp.normalize())
     dummy.scale.set(.16*s,(1.+3.68*(1.-u))*s,.15*s)
    }else{
     dummy.rotation.set(spin+age*.135,age*.257+spin*.3,spin-age*.121)
     if(k===0){
      dummy.position.x+=.12*sin(spin+age*.221)
      dummy.position.z+=.073*cos(spin+age*.24)
      dummy.scale.setScalar(s)
     }else dummy.scale.set(.39*s,s,.28*s)
    }
    dummy.updateMatrix()
    cloud.setMatrixAt(i,dummy.matrix);cloud.setColorAt(i,c);i++
   }
   cloud.count=i;cloud.instanceMatrix.needsUpdate=true
   if(cloud.instanceColor)cloud.instanceColor.needsUpdate=true
  })
 }
}
