import {PI,sin,cos,tau,grid,tube,rings,join,ellipsoid,V} from './geometry.js'
import {front} from './outer-gate.js'
import {flower,raceme,rosette,needles} from './skybridge-gardens.js'

// Landmarks have a round footprint on the open crossings. Wall versions sit on
// half-depth brackets, clear of the parapet and the centre of the walkable bay.
const gold=0xf1bd68,silver=0xe7efff,ink=0x253149,brass=0xaf653a,oak=0x734332
const jade=0x348665,pine=0x1d573d,plum=0xd496d9,ivory=0xfff2ce
const sides=[-1,1],q=PI/2
export function sculptures({kit:k,m,drum,cube,cap,ring,put,lanterns,candles},
    {crystal,hex,petal,blade,leafArch,inlay,bow,dew,amber}){
  const metal=m.bronze
  const sphere=ellipsoid(0,0,0,1,1,1,12)
  const shaft=drum.clone()
  const stem=tube([[0,0,0],[.32,.33,.09],[-.17,.76,.14],[.11,1,0]],.047,5,13)
  const vine=tube(Array.from({length:21},(_,i)=>[sin(i*.53),i*.05,cos(i*.53)]),.053,5,26)
  const fluke=tube([[-1.73,1.13,0],[-1.27,.52,0],[0,0,0],[1.27,.52,0],[1.73,1.13,0]],.16,7,16)
  const beak=tube([[0,0,0],[.38,.12,0],[.65,.67,0],[1.13,.86,0]],.112,6,12)
  const cup=rings([[0,.56],[.13,.57],[.34,.18],[1.18,.12],[1.56,.36],[1.72,.77],[2.4,1],[2.51,.94]],14,18)
  const vane=grid(4,8,(u,v)=>{
    const a=.75*v+(u-.5)*(.18+.9*sin(v*PI)),r=.15+v*1.85
    return [sin(a)*r,cos(a)*r,.26*sin(v*PI)+(u-.5)*.21]
  })
  const fin=grid(3,12,(u,v)=>{
    const a=v*5.21,r=1.16+.59*sin(PI*v)+(u-.5)*.74*sin(PI*v)
    return [sin(a)*r,v*4.57,cos(a)*r]
  })
  const finTrim=tube(Array.from({length:17},(_,i)=>{
    const a=i*5.21/16,r=1.16+.96*sin(i*PI/16)
    return [sin(a)*r,i*4.57/16,cos(a)*r]
  }),.052,4,24)
  const sash=grid(4,14,(u,v)=>[(u-.5)*(.39+.43*sin(v*PI))*(1-v*.77)+.32*sin(v*tau),
    -v*2.26,.17*cos(v*8.11)+.13*cos(u*PI)])
  const sail=grid(6,6,(u,v)=>[(u-.5)*2.8*(1-Math.abs(2*v-1)),v*3.16,.3*sin(u*PI)*sin(v*PI)])
  const wings=join(Array.from({length:7},(_,j)=>
    petal.clone().scale(.97,2.28-j*.144,.79).rotateZ(-.66-j*.15).translate(0,0,.047*j)))
  const frost=join(Array.from({length:6},(_,i)=>{
    const axis=cube.clone().scale(.068,1.39,.11).translate(0,.695,0)
    return join([axis,...sides.map(s=>cube.clone().scale(.07,.58,.099).rotateZ(.79*s).translate(-.207*s,1.02,0))]).rotateZ(i*PI/3)
  }))
  const ribs=join(Array.from({length:12},(_,i)=>tube([[0,-1,0],[.74,-.6,0],[1,.12,0],[.67,.74,0],[0,1,0]],.024,4,14).rotateY(i*PI/6)))

  return function sculpt({id,key,x,h,z,r,wall},hue){
    const depth=wall?.43:1
    const p=front((g,mat,X,Y,Z,w,H,d,c,yaw,rx,rz,range)=>
      put(g===drum&&w<.16?shaft:g,mat,X,Y,Z,w,H,d,c,yaw,rx,rz,Math.min(83,range)),x,h,z,r)
    const beam=(u,y,v,w,b,d,c,tilt=0)=>p(cube,c===oak?m.plain:metal,u,y,v,w,b,d,c,0,0,tilt)
    const rod=(u,y,v,a,b,c,rz=0)=>p(drum,metal,u,y,v,a,b,a,c,0,0,rz)
    const hoop=(u,y,v,a,c=gold,rx=0,rot=0)=>p(ring,metal,u,y,v,a,a,1,c,rot,rx)
    const gem=(u,y,v,a,b,c=dew)=>p(crystal,m.glow,u,y,v,a,b,a,c)
    const star=(u,y,v,a,c=gold)=>p(k.star,metal,u,y,v,a,1.46*a,.24,c)
    const wet='泉莲雁杯月'.includes(key)||[6,10,20,27,28,49,66,74,98,103,105,108].includes(id)
    const orchard='花藤蝶苗杉陶莲蜂'.includes(key)||[0,24,32,35,37,46,47,49,50,57,59,65,66,70,82,90,94,97,98,105,107].includes(id)
    const lamp=key==='蜂'||[23,52,55,56,58,73,75,76].includes(id)?amber:dew
    const base=wet?0x398c92:orchard?jade:hue
    const blossom=(u,y,v,a,c,rot=0)=>{
      p(rosette,m.plain,u,y,v,a*1.2,a*.87,a*1.2,pine,rot,0,0,52)
      p(flower,m.plain,u,y+.17*a,v,a,a,a,c,rot,.27,0,48)
      gem(u,y+.59*a,v+.13*a,a*.117,a*.26,amber)
    }
    const drop=(u,y,v,a,c=ivory)=>{
      p(raceme,m.plain,u,y,v,a,a,a,c,u,0,0,48)
      gem(u,y-2*a,v,.083,.18,lamp)
    }
    const wingsAt=(y,span,c=ivory)=>{
      for(const s of sides){
        p(wings,metal,.15*s,y,-.25,span,span,.73,c,s>0?0:PI)
        for(let i=0;i<4;i++)p(petal,metal,s*.11,y-.08,.15,.68*span,(1.44-.18*i)*span,.62,gold,0,0,-s*(.84+i*.26))
      }
    }
    function dial(y,a){
      hoop(0,y,0,a)
      p(k.dialRim,metal,0,y,0,.88*a,.88*a,1,silver)
      for(let j=0;j<12;j++){
        const t=j*PI/6
        p(k.star,metal,sin(t)*.76*a,y+cos(t)*.76*a,.07,.094*a,.166*a,.31,gold,0,0,-t)
      }
      for(const t of [-.87,1.17])rod(.33*a*sin(t),y+.33*a*cos(t),.19,.056,a*(t>0?.88:.72),ivory,-t)
      gem(0,y,.23,.19,.28,amber)
    }
    function butterfly(u,y,v,a,c){
      for(const s of sides){
        for(const t of sides){
          const b=t===1?1.04:.81
          p(petal,metal,u,y,v,2.28*a,b*2.17*a,a,gold,0,0,s*(t>0?.76:2.38))
          p(petal,metal,u,y,v+.082,1.83*a,b*2.04*a,a,c,0,0,s*(t>0?.76:2.38))
          const X=u+s*.91*b*a,Y=y+t*.99*b*a
          p(inlay,metal,X,Y,v+.41*a,.31*a,.31*a,1,ivory)
          gem(X,Y,v+.44*a,.13*a,.21*a,lamp)
        }
        rod(u+s*.16*a,y+.67*a,v+.12,.025,.59*a,gold,-.51*s)
      }
      p(sphere,metal,u,y,v+.19,.17*a,.64*a,.14*a,gold)
    }
    function bell(u,y,v,a,c){
      p(k.lampBell,metal,u,y,v,2.86*a,5.4*a,2.86*a,c)
      for(const [dy,f] of [[0,1],[.21,.9],[1.33,.56]])hoop(u,y+dy*a,v,f*a,gold,q)
      gem(u,y-.2*a,v,.21*a,.61*a,amber)
      rod(u,y+1.88*a,v,.092*a,.62*a,gold)
    }
    function diadem(y,a,c=gold){
      p(drum,metal,0,y,0,1.36*a,.38*a,1.36*a*depth,c)
      for(let i=0;i<10;i++){
        const t=i*PI/5,u=sin(t)*1.27*a,v=cos(t)*1.27*a*depth
        const b=i%2?.64:1.26
        p(cap,metal,u,y+b*.5*a,v,.34*a,b*a,.36*a,c)
        gem(u,y+b*a,v,.13*a,.25*a,i%2?lamp:amber)
      }
      p(k.crownMark,metal,0,y,.09+1.18*a*depth,.55*a,1.18*a,.19,c)
    }
    function rain(y,a){
      p(k.basin,m.edge,0,y,0,a,.86*a,a*depth,silver)
      p(drum,m.tide,0,y+.71*a,0,a,.076,a*depth,0x4dadae)
      for(let j=0;j<8;j++){
        const t=j*PI/4
        p(drum,m.glow,sin(t)*.94*a,(y+.71*a+.9)/2,cos(t)*.94*a*depth,.038,y+.71*a-.9,.038,dew)
      }
    }
    // Separate paving from the rim. Water occupies the low bowl, while the
    // emblem and its overhead beams keep their full height on narrow walls.
    const bench='链梯闸管绳倒锚钟铃塔'.includes(key)&&!wet
    const dais='槊刃盾甲断'.includes(key)&&!wet
    if(bench||dais){
      const d=(bench?1.43:1.73)*depth
      for(const [y,b,w,c] of [[0,.18,2.19,ink],[.18,.09,2.16,gold],[.27,.44,1.98,bench?oak:hue],[.71,.1,2.16,gold],[.81,.111,2.1,bench?ink:silver]])
        p(k.plinth,c===silver?m.edge:metal,0,y,0,w,b,d*(w/2.1),c)
      for(const s of sides){
        for(let i=-3;i<=3;i++){
          const u=i*.52
          p(cube,metal,u,.495,s*d*.946,.408,.3,.069,ink)
          p(dais?k.star:crystal,metal,u,.495,s*(d*.946+.043),.11,.123,.044,gold,s>0?0:PI)
        }
        if(dais){
          p(k.urn,metal,1.73*s,.91,d*.64,1.19,1.32,1.19,brass)
          gem(1.73*s,1.87,d*.64,.13,.36,amber)
        }
      }
    }else{
      for(const [Y,A,B,C] of [[.13,2.19,.26,ink],[.3,2.13,.09,gold],[.51,1.88,.4,base],[.76,2.04,.132,gold],[.867,1.94,.091,silver]])
        p(drum,C===silver?m.edge:metal,0,Y,0,A,B,A*depth,C)
    }
    if(wet)p(drum,m.tide,0,.94,0,1.77,.1,1.77*depth,0x30a59a)
    if(!bench&&!dais)for(let i=0;i<10;i++){
      const a=i*PI/5,u=sin(a),v=cos(a)*depth
      p(k.star,metal,u*1.92,.529,v*1.92,.129,.18,.15,gold,a,0,0,37)
      if(orchard&&(!wall||Math.abs(u)>.4))blossom(u*1.68,.94,v*(wall?1.17:1.66),.37+.097*sin(i*3),i%3===0?plum:ivory,i)
      else if(wet&&i%2)gem(u*1.58,1.14,v*1.58,.074,.27,lamp)
    }
    lanterns.push(V(x+sin(r)*1.22,h+2.24,z+cos(r)*1.22))
    if(bench||dais){
      for(const s of sides){
        p(cube,metal,0,.063,s*1.98*depth,4.82,.012,.061,gold)
        for(const t of sides)p(k.star,metal,s*2.37,.073,t*1.98*depth,.27,.36,.053,gold,0,-q)
        p(cube,metal,2.37*s,.063,0,.061,.012,3.96*depth,gold)
      }
    }else for(const w of [2.34,2.52])p(inlay,metal,0,.067,wall?1.21:0,w,w*depth,1,gold,0,-q,0,61)
    switch(key){
      case '雁':
        rain(1.39,1.22)
        rod(0,1.49,0,.27,1.16,brass)
        hoop(0,4.47,-.25,2.05)
        for(const s of sides){
          const u=.79*s,y=4.11-.5*s,v=.48*s
          p(sphere,metal,u,y,v,.86,.32,.32,silver)
          p(beak,metal,u,y,v,1,1,1,silver,s===1?PI:0)
          p(sphere,metal,-.34*s,y+.86,v,.24,.19,.21,silver)
          p(cap,metal,-.63*s,y+.87,v,.118,.45,.113,gold,0,0,s*q)
          p(sphere,metal,-.4*s,y+.9,v+.18,.042,.042,.042,ink)
          for(const t of sides)p(wings,metal,u,y,v,.76,.83,.8,t>0?ivory:gold,s>0?0:PI,t*.67,.31*s)
          for(let j=0;j<5;j++)gem(s*(.55+.18*j),2.36+.27*j,v,.066,.14)
        }
        p(flower,metal,0,2.22,0,.85,1.1,.88,gold)
        break
      case '钟':
        for(const s of sides){
          p(k.clusteredPier,m.edge,1.72*s,.88,-.37,.23,5.29,.32,silver)
          for(const y of [1,4.85,6.08])rod(s*1.72,y,-.37,.32,.19,gold)
          p(cap,metal,s*1.72,6.69,-.37,.35,1.23,.35,hue)
          if(id===84)drop(1.53*s,5.6,.19,1.24)
        }
        beam(0,5.98,-.37,3.6,.17,.35,gold)
        dial(4.29,1.72)
        if(id===1){
          for(const s of sides)p(vine,metal,0,.87,0,1.08,2.19,1.08,gold,s*q)
          gem(0,1.94,0,.54,1.16)
        }else for(const j of [-1,0,1])bell(j*.84,1.52+.15*j,0,.39,brass)
        break
      case '翼':
        if(id===2){
          for(let i=-1;i<=1;i++){
            const b=4.8+1.45*(1-Math.abs(i)),u=i*1.37
            p(k.clusteredPier,m.edge,u,.89,0,.33,b,.32,silver)
            for(const y of [1.19,b+.76])rod(u,y,0,.45,.24,gold)
            p(k.thorn,metal,u,b+.87,0,.67,.79,.19,gold,i===1?PI:0)
          }
          p(vine,metal,0,1.06,0,1.98,5.32,.68,gold)
          break
        }
        if(id===95){
          for(let j=-1;j<=1;j++){
            const a=j*.49
            p(k.pinion,metal,j*.36,.98,-.31,.89,5.64-1.42*Math.abs(j),1,silver,0,0,a)
            p(k.rachis,metal,j*.36,.98,-.31,.89,5.64-1.42*Math.abs(j),1,gold,0,0,a)
          }
        }else{
          rod(0,2.11,0,.24,2.44,brass)
          wingsAt(3.4,id===8?.98:1.16,id===7?0x8dd6e0:silver)
          hoop(0,3.44,-.32,id===33?1.97:1.43)
          if(id===33)p(k.sun,metal,0,4.81,.02,.99,.99,.32,gold)
          else p(k.moon,metal,0,3.71,0,.87,.87,.53,gold,0,0,id===7?PI:.9)
          gem(0,3.46,.42,.31,.89)
          if(id===89)for(const s of sides)drop(1.62*s,4.12,.39,1.2)
        }
        break
      case '风':
        if(id===15||id===96){
          for(const s of sides){
            p(k.clusteredPier,m.edge,1.49*s,.88,0,.25,2.12,.44,silver)
            p(k.ratchet,metal,1.57*s,2.91,0,3.09,3.09,2.55,gold,q)
          }
          rod(0,2.91,0,.29,4.27,brass,q)
          for(let j=-7;j<=7;j++)rod(j*.163,2.91,0,1+.14*sin(j*.58),.147,j%3?hue:gold,q)
          if(id===96)wingsAt(4,1.18)
          else for(let j=-2;j<=2;j++)p(vane,metal,1.78,2.91,0,.69,.69,1,ivory,q,0,j*tau/5)
        }else if(id===3||id===26){
          for(let j=0;j<(id===3?2:3);j++){
            const a=j*tau/(id===3?2:3)
            p(fin,metal,0,1.1,0,.91,1.05,.91,j%2?hue:silver,a)
            p(finTrim,metal,0,1.1,0,.91,1.05,.91,gold,a)
          }
          rod(0,3.41,0,.09,5,gold)
          p(k.star,metal,0,6.13,0,.5,.84,.27,gold)
          if(id===3)hoop(0,4.11,-.27,1.98)
        }else{
          rod(0,1.51,0,.39,1.21,hue)
          hoop(0,3.89,0,2.12)
          const N=id===44?7:5
          for(let i=0;i<N;i++)p(vane,metal,0,3.89,0,1,1,1,i%2?gold:silver,0,0,tau*i/N)
          gem(0,3.89,0,.46,.7)
          if(id===44){
            for(const a of [-.97,.97])hoop(0,3.89,0,2.26,gold,a,.63)
            p(sphere,metal,0,3.89,.43,1.37,.8,.33,jade)
            p(sphere,m.glow,0,3.89,.73,.59,.62,.18,dew)
            p(sphere,metal,0,3.89,.86,.19,.53,.11,ink)
          }
        }
        break
      case '琴':
        for(const s of sides){
          p(bow,metal,-1.51*s,.95,0,.94,1.86,1,gold,s<0?PI:0)
          p(k.volute,metal,s*1.61,4.91,.13,.71,.88,.31,brass,s>0?PI:0)
          drop(s*1.77,2.04,.26,.54,plum)
        }
        for(let j=-6;j<=6;j++){
          const b=[-3,0,4].includes(j)?2.1+.47*cos(j):4.46
          rod(j*.15,5.41-b/2,0,.022,b,silver)
          if(b<4)gem(j*.15,5.41-b,0,.066,.15,amber)
        }
        rod(0,5.4,0,.143,3.24,gold,q)
        p(k.moon,metal,0,5.42,.15,.79,.79,.38,silver,0,0,1.37)
        break
      case '管':
        if(id===6){
          // Eight taut lines carry a canvas envelope above a wicker gondola.
          p(sphere,m.plain,0,4.8,0,1.79,2.08,1.79,0xe2ba81)
          p(ribs,metal,0,4.8,0,1.81,2.11,1.81,gold)
          for(let j=0;j<8;j++){
            const a=j*PI/4
            p(k.pennon,metal,1.8*sin(a),4.39,1.8*cos(a),.41,1.03,.08,j%2?hue:brass,a)
            p(k.star,metal,1.83*sin(a),4.98,1.83*cos(a),.18,.32,.078,gold,a)
            rod(.87*sin(a),2.39,.87*cos(a),.037,1.83,gold)
          }
          for(let j=0;j<6;j++)rod(0,1+j*.128,0,.95,.118,j%2?oak:brass)
          hoop(0,4.23,0,1.75,hue,q)
          gem(0,2.38,0,.22,.59,amber)
        }else{
          for(let j=-3;j<=3;j++){
            const u=.54*j,b=3.77+1.44*cos(j*1.14)
            rod(u,.94+b/2,-.3,.19,b,id===100?silver:jade)
            for(const y of [1.21,b+.88])rod(u,y,-.3,.236,.127,gold)
            p(cap,metal,u,b+1.29,-.3,.22,.63,.22,gold)
          }
          if(id===100){
            for(const s of sides)p(k.ratchet,metal,.98*s,2.21,.64,2.14,2.14,1.71,gold)
            p(fluke,metal,0,2.37,.37,1.02,1,1,brass)
          }else{
            rain(1.41,1.09)
            for(const s of sides)drop(s*1.6,3.44,.12,.92)
          }
        }
        break
      case '闸':
        for(const s of sides){
          p(k.clusteredPier,m.edge,1.74*s,.88,-.24,.235,5.24,.36,silver)
          p(cap,metal,s*1.74,6.69,-.24,.34,1.29,.34,gold)
          if(id===80)drop(1.56*s,5.7,.17,1.73)
        }
        if(id===12){
          for(const s of sides)for(let j=0;j<8;j++){
            p(cube,metal,s*.87,1.51+j*.57,0,1.76,.23,.74,j%2?brass:hue,.02,.38,.32*s)
            beam(s*.87,1.44+j*.57,.31,1.76,.09,.12,gold,.32*s)
          }
        }else{
          for(let j=-4;j<=4;j++)beam(.35*j,3.39,-.34,.24,4.95,.17,j%2?oak:hue)
          for(const y of [1.61,5.33])beam(0,y,-.12,3.44,.17,.21,gold)
          if(id===5){
            p(k.ratchet,metal,0,3.59,.09,3.79,3.79,1.38,gold)
            beam(0,3.59,.33,3.71,.21,.169,silver,.77)
            for(const s of sides)gem(1.24*s,3.59+1.19*s,.43,.117,.213,amber)
          }
          else{
            p(k.regalLight,metal,0,1.19,.08,1.56,4.28,.23,gold)
            if(id===68)for(let i=-2;i<=2;i++)gem(.51*i,3.56,.24,.23,1.23-.31*Math.abs(i))
            if(id===80)for(const s of sides)p(vine,metal,0,1.03,0,1.67,4.73,.51,jade,s*q)
            if(id===92)wingsAt(4.71,.97)
          }
          hoop(0,3.59,.24,1.47)
          star(0,3.59,.36,.36)
        }
        break
      case '断': case '藤':
        if(key==='断'||id===54||id===77){
          // The moss bridge has a complete arch and two balustrades. The
          // broken arch of the flower court frames its fountain between gaps.
          for(const s of sides){
            const b=id===54?.64:s===1||id===77||id===105?3.2:1.69
            p(k.clusteredPier,m.edge,s*1.61,.88,0,.33,b,.44,silver)
            for(const y of [1.04,b+.79])p(k.abacus,metal,s*1.61,y,0,.43,.21,.51,gold)
            if(id===19)p(k.volute,metal,s*1.61,b+.89,.23,1.61,1.74,.45,ivory,s>0?PI:0)
            if(id===54||id===105||id===9&&s===1){
              for(let j=0;j<(id===54?6:id===105&&s===1?5:3);j++){
                const a=(6-j)*PI/13
                const u=s*1.61*sin(a),y=b+.91+1.61*cos(a)
                p(cube,m.edge,u,y,0,.403,.52,1.01,j%2?silver:0x8395a5,0,0,-s*a)
                p(cube,metal,u,y,.53,.28,.34,.071,j%2?brass:gold,0,0,-s*a)
                if(j%2===0)drop(u,y+.21,.57,.47+j*.043,id===54?pine:ivory)
              }
            }else drop(1.42*s,b+.79,.27,.78,pine)
          }
          if(id===54){
            p(k.slab,metal,0,3.18,0,.43,.66,1.23,gold)
            p(drum,m.tide,0,.954,0,1.39,.092,1.39,0x3aa79f)
            for(let j=-4;j<=4;j++){
              const u=.44*j,y=3.57-.058*j*j
              p(k.slab,m.edge,u,y,0,.46,.24,1.32,silver)
              for(const s of sides){
                const v=s*.53
                rod(u,y+.35,v,.068,.65,brass)
                beam(u,y+.68,v,.51+.013*j*j,.12,.19,ivory,-.222*j)
                p(rosette,m.plain,u,y+.14,v,.57,.49,.68,j%2?jade:pine,j)
                if(j%2===0)gem(u,y+.84,v,.096,.17)
              }
            }
          }else if(id===105){
            rod(0,1.98,0,.166,2.13,brass)
            rain(1.46,1.03)
            rain(3.03,.54)
            gem(0,4.15,0,.27,.62)
            for(let i=0;i<7;i++){
              const a=tau*i/7
              blossom(.91*sin(a),2.23,.91*cos(a),.41,i%2?plum:ivory,i)
            }
          }else if(id===77){
            p(k.archivolt,m.edge,0,4.1,.36,1.66,2.2,.64,silver)
            for(const s of sides){
              p(vine,metal,1.61*s,.92,0,.44,3.26,.46,jade)
              for(let j=0;j<4;j++)blossom(s*(1.59-.167*j*j),4.1+.74*j,.28,.52,j%2?plum:ivory,j)
            }
            for(let j=0;j<5;j++)p(k.slab,m.edge,0,1.08+j*.23,.89-.39*j,2.19,.27,.42,silver)
            drop(0,6.35,0,1.23,plum)
          }else{
            for(let j=-2;j<=2;j++)p(k.slab,m.edge,.46*j,1.15,0,.49,.27,.76,silver,.22*j,0,.31*j)
            if(id===9)for(let j=0;j<11;j++)p(inlay,metal,1.33,1.59+j*.328,.61,.153,.218,1,gold,j%2?.9:0)
            if(id===19)p(k.moon,metal,0,3.21,.16,.86,.86,.41,gold,0,0,.91)
            if(id===30)for(const s of sides){
              beam(0,2.94,s*.35,3.92,.17,.43,brass,s*.66)
              for(let j=-3;j<=3;j++)beam(.434*j,3.17+s*.33*j,s*.35,.46,.16,.58,ivory)
            }
          }
        }else{
          const split=id===43
          for(const s of sides){
            p(vine,metal,0,.91,0,1.52*depth,4.83,1.47,split&&s<0?oak:jade,s*q)
            for(let j=0;j<12;j++){
              const a=j*.872+s*q,u=1.52*sin(a),v=(wall?.88:1.52)*depth*cos(a),y=.9+j*.402
              if(id===39||split&&s<0)p(k.thorn,metal,u,y,v,.64,1,.21,silver,u<0?PI:0)
              else if(j%3===2)blossom(u,y,v,.47,id===10?ivory:plum,j)
              else p(rosette,m.plain,u,y,v,.51,.97,.61,j%2?pine:jade,j)
            }
          }
          if(id===78||id===39)hoop(0,3.53,0,2.07)
          if(split||id===10){
            p(flower,metal,0,4.84,0,1.83,2.31,1.58*depth,ivory)
            if(split){
              hoop(0,3.78,-.46,2.1,brass)
              for(const s of sides)p(k.thorn,metal,s*.03,1.23,.13,1.73,3.16,.26,s<0?oak:jade,s<0?PI:0)
            }else{
              p(ring,metal,0,5.48,0,1.83,.83,.96,gold,0,q)
              for(const s of sides){
                p(shaft,metal,.93*s,6.28,0,.056,2.46,.056,brass,0,0,-s*.84)
                drop(s*1.79,5.48,0,1.36,pine)
              }
              gem(0,7.16,0,.24,.47,amber)
            }
          }
          gem(0,3.38,0,.49,1.44)
        }
        break
      case '链': case '倒': case '梯': case '绳': case '锚':
        for(const s of sides){
          const u=s*(id===51?1.12:1.73)
          rod(u,3.64,-.33,.153,5.56,id===51?oak:ink)
          for(const y of [1.18,3.84,5.86,6.47])rod(u,y,-.33,.236,.152,gold)
          if(id===51||id===52)drop(u,5.92,-.12,1.51,id===51?pine:ivory)
        }
        beam(0,6.12,-.33,id===51?2.65:3.94,.31,.52,gold)
        if(id===51){
          for(let j=0;j<8;j++)rod(0,1.39+j*.59,-.33,.113,2.26,j%2?brass:oak,q)
          p(vine,metal,0,.97,-.33,1.16,5.31,.29,jade)
        }else if(id===52){
          for(const s of sides){
            rod(1.21*s,2.37,.26,1.3,.18,oak,q)
            rod(1.49*s,2.37,.26,.16,.67,gold,q)
            beam(1.5*s,1.66,.26,.19,1.5,.38,gold)
          }
          for(let j=-8;j<=8;j++)rod(j*.132,2.37,.26,.98,.125,j%4?ivory:hue,q)
          p(sail,m.plain,0,3.45,.18,1,1,1,0x9e3157)
          for(const s of sides)beam(.67*s,5.07,.46,.047,2.46,.052,gold,s*.89)
          p(stem,metal,0,2.78,.45,.64,.91,.86,gold)
          star(0,5.06,.53,.55)
        }else if(id===102){
          rod(0,3.36,.21,.194,4.13,silver)
          rod(0,4.53,.21,.153,2.91,gold,q)
          p(fluke,metal,0,1.45,.18,1,1,1,silver)
          for(const s of sides)p(k.thorn,metal,s*1.77,2.48,.22,.64,1.02,.34,gold,s>0?PI:0)
          hoop(0,5.48,.21,.51)
          p(vine,metal,0,1.27,.21,.5,3.84,.51,brass)
        }else if(key==='倒'){
          const n=id===17?1:2
          for(let j=-n;j<=n;j++){
            const u=j*(1.49/n),a=(j?.31:.62),b=2.92-Math.abs(j)*.72
            rod(u,5.92-b/2,-.33,a,b,hue)
            for(const y of [5.83,5.91-b])rod(u,y,-.33,a+.09,.17,gold)
            p(cap,metal,u,5.26-b,-.33,a+.07,1.33,a+.07,silver,0,PI)
            gem(u,4.41-b,-.33,.13,.33)
          }
          if(id===17)hoop(0,3.41,.32,1.93,silver)
        }else{
          for(let i=-1;i<=1;i++){
            const u=i*1.16,b=7+2*i
            for(let j=0;j<b;j++)p(k.dialRim,metal,u,5.78-j*.39,-.33,.23,.344,.91,j%2?silver:gold,j%2?1.32:0)
            if(id===16){
              rod(u,5.36-.39*b,-.33,.47,1.13,ink)
              for(const y of [4.93,5.79])rod(u,y-.39*b,-.33,.51,.152,gold)
            }else gem(u,5.61-.39*b,-.33,.24,.64,amber)
          }
        }
        break
      case '泉': case '月': case '莲': case '杯':
        rod(0,1.53,0,.36,1.21,brass)
        if(key==='杯'){
          p(cup,metal,0,.93,0,1.51,1.41,1.51,id===65?hue:silver)
          for(const [y,a] of [[1.09,.91],[2.59,.29],[3.51,1.31],[4.39,1.49]])hoop(0,y,0,a,gold,q)
          p(drum,m.tide,0,4.4,0,1.35,.11,1.35,0x4395aa)
          if(id===45||id===99)p(k.moon,metal,0,4.43,-.33,2.07,2.07,1,gold,0,0,.84)
          if(id===45){
            hoop(0,4.71,-.68,2.24,ivory)
            gem(0,5.61,.33,.38,.81)
            for(const s of sides)drop(1.95*s,5.86,0,.89)
          }
          if(id===37||id===99)p(frost,metal,0,5.45,.11,1.1,1.1,1,silver)
          else if(id===65)for(const j of [-1,0,1])gem(j*.66,5.26,0,.39,1.33-.56*Math.abs(j),j?dew:amber)
          if(id===65)for(const s of sides)p(k.thorn,metal,s*1.42,2.58,0,1.06,2.54,.31,gold,s<0?PI:0)
        }else{
          rain(1.83,1.41)
          if(key==='月'||id===32||id===98){
            p(k.moon,metal,0,4.41,-.32,1.79,1.79,.64,id===32?gold:silver,0,0,id===38?1.42:.72)
            if(id!==32)hoop(0,4.39,-.47,2.16)
            if(id===38)for(const s of sides)p(k.volute,metal,1.55*s,1,.25,.89,1.53,.53,gold,s>0?PI:0)
            if(id===98)wingsAt(3.13,1.07)
          }else if(key==='莲'){
            for(let j=0;j<3;j++)p(flower,metal,0,2.68+j*.21,0,1.83-j*.34,2.6+.62*j,.79,j%2?plum:gold,j*.43)
          }else if(id===20||id===49){
            for(const s of sides){
              p(bow,metal,0,2.47,0,2.66,1.44,.59,silver,s>0?0:PI)
              if(id===49)p(petal,metal,0,2.38,0,1.74,2.49,1.34,jade,0,0,s*.68)
              if(id===20)p(shaft,m.tide,s*1.81,1.75,0,.152,1.73,.26,0x54ceb6)
            }
            p(flower,metal,0,4.73,0,1.26,1.89,1.18*depth,gold)
            p(k.moon,metal,0,4.49,-.63,2.04,2.04,.53,ivory,0,0,.88)
          }else{
            rod(0,3.87,0,.17,2.49,gold)
            rain(4.11,.97)
            if(id===14){
              p(leafArch,metal,0,.89,-.66,1,1.29,1,jade)
              p(cap,metal,0,6.16,0,2.06,1.49,2.06,hue)
              hoop(0,5.43,0,2.04,gold,q)
            }
            if(id===108)wingsAt(4.8,1.26)
            else for(let i=0;i<6;i++)drop(1.58*sin(i*PI/3),4.87,1.58*cos(i*PI/3),.77,ivory)
          }
          gem(0,key==='莲'?4.74:3.78,.13,.29,.82)
        }
        break
      case '槊':{
        // All six vault rewards are spears. The ferrules, lodgement and
        // double-edged leaf share a profile, the crest and sashes name each one.
        const silk=id===93?0xcc2344:id===63?0x58b290:id===69?0x74ceef:id===75?0x305594:silver
        p(k.plinth,m.edge,0,.92,0,.76,.32,.76,ink)
        rod(0,1.47,0,.34,.56,brass)
        rod(0,3.42,0,.127,4.51,brass)
        for(let i=0;i<17;i++)rod(0,1.79+.087*i,0,.143,.076,i%3?silk:gold)
        for(const y of [1.26,1.74,3.33,4.77,5.17,5.36])rod(0,y,0,.16,.088,gold)
        for(const s of sides){
          p(blade,metal,0,7.36,s*.036,.249,1.86,1.38,silver,s>0?0:PI,0,PI)
          p(cube,metal,0,6.16,s*.14,.054,1.49,.056,gold)
          p(k.thorn,metal,s*.09,5.19,0,.58,.73,.13,gold,s<0?PI:0)
          gem(0,5.46,s*.23,.153,.39,id===93?amber:dew)
          if(id!==93)p(sash,m.plain,s*.07,5.23,-.25,.46,.69,1,silk,s>0?0:PI,0,.56)
        }
        if(id===63){
          for(const s of sides){
            p(stem,metal,s*1.45,.89,0,1,3.89,1,jade,s)
            butterfly(s*1.24,4.33,.09,.46,silk)
            for(let j=0;j<5;j++)blossom(s*(1.17+.43*sin(j)),1.08+j*.51,.71*cos(j),.47,j%2?plum:ivory,j)
          }
        }else if(id===69){
          hoop(0,3.65,-.52,2.09,silver)
          for(let j=-4;j<=4;j++){
            if(!j)continue
            const u=j*.451,y=3.65+Math.sqrt(2.09**2-u*u),b=1.51+.73*sin(j*3.7)
            rod(u,y-b/2,-.52,.027,b,silver)
            gem(u,y-b,-.52,.13,.56)
            blossom(u,1.34-.31*cos(j),.32,.32,ivory,j)
          }
        }else if(id===75){
          rod(0,4.79,-.29,.079,3.96,gold,q)
          for(const s of sides){
            p(k.pennon,m.plain,s*1.14,1.28,-.33,.81,3.51,.75,silk)
            p(hex,metal,s*1.14,3.61,-.16,.56,.56,1,gold)
            star(s*1.14,3.61,0,.31)
            for(let j=0;j<3;j++)beam(1.14*s,2.81-.23*j,-.21,1.26,.058,.09,ivory,.17*s)
          }
        }else if(id===81){
          p(sphere,metal,0,2.55,-.24,.32,.34,.46,gold)
          for(let j=-4;j<=4;j++){
            const angle=j*.315,tip=.32*sin(8.11)
            p(sash,metal,0,2.55,-.48,1,1.08,.87,j%2?silver:ivory,0,0,PI+angle)
            gem(-sin(angle)*2.44-cos(angle)*tip,2.55+cos(angle)*2.44-sin(angle)*tip,-.51,.102,.21)
          }
          for(const s of sides)p(k.volute,metal,1.61*s,.92,.31,1.64,1.23,.25,jade,s>0?PI:0)
        }else if(id===87){
          p(leafArch,metal,0,.91,-.62,.97,1.21,1,gold)
          bell(0,4.61,-.62,.84,gold)
          for(const s of sides){
            p(fin,metal,0,1.02,0,.85,.93,.76,silver,s*q)
            p(finTrim,metal,0,1.02,0,.85,.93,.76,gold,s*q)
          }
        }else{
          wingsAt(3.09,1.01)
          for(const s of sides)for(let j=1;j<=3;j++){
            p(sash,m.plain,.12*s,5.17,.093,.22,1-.111*j,.49,j===2?0xff5458:silk,s>0?0:PI,0,.36*j)
          }
        }
        break
      }
      case '玫':
        // The rose reliquary and the winged diadem flank the throne.
        p(cup,metal,0,.91,0,1.26,.89,1.26,hue)
        hoop(0,3.13,0,1.22,gold,q)
        for(const s of sides){
          p(vine,metal,0,.92,0,1.37,2.61,1.39,jade,s*q)
          p(k.thorn,metal,s*.56,1.32,.07,1.41,2.68,.27,gold,s<0?PI:0)
        }
        for(let j=0;j<3;j++)
          p(flower,metal,0,3.08+j*.32,0,1.83-.37*j,1.64,1.83-.37*j,j%2?plum:0xcc3561,j*.41)
        for(let j=0;j<6;j++)gem(sin(j*PI/3),3.82,cos(j*PI/3),.129,.32,amber)
        gem(0,4.63,0,.36,.83)
        break
      case '冠': case '甲': case '盾': case '刃':
        // Raised crests read from the reverse side as well as from the aisle.
        if(key==='冠'){
          if(id===28||id===109){
            p(cup,metal,0,.91,0,1.14,1.05,1.14,hue)
            if(id===28)for(let i=0;i<8;i++)gem(1.51*sin(i*PI/4),2.07,1.51*cos(i*PI/4),.104,.83)
            else{
              hoop(0,4.37,-.71,2.59,gold)
              hoop(0,4.37,-.71,2.39,silver)
              p(k.moon,metal,0,4.93,-.13,2.11,2.11,.88,silver,0,0,1.23)
              for(const s of sides){
                rod(s*1.81,2.06,-.71,.106,2.29,brass)
                p(k.pinion,metal,s*.49,2.04,.33,.47,2.77,.69,gold,0,0,-s*.82)
              }
              p(k.crownMark,metal,0,6.67,-.68,.86,.93,.21,gold)
            }
          }else{
            p(k.clusteredPier,m.edge,0,.89,0,.87,2.31,.7,silver)
            p(k.escutcheon,metal,0,1.25,.59,.81,1.86,.21,hue)
            p(k.star,metal,0,2.36,.69,.43,.69,.14,gold)
            wingsAt(3.26,1.09,id===42?plum:ivory)
          }
          diadem(3.47,1.19,id===109?silver:gold)
          if(id===42)for(const s of sides)p(k.thorn,metal,s*.49,.99,.82,1.71,3.67,.49,gold,s<0?PI:0)
          else gem(0,5.17,.14,.33,.72,lamp)
        }else if(key==='甲'){
          for(const s of sides){
            const u=s*.96
            rod(u,1.61,0,.24,1.41,hue)
            rod(u,1.01,0,.72,.24,gold)
            p(k.breastplate,metal,u,1.91,0,.27,.55,.29,silver)
            p(k.gorget,metal,u,3.28,0,.26,.39,.27,gold)
            p(k.helm,metal,u,3.69,0,.43,.74,.41,silver)
            p(k.crest,metal,u,4.39,0,.29,.72,.55,hue)
            for(const t of sides){
              p(k.pauldron,metal,u+.66*t,3.11,0,.268,.35,.39,hue,0,0,-t*.19)
              rod(u+.64*t,2.56,0,.164,1.21,silver)
              for(const y of [2.16,2.45,2.9])rod(u+.64*t,y,0,.188,.08,gold)
            }
            star(u,2.79,.69,.29)
          }
          if(id===41)diadem(5.21,1)
          else wingsAt(4.59,1.03)
        }else{
          for(const s of sides)rod(1.65*s,2.85,-.37,.115,3.94,gold)
          for(const y of [1.41,4.69])beam(0,y,-.37,3.71,.19,.26,oak)
          if(key==='盾'){
            p(k.escutcheon,metal,0,1.07,.39,1.66,3.62,.25,gold)
            p(k.escutcheon,metal,0,1.2,.45,1.51,3.32,.23,hue)
            p(k.regalLight,metal,0,1.51,.53,1.12,2.87,.08,gold)
            gem(0,3.17,.58,.31,.71,lamp)
          }else{
            for(let i=-2;i<=2;i++){
              const u=i*.64,t=.071*i
              p(blade,metal,u+1.52*sin(t),1.17,0,.174,3.11,1.33,i%2?ivory:silver,0,0,t)
              rod(u-1.94*sin(t),4.58,0,.079,.82,oak,t)
              beam(u-1.59*sin(t),4.22,0,.74,.124,.25,gold,t)
              star(u-1.58*sin(t),4.22,.16,.149)
            }
          }
          if(id===91)for(const s of sides){
            rod(0,4.81,-.51,.089,3.59,oak,.84*s)
            beam(-1.32*s,6.04,-.52,1.02,.39,.48,silver,.84*s)
          }
          if(id===36)p(frost,metal,0,5.87,0,1.03,1.03,1,silver)
          else if(id===21||id===104)wingsAt(5.08,.99,id===104?plum:ivory)
          else if(id<65)butterfly(0,5.58,0,.83,hue)
          else if(id<71)for(let j=-2;j<=2;j++)gem(.49*j,5.31,0,.236,1.17-.32*Math.abs(j))
          else if(id<77)for(let j=-1;j<=1;j++)p(hex,metal,j*.97,5.54-.55*Math.abs(j),0,.64,.64,1,gold)
          else if(id<83)for(const s of sides)p(vine,metal,0,1.21,0,1.86,4.76,.92,jade,s*q)
          else if(id<89)bell(0,4.86,0,.88,gold)
          else wingsAt(5.1,1.17)
        }
        break
      case '铃':
        for(const s of sides){
          const u=1.82*s
          p(k.clusteredPier,m.edge,u,.88,-.13,.17,5.66,.26,silver)
          p(cap,metal,u,7.19,-.13,.34,1.49,.34,gold)
          if(id===48||id===83)drop(u,6.31,.11,1.93,id===48?plum:ivory)
        }
        beam(0,6.43,-.13,3.91,.26,.37,brass)
        if(id===86){
          bell(0,2.42,-.13,1.81,brass)
          for(const s of sides){
            p(vine,metal,1.82*s,1,-.13,.26,5.4,.34,jade,s*q)
            for(let j=0;j<3;j++)drop((1.82-.46*j)*s,6.54,.17,.91-.15*j,ivory)
          }
          for(let i=-2;i<=2;i++)star(i*.52,3.19,1.58-i*i*.16,.211)
        }else{
          const count=id===31?3:id===83?1:2
          for(let j=-count;j<=count;j++){
            const u=j*1.49/(count+.27),b=1.66+.62*cos(j+id)
            rod(u,6.29-b/2,-.13,.033,b,gold)
            if(id===31)rod(u,5.51-b,-.13,.152,1.61,silver)
            bell(u,(id===31?4.24:6.29)-b-(id===83?1.01:.44),-.13,id===83?.53:.263,gold)
          }
          if(id===48)for(let j=-3;j<=3;j++)blossom(j*.51,6.5,-.15,.49,j%2?plum:ivory,j)
        }
        break
      case '仪':
        p(k.clusteredPier,m.edge,0,.88,0,.3,1.56,.31,ivory)
        if(id===34){
          dial(4.2,1.92)
          for(const s of sides)p(k.volute,metal,1.55*s,.93,.31,1.57,1.77,.31,gold,s>0?PI:0)
        }else{
          for(const a of [-.89,0,.89])hoop(0,4.23,0,2.07,gold,depth*a,a*depth*.79)
          gem(0,4.23,0,.43,.78,amber)
          if(id===107){
            p(k.moon,metal,0,4.21,.16,1.61,1.61,.77,gold,0,0,.71)
            for(let i=0;i<9;i++)star(1.85*sin(i*.7),4.21+1.85*cos(i*.7),.53,i%3?.16:.37,silver)
          }else{
            p(k.sun,metal,0,4.21,.19,1.17,1.17,.44,gold)
            wingsAt(2.17,1.19)
          }
        }
        break
      case '香': case '灯': case '塔':
        if(id===23||id===57){
          p(k.urn,metal,0,.91,0,4.55,3.82,4.55,brass)
          if(id===23)for(let i=-2;i<=2;i++)p(stem,metal,i*.32,3.09,.11,1.29,1.91+.62*sin(i),.71,ivory,i)
          else{
            p(k.ogive,m.plain,0,1.11,1.04,.57,1.39,.09,ink)
            gem(0,1.62,1.17,.33,.63,amber)
            rod(0,4.46,0,.31,2.68,brass)
            rod(0,5.85,0,.47,.25,gold)
            p(leafArch,metal,0,.94,-.71,.99,1.22,1,silver)
            for(const s of sides)drop(s*1.79,4.59,-.71,1.19)
          }
        }else if(id===24){
          hoop(0,3.64,-.29,2.13)
          p(k.moon,metal,0,3.65,-.13,1.81,1.81,.86,gold,0,0,1.28)
          for(let j=0;j<25;j++){
            const a=j*2.46,b=1.11+.79*cos(j*1.72)
            gem(sin(a)*b,3.06+1.83*cos(a),b*.73*cos(j),.072,.12,j%4?amber:dew)
          }
        }else{
          for(let i=-2;i<=2;i++){
            const u=.71*i,b=(id===101?5.67:4.16)-1.21*Math.abs(i)
            p(k.clusteredPier,m.edge,u,.9,0,.245,b,.27,id===101?ink:hue)
            for(const y of [1.16,.61+b,.93+b])rod(u,y,0,.337,.139,gold)
            if(id!==101)gem(u,1.51+b,0,.237,.66,lamp)
            p(cap,metal,u,(id===101?1.67:2.46)+b,0,.37,1.41,.37,id===101?jade:gold)
          }
          if(id===64)butterfly(0,3.12,.56,.85,plum)
          if(id===70)p(ribs,metal,0,3.57,0,1.81,2.46,1.81,silver)
          if(id===76)for(const j of [-1,0,1])p(hex,metal,1.17*j,3.61-.67*Math.abs(j),.45,.78,.78,1,gold)
          if(id===82)for(const s of sides)p(vine,metal,0,1.01,0,1.77,4.39,.57,jade,s*q)
          if(id===88)bell(0,2.47,.49,1.08,gold)
          if(id===101)dial(3.41,.94)
        }
        break
      case '蝠':
        p(k.clusteredPier,m.edge,0,.91,0,.33,3.14,.33,ink)
        for(const s of sides){
          p(s>0?k.batWing:k.leftBatWing,metal,0,4.51,-.22,2.87,3,1.41,id===25?0x6c437f:ink)
          p(s>0?k.batHem:k.leftBatHem,metal,0,4.51,-.08,2.87,3,1.41,gold)
          if(id===40)p(k.thorn,metal,s*.54,1.02,.41,1.51,3.39,.21,gold,s<0?PI:0)
          else drop(s*.91,3.66,.36,1.03,plum)
        }
        p(k.moon,metal,0,5.41,-.52,1.37,1.37,.52,silver,0,0,1.32)
        gem(0,4.22,.32,.49,1.11)
        break
      case '蝶': case '蜂':
        if(id===59||id===74)p(leafArch,metal,0,.94,-.69,1.05,1.31,1,gold)
        for(let j=-1;j<=1;j++){
          p(stem,metal,j*.98,.94,.21,1,2.33-.63*Math.abs(j),1,gold,j)
          blossom(j*.98,3.26-.63*Math.abs(j),.21,.74,j?plum:ivory,j)
        }
        if(key==='蝶'){
          butterfly(0,4.59,0,1.17,id===62?0x49c7af:plum)
          if(id===60)for(const s of sides)butterfly(s*1.63,2.84,.37,.344,ivory)
          if(id===62)p(flower,metal,0,1.11,0,1.67,2.79,1.67,gold)
        }else{
          const n=id===72?2:1
          for(let i=-n;i<=n;i++)for(let j=0;j<3-Math.abs(i);j++){
            const u=i*.99,y=4.59+(j-1+.5*Math.abs(i))*1.14
            p(hex,metal,u,y,0,.66,.66,1,gold)
            gem(u,y,0,.42,.52,amber)
          }
          if(id===71)for(const s of sides)p(vane,metal,0,4.49,-.22,1.12,1.12,.99,ivory,s>0?0:PI,0,-.44)
        }
        break
      case '陶': case '杉': case '帐':
        if(id===55){
          for(let j=-2;j<=2;j++){
            const u=.69*j,b=1.27+.31*sin(j+id)
            p(k.urn,m.plain,u,.92,0,1.44,b,1.43,j%2?oak:brass)
            if(j!==1)for(let i=0;i<4-Math.abs(j);i++){
              p(k.urn,m.plain,u,1+b*.48+i*.47,0,1.49,1.28,1.49,i%2?0xb86337:0x86402b)
              hoop(u,1.74+b*.48+i*.47,0,.34,ivory,q)
            }
          }
          p(k.urn,m.plain,1.06,1.36,.94,1.81,1.83,1.81,oak,.21,1.57)
          p(k.urn,m.edge,0,1.04,-.91,3.74,5.4,3.84,silver)
          for(const s of sides)drop(s*.61,4.11,-.33,.91,pine)
          blossom(0,4.09,-.91,1.08,ivory)
          for(const j of [-1,0,1])p(k.slab,m.edge,j*.43,1.04,1.17,.28,.096,.29,brass,.46*j)
        }else if(id===56){
          rod(0,2.61,0,1.23,3.41,oak)
          for(let i=0;i<6;i++)p(needles,m.plain,0,3.37+.68*i,0,2.27-.26*i,2.67,2.27-.26*i,i%2?pine:jade,i*.8)
          p(k.ogive,m.plain,0,.94,1.23,.91,2.31,.11,ink)
          p(k.archivolt,metal,0,.94,1.31,.93,2.41,.23,gold)
          for(const s of sides)p(k.thorn,metal,s*.46,1.03,1.36,1.07,2.63,.29,jade,s<0?PI:0)
          gem(0,2.06,1.31,.25,.77,amber)
        }else{
          for(const s of sides){
            p(cube,m.plain,.96*s,2.58,0,3.76,.064,2.79,0x47807f,0,0,-s*1.04)
            for(const v of [-1.4,1.4]){
              rod(.96*s,2.58,v,.078,4.08,oak,s*.54)
              p(cube,metal,1.04*s,2.62,v,3.78,.041,.09,gold,0,0,-s*1.04)
              p(flower,m.plain,1.77*s,1.37,v,.49,.55,.49,plum)
            }
            for(const v of [-.97,.97])p(cube,metal,s,2.61,v,3.74,.043,.078,ivory,0,0,-s*1.04)
            drop(1.22*s,2.43,1.42,.63,jade)
          }
          p(leafArch,metal,0,.93,-1.34,1,1.12,1,jade)
          for(let j=-3;j<=3;j++)drop(j*.48,6.03-j*j*.19,-1.32,.63+.29*cos(j),j%2?plum:ivory)
          p(cube,metal,0,4.22,0,.13,.14,3.52,gold)
          rod(0,3.96,1.58,.036,.61,gold)
          gem(0,3.38,1.58,.23,.41,amber)
          beam(0,1.13,0,1.66,.36,1.78,oak)
          for(let j=0;j<3;j++)p(drum,m.plain,0,1.51+j*.29,0,.152,1.54,.152,j%2?hue:ivory,0,0,q)
          candles(x+sin(r)*1.49,h+.93,z+cos(r)*1.49,3,.16)
        }
        break
      case '苗': case '花': case '瓶':
        if(id===46||id===97){
          for(const s of sides)rod(1.61*s,2.41,0,.119,3.09,gold)
          for(let i=0;i<3;i++){
            const y=1.17+.94*i
            beam(0,y,0,3.36,.19,1.46*depth,oak)
            for(let j=-2;j<=2;j++){
              p(k.urn,metal,j*.61,y+.1,.03,1.13,.82,1.12,brass)
              blossom(j*.61,y+.56,.03,.31,(j+i)%2?ivory:plum,j)
            }
          }
          if(id===46)p(k.sun,metal,0,4.98,.06,1.38,1.38,.29,gold)
          else{
            p(leafArch,metal,0,.96,-.71,1,1.27,1,brass)
            for(const s of sides){
              p(k.thorn,metal,s*.21,3.76,-.11,1.26,1.62,.2,gold,s<0?PI:0)
              p(petal,metal,0,4.37,.18,1.43,1.86,1,jade,0,0,s*.69)
              drop(s*1.68,4.71,.21,.94,plum)
            }
            gem(0,4.48,.23,.24,.67)
            star(0,6.72,-.65,.53)
          }
        }else{
          const a=id===35||id===47?1.62:1.22
          p(k.urn,metal,0,.91,0,4.16,3.37,4.16,hue)
          if(id===50||id===66){
            p(ribs,metal,0,4.21,0,1.81,2.32,1.81,id===66?silver:gold)
            for(const j of [-1,0,1])hoop(0,4.21+1.62*j,0,j?1.21:1.78,gold,q)
          }
          for(let i=-2;i<=2;i++){
            const u=.67*i,y=4.17-.36*Math.abs(i)+.47*cos(i+id)
            p(stem,metal,u,1.93,0,1,y-1.77,1,jade,i)
            if(id===66)gem(u,y,0,.35,.86)
            else blossom(u,y,0,i?.61:a,id===53?0x7ddfb4:i&&id!==47?plum:ivory,i)
          }
          if(id===35){
            p(k.sun,metal,0,5.61,-.09,1.31,1.31,.38,gold)
            p(ribs,metal,0,3.84,0,2.11,2.97,2.11,brass)
            hoop(0,3.84,0,2.17,gold,q)
          }
          if(id===47||id===90)for(const s of sides){
            p(bow,metal,0,1.08,0,3.23,2.31,1,gold,s===1?PI:0)
            drop(s*1.66,4.28,.61,1.07)
          }
          if(id===90)wingsAt(5.52,.81)
          if(id===53)for(let i=0;i<8;i++)blossom(1.41*sin(i*PI/4),1.41,1.41*cos(i*PI/4),.64,i%2?ivory:0x71deaf,i)
        }
        break
      default:throw Error('Unknown skybridge landmark '+id)
    }
  }
}
