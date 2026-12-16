import * as T from './vendor/three.js'
import {V,PI,tau,cos,sin,abs,max,min,sqrt,exp,pow,lerp,clamp,fade,grid,rings,ellipsoid,tube,join,random,sample} from './geometry.js'
import {dressHair} from './hair.js'
import {sculptHead} from './face.js'

export const portraitMaps=['anime','pearl','study-a01-bow','study-c01-bodice','study-c02-sleeves','study-c03-skirt','study-c04-boots','study-a02-collar','study-a03-bat','study-a04-filigree','study-a05-sleeve-pin']
const sq=x=>x*x

export function fingers(s,hx,closed,saya=false){
  const pieces=[]
  for(let j=0;j<4;j++){
    const size=[5.48,6.81,7.16,6.74][j],width=[.594,.671,.702,.679][j]
    pieces.push(grid(18,24,(u,v)=>{
      const a=u*tau,t=1-v
      const r=width*sqrt(max(.0001,1-sq(max(0,t-.867)/.133)))*(1.116-.19*t+.062*cos(14*t))
      let x=hx+s*(.28+.24*t-(2.21-.18*j)*t*t+.079*j-.14*sq(j-1.8))+r*sin(a)
      let y=88.19+.17*sq(j-1.91)-size*t
      let z=.72+1.46*j+t*(j-1.5)*.34+.21*t+r*cos(a)
      if(closed){
        const angle=-.062+(size*.406+.215-(saya?.432:0))*t
        const outer=(saya?3.11:1.49)+width*.893+s*r*sin(a)
        x=s*(19.51-(saya?2.56:1.67)+outer*cos(angle))
        y=95.3-(saya?6.66:6.52)-((saya?1.96:1.49)+width*.91+s*r*sin(a))*sin(angle)
        z=.86+1.423*j+.077*t*(j-1)+r*cos(a)
      }
      const bed=fade(t,.758,.834)*(1-fade(t,.938,.972))*fade(s*sin(a),.52,.88)
      const shade=1-.18*cos(a)**4-.077*exp(-sq((t-.482)*21))-.071*t
      return [x,y,z,u,v,shade+.037*bed,shade-.054*t-.108*bed,shade-.06*t-.075*bed]
    },true))
  }
  const reach=saya?1.81:0
  const thumb=new T.CatmullRomCurve3((closed?
    [[.53,93.57,3.04],[1.02,91.55,4.32],[2.24+.27*reach,90.78,5.34],[3.44+.72*reach,89.74,5.73],[3.84+reach,88.13,5.62],[3.76+reach,87.34,4.39]]:
    [[.46,93.57,3.08],[.89,91.81,4.67],[1.28,90.55,5.93],[1.73,89.24,6.48],[1.92,87.04,6.971],[1.91,85.35,6.96]])
    .map(([dx,y,z])=>V(hx-s*dx,y,z)))
  const frames=thumb.computeFrenetFrames(26,false)
  pieces.push(grid(18,26,(u,v)=>{
    const t=1-v,a=tau*u,i=Math.round(t*26),width=(1.48-.8*fade(t,.14,.63))*sqrt(max(.0001,1-sq(max(0,t-.92)/.08)))
    const center=thumb.getPointAt(t).addScaledVector(frames.normals[i],width*cos(a)).addScaledVector(frames.binormals[i],width*sin(a))
    const shade=1-.092*exp(-sq((t-.72)*32))-.04*t
    return [...center.toArray(),u,v,shade,shade-.058*t,shade-.067*t]
  },true,true))
  return join(pieces)
}

const corsetRows=[[110.8,12.84,9.88,0,157],[114.3,12.21,9.31,0,170],
  [117.7,10.74,8.62,0,153],[122.8,8.51,7.22,0,118],[125.7,8.23,7.09,0,117],
  [131.2,9.33,8.04,.44,155],[134.31,10.53,9.18,.97,182],
  [137.41,11.93,10.25,1.22,195],[140.1,11.35,9.21,1.14,188],[144.26,9.4,7.73,.25,151]]
export function corset(a,v){
  const S=sin(a),C=cos(a),fr=fade(C,0,.4),m=abs(S)
  const hem=111.22+6.14*m, top=144.18-2.44*exp(-sq(S/.23))-3.23*pow(m,4)-(1-fr)*1.43
  const y=lerp(hem,top,v), [w,d,z,r]=sample(corsetRows,y), round=exp(-sq((y-137.4)/4.39))*fr
  const depth=z+C*d+round*(2.62*exp(-sq((m-.5)/.41))-.66*exp(-sq(m/.106)))
  const ty=lerp(655-139*m,90-21*sin(m*PI),v)
  return [S*w,y,depth,(360+S*r)/720,1-ty/720]
}

export function createYinling(tex,kit){
  const root=new T.Group(), rig=new T.Group(),groups=new Map(),bones=[],base=[]
  const arms=new Map(),body=[]
  let batch=groups,eyesOnly=false
  const eyes={value:V()},rand=random(520),both=[-1,1]
  root.add(rig)
  function bone(name,parent,x,y,z=0){
    const b=new T.Bone()
    b.name=name
    b.i=bones.length
    base.push(V(x,y,z))
    bones.push(b)
    b.position.copy(base[b.i])
    if(parent)b.position.sub(base[parent.i])
    ;(parent||rig).add(b)
    return b
  }
  const hips=bone('pelvis',null,0,99), spine=bone('spine',hips,0,116),
    chest=bone('ribs',spine,0,133),neck=bone('neck',chest,0,150),head=bone('head',neck,0,156)
  const limbs=both.map(s=>{
    const side=s<0?'right':'left'
    const thigh=bone(side+' thigh',hips,s*7.97,96,-.7),shin=bone(side+' shin',thigh,s*8.12,54,1.4)
    const foot=bone(side+' foot',shin,s*8.25,11,-1)
    const arm=bone(side+' arm',chest,s*12.78,146.64),elbow=bone(side+' elbow',arm,s*16.47,118,-2.14)
    const hand=bone(side+' hand',elbow,s*19.51,95.3,1.81)
    const lock=bone(side+' sidelock',chest,s*8.51,146,7)
    const tail=bone(side+' tail',hips,s*13.81,109,-4.18),tip=bone(side+' tip',tail,s*20.81,77,-7)
    return {arm,elbow,hand,thigh,shin,foot,tail,tip,lock,s,plant:V(),planted:false,goal:V()}
  })
  const grip=limbs[0].hand
  const hairRoot=bone('nape',head,0,160.57,-8),hairMid=bone('hair',hairRoot,0,145,-13),hairTip=bone('ends',hairMid,0,124,-16)
  function add(g,m,joint){
    const p=g.attributes.position,ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4)
    for(let i=0;i<p.count;i++){
      // Share the deltoid's shading frame across the shoulder and upper arm.
      const x=p.getX(i),h=p.getY(i),w=abs(x)
      if(m===skin&&h>140&&w>5.2){
        const a=fade(h,140,145)*fade(w,5.2,10.34)
        p.setY(i,h+1.1*a)
        const n=g.attributes.normal
        const shoulder=V(Math.sign(x)*(w-11.48)*.73,(h-143.87)*.61,p.getZ(i)+.39).normalize()
        const normal=V().fromBufferAttribute(n,i).lerp(shoulder,a).normalize()
        n.setXYZ(i,normal.x,normal.y,normal.z)
      }
      const item=joint.isBone?joint:joint(p.getY(i),p.getX(i),p.getZ(i))
      if(item.isBone){ids[i*4]=item.i;weights[i*4]=1}
      else {
        ids[i*4]=item[0].i;ids[i*4+1]=item[1].i
        const remaining=1-item[2],curl=item[4]??0
        weights[i*4]=remaining*(1-curl)
        weights[i*4+1]=item[2]
        if(item[3]){
          ids[i*4+2]=item[3].i
          weights[i*4+2]=remaining*curl
        }
      }
    }
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights,4))
    if(!batch.has(m))batch.set(m,[])
    batch.get(m).push(g)
  }
  const torso=y=>y>143?[chest,neck,fade(y,145,152)]:y>124?[spine,chest,fade(y,126,140)]:[hips,spine,fade(y,106,121)]
  const front=(y,x)=>[limbs[x<0?0:1].lock,head,fade(y,142,158)]
  const curls=both.map(s=>bone((s<0?'right':'left')+' curls',hairMid,13*s,131,-15))
  const hair=(y,x)=>y>154?[hairRoot,head,fade(y,154,162)]:y>135?[hairMid,hairRoot,fade(y,136,154)]:
    [hairTip,hairMid,fade(y,106,135),curls[x<0?0:1],fade(abs(x),4,14)]
  const standard=(color,roughness=.58,metalness=0,other={})=>new T.MeshStandardMaterial({color,roughness,metalness,...other})
  const print=(map,roughness=.55,metalness=0,c=0xffffff,opts={})=>standard(c,roughness,metalness,{map,side:T.DoubleSide,...opts})
  const skin=standard(0xfaddd7,.78),gold=standard(0xf6c384,.275,.69),ruby=standard(0xb60928,.17,.34,{emissive:0x41030d})
  const digits=both.map(()=>standard(0xfaddd7,.62,0,{vertexColors:true})),grasp=[]
  const leather=standard(0x251f25,.4,.14), silk=standard(0x670d1c,.67,.07,{side:T.DoubleSide})
  const lace=print(tex.collar,.66,.035,0xfff9ff,{emissive:0x68565e}),dark=standard(0x0d0a12,.61),tights=standard(0x432c29,.57,.09)
  tights.onBeforeCompile=shader=>{
    shader.vertexShader='varying float height;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nheight=position.y;')
    shader.fragmentShader='varying float height;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
      float sheen=max(0.,dot(normalize(vViewPosition),normal));
      float edge=pow(1.-sheen,2.);
      float weave=.5+.5*sin(height*43.);
      outgoingLight*=.65+.27*sheen-.16*smoothstep(78.,83.,height)+.017*weave;
      outgoingLight+=vec3(.023,.016,.014)*edge;
      #include <opaque_fragment>
    `)
  }
  const legMat=print(tex.boots,.42,.15), sleeve=print(tex.sleeves,.58,.08),bat=print(tex.bat,.43,.33,0xd4c3aa,{alphaTest:.4})
  const appliqué=print(tex.pin,.33,.5,0xffffff,{alphaTest:.45})
  function trinket(x,y,z,size,joint){
    add(kit.jewel.clone().scale(size*1.2,size*1.2,size*1.2).translate(x,y,z),gold,joint)
    add(kit.jewel.clone().scale(size,size,size).translate(x,y,z+size*.25),ruby,joint)
  }
  sculptHead({tex,head,add,eyes,skin,rand})
  // Neck and shoulders flow into the top of the corset.
  add(rings([[130,7.88,6.36,0],[136,9.24,6.95,.5],[140,10.29,6.79,.26],[143,12.21,5.61,-.43],[145.5,14.07,5.11,-.5],[147.62,13.49,4.56,-.73],[148.95,10.43,3.91,-.69],[150.19,4.1,3.77,-.61],[153,3.58,3.71,-.61],[158,3.41,3.45,-.28]],62,54,
    (a,y,w,d,z)=>[w*sin(a),y-.45*fade(abs(sin(a)),.52,1)*fade(y,143,148),
      z+cos(a)*d+fade(cos(a),.2,.8)*(2.73*exp(-sq((y-137)/4.4))+.21*exp(-sq((y-146.59-abs(w*sin(a))*.14)/.46)))]),skin,torso)
  // The neckline is built as a ruff, two piping seams, and a separate
  // gathered collar. Each uses the corresponding piece of woven fabric.
  const collar=print(tex.collar,.64,0,0xfffcff), piping=standard(0xffeeef,.61,.12)
  function collarPos(a,v){
    const x=sin(a),z=cos(a),k=abs(x),rear=1-fade(z,0,.66)
    const flare=(1-v)**1.81
    const ripple=cos(22*a+.51*sin(6*a))*(.031+.29*flare)
    const w=3.93+4.85*flare+.32*v+ripple
    const d=4.21+2.41*flare+.28*v+ripple
    const y=lerp(146.58-1.04*sin(k*PI)**2+.23*cos(22*a)+3.65*rear,150.51+2.36*k**1.28+rear*.66,v)
    return [x*w,y,-.14+z*d+(.48+1.58*k)*flare,(356+(153-36*v)*x)/720,1-(506-78*k-v*(165-37*k))/720]
  }
  add(grid(188,28,(u,v)=>collarPos((u-.5)*tau,v),true),collar,torso)
  // Lace has a scalloped selvage which stands clear of the lower band.
  add(grid(216,18,(u,v)=>{
    const a=(u-.5)*tau,x=sin(a),c=cos(a)
    const [X,Y,Z]=collarPos(a,.946)
    const wave=sin(19*a+.39*cos(5*a))
    const r=.09+v*(.48+.47*wave)
    return [X+x*r,Y+v*(1.89+.19*wave+.22*sin(38*a)),Z+c*r,
      (347+135*x)/720,1-(344-64*abs(x)-v*45)/720]
  },true),lace,torso)
  for(const h of [.57,.75,.939]){
    const line=Array.from({length:118},(_,j)=>{
      const a=tau*j/118,[x,y,z]=collarPos(a,h)
      return [x+.051*sin(a),y,z+.051*cos(a)]
    })
    add(tube(line,.128,6,144,true),piping,torso)
  }
  add(grid(44,32,(u,v)=>{
    const x=(u-.5)*11.89
    return [x,142.61+v*12.03,7.14-2.93*fade(v,.28,.748)-sq(x)*.042+.28*sin(PI*v),u,v]
  }),bat,torso)
  skin.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 body;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbody=position;')
    shader.fragmentShader='varying vec3 body;\n'+shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float q=abs(body.x),h=body.y;
      float clavicle=exp(-pow(abs((h-145.19-.13*q)/.44),2.))*smoothstep(2.,5.,q)*(1.-smoothstep(8.,11.,q));
      float shade=.38*exp(-pow(abs((h-154.)/4.3),2.))+.123*exp(-pow(abs((h-141.)/2.31),2.))
        +.2*exp(-pow(abs((h-88.)/3.8),2.))+.063*clavicle;
      shade+=.125*exp(-pow(abs((q-9.8)/2.3),2.))*smoothstep(142.,148.,h);
      diffuseColor.rgb*=vec3(1.-shade*.71,1.-1.19*shade,1.-1.09*shade);
    `).replace('#include <opaque_fragment>',`
      vec3 viewDir=normalize(vViewPosition);
      float rim=1.-max(dot(viewDir,normal),0.);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.922,.898,.898),.414);
      outgoingLight*=1.-.33*pow(rim,4.);
      #include <opaque_fragment>
    `)
  }
  trinket(0,149.1,6.24,.36,torso)
  // UVs follow the corset study's seam and flared hem, with the lacing localized to the sides.
  const bodice=print(tex.bodice,.415,.155,0xffffff)
  add(grid(88,64,(u,v)=>corset((u-.5)*tau,v),true),bodice,torso)
  for(const height of [.006,.998])add(tube(Array.from({length:86},(_,i)=>corset(i*tau/86,height).slice(0,3)),.143,6,96,true),gold,torso)
  const frontGold=print(tex.filigree,.32,.57,0xffdda8,{alphaTest:.26})
  add(grid(48,42,(u,v)=>{
    const [x,y,z]=corset((u-.5)*1.98,v)
    return [x,y,z+.12,u,v]
  }),frontGold,torso)
  trinket(0,140.18,corset(0,.95)[2]+.18,.615,torso)
  trinket(0,114.26,corset(0,.098)[2]+.18,.48,torso)
  for(const s of both){
    const seam=[]
    for(let j=0;j<=18;j++){
      const a=s*(.62+.23*j/18),[x,y,z]=corset(a,j/18)
      seam.push([x+s*.085,y,z+.08])
    }
    add(tube(seam,.09),gold,torso)
  }
  // The skirt continues under the pointed centre of the corset. Its
  // waistband and chain follow the same surface, including during hip motion.
  const skirt=print(tex.skirt,.69,.018,0xc7c2c6)
  const skirtRig=(y,x)=>[hips,limbs[x<0?0:1].thigh,fade(y,105,87)*.69*fade(abs(x),0,6)]
  const folds=[[86,18.31,15.14],[91,17.67,14.46],[97,17.31,13.39],[103,16.31,12.1],
    [108,14.93,10.87],[111,13.49,9.46],[114,11.67,8.56],[118,9.93,7.61],[122,7.9,6.97]]
  function fabric(a,y,offset=0){
    const v=clamp((y-89)/30),s=sin(a),c=cos(a)
    const fl=(.67*cos(a*23+v*.8)+.26*sin(a*37-v*1.7))*(1-v)**1.63+.23*sin(v*27.4+1.59*sin(a)+.87*sin(2*a))*fade(v,0,.32)*(1-fade(v,.41,.79))
    const [w,d]=sample(folds,y),r=offset+fl+sin(6.1*y+1.71*c)*.039
    return [s*(w+r),y,c*(d+r)-.84+.73*v,.5+s*(.141-.057*v),1-(245-174*v)/720]
  }
  function hem(a,v){
    const slit=exp(-sq((a-.83)/.099))
    const low=92.33+1.09*cos(5*a)+.87*sin(11*a)+.58*sin(19*a)+slit*8.36-3.86*fade(-cos(a),0,.87)
    return fabric(a,lerp(low,120,v))
  }
  add(grid(146,44,(u,v)=>hem((u-.5)*tau,v),true),skirt,skirtRig)
  add(grid(68,22,(u,v)=>{
    const a=(u-.5)*2.19-.39
    const low=90.84+7.77*u**2.6+1.08*cos(7*u)+.53*sin(31*u)
    return fabric(a,lerp(low,112,v),.19)
  }),skirt,skirtRig)
  add(rings([[93.56,16.52,12.27,-1.2],[95,16.66,12.38,-.84],[105,15.14,10.97,-.79],[113,11.51,8.61,-.3],[119,8.48,6.7,0]],71,22),dark,skirtRig)
  const sash=print(tex.skirt,.5,.12,0xe48c97)
  const band=(a,v)=>{
    const y=108.25+2.64*v-1.42*sin(a)-.56*cos(a)+.63*cos(2*a)
    const [x,,z]=fabric(a,y,.21+.09*sin(v*PI))
    return [x,y,z,.684+.02*sin(a),.6-.11*v]
  }
  for(let i=0;i<2;i++){
    add(grid(124,9,(u,v)=>{
      const a=(i?.47:0)+u*(i?5.37:tau),[x,y,z,U,W]=band(a,v)
      if(!i)return [x,y,z,U,W]
      const offset=fade(-cos(a),-.12,.33)
      return [x+sin(a)*(.29*offset-.12),y+offset*(1.2-2.79*sin(a)),z+cos(a)*(.32*offset-.13),U,W-.024]
    },true),i?sash:silk,hips)
  }
  for(const s of both)for(const h of [121.89,125.41]){
    const strap=(a,v)=>{
      const y=h+.84*v-.57*cos(a)
      const [w,d,z]=sample(corsetRows,y)
      return [s*(w+.19)*sin(a),y,z+(d+.21)*cos(a)]
    }
    add(grid(32,4,(u,v)=>strap(.82+u*1.45,v)),leather,torso)
    for(const a of [.84,1.63]){
      const [x,y,z]=strap(a,.5)
      add(kit.star.clone().scale(.73,.91,.64).rotateY(s*a).translate(x,y,z),gold,torso)
    }
  }
  const [bx,by,bz]=band(.697,.5)
  add(kit.buckle.clone().rotateY(.76).rotateZ(-.121).translate(bx,by,bz+.28),gold,hips)
  for(let j=0;j<2;j++)for(let i=0;i<=22;i++){
    const t=i/22,a=.71+1.04*t,drop=sin(t*PI)*(j?6.28:3.53)
    const link=kit.link.clone().rotateZ(PI*.5-.88*cos(t*PI)).rotateX(i%2?1.06:0).rotateY(a)
    const [x,y,z]=fabric(a,107-drop-1.06*t,.83)
    add(link.translate(x,y,z),gold,hips)
  }
  const [gx,gy,gz]=fabric(1.23,99.14,.87)
  trinket(gx,gy,gz,1.13,hips)
  for(const {arm,elbow,hand,thigh,shin,foot,tail,tip,lock,s} of limbs){
    const armRig=y=>y>138?[arm,chest,.86*fade(y,142,150)]:y>105?[elbow,arm,fade(y,111.8,123.1)]:[hand,elbow,fade(y,92,99)]
    const legRig=y=>y>83?[thigh,hips,fade(y,86,101)]:y>26?[shin,thigh,fade(y,49,59)]:[foot,shin,fade(y,8.65,16.3)]
    const tails=y=>y>97?[tail,hips,fade(y,98,111)]:[tip,tail,fade(y,66,91)]
    const drape=(u,v,offset)=>{
      const flow=sin(PI*v),a=(u-.5)*3.19-.98+1.24*v+.46*sin(v*PI*2)
      const width=.21+10.39*sqrt(v)*(.85+.21*flow)*(1-.64*fade(v,.74,1))
      const spine=29.86-17.34*v+1.18*flow+2.87*exp(-sq((v-.67)/.169))+2.23*exp(-sq((v-.09)/.108))-.94*exp(-sq((v-.306)/.1))
      const x=s*(spine+(cos(a)*.72-.22)*width+offset*cos(a)+.39*flow*sin(14*u+v)-5.78*exp(-sq((v-.699)/.193)))
      const y=32.65+v*80.62+flow*5.82*sin(a)+1.08*u
      const z=-12.6+v*10.42-5.22*flow+sin(a)*(width+offset)+.79*flow*cos(13.1*u+.8*v)
      const [tx,,tz]=fabric(s*(2.13-u*1.04),110.38,-.52)
      const tuck=fade(v,.849,1)
      return [lerp(x,tx,tuck),y-3.46*tuck,lerp(z,tz,tuck),.512+(u-.51)*.129,.68+v*.198]
    }
    add(grid(26,51,(u,v)=>drape(u,v,-.13)),silk,tails)
    add(grid(26,51,(u,v)=>drape(u,v,.09)),skirt,tails)
    for(const u of [0,1])add(tube(Array.from({length:37},(_,j)=>drape(u,j/36,.09).slice(0,3)),.111,5,41),gold,tails)
    // A pair of folded hip panels turns back to show the wine-coloured lining.
    const flap=(u,v,j,delta=0)=>{
      const f=1-v,a=(u-.38)*1.71+sin(f*2.3)*.43
      const x=s*(11.97+f*(7.9+1.48*j)-.44*sin(f*PI)+
        (2.44+1.34*v)*cos(a)+.49*sin(3.6*PI*u-1.4*v)+delta-2.69*fade(f,.11,.55))
      const y=109.19-f*(21.23+10.04*j+6.11*cos(PI*(u-.5)))-2.18*u
      const z=7.47-6.34*u-12.15*f-7.44*sin(a)-2.56*j
      const [tx,,tz]=fabric(s*(.84+.99*u),y,-.26+.36*j+delta)
      const tuck=fade(v,.633,1)
      return [lerp(x,tx,tuck),y,lerp(z,tz,tuck),.51+(u-.5)*.167,.684+v*.182]
    }
    for(const j of [0,1]){
      add(grid(18,25,(u,v)=>flap(u,v,j)),j?silk:skirt,tails)
      const edge=Array.from({length:27},(_,k)=>flap(.01,k/26,j,.061).slice(0,3))
      add(tube(edge,.083,5,30),gold,tails)
    }
    const [dx,dy,dz]=drape(1,.109,.14)
    add(kit.star.clone().scale(1.08,3.12,1).rotateY(s*.96).translate(dx,dy,dz),gold,tails)
    batch=arms
    const ax=y=>s*(12.79+.129*(145.62-y))
    const az=y=>y>118?(y-145.62)*.078:-2.154+(118-y)*.179
    const armRows=[[94,2.12,2.2],[103,2.42,2.7],[114,3.12,3.14],[119,2.86,2.92],[136,3.37,3.74],[143,3.57,3.89],[145.7,3.36,3.83],[147.37,2.77,3.14],[148.11,2.14,2.42],[148.54,1.39,1.7],[148.69,.82,.96],[148.76,.09,.11]]
    add(grid(36,62,(u,v)=>{
      const a=tau*u,y=148.76-54.76*(1-v)**1.77,[w,d]=sample(armRows,y)
      return [ax(y)+w*sin(a)-s*fade(y,143,147)*.58,y,az(y)+d*cos(a)]
    },true),skin,armRig)
    const folds=[[94.3,4.09,4.19,0,653],[95.48,4.55,4.51,0,627],[100,3.08,3.19,0,577],[104,2.94,3.22,0,520],[110,3.75,3.88,0,440],[113,4.03,4.25,0,412],[117.8,3.93,4.04,0,330],[122,3.79,3.96,0,280],[129.6,4.23,4.3,0,190],[134.73,4.84,4.81,0,142],[136.74,4.44,4.5,0,116]]
    add(rings(folds,42,62,(a,y,w,d)=>{
      const k=1+.058*sin(y*2.1+1.8*cos(a))*(.19+.93*exp(-sq((y-117)/6)))+.017*sin(y*.87+a*3)
      const u=(sample(folds,y)[3]-116)/537
      return [ax(y)+w*.883*k*sin(a),y,az(y)+d*.94*k*cos(a),(.36+.025*u)+(.049+.014*cos(5.4*u))*sin(a),1-(116+u*537)/720]
    }),sleeve,armRig)
    for(const [y,r,h] of [[135.61,3.95,5.32],[94.64,3.49,1.7]]){
      const cuff=y>100
      if(cuff)add(grid(98,15,(u,v)=>{
        const a=u*tau,lean=.51*cos(a)+.93*s*sin(a)
        const rr=r+.32+.27*cos(v*12.+a*3)+.21*sin(v*3+a)+.46*v
        const yy=y+h*v+v*(1.52*cos(a+.41)+.41*sin(a*3))-.68*lean
        return [ax(yy)+rr*sin(a),yy,az(yy)+rr*cos(a),.49+.172*sin(a),.29+.171*v]
      },true),lace,armRig)
      for(let j=0;j<2;j++)add(grid(142,9,(u,v)=>{
        const a=u*tau,rr=r+.29+v*(.47+j*.24)+v*(.43*cos(16*a+j)+.17*sin(32*a+.69*v))+.167*j
        const yy=y+.29*j+(cuff?1:-1)*v*(cuff?2.43:h)*(1-.41*j)+.29*sin(a*16)*v
        return [ax(yy)+rr*sin(a),yy,az(yy)+rr*cos(a),.49+.192*sin(a),.31+.146*v]
      },true,!cuff),lace,armRig)
      add(grid(12,15,(u,v)=>{
        const a=s*.84+(u-.5)*1.24,yy=y+(v-.63)*(y>100?8:4)
        return [ax(yy)+(r+.89)*sin(a),yy,az(yy)+(r+.89)*cos(a),.18+.64*u,v]
      }),appliqué,armRig)
    }
    add(ellipsoid(ax(94.32),94.32,az(94.32),3.485,.522,3.818,22),leather,armRig)
    // Relaxed palm, five tapered digits and nail beds.
    const hx=ax(94.3)
    add(rings([[86.87,.45,1.81,2.96,hx+s*.26],[87.74,1.03,3.09,2.94,hx+s*.21],[88.85,1.19,3.22,2.84,hx+s*.14],[90.5,1.38,3.18,2.84,hx],[93.67,1.55,2.51,2.33,hx],[96.84,1.96,2.05,1.89,hx]],25,20),skin,hand)
    // Separate contact shapes for a relaxed hand, a round grip and the oval sheath.
    // The same skinned vertices stay attached to the wrist as the hand opens.
    const neutral=fingers(s,hx,false),shapes=[fingers(s,hx,true)]
    if(s>0)shapes.push(fingers(s,hx,true,true))
    for(const key of ['position','normal'])neutral.morphAttributes[key]=shapes.map(g=>g.attributes[key])
    add(neutral,digits[s<0?0:1],hand)
    batch=groups
    const legRows=[[9,3.01,3.4,-1,8.66],[18,3.67,4.22,-1.61,8.7],[30,4.68,5.68,-1.85,8.81],[40,5.34,6.33,-1.23,8.83],[48,4.36,5.06,.66,8.76],[54,4.68,5.23,1.44,8.68],[58,4.82,5.32,1.57,8.51],[63,5.41,6.42,1.17,8.29],[71,6.8,8.1,.44,8.27],[82,7.43,8.98,.1,8.45],[90,8.11,9.09,-.51,8.34],[97,7.14,8.7,-1,8.22]]
    const leg=(lo,hi,delta,mat)=>{
      add(grid(38,max(4,Math.round((hi-lo)*1.47)),(u,v)=>{
        const a=u*tau, y=lerp(lo,hi,v),[w,d,z,x]=sample(legRows,y)
        return [s*(x-.38)+(w*.868+delta)*sin(a),y,z+(d*.928+delta)*cos(a)]
      },true),mat,legRig)
    }
    leg(75,97,0,skin)
    leg(42,s<0?85:77,.065,tights)
    for(const y of s<0?[84.3]:[84.3,77.3]){
      leg(y-1.51,y+1.51,.24,leather)
      for(const e of [-1.49,1.49])leg(y+e-.12,y+e+.12,.28,dark)
      if(s>0){
        const [,,z]=sample(legRows,y)
        add(kit.buckle.clone().translate(s*8.07,y,8.75+z),gold,legRig)
        add(ellipsoid(s*8.07,y,8.81+z,.14,1.22,.13),gold,legRig)
      }
    }
    const bootRows=[[8.3,3.48,4.48,0],[12.65,3.64,4.25,-.41],[16,3.73,4.36,-.76],[21,4.02,4.71,-.98],[31,4.99,6.01,-1.9],[39.25,5.59,6.32,-1.25],[45.4,5.4,5.84,-.06],[50.56,5.62,6.02,.62]]
    const bx=8.29*s
    add(rings(bootRows,34,46,(a,y,w,d,z,x,v)=>{
      const b=.22*exp(-sq((y-14)/3))*sin(3.5*y+3*sin(a))
      return [bx+(w*.889+b)*sin(a),y,z+(d+b)*cos(a),.327+(.046+.018*v)*sin(a),.32+.59*v]
    }),legMat,legRig)
    const cuff=(a,v)=>[bx+sin(a)*(5.23+.69*v),lerp(42.5+2.41*exp(-sq((abs(a)-.04)/.3))-.69*sin(3*a),51.63-.79*cos(a),v),cos(a)*(6.42+.34*v)+.56*v,.334+.079*sin(a),.763+.124*v]
    add(grid(42,12,(u,v)=>cuff((u-.5)*tau,v),true),legMat,legRig)
    for(let v of [0,1])add(tube(Array.from({length:40},(_,j)=>cuff(tau*(j/40-.5),v).slice(0,3)),.105,5,42,true),gold,legRig)
    add(grid(48,3,(u,v)=>{const a=(u-.5)*tau,[x,y,z]=cuff(a,1);return [lerp(x,bx,v*.39),y-1.4*v,z*(1-.39*v)]},true),leather,legRig)
    trinket(bx,47.1,7.5,.97,legRig)
    // Boot last, swept vamp, thin outsole and supported heel.
    const shoeRows=[[-5.3,.27,1.1,10],[-4.1,2.75,3.16,10.83],[-1.52,3.52,4.57,11.44],[2.42,3.53,4.71,9.61],[6.3,3.67,3.51,6.51],[10.52,4.08,2.62,3.65],[14,4.16,2.29,2.62],[18,3.1,1.8,2.19],[21.11,1.49,1.09,1.54],[22.49,.16,.4,1.48]]
    function last(a,z,h=.0){
      const [w,d,y]=sample(shoeRows,z)
      return [bx+(w*.921+h)*sin(a),y+(d+h)*cos(a),z,.33+sin(a)*.046,.073+.27*(1-z/23)]
    }
    add(grid(32,44,(u,v)=>last(u*tau,lerp(-5.3,22.49,v)),true,true),legMat,foot)
    for(let a of [PI*.67,PI*1.33])add(tube(Array.from({length:32},(_,k)=>last(a,-5+27.34*k/31,.11).slice(0,3)),.133,5,36),gold,foot)
    add(kit.heel.clone().translate(bx,0,-2.13),leather,foot)
    add(ellipsoid(bx,.42,-2.13,.9,.17,.92),gold,foot)
  }
  dressHair({tex,head,hair,front,add,standard,print,rand})
  rig.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(bones)
  for(const set of [groups,arms])for(const [material,parts] of set){
    const mesh=new T.SkinnedMesh(join(parts),material)
    mesh.name='Yinling · '+(material.map?.image?.src?.split('/').pop()||material.color?.getHexString()||'hair')
    if(digits.includes(material))grasp[digits.indexOf(material)]=mesh.morphTargetInfluences
    mesh.frustumCulled=false
    mesh.castShadow=!material.transparent
    mesh.receiveShadow=true
    if(set===groups)body.push(mesh)
    rig.add(mesh)
    mesh.bind(skeleton,new T.Matrix4())
  }
  rig.scale.setScalar(.01)
  let grade=0, phase=.677, stride=0, lean=0, sway=0, trailing=0, sweeping=0
  // Solve the thigh and shin in the pelvis frame, after accounting for
  // the offset from the ankle pivot to the heel or the supporting toe.
  const upper=Math.hypot(42,2.1),lower=Math.hypot(43,2.4)
  const upperRest=Math.atan2(2.1,42),lowerRest=Math.atan2(-2.4,43)
  const inverseHip=new T.Quaternion(),boot=new T.Quaternion(),rot=new T.Euler()
  const ankle=V(),hip=V()
  function sole(pitch){
    return max(11*cos(pitch)-1.7*sin(pitch),10.73*cos(pitch)+19.12*sin(pitch),10.61*cos(pitch)+21.73*sin(pitch),9.93*cos(pitch)+23.5*sin(pitch))
  }
  function positionLeg({s,thigh,shin,foot},x,z,lift,pitch,yaw){
    ankle.set(x-hips.position.x,sole(pitch)+lift-hips.position.y,z-hips.position.z).applyQuaternion(inverseHip)
    hip.copy(base[thigh.i]).sub(base[hips.i])
    ankle.sub(hip)
    const bend=Math.atan2(ankle.x-s*.25,-ankle.y)
    const reach=clamp(ankle.length(),1.01,upper+lower-.015)
    const dir=Math.atan2(ankle.z,Math.hypot(ankle.y,ankle.x))
    const angle=dir+Math.acos(clamp((reach*reach+upper*upper-lower*lower)/(2*reach*upper),-1,1))
    const knee=Math.acos(clamp((reach*reach-upper*upper-lower*lower)/(2*upper*lower),-1,1))
    thigh.rotation.set(upperRest-angle,0,bend,'ZXY')
    shin.rotation.x=knee+lowerRest-upperRest
    boot.setFromEuler(rot.set(pitch,yaw,0,'YXZ'))
    foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(boot)
  }
  // Phase zero is heel strike. Walk and run share the ankle solve, but not
  // the time spent on the ground, the heel recovery or the pelvic rebound.
  function pose(t,dt,speed,turn=0,look=0,tilt=0,ground=null){
    rig.rotation.set(0,0,0);rig.position.set(0,0,0)
    const run=clamp((speed-1.69)/2.46),idle=sin(t*2.16)
    const motion=fade(speed,.027,.638),f=1-exp(-dt*13)
    if(stride<.003)phase=.677
    stride=lerp(stride,motion,1-exp(-dt*(motion>stride?19:14)))
    const walk=clamp(speed/1.69)
    const pace=max(.18,walk/(.56+.44*walk))
    // Shorten the stride on a flight of steps. Use the ramp for cadence
    // and clearance, and the actual stone treads for ground contact.
    const slope=ground?(ground(0,48,false)-ground(0,-48,false))/62:0
    grade=lerp(grade,clamp(slope,-1,1),f)
    const stairs=fade(abs(grade),.01,.76)
    const length=(154*pace+107*run)*(1-.324*stairs)
    const atHeel=(32-11*stairs)*pace-3.1*run
    const advance=dt*100*speed/length
    const step=Math.floor((phase+advance)*2)!==Math.floor(phase*2)
    phase=(phase+advance)%1
    const angle=tau*phase
    lean=lerp(lean,clamp(turn,-1,1)*motion,f)
    sway=lerp(sway,look,f)
    const speedBlend=stride*(.38+.62*run)
    trailing=lerp(trailing,speedBlend,1-exp(-dt*6.6))
    const pickup=speedBlend-trailing,brake=max(0,-pickup)
    sweeping=lerp(sweeping,lean,1-exp(-dt*6))
    for(const hand of grasp){hand.fill(0);hand[0]=stride*(.072+.31*run)}
    const amplitude=stride*pace
    const a=cos(angle+.196)*amplitude,roll=sin(angle-.132)*amplitude
    const float=lerp(-cos(2*angle-.25),cos(2*angle+1.17),run)*amplitude
    const rebound=sin(2*angle-.96+run*.94)*amplitude
    const side=-roll*(2.68-1.39*run)
    hips.position.set(side-2.51*(1-stride)+.29*idle,
      98.21-stride*(3.21+2.26*run)+min(0,grade)*8-7.2*brake+float*(2.26+.882*run)+.06*idle,-1.33*run-7*brake)
    hips.rotation.set(.039*stride+.057*run,a*(.143+.047*run)-.065*(1-stride),
      -.048*(1-stride)-roll*(.057-.023*run)-.007*idle-.043*lean)
    inverseHip.copy(hips.quaternion).invert()
    spine.rotation.set(.014*idle+.022*stride+.103*run+.097*grade+.237*pickup-.029*rebound,-.179*a+.071*(1-stride)-.079*a*run,
      .01*idle+.041*roll-.109*lean+.054*(1-stride))
    chest.rotation.set(-.012*idle+.05*run-.009*stride,.031*sin(.91*t)-(.106+.067*run)*cos(angle-.018)*stride,
      .01*sin(.97*t)+.022*(1-stride)+.033*roll+.017*lean)
    neck.rotation.set(-.015+tilt*.38-.129*run-.138*pickup+.017*rebound,sway*.28+.179*lean,.011*cos(1.28*t)-.012*roll)
    head.rotation.set(tilt*.52+.017*sin(1.56*t)-.048*run-.014*float,
      sway*.72+.042*sin(t*.69)+a*(.14+.09*run)+.081*lean,-.014*sin(.83*t)-.058*(1-stride)+.051*lean)
    const shift=sin(t*1.06+.27*cos(1.24*t))
    eyes.value.set(4.63*Math.tanh(5*shift)+6.72*sway+lean*4,1.4*sin(.57*t),max(0,1-abs((t+.327*sin(t*.56))%4.94-3.78)/.123))
    const heading=root.rotation.y,c=cos(heading),q=sin(heading)
    let lowerBy=0
    for(const leg of limbs){
      const {arm,elbow,hand,thigh,tail,tip,lock,s,plant,goal}=leg
      const p=(phase+(s>0?.5:0))%1,contact=min(.617,(88-28*stairs)/length)
      const u=clamp((p-contact)/(1-contact)),swing=sin(PI*u)
      const land=lerp(-.138,.047,run)
      const pitch=amplitude*(1-.456*stairs)*(land*(1-fade(p,0,.091)+fade(u,.739,.974))+
        (.809+.539*run)*fade(p,contact*(.622-.214*run),contact+.102)*(1-fade(u,.237,.828)))
      const lift=amplitude*lerp(4.07*swing**1.31*(1.41-.82*u),swing**1.97*(30.2-10.84*u),run)
      let yaw=s*lerp(.213+.047*s,.091-.047*run,stride)
      let x=lerp(s*11.84+1.49,s*(4.49-.857*run+1.4*swing),stride)
      let z=lerp(7.21*s+1.63,atHeel+length*(fade(u,0,1)-p)-13.6*run*sin(PI*fade(u,0,.454)),stride)
      // Keep the planted sole in world space through curved paths. Blend out
      // its residual offset on toe-off, and recover from a reversal or a warp.
      const support=ground&&stride>.12&&speed>.085
      if(!support)leg.planted=false
      if(support&&p<contact&&!leg.planted){
        plant.set(root.position.x+(c*x+q*z)*.01,heading+yaw,root.position.z+(c*z-q*x)*.01)
        leg.planted=true
      }
      if(leg.planted){
        const dx=(plant.x-root.position.x)*100,dz=(plant.z-root.position.z)*100
        const grip=fade(stride,.12,.7)*(1-fade(u,0,.336))
        const along=dx*q+dz*c+length*fade(u,0,1)-13.6*run*sin(PI*fade(u,0,.454))
        x+=clamp(dx*c-dz*q-x,-9,9)*grip
        z+=clamp(along-z,-13,13)*grip
        yaw+=clamp(plant.y-heading-yaw,-.537,.537)*grip
        if(p>=contact&&u>=.336)leg.planted=false
      }
      // Roll over the heel, then around the actual ball of the heeled boot.
      const rollZ=((pitch<0?-1.7:21.73)*(1-cos(pitch))+10.61*sin(pitch))*(1-fade(u,.085,.51))
      x+=rollZ*sin(yaw);z+=rollZ*cos(yaw)
      let height=0
      if(ground){
        const cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw)
        const bottom=(d,h)=>{
          const offset=d*cp-h*sp
          return ground(x+sy*offset,z+cy*offset)+h*cp+d*sp
        }
        height=max(bottom(-1.7,11),bottom(19.12,10.73),bottom(21.73,10.61),bottom(23.5,9.93))-sole(pitch)
        // Anticipate the next riser while the foot is airborne.
        if(u&&stairs){
          const ahead=ground(x,z+(grade>0?24:-2),false)
          height=max(height,ahead+stairs*swing**.7*(25-6*run))
        }
      }
      goal.set(x,lift+height,z)
      leg.pitch=pitch;leg.yaw=yaw
      // Both legs share one pelvis. Lower it just enough to reach a planted
      // boot rather than straightening the knee and letting the heel hover.
      hip.copy(thigh.position).applyQuaternion(hips.quaternion).add(hips.position)
      const span=sqrt(max(0,sq(upper+lower-.089)-sq(x-hip.x)-sq(z-hip.z)))
      const weight=1-fade(lift,.1,3.2)
      lowerBy=max(lowerBy,(hip.y-goal.y-sole(pitch)-span)*weight)
      const drive=cos(p*tau-.179)*amplitude,lag=cos(p*tau-.483)*amplitude
      const out=max(0,drive)
      arm.rotation.set(.102+.097*run+.22*pickup+(.376+.549*run)*drive+.036*s*(1-stride),s*(.051-.171*run-.071*stride),
        s*(.091+.009*idle+.081*out+.091*run*out)-.038*roll+.035*lean)
      elbow.rotation.set(-.259-.051*stride-.607*run+(.131+.208*run)*lag+.063*s*(1-stride),s*(.039-.107*run),0)
      hand.rotation.set(.118+.068*lag-.131*run,s*(.367-.199*run+.095*lag)+.11*(1-stride),s*(-.14-.051*lag+.032*idle))
      lock.rotation.set(-.038-.131*stride-.07*float,.046*lean,s*(.019*sin(t*1.8+s)+.033*stride)+.124*lean)
      tail.rotation.set(.044+.048*sin(t*1.63+s)+.167*stride+.312*run+.217*pickup-.074*lag+.043*rebound,.057*idle+lean*.25,
        s*(.012+.026*sin(t*1.7-s)+stride*.058-.084*out)+.167*sweeping)
      tip.rotation.set(.054*sin(t*1.64-s)+.133*drive+.172*trailing-.071*float,-.19*sweeping,.063*cos(t*1.95)+.261*sweeping)
    }
    hips.position.y-=min(14,lowerBy)
    for(const leg of limbs){
      const {x,y,z}=leg.goal
      positionLeg(leg,x,z,y,leg.pitch,leg.yaw)
    }
    hairRoot.rotation.set(.049+.103*stride-.11*tilt+.036*rebound,-sway*.56,.037*sin(t*1.52)+lean*.084)
    hairMid.rotation.set(.054*rebound+.025*sin(t*1.06)+trailing*.224,-.12*a-.163*sweeping,.063*sin(1.54*t-.63)+.069*a+sweeping*.212)
    for(const [i,lock] of curls.entries()){
      const s=both[i]
      lock.rotation.set(.061*sin(t*1.6+s)+.089*float+.102*trailing,.108*a+.067*idle-.148*sweeping,
        .047*sin(t*1.47+s)-.139*roll+s*.174*trailing)
    }
    hairTip.rotation.set(.041*sin(t*1.79)+.12*float+.143*(trailing-run)-.416*brake,.137*roll+.067*idle-.221*sweeping,
      .055*sin(t*1.44-1.42)-.089*roll+.213*sweeping)
    return step&&speed>.23
  }
  pose(0,1,0)
  // Two links to the wrist. Targets are local to the character, including during a turn.
  const shoulder=V(),axis=V(),pole=V(),offset=V(),elbowAt=V(),wristAt=V()
  const before=new T.Quaternion(),aligned=new T.Quaternion(),wrist=new T.Quaternion()
  function reachHand({s,arm,elbow,hand},weight){
    root.worldToLocal(arm.getWorldPosition(shoulder))
    axis.subVectors(wristAt,shoulder)
    const a=upperArm,b=forearm
    const d=clamp(axis.length(),close,reach)
    axis.normalize()
    pole.set(s*.77,-.91,-.746)
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const bend=(d*d+a*a-b*b)/(2*d)
    elbowAt.copy(axis).multiplyScalar(bend).addScaledVector(pole,sqrt(max(0,a*a-bend*bend)))
    arm.parent.getWorldQuaternion(aligned).invert().multiply(root.quaternion)
    before.setFromUnitVectors(offset.copy(elbow.position).normalize(),hip.copy(elbowAt).normalize().applyQuaternion(aligned))
    arm.quaternion.slerp(before,weight)
    aligned.premultiply(before.invert())
    axis.multiplyScalar(d).sub(elbowAt).normalize().applyQuaternion(aligned)
    before.setFromUnitVectors(offset.copy(hand.position).normalize(),axis)
    elbow.quaternion.slerp(before,weight)
    hand.quaternion.slerp(aligned.premultiply(before.invert()).multiply(wrist),weight)
  }
  const handPoint=V(),otherWrist=new T.Quaternion(),otherShoulder=V()
  const upperArm=limbs[0].elbow.position.length()*.01,forearm=grip.position.length()*.01
  const close=upperArm-forearm+.001,reach=upperArm+forearm-.002
  function gripPair(shaft,length,clearance,pitch,yaw,roll,weight){
    root.worldToLocal(limbs[0].arm.getWorldPosition(shoulder))
    root.worldToLocal(limbs[1].arm.getWorldPosition(otherShoulder))
    // Fit the handle within both arms' reach. Each wrist has its own grip
    // offset. Keep the tip above the floor even in the deepest crouch.
    for(let i=0;i<5;i++){
      const room=root.position.y+wristAt.y-clearance-.067
      pitch=max(pitch,-Math.asin(clamp(room/length,-1,1)))
      wrist.setFromEuler(rot.set(-pitch,yaw,roll,'YXZ'))
      otherWrist.setFromEuler(rot.set(-pitch,yaw,roll+2.91,'YXZ'))
      handPoint.set(.0167,-.0652,.0147+shaft).applyQuaternion(wrist)
        .sub(offset.set(-.0167,-.0652,.0147).applyQuaternion(otherWrist))
      wristAt.add(handPoint).sub(otherShoulder).clampLength(close,reach).add(otherShoulder).sub(handPoint)
      wristAt.sub(shoulder).clampLength(close,reach).add(shoulder)
      const d=offset.copy(wristAt).add(handPoint).distanceTo(otherShoulder)
      if(d>=close&&d<=reach&&wristAt.y>=room+clearance+.066-root.position.y)break
    }
    reachHand(limbs[0],weight)
    wristAt.add(handPoint)
    wrist.copy(otherWrist)
    reachHand(limbs[1],weight)
  }
  // Work in model space so the second hand and eye line survive a turning root.
  function weaponHands(family,g,cast,guard,win,fall,eyeView){
    const w=g?.weight||0,x=(g?.x||0)*w,y=(g?.y||0)*w,r=(g?.reach||0)*w
    const aim=(g?.aim||0)*r,y0=hips.position.y*.01+.32
    const blend=(1-fall)*(1-.62*win)
    const lift=cast*.23+guard*.14
    const set=(i,X,Y,Z,pitch,yaw,roll)=>{
      wristAt.set(X,Y,Z)
      wrist.setFromEuler(rot.set(-pitch,yaw,roll,'YXZ'))
      reachHand(limbs[i],blend)
    }
    if(family==='daggers'){
      for(const i of [0,1]){
        const side=i?1:-1,both=g?.single&&(g.move==='cross'||g.ultimate)
        const t=i&&!both?g?.offBeat:g?.beat
        const lead=t==null?0:fade(t,-.176,-.069)*(1-fade(t,.092,.226))*w
        const cut=t==null?0:sin(clamp(t/.087,-1,1)*PI*.5)*lead
        const height=i?-.418:.493
        set(i,side*(.335+.229*w-.577*cut-.525*lead),y0+.025+lift+height*cut+.191*w-.083*i+.16*aim,
          .268+.513*lead-.469*(w-lead)-.238*abs(cut),.32-.314*w+height*cut*2.51+aim,
          side*(.74-.856*lead-1.884*cut),side*(-.36+.973*cut))
      }
    }else if(family==='bow'){
      const pull=g?.pull||0,kick=g?.recoil||0,raise=g?.raised?.53:0
      const up=raise*pull+.12*lift
      const bank=(g?.move==='fan'?.858:g?.move==='flurry'?(g.step%2?.47:-.41):0)*w
      const draw=max(pull,kick*.93)
      set(1,.206-.241*draw+(eyeView?.216:0),y0-.118+.279*w+up*.53+lift+.153*kick,.32+.464*draw-.125*kick,
        up+.22*aim+.234*kick,.119*(1-w)-.183*kick,-.384+.298*pull+.657*kick+bank*draw)
      set(0,-.199+.107*pull-.319*kick,y0-.126+.339*w+.041*pull+lift,.234+.14*w-(eyeView?.173:.498)*pull-.635*kick,
        .18+.24*pull,.29-.283*pull,.85+pull*.54)
    }else if(family==='special'){
      const pull=g?.pull||0,kick=g?.recoil||0,orbit=g?.raised||g?.move==='wheel'
      const liftOrb=orbit?.49*pull:0
      set(0,-.307+(orbit?.17:-.372)*pull+.237*kick,y0+.289*pull+.171*kick+lift+liftOrb,.303+.619*kick-.357*pull,
        .799+.694*pull-.837*kick+lift,-.33-.718*pull+.426*kick,.264+1.997*pull-1.179*kick)
      set(1,.31+.314*kick-.251*pull,y0+.255*pull-.103*kick+lift+liftOrb*.64,.189+.354*pull-.49*kick,.21+lift,-.446,-.593-1.146*pull)
    }else if(family==='whip'){
      set(0,-.216-.694*x+.188*r,y0+.162+.544*y+lift,.292+.593*r-.213*abs(x),
        .033+1.14*y+.278*aim,-.34*(1-w)-2.026*x,.58-1.059*x)
    }else{
      const spear=family==='spear',hammer=family==='hammer',wind=g?.wind||0
      const jab=spear&&(g?.move==='pierce'||g?.move==='flurry')
      const lead=eyeView?.14:.064
      const shaft=spear?.284:hammer?-.194:-.139
      const hold=spear?.41:hammer?.91:.722
      const height=y0+lift+(spear?.014:.119)+y*(hammer?.467:.419)+.118*aim
      const yaw=(spear?.79:.342)*(1-w)-(spear?1.97:1.72)*x+(jab?.469*wind+.037:.063)
      const pitch=hold*(1-w)+(y<0?.786:hammer?1.79:1.58)*y+.734*aim+.09*guard
      wristAt.set(-.086-(spear?.109:0)-.413*x-(jab?.159*wind:0)+.086*r,height,
        .256+lead+(spear?.141:.391)*r-(jab?.382*wind:0)-.153*max(0,y))
      gripPair(shaft,spear?1.625:hammer?.835:1.445,hammer?.311:.028,pitch,yaw,.316-.752*x,blend)
    }
  }
  function combat(t,{family='katana',motionPose:g=null,ward=false,wind=0,cut=0,swing=0,follow=0,guard=0,rise=0,dodge=0,hit=0,fall=0,win=0,cast=0,draw=0,hop=0,charge=0,eyeView=false,narrow=0,multi=false,arc=null,sheath=null,feet=null,thrust=false,ready=null,hold=0}){
    const idle=sin(t*2.72),flow=sin(t*1.57),air=wind+follow*.66+hop+.42*dodge
    rig.rotation.set(0,0,0);rig.position.set(0,0,0)
    grade=stride=lean=sweeping=trailing=0
    for(const leg of limbs)leg.planted=false
    grasp[0][0]=1
    const step=feet?.step||0,spring=feet?.spring||0,settle=feet?.sink||0,pivot=feet?.pivot||0
    const twoHand=family!=='katana'&&family!=='whip'&&family!=='special'
    grasp[1][0]=twoHand?1:0
    grasp[1][1]=twoHand?0:pivot
    const heavy=family==='hammer'||family==='greatsword',twins=family==='daggers',bowAim=family==='bow'
    const bowDraw=bowAim?g?.pull||0:0,snap=feet?.snap||0
    const airflow=feet?.turn?sin(feet.turn*.5):0
    const sweep=(arc?arc.x*arc.weight:0)+(ready?.x||0)*hold*.77,high=(arc?arc.y*arc.weight:0)+(ready?.y||0)*hold*.69
    const slope=arc?.slope||0
    const brace=feet?.brace||0,strike=feet?.strike||0
    const vault=feet?.vault||0,tumble=feet?.flip?sin(feet.flip*.5):0
    const lance=family==='spear'&&(g?.move==='pierce'||g?.move==='flurry')
    const ranged=bowAim||family==='special',lash=family==='whip'
    const recoil=g?.recoil||0,pull=g?.pull||0,power=g?.weight||0
    const cross=twins?strike*(g?.step%2?-1:1):0
    const twist=thrust||lance?1.14*swing-.97*wind-.4*sweep:bowAim?-.32-.88*bowDraw+.47*recoil:
      family==='special'?-.88*pull+1.09*recoil:eyeView?-.76*sweep:
      twins?-.96*sweep+1.23*cross:-(heavy?1.19:lash?1.61:1.48)*sweep+.816*swing
    // Drive from the hip before the shoulder. After impact the torso settles
    // over the front knee while the edge and the trailing arm keep travelling.
    const drive=ranged?recoil:((.28+.14*slope)*strike-.21*wind-.102*settle)*(twins?cross:1)
    const leanIn=thrust||lance?.34*wind+.65*swing+.212*step+.239*brace:
      ranged?-.187*pull+(bowAim?-.184:.421)*recoil+.119*settle:
      .351*step+(heavy?.618:.331)*settle+(.457-.253*slope)*swing+(.263+.261*slope)*wind-.198*spring-
      (heavy?.259:.17)*high+.067*pivot+(twins?.182*power:0)+.49*tumble-(heavy?.26:0)*vault
    const crouch=ranged?6*charge+7*pull+4*settle+9*guard:
      thrust||lance?21*wind+17*swing+charge*10+step*3+6*brace:
      (16+9*slope)*wind+charge*10+(7-5*slope)*swing+guard*6+(13-6*slope)*settle+
      dodge*11+hit*5+max(0,-high)*4+(heavy?5*settle+4*wind:twins?10*power:0)+snap
    const k=fade(fall,.05,.84),bow=fade(fall,.43,1)
    hips.position.set(.71*idle-6.2*k+3.79*twist-3*settle-4*cross,93.2+.49*idle-crouch-38.3*k+4.12*win+2*pivot,
      10.4*charge-12*wind-4.7*spring+4*swing+(lance||thrust?12:5)*brace-4*pull)
    hips.rotation.set(.041+.218*leanIn,-.19+.34*twist+.154*follow+.42*drive,-.012+.078*twist+.041*k+.16*spring-.107*airflow)
    inverseHip.copy(hips.quaternion).invert()
    spine.rotation.set(.055+.493*leanIn+.135*dodge-.273*hit+.38*bow-.049*win,-.11+.376*twist+.102*follow,.012+.122*twist-.17*follow-.19*hit+.11*bow+.13*cross)
    chest.rotation.set(-.012*idle+.096*bow+.26*leanIn,-.04+.017*flow+.28*twist+.4*cast-.18*drive,.01+.1*dodge+.082*high-.119*cross+.17*airflow)
    neck.rotation.set(-.018-.033*guard+.19*bow-.154*leanIn,.136-.192*twist,.016*flow)
    head.rotation.set((.073+.154*(sheath||0)+.054*snap)*pivot-.034+.023*flow-.426*leanIn-.21*hit+.287*bow+.113*draw,
      .134-.478*twist-.26*cast-.51*win-.267*pivot-.21*drive,-.02-.09*wind+.1*hit-.197*bow)
    eyes.value.set(4.85+.63*flow-4.1*pivot,-1.84+hop*.59+3.6*pivot,max(bow,hit*.87,(1-pivot)*(1-abs(t%4.16-2.63)/.109)))
    for(const {s,arm,elbow,hand,thigh,shin,foot,tail,tip,lock} of limbs){
      const main=s<0
      const back=main?0:1
      // The trailing knee folds in flight. On landing the lead foot takes the weight.
      const width=charge*9.7+settle*5.3+(heavy?8*wind+4*brace:0)+4*abs(airflow)+6*pull
      const pivotStep=sin(PI*pivot)
      const tuck=max(0,hop-step*.65-spring*.55)
      const f=main?[lerp(-15+5*win-width+8.4*hop,-21,k),
        lerp(16+33*charge-12*win-36*step-51*spring-21*pivot,32,k),
        10*step+14*tuck+23*spring+10*pivotStep,.014+.311*hop+.47*spring]:
        [lerp(14-4*win+width-9.4*hop,11,k),lerp(-17-24*charge-7*wind+13*win-21*step+47*spring+30*pivot,-39,k),
         25*step+18*tuck+5*spring+5*pivotStep,.018+.274*charge+1.158*k+.754*hop]
      if(thrust||lance){
        // Long grounded stride, then bring the trailing foot up under the body.
        f[0]+=s*(4*wind+3.5*swing)
        f[1]+=main?24*step+13*swing-16*wind+7*brace:9*step-10*swing
        f[2]=main?8*step:5*sin(PI*follow)
        if(!main)f[3]+=.29*swing+.23*step
      }else{
        f[1]+=12*wind-(main?12:9)*s*brace
        if(heavy){
          f[2]=main?12*step:0
          f[3]+=main?0:.286*brace
        }
        if(airflow){f[2]+=abs(airflow)*(main?1:18);f[1]+=s*13*airflow}
        if(twins)f[1]-=14*s*cross
        if(ranged){
          f[1]+=s*(bowAim?38:19)*power
          f[2]+=main?0:13*recoil
        }
        if(tuck){
          f[1]+=tuck*(heavy?(main?9:-32):main?25:-26)
          f[2]+=tuck*(heavy?(main?4:23):main?17:9)
          f[3]+=tuck*(main?.14:.542)
          f[1]+=tumble*(main?-15:46)
          f[2]+=tumble*(main?19:12)
          if(family==='spear'){
            f[1]+=s*32*tuck
            f[2]-=(main?24:0)*tuck
          }
        }
      }
      positionLeg({s,thigh,shin,foot},...f,s*(.213+.047*s))
      if(main&&eyeView){
        // The same wrist bones stay in frame at a phone's narrower horizontal field of view.
        arm.rotation.set(-.954+.019*idle-.21*wind-.403*swing-.083*guard+.227*follow+.631*draw+.29*hit+.162*cast,
          .326+.247*narrow-(multi?.136*(1-narrow):0)+.33*cut-.26*wind+.227*swing+.411*follow+.09*guard-.045*cast,-.106-.206*wind+.047*follow-.349*draw-.043*cast-.098*hit,'YXZ')
        elbow.rotation.set(-.952-.026*idle-.251*wind+.612*swing+.218*follow-.122*guard+.409*draw,0,.04)
        hand.rotation.set(1.523+.036*idle+.48*cut-.696*wind+.186*swing+.15*follow-.16*guard-.188*cast,-.095-.205*narrow+.31*swing+.559*guard+.26*follow,.141-.085*idle+.264*guard+.594*follow)
      }else if(main){
        arm.rotation.set(-.49+.033*idle-.49*wind-.624*swing-.53*guard-.33*follow+.56*draw+.29*hit+.36*bow+.39*win,
          .123+.43*cut-.69*wind+.81*follow+.71*guard+.22*cast,-.128-.21*wind+.16*follow-.62*draw-.47*cast-.24*hit,'YXZ')
        elbow.rotation.set(-.874-.067*idle-.38*wind+.67*swing+.255*follow-.62*guard+.59*bow+.48*win+.3*draw,0,.043+.25*guard)
        hand.rotation.set(.74+.54*cut-.29*wind+.47*swing+.57*follow-.21*guard-.3*cast-.67*rise+.43*win,.194-.36*wind+.28*follow,.16+.07*idle-.51*wind+.38*follow)
      }else{
        const fan=max(swing,follow*.916,step,spring,brace*.84)
        arm.rotation.set(-.11+.044*flow+.82*fan-.716*guard-.51*wind-.98*cast+.13*hit-.4*bow,
          -.39-.18*guard+.94*fan+.44*twist,.34+1.19*fan+.37*dodge+.41*cast+.49*wind-.23*guard,'YXZ')
        elbow.rotation.set(-.99-.054*flow+.817*fan-.56*guard-.21*wind+.47*bow+.31*win,0,0)
        hand.rotation.set(.18+.16*cast,.19+.13*wind,-.22+.13*idle+.51*cast)
      }
      if(main&&hold>0&&!eyeView){
        wristAt.set(-.083-.377*ready.x,1.047+.461*ready.y+.008*idle,.394)
        wrist.setFromEuler(rot.set(-.75*ready.y,-1.528*ready.x,.624-.31*ready.x,'YXZ'))
        if(ready.thrust){
          wristAt.set(-.271,1.076+.01*idle,.565)
          wrist.setFromEuler(rot.set(-.066,.113,.743,'YXZ'))
        }
        reachHand(limbs[0],.923*hold)
      }
      if(thrust&&main){
        // Draw in close on the bent elbow. At extension the point stays on the line of travel.
        wristAt.set(-.294-.162*wind+.195*swing,1.086-.118*wind+.216*arc.aim, .313-.418*wind+.698*swing)
        wrist.setFromEuler(rot.set(-.205*arc.aim-.035,.081+.197*wind,.854,'YXZ'))
        reachHand(limbs[0],arc.weight)
      }else if(main&&arc&&arc.weight>0&&family==='katana'){
        const {x,y,reach,weight,aim}=arc
        const center=eyeView?1.252:.01*hips.position.y+.295+.046*settle
        wristAt.set(-.061-(eyeView?.267:.649)*x,center+(eyeView?.211:.494)*y+.178*aim*reach,
          .249+.571*reach+(eyeView?.107:.064*charge-.203*abs(x)))
        const pitch=eyeView?.85*y:y>0?1.571*y:(.701-.244*settle)*y
        const floorPitch=Math.asin(clamp(.147-wristAt.y-root.position.y,-1,0))
        wrist.setFromEuler(rot.set(-max(floorPitch,pitch+aim*reach),-x*(eyeView?1.049:2.141)+.079,.56-.826*x,'YXZ'))
        reachHand(limbs[0],weight)
      }
      if(sheath!==null){
        const quick=g?.move==='draw',cant=quick?.133:.163+.104*sheath-.037*snap,angle=quick?1.986:1.73
        wrist.setFromEuler(rot.set(cant,angle,-1.512,'YXZ'))
        if(quick)wristAt.set(.206,.927,.296)
        else wristAt.set(.166+.053*sheath-.018*snap,1.058-.023*sheath,.252+.019*sheath)
        if(main)wristAt.sub(offset.set(.0167,-.0652,.105+.428*sheath).applyQuaternion(wrist))
        else{
          wristAt.add(offset.set(0,0,.069).applyQuaternion(wrist))
          wrist.setFromEuler(rot.set(-cant,angle-PI,1.221,'YXZ'))
          wristAt.sub(offset.set(-.0256,-.0666,.012).applyQuaternion(wrist))
        }
        reachHand(limbs[back],pivot)
      }
      if(cast&&sheath===null&&family==='katana'){
        if(main){
          wristAt.set(ward?-.191:-.48,ward?1.054:1.132,ward?.431:.032)
          wrist.setFromEuler(rot.set(ward?-1.078:.47,ward?.76:-1.86,1.18,'YXZ'))
        }else{
          wristAt.set(ward?.136:.239,ward?1.313:1.542,ward?.498:.427)
          wrist.setFromEuler(rot.set(ward?-1.8:-2.91,-.48,-.193,'YXZ'))
        }
        reachHand(limbs[back],cast)
      }
      lock.rotation.set(-.082-.21*follow-.31*hit+.49*bow,-.061*wind,s*(.022*flow+.06*air))
      tail.rotation.set(.08+.03*idle+.403*air+(thrust?.48*swing:0)-.13*hit+.1*back,.12*flow+.386*(wind-follow),s*(.022+.018*flow+.19*air+.26*bow))
      tip.rotation.set(.12*flow+.24*follow-.61*k,-.23*air,.04*flow+.187*(wind-follow)+s*.24*k)
    }
    if(family!=='katana')weaponHands(family,g,cast,guard,win,fall,eyeView)
    if(vault&&!eyeView){
      // Rotate the solved pose about the pelvis instead of the ground pivot.
      rig.rotation.set(feet.flip,0,feet.bank,'ZXY')
      rig.position.copy(hips.position).sub(offset.copy(hips.position).applyQuaternion(rig.quaternion)).multiplyScalar(.01)
    }
    hairRoot.rotation.set(.083+.135*wind+.087*follow-.47*bow+.294*step+(thrust?.255*swing:0),-.114-.19*twist+.32*sin(pivot*PI),.039*flow+.097*wind-.195*twist)
    hairMid.rotation.set(.023*idle+.167*air+.217*step-.22*hit-.31*bow,.167*(wind-follow)-.176*twist,.04*flow+.29*follow-.327*twist+.474*spring-.41*sin(pivot*PI)+.466*airflow)
    hairTip.rotation.set(.058*flow+.299*charge+.263*follow-.19*hit-.249*spring,.14*idle-.28*follow,.066*idle+.219*wind-.183*twist)
    for(const [i,lock] of curls.entries())lock.rotation.set(.04*idle+.14*air,.098*flow-.27*wind,both[i]*(.037*flow+.164*air))
  }
  // Keep the complete silhouette in the wet floor reflection, even at eye level.
  function firstPerson(on){
    if(eyesOnly===on)return
    eyesOnly=on
    for(const mesh of body)if(on)mesh.layers.disable(0);else mesh.layers.enable(0)
  }
  return {root,pose,combat,grip,offhand:limbs[1].hand,head,firstPerson}
}
