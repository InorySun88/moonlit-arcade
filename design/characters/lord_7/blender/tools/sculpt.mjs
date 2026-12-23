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
 const dx=x*(.094*cheek+.051*seat+.018*bell(h-14,4.5))
 const dy=f*(-.00038*(a-3)*seat+.00218*cheek*bell(a-4.92,2.01)-.0032*bell(h-.42,1.12)-.0011*bell(h-3,1.44)+.00127*fade(a,.43,2.25)*bell(h-3.1,.85))
   +.00164*bell(h-21,3.5)-.023*bell(h-7.08,4.36)*fade(-z,-.021,.062)
 const dz=f*(.0065*bell(h-2.81,.79)*bell(a,2.143)+.0023*bell(h-.65,.68)*bell(a,2.43)
   -.00283*seat*bell(a-3.32,2.05)+.00231*cheek*bell(a-4.1,1.94)+.00141*bell(h-4.48,.97)*bell(a,.84))
   -back*(.0077*bell(h-11.61,5.42)+.0045*bell(h-5.1,2.64))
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

export function shape(n,x,y,z,bind,slot,kind,i){
 const s=x<0?-1:1
 if(n==='Head'&&kind==='Ear')return [x*1.09,y+.002,z+.003]
 if(n==='Head'&&slot==='Face'&&i<=18)return portrait(x,y,z)
 if(slot==='Hair'){
    const k=fade(y,1.724,1.512)
    if(n==='Mane')return [x*(1+.106*k)+.021*k*sin(y*36),y-.009*k*cos(x*42),z-.017*k+.015*k*sin(x*33)]
    if(n==='Fringe'){
       const t=fade(y,1.645,1.33)
       return [x*(1+.159*k)+.052*t*sin(33*y+17*x)-.021*k,y+.133*t+.017*k*sin(43*x),z+.031*t*sin(28*y+19*x)]
    }
    return [x-.014*k,y+.004*k,z+.002*k]
 }
 if(n==='Ribs'&&y>1.018&&y<1.441)return [x*(1-.043*bell(y-1.155,.105)),y,z*(1-.069*bell(y-1.2,.127))]
 if(n==='Skirt')return [x*.887,y+.066*fade(y,1.018,.79),z*.901]
 if(n==='Trim_32'||n==='Trim_35')return [x*.943+.008*s,y+.144*fade(y,1.038,.411),z*.89]
 if(n.endsWith('Train')){
    const k=fade(y,1.041,.103)
    return [x*(1+.412*k)+s*.039*k,y-.042*k+.015*k*sin(x*28+y*14),z-.124*k+.025*k*cos(x*31+y*11)]
 }
 if(n.endsWith('Wing')){
    const a=abs(x)-.092,t=fade(a,.226,1.012),k=fade(y,1.93,.771)
    return [x*(1-.081*t)+.033*s*k*t,y-.294*t*k+.049*t*t,z-.126*t*k+.026*t*cos(33*a+14*y)]
 }
 if(n==='Sundial'){
    const k=i===84?role.radius/.016:.569+.407*fade(abs(y-bind.y),.476,.772)
    return [x*k,y,z*k]
 }
 if(n==='Sun')return [x*.83,y,z*.94]
 if(n.endsWith('Foot')&&y<-.021)return [x,max(-.021,y),z]
 return [x,y,z]
}
