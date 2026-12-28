import * as T from './vendor/three.js'
import {PI,tau,cos,sin,random,V,grid,join} from './geometry.js'
import {front} from './outer-gate.js'

const slate=0x737894,stone=0xc6c5c7,ash=0xebe2d1,iron=0x474356,teal=0x5eacc0
const brass=new T.Color(1.28,.55,.15),gold=new T.Color(1.76,.78,.17)
const amber=new T.Color(4.6,1.92,.38),ice=new T.Color(.38,2.11,3.62),sides=[-1,1]

// West elevation. Local u runs south towards the barbican, d projects
// west over the crater. The stair landings project 7.6 m, the court starts at 15.2.
export function observatoryCollapse({layout,put,kit:k,m,box,cube,drum,ring,disc,plane,arch,lanterns},
  {course,spall,scree,timber,splint,scantling,bond,rib,bead,stud}){
  const {jump,ruins}=layout.curtain,rand=random(495)
  const p=front(put,34.2,0,-410.4,-PI/2)
  const rubble=()=>[0xd7d0bc,0xb2aba9,0x918b91,0xd1c7c1,0xa59e9f][Math.floor(rand()*5)]
  function lamp(q,u,y,d,cold=false){
    q(drum,m.glow,u,y,d,.22,.69,.22,cold?ice:amber,0,0,0,138)
    for(const s of sides){
      q(drum,m.bronze,u,y+s*.372,d,.3,.107,.3,brass)
      q(cube,m.bronze,u+s*.177,y,d+.13,.041,.69,.038,iron,0,0,0,32)
    }
    q(k.lampBell,m.bronze,u,y+.42,d,.51,.44,.51,brass,0,0,0,64)
    if(q===p&&!cold)lanterns.push(V(33.87-d,y,-410.4+u))
  }
  function pier(q,u,y,d,h){
    q(k.clusteredPier,m.edge,u,y,d,.53,h,.53,stone,0,0,0,145)
    q(k.plinth,m.trim,u,y,d,.76,.48,.76,slate,0,0,0,115)
    q(k.abacus,m.edge,u,y+h-.47,d,.75,.56,.75,ash,0,0,0,118)
    for(const dh of [.59,h-.54])q(cube,m.bronze,u,y+dh,d,1.23,.093,1.23,brass)
  }
  function vault(q,u,y,d,h=8.96){
    const rise=h*.44,spring=y+h-rise-.68
    q(arch,m.edge,u,spring,d,1,rise/4.48,1.26,stone,0,0,0,144)
    q(cube,m.trim,u,y+h-.56,d,7.64,.47,1.13,slate,0,0,0,135)
    q(k.slab,m.edge,u,y+h-.98,d+.36,.48,.85,.64,ash)
    q(cube,m.bronze,u,y+h-.32,d+.57,7.61,.09,.08,brass)
  }
  function jagged(q,u,y,d,height,width=1.13){
    for(let i=0;i<height;i++){
      const w=width*(1-i*.039)
      q(i===height-1?spall:course,m.fracture,u+.12*rand(),y+.32+i*.62,d,
        w,.77,w*.91,rubble(),.33*rand()-.16,0,i===height-1?.49:.12*rand(),122)
    }
  }
  // Cracked bays still bear the deck. A small high wound between the
  // courses admits light without exposing the aisle behind the wall.
  const crack=random(910)
  for(const e of layout.walls)if(e.starScar){
    const q=front(put,e.x,e.h,e.z,Math.atan2(e.nx,e.nz))
    const u=crack()*3.2-1.6,sill=2.27+crack()*.81,r=e.other?.57:.97
    const drop=e.other?0:e.cell.overpass?.65:3.8
    q(cube,m.stone,0,(sill-drop)*.5,0,7.62,sill+drop,.78,stone,0,0,0,148)
    const top=sill+4*.61
    q(cube,m.stone,0,(8.04+top)*.5,0,7.62,8.04-top,.78,stone,0,0,0,148)
    for(const y of [.19,7.78])q(cube,m.trim,0,y,0,7.6,.4,.78,slate,0,0,0,100)
    for(let i=0;i<4;i++)for(const s of sides){
      const edge=u+s*r*(i===1||i===2?.98:.53)+.3*crack()
      const y=sill+(i+.5)*.61
      q(cube,m.stone,(s*3.81+edge)/2,y,0,3.81-s*edge,.61,.78,stone,0,0,0,148)
      q(spall,m.fracture,edge,y,0,.48,.64,.92,rubble(),s*.23,.08,crack()-.5,115)
    }
    for(const s of sides)q(course,m.fracture,u+s*.4,sill,.03,.83,.28,.95,ash,.06,.09,s*.11,93)
  }
  // The old vertical circulation is inside these balustrades. Keep the
  // whole wall socket closed to movement, including both returns of each stair.
  for(const e of ruins.exterior)if(e.starArcade){
    const q=front(put,e.x,e.h,e.z,Math.atan2(e.nx,e.nz))
    if(e.cell.id===89){
      for(const [x,b,X,c] of e.cell.ruinCuts){
        const u=(b+c)/2,d=x-X
        q(course,m.fracture,u,-.48,d,c-b+.3,.85,.96,slate,0,0,.11,139)
        for(let j=-1;j<=1;j++){
          q(spall,m.fracture,u+j*.67,-.31+rand()*.23,d+.52,1.15,.52+rand()*.59,.88,rubble(),rand()*.4,.11,rand()-.5,131)
          q(scree,m.fracture,u+j*.81,.017,d-.14,.72,.14,.54,rubble(),rand(),.04,0,77)
        }
        if(d> -2.5)q(timber,m.fracture,u,-.86,d+.44,3.83,.42,.44,0xab815d,PI/2,0,-.14-rand()*.48,143)
      }
      continue
    }
    q(cube,m.trim,0,-.44,0,7.62,.61,.87,stone,0,0,0,153)
    for(let i=-3;i<=3;i++){
      const h=.86+rand()*.21
      q(bond,m.fracture,i*1.08,-.007,.23,1.18,.37+rand()*.44,.61,rubble(),.2*rand(),0,.22*rand()-.11,108)
      q(cube,m.edge,i*1.08,h/2,0,.094,h,.09,slate,0,0,0,72)
    }
    q(cube,m.bronze,0,.96,0,7.62,.112,.126,brass,0,0,0,113)
    q(cube,m.edge,0,.48,0,7.62,.064,.079,teal,0,0,0,63)
  }
  // Leave fragments of the masonry skin at the actual broken floor edges.
  // The foot rail stays on the deck, ragged stones project into the void.
  const shear=random(944)
  for(const e of ruins.exterior){
    const {cell:t,nx,nz}=e
    if(t.id<870||t.id===987||t.ruinExteriorLook||nx>0)continue
    const q=front(put,e.x,e.h,e.z,Math.atan2(nx,nz))
    const loose=t.ruinBrokenDeck?2:3
    for(let i=-loose;i<=loose;i++){
      const u=i*1.06,bite=.52+shear()*.93
      q(spall,m.fracture,u,-.19-bite*.25,.39,1.39,bite,1.24,rubble(),.3*shear(),.39*shear(),shear()-.5,137)
      if(i%3===0)q(timber,m.fracture,u,-.87,.65,2.36+shear()*2.18,.46,.41,
        0xa47751,PI/2,.17*shear(),shear()*.39,120)
    }
    if(!t.ruinBrokenDeck){
      const s=(t.u+t.v)%2?1:-1
      jagged(q,s*3.23,.03,.47,4+Math.floor(shear()*6),1.3)
      jagged(q,s*2.17,.03,.51,2+Math.floor(shear()*3),1.17)
    }
  }
  // The upper gallery has fallen through the front three bays. Only the
  // stair returns and the west springing of the inner bridge are standing.
  for(const [u,y,n] of [[-11.4,4.48,6],[3.8,22.4,3],[11.4,22.4,5],[19,22.4,8]]){
    jagged(p,u,y,7.71,n)
  }
  for(const [u,y] of [[7.6,4.48],[7.6,13.44],[15.2,13.44]]){
    vault(p,u,y,7.74)
    pier(p,u-3.8,y,7.74,4.38)
    lamp(p,u-3.8,y+2.72,8.55)
  }
  pier(p,11.4,4.48,7.74,4.38)
  pier(p,19,13.44,7.74,4.38)
  // The forecourt edge follows the same cuts the player collides with.
  const fissure=random(85),chips=random(89)
  for(const t of layout.zones.get(85).cells)if(t.ruinCuts){
    for(const [a,b,,c] of t.ruinCuts){
      let u=t.z+410.4+(b+c)/2,d=34.2-t.x-a
      p(cube,m.stone,u,-7.6,d+.89,c-b+.02,14.23,1.79,slate,0,0,0,154)
      if(Math.abs(u)<9)for(let j=0;j<3;j++)
        p(spall,m.fracture,u+chips()-.5,-1.14-j*1.34,d-.23,1.23+chips(),1.71,1.48,ash,.33,0,chips()-.5,115)
      for(let i=-2;i<=2;i++){
        const h=.19+.53*rand()
        p(spall,m.fracture,u+i*.53,h*.22-.29,d-.34,.83,h+.51,.77,rubble(),rand(),.2,rand()-.5,116)
        p(scree,m.fracture,u+i*.53,.001,d+.03+rand()*.85,.62,.093,.61,rubble(),rand()*3,.06,0,60)
      }
      // Fissures taper into the intact flags, stopping short of the main path.
      for(let i=0;i<5;i++){
        const v=.82*fissure()-.41,s=.27+fissure()*.58
        p(cube,m.plain,u+v/2,.009,d+s/2,.114-i*.021,.014,Math.hypot(v,s)+.08,0x0d1221,Math.atan2(v,s),0,0,68)
        if(i===1)p(scree,m.fracture,u+.2,.038,d,.68,.094,.43,ash,v,0,0,49)
        u+=v;d+=s
      }
    }
  }
  // Below grade the two footings step around the real B3–B4 cellar stair.
  // Where a lower room is gone, the first surviving slab still bears on
  // the old pier and its crossing beams, with rubble at their feet.
  box(72.2,-9.4,-410.4,76,9.8,68.4,m.stone,slate,0,170)
  box(83.6,-9.4,-448.4,53.2,9.8,7.6,m.stone,slate,0,170)
  const bed=random(881)
  for(const t of layout.tiles.values())if(t.id>=870&&t.id<990&&!t.overpass&&t.h>0&&!t.cut){
    const q=front(put,t.x,-4.5,t.z),h=t.h+4.5
    q(k.clusteredPier,m.stone,0,0,0,1.26,h-1.2,1.26,slate,0,0,0,162)
    q(k.abacus,m.edge,0,h-2.03,0,1.84,.92,1.84,stone,0,0,0,155)
    for(const a of [0,PI/2])q(cube,m.stone,0,h-.96,0,7.6,1.13,1.41,slate,a,0,0,132)
    for(let i=0;i<4;i++){
      const s=2.4+bed()*2.35
      q(spall,m.fracture,(bed()-.5)*4.63,s*.31,(bed()-.5)*4.6,s,s*.94,s,rubble(),bed()*3,.3,bed(),123)
    }
  }
  // Foundations outside the playable walk. Leave a single opening in
  // front of 89, with the cellar arches visible below the ruined threshold.
  for(const [u,w] of [[-19,15.2],[22.8,22.8]]){
    p(cube,m.stone,u,-7.58,7.6,w,15.06,15.2,slate,0,0,0,175)
    p(plane,m.floor,u,-.035,7.6,w,15.2,1,stone,0,-PI/2,0,171)
  }
  p(cube,m.stone,0,-15.2,8.9,23.1,1.2,18,iron,0,0,0,172)
  p(cube,m.stone,0,-7.64,-.6,23.1,15.1,1.3,slate,0,0,0,171)
  for(let i=-1;i<=1;i++){
    const u=i*7.6
    for(const y of [-13.44,-8.96,-4.48,0]){
      vault(p,u,y,1.1,4.48)
      pier(p,u-3.8,y,1.1,1.84)
      if(i!==0)lamp(p,u,y+1.42,1.77)
    }
    if(i)vault(p,u,-3.4,6.14,7.36)
    pier(p,u-3.8,-3.4,6.14,3.75)
    pier(p,u-3.8,-13.5,6.14,10.1)
  }
  pier(p,11.4,-3.4,6.14,3.75)
  pier(p,11.4,-13.5,6.14,10.1)
  for(const s of sides){
    p(rib,m.fracture,3.73*s,.26,5.76,2.23,2.47,3.11,stone,s===1?PI:0,0,s*.11,134)
    p(timber,m.fracture,s*2.88,1.28,7.42,7.52,.58,.71,0x956848,.26*s,0,s*1.25,139)
    p(bead,m.bronze,3.73*s,.26,5.83,2.23,2.47,3.11,brass,s===1?PI:0,0,s*.11,128)
  }
  for(let i=0;i<58;i++){
    const u=rand()*22-11,d=rand()*13+2
    p(spall,m.fracture,u,-14+rand(),d,2+rand()*2,2.1,2.45,rubble(),rand()*4,.36,rand(),98)
  }
  // A second, split plate has pitched forward against the head of the
  // lower stair. Its exposed brick core and joists sag over the opening.
  p(course,m.fracture,-3.89,15.21,-4.11,10.72,1.54,10.23,slate,.05,.094,.146,158)
  for(let i=-5;i<=5;i++){
    const u=-3.87+i,y=14.88+i*.145
    p(spall,m.fracture,u,y,.51,1.62,1.68,.98,rubble(),.29*bed(),.24,bed()*.48,157)
    p(course,m.fracture,u,y+.75,.19,1.34,.52,1.66,stone,bed()*.28,.22,.17,141)
    if(i%3===0)p(timber,m.fracture,u,y-.73,.59,3.65+bed()*1.97,.53,.66,0xa47248,PI/2,0,.23+bed()*.17,133)
  }
  for(const s of sides){
    p(rib,m.fracture,-3.8+s*4.77,10.26,.27,3.67,4.03,4.36,stone,s===1?PI:0,0,.19*s,129)
    p(bead,m.bronze,-3.8+s*4.77,10.26,.51,3.67,4.03,4.36,brass,s===1?PI:0,0,.19*s,122)
  }
  pier(p,.97,4.48,-.24,5.94)
  p(k.abacus,m.edge,.97,9.85,.28,.96,.62,.92,stone)
  p(course,m.fracture,-8.62,10.04,.02,2.03,.91,1.52,stone,.24,0,-.17,147)
  p(timber,m.fracture,-10.1,11.58,.5,5.48,.42,.68,0x9d7350,0,0,1.44,143)
  // The platform tore away at its corbels. The rear joists and a piece of
  // the dial are still bolted to 944. The shaft instrument in 881 is separate.
  const shelf=front(put,44.05,17.92,-414.2,-PI/2)
  shelf(course,m.fracture,0,-1.42,-4.12,8.55,1.46,5.12,stone,.05,.21,.06,160)
  for(const s of sides){
    shelf(timber,m.fracture,s*2.32,-3.41,-2.92,7.68,.63,.68,0x8a5e44,PI/2,0,.59,150)
    shelf(rib,m.fracture,s*3.29,-5.89,-5.2,4.18,4.29,3.16,ash,-PI/2,0,0,142)
  }
  for(let i=0;i<13;i++){
    const u=(i-6)*.65,y=.75+rand()*.68,d=1.8+.6*sin(5*i)
    shelf(spall,m.fracture,u,-1.66,-d,1.14,y,1.32,rubble(),.4*i,.25,rand()*.29,148)
    if(i%2===0)shelf(splint,m.fracture,u,-2.12,-d+.37,3.04,.39,.43,0xe0aa73,PI/2,0,.21+i*.056,127)
  }
  const arc=new T.TorusGeometry(1,.044,7,44,PI*1.49)
  arc.name='Observatory · torn meridian'
  shelf(arc,m.bronze,.28,-1.22,-2.51,3.66,2.65,3.31,brass,.1,1.95,.92,152)
  // A sheared plate is wedged diagonally between the lower stair corbel
  // and the sunken gate pier. It terminates inside the non-walkable cut.
  p(course,m.fracture,-4.46,-1.71,10.49,9.5,1.42,6.28,stone,.04,.3,-.28,156)
  p(timber,m.fracture,-3.65,-2.51,12.57,10.93,.59,.74,0xa5724d,.16,0,-.29,151)
  p(timber,m.fracture,-3.48,-2.34,10.66,10.54,.59,.74,0xa5724d,-.21,0,-.22,151)
  p(timber,m.fracture,1.2,-3.31,11.57,10.61,.84,1.14,0x996344,-.528,0,-.2,148)
  const impact=random(879)
  for(let i=0;i<39;i++){
    const u=-8+impact()*9.46,d=8.12+impact()*4.72
    const y=Math.min(-1.06-(u+4.46)*.29-(d-10.49)*.27+impact()*.82,-2.24+.19*((u+1)**2+(d-10.8)**2))
    p(spall,m.fracture,u,y,d,1.1+impact(),1.55,1.74,ash,impact()*PI,.21,impact()-.5,128)
  }
  // Skewed ledger below the socket and crushed masonry around the axle.
  p(course,m.fracture,-5.03,1.45,9.25,5.38,1.73,4.17,stone,-.29,.12,-.67,148)
  p(timber,m.fracture,-6.13,2.17,10.65,7.31,.48,.45,0xbc814a,.18,.11,-.87,146)
  for(const [u,y,d,s] of [[-6.64,3.08,10.69,2.53],[-7.85,2.28,9.22,2.66],[-5.42,1.37,10.19,1.98],
    [-4.37,.81,11.48,1.53],[-3.48,.42,11.87,1.46],[-2.57,-.49,12.96,1.54],[-1,-.73,13.12,1.73],
    [.39,-.86,12.52,1.41],[1.4,-.67,11.68,1.54],[2.59,-1.22,11.05,1.82],[2.12,-2.49,11.76,2.26]]){
    p(spall,m.fracture,u,y,d,s,s*.97,s,stone,impact()*PI,.3,impact(),148)
    p(scree,m.fracture,u+.08,y+s*.39,d+.31,s*.68,.33,s*.54,ash,impact()*PI,.27,-.26,90)
  }
  p(scree,m.enamel,-2.19,.04,13.22,1.23,.17,.74,0x397eff,.45,.41,-.51,97)
  p(scree,m.enamel,.88,-.12,12.37,.71,.17,.89,0x2463de,-.47,.58,.41,97)
  p(scree,m.enamel,-3.2,.84,12.25,.83,.17,.64,0x2764cb,-.31,.27,-.49,97)
  // Compose the spindle and its damaged rings once, in their own tilted
  // frame, then feed the regular, static castle batches.
  function tipped(place,x,y,z,yaw,pitch,roll){
    const angles=new T.Euler(pitch,yaw,roll,'YXZ')
    const tilt=new T.Quaternion().setFromEuler(angles),q=new T.Quaternion(),v=V()
    return (g,mat,u,h,d,w,a,b,c,r=0,rx=0,rz=0,far=135)=>{
      v.set(u,h,d).applyQuaternion(tilt)
      q.setFromEuler(angles.set(rx,r,rz)).premultiply(tilt)
      angles.setFromQuaternion(q,'YXZ')
      place(g,mat,x+v.x,y+v.y,z+v.z,w,a,b,c,angles.y,angles.x,angles.z,far)
    }
  }
  const patina=0x806047,bronze=0xbf884b
  const axis=tipped(p,-4.94,3.47,9.33,-.36,0,-2.18)
  for(const [r,h,y,mat,c] of [[2.32,.64,-.48,m.edge,slate],[2.39,.18,-.19,m.bronze,bronze],[2.32,.16,-.094,m.stone,ash],
    [1.76,.23,.097,m.bronze,patina],[1.49,.34,.38,m.edge,slate],[1.52,.14,.6,m.bronze,gold],
    [.87,.61,.93,m.bronze,patina],[1.16,.22,1.31,m.bronze,bronze],[.56,1.76,2.16,m.bronze,patina],
    [.64,.16,2.48,m.bronze,bronze],[.72,.26,2.94,m.bronze,brass]]){
    axis(drum,mat,0,y,0,r,h,r,c,0,0,0,155)
  }
  axis(disc,m.plain,0,.018,0,2.28,2.28,1,0x203150,0,-PI/2)
  axis(ring,m.bronze,0,.032,0,2.21,2.21,.88,brass,0,PI/2)
  for(let i=0;i<16;i++){
    const a=i*PI/8
    axis(k.star,m.bronze,1.98*sin(a),.056,1.98*cos(a),.14,.18,.22,gold,a,PI/2)
    axis(stud,m.bronze,1.487*sin(a),.39,1.487*cos(a),.165,.19,.14,gold,a)
  }
  // Two thick enamel shells split along a shared jagged edge. A section
  // broke free on impact, exposing the dim blue inner sphere.
  const edge=Array.from({length:48},()=>impact()*.32-.16)
  const shell=join(sides.flatMap(s=>Array.from({length:6},(_,sector)=>
    grid(8,13,(u,v)=>{
      const j=8*(sector+u),t=Math.max(0,(13*v-1)/12)
      const a=j*tau/48+.057*sin(41*t+s)+.025*sin(82*t)+(.5-u)*.039*(1-t)
      const gap=.048+Math.max(0,cos(a+.37)-.74)*(s>0?1.27:.47)+Math.max(0,-cos(a-.34)-.83)*.82
      const b=(edge[Math.round(j)%48]+s*gap)*(1-t)+s*t*PI/2
      const r=v===0?.85:1,x=sin(a)*cos(b),y=sin(b),z=cos(a)*cos(b)
      const light=.075+.6*Math.max(0,.68*z-.62*x-.47*y)**5+.019*cos(19*y+5*x)
      const dye=v===0?[.009,.023,.078]:[.013+.31*light,.062+1.47*light,.27+3.62*light]
      return [r*x,r*y+s*.027,r*z,.86+u*.12,v,...dye]
    },false,s<0))))
  shell.name='Observatory · split celestial globe'
  axis(shell,m.enamel,0,5.08,0,2.02,2.02,2.02,0xffffff,0,0,0,167)
  const heart=grid(28,12,(u,v)=>{
    const a=u*tau,b=(v-.5)*PI,z=cos(a)*cos(b)
    const glow=.12+Math.max(0,z-.22*sin(a)-.11*sin(b))**15
    return [sin(a)*cos(b),sin(b),z,.84,v,.04+.18*glow,.23+2.65*glow,.57+3.83*glow]
  },true)
  axis(heart,m.enamel,0,5.08,0,1.31,1.31,1.31,0xffffff,0,0,0,155)
  for(const a of [-.92,.39,1.43])axis(ring,m.bronze,0,5.08,0,1.5,1.5,1.83,bronze,a,.23,0,104)
  axis(ring,m.bronze,0,5.08,0,1.61,1.61,1.56,brass,0,1.43,0,122)
  for(const y of [-.94,.94]){
    const r=Math.sqrt(2.04**2-y*y)
    axis(ring,m.bronze,0,5.08+y,0,r,r,.71,brass,0,PI/2,0,90)
  }
  for(let i=0;i<34;i++){
    const a=rand()*tau,b=rand()*2.2-1.1,r=.04+rand()*.096
    if(Math.abs(b)<.46)continue
    axis(k.star,m.glow,2.095*cos(b)*sin(a),5.08+2.095*sin(b),2.095*cos(b)*cos(a),r,r*1.41,r,ice,a,-b,0,70)
  }
  for(const [w,h,yaw,pitch,turn] of [[3.76,3.06,-.44,.11,1.97],[3.3,2.36,.87,-.24,-.42],[3.67,3.14,.35,1.94,.51]]){
    const band=tipped(axis,0,5.08,0,yaw,pitch,turn)
    band(arc,m.bronze,0,0,0,w,h,5.19,patina,0,0,0,168)
    band(arc,m.bronze,0,0,.214,w-.04,h-.04,1.24,brass,0,0,0,134)
    for(let i=0;i<=12;i++){
      const a=i*PI*1.49/12,r=i%4?.103:.215
      band(stud,m.bronze,w*cos(a),h*sin(a),.217,r,r,r*1.72,bronze,0,0,a,96)
    }
  }
  axis(drum,m.bronze,0,7.84,0,.27,1.74,.27,patina)
  axis(drum,m.bronze,0,7.32,0,.46,.19,.46,brass)
  axis(drum,m.bronze,0,8.51,0,.37,.12,.37,brass)
  axis(k.pinnacle,m.bronze,.08,8.54,0,.38,1.04,.38,bronze,.1,0,-.51,146)
  // The portal between the plaza and the workshop fell into the vault.
  // Its two doors and keystone are below the walk, with no bridging plank.
  const gate=front(put,20.36,-7.75,-410.4,-PI/2)
  gate(arch,m.edge,0,3.06,0,1.46,.86,1.63,ash,0,0,0,157)
  for(const s of sides){
    pier(gate,s*5.13,-6.38,0,9.49)
    gate(cube,m.stone,7.86*s,3.91,.15,3.76,10.2,2.19,stone,0,0,0,135)
    jagged(gate,s*7.27,8.87,.3,s<0?5:3,2.36)
    gate(k.plinth,m.trim,s*6.57,5.85,.93,1.49,1.06,.93,ash)
    gate(k.clusteredPier,m.edge,s*6.57,6.84,.93,.84,s<0?4.59:3.09,.68,stone)
    gate(k.star,m.bronze,s*6.57,8.32,1.66,.83,1.16,.91,gold)
    const leaf=front(put,s>0?22.13:24.33,s>0?-3.3:-9.1,s>0?-406:-415.4,-PI/2-.24*s)
    const a=s>0?-.36:1.15
    for(let j=-3;j<=3;j++){
      const u=j*.61,y=rand()*.64
      leaf(timber,m.fracture,u*cos(a)-y*sin(a),u*sin(a)+y*cos(a),0,10.63-1.02*rand(),.64,.43,0xebae73,0,0,PI/2+a,138)
    }
    for(const v of [-4,-1.3,2.23,4]){
      leaf(scantling,m.edge,-v*sin(a),v*cos(a),.28,4.46,.37,.27,iron,0,0,a,121)
      for(const u of [-1.83,-.8,.8,1.83])leaf(stud,m.bronze,u*cos(a)-v*sin(a),u*sin(a)+v*cos(a),.46,.18,.18,.14,brass,0,0,a,71)
    }
    leaf(ring,m.bronze,0,0,.42,.56,.56,2.87,brass,0,0,a,93)
    leaf(k.star,m.bronze,-3*sin(a),3*cos(a),.39,.82,1.28,1.3,gold,0,0,a,113)
    for(const j of sides)leaf(cube,m.bronze,j*2.03*cos(a),j*2.03*sin(a),.26,.118,9.21,.08,brass,0,0,a,122)
  }
  gate(k.slab,m.trim,0,6.47,.41,1.83,1.78,1.19,slate,0,0,.17,140)
  gate(k.star,m.bronze,0,6.49,1.06,1.18,1.37,.95,gold,0,0,.17,140)
  // Lay the slate in courses on the broken truss. The rotation applies to
  // the joists, eaves and slipped tiles together, including the exposed ends.
  function roof(u,y,d,len,depth,tilt,roll){
    const a=cos(tilt),b=sin(tilt),c=cos(roll),s=sin(roll)
    function set(g,mat,x,v,z,w,h,l,tint,r=0,far=144){
      const t=x*b+v*a
      p(g,mat,u+x*a-v*b,y+t*c-z*s,d+t*s+z*c,w,h,l,tint,0,roll,tilt+r,far)
    }
    const tear=random(Math.round(1000+u*13+y*7))
    for(let i=0;i<=depth/2;i++){
      const z=depth/2-i*2,end=len*.5+(i?tear()*2:-2)
      set(timber,m.fracture,(end-len*.5)*.5,-.54,z,len*.5+end+.58,.67,.47,0xab7957)
      set(splint,m.fracture,end+.19,-.5,z,1.79,.46,.36,0xe1ba7e,tear()*.34-.27)
    }
    for(let i=-1;i<=1;i++){
      const x=i*len*.41
      set(scantling,m.fracture,x,-1.11,0,.47,.53,depth+.88,0x835d49)
      set(cube,m.bronze,x,-.49,depth/2+.29,.38,.94,.15,brass)
    }
    const n=Math.ceil(len/1.28)
    for(let i=0;i<n;i++){
      // The sheathing breaks between rafters. Shorter courses expose
      // individual boards and their splintered ends at the eaves.
      const x=len*((i+.5)/n-.5),w=len/n
      const loss=.14+tear()*1.26+Math.max(0,3.7-(n-i))*.94
      const z=depth/2-loss,l=depth-loss
      set(cube,m.stone,x,0,-loss/2,w+.04,.54,l,0x617191)
      set(cube,m.edge,x,.28,-loss/2,w+.13,.18,l+.13,i%2?0x7387aa:0x637499,-.089)
      set(cube,m.plain,x+w*.5,.353,-loss/2,.094,.091,l,0x2c405e,0,104)
      set(timber,m.fracture,x,-.22,z+.44,.34,.52,1.33+tear()*1.67,0xc69966,.29*tear()-.16,140)
      set(spall,m.fracture,x,-.02,z,w,.64,.87,slate,tear()*.42-.17,135)
      for(let j=0;j<Math.min(5,l/1.18);j++){
        const loose=j===0&&tear()>.48
        set(k.slab,m.edge,x,.41+(loose?.16:0),z-.43-j*1.18+(i%2)*.21,w+.12,.182,1.16,
          j%2?0x657aaa:0x8c9bb5,loose?.31*tear():-.112,j<2?152:79)
      }
      if(i%3===0)set(cube,m.bronze,x,.52,-loss/2,.14,.116,l+.28,teal,0,138)
    }
  }
  // Under the fallen roof the two skewed decks bear on a crushed vault.
  // All of this stack is outboard of the real stair and the 891 combat floor.
  p(cube,m.stone,-22,3.6,4.27,9.13,7.23,8.6,slate,0,0,0,150)
  for(const u of [-25.87,-18.3])pier(p,u,0,8.66,4.1)
  vault(p,-22.07,0,8.66,8.33)
  lamp(p,-22.07,3.79,9.8)
  for(const [u,y,d,a,w,l] of [[-15.6,1.33,7.1,.24,11.7,9.8],[-16.6,4.74,6.14,-.27,14,8.57],[-18.6,9.42,5.1,-.35,12.8,8.78]]){
    p(course,m.fracture,u,y,d,w,1.64,l,stone,0,.08,a,143)
    for(let j=-3;j<=3;j++)p(spall,m.fracture,u+j*1.54,y+j*1.54*Math.tan(a),d+l*.48,2.02,1.43,1.1,rubble(),.22*rand(),0,a+.3*rand(),130)
    p(timber,m.fracture,u,y-1.07,d+l*.47,w+.87,.52,.57,0xa47257,0,0,a,130)
    for(let j=0;j<16;j++){
      const x=Math.min(-13.1-u,-w*.43+rand()*w*.86)
      p(spall,m.fracture,u+x,y+1.05+x*Math.tan(a),d+rand()*l-l*.43,2.24,1.56,1.89,rubble(),rand()*2,.26,rand(),115)
    }
  }
  for(const [u,y,d,a] of [[-18.38,7.49,10.29,.17],[-23.95,8.1,9.12,-.62],[-13.4,2.03,12.16,.39]]){
    p(rib,m.fracture,u,y,d,3.86,3.59,3.62,ash,0,0,a,131)
    p(bead,m.bronze,u,y,d+.21,3.86,3.59,3.62,brass,0,0,a,119)
  }
  // The upper wall landed in one piece. Course lines, mullions and
  // window sills share the same tilt as the long roof bearing down on it.
  const lean=-.57
  function fallen(g,mat,u,y,d,w,h,l,c,yaw=0,rx=0,rz=0,far=134){
    p(g,mat,-20.63+u*cos(lean)-y*sin(lean),10.38+u*sin(lean)+y*cos(lean),7.43+d,
      w,h,l,c,yaw,rx,lean+rz,far)
  }
  fallen(cube,m.stone,0,3.6,-.97,14.92,7.54,2.14,slate)
  for(const u of [-7.4,0,7.4])pier(fallen,u,0,.19,7.37)
  for(const u of [-5.19,-2.18,2.18])lancet(fallen,u,1.16,.24,.94,4.67)
  fallen(cube,m.trim,0,7.36,.28,15.57,.82,1.57,stone)
  fallen(cube,m.bronze,0,7.01,1,15.66,.15,.3,brass)
  fallen(rib,m.fracture,6.84,1.92,.48,2.92,3.36,2.55,ash,PI,0,-.29)
  roof(-16.78,18.27,3.81,19.57,11.32,lean,.31)
  roof(-24.51,26.2,-2.27,10.38,10.23,-.17,.31)
  p(timber,m.fracture,-19.97,15.19,10.36,16.27,.72,.58,0xb2825f,0,0,-.47,154)
  p(timber,m.fracture,-21.84,17.26,10.18,9.19,.7,.67,0x81513a,0,0,-1.27,142)
  p(rib,m.bronze,-16.33,13.77,10.36,4.85,5.64,1.94,teal,PI,0,-.06,154)
  p(bead,m.bronze,-16.33,13.77,10.46,4.85,5.64,1.94,gold,PI,0,-.06,145)
  p(k.star,m.bronze,-17.29,16.12,11.86,1.44,1.95,2.1,gold,0,0,.16,163)
  for(let i=0;i<43;i++){
    const u=-12-rand()*14,d=11.25+rand()*3.47
    p(spall,m.fracture,u,rand()*.49,d,1.08+rand()*1.85,.73+rand(),1.59,rubble(),rand()*3,.29,rand(),113)
  }
  // Windward corner of 491. The centre strip is the one-way leap, not
  // another traversable ramp. Keep all upright fragments to either side.
  const {from,to}=jump,ledge=front(put,from.x,from.h,from.z,PI/2)
  for(const [a,b,,c] of from.ruinCuts){
    const n=Math.ceil((c-b)/.56)
    for(let i=0;i<n;i++){
      const u=-b-(c-b)*(i+.5)/n
      ledge(course,m.fracture,u,-.34,a-.11,.82,.69,.89,rubble(),rand()*.33,rand()*.24-.12,.3*rand()-.15)
      ledge(spall,m.fracture,u,-.98-rand()*.43,a-.48,.88,1.61,1.23,rubble(),rand()*.21,.21,rand()*.26)
    }
  }
  for(const s of sides){
    const offset=s*3.23
    ledge(timber,m.fracture,offset,-2.53,3.42,4.32,.39,.41,0xbb865b,PI/2,0,1.15)
    ledge(course,m.fracture,offset,-3.85,3.78,1.03,1.14,.92,ash,.22,.45,.18)
    ledge(timber,m.fracture,offset,.027,2.42,1.12,.12,.22,0x926d55,s*.62,.04,.12*s)
    ledge(scantling,m.bronze,offset,.083,2.42,1.19,.04,.08,brass,s*.62,.04,.12*s)
    for(let i=0;i<16;i++)ledge(spall,m.fracture,s*(.86+rand()*2.37),.004,1.09+rand()*2.12,
      .14+rand()*.46,rand()*.151,.51,rubble(),rand()*2,rand()*.08,rand()*.1,38)
  }
  for(let i=0;i<8;i++){
    const h=i<3?.31+.46*rand():.87
    ledge(course,m.fracture,3.58,h/2-1.9,3.32-.95*i,.92,3.83+h,1.11,stone,.1,0,0,150)
    ledge(spall,m.fracture,3.56,h,.95*(3.5-i),.92,.51,1.23,ash,.07,.4*rand(),0)
  }
  ledge(cube,m.bronze,3.51,1.09,-1.29,.7,.16,5.1,brass)
  ledge(scantling,m.bronze,3.51,.81,2.29,.38,.13,2.22,brass,.13,.31,0)
  // Two truss halves survive on 495. Their split ends frame the turn into 967.
  const porch=front(put,to.x,to.h,to.z)
  for(const s of sides){
    const x=s<0?-.79:5.28
    for(const j of sides){
      if(j<0&&s<0)continue
      porch(k.plinth,m.trim,x,0,j*3.65,.36,.52,.38,ash)
      porch(k.abacus,m.bronze,x,5.1,j*3.56,.49,.42,.49,brass)
      porch(timber,m.fracture,x,4.69,j*2.68,2.44,.24,.27,0x96654c,PI/2,0,.78*j)
      porch(cube,m.bronze,x,2.16,j*3.56,.48,.15,.48,brass)
    }
    const y=s<0?6.72:6.87
    porch(cube,m.bronze,x-s*1.49,y-.03,0,3.92,.08,1.87,brass,0,0,-s*.58,138)
    for(let i=0;i<5;i++){
      const z=i*.53-.81,len=3.73-rand()*.85
      porch(timber,m.fracture,x-s*1.18,y-.04,z,len,.24,.44,0x698382,0,.07,-s*.58)
      porch(k.slab,m.edge,x-s*1.9,y+.97,z,1.11,.11,.56,0x778eb4,0,0,-s*.63)
    }
  }
  porch(timber,m.fracture,.46,5.54,-3.65,6.97,.48,.42,0x916746,0,0,0,135)
  porch(k.star,m.bronze,2.17,7.65,-.95,.81,.97,.88,gold,0,0,0,158)
  // Surviving buttresses. Narrow amber lancets distinguish occupied rooms
  // behind the break from the cold stone of the outside wall.
  function lancet(q,u,y,d,w=1.18,h=4.76){
    q(k.ogive,m.plain,u,y-.19,d,w+.27,h+.41,.23,0x151b34,0,0,0,131)
    q(k.slit,m.ruby,u,y,d+.14,w,h,.08,new T.Color(1.48,.67,.19),0,0,0,145)
    q(k.tracery,m.edge,u,y,d+.29,w*1.07,h,.14,ash,0,0,0,121)
    q(k.archivolt,m.trim,u,y-.12,d+.42,w+.22,h+.22,.47,stone,0,0,0,141)
    q(cube,m.edge,u,y-.16,d+.21,w*2.52,.22,1.13,ash,0,0,0,122)
  }
  // The second arch stops below the sloping flight from 912 to 90.
  for(const u of [0,7.6]){
    vault(p,u,4.48,.32,u?5.48:8.96)
    lancet(p,u,6.91,.53,u?.94:1.23,u?2.34:4.82)
    if(!u){
      p(cube,m.trim,u,14.66,-.17,7.6,2.82,.99,slate,0,0,0,142)
      p(cube,m.bronze,u,15.99,.57,7.62,.13,.39,brass)
    }
    for(const s of sides){
      p(k.clusteredPier,m.edge,u+3.56*s,4.47,-.04,.29,8.12,.29,ash)
      p(k.abacus,m.trim,u+3.56*s,8.29,.25,.5,.42,.6,stone)
      lamp(p,u+2.87*s,7.62,.86)
    }
  }
  // Clad the exposed ends of the half-storeys, with a single open
  // observation bay above the first flight.
  const end=front(put,30.4,13.44,-406.6,PI)
  for(const y of [0,8.96]){
    vault(end,0,y,.57,8.04)
    lancet(end,0,y+1.31,.45,1.17,4.61)
    pier(end,3.61,y,.36,3.83)
  }
  for(const [u,y] of [[15.2,13.44],[22.8,13.44],[15.2,22.4]]){
    vault(p,u,y,8.12,8.04)
    lancet(p,u,y+1.23,8.03,1.13,4.81)
  }
  // The back of the hall is the outside of the surviving rooms. Their
  // windows and ribs stay on the masonry when viewed from the torn roof.
  for(const e of layout.walls){
    const {cell:t,nx,nz}=e
    if(e.other||e.ruinWindow||e.starScar||t.id<870||t.id>=987||t.h<17||e.x<48||e.z<-446||nx>0||nz>0)continue
    const q=front(put,e.x,t.h,e.z,Math.atan2(nx,nz))
    vault(q,0,0,.52,8.04)
    for(const s of sides)q(k.clusteredPier,m.edge,s*3.58,0,.49,.34,4,.32,stone,0,0,0,138)
    if((t.u+t.v)%3)lancet(q,0,1.58,.51,1.06,4.23)
    else{
      q(k.pennon,m.plain,0,.93,.48,1.28,5.11,.81,0x243455,0,0,0,144)
      q(k.dialRim,m.bronze,0,4,.75,.98,.98,1.41,brass,0,0,0,135)
      q(k.star,m.bronze,0,4,.81,.79,1.28,1.11,gold,0,0,0,157)
    }
  }
  // A fractured strip of the upper choir still bears on the bridge head.
  for(const [u,n] of [[-26.4,7],[-25.2,6],[-24,3],[-22.8,4],[-21.6,2]])jagged(p,u,25.96,.3,n,1.49)
  // A clipped corner of the roof has come away with its supporting wall.
  p(cube,m.stone,22.8,6.37,3.82,22.81,12.84,7.57,slate,0,0,0,169)
  p(cube,m.stone,30.36,18.49,3.82,7.59,11.55,7.57,slate,0,0,0,169)
  for(const u of [15.2,22.8,30.4]){
    for(const y of [0,6.69]){
      vault(p,u,y,9.92,6.69)
      pier(p,u-3.8,y,9.92,3.15)
      if(y||u===30.4)lancet(p,u,y+.76,7.68,1.27,4.31)
      if(u!==15.2||!y)lamp(p,u-3.8,y+2.37,10.78)
    }
    p(cube,m.stone,u,13.07,9.71,7.63,.68,4.4,stone,0,0,0,142)
  }
  pier(p,34.19,0,9.92,13.26)
  p(cube,m.stone,30.36,29.72,.14,7.59,10.4,.72,slate,0,0,0,156)
  for(const y of [14.58,20.18])lancet(p,30.4,y,7.7,1.44,3.64)
  lancet(p,30.4,28.17,.68,1.64,4.68)
  pier(p,27.34,13.44,7.49,11.44)
  roof(30.35,25.53,4.89,7.12,8.77,.02,.38)
  // A broken springer leans out of the south gallery. Leave 967's actual
  // line of sight to the opposite merlon clear over this parapet.
  jagged(p,11.73,.16,11.42,12,2.78)
  jagged(p,12.73,7.29,10.82,10,2.21)
  jagged(p,11.83,13.44,10.1,7,1.78)
  p(rib,m.fracture,10.93,16.86,10.42,5.3,5.92,4.71,stone,PI,0,-.12,144)
  p(bead,m.bronze,10.93,16.86,10.54,5.3,5.92,4.71,brass,PI,0,-.12,134)
  p(timber,m.fracture,10.69,12.5,11.15,11.78,.58,.67,0xbb885b,0,0,1.06,151)
  p(timber,m.fracture,9.53,9.39,11.02,8.32,.46,.52,0xb49874,0,0,-.69,131)
  p(timber,m.fracture,8.21,5.27,11.14,9.71,.52,.69,0xab7e5f,0,0,1.41,139)
  p(course,m.fracture,9.23,3.11,11.12,6.88,1.18,3.73,stone,0,-.13,.54,154)
  p(rib,m.fracture,12.41,2.93,12.23,3.14,5.61,3.14,slate,PI,0,.15,138)
  p(bead,m.bronze,12.41,2.93,12.34,3.14,5.61,3.14,brass,PI,0,.15,134)
  p(course,m.fracture,12.46,7.51,9.86,4.34,5.38,3.77,stone,0,-.035,.12,148)
  p(course,m.fracture,13.76,11.24,9.52,3.65,4.58,3.2,slate,0,.074,-.24,138)
  p(scantling,m.fracture,10.26,9.2,11.4,7.82,.45,.58,0xba906f,0,0,.23,132)
  for(const [u,y,w] of [[11.4,3.52,2.28],[12.53,6.83,3.32],[12.53,12.62,2.23],[11.8,16.12,2.42]]){
    p(k.plinth,m.edge,u,y,10.65,w*.71,.73,w*.62,stone,0,0,.08,143)
    p(spall,m.fracture,u-.55,y+.69,10.93,w,1.38,w,rubble(),.15,0,.22,142)
  }
  for(let i=0;i<35;i++){
    const u=9.36+rand()*8,d=11.7+rand()*3
    p(spall,m.fracture,u,u<11.45?-1.68:rand()*.68,d,1.63,1.64,2.48,rubble(),rand()*4,.2,rand(),93)
  }
  // The facing of the old stair slid down the broken springer. The
  // column shaft, collar and fragments all lie on the same incline.
  const leanPier=.56
  p(k.clusteredPier,m.stone,5.48,-1.23,12.04,.97,15.58,.97,ash,0,0,-leanPier,161)
  for(const h of [1.2,1.86,7.36,12.97,14.66]){
    const u=5.48+h*sin(leanPier),y=-1.23+h*cos(leanPier)
    p(k.abacus,m.edge,u,y,12.04,1.38,.68,1.38,slate,0,0,-leanPier,149)
    p(cube,m.bronze,u,y,12.04,2.35,.13,2.24,brass,0,0,-leanPier,143)
  }
  for(let j=0;j<7;j++)for(let i=0;i<7-j;i++){
    const u=7.34+i*1.43+j*.75,y=.08+j*1.13
    p(spall,m.fracture,u,y+bed()*.27,12.77+bed()*.98,1.65+bed(),1.7,1.8,rubble(),bed()*3,.4,bed()-.55,129)
  }
  // Two returns around the live inner-wall door at 494. The room over
  // this arch is a launch platform, so keep its broken north corners open.
  const quay=front(put,38,17.92,-444.32,PI)
  for(const u of [-7.6,0]){
    vault(quay,u,0,.25)
    pier(quay,u+3.8,0,.25,4.41)
    lamp(quay,u+3.8,2.97,1.06)
  }
  pier(quay,-11.4,0,.25,4.39)
  quay(k.star,m.bronze,-7.6,7.68,.91,.71,.87,.93,gold)
  quay(cube,m.stone,0,4.32,-.48,7.58,8.94,.79,slate,0,0,0,164)
  lancet(quay,0,1.42,-.18,1.79,5.74)
  p(cube,m.stone,-30.4,22.17,-.33,7.57,8.96,.86,slate,0,0,0,152)
  vault(p,-30.4,17.92,.44)
  pier(p,-34.2,17.92,.49,4.45)
  lancet(p,-30.4,19.29,.67,1.56,4.71)
  // A weathered ridge leads the eye to the shear line. Keep the roof low
  // enough to see down to the rift from the inner wall.
  box(22.8,6.96,-448.4,7.61,6.16,7.61,m.stone,slate,0,144)
  box(22.8,10.23,-456,8.69,.61,38.46,m.trim,stone,0,133)
  box(22.8,11.18,-456,4.58,1.84,37.91,m.stone,slate,0,142)
  for(const s of sides){
    put(cube,m.edge,22.8+s*2.11,11.64,-456,4.96,.38,38.3,slate,0,0,-s*.53,152)
    for(let i=0;i<5;i++){
      const x=s*(.53+i*.93)
      box(22.8+x,13.08-Math.abs(x)*.58,-456,.146,.118,38.32,m.trim,stone,0,132)
    }
  }
  box(22.8,13.12,-456,.54,.62,38.71,m.trim,stone,0,174)
  for(let i=0;i<4;i++){
    const z=-445.35-i*7.6
    box(22.8,11.46,z,.47,.58,7.6,m.trim,slate,0,111)
    for(const s of sides)put(cube,m.bronze,22.8+s*2.11,11.87,z,5.08,.17,.16,brass,0,0,-s*.53,124)
  }
  // Inner wall 494 rests on a two-storey service arcade. The paving
  // ends at the outer face of 439 and clears the return stair to 449.
  box(38,-.126,-475,22.8,.17,60.8,m.stone,slate,0,159)
  put(plane,m.floor,38,-.031,-475,22.8,60.8,1,stone,0,-PI/2,0,165)
  const corner=front(put,45.6,0,-452.2,PI)
  function arcade(q,u,d,last){
    for(const y of [0,8.96]){
      pier(q,u-3.8,y,d,4.39)
      if(last)pier(q,u+3.8,y,d,4.39)
      vault(q,u,y,d)
      q(cube,m.stone,u,y+8.43,d-2.14,7.62,.9,4.52,stone,0,0,0,150)
      q(cube,m.trim,u,y+8.07,d+.14,7.62,.32,1.25,ash,0,0,0,139)
      if(y){
        for(const s of sides)lancet(q,u+s*1.28,y+1.33,d-3.84,.79,4.31)
        q(cube,m.edge,u,y+.57,d,7.6,1.2,.63,slate,0,0,0,120)
        q(cube,m.bronze,u,y+1.18,d,7.6,.11,.71,brass,0,0,0,119)
      }else{
        lamp(q,u,y+4.57,d-.64)
        q(cube,m.bronze,u,y+6.45,d-.64,.09,3.13,.1,iron)
        q(cube,m.trim,u,.16,d-2,7.6,.38,4.68,ash)
        q(cube,m.stone,u,.068,d+.62,7.6,.21,.67,stone)
      }
    }
  }
  for(let i=6;i<=11;i++)arcade(p,-i*7.6,-11.2,i===6)
  for(const u of [0,7.6])arcade(corner,u,4,u>0)
  // The chamfered end is visible from both the rift and the parapet.
  for(const y of [0,8.96]){
    pier(p,-41.8,y,2.61,4.3)
    pier(p,-34.2,y,2.61,4.3)
    vault(p,-38,y,2.61)
    lancet(p,-38,y+1.01,.42,1.36,5.4)
    p(cube,m.edge,-38,y+8.46,1.3,7.74,.92,3.58,stone,0,0,0,142)
  }
  for(let i=0;i<6;i++)box(31.42-i*.49,1.49-i*.28,-455.04,.54,.33,4.51,m.trim,stone,0,113)
  box(30.22,.07,-455.04,3.02,.15,4.61,m.stone,slate,0,115)
  for(const s of sides){
    put(timber,m.fracture,30.21,1.74,-455.04+s*2.14,3.21,.16,.17,0xb57e57,0,0,.53,113)
    for(const i of [0,2,4,5])box(31.42-i*.49,1.99-i*.28,-455.04+s*2.14,.15,1.06,.15,m.bronze,iron)
  }
  // Two hanging instruments keep their ties. The former third one and
  // the long ridge across the lost floors have fallen with the clerestory.
  for(const [x,z,r] of [[45.6,-395.2,1.42],[72.2,-399,4.25]]){
    put(ring,m.bronze,x,36.37,z,4.25,r,6.21,teal,0,PI/2,0,132)
    box(x,36.55,z,8.94,.36,.36,m.bronze,teal,0,142)
    box(x,36.42,z,.36,.44,r*2+.27,m.bronze,brass,0,112)
    box(x,35.71,z,.69,.64,10.32,m.stone,slate,0,175)
  }
  // The broken ends of the gallery face each other across the void.
  for(const [u,y,d,w,s] of [[-12.4,26.93,-22.73,5.92,1],[15.26,27.06,.31,7.65,-1]]){
    pier(p,u,26.8,d,4.79)
    p(rib,m.fracture,u,y+2,d,w,4.17,3.86,stone,s===1?0:PI,0,0,156)
    p(bead,m.bronze,u,y+2,d+.2,w,4.17,3.86,brass,s===1?0:PI,0,0,152)
    p(timber,m.fracture,u+s*2.97,32.96,d+.7,8.52,.53,.51,0x956748,0,0,.76*s,147)
    p(scantling,m.bronze,u+s*2.97,32.66,d+.96,8.58,.12,.22,brass,0,0,.76*s,139)
    p(k.star,m.bronze,u,31.13,d+1.18,.83,1.11,.99,gold,0,0,.12,149)
  }
  roof(-31,26.36,-4.68,8.39,12.33,-.1,.14)
  roof(15.64,35.58,-6.72,10.54,14.87,.19,.24)
  roof(-14.82,27.6,-20.7,19.54,11.8,.65,.19)
  roof(8.34,35.57,-37.83,12.51,14.23,.18,.17)
  // The observatory kiosk sits against the surviving 91 parapet.
  p(cube,m.stone,7.6,21.93,9.42,7.63,.91,3.81,stone,0,0,0,154)
  for(const s of sides){
    p(timber,m.fracture,7.6+s*2.75,20.28,9.42,4.32,.45,.38,0xa87656,PI/2,0,-.74,141)
    lamp(p,7.6+s*3.26,23.03,10.93)
  }
  for(const [u,y,d] of [[3.8,25.64,8.76],[18.98,22.51,9.14],[-26.4,24,1.09]]){
    p(cube,m.bronze,u,y,d,3.09,.18,.25,brass,0,0,0,143)
    p(k.pennon,m.plain,u,y-7.93,d,1.28,7.92,.68,0x253c68,0,0,0,156)
    p(k.dialRim,m.bronze,u,y-2.61,d+.19,.82,.82,1.1,brass,0,0,0,96)
    p(k.star,m.bronze,u,y-2.61,d+.28,.76,1.53,.81,gold,0,0,0,146)
    for(const s of sides)p(cube,m.bronze,u+s*1.23,y-3.42,d+.04,.063,6.86,.06,brass,0,0,0,126)
  }
  // Repeat the clock-door seal at the two turns beyond the cellar guard.
  // The descending stair retains its own red wine-drop lamps and handrail.
  const {clock}=layout.curtain
  for(const [x,z,a] of [[15.2,-452.2,0],[clock.edge.x,clock.edge.z,PI/2]]){
    const q=front(put,x,0,z,a)
    for(const s of sides){
      q(cube,m.bronze,2.91*s,2.42,.56,.14,.18,1.09,brass)
      lamp(q,2.91*s,2.97,1.03,true)
      q(cube,m.bronze,3.08*s,6.95,.6,1.24,.094,.61,brass)
      q(k.pennon,m.plain,3.08*s,3.72,.78,.48,3.21,.27,0x19345a)
      q(k.star,m.bronze,3.08*s,5.01,.86,.29,.61,.31,gold)
    }
    q(k.dialRim,m.bronze,0,7.24,.68,.81,.81,.89,brass)
    q(k.star,m.glow,0,7.24,.92,.48,.71,.24,ice)
  }
  for(const t of [layout.zones.get(37).cells[0],clock.trigger]){
    const x=t===clock.trigger?t.x+1.13:t.x
    put(disc,m.plain,x,.014,t.z,1.77,1.77,1,0x132944,0,-PI/2)
    for(const r of [1.21,1.71])put(ring,m.bronze,x,.023,t.z,r,r,.53,brass,0,-PI/2)
    put(k.star,m.bronze,x,.04,t.z,1.54,1.54,.19,gold,0,-PI/2)
    put(k.star,m.glow,x,.058,t.z,.58,.58,.12,ice,PI/4,-PI/2)
  }
}
