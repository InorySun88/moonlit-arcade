import * as T from './vendor/three.js'
import {PI,tau,sin,cos,tube,grid} from './geometry.js'

const q=PI/2,sides=[-1,1],gold=0xffc76a,brass=0xc57935,iron=0x3c3643,steel=0xd4deef
const oak=0x713725,coal=0x211f2c,green=0x338278,slate=0x728195,clay=0xc36e45
const ember=new T.Color(5,.62,.055),ice=new T.Color(.11,1.45,2.73)

// All of these are shared instance sources. A bell's inner return and lip
// are visible from below, including the exposed section at the cracked seat.
export function buildCentres({kit:k,m,cube,plane,ring,drum,disc,flame,cap}){
  const metal=m.bronze
  const profile=[[.93,0],[1,.027],[1,.064],[.95,.077],[.81,.22],[.67,.55],[.6,.86],[.58,.92],
    [.48,.985],[.16,1],[.025,.99],[.025,.89],[.46,.88],[.57,.53],[.72,.22],[.93,0]]
  const bell=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28)
  // Follow the broken lip all the way back up the inside of the casting.
  const crack=(y,s)=>.112*sin(y*33)+s*(.037+.228*(1-y))
  const broken=grid(28,profile.length-1,(u,v)=>{
    const [r,y]=profile[Math.round(v*(profile.length-1))]
    const a=crack(y,1)*(1-u)+u*(tau+crack(y,-1))
    return [r*sin(a),y,r*cos(a)]
  })
  const sail=grid(15,10,(u,v)=>[u,(1-u)*v,.18*sin(PI*u)*(1-u*.91)*sin(PI*v)+.018*sin(u*21)])
  const twisted=tube(Array.from({length:161},(_,i)=>[i/160-.5,sin(i*PI*.25),cos(i*PI*.25)]),.064,5,200)
  const coil=tube(Array.from({length:65},(_,i)=>[sin(i*PI/4),i/64,cos(i*PI/4)]),.036,6,100)
  const elbow=tube([[0,0,0],[0,.79,0],[0,.97,.08],[0,1,.28],[0,1,.78],[0,.94,.96],[0,.78,1]],.059,7,18)
  const archPipe=tube([[-1,0,0],[-.99,.64,0],[-.72,.92,0],[0,1,0],[.72,.92,0],[.99,.64,0],[1,0,0]],.078,7,24)
  const arc=new T.TorusGeometry(1,.13,6,24,PI*1.55)
  const stone=new T.DodecahedronGeometry(1)
  const oct=new T.CylinderGeometry(1,1,1,8)
  const rim=new T.TorusGeometry(1,.044,5,28)
  const collar=rim.clone().rotateX(q)
  const orb=new T.SphereGeometry(1,12,8)
  return (id,stamp,glow,copper,cloth)=>{
    const p=(g,mat,x,y,z,w,h,d,c,a=0,rx=0,rz=0)=>
      stamp(g,mat,x,y,z,w,h,d,c,a,rx,rz,Math.max(w,h,d)<.61?28:64)
    const bar=(x,y,z,w,h,d,c=iron,tilt=0,a=0)=>p(cube,metal,x,y,z,w,h,d,c,a,0,tilt)
    const post=(x,y,z,w,h,c=copper)=>p(drum,metal,x,y,z,w,h,w,c)
    const axle=(x,y,z,r,d,c=iron)=>p(drum,metal,x,y,z,r,d,r,c,0,q)
    const shaft=(x,y,z,r,w,c=copper)=>p(drum,metal,x,y,z,r,w,r,c,0,0,q)
    const gem=(x,y,z,r,h,c=glow)=>p(k.garnet,m.glow,x,y,z,r,h,r,c)
    const band=(x,y,z,r,c=gold)=>p(rim,metal,x,y,z,r,r,1.3,c,0,q)
    const hoop=(x,y,z,r,c=gold)=>p(rim,metal,x,y,z,r,r,1.4,c)
    const stud=(x,y,z,r=.08)=>axle(x,y,z,r,.13,gold)
    function brace([x,y,z],[u,v,w],r,c){
      const a=Math.atan2(u-x,w-z),b=Math.atan2(Math.hypot(u-x,w-z),v-y)
      p(cube,metal,(x+u)/2,(y+v)/2,(z+w)/2,r,Math.hypot(u-x,v-y,w-z)+.023,r,c,a,b)
    }
    function fire(x,y,z,r,c=glow){
      // The castle flame shader always starts amber. Give the blue fires
      // their own flickering core and two flowing tongues at the base.
      p(flame,c===ice?m.glow:m.flame,x,y+r*.72,z,r*.41,r*.84,r*.47,c)
      if(c===ice&&r>.74)for(const s of sides)
        p(flame,m.tide,x+s*r*.257,y+r*.49,z+r*.134,r*.234,r*.61,r*.25,ice,0,0,-s*.28)
    }
    function lamp(x,y,z,h=1){
      post(x,y+h*.5,z,.086,h,copper)
      post(x,y+h,z,.218,.13,gold)
      gem(x,y+h+.04,z,.176,.55)
      p(k.lampBell,metal,x,y+h+.53,z,.79,.92,.79,gold)
      for(const s of sides)post(x+s*.163,y+h+.28,z,.032,.56,iron)
    }
    function chain(x,y,z,h,n=6){
      const pitch=h/n
      post(x,y+h/2,z,.047,h,iron)
      for(let i=0;i<n;i++)p(k.link,metal,x,y+(i+.5)*pitch,z,.79*pitch,.87*pitch,.84*pitch,i%2?copper:gold,q*i)
    }
    function gear(x,y,z,r,c=copper){
      p(k.ratchet,metal,x,y,z,r*2.41,r*2.41,3,c)
      hoop(x,y,z+.195,r*.69,gold)
      axle(x,y,z,.19*r,.58,iron)
      stud(x,y,z+.32,.117*r)
    }
    function wheel(x,y,z,r,n=8,c=copper,phase=0){
      p(k.dialRim,metal,x,y,z,r,r,2.68,c)
      hoop(x,y,z+.16,r*.946)
      for(let i=0;i<n;i++){
        const a=i*tau/n+phase,u=sin(a),v=cos(a)
        bar(x+u*.52*r,y+v*.52*r,z,.115,.93*r,.182,c,-a)
        stud(x+.94*r*u,y+.94*r*v,z+.196,.062)
      }
      axle(x,y,z,.19*r,.68,iron)
      stud(x,y,z+.36,.139*r)
    }
    function dial(x,y,z,r,angle){
      axle(x,y,z,r,.34,iron)
      p(disc,m.plain,x,y,z+.18,r*.92,r*.92,1,0xf1d099)
      hoop(x,y,z+.23,r*.96)
      for(let i=-9;i<=9;i++){
        const a=i*.255
        bar(x+sin(a)*r*.76,y+cos(a)*r*.76,z+.192,.048,(i%3?.115:.24)*r,.018,iron,-a)
      }
      bar(x+sin(angle)*r*.28,y+cos(angle)*r*.28,z+.227,.081,r,.052,0x871326,-angle)
      stud(x,y,z+.276,r*.115)
    }
    function chime(x,y,z,r,h,c=copper,crack=false){
      p(crack?broken:bell,metal,x,y,z,r,h,r,c)
      for(const [dy,w] of [[.056,1],[.22,.807],[.84,.612],[.9,.595]])if(!crack||dy>.8)band(x,y+dy*h,z,r*w,gold)
      if(crack){
        for(const s of [0,28]){
          const v=broken.attributes.position
          const point=i=>[x+v.getX(i)*r,y+v.getY(i)*h,z+v.getZ(i)*r]
          for(let j=0;j<8;j++)brace(point(s+j*29),point(s+(j+1)*29),.055,gold)
        }
      }else if(r>.64){
        for(let j=0;j<8;j++){
          const a=j*PI/4
          p(k.sun,metal,x+.733*r*sin(a),y+h*.421,z+.733*r*cos(a),r*.164,h*.153,.62,gold,a,-.23)
        }
      }
      hoop(x,y+h+.12*r,z,.225*r)
      post(x,y+.4*h,z,.061,h,iron)
      p(orb,metal,x,y-.13*r,z,.18*r,.24*r,.18*r,gold)
    }
    function frame(top=4.42,d=1.84,z=-.27,c=iron){
      for(const s of sides){
        const u=s*d
        p(k.clusteredPier,m.edge,u,.47,z,.259,top-.47,.286,c)
        for(const y of [.55,1.16,top-.29])p(k.abacus,metal,u,y,z,.37,.238,.42,gold)
        p(k.pinnacle,metal,u,top+.14,z,.225,.95,.22,gold)
        bar(u*.841,top-.39,z,.138,1.15,.167,brass,-s*.7)
      }
      bar(0,top,z,d*2+.61,.32,.51,c)
      bar(0,top+.15,z,d*2+.66,.065,.57,gold)
      for(let j=-2;j<=2;j++)stud(j*d*.45,top,z+.286)
    }
    function canopy(h=4.39,z=-.27){
      frame(h,1.84,z)
      p(k.archivolt,m.edge,0,h-.52,z,1.84,2.04,.36,iron)
      p(k.giltRib,metal,0,h-.52,z+.028,1.86,2.12,.24,gold)
      p(k.pennon,m.plain,0,h-.05,z-.04,.65,1.21,.63,cloth)
      p(k.star,metal,0,h+.67,z+.028,.301,.39,.33,gold)
    }
    function bowl(x,y,z,r,c=glow,hot=false){
      p(k.basin,metal,x,y,z,r,1.13*r,r,copper)
      p(disc,hot?m.glow:m.tide,x,y+1.012*r,z,1.08*r,1.08*r,1,c,0,-q)
      band(x,y+1.03*r,z,1.18*r)
      if(hot)for(let j=0;j<7;j++)fire(x+sin(j*2.4)*r*.67,y+r,z+cos(j*2.4)*r*.67,r*(.36+.1*cos(j)),c)
    }
    function bath(x,y,z,w,d){
      bar(x,y+.29,z,w,.58,d,iron)
      p(cube,m.tide,x,y+.581,z,w-.17,.041,d-.17,0x54b8c9)
      for(const s of sides){
        bar(x,y+.6,z+s*(d/2-.053),w,.145,.1,gold)
        bar(x+s*(w/2-.053),y+.6,z,.1,.145,d,copper)
      }
    }
    function run(x,y,z,w,d,c=glow){
      bar(x,y,z,w+.18,.138,d+.18,copper)
      p(cube,m.glow,x,y+.09,z,w,.067,d,c)
    }
    function jet(x,y,z,r,h,c=glow){
      p(drum,m.tide,x,y+h/2,z,r,h,r,c)
      p(rim,m.glow,x,y+.037,z,r*2.1,r*2.1,.34,c,0,q)
    }
    function pump(x,y,z,w,h,out=0){
      post(x,y+h/2,z,w,h,green)
      for(const dy of [.12,h*.28,h-.12])p(k.ferrule,metal,x,y+dy,z,w*1.26,.24,w*1.26,gold)
      if(out){
        axle(x,y+h-.32,z+out*.5,w*.79,out,copper)
        hoop(x,y+h-.32,z+out,w*.79)
      }
    }
    function arms(x,y,z,r,tilt){
      hoop(x,y,z,r)
      for(const s of sides)p(rim,metal,x,y,z,r*.53,r,1.35,s>0?copper:steel,0,s*.49,tilt*s)
      p(orb,metal,x,y,z,r*.26,r*.26,r*.26,gold)
      bar(x,y,z,.085,2.24*r,.113,steel,tilt)
      for(let j=0;j<12;j++)gem(x+sin(j*PI/6)*r,y+cos(j*PI/6)*r-.086,z+.053,.073,.172)
    }

    // Octagonal casting dais, stone well collar or oak machine sleeper, with
    // a narrow approach rug clear of the exploration seal in the next bay.
    const wet=id===2||id>=59
    const round=[0,1,4,5,6,11,12,14,17,18,19,20,21,22,23,25,27,28,29,30,32,37,38,39,40,43,44,46,50,51,53,54,55,57,58,59,60,61,63,69,72,75,76,79,83,84,85,86,87,92,96,97,98,99,102,105,108].includes(id)
    if(round){
      for(const [y,r,h,c] of [[.1,2.36,.2,iron],[.218,2.28,.036,gold],[.352,2.19,.23,slate],[.49,2.21,.055,copper]])
        p(oct,metal,0,y,0,r,h,r,c,PI/8)
      stamp(ring,metal,0,.043,0,3.08,3.08,.35,gold,0,q,0,41)
      for(let j=0;j<12;j++){
        const a=j*PI/6
        p(cube,metal,sin(a)*2.87,.04,cos(a)*2.87,j%3?.091:.22,.061,.32,gold,a)
      }
    }else{
      p(k.plinth,m.edge,0,0,0,2.35,.37,2.2,wet?slate:oak)
      p(k.plinth,metal,0,.37,0,2.33,.147,2.17,iron)
      for(const s of sides){
        bar(0,.36,s*2.19,4.47,.082,.071,copper)
        bar(2.33*s,.36,0,.069,.082,4.29,gold)
      }
      for(const u of [-1.87,-.78,.78,1.87])stud(u,.19,2.18)
    }
    const shrine=[0,3,4,5,6,11,13,19,20,21,23,26,27,29,31,32,34,35,37,38,39,42,43,44,57,68,75,83,96,103,108].includes(id)
    if(shrine){
      p(plane,id<26?m.carpet:m.plain,0,.031,3.04,3.44,2.05,1,id<26?0xffb693:cloth,0,-q)
      for(const s of sides){
        bar(s*1.55,.044,3.04,.077,.024,2.04,gold)
        bar(0,.044,3.07+s*.89,3.16,.024,.064,gold)
        for(let i=-2;i<=2;i++)bar((1.18+.16*i)*s,.044,4.14,.068,.019,.19,gold)
      }
      p(wet?k.moon:k.star,metal,0,.061,3.36,.45,.43,.15,gold,0,-q)
    }else if(!wet){
      // Flush iron gratings catch the casting sand and hot swarf.
      for(const s of sides){
        p(plane,metal,s*2.81,.002,0,1.15,5.34,1,copper,0,-q)
        p(plane,m.edge,s*2.81,.004,0,1.02,5.18,1,coal,0,-q)
        for(let i=-8;i<=8;i++)p(plane,metal,s*2.81,.006,i*.306,1.08,.083,1,i%4?brass:steel,0,-q)
      }
    }else if(!round){
      for(const s of sides){
        bar(2.61*s,.019,0,.096,.032,5.21,copper)
        bar(0,.019,s*2.58,5.32,.032,.096,copper)
        for(const t of sides)p(k.star,metal,2.6*s,.047,2.58*t,.24,.32,.14,gold,PI/4,-q)
      }
    }
    // Foundry entrance, the west weight store and the mould yard.
    switch(id){
      case 0:
      case 5:
      case 6:{
        if(id===0){
          canopy(4.79,0)
          p(k.crownMark,metal,0,4.95,.22,.75,.61,.16,gold)
          for(const s of sides)p(k.pennon,m.plain,s*1.63,1.22,-.48,.49,3.56,1,cloth)
        }else{
          frame(5,1.79,0)
          if(id===5){
            for(const s of sides){
              chime(s*1.49,1.43,1.04,.4,.81,gold)
              bar(s*1.49,2.57,.61,.16,.18,1.41)
              post(s*1.49,3.78,.1,.06,2.47)
              post(s*1.49,2.37,1.03,.06,.48)
            }
          }else{
            hoop(0,3.08,-.68,1.93)
            for(const s of sides)bar(1.52*s,3.31,-.7,.14,3.95,.14,brass,-s*.24)
          }
        }
        const y=id===5?1.29:1.61
        chime(0,y,0,id===5?1.22:1.4,2.58,id===6?green:brass,id===6)
        chain(0,y+2.83,0,(id===0?4.79:5)-y-2.83,2)
        for(const s of sides)lamp(s*1.21,.51,1.36,id===6?1.37:.76)
        if(id===0){
          post(0,.64,0,.85,.25,iron)
          band(0,.78,0,.81)
          p(k.sun,m.glow,0,.789,0,.68,.62,.45,glow,0,-q)
        }else if(id===5){
          p(k.giltRib,metal,0,3.81,-.28,1.75,2.52,.27,gold)
          p(k.crownMark,metal,0,5.15,-.12,.57,.81,.17,gold)
          for(const s of sides){
            brace([s*1.6,4.93,.06],[s*.57,3.54,.32],.078,gold)
            p(k.pinion,metal,.26*s,2.29,.88,.57,.9,.29,green,s>0?0:PI)
          }
          hoop(0,2.49,.948,.38)
        }
        break
      }
      case 1:{
        post(0,.94,0,1.65,.86,iron)
        for(const y of [1.36,3.56,4.19])band(0,y,0,1.66)
        for(let j=0;j<16;j++){
          const a=j*PI/8,x=sin(a)*1.6,z=cos(a)*1.6
          post(x,2.77,z,.065,2.9,j%2?gold:copper)
          if(!(j%4))gem(x,3.65,z,.137,.37)
        }
        post(0,2.76,0,.6,2.78,oak)
        for(let j=0;j<9;j++)band(0,1.55+j*.224,0,.66,brass)
        post(0,4.23,0,1.67,.18,copper)
        p(k.capstan,metal,0,4.26,0,2.31,2.63,2.31,gold)
        shaft(0,4.87,0,.107,4.22,iron)
        axle(0,4.87,0,.107,4.22,iron)
        break
      }
      case 2:
      case 65:{
        bath(0,.52,0,4.41,3.95)
        for(const s of sides){
          const z=1.13*s
          p(k.archivolt,metal,0,1.08,z,1.47,1.27,.32,green)
          p(k.giltRib,metal,0,1.08,z+.035,1.49,1.3,.12,gold)
          for(let n=-4;n<=4;n++){
            const y=2.5-Math.abs(n)*.21
            bar(n*.464,y+.34,z,.072,.91,.08,brass)
            bar(n*.464,y+.86,z,.56,.128,.103,gold,-Math.sign(n)*.43)
            if(s<0)bar(n*.464,y,0,.51,.22,2.47,n%2?green:iron,-Math.sign(n)*.43)
          }
          lamp(s*1.92,1.53,1.12,.92)
        }
        if(id===2){
          frame(4.56,1.87,-1.21,green)
          for(let j=-4;j<=4;j++)bar(j*.39,2.83,-1.22,.135,3.44,.18,gold)
          hoop(0,4.53,-.81,1.05)
          p(k.moon,metal,0,4.53,-.72,.83,.83,1,gold)
          for(const s of sides)jet(s*.44,1.12,.8,.174,1.25)
        }else{
          for(const s of sides){
            for(let i=0;i<5;i++){
              const x=s*(.7+i*.263)
              const y=1.26+i*.197
              bar(x,(1.11+y+.11)/2,1.66,.151,y-1,.27,green)
              bar(x,y+.11,1.66,.174,.071,.29,gold)
              // Heat exchange pipes descend in graduated pairs behind the deck.
              const top=5.72-i*.53
              post(x,(1.15+top)/2,-1.67,.118,top-1.15,i%2?green:copper)
              for(const dy of [0,.21])band(x,top-dy,-1.67,.124)
              fire(x,top,-1.67,.2,ice)
            }
            p(elbow,metal,s*1.29,1,-1.76,3.81,3.12,1.49,green)
            jet(s*1.29,1.15,-.27,.135,2.3)
          }
          shaft(0,1.19,1.66,.141,3.76,gold)
          wheel(0,1.53,1.59,.454,6)
        }
        break
      }
      case 70:{
        // A paired timber span suspended across the well on four chain falls.
        post(0,.815,0,2.04,.61,green)
        p(disc,m.tide,0,1.134,0,1.9,1.9,1,ice,0,-q)
        for(const y of [.66,1.11])band(0,y,0,2.05)
        canopy(4.68,-1.36)
        chime(0,2.95,-1.36,.78,1.53)
        for(const s of sides){
          const x=1.81*s
          p(k.clusteredPier,m.edge,x,.51,1.22,.219,3.83,.219,slate)
          p(k.pinnacle,metal,x,4.3,1.22,.27,1.21,.27,gold)
          bar(x,4.33,-.06,.28,.24,2.99,green)
          bar(x,4.22,-.06,.37,.09,2.98,gold)
          for(const z of [.98,-.48]){
            chain(x,2.14,z,2.17,8)
            wheel(x,3.91,z,.332,6)
          }
          jet(x*.67,1.11,.24,.222,1.14)
          bar(0,2.18,.25+s*.64,4.23,.24,.24,copper)
          bar(0,2.91,.25+s*.69,4.19,.1,.1,gold)
          for(let j=-3;j<=3;j++)bar(.61*j,2.54,.25+s*.69,.064,.79,.067,green)
          lamp(x,2.24,1.22,.51)
          p(k.giltRib,metal,.91*s,1.12,.94,.895,1.03,.39,gold)
        }
        for(let i=-5;i<=5;i++){
          bar(.383*i,2.24,.25,.348,.136,1.51,oak)
          for(const s of sides)post(.383*i,2.323,.25+s*.59,.046,.035,gold)
        }
        break
      }
      case 3:
      case 12:{
        frame(5.23,1.8,-.78)
        if(id===3){
          for(const s of sides){
            bar(0,2.89,-.98,.19,5.92,.24,brass,s*.664)
            chain(s*1.29,s>0?2.91:2.23,0,s>0?2.32:3)
            bar(s*1.29,5.22,-.4,.28,.26,1.21)
            const y=s>0?2.31:1.63
            p(k.plinth,metal,s*1.29,y-.72,0,.55,1.44,.64,copper)
            for(const b of [-1,1])bar(s*1.29,y+b*.5,0,1.18,.097,1.37,gold)
            hoop(s*1.29,y,.66,.29)
          }
          gear(0,3.03,-.46,.91)
          post(0,1.31,1.1,.32,1.61,iron)
          dial(0,2.16,1.17,.82,.81)
        }else{
          chain(0,3.68,-.73,1.52)
          arms(0,2.82,.02,1.79,.73)
          post(0,1.59,-.78,.15,2.18,iron)
          bar(0,2.82,-.38,.17,.23,.96,copper)
          p(stone,m.edge,0,2.82,.21,.67,.92,.59,slate,.57,.17,.21)
          for(const s of sides)lamp(s*1.2,.52,1.33,1.31)
        }
        break
      }
      case 4:
      case 14:
      case 22:
      case 58:
      case 79:
      case 97:{
        const blue=id===58||id===97
        const fuel=blue?ice:ember
        const r=id===22?1.11:1.46
        bowl(0,.51,0,r,fuel,true)
        if(id===4){
          canopy(4.22,-.73)
          p(k.pennon,m.plain,0,1.51,-.97,1.37,2.63,.52,cloth)
          p(k.sun,metal,0,3.43,-.91,.61,.62,.37,gold)
          for(const s of sides){
            chain(1.58*s,2.32,-.58,1.83)
            hoop(1.58*s,2.12,-.58,.239)
            lamp(s*1.45,.51,.96,.64)
          }
        }else if(id===22){
          hoop(0,3.16,-1.12,1.66)
          p(k.crownMark,metal,0,4.38,-1.06,.78,1.08,.31,gold)
          for(const s of sides){
            post(1.54*s,1.94,-1.12,.138,2.87,iron)
            lamp(1.51*s,.51,.78,1.28)
          }
          band(0,1.09,0,1.61)
        }
        if(id===14||id===79){
          for(let j=0;j<12;j++){
            const a=j*PI/6
            p(stone,m.edge,sin(a)*1.15,1.94+.21*sin(j*3.1),cos(a)*1.15,.39,.5,.36,id===14?steel:coal,a,.19,j)
          }
          if(id===79){
            frame(4.33,1.8,-1.02,oak)
            chime(0,2.78,-1.02,.72,1.32,iron,true)
            post(0,4.19,-1.02,.062,.32,gold)
            for(const s of sides){
              chain(s*1.1,2.77,-1,1.57,4)
              p(k.volute,metal,s*1.1,2.29,-1,.47,.62,.59,brass,q)
            }
          }else{
            shaft(0,2.92,0,.17,4.41,iron)
            for(const s of sides){
              bar(s*1.92,1.77,0,.38,2.51,.51,slate)
              gear(1.931*s,2.92,.26,.43)
              lamp(1.61*s,.51,1.02,1.21)
            }
            hoop(0,3.14,-.86,1.74,brass)
            for(const s of sides)brace([s*1.92,2.93,0],[s*1.71,3.04,-.86],.164,gold)
            p(k.crownMark,metal,0,4.68,-.84,.53,.73,.16,gold)
            post(0,2.53,0,.12,.86)
            p(k.lampBell,metal,0,2.29,0,2,1.89,2,iron)
          }
        }else{
          const n=id===22?6:8
          for(let j=0;j<n;j++){
            const a=j*tau/n,x=sin(a),z=cos(a)
            if(id===22)p(stone,m.edge,x*1.4,2.02,z*1.4,.47,1.62,.42,slate,a,.16,.09)
            else if(id===58){
              p(k.giltRib,metal,x*1.24,1.95,z*1.24,.75,3.12,.13,gold,a,-.409)
              gem(x*1.62,1.86,z*1.62,.139,.51,ice)
            }else p(k.grilleSpike,metal,x*1.62,1.77,z*1.62,1.87,2.3,1.87,gold,a,PI-.26)
          }
          fire(0,1.96,0,id===58?1.72:1.28,fuel)
          if(id===58){
            post(0,4.86,0,.284,.38,gold)
            gem(0,5.05,0,.241,.91,ice)
          }
          if(id===97){
            bath(0,.52,1.81,2.28,.69)
            jet(0,1.12,1.77,.26,.94,ice)
            for(const s of sides){
              pump(s*1.53,.52,-.99,.28,3.36,1.15)
              p(k.pinnacle,metal,s*1.53,3.89,-.99,.244,1.26,.24,gold)
              brace([s*1.51,3.51,-.89],[0,4.81,-.89],.115,gold)
            }
            gear(0,4.56,-.89,.605)
            gem(0,4.39,-.51,.14,.38,ice)
          }
        }
        break
      }
      case 7:{
        canopy(4.61,-1.04)
        p(k.pennon,m.plain,0,1.44,-1.11,1.61,3.06,.36,cloth)
        bar(0,1.42,0,4.14,.22,2.12,oak)
        bar(0,1.52,1.04,4.14,.067,.083,gold)
        post(0,2.63,0,.123,2.36,brass)
        shaft(0,3.71,0,.078,2.87,gold)
        hoop(0,3.72,.11,.321)
        for(const s of sides){
          bar(s*1.78,.94,0,.26,.91,1.74,iron)
          lamp(s*1.84,1.52,.22,1.37)
          p(k.basin,metal,s*1.04,2.61,0,.486,.44,.48,gold)
          for(const t of sides)brace([s*1.04+t*.492,2.94,0],[s*1.04,3.71,0],.038,gold)
          for(let j=0;j<3;j++){
            const x=(.23+j*.436)*s,h=.71-j*.145
            post(x,1.53+h/2,.68,.195,h,brass)
            post(x,1.53+h,.68,.203,.057,gold)
            hoop(x,1.64+h,.68,.121)
            bar(x,.97,.82,.415,.78,.49,oak)
            bar(x,.97,1.1,.32,.63,.08,iron)
            stud(x,1.12,1.16)
          }
        }
        break
      }
      case 81:{
        // Two small assay pans at the foot of a bell stained with black sand.
        frame(5.04,1.85,-.57)
        chime(0,1.49,-.57,1.44,2.84,iron)
        chain(0,4.62,-.57,.45,2)
        hoop(0,3.42,-1.31,1.92,green)
        post(0,.78,-.4,1.51,.51,green)
        band(0,1.02,-.4,1.54)
        for(const s of sides){
          brace([1.81*s,4.71,-.58],[1.61*s,4.43,-1.31],.16,brass)
          const u=s*1.19
          post(u,1.58,1.11,.063,2.13,gold)
          post(u,.63,1.11,.41,.24,green)
          bar(u,2.56,1.11,1.47,.086,.11,brass,.13*s)
          hoop(u,2.65,1.11,.12)
          for(const t of sides){
            const x=u+t*.51,y=1.57+s*t*.076
            p(k.basin,metal,x,y,1.11,.36,.284,.361,gold)
            for(const v of sides)brace([x+.368*v,y+.2,1.11],[x,y+.99,1.11],.034,brass)
            p(stone,m.plain,x,y+.267,1.11,.332,t===s?.15:.23,.35,coal)
          }
        }
        for(let i=0;i<12;i++)
          p(stone,m.edge,1.74*sin(i*2.47),.589,1.8+.19*cos(i*2.3),.221,.174,.243,iron,i)
        break
      }
      case 10:{
        for(const s of sides)for(const u of sides)wheel(s*1.46,1.06,u*1.34,.529,6)
        bar(0,1.57,0,4.17,.28,2.66,oak)
        for(let j=0;j<3;j++)for(let d=-2+j;d<=2-j;d++)bar(d*.68,1.87+j*.32,0,.65,.3,1.89,j%2?iron:steel)
        for(const s of sides)bar(s*1.24,2.08,0,.11,.76,2.1,gold)
        frame(3.18,1.82,-1.13)
        hoop(0,3.42,-1.02,.96)
        p(k.sun,metal,0,3.44,-.96,.76,.76,.62,gold)
        break
      }
      case 11:{
        const high=4.88,lean=-.14
        post(0,.51+(high-.51)/2,0,.16,high-.51,gold)
        post(0,1.11,0,.44,1.17,iron)
        bar(0,high,0,3.86,.16,.24,copper,lean)
        hoop(0,high,.17,.34)
        p(k.pinnacle,metal,0,high,0,.19,.91,.19,gold)
        for(const s of sides){
          const y=high-1.94+1.43*s*lean
          p(k.basin,metal,1.43*s,y,0,.68,.46,.68,brass)
          for(const t of sides)bar(1.43*s+t*.32,y+1.13,0,.043,1.74,.073,gold,t*.40)
          if(s===1){
            post(s*1.43,y+.67,0,.29,.52,steel)
            hoop(s*1.43,y+1,0,.128)
          }
          for(let j=0;j<3;j++){
            const x=s*(.54+j*.47),h=.42+.32*j
            post(x,.52+h*.5,.92,.212,h,iron)
            post(x,.52+h,.92,.225,.098,gold)
            hoop(x,.69+h,.92,.149)
          }
        }
        break
      }
      case 8:
      case 9:
      case 13:
      case 15:
      case 33:
      case 64:
      case 100:{
        const h=id===15?2.1:2.55
        const lift=id===33||id===100||id===64
        if(lift){
          frame(5.29,1.87,-.58,oak)
          for(const s of sides){
            gear(s*1.22,5.27,-.21,.64)
            chain(s*1.29,h,.01,5.32-h,8)
          }
        }
        if(id===15){
          for(const s of sides)for(const t of sides)wheel(1.24*s,1.19,1.29*t,.714,8)
          bar(0,1.89,0,4.27,.29,2.72,oak)
          chime(0,2.05,0,1.27,2.22,green)
          for(const s of sides)bar(1.85*s,2.29,0,.125,1.02,2.41,gold)
          break
        }
        if(id===13){
          frame(4.22,1.9,-1,oak)
          p(k.giltRib,metal,0,3.94,-.99,1.93,1.74,.183,copper)
          p(k.star,metal,0,5.55,-.93,.39,.61,.33,gold)
          for(let n=-4;n<=4;n++)bar(n*.41,2.22,-.98,.39,3.47,.21,oak)
          for(const s of sides){
            // One tray sits open under the wheel and catches the lamp light.
            const z=s===1?1.48:.96
            bar(s*1.37,.992,.19,1.02,.95,1.86,iron)
            bar(s*1.37,.98,z-.362,.947,.703,1.216,oak)
            bar(s*1.37,.98,z+.23,.942,.695,.105,copper)
            hoop(s*1.37,.97,z+.316,.166)
            lamp(s*1.79,1.45,.99,.64)
          }
          gear(.92,3.17,.28,.986)
          gear(-.64,2.52,.28,.77,steel)
          wheel(-.02,1.73,1.12,1.12,10)
          axle(-.02,1.73,.09,.18,2.29)
          break
        }
        if(id===33){
          // A lifting beam on low, splayed trestles, with the load still on.
          for(const s of sides){
            brace([s*1.28,2.54,0],[s*.42,3.72,0],.11,gold)
            brace([s*1.87,.53,1.53],[s*1.87,4.76,-.58],.19,oak)
            bar(s*1.87,.69,.38,.39,.34,2.64,brass)
            lamp(s*1.57,.52,1.36,1.19)
            bar(1.06*s,4.53,-.58,.21,2.22,.28,oak,s*.82)
          }
          bar(0,3.76,.04,1.16,.163,.25,gold)
          chime(0,1.21,0,1.33,2.22)
          post(0,.718,0,.93,.411,iron)
          band(0,.954,0,.97)
          break
        }
        if(id===100){
          bath(0,.51,0,4.26,3.56)
          for(const s of sides){
            p(k.archivolt,m.edge,1.11*s,1.1,.88,.957,1.73,.83,slate)
            p(k.giltRib,metal,1.11*s,1.09,.98,.94,1.75,.21,gold)
            p(arc,m.edge,s*.829,3.28,.16,.81,.89,1.75,steel,0,0,-s*.82)
            jet(s*1.15,1.07,.41,.182,1.78)
            post(s*1.77,1.83,1.28,.243,1.82,slate)
            band(s*1.77,2.62,1.28,.248,gold)
          }
          for(let i=-5;i<=5;i++)bar(i*.387,2.91,.28,.372,.14,1.72,oak)
          break
        }
        for(const s of sides){
          bar(1.68*s,h/2+.29,0,.31,h-.34,1.41,oak)
          for(const y of [.72,h-.41])bar(1.68*s,y,0,.39,.15,1.53,gold)
          p(drum,metal,1.35*s,h,0,1.09,.16,1.09,brass,0,0,q)
        }
        shaft(0,h,0,.54,4.11,iron)
        if(id===64){
          shaft(0,h,0,.859,1.77,steel)
          for(let i=-3;i<=3;i++){
            const a=i*.22
            for(const s of sides)bar(.84*s,h+.86*cos(a),.86*sin(a),.14,.18,.23,gold,0,0)
          }
          for(let i=0;i<9;i++)bar(0,.69+i*.237,.89,1.96,.211,.16,i%2?steel:copper)
        }else{
          shaft(0,h,0,.768,2.57,id===9?iron:oak)
          p(twisted,m.plain,0,h,0,2.53,.84,.84,id===9?slate:0xdc9a58)
          if(id===9){
            // The starboard crank is snapped at the elbow. Its loose grip
            // remains on the sill below the drum.
            frame(4.48,1.87,-1.23,oak)
            p(k.ogive,m.glass,0,.65,-1.23,1.71,4.88,.086,slate)
            p(k.archivolt,metal,0,.66,-1.18,1.76,4.94,.187,copper)
            for(const s of sides){
              p(k.ratchet,metal,1.99*s,h,0,2.96,2.96,3.27,copper,s*q)
              brace([1.97*s,h,0],[1.97*s,h+.96,1.1],.17,brass)
              if(s<0){
                brace([-1.97,h+.96,1.1],[-1.97,h+.62,1.63],.17,steel)
                shaft(-1.62,h+.62,1.63,.138,.85,oak)
                post(-1.19,h+.62,1.63,.176,.19,gold)
              }else{
                brace([1.97,h+.96,1.1],[1.97,h+.83,1.32],.17,steel)
                shaft(1.41,.655,1.64,.138,.85,oak)
                shaft(1.83,.655,1.64,.149,.19,gold)
                brace([.99,.653,1.64],[.99,.787,1.98],.114,steel)
              }
              chain(s*1.52,3.81,-1.07,.689,4)
              p(k.lampBell,metal,s*1.52,3.76,-1.07,1.21,1.36,1.2,gold)
              gem(s*1.52,3.37,-1.07,.136,.48)
            }
            wheel(0,1.32,1.18,.747,8)
            post(0,1.12,1.18,.131,1.16,iron)
            axle(0,1.32,.73,.097,1.41)
          }else{
            shaft(0,1.26,1.28,.216,3.34,oak)
            for(const s of sides)bar(1.52*s,1.16,1.29,.22,1.33,.33,iron)
            for(let i=0;i<6;i++){
              const x=i*.411-.98
              brace([x,h,.828],[x,1.27,1.51],.074,0xe1b37c)
              shaft(x,1.26,1.28,.251,.154,gold)
            }
            for(let j=0;j<5;j++)band(-.79,.58+j*.114,1.42,.49,0xd59855)
            lamp(1.51,.52,1.29,1.37)
          }
        }
        break
      }
      case 16:
      case 17:
      case 18:
      case 19:
      case 20:
      case 21:
      case 57:
      case 60:{
        const wax=id===21,sand=id===16||id===17||id===57
        const tint=id===57?iron:wax?0xffedba:sand?0xe3b773:id===18?clay:id===19?steel:id===60?green:copper
        if(sand){
          bar(0,.94,0,3.51,.83,3.25,oak)
          p(cube,m.plain,0,1.39,0,3.32,.14,3.07,0xdba670)
          for(const s of sides){
            bar(0,1.39,1.61*s,3.66,.23,.14,iron)
            bar(1.74*s,1.39,0,.13,.23,3.24,copper)
            if(s===1)for(let j=-2;j<=2;j++)stud(j*.73,1.08,1.65)
          }
        }else{
          post(0,.857,0,1.63,.68,iron)
          band(0,1.17,0,1.62)
        }
        const y=id===57?2.27:sand?1.44:1.16
        if(id===17||id===20){
          post(0,y+.11,0,1.52,.24,copper)
          band(0,y+.21,0,1.49)
          for(let j=0;j<8;j++){
            const a=j*PI/4
            p(cube,metal,1.51*sin(a),y+.11,1.51*cos(a),.12,.13,.71,gold,a)
          }
        }
        const base=y+(id===17||id===20?.24:0)
        if(id===17){
          post(0,1.76,0,1.52,.29,iron)
          post(0,1.937,0,1.4,.079,tint)
          for(const r of [1.52,1.12,.71])band(0,1.97,0,r)
          for(const s of sides){
            post(1.66*s,1.98,0,.151,2.74,gold)
            gear(1.66*s,2.71,.26,.48)
            lamp(1.41*s,.51,1.43,1.14)
          }
          shaft(0,3.33,0,.119,3.87,copper)
          post(0,3.08,0,.117,1.14,iron)
          chime(0,1.96,0,.64,.86,copper)
          break
        }
        chime(0,base,0,1.41,2.57,tint,id===60)
        if(id===16||id===19||id===18||wax)canopy(4.91,-.41)
        if(id===16){
          for(const s of sides){
            bar(1.38*s,2.46,-.47,.14,2.51,.19,gold,s*.151)
            p(k.pennon,m.plain,s*1.33,2.34,-.58,.388,2.35,.29,cloth)
            lamp(1.46*s,1.45,1.16,.841)
          }
        }else if(id===19){
          for(const s of sides){
            // Face the two forged ears into the aisle, clear of the yoke.
            p(rim,metal,s*.66,4.093,.61,.59,.737,3.1,brass,0,0,-s*.47)
            axle(s*.64,3.69,.22,.109,.99,gold)
            p(s<0?k.leftPinion:k.pinion,metal,s*.177,3.04,.831,.56,.774,.244,copper)
            lamp(1.49*s,.52,1.09,1.07)
          }
          bar(0,4.87,0,2.25,.26,1.1,oak)
        }else if(id===57){
          frame(5.47,1.78,0,oak)
          post(0,5.11,0,.08,.87)
          for(let j=-3;j<=3;j++)post(j*.22,1.89,.31*sin(j),.057,.91,0xdbad73)
          p(disc,m.glow,0,2.314,0,1.29,1.29,1,ember,0,-q)
          for(let j=-4;j<=4;j++){
            const x=j*.32
            bar(x,1.67,1.46,.088,.41,.127,iron)
            p(stone,m.plain,x,1.44,.79+.14*cos(j),.27,.39-.053*Math.abs(j),.356,0xd1924f,j)
          }
          for(const s of sides){
            p(k.ratchet,metal,1.66*s,5.31,.22,1.69,1.69,1.81,copper)
            chain(s*1.46,2.34,.19,2.98,9)
            band(0,s*.052+2.3,0,1.41,brass)
          }
        }else if(id===18||id===60){
          if(id===60){
            for(const s of sides){
              post(1.83*s,2.18,0,.168,3.29,green)
              brace([1.84*s,3.72,0],[.6*s,4.42,0],.184,green)
              jet(1.83*s,.57,.14,.102,3.21)
            }
            shaft(0,4.42,0,.158,1.45,copper)
            dial(0,4.4,.19,.566,-.52)
          }
          for(let j=0;j<8;j++){
            const a=j*PI/4
            p(cube,metal,1.19*sin(a),2.56,1.19*cos(a),.11,2.91,.137,id===18?oak:gold,a,-.247)
          }
          for(const dy of [1.34,2.31,3.49])band(0,dy,0,1.5-(dy-1.25)*.24,iron)
        }else if(wax){
          for(let j=-4;j<=4;j++){
            const a=j*.37,h=.33+.24*cos(j*3.62)
            post(.896*sin(a),3.2-h*.5,.896*cos(a),.113,h,tint)
            p(k.wineDrop,m.plain,.953*sin(a),3.23-h,.953*cos(a),.137,.304,.134,tint)
          }
          for(let j=-3;j<=3;j++){
            const a=.37*j,x=sin(a)*1.77,z=cos(a)*1.77,h=.82+.29*cos(j*2)
            post(x,.52+h*.5,z,.119,h,tint)
            fire(x,.52+h,z,.23)
          }
        }else if(id===20){
          // Copper cope and drag. Two rows of dogs key the split mould.
          for(const y of [1.79,3.61])band(0,y,0,y<2?1.29:.91,iron)
          for(let i=0;i<8;i++){
            const a=i*PI/4
            p(cube,metal,1.062*sin(a),2.7,1.062*cos(a),.114,1.87,.183,brass,a,-.201)
            p(k.ferrule,metal,1.626*sin(a),1.24,1.626*cos(a),.156,.285,.167,iron)
          }
          post(0,4.14,0,.314,.44,iron)
          post(0,4.39,0,.43,.132,brass)
          p(disc,m.glow,0,4.46,0,.294,.294,1,ember,0,-q)
          for(const s of sides){
            post(s*1.71,2.2,0,.16,3.31,iron)
            p(k.volute,metal,s*1.67,2.53,0,.65,1.47,.39,brass,s<0?0:PI)
            fire(s*1.71,3.85,0,.51,ember)
          }
        }
        break
      }
      case 23:
      case 53:
      case 54:
      case 55:{
        if(id===53){
          frame(4.26,1.85,-1.12)
          post(0,2.25,-1.01,1.15,3.48,iron)
          for(const y of [.91,2.99,3.87])band(0,y,-1.01,1.17)
          p(k.ogive,m.glow,0,1.36,.16,.58,1.65,.17,ember)
          p(k.giltRib,metal,0,1.36,.21,.62,1.67,.1,gold)
          run(0,1.55,.96,.52,1.61,ember)
          for(const s of sides)bar(s*.39,1.64,1.05,.15,.34,1.61,gold)
          jet(0,.58,1.81,.21,1.08,ember)
          bowl(0,.51,1.66,.46,ember,true)
        }else if(id===55){
          post(0,1.93,0,1.49,2.85,iron)
          p(k.lampBell,metal,0,3.32,0,4.46,4.14,4.46,copper)
          post(0,5,0,.48,1.12,iron)
          for(const y of [.74,3.24,5.41])band(0,y,0,y<4?1.51:.514)
          p(k.ogive,m.glow,0,.69,1.51,1.02,2.27,.35,ember)
          p(k.archivolt,metal,0,.69,1.54,1.06,2.32,.42,gold)
          for(let i=-2;i<=2;i++)bar(i*.31,1.94,1.62,.073,1.44-Math.abs(i)*.2,.074,iron)
          bar(0,1.21,1.63,1.78,.16,.21,iron)
          bar(0,.721,1.63,1.83,.349,.87,iron)
          for(let j=-2;j<=2;j++){
            axle(j*.313,.986,1.83,.144,.67,oak)
            fire(j*.313,1.12,1.86,.26,ember)
          }
          for(const s of sides){
            lamp(1.64*s,.51,.91,1.5)
            brace([s*1.14,3.15,1.08],[0,4.29,1.08],.143,gold)
          }
          p(k.escutcheon,metal,0,3.03,1.41,.497,.968,.151,0x923d21)
          p(k.sun,metal,0,3.57,1.44,.333,.364,.256,gold)
          bar(0,3.46,1.18,.56,.529,.41,iron)
        }else{
          const n=id===23?6:4
          post(0,1.11,0,.69,1.23,copper)
          bowl(0,1.72,0,.71,ember,true)
          for(let j=0;j<n;j++){
            const a=tau*j/n,x=sin(a),z=cos(a)
            bowl(x*1.42,.52,z*1.42,.5,ember,true)
            p(cube,metal,x*.88,1.68,z*.88,.41,.18,1.76,iron,a)
            p(cube,m.glow,x*.88,1.79,z*.88,.25,.062,1.74,ember,a)
            jet(x*1.65,.92,z*1.65,.085,.88,ember)
          }
          if(id===23){
            frame(4.32,1.77,-.84)
            post(0,3.74,-.81,.114,1.24,iron)
            p(k.lampBell,metal,0,2.89,-.81,2.42,2.11,2.42,0xffefb5)
          }else{
            hoop(0,3.03,-.52,1.55)
            for(const s of sides)post(1.48*s,1.98,-.52,.097,2.94,brass)
          }
        }
        break
      }
      case 24:
      case 41:
      case 42:{
        const rods=id===41
        const n=rods?5:id===24?1:3
        for(let j=0;j<n;j++){
          const i=j-(n-1)*.5,x=i*(rods?.77:1.34)
          const h=rods?5.74-.88*Math.abs(i):id===24?5:5.98-1.38*Math.abs(i)
          const r=rods?.24:id===24?.93:.51
          post(x,.52+h/2,0,r,h,iron)
          for(const y of [.69,1.45,h-.19,h+.47])post(x,y,0,1.1*r,.143,gold)
          if(rods){
            p(k.pinnacle,metal,x,h+.54,0,.26,1.21,.26,gold)
            gem(x,h-.99,r,.131,.59,ice)
          }else{
            post(x,h+.56,0,r*.84,.06,coal)
            if(id===42)fire(x,h+.57,0,.73,ember)
          }
        }
        if(id===24){
          for(let i=0;i<15;i++){
            const a=i*PI/7,x=1.66*sin(a),z=1.66*cos(a),y=.72+i*.244
            p(k.slab,metal,1.29*sin(a),y,1.29*cos(a),.64,.17,1.07,i%3?brass:steel,a)
            post(x,y+.38,z,.061,.77,copper)
            if(i)brace([x,y+.76,z],[1.66*sin(a-PI/7),y+.516,1.66*cos(a-PI/7)],.079,gold)
          }
          p(k.ogive,m.glow,0,.75,.97,.479,.841,.21,ember)
          for(const s of sides)lamp(s*1.41,.52,1.3,.69)
        }else{
          bar(0,.82,1.19,3.51,.59,.74,copper)
          for(const s of sides)gear(1.12*s,1.45,1.27,.47)
          if(rods)wheel(0,1.91,1.23,.91)
          else fire(0,1.1,1.19,.93,ember)
        }
        break
      }
      case 25:{
        post(0,1,0,1.74,.96,oak)
        for(let j=0;j<15;j++){
          const a=j*tau/15
          p(cube,metal,1.72*sin(a),1.29,1.72*cos(a),.15,1.59,.154,gold,a)
          p(stone,m.edge,1.17*sin(a),1.77+.33*sin(j*1.73),1.13*cos(a),.52,.49,.24,j%2?clay:0xe4b487,a,j*.39)
        }
        for(const y of [.68,1.75,2.08])band(0,y,0,1.74,brass)
        p(k.urn,m.plain,0,1.47,0,2.88,4.29,2.88,clay)
        hoop(0,3.59,.07,.63)
        break
      }

      // Windward roofs. Work on the vane and tuning instruments is visible
      // against the actual skyline, below the two existing sight lines.
      case 26:
      case 27:
      case 31:
      case 32:
      case 34:
      case 39:
      case 40:
      case 44:{
        const shelter=id===26||id===40
        const loft=id===27||id===32
        const h=id===34?4.95:loft?5.36:4.58
        if(loft||id===31||id===34)frame(h,1.84,0,oak)
        else canopy(h,0)
        if(loft){
          p(cap,metal,0,h+.98,0,2.29,1.83,2.29,id===27?green:0x394461,PI/8)
          post(0,h+2.04,0,.06,.55,gold)
          if(id===27){
            bar(0,h+2.29,0,1.28,.095,.13,gold)
            p(k.thorn,metal,.49,h+2.29,.08,.52,.36,.19,brass)
            for(let i=0;i<8;i++){
              const a=i*PI/4+PI/8
              brace([0,h+1.935,0],[2.26*sin(a),h+.074,2.26*cos(a)],.089,gold)
              gem(2.11*sin(a),h-.207,2.11*cos(a),.081,.31)
            }
            band(0,h+.091,0,2.14)
          }else{
            for(const s of sides)bar(0,1.53,s*1.11,3.48,.123,.11,brass)
            for(const s of sides)for(const d of sides){
              post(s*1.65,2.96,1.12*d,.089,4.99,oak)
              band(s*1.65,1.46,1.12*d,.151)
            }
          }
        }
        if(shelter){
          for(const s of sides){
            p(cube,m.plain,s*1.01,h+.67,0,2.41,.122,3.17,id===26?cloth:green,0,0,-s*.47)
            bar(s*1.01,h+.67,1.59,2.42,.16,.137,gold,-s*.47)
            if(id===40){
              bar(s*1.83,2.62,1.4,.22,4.31,.24,oak)
              p(k.pennon,m.plain,s*1.83,2.83,1.54,.361,1.93,.36,cloth)
              p(k.star,metal,s*1.83,3.88,1.58,.206,.36,.38,gold)
              bowl(s*1.23,.51,1.07,.41,ember,true)
            }else{
              brace([s*1.84,3.69,0],[s*2,4.69,1.49],.161,oak)
              p(k.pennon,m.plain,s*1.48,1.14,-.29,.405,3.46,.51,cloth)
            }
          }
        }else if(id===31||id===34){
          for(const s of sides){
            bar(.89*s,h-.74,0,.228,2.39,.36,gold,-s*.87)
            p(k.pennon,m.plain,s*1.74,1.03,-.45,.49,3.88,.53,cloth)
          }
          if(id===31){
            wheel(0,h+.37,0,1.028,6)
            for(const s of sides){
              brace([s*.48,h+1.29,0],[s*1.86,.651,1.24],.076,brass)
              post(s*1.86,.79,1.22,.186,.562,iron)
            }
          }
          else{
            bar(0,h+.46,0,4.37,.44,.44,brass)
            p(k.crownMark,metal,0,h+.66,0,.74,.71,.16,gold)
          }
        }else if(id===44){
          for(const s of sides){
            p(s>0?k.batWing:k.leftBatWing,metal,s*.11,5.54,.24,2.11,1.69,1.28,green)
            p(s>0?k.batHem:k.leftBatHem,metal,s*.11,5.54,.27,2.11,1.69,1.28,gold)
            p(k.pinnacle,metal,s*.36,6.03,.43,.16,.66,.16,gold,0,0,-s*.26)
          }
          post(0,4.91,.32,.243,.81,iron)
          p(k.helm,metal,0,5.08,.41,.48,.87,.45,iron)
          p(k.visorSlit,m.glow,0,5.37,.54,.58,.7,.55,ember)
          p(k.ravenBill,metal,0,5.19,1.08,.363,.33,.51,brass)
        }else if(id===39){
          hoop(0,2.61,-.77,1.89)
          p(k.moon,metal,0,2.66,-.72,1.77,1.76,1.1,steel,0,0,-.47)
          p(k.moon,metal,0,2.61,1.159,.637,.632,.76,green,0,0,.481)
          for(const s of sides)jet(s*.52,.53,.19,.123,.963)
          p(disc,m.tide,0,.523,0,1.58,1.59,1,ice,0,-q)
          for(const s of sides)lamp(s*1.37,.51,1.34,1.38)
        }
        const count=id===32?5:1
        for(let i=0;i<count;i++){
          const x=(i-(count-1)*.5)*.674,r=count===1?1.28:.321
          const y=count===1?id===34?2.08:1.42:1.74+Math.abs(i-2)*.49
          const height=count===1?2.23:1.19-.12*Math.abs(i-2)
          chime(x,y,0,r,height,id===39?steel:id===26?green:copper)
          const a=y+height+.21*r
          chain(x,a,0,h-a,count===1?4:6)
        }
        if(id!==39&&id!==40)for(const s of sides)lamp(s*1.11,.52,1.46,id===32?1.49:.62)
        break
      }
      case 28:
      case 29:
      case 37:
      case 38:
      case 43:{
        const y=id===28?3.38:3.22
        post(0,1.89,0,.24,2.74,iron)
        for(const s of sides)bar(.98*s,1.47,0,.126,2.56,.23,brass,-s*.72)
        if(id===28){
          hoop(0,y,0,1.79)
          p(arc,metal,0,y,.12,1.67,1.67,1.57,brass,0,0,.16)
          axle(.624,4.86,.33,.17,.74,gold)
          bar(-.19,3.21,.61,.125,3.82,.19,gold,-.48)
          axle(-.97,1.63,.68,.51,.37,steel)
          bar(0,.74,1.12,3.93,.36,.79,green)
          p(cube,m.tide,0,.93,1.12,3.79,.079,.71,0x4085bf)
        }else if(id===29||id===38){
          arms(0,y,0,1.91,id===29?.81:.27)
          const a=id===29?.94:.078
          bar(.57*sin(a),y+.57*cos(a),.6,.13,3.47,.14,gold,-a)
          p(k.thorn,metal,2.17*sin(a),y+2.17*cos(a),.68,.31,.53,.19,gold,0,0,-a)
          if(id===29)dial(0,1.36,1.13,.887,-1.16)
          else for(const s of sides)lamp(1.29*s,.51,1.12,.91)
        }else{
          const n=id===37?8:4
          wheel(0,y,0,1.73,n)
          for(let j=0;j<n;j++){
            const a=tau*j/n
            p(k.pinion,metal,.26*sin(a),y+.26*cos(a),.142,id===37?.49:.78,1.29,.71,id===37?green:gold,0,0,-a)
          }
          if(id===37)for(const s of sides)pump(s*1.46,.51,-.56,.34,2.52)
          else{
            bar(0,5.43,0,.08,1.17,.09,gold)
            bar(0,5.94,0,1.89,.13,.15,gold)
            p(k.thorn,metal,.66,5.94,.1,.37,.42,.13,brass)
          }
        }
        break
      }
      case 30:{
        frame(4.32,1.84,-.61,oak)
        for(let i=-5;i<=5;i++){
          const x=i*.317,h=3.67-Math.abs(i)*.54
          post(x,4.28-h/2,-.42,.137,h,i%2?copper:gold)
          post(x,4.42-h,-.42,.144,.081,steel)
          p(disc,m.plain,x,4.268-h,-.42,.12,.12,1,iron,0,q)
        }
        for(const s of sides){
          bar(s*1.07,1.42,.53,.101,1.98,.11,brass,s*.31)
          p(orb,metal,s*.76,2.41,.53,.26,.26,.26,iron)
          lamp(s*1.3,.52,1.21,.74)
        }
        break
      }
      case 35:{
        frame(4.67,1.83,-1.1,oak)
        for(const s of sides){
          p(k.pennon,m.plain,s*.97,.84,-1.06,.8,3.86,.44,cloth)
          p(k.moon,metal,s*.97,2.99,-.96,.51,.51,1,gold)
          for(let j=0;j<3;j++){
            const x=s*(1.16+j*.36)
            post(x,2.07,.16,.056,3.13,oak)
            p(k.grilleSpike,metal,x,3.58,.16,1.06,1.73,1.04,steel,0,PI)
          }
        }
        // The sentry's cuirass has a reinforced gorget and layered elbows.
        post(0,1.21,.48,.56,1.39,iron)
        for(const [g,y,c] of [[k.cuirass,1.79,iron],[k.fauld,2.16,steel],[k.breastplate,2.51,steel],
          [k.gorget,3.17,iron],[k.cheek,3.55,steel],[k.visorLip,3.55,gold],[k.helm,3.97,steel]]){
          p(g,metal,0,y,.48,.262,.262,.262,c)
        }
        for(const y of [1.89,2.2,3.27,3.93])p(k.binding,metal,0,y,.5,y<3?.553:.409,.058,y<3?.54:.39,gold)
        p(k.visorSlit,m.plain,0,3.867,.53,.285,.465,.27,coal)
        p(k.crest,metal,0,4.06,.49,.47,.52,.45,cloth,q)
        for(const s of sides){
          const x=s*.78
          post(x,2.75,.48,.143,1.02,iron)
          p(k.gorget,metal,x,2.21,.48,.132,.36,.165,steel)
          for(const y of [3.01,3.24]){
            p(k.pauldron,metal,x,y,.48,.221,.22,.24,steel,0,0,.22*s)
            p(k.binding,metal,x,y,.48,.309,.062,.394,gold,0,0,.22*s)
          }
          for(let j=0;j<3;j++){
            const h=.67-.118*j,u=s*(1.11+.296*j)
            post(u,.51+h/2,1.29,.087,h,0xffdbb7)
            fire(u,.51+h,1.29,.187,ember)
          }
        }
        bar(0,.965,1.08,.32,.45,.69,iron)
        p(k.escutcheon,metal,0,.69,1.36,.88,1.95,.11,gold)
        p(k.escutcheon,m.plain,0,.82,1.4,.8,1.77,.11,cloth)
        p(k.sun,metal,0,1.83,1.43,.61,.69,.53,gold)
        break
      }

      // Hammer line and kiln side of the foundry.
      case 36:
      case 56:{
        const tall=id===36
        const z=tall?-.34:-.75
        frame(tall?4.17:3.8,1.9,z,oak)
        for(const s of sides){
          for(let j=0;j<7;j++){
            const x=s*(.46+.214*j),h=1.87-j*.117
            bar(x,2.38,z+.24,.21,h,1.14,j%2?0x541823:0x981d2c)
            bar(x,2.38,z+.24,.049,h+.065,1.19,gold)
          }
          bar(1.89*s,2.37,z+.22,.25,1.44,1.37,oak)
          bar(s*1.12,1.46,z+.22,1.67,.14,1.4,copper,s*.25)
          bar(s*1.12,3.31,z+.22,1.67,.14,1.4,copper,-s*.25)
          if(tall)bar(1.02*s,4.54,z,2.43,.21,2.21,green,-s*.48)
        }
        post(0,2.44,z+.31,.43,3.84,iron)
        if(tall){
          gear(0,2.51,.59,.842)
          band(0,4.24,0,.42)
          for(const s of sides)lamp(1.24*s,.52,1.35,1.22)
        }else{
          p(k.ogive,m.glow,0,.71,.67,.68,1.54,.26,ember)
          p(k.archivolt,metal,0,.71,.69,.72,1.57,.29,gold)
          bar(0,1.26,.39,1.71,1.42,.55,iron)
          bowl(0,.51,1.25,.7,ember,true)
        }
        break
      }
      case 45:{
        frame(4.78,1.92,0,oak)
        bar(0,1.01,0,4.18,.98,2.16,iron)
        for(let j=-3;j<=3;j++){
          const x=j*.534,y=2.13+1.41*(.5+.5*cos(j*1.8))
          bar(x,1.66,0,.46,.33,1.27,steel)
          bar(x,1.56,.71,.392,.067,.22,gold)
          post(x,(y+4.76)/2,0,.087,4.8-y,brass)
          p(k.slab,metal,x,y,0,.431,.68,.88,steel)
          for(const s of sides)bar(x,y+.244*s,0,.46,.066,.92,gold)
          gem(x,y-.141,.46,.09,.24,ember)
        }
        for(const s of sides)gear(s*1.09,4.87,.39,.64)
        break
      }
      case 46:
      case 47:
      case 51:{
        const upright=id===47
        frame(4.62,1.84,-.85)
        if(upright){
          post(0,2.82,0,.52,4.55,steel)
          for(let n=0;n<12;n++){
            const a=n*PI/6
            p(cube,metal,.52*sin(a),2.82,.52*cos(a),.122,4.48,.164,gold,a)
          }
          for(const y of [.96,2.44,4.57]){
            p(k.ratchet,metal,0,y,0,y>2?3.18:4.45,y>2?3.18:4.45,2.77,copper,0,q)
            band(0,y+.17,0,.74)
          }
          for(const s of sides){
            post(1.42*s,2.07,0,.21,3.13,iron)
            p(k.ratchet,metal,1.42*s,2.44,0,1.35,1.35,2.15,steel,0,q)
          }
        }else{
          const y=id===46?2.84:3.33
          axle(0,y,-.31,.26,1.91)
          bar(0,y,-.86,3.68,.39,.31,oak)
          if(id===46){
            gear(0,y,0,1.53)
            bar(-.43,4.32,.31,2.98,.212,.37,steel,-.22)
            bar(.8,3.78,.31,.32,.83,.37,gold,-.36)
            stud(-1.8,4.58,.53,.239)
            p(k.ratchet,metal,.81,4.04,-.09,.77,.77,2.13,steel)
            brace([-.43,1.18,1.33],[.89,3.14,1.11],.167,oak)
            bar(.89,3.14,1.11,1.15,.42,.67,steel,-.59)
            bar(.89,3.14,1.11,.239,.47,.72,iron,-.59)
            wheel(0,1.22,1.19,.66,5)
            axle(0,1.22,.34,.11,1.57)
            post(0,.86,0,.13,.89)
          }else{
            wheel(0,y,0,1.56,10)
            gear(.51,3.83,.46,.46,steel)
            bar(-.29,2.56,.84,.279,3.23,.24,brass,-.58)
            for(const s of sides){
              bar(-1.15+s*.44,1.34,.91,.17,1.64,.32,iron)
              bar(-1.15,1.28+s*.66,.91,.99,.13,.32,brass)
            }
            stud(.51,3.83,.95,.21)
            stud(-1.12,1.3,.96,.21)
          }
        }
        break
      }
      case 48:{
        for(const s of sides){
          const y=3.68-s*.53
          post(1.62*s,y/2+.25,0,.17,y-.43,iron)
          post(1.62*s,y,0,.32,.22,gold)
        }
        bar(0,3.74,0,4.42,.29,.49,copper,-.32)
        bar(0,3.74,.25,4.41,.043,.076,gold,-.32)
        hoop(0,3.74,.31,.56)
        chain(.39,2.44,0,1.27,4)
        chime(.39,1.01,0,.72,1.24)
        chain(-1.19,2.23,0,1.91)
        post(-1.19,1.79,0,.39,.91,iron)
        band(-1.19,1.58,0,.39)
        break
      }
      case 49:{
        p(disc,m.carpet,0,.016,0,2.97,2.97,1,0xffb391,0,-q)
        stamp(ring,metal,0,.021,0,2.96,2.96,.29,gold,0,q,0,41)
        post(0,1.13,0,1.15,1.25,oak)
        for(let j=0;j<12;j++){
          const a=j*PI/6
          p(cube,metal,1.12*sin(a),1.11,1.12*cos(a),.061,1.11,.061,iron,a)
        }
        for(const y of [.68,1.63])band(0,y,0,1.17)
        p(k.abacus,metal,0,1.76,0,.93,.74,.81,iron)
        p(k.slab,metal,.23,2.66,0,2.61,.42,1.09,steel)
        p(cap,metal,-1.62,2.53,0,.34,1.27,.51,steel,0,0,q)
        bar(.17,3.1,0,2.84,.15,.15,oak,.21)
        bar(-1.11,2.99,0,.46,.56,.89,iron,.21)
        for(const s of sides){
          lamp(1.53*s,.51,1.48,1.44)
          post(1.46*s,1.12,-1.37,.424,1.26,iron)
          band(1.46*s,1.73,-1.37,.421,brass)
          for(let j=-1;j<=1;j++){
            const x=s*1.46+.22*j,z=-1.37+.102*j,y=3.62+.31*j
            post(x,(1.71+y)/2,z,.061,y-1.71,oak)
            bar(x,y,z,.173,.227,.672,j?steel:copper)
          }
        }
        p(k.escutcheon,metal,0,.74,1.22,.412,.869,.32,gold)
        p(k.star,metal,0,1.18,1.256,.252,.327,.16,iron)
        for(let j=-2;j<=2;j++)bar(j*.313,.587,1.619,.247,.194,.693,j?iron:brass)
        break
      }
      case 50:
      case 101:{
        const n=id===50?1:3
        for(let j=0;j<n;j++){
          const x=(j-(n-1)/2)*1.25,r=id===50?1.04:.433,h=3.76-j*.41
          post(x,.88+h/2,0,.27,h+.61,iron)
          p(coil,metal,x,.95,0,r,h,r,j%2?steel:copper)
          for(const y of [.87,.98+h]){
            p(k.ratchet,metal,x,y,0,2.97*r,2.97*r,2.15,gold,0,q)
            post(x,y,0,.31,.43,brass)
          }
        }
        if(id===50){
          post(0,4.91,0,.191,.54,gold)
          bar(0,5.18,0,3.16,.16,.22,oak)
          for(const s of sides){
            post(s*1.53,4.91,0,.11,.7,gold)
            lamp(s*1.23,.51,1.32,.91)
          }
        }else{
          for(const s of sides)bar(1.86*s,2.4,-.51,.21,3.79,.21,oak)
          for(const y of [.92,3.28])bar(0,y,-.51,4.11,.19,.21,gold)
          gear(.55,1.11,1.44,.62)
          bar(.55,.89,1.13,.29,.76,.43,oak)
        }
        break
      }
      case 52:{
        for(const s of sides){
          bar(0,1.12,s*1.29,4.4,1.23,.32,oak)
          bar(0,1.58,s*1.29,4.46,.154,.39,copper)
        }
        for(let i=-2;i<=2;i++){
          const x=i*.79
          axle(x,1.71,0,.371,2.52,steel)
          axle(x,1.71,1.4,.19,.44,brass)
          gear(x,1.71,1.64,.392)
        }
        for(const s of sides){
          bar(1.85*s,2.36,-.16,.21,2.74,2.08,iron)
          gear(1.85*s,3.44,1.09,.61)
        }
        shaft(0,3.39,0,.75,3.62,steel)
        for(const u of [-1.42,-1.16,1.16,1.42])shaft(u,3.39,0,.81,.13,gold)
        break
      }
      case 59:
      case 61:
      case 62:
      case 63:
      case 68:{
        bath(0,.51,0,4.11,3.49)
        if(id===59){
          p(coil,metal,0,1.15,0,.99,2.96,.99,copper)
          for(const s of sides){
            pump(s*1.55,.52,-.51,.226,4.52,1.25)
            jet(s*1.55,1.12,.74,.148,3.61)
            bar(s*.81,4.49,-.42,1.58,.19,.31,gold)
          }
          post(0,3,0,.148,3.89,iron)
          p(k.lampBell,metal,0,4.57,0,3.21,2.58,3.21,brass)
          dial(0,2.29,1.03,.637,-.52)
        }else if(id===61||id===62){
          frame(5.61,1.84,-.47)
          for(const s of sides)bar(s*1.84,5.56,.18,.25,.32,1.59,gold)
          if(id===61){
            chime(0,1.23,0,1.18,2.52)
            chain(0,4.01,0,1.6,5)
            bar(0,5.55,-.19,.39,.28,.78,iron)
            for(const s of sides){
              p(elbow,metal,s*1.49,1,-.91,2.44,3.72,1.34,green)
              jet(s*1.49,1.11,.43,.15,2.81)
            }
          }else{
            bowl(0,1.77,0,1.15,ember,true)
            for(const s of sides){
              chain(s*1.29,2.87,.05,2.72,7)
              p(arc,metal,s*1.43,3.02,.09,.45,.49,1.04,gold,0,0,-.42)
              bar(1.18*s,5.55,-.19,.29,.22,.86,iron)
            }
          }
        }else{
          post(0,2.33,0,.97,3.71,green)
          for(const y of [1.31,3.55,4.17])band(0,y,0,1.04)
          if(id===63){
            dial(0,3.21,1.02,1.02,1.04)
            p(k.lampBell,metal,0,4.14,0,3.14,2.14,3.14,copper)
            for(const s of sides)pump(s*1.43,.52,-.39,.27,3.07,.78)
          }else{
            frame(4.33,1.78,-.81,oak)
            wheel(0,2.44,1.09,1.08,8)
            for(let j=-3;j<=3;j++){
              post(.44*j,1.39,1.53,.071,.6,iron)
              post(.44*j,1.71,1.53,.159,.1,steel)
            }
          }
        }
        break
      }

      // Condensate galleries, tidal canals and the lower sluice line.
      case 66:
      case 72:
      case 73:
      case 91:{
        const n=id===66?3:id===91?2:1,w=1.72/n
        bath(0,.52,0,4.22,3.42)
        for(let j=0;j<n;j++){
          const x=(2*j+1-n)*w
          p(k.ogive,m.plain,x,1.09,-.76,w*.94,2.86,.26,coal)
          p(k.archivolt,m.edge,x,1.09,-.61,w,2.88,1.02,slate)
          p(k.giltRib,metal,x,1.09,-.54,w,2.89,.1,gold)
          if(id===66||id===72){
            const r=id===66?.51:1.12
            wheel(x,2.17,-.29,r,6)
            for(let t=0;t<6;t++){
              const a=t*PI/3
              p(k.pinion,metal,x+r*.07*sin(a),2.17+r*.07*cos(a),-.07,r*.33,r*.76,.29,green,0,0,-a)
            }
          }else for(let i=-2;i<=2;i++){
            const h=2.5-Math.abs(i)*.52
            post(x+i*w*.31,1.12+h*.5,-.57,.073,h,copper)
          }
          run(x,1.11,.54,.57,1.97)
        }
        if(id===91){
          // Low inspection arches sit across a common bronze sill.
          p(archPipe,m.edge,0,1.16,-.71,1.98,3.15,2.89,slate)
          p(archPipe,metal,0,1.16,-.49,1.98,3.15,1.14,brass)
          post(0,2.51,-.42,.146,2.88,green)
          bar(0,3.86,-.28,2.083,.682,.21,brass)
          bar(0,3.86,-.164,1.95,.57,.084,iron)
          p(k.moon,metal,0,3.87,-.11,.241,.227,.26,gold)
          for(const s of sides){
            jet(s*.84,1.12,-.31,.174,.69)
            bar(s*.91,2.19,-.39,1.62,.116,.168,iron)
            for(const i of [1,2])stud(s*.325*i,3.86,-.109)
            lamp(s*1.35,1.11,1.27,.52)
          }
        }
        if(id===72){
          p(k.ratchet,metal,0,2.16,.024,1.24,1.24,1.27,brass)
          hoop(0,2.16,.19,.448)
          p(orb,metal,0,2.16,.24,.224,.224,.196,gold)
          for(const s of sides){
            brace([s*1.89,4.96,-.75],[0,5.83,-.75],.153,brass)
            p(k.pennon,m.plain,s*1.348,3.06,-.651,.341,2.04,.271,cloth)
            p(k.moon,metal,s*1.348,4.12,-.603,.224,.278,.214,gold)
            for(let n=0;n<4;n++){
              const x=s*(.53+.275*n),y=1.34+.159*n
              post(x,(y+1.11)/2,1.06,.124,y-1.11,green)
              post(x,y,1.06,.14,.069,gold)
            }
          }
          p(k.giltRib,metal,0,3.62,-.68,1.853,2.21,.21,gold)
          p(k.star,metal,0,5.68,-.675,.31,.598,.35,gold)
          p(disc,metal,0,4.49,-.71,.57,.57,1,brass)
          p(k.pinion,metal,0,4.08,-.687,.354,.859,.36,gold)
          bar(0,4.22,-.74,.17,1.58,.25,brass)
        }
        if(id===73){
          // Only the small side valve remains. The central culvert is
          // blind behind a crown and two courses of bronze shutters.
          for(let j=0;j<5;j++)bar(0,1.48+.383*j,-.28,2.46-.134*j,.349,.111,j%2?iron:green)
          bar(0,2.67,-.151,2.79,1.14,.218,copper)
          bar(0,2.67,-.026,2.63,.953,.079,iron)
          p(k.crownMark,metal,0,2.296,.043,.541,.69,.14,gold)
          for(const s of sides){
            p(s>0?k.pinion:k.leftPinion,metal,.561*s,2.29,.03,.513,.675,.052,gold)
            p(k.pinnacle,metal,s*1.89,4.09,-.72,.231,.926,.238,gold)
            brace([s*1.89,4.06,-.67],[0,5.05,-.67],.14,gold)
          }
          bar(0,4.02,-.59,.26,2.06,.3,green)
          p(k.escutcheon,metal,0,3.54,-.331,.597,1.083,.32,gold)
          p(k.moon,metal,0,4.18,-.319,.332,.345,.25,iron)
          post(-1.05,1.53,1.08,.19,.89,green)
          wheel(-1.05,1.93,1.08,.524,5)
          shaft(0,1.46,1.08,.19,3.36)
          for(let j=-2;j<=2;j++)jet(.206*j,1.12,-.13,.078,.76)
        }
        for(const s of sides){
          pump(s*1.89,.52,-.72,.21,id===72?4.51:3.68,1.67)
          jet(1.89*s,1.12,.95,.112,id===72?3.6:2.75)
        }
        break
      }
      case 67:{
        // The two branches of the lead race turn back on themselves, as
        // on the floor plan. The high branch feeds the lower one at the sill.
        bath(0,.52,0,4.3,4.17)
        const bend=tube([[1.52,3.51,-1.23],[1.51,3.27,-.2],[.91,3.1,.44],
          [-.88,2.86,.56],[-1.36,2.67,.85],[-1.41,2.46,1.34],[-.81,2.17,1.62],[.11,2.04,1.62]],.16,10,32)
        p(bend,metal,0,0,0,1,1,1,green)
        p(bend,m.tide,0,0,.071,.995,1,1,ice)
        post(1.52,2.31,-1.23,.293,2.4,copper)
        for(const y of [1.31,2.08,3.54])band(1.52,y,-1.23,.315,gold)
        p(archPipe,metal,0,1.12,-1.41,1.82,4.17,3.13,brass)
        bar(0,4.76,-1.32,3.13,.19,.27,copper)
        for(const s of sides){
          bar(1.47*s,2.66,-1.52,.13,3.29,.16,gold)
          p(k.archivolt,metal,s*.76,1.106,-1.12,.733,1.84,.35,gold)
          lamp(1.83*s,1.08,-.1,1.81)
          p(k.star,metal,.987*s,4.76,-1.142,.213,.313,.36,gold)
        }
        gear(0,4.81,-1.07,.718)
        post(-1.18,1.77,.79,.124,1.36,gold)
        post(.69,1.99,.43,.096,1.93,copper)
        shaft(.12,2.04,1.62,.233,.22,gold)
        jet(.22,1.11,1.62,.122,.95,ice)
        wheel(1.29,1.93,.96,.53,7)
        post(1.29,1.48,.96,.126,.81,copper)
        break
      }
      case 69:
      case 75:{
        bath(0,.52,0,4.14,3.78)
        canopy(5.18,-.34)
        bar(0,5.16,-.08,.37,.24,.89,brass)
        if(id===75){
          chain(0,3.71,0,1.48,5)
          p(k.wineDrop,metal,0,1.47,0,.96,2.47,.96,green)
          band(0,2.43,0,.91)
          gem(0,1.19,0,.24,.43)
          for(const s of sides)lamp(1.83*s,.51,1.24,1.81)
        }else{
          chime(0,1.78,0,1.49,2.37,green)
          chain(0,4.31,0,.9,3)
          for(const s of sides)jet(s*.65,1.12,0,.101,.68)
          hoop(0,3,-.78,1.67)
        }
        break
      }
      case 71:
      case 80:
      case 82:
      case 87:
      case 88:{
        bath(0,.51,0,4.44,3.84)
        if(id===71){
          shaft(0,2.74,0,1.26,3.64,slate)
          for(const x of [-1.81,-.89,.89,1.81]){
            shaft(x,2.74,0,1.314,.18,brass)
            for(const s of sides)shaft(x+s*.089,2.74,0,1.334,.037,gold)
            for(const a of [-.89,-.43,0,.43,.89])stud(x,2.74+1.31*sin(a),1.31*cos(a),.071)
          }
          for(const s of sides){
            pump(s*1.21,.51,0,.331,1.44)
            post(s*1.88,2.93,1.11,.181,3.68,green)
            gem(s*1.88,1.58,1.31,.132,2.47)
            pump(.674*s,1.11,1.07,.121,.866,.421)
            jet(.674*s,1.08,1.491,.073,.58)
          }
          p(archPipe,metal,0,2.89,1.14,1.88,2.27,2.01,copper)
          dial(0,2.71,1.39,.72,-.71)
          post(0,4.27,0,.175,.91,iron)
          wheel(0,4.71,.15,.412,6,gold)
        }else if(id===87){
          frame(4.96,1.88,-.92)
          for(let j=0;j<5;j++)bar(0,2.37+.48*j,-.88,3.49,.43,.28,j%2?iron:green)
          for(let j=-3;j<=3;j++)jet(.43*j,1.09,-.79,.18,1.17)
          shaft(0,1.57,.99,.29,3.73)
          for(const s of sides){
            post(1.48*s,1.59,1,.115,1.49)
            bar(s*1.46,2.43,1,.11,1.16,.136,gold,-s*.36)
            gem(1.66*s,2.89,1,.185,.38,ember)
          }
          dial(0,2.42,.99,.96,-.89)
          gear(0,4.23,-.58,.98)
        }else{
          const height=id===82?4.47:3.92
          for(const s of [-1,0,1]){
            const x=s*1.33,h=id===82?height-Math.abs(s)*.49:id===88?4.29:height-s*.83
            pump(x,.52,-.71,.39,h,1.32)
            if(id!==82){
              wheel(x,h+.19,.65,.63,id===80?8:5,brass,.36*s)
              if(id===80)jet(x,1.12,.23,.139,h-1.14)
            }else{
              p(k.lampBell,metal,x,h-.19,.64,1.52,1.46,1.52,gold)
              jet(x,1.09,.64,.312,h-1.26,ice)
              for(const t of sides)jet(x+.36*t,1.09,.64,.059,h-1.26)
            }
          }
          shaft(0,1.45,-.72,.26,3.93)
          if(id===80){
            // Pressure falls from left to right across the regulator bank.
            p(k.ogive,m.plain,0,1.07,-1.24,2.05,5.36,.144,0x75152d)
            p(k.giltRib,metal,0,1.07,-1.19,2.08,5.42,.17,gold)
            for(const s of sides){
              bar(.702*s,4.44-.437*s,-.74,.241,1.138,.349,green)
              shaft(.703*s,4.93-.431*s,-.74,.168,1.46,gold)
              lamp(s*1.86,1.09,1.42,.79)
            }
            p(k.crownMark,metal,0,5.27,-1.12,.6,.752,.142,gold)
            for(let j=-2;j<=2;j++)bar(j*.751,1.31,1.417,.111,.34,.465,copper)
          }
          if(id===88){
            for(let j=-1;j<=1;j++){
              axle(.99*j,1.86,.26,.12,1.91)
              wheel(.99*j,1.86,1.32,.421,6)
            }
            for(const s of sides){
              axle(.72*s,3.06,.26,.124,1.88)
              wheel(.72*s,3.06,1.04,.472,6)
              bar(s*1.74,2.68,.21,.179,3.16,.28,iron)
            }
            bar(0,3.06,-.61,3.24,.168,.183,gold)
            p(k.giltRib,metal,0,1.08,.19,1.73,4.98,.39,gold)
            bar(0,1.86,-.63,2.82,.13,.22,gold)
            for(let j=-2;j<=2;j++)bar(j*.71,1.35,1.41,.14,.45,.76,gold,.24*j)
            bar(0,1.11,1.41,3.67,.21,.91,iron)
          }
        }
        break
      }
      case 74:
      case 98:{
        bath(0,.51,0,4.3,3.19)
        const moss=id===74?0x60a840:0x537c54
        if(id===74){
          canopy(4.23,-.83)
          for(const s of sides){
            p(k.urn,metal,1.49*s,1.14,.63,1.79,2.02,1.79,copper)
            gem(1.49*s,2.28,.63,.196,.73,new T.Color(.67,2.2,.41))
            jet(.78*s,1.12,-.83,.128,3.08)
          }
          for(let i=-3;i<=3;i++){
            const x=i*.44,y=2.09+.38*cos(i*2.29)
            brace([x,3.73,-.53],[x+.106,y,-.22],.042,moss)
            for(let n=0;n<4;n++)
              p(stone,m.plain,x+.113+.081*sin(n*1.81),y+.239*n,-.25,.11,.26,.16,n%2?moss:0x356748,.27*i,.16,-.7+n*.32)
          }
        }else{
          post(0,1.26,.09,1.31,.67,slate)
          p(disc,m.plain,0,1.603,.09,1.16,1.16,1,coal,0,-q)
          band(0,1.61,.09,1.26,green)
          for(let i=-1;i<=1;i++){
            const x=i*1.137
            const h=3.55-.19*i
            p(k.archivolt,metal,x,1.08,-.58,.589,h,.719,green)
            p(k.giltRib,metal,x,1.11,-.53,.562,h,.11,gold)
            p(k.ogive,m.edge,x,1.09,-.84,.48,h*.94,.311,slate)
            p(k.ravenBill,metal,x,3.16,-.62,.375,.444,.298,gold)
            p(k.moon,metal,x,3.84,-.52,.217,.29,.37,gold)
            jet(x,1.48,-.18,.148,1.81)
          }
          for(const i of [-1.5,-.5,.5,1.5]){
            const x=i*1.137
            p(k.clusteredPier,m.edge,x,1.11,-.53,.138,2.74,.177,steel)
            for(const y of [1.49,3.61])post(x,y,-.53,.19,.14,gold)
            gem(x,2.14,-.34,.088,.49)
          }
          for(let j=-2;j<3;j++)p(stone,m.edge,j*.36,4.35+j*.08,-.81,.35,.44,.4,slate,j,.17,.29)
          for(let j=0;j<9;j++)p(stone,m.edge,sin(j*2.4)*1.29,1.53,cos(j*2.4)*1.29,.35,.41,.46,slate,j,.42,j)
        }
        for(let i=-4;i<=4;i++){
          const y=id===74?4.25:1.51
          const z=id===74?-.56:1.27
          for(let j=0;j<(id===74?5:3);j++)
            p(stone,m.plain,i*.394+.097*cos(i+j),y-.238*j+.17*sin(i*3),z,.279,.44-.036*j,.175,j%2?moss:0x49724a,i,j)
        }
        break
      }
      case 76:
      case 104:{
        bowl(0,.52,.42,1.28)
        for(const s of sides){
          pump(s*1.68,.52,-1.35,.29,3.46,.71)
          jet(s*1.68,2.52,-.64,.178,1.11)
          if(id===76){
            bar(s*.94,2.07,-.61,.46,1.72,.51,brass,-s*.78)
            p(cube,m.tide,s*.94,2.13,-.37,.28,1.79,.11,glow,0,0,-s*.78)
          }else{
            bar(1.51*s,1.37,-.78,.81,2.06,.62,green)
            wheel(1.42*s,3.18,-.23,.63,5)
            for(const u of sides)jet(1.38*s+.17*u,.51,.29,.123,1.98)
          }
        }
        if(id===76){
          post(0,2.04,-.66,.31,.94,green)
          shaft(0,3.77,-1.28,.19,3.36,gold)
          dial(0,3.67,-.91,.81,.14)
          jet(0,1.81,-.32,.19,.57)
        }else{
          frame(4.52,1.77,-1.51)
          dial(0,3.4,-1.09,.96,-1.15)
          post(0,2.28,-1.2,.24,3.14)
        }
        break
      }
      case 77:
      case 89:
      case 107:{
        bath(0,.52,0,4.34,4.1)
        const torn=id===107
        bar(0,1.21,.23,3.31,.58,1.48,oak)
        for(const s of sides){
          bar(0,1.57,s*.71+.23,3.68,.46,.181,oak)
          bar(0,1.82,s*.71+.23,3.77,.063,.202,gold)
          bar(1.84*s,1.58,.23,.25,.91,1.59,copper,-s*.42)
          for(const u of [-1.29,-.66,0,.66,1.29])stud(u,1.51,.343+s*.71)
        }
        if(id===89){
          p(k.archivolt,m.edge,0,.51,-.31,1.83,5.28,.64,steel)
          p(k.giltRib,metal,0,.52,-.22,1.84,5.33,.31,green)
          bar(0,5.07,-.64,3.19,.29,.67,slate)
          chime(0,2.31,-.12,1.13,2.12,green)
          chain(0,4.57,-.11,.54,3)
          bar(0,5.11,-.28,.36,.26,.75,gold)
          for(let i=-5;i<=5;i++){
            const h=.669+.51*cos(i*2)
            p(cap,m.edge,i*.291,5.14-h/2,-.079,.175,h,.173,0xc0efff,0,PI)
          }
          for(const s of sides)lamp(s*1.63,1.71,.98,.49)
          break
        }
        const a=torn?-.34:0
        bar(0,3.44,0,.15,4.11,.16,oak,a)
        bar(.61*(+torn),5.11,0,3.46,.13,.14,brass,a)
        if(id===77){
          p(sail,m.plain,0,5.11,.034,1.69,2.72,1,0xffecbc,0,PI)
          p(sail,m.plain,0,2.46,.084,1.47,2.47,1.05,green,PI)
          brace([1.69,5.11,0],[0,2.39,.07],.052,gold)
          brace([-1.46,2.46,0],[0,4.93,.07],.04,oak)
          for(const s of sides){
            brace([s*1.69,5.11,0],[1.84*s,1.63,.25],.052,brass)
            brace([0,5.43,0],[s*1.56,1.79,.93],.036,iron)
            for(const z of [1.32,1.81])band(s*1.22,1.15,z,.242,brass)
            axle(1.22*s,1.17,1.48,.181,1.16,copper)
          }
          p(k.pennon,m.plain,0,5.43,.044,.241,.83,.32,cloth,0,0,-q)
          p(k.star,metal,.81,4.18,.186,.279,.37,.74,brass)
          p(k.moon,metal,-.61,3.12,.231,.281,.386,.77,gold)
          hoop(1.22,1.83,1.1,.213)
          p(arc,metal,1.22,1.29,1.12,.445,.369,.582,gold,0,0,2.28)
          bar(1.22,1.42,1.13,.078,.74,.078,gold)
          post(-1.77,2.16,1.53,.095,2.17,gold)
          for(let i=0;i<6;i++)bar(-1.69,1.47+i*.27,1.62,i%2?.22:.41,.053,.072,steel)
        }else{
          for(const s of sides){
            p(k.pennon,m.plain,s*.78+.28*(+torn),2.49,.16,.751,torn?2.42-.28*s:2.58,1.31,cloth,0,0,a)
            p(k.moon,metal,s*.77+.36*(+torn),3.94-.26*s*(+torn),.25,.452,.531,.59,gold)
          }
          for(const s of sides){
            chain(1.82*s,1.14,1.73,1.26,4)
            brace([1.84*s,1.73,1.03],[1.82*s,2.39,1.73],.111,copper)
            p(k.lampBell,metal,1.82*s,2.25,1.73,1.29,1.53,1.23,gold)
            gem(1.82*s,1.89,1.73,.116,.53)
          }
          chime(-1.14,2.14,.59,.44,.881,green)
          brace([-1.14,3.08,.59],[-.94,5.61,0],.052,gold)
        }
        break
      }
      case 78:{
        frame(5.1,1.83,-.44,slate)
        bath(0,.51,0,4.32,3.88)
        for(let j=0;j<5;j++)for(let t=-2;t<=2;t++){
          const y=1.56+j*.684
          p(k.escutcheon,m.edge,t*.677,y,-.16+j*.053,.352,1.02,.19,(j+t)%2?slate:steel)
          stud(t*.677,y+.58,-.09+j*.053)
        }
        for(const s of sides){
          pump(s*1.88,.52,.87,.22,3.19)
          jet(s*.66,1.12,-.11,.29,.61)
        }
        axle(0,2.12,.39,.22,1.51)
        wheel(0,2.12,1.18,1.04)
        break
      }
      case 83:{
        // The blindfold echoes the fixed bronze mask above the water altar.
        // Turn back the hood so the gold piping frames the face in profile.
        const veil=(u,v)=>{
          const a=(u-.5)*4.98,r=(1.39-.43*sin(PI*v)+.061*cos(a*14))*(1-v**9)**.46
          return [r*sin(a),3.24+2.66*v+.083*cos(8*a)*(1-v),.24-v*.24-r*cos(a)]
        }
        bowl(0,.51,.18,1.51)
        p(k.altar,m.edge,0,.51,-.58,1.81,1.89,1.74,slate)
        p(k.breastplate,m.plain,0,2.23,-.58,.53,.69,.47,0x596b80)
        p(grid(44,16,veil),m.plain,0,0,0,1,1,1,0x47657a)
        p(tube(Array.from({length:41},(_,j)=>veil(j>20?1:0,1-Math.abs(j-20)/20)),.041),metal,0,0,0,1,1,1,brass)
        for(const s of sides){
          p(k.pauldron,m.plain,s*1.23,2.68,-.42,.461,.629,.55,0x596b80)
          p(s>0?k.pinion:k.leftPinion,metal,s*.46,3.97,-.77,.995,1.77,.61,green)
          p(orb,m.edge,s*1.21,3.11,.31,.34,.398,.836,slate)
          p(orb,m.plain,s*.99,3.116,1.08,.328,.19,.449,steel)
          for(let j=-1;j<=1;j++)
            p(orb,m.plain,s*(.95+j*.128),3.111,1.417,.083,.146,.241-.028*Math.abs(j),steel)
          jet(s*.956,2.03,1.488,.127,1.06)
          for(const u of [.74,1.22])jet(s*u,2.03,1.32,.036,1.02)
        }
        post(0,3.93,-.037,.384,.93,slate)
        const face=[[0,3.83,.438],[.211,3.91,.401],[.38,4.12,.276],[.51,4.35,.212],[.633,4.58,.133],[.649,4.93,.11],[.538,5.26,.067],[0,5.61,.064]]
        p(grid(24,7,(u,v)=>{
          const [r,y,z]=face[Math.round(7*v)]
          return [r*sin(u*tau),y,z+r*cos(u*tau)]
        },true),m.plain,0,0,0,1,1,1,0x9aadb9)
        p(stone,m.plain,0,4.46,.711,.113,.216,.151,0x869caf,0,-.3)
        p(tube([[-.139,4.159,.659],[0,4.129,.694],[.139,4.159,.659]],.02),metal,0,0,0,1,1,1,iron)
        post(0,4.76,.132,.661,.268,iron)
        for(const y of [4.617,4.9])post(0,y,.132,.673,.032,brass)
        p(k.star,metal,0,4.76,.801,.201,.242,.17,gold)
        p(k.crownMark,metal,0,5.555,.46,.321,.7,.203,brass)
        p(k.escutcheon,metal,0,2.49,.448,.61,1.29,.18,green)
        gem(0,2.87,.501,.182,.623,ice)
        hoop(0,4.56,-1.11,1.971,brass)
        p(rim,m.glow,0,4.56,-1.11,1.83,1.83,1.27,ice)
        for(let i=-4;i<=4;i++){
          const a=i*.431
          bar(1.94*sin(a),4.56+1.94*cos(a),-1.12,.101,i%2?.46:.774,.151,gold,-a)
        }
        break
      }
      case 84:
      case 105:{
        bath(0,.51,0,4.46,3.68)
        const y=2.81
        for(const s of sides){
          bar(0,1.97,s*1.01,.46,2.16,.51,green)
          for(const d of sides)bar(.69*d,1.93,1.03*s,.16,2.27,.19,gold,d*.631)
        }
        axle(0,y,0,.284,3.55)
        wheel(0,y,.25,1.79,8)
        if(id===84){
          for(let j=0;j<16;j++){
            const a=tau*j/16
            p(cube,metal,sin(a)*1.22,y+cos(a)*1.22,.43,.39,.976,.094,j%2?copper:brass,0,.46,-a-.27)
          }
          gear(0,y,.73,.601)
        }else{
          hoop(0,y,-.49,1.79)
          for(let j=0;j<12;j++){
            const a=tau*j/12
            bar(sin(a)*1.79,y+cos(a)*1.79,-.11,.23,.56,1.41,green,-a-.38)
          }
          gear(0,y,1.52,.79)
        }
        break
      }
      case 85:{
        frame(4.98,1.8,-.72,slate)
        for(let j=0;j<4;j++){
          const y=.66+j*1.12
          bar(0,y,0,3.91-.78*j,.188,1.18,slate)
          for(let i=0;i<4-j;i++){
            const x=(i-(3-j)*.5)*.91
            post(x,y+.17,0,.379,.14,gold)
            gem(x,y+.23,0,.284,.61,ice)
            for(const s of sides)post(x+.31*s,y+.52,0,.042,.59,slate)
            p(k.lampBell,m.edge,x,y+.79,0,1.23,.81,1.23,steel)
          }
        }
        p(k.ogive,m.edge,0,.52,-.62,1.62,4.38,.34,iron)
        break
      }
      case 86:{
        post(0,1.86,0,.29,2.66,green)
        arms(0,3.26,0,1.68,.74)
        for(const s of sides){
          for(let j=-1;j<=1;j++)bar(1.45*s+j*.19,1.34,1.12+j*.23,.088,1.78,.092,brass,j*.24)
          p(drum,metal,1.45*s,2.18,1.14,.193,1.89,.193,brass,0,q+.32)
          p(drum,metal,1.45*s,2.46,1.91,.25,.27,.25,iron,0,q+.32)
          p(disc,m.glow,1.45*s,2.51,2.05,.184,.184,1,ice,0,.32)
        }
        break
      }
      case 90:{
        bath(0,.51,.88,4.42,2.52)
        canopy(4.21,-1.18)
        for(let j=0;j<4;j++){
          const count=5-j
          for(let i=0;i<count;i++){
            const x=(i-(count-1)*.5)*.77,y=1.57+j*.692,d=1.09+.34*cos(j+i)
            axle(x,y,-.38,.39,2*d,green)
            p(disc,m.plain,x,y,d-.374,.312,.312,1,coal)
            hoop(x,y,d-.35,.38,j%2?brass:green)
            if(!j&&i%2)jet(x,1.1,d-.28,.101,.43,ice)
          }
        }
        for(const s of sides){
          lamp(1.86*s,.51,1.37,1.42)
          p(elbow,metal,1.934*s,1.06,-1.44,2.68,2.713,2.06,green)
          for(let j=0;j<8;j++)
            p(stone,m.plain,(1.89+.092*cos(j))*s,3.29-j*.249,.67,.163,.231,.142,j%2?0x386843:0x517d53,0,.16,-s*cos(j))
        }
        break
      }
      case 92:
      case 106:{
        bath(0,.51,0,4.11,3.49)
        if(id===92){
          for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){
            const x=(i-(4-j)*.5)*.713
            p(k.plinth,metal,x,1.08+j*.361,0,.336,.35,1.08,j===3?green:copper)
            stud(x,1.25+j*.361,1.09)
          }
          for(const s of sides){
            bar(s*.66,1.76,1.1,.093,1.34,.12,iron)
            chain(1.68*s,1.11,-1.12,2.63,6)
          }
          frame(3.81,1.76,-1.21,oak)
          gear(0,3.59,-.89,.867)
          for(let j=0;j<15;j++)post(1.3*cos(j*2.4),1.14,1.38+.14*sin(j),.102,.05,gold)
        }else{
          for(const s of sides){
            const x=s*.97
            p(k.plinth,m.edge,x,1.06,0,.81,.751,1.51,slate)
            p(k.plinth,metal,x,1.81,0,.83,.116,1.54,gold)
            p(k.plinth,metal,x,1.93,0,.75,.23,1.45,green)
            p(k.helm,metal,x,2.26,-.921,.267,.37,.263,brass,0,-q)
            p(k.escutcheon,metal,x,2.21,.97,.512,1.23,.13,copper,0,-q)
            p(k.sun,metal,x,2.23,.55,.33,.52,.13,gold,0,-q)
            p(k.urn,metal,x,1.08,1.73,1.17,1.34,1.17,copper)
          }
          p(k.giltRib,metal,0,1.06,-.86,1.78,4.72,.384,gold)
          for(const s of sides){
            post(s*1.82,2.87,-.95,.132,3.62,green)
            bar(1.39*s,4.83,-.91,.118,1.46,.122,copper,-s*.768)
            gem(s*1.82,4.54,-.91,.156,.65)
          }
          chime(0,2.87,-.43,1.062,1.89,brass)
          chain(0,4.919,-.43,.829,4)
          bar(0,5.64,-.694,.21,.155,.92,copper)
          p(k.moon,metal,0,3.54,.371,.44,.441,.71,green)
        }
        break
      }
      case 93:
      case 94:
      case 95:{
        const tall=id===94
        if(tall){
          p(k.plinth,m.edge,0,.49,-.28,.721,5.19,.49,iron)
          for(let j=0;j<20;j++){
            bar(-.15,1+j*.228,.231,j%4?.58:1.14,.073,.093,gold)
            if(j%4===0)stud(.576,1+j*.228,.29,.093)
          }
          hoop(0,5.76,-.14,.795)
          p(k.escutcheon,metal,0,5.21,-.06,.56,1.09,.16,steel)
          p(k.moon,metal,0,5.83,.029,.374,.37,.34,gold)
          for(const s of sides){
            pump(1.27*s,.52,-.21,.303,3.05,.91)
            dial(s*1.21,3.19,.71,.632,-.67*s)
            chain(s*1.28,1.44,.27,1.74,5)
            post(s*1.28,1.12,.24,.421,.64,steel)
          }
        }else if(id===95){
          // Inspection gate on a test bed. Its valve bleeds into the tray
          // below the sill. The real shortcut is on the north-west wall.
          frame(4.54,1.86,-.79,slate)
          p(k.ogive,m.plain,0,.51,-.77,1.74,4.58,.15,iron)
          p(k.archivolt,metal,0,.51,-.54,1.73,4.61,.41,copper)
          p(k.giltRib,metal,0,.51,-.32,1.73,4.61,.23,gold)
          for(let j=-5;j<=5;j++){
            const h=4.43-.38*Math.abs(j)
            bar(.263*j,.51+h/2,-.49,.099,h,.18,steel)
            stud(.263*j,3.08,-.18)
          }
          for(const y of [1.12,2.21,3.08])bar(0,y,-.31,3.37,.151,.22,brass)
          wheel(0,2.21,.09,.835,8,gold)
          bar(0,3.63,-.19,2.74,.42,.22,oak)
          for(let j=-3;j<=3;j++)bar(.31*j,3.62,-.07,.093,j%2?.19:.34,.065,gold)
          p(k.star,m.glow,0,4.11,-.26,.24,.31,.21,ice)
          bath(0,.51,1.16,3.82,1.33)
          for(const s of sides){
            const x=1.86*s
            bar(x,4.29,-.37,.87,.126,1.04,gold)
            p(k.pennon,metal,x,2.02,.01,.411,2.26,.41,gold)
            p(k.pennon,m.plain,x,2.09,.04,.36,2.13,.41,0x862140)
            p(k.moon,metal,x,3.33,.068,.226,.267,.2,gold)
            pump(1.21*s,.51,.21,.18,1.36,.94)
            jet(1.21*s,1.11,1.17,.095,.47,ice)
            lamp(s*2.03,.51,.72,1.16)
          }
        }else{
          bath(0,.51,0,4.36,3.46)
          frame(5.36,1.88,-.52)
          for(let i=-3;i<=3;i++){
            const x=i*.478,h=2.36+1.37*cos(i*.71)
            post(x,3.24,-.34,.19,4.29,iron)
            post(x,1.08+h/2,-.22,.146,h,steel)
            for(const y of [1.24,5.2])post(x,y,-.33,.227,.19,gold)
            gem(x,1.09+h,-.15,.13,.205,ice)
            for(let j=0;j<5;j++)bar(x,1.56+j*.62,-.057,.131,.041,.101,gold)
          }
          shaft(0,1.43,.67,.202,3.56)
          for(const s of sides)wheel(s*1.06,1.69,.94,.519,6)
        }
        break
      }
      case 96:
      case 103:
      case 108:{
        bath(0,.51,0,4.38,4.16)
        for(let j=0;j<3;j++)p(k.plinth,m.edge,0,1.09+.181*j,-.13,1.86-j*.139,.179,1.57-.21*j,slate)
        const high=id===108?5.94:5.24
        const back=id===108?-1.35:-.33
        frame(high,1.81,back,green)
        for(const s of sides){
          p(k.pennon,m.plain,s*1.42,1.63,back-.06,.46,high-1.61,.74,0x742548)
          p(k.star,metal,s*1.42,high-.91,back+.1,.27,.43,.43,gold)
          for(let j=0;j<4;j++){
            const x=(.32+j*.27)*s,h=.396+.173*cos(j*2.4)
            post(x,1.34+h*.5,1.14,.092,h,0xffdbad)
            fire(x,1.34+h,1.14,.155,ember)
          }
        }
        if(id===108){
          // The bell has fallen off its yoke. Tilt the bore, bands, tongue
          // and crown around one axis so the hollow mouth faces the candles.
          const turn=-.87,tilt=1.14
          const point=t=>[.83-sin(tilt)*cos(turn)*t,2.787+cos(tilt)*t,.865+sin(turn)*sin(tilt)*t]
          p(bell,metal,...point(0),1.26,2.57,1.26,green,turn,0,tilt)
          for(const [t,r] of [[.12,1.26],[.54,1.046],[2.13,.765],[2.3,.758]])
            p(collar,metal,...point(t),r,1.47,r,gold,turn,0,tilt)
          brace(point(-.23),point(2.9),.134,iron)
          p(orb,metal,...point(-.23),.217,.276,.223,gold)
          p(rim,metal,...point(2.83),.242,.251,1.28,gold,turn,0,tilt)
          for(const t of [.29,1.54]){
            const [x,y,z]=point(t),bottom=y-(t<1?.98:.82)
            post(x,(bottom+1.49)/2,z,.38,bottom-1.48,iron)
            band(x,bottom-.1,z,.436)
          }
          chain(0,4.47,-1.23,1.48,4)
          p(k.moon,metal,0,5.26,-1.17,.59,.59,.53,gold)
          for(const s of sides)p(k.urn,metal,1.49*s,1.12,1.44,1.46,2.04,1.46,gold)
        }else if(id===103){
          for(const i of [-1,0,1]){
            const y=i?2.18:2.59
            p(k.archivolt,metal,1.17*i,1.64,-.31,.58,i?2.64:3.58,.412,gold)
            chime(1.17*i,y,0,.494,i?.89:1.25)
            post(1.17*i,(y+high)/2,0,.069,high-y,gold)
          }
        }else{
          hoop(0,3.57,-.32,1.33)
          p(k.sun,metal,0,3.57,-.31,1.25,1.38,1.36,gold)
          p(k.altar,metal,0,1.61,0,1.09,.96,1,copper)
          bowl(0,2.72,0,.655,ice)
        }
        break
      }
      case 99:
      case 102:{
        bath(0,.51,0,4.31,3.76)
        if(id===99){
          post(0,1.89,-.51,.44,2.17,green)
          axle(0,3.01,-.31,1.78,1.36,iron)
          hoop(0,3.01,.41,1.74)
          for(let i=0;i<12;i++){
            const a=tau*i/12
            bar(1.04*sin(a),3.01+1.04*cos(a),.49,.47,1.21,.21,i%2?copper:brass,.67-a)
          }
          p(orb,m.glow,0,3.01,.48,.628,.628,.332,ice)
          p(orb,m.plain,0,3.01,.76,.154,.546,.088,coal)
          p(k.moon,metal,0,3.01,.79,1.21,1.21,.86,gold)
          for(const s of sides)jet(s*1.14,1.11,.69,.118,.71)
        }else{
          bowl(0,.91,0,1.24)
          p(k.ogive,m.plain,0,1.09,-1.46,1.74,5.02,.223,iron)
          p(k.archivolt,m.edge,0,1.09,-1.19,1.8,5.11,.491,slate)
          p(k.giltRib,metal,0,1.09,-1.11,1.76,5.09,.131,gold)
          p(k.giltRib,metal,0,1.09,-1.108,1.44,4.58,.131,brass)
          p(elbow,metal,0,1.03,-1.33,4.78,4.51,1.33,copper)
          p(k.lampBell,metal,0,4.43,0,1.68,2.21,1.68,brass)
          p(k.garnet,m.glow,0,3.83,0,.188,.72,.18,ice)
          p(k.wineDrop,m.tide,0,2.56,0,.299,.671,.299,ice)
          band(0,2.237,0,.44,steel)
          for(const s of sides){
            lamp(1.69*s,.52,1.11,1.05)
            post(1.87*s,2.46,-1.19,.172,3.11,green)
            p(k.pinnacle,metal,1.87*s,3.94,-1.19,.219,1.13,.216,gold)
            gem(1.87*s,3.03,-1.02,.131,.72)
          }
        }
        break
      }
    }
  }
}
