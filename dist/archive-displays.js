import * as T from './vendor/three.js'
import {PI,tau,cos,sin,grid,join,tube,V} from './geometry.js'
import {front} from './outer-gate.js'
import {displays,elevations} from './archive-plan.js'

const q=PI/2,sides=[-1,1],gold=0xffcb77,brass=0xc88d42,oak=0x733328,ebony=0x291624
const ivory=0xffe6b3,steel=0xb5cce7,amber=new T.Color(4,1.6,.42)

// In the wings, lead each runner to a real threshold. Closed devices
// still have a mat on both sides. Never route through the next room.
export function aisles(zone){
  const prev=new Map([[zone.center,null]]),routes=new Map()
  const mark=(a,b)=>routes.set(a,(routes.get(a)||0)|(b.z<a.z?1:b.x>a.x?2:b.z>a.z?4:8))
  for(const t of prev.keys()){
    for(const {to} of t.links){
      if(to.step||to.zone!==zone)mark(t,to)
      else if(!prev.has(to))prev.set(to,t)
    }
    for(const e of t.sides)if(e.port)mark(t,e)
    if(!routes.has(t))continue
    for(let a=t,b=prev.get(a);b;a=b,b=prev.get(a)){
      mark(a,b)
      mark(b,a)
    }
  }
  return routes
}

// A casting can be read on the carpet, the lectern and the far wall.
function castings(kit){
  const line=(x,y,w,h,r=0)=>new T.BoxGeometry(w,h,.07).rotateZ(r).translate(x,y,0)
  const loop=(x,y,r)=>new T.TorusGeometry(r,.053,5,24).translate(x,y,0)
  const wire=(...pts)=>tube(pts.map(([x,y])=>[x,y,0]),.053,5,pts.length*3)
  const ticks=Array.from({length:12},(_,j)=>line(0,.87,.064,j%3?.15:.29).rotateZ(j*PI/6))
  const wing=kit.moon.clone().scale(.69,.69,.42)
  const wheel=join([loop(0,0,.72),loop(0,0,.23),...ticks,
    ...[0,1,2,3].map(i=>line(0,0,1.42,.071,i*PI/4))])
  return {
    star:kit.star,moon:kit.moon,sun:kit.sun,wheel,
    shield:kit.escutcheon.clone().translate(0,-.5,.5).scale(.83,1.86,.08),
    crown:kit.crownMark.clone().translate(0,-.5,.5).scale(.97,1.41,.08),
    drop:kit.garnet.clone().translate(0,-.5,0).scale(.61,1.9,.29),
    seal:join([loop(0,.12,.6),kit.star.clone().scale(.41,.43,.18).translate(0,.12,.03),
      ...sides.map(s=>line(.34*s,-.61,.25,.69,.37*s))]),
    cup:join([line(0,-.78,.89,.12),line(0,-.44,.16,.59),line(0,.69,1.48,.14),
      wire([-.65,.68],[-.45,.08],[0,-.24],[.45,.08],[.65,.68])]),
    blade:join([line(0,.61,.12,.65),line(0,.36,1.13,.13),line(0,-.22,.22,1.06),
      kit.bladeTip.clone().scale(.74,.57,.1).rotateZ(PI).translate(0,-.42,0)]),
    key:join([loop(0,.49,.34),loop(0,.49,.149),line(0,-.37,.119,1.12),line(.2,-.83,.51,.104),line(.14,-.62,.28,.091)]),
    eye:join([loop(0,0,.22),...sides.map(s=>wire([-.98,0],[-.47,.39*s],[0,.46*s],[.47,.39*s],[.98,0]))]),
    book:join([line(0,-.06,.089,1.36),...sides.flatMap(s=>[line(s*.84,0,.073,1.27),
      ...[-.61,-.37,-.07,.23,.62].map((y,i)=>line(.435*s,y,i===0||i===4?.9:.55,.065,.207*s))])]),
    quill:join([line(-.02,-.05,.078,2.19,-.53),...sides.flatMap(s=>Array.from({length:7},(_,i)=>
      line(s*.138,-.45+i*.19,.074,i===6?.24:.44,-s*.69).rotateZ(-.53)))]),
    orbit:join([loop(0,0,.64),loop(0,0,1).scale(1,.27,1).rotateZ(.38),kit.star.clone().scale(.29,.29,.41)]),
    letter:join([line(0,.59,1.84,.086),line(0,-.54,1.84,.086),
      ...sides.flatMap(s=>[line(.89*s,0,.067,1.12),line(.446*s,.21,1.18,.086,.7*s)])]),
    plate:join([loop(0,0,.68),...ticks,line(.165,.23,.065,.64,-.63),line(-.194,-.076,.51,.072,.43)]),
    harp:join([wire([-.72,.83],[-.73,-.12],[-.32,-.69],[.28,-.63],[.73,.53],[.32,.35],[-.71,.84]),
      ...Array.from({length:5},(_,k)=>line(.218*k-.46,-.107,.048,1.18-.092*k))]),
    snake:join([wire([-.33,-.93],[.52,-.54],[.29,-.11],[-.53,.34],[-.24,.76],[.45,.64]),
      kit.garnet.clone().scale(.184,.25,.16).translate(.46,.49,0)]),
    tide:join([-.39,0,.39].map(y=>wire([-.87,y],[-.49,y+.13],[.37,y-.13],[.87,y]))),
    lamp:join([line(0,.53,.9,.106),line(0,-.54,.9,.106),line(0,0,.15,.61),loop(0,.73,.154),
      ...sides.map(s=>line(.36*s,0,.073,1.11))]),
    fire:join([wing.rotateZ(-.62),kit.garnet.clone().scale(.24,1.26,.15).translate(.24,-.49,0)])
  }
}

export function archiveDisplays({put,kit,m,cube,plane,drum,disc,ring,flame,lanterns,layout},roof,bays){
  const badges=castings(kit),metal=m.bronze
  const vellum=grid(12,3,(u,v)=>[u-.5,v,.048*sin(18*u+.7*v)+.144*(1-v)**3])
  const dial=join(Array.from({length:48},(_,i)=>new T.BoxGeometry(i%4?.037:.096,i%4?.151:.34,.063)
    .translate(0,1.68,0).rotateZ(i*tau/48)))
  const orbit=join(Array.from({length:12},(_,i)=>kit.star.clone().scale(.087,i%3?.123:.25,.42)
    .translate(0,1.36,0).rotateZ(i*tau/12)))
  function readerLight(p,x,y,z){
    p(drum,metal,x,y+.063,z,.156,.12,.156,brass,0,0,0,26)
    p(drum,m.plain,x,y+.33,z,.087,.47,.087,ivory,0,0,0,26)
    p(flame,m.flame,x,y+.677,z,.079,.147,.079,amber)
  }
  // The bottom of the suspended fittings stays above the camera and the
  // battle plane. Centrepieces use the same stamps as their working tables.
  const scroll=grid(96,6,(u,v)=>{
    const a=10.9*u,r=2.16-.69*u+.08*sin(v*PI)
    return [r*sin(a),3.69*u+v,r*cos(a)]
  })
  const ruling=join([.19,.34,.49,.64,.79].map(v=>grid(96,1,(u,w)=>{
    const a=10.9*u,r=2.175-.69*u+.08*sin(v*PI)
    return [r*sin(a),3.69*u+v+.037*w,r*cos(a)]
  })))
  const links=join(Array.from({length:15},(_,i)=>kit.chain.clone()
    .scale(2,2,2).rotateY(i*q).translate(0,.396*i-2.772,0)))
  const plume=grid(6,30,(u,v)=>{
    const w=.77*sin(v*PI)**.57,h=u*2-1
    const barb=Math.round(v*30)%4===1&&Math.abs(h)>.9?.68:1
    return [w*h*barb+.41*v*v,4.85*v-.51*Math.abs(h)*w,.18*(1-h*h)+.33*v*v]
  })
  const shaft=tube([[0,-.54,.18],[0,.17,.18],[.11,2.42,.259],[.41,4.85,.51]],.057)
  const coils=tube(Array.from({length:60},(_,i)=>{
    const a=i*.261
    return [1.41*sin(a),i*.068,1.41*cos(a)]
  }),.16,7,79)
  const wheel=join([new T.TorusGeometry(1,.068,5,36),...Array.from({length:6},(_,i)=>
    cube.clone().scale(.055,2,.084).rotateZ(i*PI/6))])
  const glass=new T.IcosahedronGeometry(1,1),blaze=flame.clone()
  function hanging(zone,mark,cloth,light){
    const {id,x,h,z}=zone,H=roof(zone.center)
    const [east,north]=displays[id]
    const r=id===2?-Math.sign(x)*.56:id===16||id===23?PI:Math.abs(east)>Math.abs(north)?Math.sign(east)*q:0
    const top=Math.min(10.24,H-1.173),base=top-4.68
    const p=front(put,x,h+base,z,r)
    const pole=(x,y,z,w,l,c=brass,a=0)=>p(cube,metal,x,y,z,w,l,w,c,0,0,a)
    const hoop=(x,y,z,w,c=gold,a=0,b=0)=>p(ring,metal,x,y,z,w,w,2.2,c,a,b)
    const drop=(x,y,z,c=light,s=1)=>{
      p(kit.lampBell,metal,x,y,z,1.04*s,s,1.04*s,gold)
      p(kit.garnet,m.glow,x,y-.88*s,z,.267*s,.91*s,.37*s,c)
      p(drum,metal,x,y-.84*s,z,.107*s,.11*s,.107*s,brass)
    }
    const cross=(y,w,d=.19)=>p(cube,metal,0,y,0,w,d,d,brass)
    const bracket=(w=2.59)=>{
      cross(4.61,w*2+.45)
      for(const s of sides){
        pole(w*s*.5,5.17,0,.089,Math.hypot(w,1.12),gold,s*Math.atan2(w,1.12))
        drop(w*s,4.49,0)
      }
    }
    const cage=(count,radius,level=4.55)=>{
      hoop(0,level,0,radius,gold,0,q)
      hoop(0,level+.172,0,radius-.08,brass,0,q)
      for(let i=0;i<count;i++){
        const a=tau*i/count,x=radius*sin(a),z=radius*cos(a)
        if(!(i%2))p(cube,metal,x/2,level+.568,z/2,.082,Math.hypot(radius,1.14),.082,brass,a,-Math.atan2(radius,1.14))
        drop(x,level-.109,z,i%2?amber:light,.85)
      }
    }
    const feather=(x,y,z,color)=>{
      p(plume,m.plain,x,y,z,1,1,1,color,0,0,-.49)
      p(shaft,metal,x,y,z,1,1,1,gold,0,0,-.49)
    }
    pole(0,(H-base+4.57)/2,0,.133,H-base-4.57)
    p(kit.abacus,metal,0,H-base-.54,0,.53,.55,.53,gold)
    // Panels of drying paper, watermarks and manuscript leaves.
    if([7,17,72,82,83].includes(id)){
      const tier=id===83?3:id===82?2:1,n=id===72?3:id===17?8:id===7?6:4
      cage(8,2.33)
      if(tier>1)for(let i=0;i<n;i++)pole(2*sin(tau*i/n),2.471,2*cos(tau*i/n),.069,4.21)
      for(let j=0;j<tier;j++)for(let i=0;i<n;i++){
        const a=tau*(i+.5)/n,w=4.13*sin(PI/n),x=2*cos(PI/n)*sin(a),z=2*cos(PI/n)*cos(a)
        const u=4.6-j*4.41/tier,l=(id===17?2.68+.72*cos(i*7.25):4.15/tier)
        if(j&&!i)p(ring,metal,0,u,0,2.08,2.08,2,brass,0,q)
        p(cube,m.plain,x,u,z,w+.27,.127,.184,oak,a)
        p(vellum,m.plain,x,u-l,z,w*.94,l,.73,i%3?ivory:steel,a)
        const size=Math.min(w*.27,l*.23),d=id===82?.086:.112
        p(badges[id===17?'letter':mark],metal,x+d*sin(a),u-.41*l,z+d*cos(a),size,size,.51,brass,a)
        if(id===17||id===72)p(kit.pennon,m.plain,x+.176*sin(a),u-l-.56,z+.176*cos(a),.251,l+.56,.66,cloth,a)
        for(const s of sides)p(cube,metal,x+.33*w*s*cos(a),u,z-.33*w*s*sin(a),.124,.33,.34,gold,a)
      }
      drop(0,.48,0,amber,1.44)
      pole(0,2.56,0,.104,4.19)
    }else if([38,42,63,92].includes(id)){
      cage(6,2.64)
      pole(0,2.54,0,.101,4.8)
      if(id===63){
        for(let i=0;i<23;i++){
          const a=.448*i,y=.183*i
          p(cube,m.plain,1.21*sin(a),y,1.21*cos(a),.591,.144,2.42,oak,a)
          p(cube,metal,2.42*sin(a),y,2.42*cos(a),.625,.176,.124,gold,a)
        }
      }else{
        p(scroll,m.plain,0,0,0,1,1,1,ivory)
        p(ruling,m.plain,0,0,0,1,1,1,id===92?ebony:cloth)
        for(let i=0;i<18;i++){
          const u=(i+.5)/18,a=u*10.9,d=2.281-.69*u,x=d*sin(a),z=d*cos(a),y=3.69*u+.33+i%4*.09
          if(id===92){
            p(drum,m.plain,x,y,z,.136,.065,.085,ebony,a,q)
            p(cube,m.plain,x+.116*cos(a),y+.21,z-.116*sin(a),.041,.46,.046,ebony,a)
          }else if(i%2===0)p(kit.star,metal,x,y,z,.202,.257,.254,gold,a)
        }
      }
      drop(0,.26,0,light,1.18)
    }else if(id===39){
      cage(6,2.41)
      pole(0,2.49,0,.147,4.54)
      p(coils,metal,0,.33,0,1,1,1,gold)
      p(coils,m.plain,0,.33,0,.934,1,.934,0x1b3975,PI)
      for(const s of sides){
        p(glass,metal,.453*s,4.39,-1.43*s,.665,.32,.471,brass)
        for(const d of sides)p(glass,m.glow,.66*s,4.524,-1.43*s+.283*d,.118,.118,.118,light)
      }
      p(kit.garnet,m.glow,0,.2,0,.51,1.48,.64,light)
      hoop(0,1.04,0,.96)
    }else if(id===18||id===107){
      const w=id===107?2.43:1.84
      hoop(0,4.67,0,.537)
      p(kit.basin,metal,0,.26,0,w*.85,1.66,w*.85,brass)
      for(const y of [1.39,1.73])hoop(0,y,0,w,gold,0,q)
      for(let i=0;i<4;i++){
        const a=PI/4+i*q
        p(links,metal,w*.61*sin(a),3.14,w*.61*cos(a),.79,.62,.79,gold,a,-.55,0,55)
        if(id===18)for(const s of sides){
          const b=a+s*.35
          p(cube,metal,w*sin(b),2.69,w*cos(b),.083,2.18,.083,brass)
        }
      }
      if(id===18)hoop(0,3.75,0,w,gold,0,q)
      for(let i=0;i<9;i++){
        const a=tau*i/9
        p(cube,m.plain,.917*sin(a),1.69,.917*cos(a),1.23,.36,1.06,i%2?oak:ivory,a,.29,0,35)
        p(blaze,m.flame,1.09*sin(a),2.32,1.09*cos(a),.41,.937+.536*sin(a*2),.45,new T.Color(3.21,.17,.023),0,0,0,56)
      }
      p(kit.garnet,m.glow,0,1.36,0,.72,2.27,.78,new T.Color(3.84,.299,.04))
      lanterns.push(V(x,h+base+2.1,z))
    }else if(id===12||id===84){
      bracket(3.04)
      pole(0,2.64,0,.118,4.1)
      hoop(0,3.48,0,.542)
      p(kit.sun,metal,0,3.48,.09,.466,.466,.76,gold)
      const lean=id===84?.083:-.163
      p(cube,metal,0,3.46,0,4.88,.15,.156,gold,0,0,lean)
      for(const s of sides){
        const u=s*2.157,y=.68+u*Math.tan(lean)
        p(kit.basin,metal,u,y,0,.871,.561,.871,brass)
        for(let i=0;i<3;i++){
          const a=tau*i/3
          p(cube,metal,u+.476*sin(a),y+1.601,.476*cos(a),.048,2.52,.048,gold,a,-.39)
          p(glass,m.plain,u+.389*sin(a),y+.53,.389*cos(a),.39,.24,.39,s<0?steel:gold)
        }
      }
      drop(0,.931,0)
    }else if([69,70,99,101,102].includes(id)){
      bracket(3.13)
      const heavy=id===102
      const n=heavy?3:id===69||id===99?2:1
      const y=heavy?3.53:2.65
      for(let i=0;i<n;i++){
        const u=(i-(n-1)/2)*2.22,d=heavy?.78:n===1?1.94:i===0?1.36:.87
        pole(u,(4.65+y)/2,.087,.126,4.65-y)
        if(id!==101)p(kit.ratchet,m.turn,u,y,0,d*2.62,d*2.62,1.39,gold)
        p(drum,m.plain,u,y,0,d*.866,.287,d*.866,ebony,0,q)
        for(const s of sides){
          p(wheel,metal,u,y,.179*s,d*.856,d*.856,.932,gold)
          p(drum,metal,u,y,.22*s,d*.241,.153,d*.241,brass,0,q)
          p(drum,m.glow,u,y,.303*s,d*.114,.036,d*.114,light,0,q)
        }
        if(heavy){
          const v=.3+.46*i
          for(const s of sides)pole(u+.592*s,1.87+v*.5,.12,.079,3.33-v)
          p(kit.abacus,m.edge,u,v-.41,.12,.682,1.41,.682,steel)
          for(const b of [v-.31,v+.729])p(kit.binding,metal,u,b,.12,.748,.147,.75,brass)
        }
      }
      if(!heavy)for(const s of sides){
        const dx=id===101?0:2.36*s
        const crossed=id===101
        p(cube,metal,s*(crossed?1.86:2.36),4.576,0,.214,.208,crossed?1.731:.83,gold)
        if(crossed)for(const side of sides){
          p(links,metal,0,2.271,(.693+s*.095)*side,1.22,1,1.22,gold,0,0,s*.66,56)
          if(s===1){
            p(kit.escutcheon,metal,0,1.64,1.045*side,.673,1.32,.17,gold,side===1?0:PI)
            p(badges.key,m.plain,0,2.32,1.081*side,.457,.473,.55,ebony)
          }
        }else{
          p(links,metal,dx,2.266,.064,1,.82,1,brass,0,0,0,48)
          p(kit.garnet,metal,dx,-.479,.064,.413,1.19,.514,gold)
        }
      }
    }else if(id===105||id===106||id===40){
      bracket(2.67)
      if(id===105){
        p(cube,m.plain,0,2.32,0,3.52,4.24,.826,ivory)
        p(drum,m.plain,-1.76,2.33,0,.568,4.63,.571,oak)
        for(const s of sides){
          p(cube,m.plain,0,2.32,s*.48,3.79,4.56,.179,cloth)
          for(const d of sides){
            p(cube,metal,d*1.794,2.32,s*.602,.084,4.46,.081,gold)
            p(cube,metal,0,2.32+d*2.12,s*.602,3.62,.093,.085,gold)
            p(links,metal,0,2.32,s*.839,1.08,.97,1.08,brass,0,0,d*.722,61)
          }
          p(kit.moon,metal,0,3.75,s*.669,.467,.496,.48,gold,s===1?0:PI)
          p(kit.escutcheon,metal,0,1.71,1.128*s,.531,1.046,.293,gold,s===1?0:PI)
          p(badges.key,m.plain,0,2.257,s*1.166,.41,.45,.36,ebony)
        }
      }else{
        const w=id===106?4.17:2.51
        p(drum,m.plain,0,4.35,0,.44,w+.36,.44,cloth,0,0,q)
        p(vellum,m.plain,0,.23,0,w,4.07,2.47,cloth)
        p(cube,metal,0,.24,.339,w+.19,.137,.193,gold)
        for(const s of sides){
          pole(s*(w*.5-.075),2.26,.194,.081,4.32,gold)
          p(drum,metal,s*(w/2+.123),4.365,0,.521,.251,.516,brass,0,0,q)
          p(ring,metal,0,2.63,.279*s,.92,.92,1.5,gold)
          p(badges.seal,metal,0,2.583,.36*s,.619,.827,.358,gold)
        }
        drop(0,.21,.416)
      }
    }else if([4,9,81,108].includes(id)){
      bracket()
      for(const s of sides){
        pole(1.918*s,2.31,0,.217,4.62)
        if(id!==4){
          const u=.96*s
          pole(u,3.47,0,.19,2.49)
          for(let k=0;k<=8;k++)p(drum,metal,u,2.44+k*.24,0,.242,.104,.242,gold,0,0,.175)
        }
        p(cube,metal,0,.295,s*.861,4.41,.091,.073,gold)
      }
      p(cube,m.plain,0,.29,0,4.49,.345,1.684,oak)
      if(id===9){
        for(let i=0;i<3;i++)p(drum,metal,0,1+i*.83,0,.414,3.71,.414,i===1?steel:brass,0,0,q)
      }else{
        p(cube,metal,0,2.41,0,3.71,.21,1.183,gold)
        p(cube,m.plain,0,1.09,0,2.96,1.25,1.33,id===108?ebony:ivory)
        for(let i=0;i<3;i++)p(cube,m.plain,0,.69+.424*i,0,3.12,.105,1.452,cloth)
        if(id===4){
          pole(0,3.49,0,.117,2.13)
          p(cube,metal,0,2.192,.417,3.43,.441,.072,steel,0,0,-.114)
        }
      }
      p(badges[mark],metal,0,3.69,.31,.866,.85,.671,gold)
    }else if([29,30,31,89,90,91,103].includes(id)){
      bracket(2.9)
      p(kit.archivolt,m.plain,0,2.23,0,2.55,2.39,.428,oak)
      p(kit.giltRib,metal,0,2.24,.05,2.55,2.39,.176,gold)
      for(const s of sides)pole(s*2.54,1.31,-.169,.147,2.56)
      p(cube,m.plain,0,.112,-.07,5.51,.417,.855,oak)
      if(id===90){
        p(kit.giltRib,metal,0,.059,.153,2.51,1.78,.271,gold)
        p(kit.tracery,metal,0,.059,-.144,2.45,1.776,.19,brass)
        cross(1.93,5.15)
        for(let j=-1;j<=1;j++){
          p(vellum,m.plain,j*1.147,1.98,.076,1.03,1.36,.53,ivory)
          for(let k=0;k<5;k++)p(cube,m.plain,j*1.147,2.34+k*.138,.182,.765,.042,.037,ebony)
        }
      }else{
        const strings=id===30||id===89
        for(let i=-9;i<=9;i++){
          const u=.244*i,l=strings?2.929+.56*cos(i*.367):id===31?1.44+.195*Math.abs(i):3.86-.192*Math.abs(i)
          if(strings){
            pole(u,.21+l/2,0,.043,l,i%4?gold:steel)
            if(i<9){
              const dy=.56*(cos((i+1)*.367)-cos(i*.367))
              p(cube,metal,u+.122,.226+l+dy/2,0,Math.hypot(.244,dy)+.064,.117,.14,gold,0,0,Math.atan2(dy,.244))
            }
          }
          else{
            p(drum,metal,u,.21+l/2,0,.109,l,.109,i%3?steel:brass)
            p(cube,m.plain,u,.77,.102,.14,.127,.021,ebony)
          }
          p(drum,metal,u,.226+l,0,.124,strings?.203:.091,.124,gold)
        }
        if(strings)cross(2.48,4.97,.071)
        if(id===91)p(kit.star,metal,0,2.41,.289,1.643,1.67,.586,gold)
        if(id===29)feather(-1.55,.155,.269,ivory)
        for(let i=-12;i<=12;i++)p(cube,m.plain,i*.192,.155,.417,.169,.31,.391,i%3===0?ebony:ivory)
      }
    }else if([2,16,22,34,41,71,73,87].includes(id)){
      bracket()
      for(const s of sides){
        pole(s*2.019,2.26,0,.086,4.67,gold)
        p(cube,metal,0,.21,s*.485,4.57,.104,.114,gold)
      }
      p(cube,m.plain,0,.351,0,4.49,.235,1.048,oak)
      if(id===41||id===87){
        p(cube,m.plain,0,2.424,0,4.062,3.974,.473,ebony)
        for(let i=-3;i<=3;i++)for(let j=0;j<5;j++){
          const u=i*.536,v=.876+j*.752
          p(cube,m.plain,u,v,.27,.471,.648,.166,j%2?oak:cloth)
          p(cube,metal,u,v+.082,.39,.251,.124,.098,gold)
          if(id===41&&(i+j)%3===0)p(badges.letter,metal,u,v-.143,.39,.213,.174,.28,ivory)
        }
        p(badges[mark],metal,0,2.295,-.314,1.477,1.47,.883,gold)
      }else if(id===71){
        for(let j=0;j<=4;j++){
          const v=.864+j*.777
          p(drum,m.plain,0,v,0,.386,3.67,.386,j%2?ivory:cloth,0,0,q)
          for(const s of sides)p(drum,metal,s*1.517,v,0,.407,.178,.407,gold,0,0,q)
        }
      }else{
        if(id===73)feather(-.591,.367,.653,gold)
        if(id===34){
          hoop(0,2.38,-.566,2.731)
          p(orbit,m.turn,0,2.38,-.57,1.949,1.949,1,gold)
        }
        for(const s of sides){
          const a=s*.256,u=.967*s
          p(cube,m.plain,u,2.34,-.141,2.13,3.66,.382,cloth,a)
          p(badges[mark],metal,u,2.32,-.418,.697,.724,.652,gold,a+PI)
          p(ring,metal,u,2.32,-.398,.944,.944,1.37,gold,a)
          for(const y of [.721,3.981])p(cube,metal,u,y,-.362,1.99,.072,.067,brass,a)
          p(vellum,id===2?metal:m.plain,u,.621,.08,1.957,3.45,.71,id===2?brass:ivory,a)
          const stamp=id===16?'sun':id===22?'moon':mark
          p(badges[stamp],metal,u,3.173,.193,.571,.542,.44,id===2?gold:brass,a)
          if(id===16||id===2){
            for(const b of sides){
              p(cube,metal,u+.822*b,2.333,.19-.211*s*b,.101,3.317,.073,gold,a)
              p(cube,metal,u,2.331+1.611*b,.19,1.813,.113,.074,gold,a)
            }
            p(kit.trefoil,metal,u,2.68,.293,.329,.991,.24,gold,a)
          }
          for(let i=0;i<7;i++){
            if(id===22&&s>0&&i<4)continue
            p(cube,m.plain,u,1.05+i*.212,.194,i%3?1.433:1.111,.054,.031,ebony,a)
          }
          if(id===22&&s>0)for(let i=0;i<3;i++){
            p(vellum,m.plain,.461+i*.681,.02-i*.127,.594+.19*i,.397,.522,.677,ivory,.47*i,.17,i*.201)
          }
        }
        pole(0,2.374,.38,.103,3.86,gold)
      }
    }else if([8,13,15,74,75,76,77].includes(id)){
      cage(id===75?4:8,2.456)
      pole(0,2.55,0,.091,4.417)
      const n=id===75?4:id===8||id===77?2:1
      const R=n===1?0:1.51
      for(let i=0;i<n;i++){
        const a=tau*i/n,x=R*cos(a),z=R*sin(a),w=n===1?1.73:.92
        p(kit.basin,metal,x,.58,z,w,.972,w,brass)
        p(drum,m.tide,x,1.46,z,w*.963,.069,w*.963,light)
        for(let j=0;j<3;j++){
          const b=tau*j/3
          pole(x+w*sin(b),2.977,z+w*cos(b),.055,3.224,gold)
        }
        if(id===75||id===8){
          p(kit.garnet,m.glow,x,2.12,z,.394,1.196,.515,light)
          pole(x,3.912,z,.066,1.367)
        }
      }
      if(id===13||id===74){
        const levels=id===13?3:1
        for(let i=1;i<=levels;i++){
          const y=1.46+i*.64,w=1.57-i*.373
          p(kit.basin,metal,0,y-.432,0,w,.467,w,gold)
          p(drum,m.tide,0,y,0,w,.052,w,light)
          for(let j=0;j<6;j++){
            const a=j*PI/3
            p(drum,m.tide,w*.977*sin(a),y-.331,w*.977*cos(a),.071,.694,.071,light)
          }
        }
        const size=id===13?.608:1.121
        p(kit.moon,metal,0,4.47-size,0,size,size,1.531,gold)
        p(kit.garnet,m.glow,.239,4.19-size,0,.226,.591,.31,light)
      }else if(id===77){
        for(const s of sides){
          p(cube,metal,0,3.46,.327*s,4.916,.412,.127,gold)
          pole(2.341*s,4.04,0,.103,1.089)
          p(drum,m.tide,1.937*s,2.51,0,.212,2.128,.228,light)
        }
        p(cube,m.tide,0,3.61,0,4.11,.162,.548,light)
        p(badges.tide,metal,0,2.546,0,1.029,1.077,1.64,gold)
      }else if(id===8){
        p(drum,m.plain,0,2.816,0,1.12,.33,1.12,cloth,0,q)
        for(const s of sides)p(badges.seal,metal,0,2.816,.196*s,.928,1.02,.411,gold)
        hoop(0,2.816,0,1.127)
      }else if(id===76){
        p(cube,m.plain,0,3.036,0,2.331,2.913,.379,ebony)
        for(const s of sides){
          pole(1.144*s,3.036,0,.129,3.014,gold)
          p(badges.seal,metal,0,3.019,.249*s,.921,1.185,.652,gold)
          cross(3.035+1.399*s,2.536)
        }
      }else if(id===15){
        hoop(0,3.024,0,1.397)
        p(kit.garnet,m.glow,0,1.861,0,.786,2.27,.824,light)
        for(const s of sides)drop(1.161*s,3.712,0,amber,.74)
      }
    }else if([19,53,6,28,33,66,100].includes(id)){
      cage(6,2.26)
      hoop(0,3.633,0,1.089)
      if(id===19||id===53){
        pole(-1.31,2.49,-.19,.111,4.08)
        cross(4.52,3.24)
        feather(-1.188,.52,0,id===19?cloth:gold)
        p(kit.urn,metal,-1.31,-.066,0,2.34,1.88,2.34,brass)
      }else{
        const n=id===6?3:id===33?2:1
        for(let j=0;j<n;j++){
          const a=(j-(n-1)/2)*1.21
          pole(a,4,0,.062,1.38)
          p(badges.key,metal,a,1.961,0,n===1?2.33:1.55,2.01,3.27,j%2?steel:gold)
          p(kit.garnet,m.glow,a,2.611,0,.19,.591,.27,light)
        }
        if(id===100||id===33)p(kit.giltRib,metal,0,.043,-.172,2.267,4.437,.256,gold)
      }
    }else if(id===35){
      // Hinged six-sided cabinet under the star officer's seal.
      cage(6,2.19)
      pole(0,2.59,0,.113,4.417)
      for(let i=0;i<6;i++){
        const a=i*PI/3,x=sin(a),z=cos(a)
        p(cube,m.plain,1.392*x,1.607,1.392*z,1.677,2.311,.198,oak,a)
        for(const y of [.527,2.39,2.717])p(cube,metal,1.449*x,y,1.449*z,1.783,.159,.183,gold,a)
        p(cube,metal,1.535*x,1.511,1.535*z,.141,2.09,.119,brass,a)
        p(badges.seal,metal,1.64*x,1.534,1.64*z,.681,.719,.43,gold,a)
        pole(1.61*sin(a+PI/6),2.559,1.61*cos(a+PI/6),.109,4.253)
      }
      p(kit.garnet,m.glow,0,2.54,0,.798,1.627,1.058,light)
      hoop(0,3.436,0,1.029)
    }else if([1,21,27,44,50,56,62].includes(id)){
      const n=id===1?10:id===27||id===50||id===62?6:4,R=id===1?2.87:1.86
      cage(n,R)
      for(let i=0;i<n;i++){
        const a=tau*i/n,x=R*sin(a),z=R*cos(a)
        pole(x,2.497,z,.126,4.22)
        if(id===50||id===44){
          const f=a+PI/n,L=R*cos(PI/n),w=2*R*sin(PI/n)
          const frame=front(put,zone.x+L*sin(r+f),h+base,zone.z+L*cos(r+f),r+f)
          frame(cube,metal,0,.538,0,w+.073,.225,.264,brass)
          frame(kit.giltRib,metal,0,.613,.089,w*.473,3.756,.112,gold)
          if(id===50){
            frame(vellum,m.plain,0,.546,-.112,w,3.88,.747,ivory)
            frame(kit.tracery,metal,0,.632,.069,w*.432,3.718,.083,brass)
            frame(badges.lamp,m.plain,0,2.149,.133,.373,.521,.612,ebony)
          }else{
            frame(kit.pennon,m.plain,0,.712,-.142,w*.438,3.598,.441,cloth)
            frame(kit.moon,metal,0,2.478,-.073,.769,.813,.686,gold)
            frame(kit.garnet,m.glow,0,1.101,.013,.189,.659,.234,amber)
          }
        }else if(i%2===0)p(badges[mark],metal,x,1.46,z,.466,.507,.827,gold,a)
      }
      hoop(0,.49,0,R,gold,0,q)
      p(kit.garnet,m.glow,0,.567,0,.937,3.681,1.18,id===50?amber:light)
      if(id===1||id===27||id===56){
        for(let i=0;i<n;i++){
          const a=tau*i/n,d=i%2?.4:.79
          drop(R*sin(a),.476,R*cos(a),i%2?light:amber,d)
        }
      }
      drop(0,.534,0,amber)
    }else{
      const dialFace=[23,32,52,85,86].includes(id)
      if(dialFace){
        const r=id===86?2.29:2.178
        p(drum,m.plain,0,2.318,-.11,r,.14,r,id===32?ivory:cloth,0,q)
        hoop(0,2.318,0,r)
        p(dial,metal,0,2.318,.027,1.132,1.132,1,gold)
        p(orbit,m.turn,0,2.318,.121,1,1,1,brass)
        if(id===86){
          p(wheel,metal,0,2.318,.223,1.74,1.74,.75,brass)
          p(drum,metal,0,2.318,.351,.184,5.28,.184,gold,0,0,-1.042)
        }else if(id!==32)p(badges[mark],metal,0,2.318,.239,1.074,1.07,.636,gold)
        p(dial,metal,0,2.318,-.243,1.124,1.124,.98,gold)
        p(orbit,m.turn,0,2.318,-.267,1.04,1.04,.771,brass)
        p(badges[id===32?'star':mark],metal,0,2.318,-.294,1.078,1.078,.722,gold,PI)
        if(id===23||id===52)for(const s of sides){
          const h=id===52?2.73:1.33
          p(cube,metal,2.267*s,h+.73,0,.078,2.51,.079,gold)
          drop(2.267*s,h-.47,0,id===52?light:amber,.971)
          hoop(2.267*s,h-.802,0,.614)
          p(cube,metal,2.01*s,h+.873,0,.771,.083,.117,gold)
        }
      }else{
        const lunar=[24,43,55,58,88].includes(id),twins=id===94
        const N=twins?2:1
        if(twins)bracket(2.93)
        for(let i=0;i<N;i++){
          const x=twins?i*3.04-1.52:0,d=twins?1.41:2.191
          if(twins)pole(x,4.11,0,.089,1.12)
          hoop(x,2.34,0,d,gold,0)
          hoop(x,2.34,0,d,brass,q)
          hoop(x,2.34,0,d+.153,gold,id*.617,1.173)
          if(lunar){
            p(kit.moon,metal,x,2.34,0,1.81,1.89,1.73,gold)
            if(id===24)pole(0,2.34,.238,.108,4.89,gold,.117)
            if(id===88)for(let i=-2;i<=2;i++)p(glass,metal,1.677*cos(i*.506),2.34+1.677*sin(i*.506),0,.236,.236,.236,i%2?steel:gold)
          }else{
            p(glass,m.glow,x,2.34,0,.271*d,.271*d,.271*d,id===61?amber:light)
            p(orbit,m.turn,x,2.34,0,.996*d,.996*d,1,gold,0,.641)
            pole(x,2.34,0,.088,d*2.13)
          }
        }
        if([5,25,59,65,67].includes(id)){
          p(drum,m.plain,0,2.31,2.087,1.187,.166,1.187,cloth,0,q)
          p(badges[mark],metal,0,2.31,2.234,.912,.911,.837,gold)
        }
        if(id===65)for(let j=0;j<8;j++)p(kit.pinnacle,metal,2.14*sin(j*PI/4),2.292,2.14*cos(j*PI/4),.253,1.48,.25,gold)
        if(id===36||id===51||id===57){
          // An arched crossing and two opposing flights on the stair models.
          for(const s of sides){
            if(id===36){
              p(kit.giltRib,metal,0,-.149,s*1.12,2.559,1.641,.145,gold)
              p(cube,metal,0,1.452,s*1.12,5.11,.107,.109,brass)
              pole(s*2.421,2.104,s*1.12,.084,4.496)
            }else for(let j=0;j<7;j++){
              const a=s*(.137*j+.115),b=id===57?1.16-j*.223:.247+j*.222
              p(cube,metal,2.313*sin(a),b,2.313*cos(a),.319,.116,1.04,gold,a)
              pole(2.83*sin(a),b+.334,2.83*cos(a),.052,.747)
            }
          }
        }
        if(id===43||id===55||id===58||id===64){
          const stamp=id===55?'shield':id===43?'seal':id===64?'eye':'orbit'
          for(const s of sides){
            p(drum,m.plain,s*1.71,1.324,0,.757,.324,.757,cloth,0,q)
            for(const b of sides)p(badges[stamp],metal,1.71*s,1.324,.196*b,.617,.59,.321,gold)
            hoop(s*1.71,1.324,0,.754)
            drop(s*1.71,.633,0,id===43?amber:light,.816)
          }
        }
        if(id===20||id===26||id===54||id===60||id===61){
          const count=id===20?4:id===26?8:id===54?10:id===61?6:12
          for(let j=0;j<count;j++){
            const a=tau*j/count,x=2.197*sin(a),y=2.34+2.197*cos(a)
            if(id===20||id===54)p(kit.star,metal,x,y,0,.414,j%2?.47:.92,1.049,gold,0,0,-a)
            else p(glass,j%3?metal:m.glow,x,y,0,.209,.209,.209,j%3?gold:id===61?amber:light)
          }
        }
      }
    }
  }
  const tapestry=grid(32,8,(u,v)=>[u-.5,v-.092*Math.sin(PI*u)*(1-v),.062*cos(u*10*PI)])
  const registers=join(Array.from({length:8},(_,i)=>new T.BoxGeometry(.619,.413,.099).translate(.702*(i-3.5),0,0)))
  const pulls=join(Array.from({length:8},(_,i)=>new T.BoxGeometry(.252,.071,.092).translate(.702*(i-3.5),0,0)))
  const pipes=drum.clone()
  function wall(p,mark,cloth,light,side,id,H){
    const emblem=badges[mark]
    // Shallow counters sit in front of the book spines and below the glazing.
    p(cube,m.plain,0,.65,1.417,5.36,1.29,.69,ebony)
    p(cube,m.plain,0,1.32,1.44,5.57,.18,.91,oak)
    p(cube,metal,0,1.22,1.82,5.59,.066,.11,brass)
    for(let j=-2;j<=2;j++){
      p(cube,m.plain,1.043*j,.74,1.796,.951,.754,.083,oak,0,0,0,43)
      p(cube,metal,1.043*j,.74,1.86,.246,.068,.067,gold,0,0,0,29)
    }
    for(const s of sides){
      p(kit.clusteredPier,m.plain,2.57*s,0,1.62,.193,1.36,.19,oak)
      p(kit.abacus,metal,2.57*s,.12,1.62,.23,.23,.23,brass)
      readerLight(p,2.33*s,1.41,1.61)
    }
    const style=elevations[id][side],top=Math.min(H-1.4,15.37)
    const theme=side===0?mark:side===2?'moon':side===3?'book':'star'
    if('RTPD'.includes(style)){
      p(kit.ogive,m.plain,0,1.39,.432,3.08,top-.94,.159,ebony)
      p(kit.archivolt,m.plain,0,1.36,.57,3.15,top-.92,.368,oak)
      p(kit.giltRib,metal,0,1.37,.749,3.08,top-.92,.18,gold)
      for(const s of sides){
        p(kit.clusteredPier,m.plain,3.071*s,0,.537,.266,top*.65,.34,oak)
        p(kit.abacus,metal,3.071*s,top*.643,.537,.301,.316,.39,gold)
      }
      if(style==='R'){
        const y=top*.56+.714
        p(disc,m.ruby,0,y,.619,2.59,2.59,1,cloth)
        for(const radius of [.97,2.386,2.605])p(ring,metal,0,y,.737,radius,radius,1.55,gold)
        for(let i=0;i<8;i++){
          const a=i*PI/4
          p(ring,metal,1.66*sin(a),y+1.66*cos(a),.754,.614,.773,.872,brass,0,0,-a)
          p(kit.garnet,m.glow,1.69*sin(a),y+1.69*cos(a),.819,.129,.291,.107,i%2?light:amber,0,0,-a,66)
        }
        p(emblem,metal,0,y,.908,.847,.873,.46,gold)
        p(kit.pennon,m.plain,0,1.47,.59,1.146,y-3.71,.96,cloth)
      }else if(style==='T'){
        const y=top*.842,h=y-2.81
        p(cube,metal,0,y,.974,5.8,.146,.155,gold)
        p(tapestry,metal,0,2.72,.858,4.573,h+.137,1,gold)
        p(tapestry,m.plain,0,2.91,.895,4.213,h-.067,1,cloth)
        p(emblem,metal,0,y-h*.45,1.016,1.32,1.54,.416,gold)
        p(ring,metal,0,y-h*.45,.987,1.756,1.756,1.453,brass)
        for(let i=-3;i<=3;i++){
          p(cube,metal,i*.643,y-.034,.93,.184,.479,.277,brass,0,0,0,66)
          p(kit.garnet,m.glow,i*.624,2.559-.089*h*cos(.445*i),.93,.088,.226,.096,i?light:amber)
        }
      }else if(style==='P'){
        for(let i=-6;i<=6;i++){
          const x=i*.419,h=top*(.81-.047*Math.abs(i))-1.228+.42*cos(id+i)
          p(pipes,metal,x,h/2+2.314,.994,.195,h,.195,i%3?brass:gold)
          p(cube,m.plain,x,3.214,1.187,.247,.174,.037,ebony,0,0,0,58)
          for(const y of [2.317,h+2.249])p(pipes,metal,x,y,.994,.217,.221,.217,gold)
        }
        p(cube,m.plain,0,1.816,.957,5.94,.867,1.091,oak)
        for(let i=-15;i<=15;i++)p(cube,m.plain,i*.165,1.911,1.513,.143,.329,.166,ivory,0,0,0,43)
      }else{
        p(cube,m.plain,0,5,.859,5.936,7.347,.49,ebony)
        for(let i=0;i<15;i++){
          const y=1.686+.467*i
          p(registers,m.plain,0,y,1.135,1,1,1,i%3?oak:cloth)
          p(pulls,metal,0,y,1.216,1,1,1,gold,0,0,0,61)
        }
        p(cube,metal,0,8.579,1.131,6.018,.118,.234,brass)
        p(emblem,metal,0,9.67,.813,.927,.958,.519,gold)
      }
    }else if(['moon','key','orbit','sun','plate','wheel'].includes(theme)){
      p(drum,m.plain,0,5.11,1.21,2.32,.18,2.32,cloth,0,q)
      p(ring,metal,0,5.11,1.32,2.27,2.27,2.23,gold)
      p(dial,metal,0,5.11,1.38,1.13,1.13,1,gold)
      p(orbit,m.turn,0,5.11,1.43,1,1,1,brass)
      p(badges[theme],metal,0,5.11,1.48,.98,.98,.74,gold)
      p(kit.garnet,m.glow,0,2.16,1.49,.18,.64,.23,light)
    }else if(['book','quill','letter','harp'].includes(theme)){
      for(const s of sides){
        const u=1.08*s
        p(cube,metal,u,6.97,1.46,2.11,.125,.127,brass)
        p(vellum,m.plain,u,2.62,1.45,1.86,4.37,.64,ivory)
        p(emblem,metal,u,5.95,1.56,.58,.58,.6,brass)
        for(let i=0;i<7;i++)p(cube,m.plain,u,3.21+i*.28,1.586,i%3===0?.87:1.36,.055,.02,ebony,0,0,0,29)
        for(let i=0;i<3;i++){
          p(cube,m.plain,u,1.493+i*.142,1.571,.755,.134,.51,i===1?cloth:oak,.107*i*s,0,0,40)
          p(cube,metal,u,1.46+i*.142,1.571,.66,.022,.53,gold,.107*i*s,0,0,26)
        }
      }
    }else{
      p(cube,metal,0,7.63,1.54,4.29,.12,.13,gold)
      p(kit.pennon,metal,0,2.48,1.43,1.51,5.15,.67,gold)
      p(kit.pennon,m.plain,0,2.59,1.48,1.41,5.01,.67,cloth)
      p(emblem,metal,0,5.52,1.59,.97,1.1,.57,gold)
      p(kit.garnet,m.glow,0,3.55,1.6,.2,.62,.23,light)
      for(const s of sides){
        p(kit.urn,metal,s*1.33,1.41,1.53,1.27,1.56,1.27,brass)
        p(kit.garnet,m.glow,s*1.33,2.26,1.53,.16,.33,.19,light)
      }
    }
    for(const s of sides){
      const u=2.29*s
      p(cube,metal,u,7.82,.88,.125,.131,1.47,brass)
      p(cube,metal,u,6.98,1.52,.071,1.73,.07,brass)
      p(kit.lampBell,metal,u,6.12,1.52,1.28,1.29,1.28,gold)
      p(kit.garnet,m.glow,u,5.16,1.52,.28,.983,.37,(id+side)%2?amber:light)
    }
  }

  // Wool, brass wire and a darker selvedge. Each repeat meets the next
  // at a bay boundary. Bake the embroidery once per cloth colour.
  const w=256,h=384,stitches=new Uint8Array(w*h),rugs=new Map()
  const warp=Float64Array.from({length:w},(_,i)=>7*sin(i*1.5))
  for(let j=0;j<h;j++){
    const y=Math.abs(j+.5-h/2),v=Math.abs(y%48-24),b=Math.abs(y-96),weft=5*cos(j*1.43)
    for(let i=0;i<w;i++){
      const x=Math.abs(i+.5-w/2),band=Math.abs(x-107)
      // A stitch is in a ring if its squared radius lies between the two edges.
      const leaf=(x*.94-35)**2+(b*.75-27)**2,medallion=x*x+b*b
      const border=band<1.3||band>12&&band<14||Math.abs(1.69*band+v-20)<1.9||band<4&&v<5
      const knot=Math.abs(x+b-78)<1.6||Math.abs(x+b-86)<1.3||
        medallion>53.4**2&&medallion<56.6**2||leaf>23.9**2&&leaf<26.1**2
      const stitch=warp[i]+weft+7*sin(.19*i+.04*j)
      stitches[j*w+i]=(border?221:x>91?47:knot?156:90)+stitch
    }
  }
  function rug(cloth){
    if(rugs.has(cloth))return rugs.get(cloth)
    // Each byte in the stencil holds one of just 256 shades. Use clamped
    // channels when constructing the palette to preserve the dye's rounding.
    const rgba=new Uint8ClampedArray(256*4),palette=new Uint32Array(rgba.buffer)
    for(let shade=0;shade<256;shade++){
      for(let k=0;k<3;k++){
        const c=cloth>>(16-8*k)&255
        rgba[shade*4+k]=shade>190?shade*[.946,.657,.346][k]:shade>122?c*.84+[63,36,11][k]:c*shade*.0084
      }
      rgba[shade*4+3]=255
    }
    // Both views use the same native byte order; the texture still receives RGBA bytes.
    const pixels=new Uint32Array(stitches.length)
    for(let i=0;i<stitches.length;i++)pixels[i]=palette[stitches[i]]
    const texture=new T.DataTexture(new Uint8Array(pixels.buffer),w,h)
    texture.generateMipmaps=true
    texture.colorSpace=T.SRGBColorSpace
    texture.minFilter=T.LinearMipmapLinearFilter
    texture.magFilter=T.LinearFilter
    texture.needsUpdate=true
    const {uniforms,vertexShader,fragmentShader,side}=m.carpet
    const material=new T.ShaderMaterial({defines:{CARPET:1,TEXTURED:1},uniforms:{...uniforms,pattern:{value:texture}},vertexShader,fragmentShader,side})
    material.addEventListener('dispose',()=>texture.dispose())
    rugs.set(cloth,material)
    return material
  }
  // One level of the stair. Fold the same carpet over each tread and
  // riser, keeping the stone margins clear and the brass rods in the folds.
  const stairRug=grid(1,56,(u,v)=>{
    const n=Math.round(v*56)
    return [(u-.5)*5.38,(Math.ceil(n/2)-14)*.16+.009,(Math.floor(n/2)-14)*7.6/28-(n===56?0:.016)]
  },false,true)
  const rods=join(Array.from({length:7},(_,i)=>{
    const k=i*4-14
    return new T.BoxGeometry(5.57,.038,.047).translate(0,k*.16+.032,k*7.6/28-.045)
  }))
  function stair(t,cloth,light,mark){
    const {x,h,z,step:s}=t,p=front(put,x,h,z,s.angle)
    p(stairRug,rug(cloth),0,0,0,1,1,1,0xffffff,0,0,0,94)
    p(rods,metal,0,0,0,1,1,1,brass,0,0,0,35)
    const slope=Math.atan2(4.48,7.6),length=Math.hypot(4.48,7.6)
    // Mark every second arch from both landings.
    if((t.i+t.j)%2){
      for(const d of sides)p(kit.giltRib,metal,0,4.4,-.305+d*.388,3.494,5.24,.117,gold,d<0?PI:0,0,0,54)
      p(cube,metal,0,8.366,-.305,.103,1.955,.103,gold)
      p(kit.lampBell,metal,0,7.416,-.305,1.516,1.349,1.516,gold)
      p(kit.garnet,m.glow,0,6.428,-.305,.378,1.014,.45,light)
    }
    for(const d of sides){
      p(cube,m.plain,d*3.608,.606,0,.059,1.162,length,cloth,0,-slope)
      for(const y of [.26,1.2])p(cube,metal,d*3.58,y,0,.089,.086,length,gold,0,-slope)
      const a=-d*q
      p(kit.pennon,metal,d*3.596,2.394,1.88,.765,2.821,.32,gold,a)
      p(kit.pennon,m.plain,d*3.577,2.477,1.88,.683,2.704,.3,cloth,a)
      p(badges[mark],metal,d*3.548,3.92,1.88,.481,.627,.111,gold,a)
      p(cube,metal,d*3.562,5.228,1.88,.103,.091,1.728,gold)
      p(cube,metal,d*3.32,3.154,0,.657,1.122,.15,brass)
      p(kit.garnet,m.glow,d*3.053,2.678,0,.259,.975,.357,light,a)
      for(const v of sides)p(kit.lampBell,metal,d*3.053,3.166+v*.408,0,.943,.974,.943,gold,0,v<0?PI:0)
      lanterns.push(V(x+d*2.918*s.dz,h+3.16,z-d*2.918*s.dx))
    }
  }
  const edge=join(sides.flatMap(s=>[
    new T.BoxGeometry(.047,.012,7.6).translate(s*2.618,0,0),
    new T.BoxGeometry(.026,.011,7.6).translate(s*1.924,0,0)
  ]))
  const petal=grid(96,2,(u,v)=>{
    const a=tau*u,r=2.59+v*(.866+.51*cos(8*a))
    return [r*sin(a),r*cos(a),0]
  })
  const lace=grid(96,1,(u,v)=>{
    const a=tau*u,r=3.316+.51*cos(8*a)+.077*v
    return [r*sin(a),r*cos(a),0]
  })
  const octagon=new T.RingGeometry(2.41,3.79,8,1,PI/8)
  const rim=new T.RingGeometry(3.61,3.71,8,1,PI/8)
  const compass=join(Array.from({length:16},(_,i)=>{
    const blazon=(i%2?kit.star:kit.sun).clone()
    return blazon.scale(.169,i%4?.315:.714,.118).translate(0,3.139,0).rotateZ(i*PI/8)
  }))
  function inlay(p,zone,cloth,mark,lock){
    const {id,kind,cells}=zone
    const lotus=[4,13,18,19,21,27,29,31,38,39,40,42,43,44,48,50,56,60,62,74,75,83,89,92,107].includes(id)
    const square=['ink','ban'].includes(kind)||[5,6,7,9,12,35,41,55,61,67,69,70,71,72,81,82,84,87,99,101,102].includes(id)
    const ink=0x221927,wire=0xd8974e
    const dais=lotus?petal:square?octagon:disc
    const radius=dais===disc?3.63:1
    p(dais,m.plain,0,lock?.029:.049,0,radius,radius,1,ink,0,-q)
    if(lotus||square)p(lotus?lace:rim,metal,0,.064,0,1,1,1,gold,0,-q)
    else p(ring,metal,0,.061,0,3.516,3.516,.214,wire,0,-q)
    if(lotus||kind==='well'||kind==='sky'||id===1||id===34){
      p(compass,metal,0,.072,0,1,1,1,wire,0,-q)
    }else{
      p(dial,metal,0,.072,0,1.83,1.83,.18,wire,0,-q)
    }
    // The lock's cyan ring is at +.042 m. Keep its background below it.
    p(disc,rug(cloth),0,lock?.035:.063,0,2.664,2.664,1,0xffffff,0,-q)
    p(ring,metal,0,.071,0,2.587,2.587,.207,gold,0,-q)
    const size=lock?1.071:1.66
    p(badges[mark],metal,0,.089,0,size,size,.113,gold,0,-q)
    const broad=cells.filter(t=>!t.step&&Math.abs(t.i-zone.i)<=1&&Math.abs(t.j-zone.j)<=1).length===9
    if(!broad||[68,93,104,37,46,14,73].includes(id))return
    if(kind==='ink'){
      const angles=id===13?[q,-q]:id===76?[0,PI]:[0,q,PI,-q]
      if(id===77)for(const s of sides){
        p(plane,m.tide,2.966*s,.048,0,.564,21.9,1,0x0e538b,0,-q)
        for(const d of sides)p(cube,metal,2.966*s+.282*d,.055,0,.065,.043,22.07,gold)
      }
      for(const a of angles){
        const x=7.61*sin(a),z=7.61*cos(a)
        p(disc,m.tide,x,.036,z,1.589,1.589,1,0x193372,0,-q)
        p(ring,metal,x,.055,z,1.586,1.586,.381,gold,0,-q)
        if(id===74||id===44||id===8||id===76){
          p(badges[mark],metal,x,.072,z,1.285,1.285,.089,gold,a,-q)
          p(ring,metal,x,.062,z,1.376,1.376,.193,brass,0,-q)
        }else for(let j=-2;j<=2;j++){
          p(cube,metal,x+.48*j*cos(a),.061,z-.48*j*sin(a),.074,.042,2*Math.sqrt(2.49-.23*j*j),brass,a,0,0,37)
        }
      }
    }else if(!square){
      if(lotus)p(lace,metal,0,.039,0,2.22,2.22,.289,wire,0,-q)
      else for(const d of [6.88,7.269])p(ring,metal,0,.034,0,d,d,.219,brass,0,-q)
    }else{
      p(rim,metal,0,.039,0,1.92,1.92,.312,brass,0,-q)
    }
  }
  return (zone,cloth,light)=>{
    const {x,h,z,id,cells,kind}=zone,mark=displays[id][2]
    const sky=kind==='sky',nave=sky||kind==='well'||kind==='entry'||id===37
    const runners=nave?null:aisles(zone)
    const p=front(put,x,h,z)
    for(const t of cells){
      if(t.step){
        stair(t,cloth,light,mark)
        continue
      }
      const directions=runners?.get(t)||0
      const along=nave?t.i===zone.i&&![80,95,98].includes(id):directions&5
      const across=nave?t.j===zone.j&&![3,10,49,96,97].includes(id):directions&10
      if(sky&&(along||across)&&Math.hypot(t.i-zone.i,t.j-zone.j)>1){
        const a=along?0:q
        put(edge,metal,t.x,h+.023,t.z,.682,1,1,brass,a,0,0,86)
        put(kit.star,metal,t.x,h+.036,t.z,.639,1.237,.214,gold,a,-q,0,79)
        for(const s of sides)put(ring,metal,t.x+2.247*s*sin(a),h+.041,t.z+2.247*s*cos(a),.442,.442,.113,gold,0,-q,0,68)
      }
      if((along||across)&&!sky){
        for(const r of along&&across?[0,q]:[along?0:q]){
          const mask=r?across:along
          const offset=nave||mask===5||mask===10?0:(mask===1||mask===8?-.555:.555)
          const u=t.x+(r?offset:0),v=t.z+(r?0:offset),length=offset?6.49:7.6
          put(plane,rug(cloth),u,h+(r?.021:.012),v,5.38,length,1,0xffffff,r,-q,0,101)
          put(edge,metal,u,h+(r?.032:.021),v,1,1,length/7.6,brass,r,0,0,66)
        }
      }
    }
    for(let side=0;side<4;side++){
      const bay=bays.get(id*4+side)
      if(!bay)continue
      const {e,r}=bay
      wall(front(put,e.x,h,e.z,r),mark,cloth,light,side,id,roof(zone.center))
      Object.assign(layout.block(e.x+1.45*sin(r),e.z+1.45*cos(r),2.8,.45,1.42),{layer:h,angle:r})
      for(const s of sides)lanterns.push(V(e.x+2.33*s*cos(r)+1.96*sin(r),h+2.06,e.z-2.33*s*sin(r)+1.96*cos(r)))
    }
    if(sky||id===46){
      const d=id===46?21.84:id===68?19.79:10.52
      p(dial,metal,0,.076,0,d/1.68,d/1.68,.234,gold,0,-q)
      for(const w of [.906,1.113])p(ring,metal,0,.048,0,d*w,d*w,.16,brass,0,-q)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        p(badges[i%2?'moon':mark],metal,d*sin(a),.097,d*cos(a),.709,.734,.15,gold,a,-q)
      }
    }
    if(id===2){
      // The catalogue leaves flank the distant frontispiece on the stair.
      for(const s of sides)hanging({...zone,x:x+15.2*s},mark,cloth,light)
    }else if(!sky&&kind!=='well'&&kind!=='entry'&&id!==37)hanging(zone,mark,cloth,light)
    // Leave the turquoise interaction ring proud of the floor decoration.
    const lock=layout.survey.devices.some(d=>d.trigger===zone.center)
    inlay(p,zone,cloth,mark,lock)
    return badges[mark]
  }
}
