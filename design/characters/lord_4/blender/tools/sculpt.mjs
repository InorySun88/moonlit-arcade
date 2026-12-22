// In bind metres. Positive X is the actor's left. Shape adjustments apply to every expression.
import {fade,clamp} from '../../../../../dist/geometry.js'
import * as T from '../../../../../dist/vendor/three.js'
import {V,Q} from './source.mjs'
const {abs,sin,cos,exp,max,min,PI}=Math
const bell=(x,w)=>exp(-((x/w)**2))
export function portrait(x,y,z){
 const h=(y-1.541)*100,a=abs(x)*100,f=fade(z,-.012,.046),back=fade(-z,.012,.094)
 // Broader cheekbones and jaw, slight smile, sharpen the bridge and round the nape.
 const cheek=bell(h-4.4,2.47),seat=bell(h-7.98,1.8)
 const dx=x*(.074*cheek+.047*seat-.014*bell(h-14,4.5))
 const dy=f*(.00069*(a-3)*seat+.0032*bell(h-2.68,.92)*bell(a-1.63,.91)-.0014*bell(h-.52,1.27)+.0031*bell(h-9.82,1.22))
   +.00164*bell(h-21,3.5)-.023*bell(h-7.08,4.36)*fade(-z,-.021,.062)
 const dz=f*(.0061*bell(h-2.59,.759)*bell(a,1.67)+.002*bell(h-.72,.68)*bell(a,2.43)
   -.0031*seat*bell(a-3.32,2.05)+.00151*cheek*bell(a-4.1,1.94)+.00267*bell(h-4.8,1.67)*bell(a,.79))
   -back*(.0063*bell(h-12.47,5.91)+.0082*bell(h-6.4,2.62))
 const dome=fade(y,1.713,1.781),r2=x*x+(z+.009)**2
 const top=1.751-.451*r2/.103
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

export function shape(n,x,y,z,bind,slot,kind,i){
 const s=x<0?-1:1
 if(n.startsWith('Trim_')&&i>=107&&i<117){const k=fade(y,1.055,.526);return [x*(1-.447*k),y-.056*k,z-.072*k]}
 if(n==='Head'&&slot==='Face')return kind==='Ear'?[x*.966,y+.001,z]:portrait(x,y,z)
 if(slot==='Hair'){
    const k=fade(y,1.72,1.519)
    if(n==='Mane'){
       const v=clamp((1.696-y)/1.13),fall=fade(y,1.709,1.39)
       const t=9*x+v*16
       return [x*(.891+.057*sin(t)-.156*fall)+.055*fall*sin(t+3)+.024*fall,y+.014+.344*v+.04*fall*sin(17*x),z-.061*fall+.052*fall*cos(t)]
    }
    if(n==='Fringe'){
       const v=fade(y,1.61,1.191),twist=24*y+13*x
       return [x*(.995+.145*k-.194*v)+.043*v*sin(twist)-.013*k,y+.151*v+.012*sin(x*30)*k,z+.025*v*cos(twist)-.113*v]
    }
        return [x*(1+.05*k)+.011*k,y+.003*k-.004*fade(y,1.71,1.77),z+.005*sin(26*x)*k]
 }
 if(slot==='Ornament'&&n==='Head'){
   return [x*.878-.023,y+.207*x-.011-.019*fade(x,.004,.093),z-.043]
 }
 if(slot==='Ornament'&&i>=44&&i<48)return [x-.025,y-.33*(x+.051)+.009,z-.019]
  if(n==='Skirt')return [x*1.057,y-.024*fade(y,1.03,.891),z*1.09]
 if(n.endsWith('Train')){
    const t=fade(y,1.13,.12),a=fade(z,-.113,.18)
    const opening=fade(x,-.072,.172)*a*fade(y,1.036,.671)
    const panel=x*(1-.201*t)-.009*t+.036*t*sin(17*y+17*x)*a+.079*opening
    const fold=panel*(1-.302*fade(y,.413,.943))
    return [fold,
      y+.028*t+.027*t*sin(x*33+z*7)+.067*opening,z-.097*t-.475*abs(panel-fold)+.019*t*sin(y*22+34*x)]
 }
 if(n.endsWith('Foot')&&y<-.021)return [x,max(-.021,y),z]
 return [x,y,z]
}
