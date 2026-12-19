import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,clamp,fade,random,grid} from './geometry.js'
import {front} from './outer-gate.js'
import {mechanisms} from './outer-cellar.js'
import {moving,place} from './outer-east.js'

const chalk=0xd8caba,ash=0x9592a0,lead=0x545464,coal=0x282739,gilt=0xe0af66
const bronze=0x966739,salt=0x669799,claret=0x6a2033
const honey=new T.Color(3.46,1.28,.32),ice=new T.Color(.392,1.21,1.8),wine=new T.Color(2.29,.133,.118)
const brass=new T.Color(1.76,.686,.195),copper=new T.Color(.77,.289,.073)
const sides=[-1,1],wellX=-22.8,wellZ=-486.4

// The deck and its underside turn together. The cables reel out from fixed
// sheaves and track the moving eyes on the deck, even between keyframes.
function drawbridge({scene,stage,kit,m,cube,put,drum,lanterns,ring,arch},run){
  const {actor,finish}=mechanisms({scene,moving,place})
  const {angle,width:w,length,gate}=run
  const h=run.a.h,half=length*.5,reach=half*.83,top=Math.min(23,half*.83)
  // The nearest valid interaction is 6.95 m away. Seat the leaves before a
  // sprint (4.15 m/s) can reach the north hinge.
  const seconds=1.56
  const lift=t=>1.29*(1-fade(t,0,1))
  const n=Math.ceil(half/1.13),bay=half/3
  const planks=[new T.Color(.281,.062,.028),new T.Color(.39,.103,.034)]
  const grain=new T.Color(.142,.026,.014),rand=random(541)
  for(const end of [0,1]){
    const yaw=angle+end*PI,x=run.x+end*length*run.dx,z=run.z+end*length*run.dz
    const q=front(put,x,h,z,yaw)
    const leaf=actor('断层吊桥',x,h,z,yaw,gate,310,seconds,(mat,t)=>mat.makeRotationX(-lift(t)))
    for(let j=0;j<n;j++){
      const p=half*(j+.5)/n
      leaf(cube,m.plain,0,-.147,p,w,.294,half/n-.022,planks[j%2])
      // Short tapered cuts follow each oak board as the bridge rises.
      const knot=rand()*1.5-.75
      for(let k=0;k<13;k++){
        const u=rand()*.77,v=u+rand()*(1-u),line=rand()-.5
        const cut=grid(11,1,(t,s)=>{
          const x=u+(v-u)*t-.5,d=x-knot
          const wave=.061*Math.exp(-d*d*132)*sin(line*6)+.016*sin(x*16+line*5)
          return [x,.003,line+wave+s*.021*sin(t*PI)]
        })
        leaf(cut,m.plain,0,0,p,w,1,half/n*.81,grain)
      }
      if(j%3===0)leaf(cube,m.bronze,0,-.49,p,w,.45,.32,coal)
    }
    leaf(cube,m.plain,0,-.38,half/2,w,.21,half,coal)
    leaf(cube,m.bronze,0,-.46,half-.17,w,.92,.34,brass)
    // These are shallow inlays in the walking surface. The first crossing
    // becomes the lock's heraldic face when the deck stands upright.
    for(let j=0;j<3;j++){
      const p=bay*(j+.5),span=w*.77,spanZ=bay-.94,len=Math.hypot(span,spanZ)
      for(const s of sides){
        const tilt=s*Math.atan2(span,spanZ)
        leaf(cube,m.bronze,0,.012+s*.002,p,.53,.029,len,brass,0,tilt)
        leaf(cube,m.glow,0,.032+s*.002,p,.067,.006,len,copper,0,tilt)
        leaf(cube,m.bronze,s*span/2,.018,p,.41,.044,bay,brass)
        leaf(cube,m.glow,s*(span/2+.13),.044,p,.063,.009,bay,honey)
        for(let k=0;k<11;k++){
          const v=p+spanZ*(k/10-.5)
          leaf(drum,m.bronze,s*span/2,.058,v,.108,.056,.108,bronze)
          if(k>0&&k<10)leaf(drum,m.bronze,s*span*(k/10-.5),.048,v,.099,.033,.099,bronze)
        }
      }
      const r=j===0?2.04:.89
      leaf(drum,m.bronze,0,.061,p,r,.058,r,brass)
      leaf(drum,m.plain,0,.092,p,r*.91,.018,r*.91,claret)
      leaf(ring,m.glow,0,.104,p,r*.846,r*.846,.45,copper,0,0,PI/2)
      if(!j){
        leaf(kit.moon,m.glow,0,.118,p,1.325,1.325,.163,honey,0,0,PI/2)
        leaf(kit.garnet,m.glow,.469,.123,p-.643,.467,1.42,.04,wine,0,0,PI/2)
      }else leaf(kit.garnet,m.glow,0,.123,p-.6,.338,1.2,.04,wine,0,0,PI/2)
    }
    // The crown is on the shore side of the pivots, outside the swept arc.
    q(arch,m.edge,0,6.67,-1.32,(w*.5+1.11)/3.22,1.68,3.51,chalk,0,0,0,207)
    q(arch,m.bronze,0,6.67,-1.32,(w*.5+1.11)/3.25,1.66,3.76,brass,0,0,0,206)
    q(ring,m.glow,0,10.34,-1.32,1.83,1.83,1.92,copper,0,0,0,197)
    q(kit.garnet,m.glow,0,8.16,-1.32,.71,4.82,.65,wine,0,0,0,208)
    for(const s of sides){
      const u=s*w*.5,a=s*(w*.5+1.11)
      q(kit.clusteredPier,m.edge,a,-17.1,2,1.09,top+17.1,1.12,ash,0,0,0,232)
      for(const y of [-11,-3.72,.02,top-1.37,top])q(kit.abacus,m.bronze,a,y,2,1.33,.84,1.35,bronze,0,0,0,183)
      q(kit.pinnacle,m.edge,a,top+.79,2,1.02,6.92,1.02,chalk,0,0,0,213)
      q(drum,m.bronze,a,top,2,1.25,2.78,1.25,coal,0,0,PI/2,185)
      q(kit.ratchet,m.bronze,a-s*1.32,top,2,2.91,2.91,2.91,gilt,PI/2,0,0,104)
      q(kit.garnet,m.glow,a,2.1,.68,.36,1.58,.43,honey,0,0,0,144)
      q(kit.clusteredPier,m.edge,a,-1.75,-1.32,.94,8.42,.94,ash,0,0,0,185)
      q(cube,m.bronze,a,6.49,.37,1.97,.53,5.21,brass,0,0,0,177)
      q(kit.garnet,m.glow,a,2.22,-2.4,.34,2.95,.27,wine,0,0,0,142)
      lanterns.push(V(x+a*cos(yaw),h+2.8,z-a*sin(yaw)))
      q(drum,m.bronze,a,-.57,.62,.91,2.77,.91,gilt,0,0,PI/2,142)
      leaf(cube,m.bronze,u*.77,-.816,half/2,.47,1.14,half,coal)
      leaf(cube,m.bronze,u,1.05,half/2,.228,.192,half,brass)
      leaf(cube,m.glow,u,1.146,half/2,.141,.029,half,copper)
      leaf(cube,m.bronze,u,.18,half/2,.313,.35,half,coal)
      for(let j=0;j<n;j++){
        const p=half*(j+.5)/n
        leaf(kit.rail,m.bronze,u,.31,p,1.18,.94,1.18,bronze)
        if(j%5===0){
          leaf(drum,m.bronze,u,1.22,p,.22,.2,.22,brass)
          leaf(kit.garnet,m.glow,u,1.31,p,.205,.918,.23,wine)
        }
      }
      const cable=actor('吊桥索',x,h+top,z,yaw,gate,310,seconds,(mat,t)=>{
        const y=reach*sin(lift(t))-top,d=reach*cos(lift(t))-2
        mat.makeRotationX(Math.atan2(d,y)).scale(V(1,Math.hypot(y,d),1)).setPosition(0,y/2,2+d/2)
      })
      cable(drum,m.bronze,u,0,0,.107,1,.107,bronze)
      leaf(kit.eyelet,m.bronze,u,0,reach,3.91,3.91,3.91,gilt,0,PI/2)
    }
  }
  const animate=finish()
  return (dt,pos)=>animate(dt,pos,stage.value)
}

export function rift(parts){
  const {layout,kit,m,put,box,cube,plane,arch,ring,disc}=parts
  const {halls,runs}=layout.vintage
  // Continuous bedrock behind the broken masonry. Only the three surveyed
  // shafts pierce it. Long oblique views through a tunnel must stay indoors.
  const roof=new T.Shape().moveTo(-580,76).lineTo(700,76).lineTo(700,1220).lineTo(-580,1220).closePath()
  // A vertical section can intersect several routes. Keep every opening,
  // including those below a bridge or halfway along a diagonal flight.
  function wall(x,z,r,lo,hi,build){
    const cuts=[]
    for(const t of halls)if((t.x-x)**2+(t.z-z)**2<(r+t.r)**2)cuts.push([t.h-1,t.h+10])
    for(const run of runs){
      const {a,b,dx,dz,width,length,step}=run
      const d=(x-run.x)*dx+(z-run.z)*dz,v=Math.max(0,Math.abs((x-run.x)*dz-(z-run.z)*dx)-width/2)
      if(v>r||d< -r||d>length+r)continue
      const pad=(length-(step?.length||0))/2,span=Math.sqrt(r*r-v*v)
      const at=k=>step?a.h+(b.h-a.h)*clamp((k-pad)/step.length):a.h
      const s=at(d-span),t=at(d+span)
      cuts.push([Math.min(s,t)-1.6,Math.max(s,t)+(run.bridge?length*.5+2:10)])
    }
    for(const [base,top] of cuts.sort((a,b)=>a[0]-b[0])){
      if(base>lo+.05)build(lo,Math.min(base,hi))
      lo=Math.max(lo,top)
      if(lo>=hi)return
    }
    if(hi>lo+.05)build(lo,hi)
  }

  function cistern(){
    const lip=halls.filter(t=>t.open==='well')
    const r=Math.max(95,...lip.map(t=>Math.hypot(t.x-wellX,t.z-wellZ)+t.r+5))
    const diameter=r*2+6
    box(wellX,-32.9,wellZ,diameter,2.2,diameter,m.stone,lead,0,318)
    put(disc,m.seal,wellX,-34.06,wellZ,41,41,1,claret,0,PI/2,0,290)
    for(const width of [17,25,40])put(ring,m.bronze,wellX,-34.47,wellZ,width,width,24,gilt,0,PI/2,0,288)
    for(let i=0;i<16;i++){
      const a=PI*i/8,x=wellX+35*sin(a),z=wellZ+35*cos(a)
      box(x,-34.78,z,1.383,1.604,38,m.trim,chalk,a,287)
      put(kit.garnet,m.glow,x,-37.16,z,.59,2.54,.59,i%2?honey:wine,a,0,0,211)
    }
    box(wellX,-158.5,wellZ,diameter,4,diameter,m.stone,coal,0,284)
    put(plane,m.tide,wellX,-155.6,wellZ,diameter,diameter,1,0x9a152c,0,-PI/2,0,293)
    // Concentric arcades leave the diagonal entrances and the siphon clear.
    const count=40,w=2*r*Math.tan(PI/count)
    for(let i=0;i<count;i++){
      const a=i*tau/count,x=wellX+r*sin(a),z=wellZ+r*cos(a)
      const q=front(put,x,0,z,a+PI)
      wall(x,z,w*.5+3,-159,-34,(lo,hi)=>{
        q(cube,m.stone,0,(lo+hi)/2,-1,w+.52,hi-lo,2.2,lead,0,0,0,321)
        if(hi-lo<5)return
        q(kit.clusteredPier,m.edge,-w/2,lo,.07,1.28,hi-lo,1.55,ash,0,0,0,269)
        for(let y=hi-18;y>lo;y-=18){
          q(cube,m.trim,0,y+.52,.53,w+.05,1.04,2.28,chalk,0,0,0,238)
          q(cube,m.bronze,0,y+1.14,.63,w+.02,.18,2.35,bronze,0,0,0,201)
          q(arch,m.edge,0,y+7.48,.71,w*.122,2.27,2.63,chalk,0,0,0,237)
          q(kit.slit,m.glow,0,y+1.27,.29,3.05,12.84,.11,(i%3===0?wine:honey).clone().multiplyScalar(.29),0,0,0,256)
          q(kit.tracery,m.stone,0,y+1.25,.59,3.11,13.11,.24,chalk,0,0,0,238)
          q(kit.archivolt,m.bronze,0,y+1.25,.69,3.11,13.11,.39,bronze,0,0,0,171)
          q(kit.abacus,m.edge,-w/2,y+6.34,.1,1.63,1.46,1.67,chalk,0,0,0,189)
        }
        if(hi===-34&&lo< -50&&i%2===0){
          q(kit.flyer,m.edge,-w/2,-48,.41,r-36,14,.94,ash,-PI/2,0,0,246)
          q(kit.flyerCap,m.bronze,-w/2,-48,.41,r-36,14,1.07,bronze,-PI/2,0,0,232)
        }
      })
    }
  }

  // A flared well, its long axis aimed at the actual monument. The short
  // back wall is higher than the lip facing the city.
  function shaft({x,z,h,id}){
    const [tx,tz,reach,span,spring]=id===30?[-471.2,-1201.35,42,11,43]:
      id===59?[380,-958.74,46,8.4,14]:[0,-324,68,12.5,10]
    const yaw=Math.atan2(x-tx,z-tz),dx=sin(yaw),dz=cos(yaw)
    const q=front(put,x,0,z,yaw),metal=id===30?gilt:id===59?salt:bronze
    const spanR=id===30?31:28
    const base=h-32
    q(cube,m.stone,0,base,-(reach-32)/2,2*spanR+5,1.2,reach+68,coal,0,0,0,162)
    for(const s of sides){
      const u=s*span
      q(cube,m.stone,u,-1.94,2-reach,4.82,4.28,9.7,lead,0,0,0,153)
      q(kit.abacus,m.edge,u,0,-reach,2.62,1.23,2.45,ash,0,0,0,153)
      q(kit.clusteredPier,m.edge,u,0,-reach,1.74,spring,1.62,chalk,0,0,0,148)
      for(const y of [1.21,spring-2.16])q(kit.abacus,m.bronze,u,y,-reach,2.34,2.29,2.27,metal,0,0,0,147)
      q(kit.pinnacle,m.edge,u,spring,-reach,1.66,14,1.71,ash,0,0,0,153)
    }
    q(arch,m.edge,0,spring,-reach,span/3.22,span*.43,4.16,chalk,0,0,0,162)
    q(arch,m.bronze,0,spring,-reach,span/3.34,span*.417,1.23,metal,0,0,0,160)
    // The parapet follows the contour around every side of the shaft.
    const sidesN=24,point=i=>[spanR*sin(tau*i/sidesN),(32-reach)/2-(32+reach)/2*cos(tau*i/sidesN)]
    const hole=new T.Path()
    for(let i=0;i<sidesN;i++){
      const [a,b]=point(i),[c,d]=point(i+1)
      const X=x+dz*a+dx*b,Z=z-dx*a+dz*b
      if(i)hole.lineTo(X,-Z)
      else hole.moveTo(X,-Z)
      const u=(a+c)/2,v=(b+d)/2,w=Math.hypot(c-a,d-b)
      const px=x+dz*u+dx*v,pz=z-dx*u+dz*v
      const r=yaw+Math.atan2(b-d,c-a)
      const f=front(put,px,0,pz,r)
      const back=cos(tau*(i+.5)/sidesN)<.03,y=back?12:0
      wall(px,pz,w*.5+1.86,base,y,(lo,hi)=>{
        f(cube,m.stone,0,(lo+hi)/2,0,w+.37,hi-lo,1.24,lead,0,0,0,162)
        if(hi-lo<4)return
        f(kit.clusteredPier,m.edge,-w*.5,lo,.49,.75,hi-lo,1.07,chalk,0,0,0,152)
        if(hi-lo<12)return
        f(kit.ogive,m.plain,0,lo,.67,w*.36,hi-lo-1,.104,coal,0,0,0,145)
        f(kit.archivolt,m.edge,0,lo,.88,w*.36,hi-lo-1,.39,ash,0,0,0,140)
        f(kit.garnet,m.glow,0,hi-4.3,.84,.33,1.6,.33,id===59?ice:honey,0,0,0,114)
      })
      f(cube,m.trim,0,y+.15,0,w+.48,.52,1.73,chalk,0,0,0,155)
      f(cube,m.bronze,0,y-.27,0,w+.45,.28,1.45,metal,0,0,0,135)
      if(Math.abs(u)<span+4&&!back)continue
      f(kit.abacus,m.edge,0,y+.21,0,1.13,1.45,1.44,chalk,0,0,0,142)
      f(kit.pinnacle,m.edge,0,y+1.66,0,1.24,4+i%5*2.31,1.44,ash,0,0,0,152)
    }
    roof.holes.push(hole.closePath())
  }

  function hangingSpans(){
    const link=new T.TorusGeometry(1,.24,4,8)
    for(const {x,z,a,b,width,length,angle,dx,dz} of runs){
      if(!(a.id===7&&b.id===6||a.id===6&&b.id===11))continue
      const q=front(put,x,a.h,z,angle),pitch=(length-4)/4
      for(const s of sides){
        const u=s*(width/2+.83)
        q(cube,m.edge,u,-.879,length/2,1.73,1.78,length,ash,0,0,0,242)
        q(cube,m.bronze,u,-1.76,length/2,1.89,.32,length,brass,0,0,0,229)
        q(cube,m.glow,u+s*.876,-.62,length/2,.057,.135,length,honey,0,0,0,218)
        q(cube,m.glow,s*width/2,1.134,length/2,.097,.045,length,copper,0,0,0,179)
        for(let j=0;j<=4;j++){
          const p=2+j*pitch
          // Carry each crosspiece on two interlocked chains. The lower
          // lanterns and the ribs behind them mark the span from the river.
          for(let k=0;k<28;k++)q(link,m.bronze,u,2.93+k*1.867,p,.512,1.16,.649,brass,k%2*PI/2,0,0,198)
          q(kit.abacus,m.edge,u,50.65,p,2.73,3.47,2.74,ash,0,0,0,219)
          q(kit.abacus,m.bronze,u,50.27,p,1.36,.58,1.48,brass,0,0,0,219)
          q(kit.clusteredPier,m.edge,u,-8.28,p,.746,10.44,.83,chalk,0,0,0,217)
          for(const v of [-8.35,-2.38,1.98])q(kit.abacus,m.bronze,u,v,p,.972,.64,.976,brass,0,0,0,214)
          q(kit.garnet,m.glow,u,-11.97,p,.665,3.65,.83,honey,0,0,0,239)
          q(kit.garnet,m.glow,u,2.34,p-.79,.287,1.64,.381,wine,0,0,0,183)
          q(kit.garnet,m.glow,u,2.34,p+.79,.287,1.64,.381,wine,0,0,0,183)
          parts.lanterns.push(V(x+dz*u+dx*p,a.h+2.7,z-dx*u+dz*p))
          if(j===4)continue
          q(arch,m.bronze,u,-8.07,p+pitch/2,pitch/6.44,1.71,1.55,brass,PI/2,0,0,203)
          if(s===1){
            const v=p+pitch/2
            q(cube,m.edge,0,-.98,v,width+1.4,1.11,1.34,chalk,0,0,0,220)
            q(ring,m.glow,0,-1.64,v,2.08,2.08,2.39,copper,0,PI/2,0,178)
            q(kit.garnet,m.glow,0,-1.62,v,.829,5.32,1.11,wine,0,PI,0,205)
          }
        }
      }
    }
  }

  function abyss(){
    // Longitudinal section of the fault. u follows the bed from NW to SE.
    const theta=-.555,ox=wellX,oz=wellZ-440/1.3,rand=random(7624)
    const point=(u,v)=>[ox+u*cos(theta)+v*sin(theta),oz-u*sin(theta)+v*cos(theta)]
    const profile=[[-180,-29],[-129,-65],[-70,-89],[-6,-81],[61,-103],[106,-98],
      [131,-67],[187,-78],[261,-56],[322,-77],[404,-39],[438,18],[374,57],
      [274,77],[222,92],[187,72],[122,96],[53,112],[11,154],[-29,185],
      [-76,174],[-113,94],[-153,72],[-181,13]]
    const q=front(put,ox,0,oz,theta)
    q(cube,m.stone,120,-17,40,721,4,361,coal,0,0,0,677)
    q(plane,m.tide,120,-191,40,720,360,1,0x11303e,0,-PI/2,0,665)
    const shard=new T.DodecahedronGeometry(1)
    const ore=[0x22283c,0x364156,0x282938,0x414058,0x424454]
    for(let i=0;i<profile.length;i++){
      const [a,b]=profile[i],[c,d]=profile[(i+1)%profile.length]
      const length=Math.hypot(c-a,d-b),n=Math.ceil(length/14),w=length/n
      const yaw=theta+Math.atan2(b-d,c-a)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,[x,z]=point(a+(c-a)*t,b+(d-b)*t)
        const f=front(put,x,0,z,yaw)
        wall(x,z,w*.5+9,-195,-17,(lo,hi)=>{
          f(cube,m.stone,0,(lo+hi)/2,-2,w+3.21,hi-lo,5.3,coal,0,0,0,487)
          // Dark striated basalt, teal faults in the lower beds and remnants
          // of the original galleries still bolted to the cliff.
          const height=hi-lo
          if(height<6)return
          const count=Math.ceil(height/31)
          for(let k=0;k<count;k++){
            const thick=height/count,y=lo+(k+.5)*thick
            f(shard,m.stone,0,y,1.73,w*.84,thick*.51,4+rand()*4,ore[Math.floor(rand()*5)],rand()*.38,0,0,263)
            if(k%2===0&&thick>9){
              f(shard,m.glow,w*.27,y,3.1,.33,thick*.47,3.32,new T.Color(.044,.29,.37),0,0,.109,227)
              f(shard,m.stone,-w*.29,y,5.2,w*.39,thick*.47,3.94,lead,0,0,.077,208)
            }
          }
          if(hi!==-17||height<51||i%3!==1)return
          f(cube,m.stone,0,-38.71,6.4,w+1,41,6.31,lead,0,0,0,258)
          f(kit.clusteredPier,m.edge,w/2,-60,9.51,.91,42,1.14,ash,0,0,0,254)
          f(kit.slit,m.glow,0,-55,9.72,w*.287,23,.1,new T.Color(.42,.12,.034),0,0,0,265)
          f(kit.tracery,m.edge,0,-55,9.98,w*.293,23.21,.52,ash,0,0,0,239)
          f(kit.pinnacle,m.edge,w/2,-59,9.78,1.43,8.41,1.44,ash,0,PI,0,229)
        })
      }
    }
    // Fractured strata catch the cold light between the two skins of rock.
    for(let u=-161;u<388;u+=17){
      const v=7*Math.sin(u*.09)+4*rand()
      q(shard,m.glow,u,-20,v,17,.71,4.9,new T.Color(.21,.62,.77),0,0,0,317)
      for(const s of sides)q(shard,m.stone,u,-17,v+s*12.4,19,6+rand()*8,10+rand()*3,ore[u%2?0:2],0,0,0,290)
    }
    for(const hall of halls)if(hall.open==='rift'){
      const {x,z,h,r,kind}=hall
      // The river passes directly below the upper bridge. Split each
      // buttress where the lower riverbed needs headroom.
      const a=r*.54
      wall(x,z,a+1.5,-193,h-1.3,(lo,hi)=>{
        put(kit.clusteredPier,m.stone,x,lo,z,a,hi-lo,a,lead,0,0,0,277)
        if(hi-lo>9)put(kit.abacus,m.edge,x,hi-4,z,a*1.16,3.99,a*1.16,ash,0,0,0,206)
        if(hall.id===6)for(let y=hi-5.37;y>lo+2;y-=19.34){
          put(kit.abacus,m.bronze,x,y,z,a*1.105,1.37,a*1.105,brass,0,0,0,206)
          put(ring,m.glow,x,y-.08,z,a*1.063,a*1.063,3.05,copper,0,PI/2,0,183)
          if(y-lo<16)continue
          for(let i=0;i<6;i++){
            const f=front(put,x,y,z,i*PI/3)
            f(kit.garnet,m.glow,0,-10.6,a+.14,.647,9.23,.7,wine,0,0,0,183)
            f(kit.archivolt,m.bronze,0,-15,a+.32,1.92,14.54,.61,brass,0,0,0,183)
          }
        }
      })
      put(kit.abacus,m.edge,x,h-2.26,z,a*1.35,1.75,a*1.35,kind==='river'?salt:bronze,0,0,0,222)
    }
  }
  cistern()
  for(const t of halls)if(t.open==='sky')shaft(t)
  put(new T.ShapeGeometry(roof),m.stone,0,-5.5,0,1,1,1,coal,0,-PI/2,0,1850)
  for(const s of sides){
    box(60+s*640,-101,-648,3,194,1145,m.stone,coal,0,1800)
    box(60,-101,-648+s*572,1281,194,3,m.stone,coal,0,1800)
  }
  box(60,-196,-648,1280,2,1144,m.stone,coal,0,1800)
  abyss()
  hangingSpans()
  return drawbridge(parts,runs.find(t=>t.bridge))
}
