// In bind metres. Positive X is the actor's left. Shape adjustments apply to every expression.
import {fade,clamp} from '../../../../../dist/geometry.js'
import * as T from '../../../../../dist/vendor/three.js'
import {V,Q} from './source.mjs'
const {abs,sin,cos,exp,max,min,PI}=Math
const bell=(x,w)=>exp(-((x/w)**2))
export function portrait(x,y,z){
 const h=(y-1.541)*100,a=abs(x)*100,f=fade(z,-.012,.046),back=fade(-z,.012,.094)
 // Fine lower cheeks, narrower and more level eyes, a projecting lip and a continuous occiput.
 const cheek=bell(h-4.4,2.47),seat=bell(h-7.98,1.8)
 const dx=x*(.047*cheek-.015*seat+.015*bell(h-14,4.5))
 const dy=f*(.00137*(a-3)*seat+.00138*cheek*bell(a-4.92,2.01)-.0028*bell(h-.42,1.12))
   +.00164*bell(h-21,3.5)-.023*bell(h-7.08,4.36)*fade(-z,-.021,.062)
 const dz=f*(.0027*bell(h-2.81,.66)*bell(a,1.55)+.0018*bell(h-.65,.68)*bell(a,2.43)
   -.00185*seat*bell(a-3.32,2.05)+.00231*cheek*bell(a-4.1,1.94)+.00141*bell(h-4.48,.97)*bell(a,.84))
   -back*(.00562*bell(h-11.61,5.42)+.0045*bell(h-5.1,2.64))
 const dome=fade(y,1.717,1.755),r2=x*x+(z+.009)**2
 const top=1.756-.72*r2/.103
 return [x+dx,(1-dome)*(y+dy)+dome*top,z+dz+.014*back*bell(h-6.98,2.66)]
}
export function faceKeys(g,xyz,uv){
 const side=127,verts=xyz.length/3,raw=g.attributes.uv.array
 const keys={Blink_R:new Float32Array(xyz.length),Blink_L:new Float32Array(xyz.length),Smile:new Float32Array(xyz.length),Focus:new Float32Array(xyz.length)}
 const row=i=>(1-raw[2*i+1])*1254
 for(let i=0;i<verts;i++){
   const col=i%side,h=Math.floor(i/side),u=raw[i*2],y=row(i),dx=abs(u*1254-627)
   uv[2*i]=col/126;uv[2*i+1]=1-h/133
   if(xyz[i*3+2]<.004)continue
   const lip=fade(dx,13,67)*fade(dx,131,94)*bell(y-1002,43)
   keys.Smile[i*3+1]=.00117*lip
   keys.Focus[i*3+1]=-.00163*lip-.00257*fade(dx,286,122)*bell(y-448,41)
   if(dx<75||dx>442||y<431||y>816)continue
   const t=clamp((dx-108)/283),s=sin(PI*t)
   const top=633-57*t-46*s,bot=635-32*t+41*s
   const delta=bot-1.7-y
   const target=y+delta*fade(y,445,top)*fade(y,bot+14,bot-3)*fade(dx,76,122)*fade(dx,432,367)
   if(abs(target-y)<.001)continue
   let k=h
   while(k>0&&target>row(col+k*side))k--
   while(k<132&&target<row(col+(k+1)*side))k++
   const a=k*side+col,b=a+side,blend=clamp((row(a)-target)/(row(a)-row(b)))
   const out=u<.5?keys.Blink_R:keys.Blink_L
   for(let j=0;j<3;j++)out[i*3+j]=(1-blend)*xyz[a*3+j]+blend*xyz[b*3+j]-xyz[i*3+j]
 }
 return keys
}
export function shape(n,x,y,z,bind,slot,kind){
 if(kind==='Ear'&&n==='Head'){
   const seat=fade(z,-.022,.007),lobe=fade(y,1.607,1.583)
   return [Math.sign(x)*(abs(x)-.0052-.0079*seat-.0068*lobe),y+.002,z+.0024]
 }
 if(n==='Head'&&slot!=='Hair')return portrait(x,y,z)
 if(slot==='Hair'){
   const long=fade(y,1.52,.671),fall=fade(y,1.7,1.24)
   const fallBack=n==='Fringe'&&x>0?.208*fade(y,1.561,1.436):0
   return [x*(1-.46*long)+.059*long,y+.241*long,z-.046*fall-.004*fade(-z,.05,.114)-fallBack]
 }
 if(n.endsWith('Ear')){
   const low=fade(y,1.793,1.716)
   return [x*(1-.209*low),y-.034*low-.022*fade(y,1.716,1.85),z+.008*fade(y,1.729,1.85)]
 }
 if(n==='Ribs'&&y>1.52&&abs(x)<.07){
   const k=fade(y,1.52,1.564)
   return [x*(1+.081*k),y+.047*k,z-.013*k]
 }
 if(n.endsWith('Foot')&&y<-.02099)return [x,max(-.021,y),z]
 if(slot==='Silk'){
   const h=fade(y,1.341,.702),stream=fade(-z,.062,.28)*fade(y,1.113,1.259)
   return [x*(1-.169*h-.22*stream),y-.039*h-.211*stream,z*(1-.39*h)-.057*fade(y,1.299,1.118)]
 }
 if(n==='RightHand'&&kind==='Nails'){
   return [x-.0034*fade(y,.857,.816),y+.0018*fade(y,.835,.805),z]
 }
 return [x,y,z]
}

// Retain the twelve sweeps on each plume. Parallel transport keeps the eleven
// flyaways attached when the outer silhouette is re-combed.
const crest=[
 [[-.25,.724,-.436],[-.574,.553,-.49],[-.704,.428,-.673],[-.562,.319,-.674],[-.445,.346,-.651]],
 [[-.36,.802,-.566],[-.717,.659,-.628],[-.865,.72,-.493],[-.88,.894,-.364]],
 [[-.344,.901,-.491],[-.683,.972,-.571],[-.807,1.144,-.488],[-.74,1.318,-.391]],
 [[-.324,1.091,-.539],[-.519,1.39,-.557],[-.399,1.61,-.462],[-.481,1.696,-.413],[-.608,1.644,-.401]],
 [[-.101,1.071,-.648],[-.25,1.292,-.744],[-.197,1.476,-.742],[-.139,1.61,-.677],[-.272,1.605,-.63]],
 [[.085,1.111,-.818],[.151,1.471,-.85],[.196,1.647,-.731],[.355,1.748,-.585],[.467,1.724,-.455]],
 [[.323,1.174,-.566],[.534,1.446,-.496],[.667,1.517,-.477],[.802,1.499,-.429],[.865,1.353,-.339]],
 [[.356,.977,-.731],[.597,1.166,-.643],[.75,1.194,-.513],[.87,1.142,-.433],[.908,1.016,-.364]],
 [[.307,.787,-.537],[.625,.715,-.553],[.801,.576,-.464],[.83,.431,-.431],[.697,.275,-.328]]
]
export function plume(n,bind){
 return new T.CatmullRomCurve3([bind.clone(),...crest[Number(n.slice(5))+4].map(p=>V(...p))])
}
export function comb(n,bind,a){
 const path=plume(n,bind),frames=path.computeFrenetFrames(378,false)
 const out=new Float32Array(a.count*3),vs=new Float32Array(a.count)
 let j=0
 for(let l=-1;l<11;l++){
   const core=l<0,end=core?1:.911+.081*cos(3.192*l),num=core?63:36,cols=core?24:8
   for(let r=0;r<=num;r++){
     const t=r/num,u=end*t,h=Math.round(u*378),v=sin(PI*u)
     const p=path.getPointAt(u),nn=frames.normals[h],bb=frames.binormals[h]
     const w=.139*v**.711*(.511+1.172*u)
     if(!core){
       const a=2.4*l+2.078*u+1.83*sin(u*3.37)
       const feathery=.024*t**6
       p.addScaledVector(nn,(w*1.02+feathery)*cos(a)).addScaledVector(bb,(w*.846+feathery)*sin(a))
     }
     const radius=core?w+.00031:(.014+.016*sin(2.4*l)**2)*sin(PI*t)**.671+.00022
     for(let k=0;k<cols;k++,j++){
       const a=k*2*PI/(cols-1)
       p.clone().addScaledVector(nn,-radius*cos(a)).addScaledVector(bb,.838*radius*sin(a)).toArray(out,3*j)
       vs[j]=u
     }
   }
 }
 if(j!==a.count)throw Error('plume layout '+n)
 return {out,vs}
}
// The old silk used a high cut on one side. Redrape both panels on the original
// topology, and move the edging and gems using exactly the same panel coordinates.
export function train(n,p,a,j){
 const s=n.startsWith('Right')||n==='Trim_36'?-1:1
 function surface(u,v){
   const g=fade(v,0,.26),f=sin(v*PI),h=.071*sin(u*6*PI+.64)
   const edge=.628+.366*g+.693*v**1.6+.152*f*cos(v*15+s)
   const t=edge+(PI-edge+.039)*u
   const ripple=sin(32*u+.54*cos(v*5))+sin(14*u+1.28*v+.547)
   const r=.154+.047*g+.274*v**1.29+.313*v**8+(.037*ripple+h*.29)*v+.057*f*sin(5*PI*v+.56*s)*(1-u)**2
   const y=1.054-v*(1.02-.024*sin(4*PI*u+.51*s))+.027*sin(PI*v*1.87)*ripple*v
   return V(s*r*sin(t),y,.819*r*cos(t)-.104*v*v-.064*sin(PI*u)*v+.065*v*sin(PI*v*1.56+t*3))
 }
 const count=a.position.count
 if(n==='Trim_36'||n==='Trim_39'){
   function trim(u,v){
     const w=sin(PI*u),k=.024+.169*u+.023*v,t=.018+(.691+.044*s)*v*(.806+.194*w)
     const p=surface(k,t)
     p.x+=s*(.009+.012*w+.026*t);p.z+=.012+.021*w+.019*t-.051*fade(v,.52,.15)
     return p
   }
   if(count===594)return trim((j%27)/26,Math.floor(j/27)/21)
   const pin=count===24,off=pin?0:j-j%7,len=pin?24:6,c=V()
   for(let i=0;i<len;i++)c.add(V().fromBufferAttribute(a.position,off+i))
   c.multiplyScalar(1/len).add(V(0,1.054,0))
   const q=a.uv.getX(j)
   return p.sub(c).add(pin?trim(.5,.949):j<462?trim(q,j<231?.894:1):trim(j<686?0:1,q))
 }
 if(count===3563&&j<2688)return surface((j%84)/83,Math.floor(j/84)/31)
 const jewel=count===120,edge=count===1169&&j>=875
 const off=jewel?Math.floor(j/24)*24:j-j%7
 const c=V(),len=jewel?24:6
 for(let i=0;i<len;i++)c.add(V().fromBufferAttribute(a.position,off+i))
 c.multiplyScalar(1/len).add(V(0,1.054,0))
 const t=a.uv.getX(j)
 const center=jewel?surface((off/24+.5)*.19,.909):edge?surface(0,t):surface(t,count===3563?.945:.995)
 return p.sub(c).add(center)
}
