import {role} from './role.mjs'
// In bind metres. Positive X is the actor's left. Shape adjustments apply to every expression.
import {fade,clamp} from '../../../../../dist/geometry.js'
import * as T from '../../../../../dist/vendor/three.js'
import {V,Q} from './source.mjs'
const {abs,sin,cos,exp,max,min,PI}=Math
const bell=(x,w)=>exp(-((x/w)**2))
export function portrait(x,y,z){
 const h=(y-1.541)*100,a=abs(x)*100,f=fade(z,-.012,.046),back=fade(-z,.012,.094)
 // Broader cheeks, relaxed outer eyes, a projecting lip and a continuous occiput.
 const cheek=bell(h-4.4,2.47),seat=bell(h-7.98,1.8)
 const dx=x*(.119*cheek+.055*seat+.013*bell(h-14,4.5)+.074*bell(h-1,1.7))
 const dy=f*(-.00158*(a-3)*seat+.00087*cheek*bell(a-4.92,2.01)-.00491*bell(h-.42,1.12)+.00223*bell(h-2.62,.85)*fade(a,.56,2.52))
   +.00164*bell(h-21,3.5)-.023*bell(h-7.08,4.36)*fade(-z,-.021,.062)
 const dz=f*(.00637*bell(h-2.81,.82)*bell(a,2.19)+.0023*bell(h-.65,.68)*bell(a,2.43)
   -.00283*seat*bell(a-3.32,2.05)+.00231*cheek*bell(a-4.1,1.94)+.00141*bell(h-4.48,.97)*bell(a,.84))
   -back*(.0092*bell(h-11.61,5.42)+.0045*bell(h-5.1,2.64))
 const dome=fade(y,1.706,1.782),r2=x*x+(z+.009)**2
 const top=1.751-.467*r2/.103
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

export function shape(n,x,y,z,bind,slot,kind,i,root){
 const s=root??(x<0?-1:1)
 if(n==='Head'&&kind==='Ear')return [x*1.09,y+.002,z+.003]
 if(n==='Head'&&slot==='Face'&&i<=98)return portrait(x,y,z)
 if(slot==='Hair'){
   const k=fade(y,1.711,1.377)
   if(n==='Mane'){
     const t=fade(y,1.69,.772),a=36*y+16*x
     return [x*(1+.104*k)+.026*t*sin(a)+.084*t,y-.058*t+.029*t*sin(24*x),z-.139*k+.024*k*cos(a)]
   }
   if(n==='Fringe'){
     const t=fade(y,1.584,1.22)
     return [x*(1+.25*k)+.043*t*sin(y*33+7*x),y+.074*t*sin(x*31),z+.038*sin(23*y)*t-.116*t]
   }
   return [x+.017*k,y-.008*k,z+.005*k]
 }
 if(n==='Ribs'&&y>1.036&&y<1.43)return [x*(1-.058*bell(y-1.159,.131)),y,z*(1-.066*bell(y-1.26,.123))]
 if(slot==='Leg'){
   const k=fade(y,.203,.043),z0=z-s*.068
   const u=fade(y,1.01,.42)
   const axis=.085+.082*u+.035*sin(5*u)
   return [s*(.088+.028*u+(s*x-axis)*(.803-.439*k)),max(.003,(y-.006)*1.008),z0*(.94-.533*k)+.038*k]
 }
 if(n==='Bloom'){
   const k=fade(y,.994,.056),t=fade(z,.04,.205)
   return [x*(.919+.197*k)+s*.034*t,y+.024*k+.012*k*sin(11*z+29*x),z*(.929+.151*k)-.073*k]
 }
 if(n.startsWith('Sepal_')){
   const f=fade(z,.05,.421)
   return [x*.843,y+.021+.038*f,z*.704]
 }
 if(n==='Stem'){
   const h=y-bind.y,k=i===156?role.radius/.016:.144+.856*fade(h,.285,.619)+.057*fade(-h,.376,.677)+(i===157?.618*fade(-h,.766,.817):0)
   const leaf=i===162?.637:1
   return [x*k*leaf,y,z*k*leaf]
 }
 return [x,y,z]
}
