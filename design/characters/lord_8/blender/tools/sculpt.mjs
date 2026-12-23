// In bind metres. Positive X is the actor's left. Shape adjustments apply to every expression.
import {fade,clamp} from '../../../../../dist/geometry.js'
import * as T from '../../../../../dist/vendor/three.js'
import {V,Q} from './source.mjs'
const {abs,sin,cos,exp,max,min,PI}=Math
const bell=(x,w)=>exp(-((x/w)**2))
export function portrait(x,y,z){
 const h=(y-1.541)*100,a=abs(x)*100,f=fade(z,-.012,.046),back=fade(-z,.012,.094)
 // Lift the outer lids and the smile, preserve volume behind the long pointed ears.
 const cheek=bell(h-4.07,2.22),seat=bell(h-7.98,1.8)
 const dx=x*(.055*cheek+.032*seat+.028*bell(h-14,4.5))
 const dy=f*(.00042*(a-3)*seat+.00136*bell(h-2.65,.978)*bell(a-1.69,1.22)+.001*bell(h-.32,1.27))
   +.00164*bell(h-21,3.5)-.023*bell(h-7.08,4.36)*fade(-z,-.021,.062)
 const dz=f*(.006*bell(h-2.78,.66)*bell(a,1.55)+.0018*bell(h-.65,.68)*bell(a,2.43)
   -.00205*seat*bell(a-3.32,2.05)+.00151*cheek*bell(a-4.1,1.94)+.00141*bell(h-4.48,.97)*bell(a,.84))
   -back*(.00382*bell(h-11.61,5.42)+.0045*bell(h-5.1,2.64))
 const dome=fade(y,1.713,1.781),r2=x*x+(z+.009)**2
 const top=1.754-.552*r2/.103
 return [x+dx,(1-dome)*(y+dy)+dome*top,z+dz+.011*back*bell(h-6.98,2.66)]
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

export function shape(n,x,y,z,bind,slot,kind,i,j){
 const s=x<0?-1:1
 if(n==='Head'&&slot==='Face')return kind==='Ear'?[x*.966,y+.001,z]:portrait(x,y,z)
 if(slot==='Hair'){
    const k=fade(y,1.72,1.519)
    if(n==='Mane'){
       const t=fade(y,1.663,1.172)
       return [x*(1-.47*t)-.029*t,y-.044*t,z-.061*t+.023*sin(y*22)*t]
    }
    if(n==='Fringe'){
       const long=fade(y,1.614,1.328),wave=.016*sin(36*y+x*5)
       return [x*(1+.081*k)+wave*k+.014*long,y+.04*long-.012*k,z+.017*k-.008*long]
    }
    return [x*(1+.047*k),y+.003*k+.009*fade(y,1.71,1.76),z+.007*sin(26*x)*k]
 }
 if(n==='Cloak'){
    const t=fade(y,1.48,.10)
    return [x*(1-.321*t)+.094*t,y-.076*t+.021*t*sin(x*34),z+.051*t*sin(25*x+4*y)]
 }
 if(n.endsWith('Train')||n==='Skirt'||/Trim_(39|42|44|43)/.test(n)){
    const t=fade(y,1.13,.12),a=fade(z,-.113,.18)
    const opening=fade(-x,-.047,.141)*a*fade(y,1.014,.713)
    const panel=x*(1+.12*t)+.041*t*sin(17*y+22*x)*a-.046*opening
    return [panel,y+.032*t+.017*t*sin(x*33+z*7)+.064*opening,z-.106*t+.029*t*sin(y*19+26*x)]
 }
 if(n==='Rapier'){
    const d=y-bind.y
    if(i===99&&j>=2112&&j<2399)return [x*.493,bind.y+.157+.522*(d-.07),z]
    if(d<-.025)return [x,bind.y-.025+.218*(d+.025),z]
    const guard=d<.345&&d>0&&i===99
    if(guard)return [x*.448,bind.y+.197+.423*(d-.197),z*.714]
    if(d>.32||i===102)return [x*.819,y,z*.625*fade(d,1.222,1.035)]
 }
 if(n.endsWith('Foot')&&y<-.021)return [x,max(-.021,y),z]
 return [x,y,z]
}
