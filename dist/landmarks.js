import * as T from './vendor/three.js'
import {PI,tau,sin,cos,abs,join,grid,random} from './geometry.js'

// Each district uses the arcade's instanced masonry, so the same visibility and
// reflection passes handle its galleries, lift and battle backdrop.
export function landmarks({layout,m,kit,put,block,beamSites,flames,candles,rubble,roses,box,
  cube,rock,cap,drum,disc,ring,plane,flame,petal,beacon}){
  const {id,color}=layout.area
  const sides=[-1,1],rand=random(311+id),brass=0xd19b54,bronze=0x805035,iron=0x373036,wood=0x602c24
  const globe=new T.SphereGeometry(1,16,12)
  const palette=[0x8c2731,0x234c61,0x483753,0xc38145,0x5c3728,0x355b47]
  const water=0x1bc5db
  const column=new T.CylinderGeometry(.74,1,1,12)
  const mirror=id===4?new T.SphereGeometry(1,30,18):null
  const foam=id===5?grid(22,5,(u,v)=>[u-.5,v-.5,.047*sin(39*u)+.024*cos(58*u)]):null
  const tracery=id===2?join(Array.from({length:12},(_,i)=>ring.clone().scale(.174,.391,.42)
    .translate(0,.585,0).rotateZ(i*tau/12))):null

  // Both toothed wheels and sluice paddles revolve around their own shaft.
  function wheel(paddle){
    const parts=[new T.TorusGeometry(.922,.067,6,48),new T.TorusGeometry(.259,.063,6,32),
      new T.CylinderGeometry(.155,.155,.279,12).rotateX(PI/2)]
    const teeth=paddle?16:24
    for(let j=0;j<teeth;j++){
      const a=j*tau/teeth
      parts.push(new T.BoxGeometry(paddle ? .06:.123,paddle ? .348:.157,paddle ? .35:.089).translate(0,1,0).rotateZ(a))
      if(j%(paddle?2:3)===0)parts.push(new T.BoxGeometry(.084,.875,.092).translate(0,.542,0).rotateZ(a))
    }
    return join(parts)
  }
  const cog=id===5||id===7?wheel(id===5):null
  const clock=id===7?join([new T.BoxGeometry(.043,1,.087).translate(0,.28,0),
    new T.OctahedronGeometry(.101).scale(.86,2.33,.71).translate(0,.81,0)]):null
  const stars=id===3?join(Array.from({length:5},(_,i)=>globe.clone().scale(.081,.081,.081)
    .translate(.964,0,0).rotateZ(.64+i*tau/5))):null
  const curtain=id===4?grid(24,20,(u,v)=>{
    const a=.681+.839*(1-v)**3+.39*v*v
    return [(u-.5)*a+.267*cos(4.8*v),v-.5-.056*abs(u-.5),.124*sin(u*31.4-.33*v)]
  }):null
  function brazier(x,y,z,k){
    put(column,m.edge,x,y+.414*k,z,.364*k,.828*k,.364*k,0x978b85)
    put(cap,m.bronze,x,y+.93*k,z,.445*k,.555*k,.445*k,bronze,0,PI)
    put(ring,m.bronze,x,y+1.2*k,z,.452*k,.452*k,1.296*k,brass,0,PI/2)
    for(let i=0;i<9;i++){
      const a=i*2.4,w=(.104+.065*rand())*k,r=.081*Math.sqrt(i)*k
      const px=x+sin(a)*r,pz=z+cos(a)*r
      put(flame,m.flame,px,y+(1.27+rand()*.258)*k,pz,w,k*(.28+.38*rand()),w,id===8?0xff1158:0xff3c06,a,-.21)
      put(kit.jewel,m.bronze,x+sin(a)*.414*k,y+1.17*k,z+cos(a)*.414*k,.056*k,.265*k,.069*k,brass,a)
    }
    flames.push([x,y+1.68*k,z,4*k])
    candles(x,y+1.159*k,z,3,.188*k)
  }
  function astrolabe(x,y,z,k){
    put(globe,m.glow,x,y,z,.294*k,.294*k,.294*k,beacon)
    for(let j=0;j<4;j++){
      const r=(.464+j*.223)*k,a=j*1.539
      put(ring,m.bronze,x,y,z,r,r,k,brass,a,.267+j*.384)
      if(j%2)put(stars,m.turn,x,y,z,r,r,r,j===3?brass:color,a,.267+j*.384)
    }
    for(const s of sides)put(kit.star,m.glow,x,y+s*.794*k,z,.105*k,.322*k,.13*k,beacon)
  }
  function bloom(x,y,z,k,col){
    put(globe,m.glow,x,y+.096*k,z,.139*k,.135*k,.139*k,beacon)
    for(let j=0;j<13;j++){
      const a=j*2.4,r=k*(j<6 ? .162:.294)
      put(petal,m.plain,x+sin(a)*r,y,z+cos(a)*r,k*.386,k*.779,k*.639,col,a,j<6 ? -.83:-.44)
    }
  }
  function bower(x,y,z,k){
    put(rock,m.edge,x,y+.17*k,z,.867*k,.35*k,.825*k,0x4c5243)
    for(let j=0;j<13;j++){
      const a=j*2.4,w=(.5+rand())*k
      put(petal,m.plain,x+.45*k*sin(a),y+.37*k,z+.45*k*cos(a),.45*k,w,w,j%2?0x246f51:0x7cb646,a,-.65*rand())
    }
    for(let i=0;i<3;i++){
      const a=i*2.2,r=.39*k,h=(.867+rand()*.98)*k,px=x+r*sin(a),pz=z+r*cos(a)
      put(drum,m.plain,px,y+h*.5,pz,.026*k,h,.026*k,0x65934f)
      bloom(px,y+h,pz,(.47+.41*rand())*k,[0xffa5c8,0xffdc91,0xbe9bff][i])
    }
  }
  function garland(x,y,z,r,k){
    for(let i=-5;i<=5;i++){
      const h=k*(.61+.07*abs(i)+.72*rand()),a=i*.514
      const px=x+cos(r)*a,pz=z-sin(r)*a
      put(rock,m.plain,px,y,pz,.461,.352,.391,i%2?0x1a634b:0x2f814f,r,i,0,25)
      put(drum,m.plain,px,y-.5*h,pz,.025,h,.025,0x2e5031,0,0,0,22)
      for(let j=0;j<5;j++){
        const b=j*2.4,w=(.128-.017*j)*k
        put(rock,m.plain,px+sin(b)*w,y-h*(.55+.091*j),pz+cos(b)*w,w,w*1.6,w,
          j%3===0?0xdfe6ff:0x9860bf,r,b,0,24)
      }
    }
  }

  function mural(x,y,z,r,k,n){
    // Wall-local x is horizontal. Positive depth faces into the room.
    const X=(a,b)=>x+k*(a*cos(r)+b*sin(r)),Z=(a,b)=>z+k*(b*cos(r)-a*sin(r))
    const piece=(g,mat,a,h,b,w,H,d,c,rx=0,rz=0,far=38)=>
      put(g,mat,X(a,b),y+h*k,Z(a,b),w*k,H*k,d*k,c,r,rx,rz,far)
    const trim=(a,h,b,w,H,d,c=brass)=>piece(cube,m.bronze,a,h,b,w,H,d,c)
    if(id===1){
      for(const s of sides){
        const h=s===1?4.85:3.23
        piece(drum,m.edge,s*1.741,h*.5,.17,.416,h,.421,0x988482)
        for(let j=0;j<5;j++){
          piece(rock,m.stone,s*1.741+.167*sin(j),h,.192+.163*cos(j),.236,.483*rand(),.239,0xba9487,0,.33*j)
          const a=s*(.35+j*.172)
          piece(cube,m.plain,a,2.174,.21,.174,4.15-j*.31,.19,wood,0,.127*s)
          piece(cap,m.bronze,a-.221*s,4.366-.166*j,.23,.12,.67,.135,brass,0,.127*s)
        }
        brazier(X(s*2.18,.72),y,Z(s*2.18,.72),k)
      }
      piece(disc,m.bronze,0,2.93,.41,1.063,1.21,1,bronze)
      piece(ring,m.bronze,0,2.93,.441,1.033,1.19,1.25,brass)
      piece(kit.moon,m.glow,0,2.93,.46,.74,.74,.74,beacon)
      rubble(x,y,z,1.48*k,24)
    }
    if(id===2){
      for(let j=-10;j<=10;j++){
        const h=3.37+.226*abs(j)+.8*cos(j*.64)
        piece(drum,m.bronze,j*.24,h*.5,.242,.113,h,.116,j%2?0xd3ba8e:0xbd7b45)
        for(const b of [.702,1.114])piece(drum,m.bronze,j*.24,h-b,.242,.123,.056,.125,brass)
        piece(cube,m.plain,j*.24,h-.46,.354,.126,.235,.021,iron)
      }
      piece(disc,m.glass,0,4.683,.417,1.824,1.824,1,0xc6edff)
      piece(tracery,m.bronze,0,4.683,.454,1.866,1.866,2,brass)
      for(const radius of [1.81,1.9,.463])piece(ring,m.bronze,0,4.683,.5,radius,radius,1,brass)
      piece(kit.star,m.glow,0,4.683,.506,.33,.639,.257,beacon)
      trim(0,1.013,.41,5.218,.214,.61)
      for(let j=-3;j<=3;j++)candles(X(j*.687,.581),y+1.129*k,Z(j*.687,.581),3,.11*k)
    }
    if(id===3){
      const shelves=8
      piece(cube,m.plain,0,2.928,.095,5.496,5.832,.13,0x231220)
      for(let j=-2;j<=2;j++)piece(cube,m.plain,j*1.36,2.92,.312,.088,5.854,.539,wood)
      for(let i=0;i<=shelves;i++){
        const h=.215+i*.692
        piece(cube,m.plain,0,h,.32,5.671,.077,.604,wood)
        trim(0,h,.63,5.64,.017,.024)
        if(i===shelves)break
        for(let j=0;j<28;j++){
          if(rand()<.066)continue
          const w=.146+rand()*.031,hb=.347+rand()*.242
          const a=(j-13.5)*.194
          piece(cube,m.plain,a,h+.04+hb*.5,.341,w,hb,.426,palette[Math.floor(rand()*palette.length)],0,0,22)
          if(j%4===0)piece(cube,m.bronze,a,h+.18,.558,w,.022,.023,brass,0,0,17)
        }
      }
      if(n%3===0){
        for(const s of sides)piece(cube,m.bronze,1.313+s*.414,2.42,1.019,.084,5.01,.076,bronze,-.144)
        for(let j=0;j<13;j++)trim(1.313,.22+.36*j,1.347-j*.052,.884,.071,.091)
      }
    }
    if(id===4){
      piece(mirror,m.bronze,0,3.195,.145,1.989,2.746,.223,brass)
      piece(mirror,m.glass,0,3.195,.218,1.89,2.651,.216,0xdaccff)
      piece(ring,m.bronze,0,3.195,.44,1.76,2.49,.65,brass)
      for(const s of sides){
        piece(curtain,m.plain,s*2.076,3.55,.452,1.428,6.96,1,0x981d47,0,0)
        piece(drum,m.bronze,s*2.076,2.81,.463,.611,.099,.261,brass)
        for(let i=0;i<5;i++)piece(kit.jewel,m.glow,s*(1.214+.25*i),5.77-.29*i,.667,.087,.197,.067,beacon)
      }
      piece(kit.star,m.bronze,0,5.927,.512,.912,.94,.87,brass)
      roses(x,y,z,2.784*k,36)
    }
    if(id===5){
      for(const s of sides){
        piece(drum,m.bronze,s*2.17,3.36,.166,.316,6.762,.311,bronze)
        for(let j=0;j<3;j++)piece(drum,m.bronze,s*2.17,1.125+j*1.995,.166,.372,.166,.369,brass)
        piece(foam,m.tide,s*1.51,2.39,.384,.921,4.787,1,water)
      }
      piece(cog,m.turn,0,2.31,.744,1.712,1.712,1.712,0xb6783d,PI)
      piece(ring,m.glow,0,2.31,.984,1.313,1.313,.42,beacon)
      piece(cube,m.edge,0,.127,1.229,5.038,.282,.214,0xa0bbc4)
      piece(plane,m.tide,0,.196,.527,5.023,1.46,1,water,-PI/2)
    }
    if(id===6){
      garland(x,y+5.422*k,z,r,1.78*k)
      for(const s of [-1,0,1])bower(X(s*1.61,.614),y,Z(s*1.61,.614),k*(1.17+.271*s))
      for(let j=0;j<9;j++)piece(cube,m.plain,(j-4)*.519,2.433,.186,.074,4.846,.127,0x506733)
      for(let j=0;j<5;j++)piece(cube,m.plain,0,.5+j,.169,4.774,.09,.094,wood)
    }

    if(id===7){
      piece(disc,m.plain,0,3.52,.203,2.55,2.55,1,iron)
      for(const radius of [2.54,2.13,1.986])piece(ring,m.bronze,0,3.52,.29,radius,radius,1,brass)
      for(let j=0;j<24;j++){
        const a=j*tau/24
        piece(cube,j%2?m.bronze:m.glow,-sin(a)*2.323,3.52+cos(a)*2.323,.327,j%2 ? .05:.114,.315,.046,j%2?brass:beacon,0,a)
      }
      piece(cog,m.turn,0,3.52,.4,1.86,1.86,1.11,brass)
      for(const s of sides)piece(cog,m.turn,s*1.878,1.47,.42,.885,.885,.737,0xba7545,PI)
      piece(clock,m.turn,0,3.52,.66,1.99,1.99,1,0xffca84,PI,.47)
      piece(clock,m.turn,0,3.52,.77,1.27,1.27,1,0xff9b4b,PI,-1.12)
      piece(globe,m.glow,0,3.52,.839,.192,.192,.176,beacon)
    }
    if(id===8){
      for(let j=-4;j<=4;j++){
        const h=5.633-abs(j)*.74
        piece(column,m.edge,j*.556,h*.5,.208,.29,h,.279,0x462c42)
        piece(cap,m.bronze,j*.556,h+.57,.208,.33,1.354,.272,brass)
        piece(cube,m.glow,j*.556,h*.5,.516,.027,h,.04,beacon)
      }
      piece(disc,m.plain,0,4.293,.58,1.33,1.33,1,0x270e22)
      for(const radius of [1.36,1.53])piece(ring,m.glow,0,4.293,.61,radius,radius,1,beacon)
      piece(kit.moon,m.bronze,0,4.293,.666,.945,.945,.663,brass)
      piece(cube,m.trim,0,.46,.83,2.59,.944,1.06,0x947867)
      piece(cube,m.plain,0,1.886,.566,1.687,2.544,.17,0x761d32)
      for(const s of sides){
        piece(cube,m.bronze,s*.982,1.151,.899,.293,.518,1.066,brass)
        piece(kit.jewel,m.glow,s*.982,1.44,1.36,.17,.241,.171,beacon)
        candles(X(s*1.814,.782),y,Z(s*1.814,.782),9,.38*k,true)
      }
    }
    if(k===1)block(X(0,.43),Z(0,.43),abs(cos(r))*2.63+abs(sin(r))*.694,abs(sin(r))*2.63+abs(cos(r))*.694,6)
  }
  function gallery(x,y,z,r,n){
    mural(x,y,z,r,1,n)
    if(id===2||id===4)beamSites.push([x,y,z,-sin(r),-cos(r)])
  }
  function balcony(x,y,z,r,n,entry){
    if(id===6&&(entry||n%3===0))garland(x,y+4.91,z,r,1.14)
    if(id===5&&(entry||n%2===0)){
      const px=x-sin(r)*3.23,pz=z-cos(r)*3.23
      put(plane,m.tide,px,y-.464,pz,7.616,6.711,1,water,r,-PI/2)
      if(n%2===0)put(foam,m.tide,px-sin(r)*3.35,y-6.06,pz-cos(r)*3.35,7.628,11.19,1,water,r)
    }
    if(!entry&&n%5)return
    if(id===3&&(!entry||n%2))astrolabe(x,y+3.49,z,1.516)
    else if(id===7||id===5){
      put(cog,m.turn,x,y+2.794,z,1.948,1.948,1.64,bronze,r,n%2*PI)
      put(ring,m.glow,x,y+2.794,z,1.573,1.573,.521,beacon,r)
    }else if(id===2||id===4||id===8){
      const radius=id===2?1.687:1.014
      put(ring,m.bronze,x,y+3.827,z,radius,radius,1.5,brass,r)
      if(id===2)put(tracery,m.bronze,x,y+3.827,z,radius,radius,1.804,brass,r)
      put(id===8?kit.moon:kit.star,m.glow,x,y+3.827,z,.476,.724,.42,beacon,r)
    }
  }

  function harp(x,y,z,s){
    put(drum,m.edge,x,y+.121,z,.819,.234,.717,0xc2b8ab)
    put(drum,m.bronze,x,y+.271,z,.824,.071,.723,brass)
    put(globe,m.plain,x+s*.329,y+1.126,z,.193,1.086,.176,wood,0,0,s*.383)
    put(drum,m.bronze,x-s*.597,y+1.417,z,.061,2.253,.068,brass)
    for(let j=0;j<14;j++){
      const u=j/13,a=x+s*(u*1.309-.608),top=2.231+.231*cos(6.28*u+.159),bottom=.339+u*1.166
      put(globe,m.bronze,a,y+top,z,.136,.116,.103,brass)
      put(drum,m.glow,a,y+(bottom+top)*.5,z,.005,top-bottom,.005,j%3?0xeab471:beacon)
    }
    put(kit.moon,m.bronze,x-s*.341,y+2.634,z,.37,.36,.32,brass)
    for(let j=0;j<5;j++)bloom(x+.487*sin(j*1.26),y+.36,z+.476*cos(j*1.26),.228,0xdd2343)
    roses(x,y,z,1.67,24)
  }
  function entryHall(x,y,z){
    if(id===2){
      put(disc,m.glass,x,y+4.96,z-3.383,1.639,1.639,1,0xd0edff)
      put(tracery,m.bronze,x,y+4.96,z-3.36,1.67,1.67,1.42,brass)
      for(const r of [1.651,1.708,.455])put(ring,m.bronze,x,y+4.96,z-3.31,r,r,1,brass)
      put(kit.star,m.glow,x,y+4.96,z-3.289,.36,.784,.186,beacon)
      for(const s of sides)for(let j=0;j<9;j++){
        const h=1.581+j*.455,px=x+s*(1.615+j*.194)
        put(drum,m.bronze,px,y+1.27+h*.5,z-3.32,.091,h,.091,j%2?0xc4cbc5:brass)
        put(drum,m.bronze,px,y+1.18,z-3.32,.063,.914,.066,bronze)
        put(cube,m.plain,px,y+h+.967,z-3.221,.117,.15,.022,iron)
        put(drum,m.bronze,px,y+h+1.238,z-3.32,.1,.047,.1,brass)
        if(j===4){
          put(cube,m.trim,px,y+.495,z-3.32,1.836,.991,.596,0xb1a593)
          block(px,z-3.32,.898,.36,6)
        }
      }
    }
    if(id===3){
      mural(x+3.165,y,z,-PI/2,.864,3)
      block(x+2.816,z,.486,2.495,6)
    }
    if(id===4||id===8){
      for(const s of sides){
        if(curtain)put(curtain,m.plain,x+s*2.842,y+3.5,z+.244,1.238,6.998,1,0xb02146)
        for(let j=0;j<=25;j++){
          const u=j/25,px=x+s*(.061+u*2.884),h=5.87-1.9*Math.sqrt(u*(1-u))-.93*u
          put(globe,m.plain,px,y+h,z,.181,.348,.164,id===8?0x660e2a:0xbc2356,0,0,s*.49)
          put(globe,m.bronze,px,y+h-.301,z+.064,.08,.08,.081,brass)
          if(j%3===0)put(kit.jewel,m.glow,px,y+h-.473,z,.052,.186,.084,beacon)
        }
      }
      for(const r of [.982,1.316])put(ring,m.bronze,x,y+4.424,z,r,r,1.29,brass,0,PI/2)
      for(let i=0;i<16;i++){
        const a=i*PI/8,px=x+cos(a)*1.278,pz=z+sin(a)*1.278
        put(drum,m.bronze,px,y+4.19,pz,.022,.512,.022,brass)
        put(kit.jewel,m.glow,px,y+3.847,pz,.124,.315,.131,beacon,a)
      }
      put(kit.moon,m.bronze,x,y+3.999,z,.893,.916,.216,brass)
      put(globe,m.glow,x,y+4.086,z,.248,.248,.248,beacon)
    }
  }
  function feature(x,y,z,entry){
    if(entry)entryHall(x,y,z)
    if(id===3)astrolabe(x,y+3.94,z-2.118,1.326)
    for(const s of sides){
      const px=x+s*2.479,pz=z-2.28
      if(id===1||id===8){
        brazier(px,y,pz,1.216)
        if(id===1)rubble(px,y,pz,1.223,26)
        if(id===8){
          put(kit.spire,m.edge,px,y,pz-.783,.611,.966,.617,0x946d76)
          put(ring,m.glow,px,y+2.889,pz-.426,.661,.661,.473,beacon)
        }
      }
      if(id===4)harp(px,y,pz,s)
      if(id===2){
        const count=entry?3:1
        for(let i=0;i<count;i++){
          const p=pz+1.771*i
          box(px,y+.544,p,1.715,.141,.681,m.plain,wood)
          box(px,y+.78,p+.29,1.79,.804,.125,m.plain,wood)
          put(cube,m.trim,px,y+.861,p+.362,1.397,.478,.029,0x987243)
          box(px,y+1.186,p+.29,1.872,.069,.16,m.bronze,brass)
          for(const d of sides){
            box(px+d*.774,y+.432,p,.124,.854,.691,m.plain,wood)
            put(kit.jewel,m.bronze,px+d*.774,y+1.204,p+.288,.08,.19,.08,brass)
          }
          if(i>0)block(px,p,.921,.388,1.24)
        }
        candles(px,y+1.225,pz+.29,4,.076,true)
      }
      if(id===3){
        put(column,m.edge,px,y+.537,pz,.592,1.073,.56,0xb49686)
        for(let i=0;i<9;i++)box(px,y+1.136+i*.118,pz,.487,.113,.72,m.plain,palette[i%6],i*.31)
        candles(px,y+2.14,pz,4,.095)
      }
      if(id===5){
        put(drum,m.edge,px,y+.191,pz,.739,.382,.729,0xacbdcc)
        put(disc,m.tide,px,y+.392,pz,.68,.68,1,water,0,-PI/2)
        put(drum,m.tide,px,y+1.48,pz,.183,2.26,.179,water)
        put(kit.moon,m.bronze,px,y+2.51,pz,.642,.65,.569,brass)
      }
      if(id===6)bower(px,y,pz,1.354)
      if(id===7){
        put(cube,m.bronze,px,y+3.361,pz,.213,6.723,.18,bronze)
        put(cog,m.turn,px,y+1.607,pz,1.03,1.03,.868,brass,0,s<0?PI:0)
        put(ring,m.glow,px,y+1.607,pz+.101,.696,.696,.318,beacon)
      }
      block(px,pz,.964,.754,2.707)
    }
  }
  return {feature,balcony,gallery,mural}
}
