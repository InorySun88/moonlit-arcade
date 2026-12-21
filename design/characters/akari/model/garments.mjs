import {PI,tau,cos,sin,grid,rings,fade,lerp,sample,exp,clamp} from '../../../../dist/geometry.js'
import {sides,side} from './rig.mjs'
import {series,ring,sq,colorAt,uv,mix} from './mesh.mjs'

const body=[
 [85,12,8.5,-.6],[90,14.59,10,-.55],[94,14.11,9.85,-.81],[98.4,12.81,9.39,-.98],
 [102,10.71,8.51,-.78],[106,9.13,7.48,-.38],[109.5,8.46,7.05,-.22],
 [113,8.73,7.25,-.12],[116.3,9.76,7.7,.32],[118.3,11.02,8.41,.89],
 [120.24,12.3,9.34,1.26],[122.95,13.12,9.78,1.64],[124.98,13.16,9.67,1.49],
 [126.27,12.93,9.32,1.27],[128.44,12.61,8.51,1.01],[130.62,13.05,7.38,.64],[132.97,14,5.45,-.34],
 [133.98,13.3,4.75,-.47],[134.85,9.31,4.15,-.53],[135.99,5.05,3.84,-.55],
 [137.1,3.81,3.49,-.66],[139.15,3.44,3.35,-.69],[141.81,3.56,3.3,-.78],[144.63,3.74,3.27,-.84],[148.9,3.73,3.12,-.82]]
const chest=[[115.64,0],[116.88,.145],[118.31,.528],[119.92,.748],[122.05,.862],[123.97,.878],
 [126.33,.883],[128.44,.813],[130.03,.617],[131.58,.303],[133.71,0]]
const dip=122.06,offset=.046
const rising=x=>dip+7.12*(x-offset),falling=x=>dip+14.75*(offset-x)
export function shape(a,y,d=0,cloth=0){
  const [w,h,z]=sample(body,y),x=sin(a),c=cos(a),f=fade(c,0,.58)
  const m=Math.abs(x),bust=sample(chest,y)[0]*f
  // The silk bridges the centre line while the exposed skin recedes into it.
  const volume=4.5*exp(-sq((m-.512)/.452))+1.09-(1.56-1.51*cloth)*exp(-sq(m/.089))
  const collarbone=(.27*exp(-sq((y-132.3-1.66*m)/.47))-.17*exp(-sq((y-133-1.66*m)/.52)))*fade(m,.04,.52)
  const throat=.18*exp(-sq((m-.25-.065*(y-136))/.09))*fade(y,132.5,136)
  const clothFold=cloth*(.18*sin(3.3*x+.96*y)+.13*sin(y*3-5*x+.4*c))*exp(-sq((y-114)/5.9))
  return [x*(w+d+clothFold),y,z+(c>0?c**.79:c)*(h+d+clothFold)+bust*volume+(collarbone+throat)*f]
}
function edge(a){
  const x=sin(a),c=cos(a)
  const low=rising(x),high=falling(x)
  return lerp(134.43-5.92*fade(x,-.3,.96),Math.min(135.48-.96*x*x,Math.max(low,high)),fade(c,-.17,.45))
}
export function jacket(A,R){
  const {put,line}=A.layer('Jacket')
  const {gold,red,ox,silk,richSkin,trunk}=A
  // The collarbone, throat and upper back continue under the lapped neckline.
  const skin=grid(160,92,(u,v)=>shape((u-.5)*tau*(.39+2.44*sq(u-.5)),lerp(117.8,148.43,v),-.075),true)
  put(colorAt(skin,(x,y,z)=>{
    const collar=132.41+.124*Math.abs(x)
    const edge=.16*exp(-sq((y-rising(x/13))/1.32))+.12*exp(-sq((y-falling(x/13))/1.44))
    const centre=.37*exp(-sq(x/(.43+.049*sq(y-125)))-sq((y-124.8)/4.27))
    const curve=.083*exp(-sq((y-130.93+.04*sq(Math.abs(x)-5.7))/1.58))+.076*fade(Math.abs(x),7.3,12.12)
      -.126*exp(-sq((Math.abs(x)-5.59)/2.87)-sq((y-128.09)/2.16))
    const occ=clamp(.33*fade(y,134.9,139.8)+.18*fade(z,1,-3.8)+fade(z,1,4)*(
      .17*exp(-sq((y-collar-.69)/.54))+.16*exp(-sq(x/2.26)-sq((y-132.9)/.72))
      -.084*exp(-sq((y-collar)/.42))+fade(z,5,10)*(.106+centre+curve)+edge))
    return [1-occ*.51,1-occ*1.22,1-occ*1.09]
  }),richSkin,(x,y)=>y>138.9?[R.neck,R.head,fade(y,139.1,145.6)]:trunk(x,y))
  function fabric(u,v,extra=0){
    const a=(u-.5)*tau,y=lerp(99.68,edge(a),v)
    const p=shape(a,y,.3+extra,1)
    return [...p,...uv(2*a,(135-y)/39)]
  }
  put(grid(136,76,fabric,true),silk,trunk)
  put(grid(108,14,(u,v)=>fabric(u,.77+.23*v,-.23),true,true),ox,trunk)
  put(grid(132,4,(u,v)=>mix(fabric(u,1),fabric(u,1,-.23),v),true),red,trunk)
  // Lobes of the crossover run continuously from one shoulder to the other.
  // The upper panel covers the lower fold and is bound on both sides.
  function band(a,v){
    const crossing=fade(a,.103,.046)
    const height=lerp(edge(a),rising(sin(a))-3.35*sq(Math.min(0,a)),crossing)
    const y=height-(1-v)*(4.24+.94*cos(a))
    const d=.48+.19*crossing+.125*sin(PI*v)
    return [...shape(a,y,d,1),...uv(3*a+.24*y,.61-.18*v)]
  }
  for(const [a0,a1,under] of [[-PI,.147,true],[-1.14,PI,false]]){
    function lap(u,v){
      const a=lerp(a0,a1,u)
      if(!under)return band(a,v)
      const y=edge(a)-(1-v)*4.36-.55*fade(a,.019,.145)
      return [...shape(a,y,.52+.08*sin(PI*v),1),...uv(2*a+.034*y,.65-.17*v)]
    }
    const count=122
    put(grid(count,12,(u,v)=>lap(u,.72*v)),silk,trunk)
    put(grid(count,5,(u,v)=>{const p=lap(u,.72+.28*v);return [...p.slice(0,3),.56+.16*v,.12+.72*u]}),silk,trunk)
    for(const v of [0,.72,1])line(series(count,u=>lap(u,v)),v===.72?.083:.069,gold,trunk,7,count*2)
  }
  for(const s of sides){
    line(series(38,t=>shape(s*(.66+.19*sin(t*PI)),lerp(111,118.16,t),.365,1)),.055,A.leather,trunk)
  }
  // Short outer peplum. Three pieces overlap under the belt; rolled edges expose lining.
  for(const [a0,a1,offset,peak,bottom] of [[-2.85,-.32,.86,-.66,91.4],[-.43,1.26,.59,-.22,89.6],[.46,2.85,.92,.71,92.6]]){
    function panel(u,v,e=0){
      const a=lerp(a0,a1,u)+.067*(1-v)
      const y=lerp(Math.min(99,bottom+Math.abs(a-peak)*(a<peak?5.2:4.3)),104.6,v)
      const point=shape(a,y,offset+(1-v)*.49+e)
      return [...point,...uv(1.9*a+1.31,.62+.35*(1-v))]
    }
    put(grid(42,21,panel),silk,R.pelvis)
    put(grid(42,20,(u,v)=>panel(u,v,-.195),false,true),ox,R.pelvis)
    line(series(51,u=>panel(u,0)),.1,gold,R.pelvis)
    for(const u of [0,1])line(series(14,v=>panel(u,v)),.094,gold,R.pelvis)
  }
}

// Both leather tabs reach over the outer layer of the tails.
export const anchor=(s,rear)=>rear?[s*11.78,102.06,-8.17]:[s*11.54,102.68,7.19]
export function belt(A,R,parts){
  const {put,line,rim,bead}=A.layer('Harness')
  const {gold,leather,cord,red,bronze,ox,seam,silk}=A,b=R.pelvis
  function wrap(a,t,extra=0){
    const y=lerp(103.2-2.96*Math.abs(sin(a)),112.84+.7*sin(a)**2,t)
    return [...shape(a,y,.68+extra),...uv(2*a,.52+.44*(1-t))]
  }
  put(grid(100,23,(u,v)=>wrap((u-.5)*tau,v),true),silk,b)
  for(const v of [0,1])rim(a=>wrap(a,v),.16,leather,b,84)
  for(const s of sides){
    // Back stay and five pairs of eyelets beneath the crossed load straps.
    const hole=(side,j)=>shape(PI+.141*side,104.65+j*1.8,1)
    for(let j=0;j<5;j++){
      const c=hole(s,j)
      bead(c,.23,.23,.108,bronze,b)
      bead([c[0],c[1],c[2]-.087],.14,.14,.08,A.black,b)
      if(j<4)line([c,hole(-s,j+1)],.092,cord,b,7,7)
    }
    line([shape(PI+.217*s,103,.88),shape(PI+.21*s,107,.8),shape(PI+.22*s,113,.95)],.11,leather,b)
    function strap(a,v,off=0){
      const y=103.9+2.37*s*sin(a)+.85*cos(2*a)+(2*v-1)*.93
      const d=(s<0?1.04:1.37)+.19*sin(PI*v)+off
      return shape(a,y,d)
    }
    put(grid(120,6,(u,v)=>strap((u-.5)*tau,v),true),leather,b)
    for(const v of [.05,.94])rim(a=>strap(a,v,.052),.064,seam,b,100)
    for(let i=0;i<21;i++)bead(strap(tau*i/21,.5,.039),.143,.143,.143,bronze,b)
    const eye=anchor(s,false)
    const ringAt=(x,y,z)=>[eye[0]+x,eye[1]+y,eye[2]+z]
    rim(a=>ringAt(cos(a)*1.03,sin(a)*1.54,-s*.76*cos(a)),.186,gold,b,25)
    const lip=shape(.981*s,106.48,1.54)
    bead(lip,.61,.61,.55,bronze,b)
    bead([lip[0]+s*.32,lip[1],lip[2]+.32],.34,.34,.34,gold,b)
    line([lip,ringAt(-.65*s,2.49,-.35),ringAt(-.09*s,1.45,.08),ringAt(0,.22,.11)],.55,leather,b)
    bead(ringAt(0,.72,.59),.25,.25,.13,gold,b)
    const p=parts[+(s>0)]
    const rear=anchor(s,true)
    put(p.Swivel.clone().rotateY(-s*.7).translate(...rear),bronze,b)
    bead(shape(s*2.12,105.8,1.42),.64,.66,.61,bronze,b)
    line([shape(s*2.12,105.8,1.42),[s*11.14,104.06,-7.66],[rear[0],rear[1]+.3,rear[2]]],.57,leather,b)
    bead([rear[0],rear[1]+1.36,rear[2]-.34],.245,.25,.22,gold,b)
  }
  function braid(a,angle){
    return shape(a,108.66+.84*sin(a)**2+.385*sin(angle),1.46+.385*cos(angle))
  }
  for(let j=0;j<3;j++)line(ring(276,a=>braid(a,22*a+tau*j/3)),.404,j===2?red:cord,b,8,384,true)
  // Two rings, four knotted loops and two independently weighted lengths of silk.
  for(const L of R.limbs){
    const {s,tassel}=L
    rim(a=>[s*2.12+1.02*cos(a),108.66+1.04*sin(a),9.275],.191,gold,b,26)
    for(const h of [-1,1]){
      line([[0,108.66,9.83],[.68*s,108.66+h*.91,9.89],[1.58*s,108.66+h*.78,9.75],
        [1.34*s,108.66+h*.15,9.92],[0,108.66,10.23]],.242,cord,b,9,34)
    }
    const x=s<0?-.39:2.61,y=s<0?104.2:99.1,z=s<0?11.17:12.21
    line([[s*.27,108.48,9.84],[s*.43,106.75,10.72],[x, y,z]],.26,cord,tassel)
    bead([x,y-.14,z],.73,.91,.73,cord,tassel)
    for(const v of [-.43,-.72])rim(a=>[x+.69*sin(a),y+v,z+.69*cos(a)],.123,gold,tassel,24)
    put(rings([[y-6.55,1.26],[y-3.9,.99],[y-2,.78],[y-.63,.49]],42,18,
      (a,h,w)=>[x+sin(a)*(w+.053*sin(19*a)),h,z+cos(a)*(w+.053*sin(19*a))]),cord,tassel)
    for(let j=0;j<23;j++){
      const a=tau*j/23
      line([.7,2,4,6.57+.2*sin(j*19)].map((d,i)=>[x+sin(a)*[.51,.8,1.02,1.27][i],y-d,z+cos(a)*[.51,.8,1.02,1.27][i]]),.066,j%3?red:ox,tassel,5,9)
    }
  }
  bead([0,108.61,10.22],.42,.58,.34,gold,b,16)
}

export function swallowtails(A,R){
  for(const {s,tail,tip} of R.limbs){
    const {put,line}=A.layer(side(s)+'Tail')
    const bind=(x,y)=>y>91?[tail,R.pelvis,fade(y,91,102)]:[tip,tail,fade(y,65,85)]
    // A curved textile wedge around each hip. The front and the back close
    // independently; the dark return follows the inside of the same taper.
    const section=[[0,104,12.67,10.11,.38,2.89,.62,-.28],[.16,96.8,15.48,11.43,.49,2.75,.7,-.46],
      [.35,88.2,17.23,11.82,.68,2.6,.42,-1.11],[.59,77.9,18.9,10.61,.96,2.35,.1,-1.9],
      [.83,66.9,21.23,8.6,1.28,2.15,0,-3.1],[1,59.91,22.76,6.1,1.618,1.626,0,-3.78]]
    function flap(u,v,d=0){
      const [y,w,depth,F,B,extra,z]=sample(section,v),a=lerp(F,B,u)
      const wave=.48*sin(u*PI*4+v*3)*sin(PI*v)
      const x=s*(w+d+extra+wave)*sin(a)
      const zz=z+(depth+d+wave+2.14*fade(-cos(a),.09,.8)*fade(v,.03,.27)*fade(v,.63,.39))*cos(a)
      const tu=u<.5?.758+.229*u*2:.758+.229*(1-u)*2
      return [x,y,zz,tu,.025+.95*v]
    }
    put(grid(46,64,flap),A.silk,bind)
    line(series(48,u=>flap(u,0)),.1,A.bronze,bind,7,54)
    put(grid(46,48,(u,v)=>flap(u,v,-.19),false,true),A.ox,bind)
    for(const u of [0,1]){
      put(grid(52,3,(v,t)=>flap(u,v,-.2*t)),A.bronze,bind)
      line(series(62,v=>flap(u,v)),.124,A.gold,bind,7,74)
      line(series(62,v=>flap(u?.962:.038,v,.058)),.044,A.gold,bind,5,69)
    }
  }
}
