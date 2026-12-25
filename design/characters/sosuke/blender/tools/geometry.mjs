// Geometry is drawn in centimetres, with the actor facing +Z. Anatomical right is -X.
import * as T from '../../../../../dist/vendor/three.js'
import {grid,rings,ellipsoid,join,tube,lerp,sample,clamp,fade,random,V,tau} from '../../../../../dist/geometry.js'
import {copyFileSync} from 'node:fs'
import {role,palm} from './shape.mjs'
import assert from 'node:assert/strict'
const {sin,cos,sqrt,abs,max,min,PI,exp,pow}=Math
const bell=(x,w)=>exp(-(x*x)/(w*w))
const smoothSign=(x,p)=>Math.sign(x)*pow(abs(x),p)
const both=[-1,1],side=s=>s<0?'Right':'Left'
const mix=(a,b,t)=>[[a,1-t],[b,t]]
const rnd=random(317)
export function geometry(dir){
 const bones=[],parts=[],index={},materials=[]
 function bone(name,parent,x,y,z){
   assert(!parent||parent in index)
   index[name]=bones.length
   bones.push({name,parent,head:[x*.01,y*.01,z*.01]})
 }
 bone('Origin',null,0,0,0)
 bone('Pelvis','Origin',0,101,0)
 bone('Spine','Pelvis',0,119,-.6)
 bone('Ribs','Spine',0,136,-.8)
 bone('Neck','Ribs',0,156,0)
 bone('Head','Neck',0,165,1.6)
 for(const s of both){
   const l=side(s)
   bone(l+'Thigh','Pelvis',s*8.45,98.6,0)
   bone(l+'Shin',l+'Thigh',s*10.1,54.3,2.6)
   bone(l+'Foot',l+'Shin',s*11.85,10.5,-.7)
   bone(l+'Arm','Ribs',s*19.4,149.5,-.7)
   bone(l+'Elbow',l+'Arm',s*23.6,118.8,-2)
   bone(l+'Hand',l+'Elbow',s*25.4,91.6,1.7)
   bone(l+'Skirt','Pelvis',s*10,111,-1)
   bone(l+'Gusset','Pelvis',s*12,94,11)
   bone(l+'Hem','Pelvis',s*16,62,5)
   bone(l+'Train','Pelvis',s*13,110,-5)
   bone(l+'TrainHem','Pelvis',s*16,62,-5)
   bone(l+'Nape','Head',s*6.9,171,-3.8)
 }
 const pole=[-25.4+palm(-1).x*100,91.6+palm(-1).y*100,1.7+palm(-1).z*100]
 bone('Saikaze','RightHand',...pole)
 for(const i of [0,1])for(let k=0;k<6;k++)bone('Ribbon'+i+k,k?'Ribbon'+i+(k-1):'Saikaze',pole[0]-1.8,pole[1]+60.4-k*(i?6.4:10),pole[2]+1)
 function mat(name,color,rough=.58,metal=0,tex,tile){
   if(tex)copyFileSync('textures/'+tex,dir+'/'+tex)
   materials.push({name,color:new T.Color(color).toArray(),rough,metal,tex,tile})
   return materials.length-1
 }
 const skin=mat('Honey · 肤色',0xf2c3a9),face=mat('Slate eyes · 断眉',0xffffff,.61,0,'face.png'),
 blush=mat('Ear shell',0xcc8873),hair=mat('Ink blue · 墨发',0xffffff,.508,.02,'hair.png'),
 glint=mat('Cobalt silk',0x47598f,.33,.12),shadow=mat('Deep ink',0x161932,.52),
 cloth=mat('Indigo · 阵羽织',0xffffff,.68,0,'atlas.png',0),
 teal=mat('Wind · 青衬',0xffffff,.7,0,'atlas.png',1),
 ivory=mat('Pearl · 襦袢',0xffffff,.72,0,'atlas.png',2),
 pants=mat('Charcoal · 窄裤',0xffffff,.8,0,'atlas.png',3),
 belt=mat('Sash · 靛革',0x262844,.41,.05),leather=mat('Ankle · 软革',0x252334,.43,.03),
 lace=mat('Lacing',0x171422,.54),silver=mat('Moon silver',0xe9dfea,.28,.62),
 steel=mat('Tempered blue',0x78798d,.3,.58),gold=mat('Goldwork · 金绣',0xe8b970,.37,.47),
 light=mat('Feathers · 霜羽',0xaedafc,.33,.29),frost=mat('White edge',0xfff6e6,.32,.24),
 shaft=mat('Saikaze · 青漆',0x1a3049,.29,.38),silk=mat('Tassels · 轻缨',0x9fdcff,.45,.13)
 const G=['','01 Face','02 Hair','03 Neck','04 Hands','05 Garment','06 Boots','07 Layers','08 Saikaze']
 function add(name,group,mat,geo,w,keys={}){
   assert(!parts.some(p=>p.name===name),name)
   const g=Array.isArray(geo)?join(geo):geo,p=g.attributes.position
   const xyz=Float32Array.from(p.array,x=>x*.01),tri=Uint32Array.from(g.index.array)
   const joints=new Uint16Array(4*p.count),weights=new Float32Array(4*p.count)
   const uv=materials[mat].tex&&g.attributes.uv.array.slice(),tile=materials[mat].tile
   for(let i=0;i<p.count;i++){
     const list=typeof w==='string'?[[w,1]]:w(p.getX(i),p.getY(i),p.getZ(i),i)
     assert(list.length<=4&&abs(list.reduce((a,[,v])=>a+v,0)-1)<1e-5,name)
     for(const [k,[j,v]] of list.entries()){
       assert(j in index&&v>=0,j)
       joints[4*i+k]=index[j];weights[4*i+k]=v
     }
     if(tile!=null){
       uv[2*i]=.006+.488*uv[2*i]+.5*(tile%2)
       uv[2*i+1]=.006+.488*uv[2*i+1]+(tile>1?.5:0)
     }
   }
   const shapes={}
   for(const [k,d] of Object.entries(keys)){
     const array=(Array.isArray(d)?join(d):d).attributes.position.array
     assert.equal(array.length,xyz.length)
     shapes[k]=Float32Array.from(array,(a,i)=>(a-p.array[i])*.01)
   }
   assert(xyz.every(Number.isFinite),name)
   parts.push({name,mat,group:G[group],xyz,tri,uv,rgb:g.attributes.color?.array,joints,weights,shapes})
 }
 // Profile rings contain the brow, orbital ledge, zygoma, lower cheek, jaw and occiput.
 const profile=[
 [162.56,.12,8.89,8.81],[162.84,1.41,9.35,6.56],[163.64,2.41,9.56,3.52],
 [164.35,2.96,9.4,1.54],[165.45,4.16,9.68,-1.3],[166.95,5.3,9.76,-4.4],
 [168.44,6.23,9.5,-6.54],[170.08,6.93,9.51,-7.94],[171.2,6.84,9.32,-8.65],
 [172.2,7.1,9.82,-9],[173.8,7.27,9.95,-9],[175.85,7.28,9.68,-8.73],
 [178.8,6.96,9,-8.03],[181.54,6.16,7.5,-6.56],[183.5,4.4,5.51,-4.83],[184.9,2.6,2.88,-2.02],[185.35,.06,.4,.25]]
 function portrait(blink=0,focus=0,smile=0){
   return grid(160,174,(u,v)=>{
     const a=tau*(u-.5),y=sample([[0,162.56],[.3,169.51],[.61,172.82],[1,185.35]],v)[0],[w,f,b]=sample(profile,y),front=cos(a)
     const x=w*sin(a),ax=abs(x),dy=y-171.02,l=ax-3.31
     const eye=bell(l,1.95)*bell(dy-.11*l,.726)
     const arch=bell(l,2.47)*bell(y-172.41-.25*l,.64)
     const nose=1.36*bell(y-167.35,.84)*bell(x,.93)+.88*bell(y-168.57,2.04)*bell(x,.8)
       +.355*bell(y-167.06,.49)*bell(ax-.77,.446)
     const lid=clamp((ax-1.48)/4.24),low=170.61-.229*sin(PI*lid)+.79*pow(lid,4)
     const high=170.61+.823*sqrt(lid)+.161*sin(PI*lid),border=pow(sin(PI*lid),.52)
     const eyelid=(.163*bell(y-high,.1)-.123*bell(y-high-.246,.087)+.087*bell(y-low,.13)-.04*bell(y-low+.143,.08))*border
     const orbit=.318*eye+.29*arch-.42*bell(l,2.2)*bell(dy,1.17)+eyelid*(1-.94*blink)
     const cheek=.34*bell(ax-4.06,1.83)*bell(y-169.18,1.38)-.15*bell(ax-4.16,1.5)*bell(y-166.42,1.11)
     const mouth=bell(x,1.74)*(.23*bell(y-165.33,.15)+.26*bell(y-164.89,.22)-.11*bell(y-165.12,.085))
     const jaw=bell(y-165,1.67)*.56*bell(ax-2.77,1.3)
     const q=fade(front,.04,.69),fore=f-(f-b)*.5*(1-pow(max(0,front),.675))
     const z=front>=0?fore+q*(nose+orbit+cheek+mouth+jaw):lerp((f+b)*.5,b,-front)
     const xx=x+.07*smile*bell(y-165,1)*x*q
     const shut=fade(dy,-.9,-.29)*fade(dy,.81,.324)*fade(ax,.55,1.6)*fade(ax,6.65,5.24)
     const yy=y+q*(-blink*(dy+.26-l*.086)*shut-.38*focus*arch*fade(ax,5,1.8)+.33*smile*bell(ax-1.91,.95)*bell(y-165.19,.6))
     const U=lerp(.5+.484*Math.sign(x),clamp(.5+x/14.06,.006,.994),fade(front,.12,.39))
     const W=clamp(1-(y-162.55)/14.36,.007,.99)
     const shade=1-.19*fade(front,.75,-.3)-.14*fade(y,166,162)
     return [xx,yy,z-.097*blink*eye*q,U,lerp(.125,W,fade(front,.08,.54)),shade,shade,shade]
   },true)
 }
 add('Profile',1,face,portrait(),'Head',{Blink:portrait(.985),Focus:portrait(0,1),Ease:portrait(0,0,1)})
 for(const s of both){
   const l=side(s)
   const ear=(x,y,z,w,h,d)=>ellipsoid(0,0,0,w,h,d,22).rotateZ(-s*.24).rotateY(-s*.44).translate(s*x,y,z)
   add(l+'Ear',1,skin,ear(7.04,170.15,1.05,1.22,2.46,.88),'Head')
   add(l+'Concha',1,blush,ear(7.55,170.24,1.53,.761,1.51,.46),'Head')
   const path=[[6.96,170.17,2.29],[7.62,171.4,2.18],[8.23,171.84,1.74],[8.31,170.98,1.49],[7.86,169.55,1.63],[7.04,168.48,1.75]]
   add(l+'Helix',1,skin,[tube(path.map(([x,y,z])=>[s*x,y,z]),.206,8,22),tube([[7*s,169.56,2.2],[7.44*s,170.4,2.07],[7.87*s,170.9,2.09]],.167,7,9)],'Head')
 }
 // Sweep an elliptical, ridged section along each individual lock.
 const tufts=[],highlights=[]
 function lock(points,width,depth,normal=[0,0,1],list=tufts,stripe=false){
   const c=new T.CatmullRomCurve3(points.map(p=>V(...p)))
   const seed=.12+rnd()*.76,shade=.91+rnd()*.72
   function strand(u,v){
     const center=c.getPoint(v),dir=c.getTangent(v)
     const axis=V(...normal).projectOnPlane(dir).normalize(),lat=dir.clone().cross(axis).normalize()
     const a=tau*(u-.5),w=.013+pow(sin(PI*pow(v,.73)),.92)
     const f=.96+.04*cos(5*a+v*2),ref=.68+.56*bell(v-.37,.119)+.5*bell(v-.53,.06)
     const tint=shade*ref*(.77+.22*cos(a)+.21*cos(6*a+.45+v*.71))
     const p=center.addScaledVector(lat,width*w*sin(a)*.96).addScaledVector(axis,depth*w*f*cos(a)*.81)
     return [...p.toArray(),seed+sin(a)*.092,.07+v*.895,tint*.89,tint,tint*1.24]
   }
   list.push(grid(14,22,strand,true))
   if(stripe)highlights.push(grid(2,13,(u,v)=>strand(.54+u*.012*sin(PI*v),.23+v*.49).slice(0,3)))
 }
 const cap=grid(52,24,(u,v)=>{
   const a=tau*(u-.5),end=170.6+5.5*cos(a),t=lerp(end,185.39,v),[w,f,b]=sample(profile,t)
   return [(w+.37)*sin(a),t+.39,(f+b)*.5+((f-b)*.5+.49)*cos(a),u,v]
 },true)
 add('Roots',2,hair,cap,'Head')
 for(let k=0;k<24;k++){
   const a=tau*(k+.2)/24,x=sin(a),z=cos(a)
   const end=174.9+3.98*z+rnd()*4.17
   lock([[1,184.45,1.3],[5*x-1.5,184.86+rnd(),4.9*z],[7.82*x-1.7,181.2+rnd()*2,8.36*z],[9.89*x-2.09+z*2.3,end,10.54*z-2.09]],2.05,1.47,[x,.38,z])
 }
 for(const s of both){
   const nape=[]
   for(let k=0;k<10;k++){
     const a=k*.155+.04,x=s*cos(a),z=-sin(a)
     lock([[6*x,178.6,7*z],[7.54*x,173,9.52*z],[7.1*x,166.88,8.62*z],[x*(6.62+3.14*rnd())+sin(k*2.84)*1.74,160.44+6.3*rnd(),(7+4.9*rnd())*z-1.77]],1.54,1.08,[x,0,z],nape)
   }
   add(side(s)+'NeckLocks',2,hair,nape,(x,y)=>mix(side(s)+'Nape','Head',fade(y,166,172)))
 }
 for(let k=0;k<6;k++){
   const y=175.35+k*.779
   lock([[.37,y+.54,9.29],[4.16,y+1.72,8.68],[7.23,y+.9,5.46],[8.24+k*.39,y-.27+rnd()*1.2,1.14],[7.86+k*.48,y-4.79+3.81*rnd(),-1.66]],1.51,1.04,[.56,.42,.65],tufts,k===4)
 }
 lock([[.84,175.97,9.98],[3.91,181.26,9.43],[4.21,185.32,5.18],[-.2,188.4,1.31]],2,1.95,[.55,.41,.92],tufts,true)
 lock([[.28,175.82,9.89],[.83,181.61,11.63],[-2.99,186.05,9.18],[-4.81,189.51,5.55]],2.46,1.38,[0,.27,1],tufts,true)
 lock([[.4,176.42,10.22],[-2.23,181.34,11.19],[-6.49,183.78,8.44],[-11.94,184.38,6.3],[-14.35,186.33,4.83]],2.81,1.52,[0,.54,1],tufts,true)
 for(let i=0;i<6;i++)lock([[.33,176.4,9.97],[-3.61,179.9+i*.29,10],[-8.61,178.11+i*.69,7],[-9.62-i*.48,175.12+i*1.35,5.61],[-12.56-i*.32+2.8*cos(i*5.24),170.29+i*2.48+5.4*cos(i*3.55),2.6]],1.76,1.18,[0,.28,1])
 lock([[.53,176.31,10],[-3.73,179.74,10.43],[-7,176.12,9.09],[-9.62,170.24,6.89],[-10.65,167.22,5.9]],1.88,1.22,[-.29,0,1],tufts,true)
 lock([[.21,176.55,10],[-2.64,179.31,11.78],[-6,176,10.09],[-6.91,170.22,8.28],[-5.44,165.95,7.87]],1.52,.94,[0,0,1],tufts,true)
 lock([[.22,176.16,10.21],[-2.16,178.8,11.94],[-4.15,176.18,11.21],[-4.79,171.51,9.16],[-2.92,167.89,9.92]],.836,.75,[0,0,1],tufts,true)
 lock([[-2.36,178.44,11.86],[-3.41,176.61,11.58],[-3.94,172.99,10.09],[-3.55,170.29,9.24]],.325,.35)
 for(let i=0;i<13;i++){
   const s=i%2===1?1:-1,y=170+rnd()*8.4
   lock([[s*3.01,181,4],[s*6.99,y+3.5,3.52],[s*(9.74+rnd()),y+.31,-2],[s*(8.91+rnd()*3.86),y-2.42,-5.88]],.381+rnd()*.54,.47,[s,0,.3])
 }
 for(const s of both)for(let i=0;i<7;i++){
   const x=rnd()*6.28*s
   lock([[x,184.61,-1.23],[x+2*s,183.56,-6.07],[x+2.41*s,179.41,-7.8],[x+3.1*s,174.21+rnd()*4,-10.14],[x+3.03*s,171.29+rnd()*5,-11.97]],1.34,1.168,[s*.1,.37,-1])
 }
 for(const s of both){
   for(let k=0;k<5;k++){
     lock([[.39*s,178.71,8.48],[5.21*s,178.53,7.39],[7.71*s,175.93-.55*k,3.94],[7.5*s,173.11-.51*k,1.39]],1.31,.74,[s,.23,.48])
   }
 }
 lock([[.88,180.91,4],[2.6,185.56,4.41],[2.5,188.39,1.59],[.87,188.69,.21]],.5,.58)
 lock([[-5.3,182.55,6],[-5.34,184.9,5.62],[-9.33,186.45,4.54],[-11.66,185.79,3.03]],.46,.439)
 lock([[-2.4,179.81,8.75],[-7.97,177.88,9.37],[-9.21,171.21,7.84],[-8.32,167.7,7.74]],.51,.67)
 lock([[-6.54,175.44,8.69],[-6.57,169.55,8.61],[-4.35,165.31,6.61],[-4.99,163.84,5.73]],.37,.55)
 add('Crown',2,hair,tufts,'Head')
 add('SilkGlints',2,glint,highlights,'Head')

 const body=(x,y)=>y<121?mix('Pelvis','Spine',fade(y,108,121)):mix('Spine','Ribs',fade(y,121,139))
 const throat=(x,y)=>y>159?mix('Neck','Head',fade(y,160,167)):mix('Ribs','Neck',fade(y,151,159))
 const neck=[[138,14.1,7.83,0],[147,18.1,8.77,.16],[151.3,18,8.95,0],[154,15.3,7.4,0],[156.25,8.96,6.32,.06],[158.8,5.36,5.57,.1],[162.7,4.77,5.68,.56],[166.9,4.89,5.6,.52],[170,5.2,5.36,.55]]
 add('Throat',3,skin,rings(neck,68,46,(a,y,w,d,z,x,v)=>{
   const X=w*sin(a),clavicle=bell(y-152.76-.155*abs(X),.74),sinew=bell(abs(X)-1.07-(y-154)*.252,.9)
   const h=cos(a),f=fade(h,.3,.96),pcm=.34*clavicle+.4*bell(y-159.8,1.6)*sinew+.37*bell(X,.81)*bell(y-159.66,1.28)
   const c=1-.23*fade(y,158.67,164.1)*f-.18*bell(y-151.45-.15*abs(X),.9)*f
   return [X,y,z+d*h+pcm*f,a/tau+.5,v,c,c,c]
 }),throat)
 const shell=[[109.7,14.7,10.2,.28],[117.8,13.6,9.36,.23],[122,14.86,9.72,.12],[127.7,14.48,9.77,0],[139,17.43,10.99,0],[146.2,18.23,11.42,-.18],[151.26,18.76,10.67,-.15],[154.69,16.21,8.69,-.09],[156.95,8.65,7.24,0],[157.38,6.47,6.26,0]]
 function robe(a,y,h=0){
   const [w,d,z]=sample(shell,y)
   const crease=.62*sin(11*a-.161*y)*bell(y-125,9)+.33*sin(14*a+.11*y)*bell(y-141,13)
   return [(w+h+crease)*sin(a),y,z+(d+crease+h)*cos(a)]
 }
 function depth(x,y,h=0){
   const [w]=sample(shell,y)
   return robe(Math.asin(clamp(x/w,-1,1)),y,h)[2]
 }
 add('Jinbaori',5,cloth,rings(shell,64,44,(a,y,w,d,z,x,v)=>{
   const P=robe(a,y)
   const cut=fade(y,146,157.38)*fade(abs(a),1.1,0)
   P[2]-=cut*6
   P[1]-=cut*5.6
   const shade=.79+.17*cos(11*a-y*.14)+.11*cos(4*a+.2*y)
   return [...P,a/tau+.5,v,shade,shade,shade]
 }),body)
 // Double lapels cross at the sternum. Edges and bias seams use the same surface as the cloth.
 const edge=(path,k=18)=>Array.from({length:k+1},(_,i)=>path(i/k).slice(0,3))
 const crossover=(x,y)=>{
   const e=fade(y,151.4,158.37)
   const overlap=x-.713*(y-150.64)
   const f=1.41+.42*sin(.743*y-.89*x)*bell(y-128.4,6.36)+.53*fade(overlap,-.135,.21)+.35*bell(overlap-2.6,2.7)
   return lerp(depth(x,y)+f,4.93-.24*(abs(x)-6.44),e)
 }
 const neckline=x=>min(158.5,150.64+1.264*abs(x))
 add('Kimono',5,ivory,grid(54,54,(u,v)=>{
   const x=(u-.5)*(14.7+5.46*v),y=lerp(122,neckline(x),v)
   const t=x-.713*(y-150.64),tone=.89-.27*bell(t+.275,.41)+.084*sin(1.5*t)*bell(y-141,12)+.08*sin(.743*y-.89*x)*bell(y-128,7)
   return [x,y,crossover(x,y),u,v,tone,tone,tone]
 }),body)
 const welt=edge(t=>{
   const y=140+10.64*t,x=.713*(y-150.64)
   return [x,y,crossover(x,y)+.097]
 })
 add('Crossfold',5,steel,tube(welt,.079,6,21),body)
 for(const s of both){
   const l=side(s)
   const top=edge(t=>{const x=t*6.23*s,y=neckline(x);return [x,y,crossover(x,y)]})
   add(l+'SilkPiping',5,belt,tube(top,.227,8,24),body)
   add(l+'StandingSilk',5,ivory,grid(27,9,(u,v)=>{
     const a=lerp(.869,PI,u),f=sin(a)
     return [s*(7.9-.75*v)*f,155.21+v*3.44,(7.7-.63*v)*cos(a),u,v]
   },false,s<0),'Ribs')
   // Stiff raised collar with a contrasting inner surface, short turned-back lapel.
   function collar(u,v,d=0){
     const a=lerp(.536-.2*v,PI,u),q=Math.exp(-u*8.7)
     const y=lerp(138+18.9*fade(u,0,.359),161.04+2.42*q,v)
     const x=s*((7.62+2.15*v+d)*sin(a)+q*(1.79+8.43*v)+q*d)
     const z=(7.99+d)*cos(a)+q*(4.21-3.1*v-1.76*d)+.98*(1-v)
     return [x,y,z,u,v]
   }
   add(l+'Collar',5,cloth,grid(32,18,(u,v)=>collar(u,v,.2),false,s<0),'Ribs')
   add(l+'Brocade',5,teal,grid(32,18,(u,v)=>collar(u,v,-.23),false,s>0),'Ribs')
   add(l+'HighTrim',5,silver,[tube(edge(u=>collar(u,1),34),.353,8,36),tube(edge(v=>collar(0,v)),.35,8,23)],'Ribs')
   function flap(u,v){
     const y=lerp(123.2+u*.15,152.3+3.44*u,v)
     const x=lerp(4.86+2.51*v*v,10.02+7.46*v*v,u)
     return [s*x,y,max(4+3.4*v,depth(s*x,y)+.26)+2.66*(1-u)+.84*sin(u*3.14),u,v]
   }
   add(l+'Revers',5,cloth,grid(13,24,flap,false,s<0),body)
   add(l+'ReversEdge',5,silver,[tube(edge(v=>flap(0,v)),.265,7,24),tube(edge(v=>flap(v,1)),.187,6,20)],body)
   // Shoulder extension wraps the front and the back of the deltoid.
   function wing(u,v,d=0){
     const a=PI*(v-.5),h=cos(a),y=136.9+(18.82+2.06*u)*h
     const x=10.97+2.26*u+(1.81+14.17*u)*h
     const z=-(8.56+5.75*h-1.26*u+d)*sin(a)-.17
     return [s*x,y+d*h,z+.32*(1-u)*(-sin(a)),u,v]
   }
   add(l+'Shoulder',5,cloth,grid(20,36,wing,false,s>0),'Ribs')
   add(l+'InnerFacing',5,shadow,grid(12,30,(u,v)=>wing(u,v,-.47),false,s<0),'Ribs')
   add(l+'ShoulderBraid',5,silver,grid(5,34,(u,v)=>wing(.926+.081*u,v,.12),false,s>0),'Ribs')
   add(l+'ShoulderEdge',5,silver,tube(edge(v=>wing(1,v,-.17),32),.279,7,38),'Ribs')
   const back=[[.28,124,-10.51],[.41,135,-11.47],[1.49,143,-11.62],[5.5,148.7,-11.34],[10.67,150.69,-10.77],[14.38,151.6,-9.8]]
   const scroll=[[7.22,149.1,-11.33],[10.73,148,-10.45],[13.58,148.8,-9.38],[13.5,150.28,-9.49],[12.3,150.34,-9.95],[12.6,149.62,-9.92]]
   add(l+'BackScroll',5,gold,[back,scroll].map(ps=>tube(ps.map(([x,y,z])=>[s*x,y,z]),.19,7,30)),body)
 }
 // Wrap the insignia over the actual lapels and shoulder extension.
 const ray=new T.Raycaster(V(0,0,45),V(0,0,-1))
 const layers=parts.filter(p=>/LeftRevers$|LeftShoulder$|Jinbaori|Kimono/.test(p.name)).map(p=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p.xyz,3))
   g.setIndex(new T.Uint32BufferAttribute(p.tri,1));g.scale(100,100,100)
   return new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
 })
 const support=(x,y)=>{
   ray.ray.origin.set(x,y,45)
   return ray.intersectObjects(layers,false)[0]?.point.z??depth(x,y)
 }
 function frontLine(x,y,rad=.28){
   return .55*support(x,y)+.225*support(x-.52,y-.26)+.225*support(x+.52,y+.26)+rad
 }
 const tip=(x,y,dx,dy,v)=>[x+dx*v-1.24*sin(v*tau+.4),y+dy*v]
 // Asymmetric wing insignia on his own left.
 const feather=(x,y,dx,dy,w,h)=>grid(8,24,(u,v)=>{
   const b=sin(v*PI),[X,Y]=tip(x,y,dx,dy,v),z=frontLine(X,Y,.56)
   return [X+(u-.5)*w*b,Y-.63*b*(u-.5)*w,z+h+.51*b*sin(PI*u),u,v]
 })
 add('FrostFeathers',5,light,[feather(2.91,139.1,14.42,13.21,2.72,.21),feather(5.69,135.03,12.87,14.3,2.48,0)],'Ribs')
 add('Quills',5,frost,[[2.91,139.11,14.42,13.21,.21],[5.69,135,12.87,14.3,0]].map(([x,y,dx,dy,h])=>
   tube(edge(v=>{const [X,Y]=tip(x,y,dx,dy,v);return [X,Y,frontLine(X,Y,.58)+h+.51*sin(v*PI)]},24),.134,6,24)),'Ribs')
 add('Filigree',5,gold,[
   [[8.39,147.5,13.7],[11.3,151.8,13.33],[19.4,154.9,11.4],[21.69,156.1,7.13]],
   [[11.9,149,13.19],[12.3,152.47,13.05],[14.93,152.68,12.61],[15.69,151.51,12.65],[14.51,150.86,12.89],[14.46,151.52,13.21]],
   [[9.26,139.97,13.65],[13.51,142.18,13.26],[15.63,146.22,12.56],[14.21,147.12,12.95],[13.4,145.68,12.84]],
   [[9,149.99,13.91],[10.36,152.43,13.86],[12.61,153.1,13.32],[11.28,151.16,13.39]]].map(ps=>{
     const c=new T.CatmullRomCurve3(ps.map(a=>V(...a)))
     return tube(edge(t=>{const {x,y}=c.getPoint(t);return [x,y,frontLine(x,y,.21)]},28),.184,7,28)
   }),'Ribs')
 // The sash carries a single hollow lozenge fastener.
 const cinch=[[109.82,17.38,15.09,.23],[113.7,16.51,13.65,.14],[120.2,15.68,12.63,0],[124.08,16.76,13.66,.11]]
 add('Sash',5,belt,rings(cinch,56,16),body)
 function band(v,t,w=0,d=0){
   const a=(v-.5)*tau,y=t+sin(a)*w,[x,z]=sample(cinch,y)
   return [(x+.18+d)*sin(a),y,(z+.28+d)*cos(a)+.18]
 }
 const straps=[],pipes=[]
 for(const [b,f,d] of [[112,2.8,0],[115,-3,.29],[120,3.2,.65],[121.5,-1,.86]]){
   straps.push(grid(60,3,(u,v)=>band(u,b+v*2.55,f,d),true))
   pipes.push(tube(edge(u=>band(u,b+2.51,f,d),52),.092,6,62))
 }
 add('Windings',5,leather,straps,body)
 add('Binding',5,steel,pipes,body)
 const buckle=[[ -4.67,116,14.44],[2.93,118.05,14.48],[10.66,116.35,12.57],[3.04,114.22,14.37]]
 add('ObsidianSilver',5,silver,[...buckle.map((p,i)=>tube([p,buckle[(i+1)%4]],.43,7,3)),new T.BoxGeometry(1.08,4.54,1.22).translate(-6.32,115.8,13.84)],body)


 for(const s of both){
   const l=side(s),hand=l+'Hand',elbow=l+'Elbow',arm=l+'Arm'
   const shape=[[89.8,2.56,3.14,1.72,25.4],[95.86,2.95,3.46,1.48,25],[102.35,3.69,4.51,.93,24.54],
    [109.4,4.49,5.13,.06,24.46],[115.4,4.15,4.39,-1.53,23.73],[118.8,3.92,4.15,-2.01,23.6],
    [125.35,4.79,5.77,-1.84,22.61],[132.68,5.01,6.04,-.61,21.42],[138.8,4.74,5.28,-.25,20.59],
    [144.84,5.58,6.22,-.63,19.63],[149.3,5.2,5.84,-.66,19.18],[153.4,3.09,4,-.75,18.66],[154.69,.16,.45,-.63,18]]
   function muscle(a,y,w,d,z,x,v){
     const bicep=bell(y-133.18,6.42)*bell(a,.72)
     const delta=bell(y-145.11,5.16)*bell(a-1.1,.85),triceps=bell(y-132.46,8.91)*bell(abs(a)-2.38,.72)
     const f=.43*bell(y-109.09,7.97)*sin(3*a+.1*y)+.24*bell(y-139-.42*sin(a),1.13)*cos(3*a)
     const groove=bell(a-.86-.026*(y-133),.194)*bell(y-130.6,7.17)
     const tendons=bell(y-111.5,7)*(.19*cos(6*a+.206*y)+.034*cos(13*a-.04*y))
     const t=1-.27*bell(y-139+cos(a)*2.1,1.48)-.19*bell(y-119,1.71)+.06*bicep-.23*groove+tendons
     return [s*(x+(w+f+delta*.42+triceps*.747)*sin(a)),y,z+(d+f+.953*bicep+.88*triceps)*cos(a),a/tau+.5,v,t,t,t]
   }
   const armSkin=(x,y)=>y>144?mix(arm,"Ribs",fade(y,140,149.5)*.87):y>111?mix(elbow,arm,fade(y,113.39,124.31)):mix(hand,elbow,fade(y,89.24,95))
   add(l+'Biceps',3,skin,grid(38,52,(u,v)=>muscle((u-.5)*tau,89.8+v*64.89,...sample(shape,89.8+v*64.89),v),true,s<0),armSkin)
   function guard(a,y,h=.37){
     const [w,d,z,x]=sample(shape,y)
     return [s*x+(w+h)*sin(a),y,z+(d+h)*cos(a)]
   }
   add(l+'Bracer',4,belt,grid(32,18,(u,v)=>guard((u-.5)*tau,91+v*15.8),true),elbow)
   const laceUp=[],edges=[]
   for(const [y,a,f,d,h] of [[91,-PI,tau,0,2.31],[104.26,-PI,tau,0,2.76],[93,-.77,3.86,10.11,1.51],[93,-3.24,5.12,10.31,1.68],[93,2.55,-5.21,10.7,1.3]]){
     const stripe=(u,v)=>guard(a+f*u,y+d*u+v*h,.72+(f<0?.18:0))
     laceUp.push(grid(24,3,stripe,false,f<0))
     edges.push(tube(edge(u=>stripe(u,1),26),.086,5,25))
   }
   add(l+'Wrap',4,leather,laceUp,elbow)
   add(l+'Brass',4,gold,edges,elbow)
   // Five separate digits. Thumb and index cross over the cylindrical hilt.
   const X=25.4*s,Y=91.6,Z=1.7
   function palmShell(open){
     const rows=[[-9.38,.63,3.63,.32,0],[-8.21,1.51,4.27,.57,0],[-6.2,1.946,4.53,.5,-.22],[-3,1.92,3.61,.44,-.14],[-.9,2.27,3.29,.03,0],[1,2.43,3.01,0,0]]
     const base=rings(rows,30,19,(a,y,w,d,z,x)=>[X-s*(x+w*sin(a)+open*.22),Y+y,Z+z+d*cos(a)])
     if(s>0)base.setIndex(Array.from(base.index.array).reverse())
     return base
   }
   function digits(open,nails){
     const all=[]
     for(let k=0;k<5;k++){
       const z=3.61-k*2.08,d=[9.56,10.45,9.55,7.95][k],w=[1.045,1.08,.995,.91,1.2][k]
       const bent=k===4?[[.37,-2.8,2.31],[1.75,-3.23,3.34],[4.02,-3.61,4.32],[5.32,-5.45,4.03],[5.43,-7.38,3.21]]:
         [[-.29,-6.3,z],[.18,-9.2,z],[2.14,-9.956,z],[4.27,-9.52,z-.08],[4.851,-7.64+.25*(k-1),z-.21],[4.39,-5.64-.28*k,z-.36]]
       const free=k===4?[[.32,-2.73,2.13],[1.37,-3.91,3.56],[3.68,-7.39,4.46],[5.38,-9.7,4.27],[7.16,-12.49,3.69]]:
         [[-.27,-6.29,z],[-.31,-8.11,z],[-.22,-9.4-d*.23,z+(1-k)*.22],[.27,-9.13-d*.59,z+(1-k)*.39],[1.14,-8.66-d*.87,z+(1-k)*.56],[1.29,-8.61-d,z+(1-k)*.65]]
       const pts=(open?free:bent).map(([x,y,z])=>V(X-s*x,Y+y,Z+z))
       const c=new T.CatmullRomCurve3(pts)
       if(nails){
         const center=c.getPoint(.843),dir=c.getTangent(.843),v=V(0,0,1).projectOnPlane(dir).normalize()
         const norm=dir.clone().cross(v).multiplyScalar(-s*(k===4?-1:1))
         all.push(grid(9,6,(a,b)=>center.clone().addScaledVector(dir,(b-.5)*1.38).addScaledVector(v,(a-.5)*1.22*w).addScaledVector(norm,w*(.971-.68*(a-.5)**2)).toArray(),false,s<0!==(k===4)))
       }else{
         all.push(grid(14,22,(u,v)=>{
           const t=c.getTangent(v),a=(u-.5)*tau,front=V(0,0,1).projectOnPlane(t).normalize()
           const r=w*(1.012+.05*cos(v*5*PI)-.094*v)*sqrt(max(.0004,1-clamp((v-.906)/.094)**2))
           return c.getPoint(v).addScaledVector(front,r*cos(a)).addScaledVector(t.cross(front),r*sin(a)).toArray()
         },true))
       }
     }
     return all
   }
   add(l+'Palm',4,skin,palmShell(false),hand,{Relax:palmShell(true)})
   add(l+'Digits',4,skin,digits(false,false),hand,{Relax:digits(true,false)})
   add(l+'Nails',4,mat(l+'Nail',0xedb9a5,.36),digits(false,true),hand,{Relax:digits(true,true)})
 }
 // Riding trousers, tight boots, metallic welt, instep creases and hand-laced cuffs.
 add('Crossbelts',6,leather,[-1,1].map(s=>grid(23,3,(u,v)=>{
    const a=u*.861-.43
    return [16.41*sin(a),106+v*3.41+5.34*s*sin(a),(.24*s+12.63)*cos(a)+.13]
  })),'Pelvis')
 add('Seat',6,pants,rings([[92,4.54,6.6],[96,12.55,9.65],[103,15.92,11.74],[112,14.91,11.09],[117,13.65,10.15]],48,20),'Pelvis')
 for(const s of both){
   const l=side(s),a=l+'Thigh',b=l+'Shin',c=l+'Foot'
   const leg=(x,y)=>y>70?mix(a,'Pelvis',fade(y,96,111)):y<24?mix(c,b,fade(y,8.9,17.55)):mix(b,a,fade(y,47.52,60.27))
   const slacks=[[29,4.47,4.36,.21,11.28],[36.4,4.68,5.5,1.17,10.76],[41,5.66,5.89,1.23,10.63],
    [47.72,5.31,5.86,1.79,10.26],[51.47,5.66,6.05,2.53,10.25],[55,5.37,5.98,2.54,10.1],[60.4,5.76,6.35,1.66,9.83],[70,6.7,7.06,.83,9.48],
    [84,7.91,8.78,.35,8.94],[95,8.26,10.15,.38,8.67],[103.83,7.9,10.38,.72,8.04],[111.75,6.15,9.19,.53,7.3]]
   add(l+'Trousers',6,pants,rings(slacks,36,69,(a,y,w,d,z,x,v)=>{
     const crease=.64*sin(1.41*y+3.53*cos(a)+sin(y*.75)*sin(3*a))*bell(y-45.35,12)
      +.49*sin(7*a+y*.093)+.31*cos(3*a-y*.24)
     const tint=.83+.21*crease
     return [x*s+(w+crease)*sin(a),y,z+(d+crease)*cos(a),a/tau+.5,v,tint,tint,tint]
   }),leg)
   const boot=[[5,4.71,6.12,.41,11.91],[10.51,4.46,5.86,-.03,11.85],[15.27,3.97,5.36,-.08,11.66],
    [20.88,4.24,5.32,.37,11.55],[28.73,4.89,6.02,1.01,11.34],[35.95,5.59,6.59,1.57,11]]
   function upper(u,v,h=0){
      const a=(u-.5)*tau,y=lerp(5,35.99,v),[w,d,z,x]=sample(boot,y)
      const t=.49*sin(1.94*y+cos(a*3.1)+a)*bell(y-13.71,4.5)
      return [s*x+(w+h+t)*sin(a),y-bell(a,.52)*pow(v,7)*1.76,z+(d+h+t)*cos(a)]
   }
   add(l+'Cuff',6,leather,grid(32,35,upper,true),leg)
   add(l+'CuffLine',6,silver,grid(32,4,(u,v)=>upper(u,.966+.036*v,.25),true),leg)
   add(l+'CuffCord',6,belt,grid(32,3,(u,v)=>upper(u,.7+.018*v,.15),true),leg)
   const cord=[],pins=[]
   for(const a of both){
     for(let i=0;i<5;i++){
       const w=.445+i*.107
       pins.push(ellipsoid(...upper(.5+a*.066,w,.18),.53,.46,.48,9))
       if(i<4)cord.push(tube(edge(t=>upper(.5+a*.066*(1-2*t),w+.107*t,.26),7),.24,6,10))
     }
     cord.push(tube([upper(.5,.89,.33),upper(.5+a*.07,.939,.51),upper(.5+a*.066,.875,.83),upper(.5,.878,.59),upper(.5+a*.11,.788,.66)],.177,6,15))
   }
   add(l+'Laces',6,lace,cord,leg)
   add(l+'Eyelets',6,steel,pins,leg)
   const soleShape=[[-7.1,.1,5.14],[-6.43,2.94,8.73],[-4,4.12,10.24],[-.67,4.33,12.7],[5,4.59,10.89],[10,5.19,7.99],[14.4,5.81,7.41],[18,5.39,6.57],[20.01,3.91,5.38],[21.1,.04,2.95]]
   function shoe(u,v,t){
     const z=lerp(-7.1,21.1,v),[w,h]=sample(soleShape,z),a=u*tau
     if(t===0)return [s*11.85+w*smoothSign(cos(a),.76),1.51+max(0,sin(a))*(h-1.51),z]
     return [s*11.85+(w+.24)*smoothSign(cos(a),.7),(t===1?.89:1.76)+(t===1?.89:.45)*smoothSign(sin(a),.34),z]
   }
   add(l+'Sole',6,lace,grid(26,35,(u,v)=>shoe(u,v,1),true),c)
   add(l+'Welt',6,silver,grid(26,35,(u,v)=>shoe(u,v,2),true),c)
   add(l+'Vamp',6,leather,grid(33,38,(u,v)=>shoe(.5*u,v,0)),c)
   add(l+'Instep',6,belt,[.581,.768].map(f=>grid(18,3,(u,v)=>{
     const p=shoe(.5*u,f+.041*v,0);p[1]+=.2;return p
   })),c)
 }


 // Split panels follow the hip and each moving thigh separately.
 for(const s of both){
   const l=side(s)
   const drape=(x,y,z)=>{
     const front=fade(z,-7,7),waist=clamp((y-62)/48),tail=clamp((62-y)/38)
     if(waist){
       const flap=fade(y,65,87)*fade(y,111.82,106.63)*fade(z,1,11)
       return [['Pelvis',waist*(1-flap)],[l+'Skirt',(1-waist)*front*(1-flap)],[l+'Train',(1-waist)*(1-front)*(1-flap)],[l+'Gusset',flap]]
     }
     return [[l+'Skirt',front*(1-tail)],[l+'Hem',front*tail],[l+'Train',(1-front)*(1-tail)],[l+'TrainHem',(1-front)*tail]]
   }
   function panel(u,v,d=0){
     const t=1-v,a=lerp(.417+.352*t,PI-.057,u)
     const radius=15.9+t*18.18+.94*sin(t*PI)
     const r=(.16+.88*fade(v,1,.61))*(sin(7*a-v*1.23)+.61*cos(11*a+v*3.5))
     const bottom=16.34+17.76*fade(u,0,.498)+3.65*u
     const y=lerp(bottom,111.7,v)
     const x=s*(radius+r+d)*sin(a)
     const z=cos(a)*(14.61+5.12*t+d+.71*r)-2.2*t**2+.18
     const f=.79+.11*r+.099*sin(9*a+v*1.9)
     return [x,y,z,u,v,f,f,f]
   }
   add(l+'Haori',7,cloth,grid(35,35,panel,false,s<0),drape)
   add(l+'Lining',7,teal,grid(35,35,(u,v)=>panel(u,v,-.42),false,s>0),(x,y,z,i)=>drape(...panel(i%36/35,Math.floor(i/36)/35)))
   const trims=[]
   for(const [a,b] of [[0,.021],[.988,1]]){
     trims.push(grid(4,40,(u,v)=>panel(lerp(a,b,u),v,.18),false,s<0))
     trims.push(grid(3,40,(u,v)=>panel(a?1:0,v,-.42+u*.67),false,(s>0)!==!!a))
   }
   trims.push(grid(36,3,(u,v)=>panel(u,0,-.44+.55*v),false,s>0))
   for(const [offset,scale] of [[.37,.24],[.478,.27]]){
     trims.push(grid(24,3,(u,v)=>panel(.015+u*.359,offset+scale*(1-u)+.039*v*(1-u*.72),.23),false,s<0))
   }
   trims.push(grid(5,25,(u,v)=>panel(.004+.09*u*(1-v),v*.45,.23),false,s<0))
   add(l+'WhiteBorders',7,ivory,trims,drape)
   const curls=[[[.064,.455],[.107,.405],[.121,.36],[.19,.273],[.288,.14],[.334,.078]],
    [[.137,.346],[.133,.389],[.103,.411],[.079,.386],[.103,.375],[.106,.39]],
    [[.264,.177],[.245,.161],[.19,.145],[.144,.098]],
    [[.315,.117],[.33,.203],[.278,.234],[.218,.209],[.253,.19],[.256,.214]]]
   add(l+'WindScrolls',7,gold,curls.map(pts=>tube(pts.map(([u,v])=>panel(u,v,.31).slice(0,3)),.218,6,26)),drape)
 }
 // Saikaze is one rigid spear. The grip slides along its axis without changing either end.
 const [px,py,pz]=pole
 const spear=(name,material,g)=>add(name,8,material,(Array.isArray(g)?g:[g]).map(m=>m.translate(px,py,pz)),'Saikaze')
 const lathe=(rows,n=24)=>grid(n,rows.length-1,(u,v)=>{
   const [y,r]=rows[Math.round(v*(rows.length-1))],a=tau*u
   return [sin(a)*r,y,cos(a)*r]
 },true)
 spear('Staff',shaft,lathe([[-113,1.35],[-49,1.317],[0,1.36],[46,1.321],[60.72,1.4]]))
 spear('Ferrule',gold,lathe([[-119,.008],[-114.58,2.03],[-114.38,2.14],[-114.15,2.05],[-113.84,1.72],[-112,1.61],[-111.41,1.76],[-111.21,1.42]]))
 spear('Socket',steel,lathe([[56.63,1.42],[58.11,1.91],[61.77,1.92],[65.7,2.47],[68.28,1.81],[69.53,1.47]]))
 const details=[],gilt=[]
 for(const h of [-113.6,-111.7,6.72,56.94,59.47,64.62,65.41]){
   const w=h>59?1.9:1.36
   details.push(lathe([[h-.48,w],[h-.26,w+.39],[h+.25,w+.39],[h+.49,w]]))
 }
 for(const a of [0,PI*.5,PI,PI*1.5]){
   const axis=(v,r,z)=>[r*sin(a+v),z,r*cos(a+v)]
   gilt.push(tube([axis(-.82,2.35,64.77),axis(0,2.51,67.62),axis(.82,2.35,64.77)],.21,7,9))
   gilt.push(tube([axis(-.63,2.1,61.28),axis(0,2.25,63.51),axis(.64,2.15,61.69)],.18,7,9))
 }
 for(const h of [-111,-23,43]){
   for(const f of [0,PI])gilt.push(grid(6,25,(u,v)=>{
     const a=f+v*5.49+.91*u
     return [1.39*sin(a),h+v*10.71,1.39*cos(a)]
   },false,true))
 }
 spear('Knurl',gold,details.concat(gilt))
 const leaves=[],ridges=[],edgesBlade=[]
 const sides=[[65.5,.01,1.96],[68.45,.028,1.95],[71.54,.676,2.51],[75.82,1.08,3.91],[81.85,.87,3.77],[86.93,.097,3.34],[87.42,0,3.29],[96,.001,1.95],[106.6,0,.006]]
 function leaf(s,f,u,v){
   const y=lerp(65.5,106.6,v),[inner,outer]=sample(sides,y)
   const d=(.17+.76*sin(PI*clamp(.35+u*.65)))*pow(1-v,.49)
   return [s*lerp(max(0,inner),outer,u),y,d*f]
 }
 for(const s of both){
   for(const f of both){
     leaves.push(grid(9,48,(u,v)=>leaf(s,f,u,v),false,s!==f))
     edgesBlade.push(grid(3,48,(u,v)=>{const p=leaf(s,f,.787+u*.213,v);p[2]+=.037*f*(1-v);return p},false,s!==f))
     if(s===f)ridges.push(grid(4,48,(u,v)=>{const p=leaf(s,f,u*.46,v);p[2]+=.037*f*(1-v);return p},false,s!==f))
   }
   for(const edge of [0,1])ridges.push(grid(3,48,(u,v)=>{const p=leaf(s,1,edge,v);p[2]*=(u*2-1);return p},false,(s>0)===!!edge))
 }
 spear('Willow',silver,leaves)
 spear('Fuller',steel,ridges)
 spear('HonedEdge',frost,edgesBlade)
 spear('Knot',silk,[ellipsoid(-1.77,60.38,1,.97,1,1.21,13),tube([[-1.79,60.38,1],[-.63,60.72,2.17],[1.38,61.69,1.78]],.36,6,11)])
 for(const i of [0,1]){
   const length=i?6.4:10
   const rw=(x,y)=>{
     const k=clamp((py+60.4-y)/length,0,5),j=min(4,Math.floor(k))
     return mix('Ribbon'+i+j,'Ribbon'+i+(j+1),k-j)
   }
   function ribbon(u,v){
     const angle=2.57*PI*v+i*.78,w=lerp(1.49,3.28,fade(v,0,.23))*(1-.92*fade(v,.86,1))*(u-.5)
     const color=.819+.181*cos(angle-.23)
     return [px-1.8+w*cos(angle),py+60.4-v*length*6,pz+1+w*sin(angle),u,v,color,color,1]
   }
   add('Streamer'+i,8,silk,grid(7,44,ribbon,false,true),rw)
   add('Selvedge'+i,8,silver,tube(edge(v=>ribbon(0,v),44),.068,5,44),rw)
 }
 const original=[{name:'Idle',duration:4},{name:'Tassels',duration:5.4}].map(t=>({...t,apply(){}}))
 const keepers=parts.filter(p=>Object.keys(p.shapes).length)
 function reset(b,morph){
   for(const j of Object.values(b)){j.position.copy(j.rest);j.quaternion.identity()}
   for(const p of keepers)morph[p.name]=Object.keys(p.shapes).map(()=>0)
 }
 return {bones,parts,materials,original,reset}
}
