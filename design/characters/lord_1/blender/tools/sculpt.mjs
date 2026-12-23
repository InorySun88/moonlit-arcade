// In bind metres. Positive X is the actor's left. Shape adjustments apply to every expression.
import {fade,clamp} from '../../../../../dist/geometry.js'
import * as T from '../../../../../dist/vendor/three.js'
import {V,Q} from './source.mjs'
const {abs,sin,cos,exp,max,min,PI}=Math
const bell=(x,w)=>exp(-((x/w)**2))
export function portrait(x,y,z){
 const h=(y-1.676)*100,a=abs(x)*100,f=fade(z,-.012,.046),back=fade(-z,.012,.094)
 // Fine lower cheeks, narrower and more level eyes, a projecting lip and a continuous occiput.
 const cheek=bell(h-4.4,2.47),seat=bell(h-7.98,1.8)
 const dx=x*(.037*cheek+.01*seat+.015*bell(h-14,4.5))
 const dy=f*(-.00054*(a-3)*seat+.00138*cheek*bell(a-4.92,2.01)-.00245*bell(h-.42,1.12))
   +.00164*bell(h-21,3.5)-.023*bell(h-7.08,4.36)*fade(-z,-.021,.062)
 const dz=f*(.0043*bell(h-2.81,.66)*bell(a,1.55)+.0018*bell(h-.65,.68)*bell(a,2.43)
   -.00283*seat*bell(a-3.32,2.05)+.00231*cheek*bell(a-4.1,1.94)+.00141*bell(h-4.48,.97)*bell(a,.84))
   -back*(.00562*bell(h-11.61,5.42)+.0045*bell(h-5.1,2.64))
 const dome=fade(y,1.848,1.916),r2=x*x+(z+.009)**2
 const top=1.891-.645*r2/.103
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
 if(n==='Head'&&kind==='Ear')return [x*.851,y+.003,z+.0027]
 if(n==='Head'&&slot!=='Hair'){
   if(y>1.928)return [x*.986,y-.017,z]
   return portrait(x,y,z)
 }
 if(slot==='Hair'){
   const k=fade(y,1.862,1.697),front=fade(z,-.044,.033)
   if(n==='Mane'){
     const t=fade(y,1.792,1.684)
     return [x*.581-.009*t,y+.032*t+.017*sin(x*37+z*15)*t,z+.011*t+.062*fade(-z,.115,.214)]
   }
   if(n==='Fringe'){
     const lift=max(0,1.755-y)
     const fall=fade(y,1.805,1.692)
     const tx=x*(1+.045*k)-.012*k+fall*(s*.012-.008)
     return [tx,y+.672*lift+.009*sin(38*x)*k,z*(1-.612*fall)-.024*fall]
   }
   if(i===19)return [x*.958,y-.004+max(0,1.718-y)*.731,z*1.036]
   const frame=fade(abs(x),.032,.069)*front*k
   const under=fade(y,1.712,1.65)
   return [x*(1+.081*k)-.015*frame-.022*under,y+.01*frame+under*(.046+.022*sin(x*31+z*42)),z+.0037*k-.011*frame]
 }
 if(n==='Cloak'){
   const t=fade(y,1.468,.101)
   return [x*(1-.132*t)-.035*t,y-.156*t+.043*t*sin(28*x-.46),z-.053*t+.038*t*sin(x*29+y*3)]
 }
 if(n.endsWith('Train')){
   const t=fade(y,1.045,.247)
   return [x*(1+.136*t),y-.194*t,z-.045*t+.023*t*sin(22*x)]
 }
 if(n==='Blade'){
   const h=y-bind.y
   if(i===86)return [x*.63,bind.y+.197+(h-.197)*.635,z*.81]
   if(h>.192&&i!==82){
     const k=min(1,max(0,(h-.197)/1.018)),t=fade(k,1,.018)
     const r=(1-.76*k**2.8)*(1-.047*sin(k*PI*2))
     return [x*r,y,z*(1-k**6)*.7]
   }
   if(i===82&&h>.046)return [x*.554,bind.y+.197+(h-.197)*.604,z*.72]
   if(h<-.029)return [x*(h<-.231?.714:.618),bind.y-.029+(h+.029)*.488,z*(h<-.231?.714:.618)]
   return [x*.618,y,z*.618]
 }
 if(n.endsWith('Foot')&&y<-.021)return [x,max(-.021,y),z]
 return [x,y,z]
}
