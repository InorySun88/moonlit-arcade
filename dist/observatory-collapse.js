import * as T from './vendor/three.js'
import {PI,tau,cos,sin,random,V} from './geometry.js'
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
  // The old vertical circulation is inside these balustrades. Keep the
  // whole wall socket closed to movement, including both returns of each stair.
  for(const e of ruins.exterior)if(e.starArcade){
    const q=front(put,e.x,e.h,e.z,Math.atan2(e.nx,e.nz))
    q(cube,m.trim,0,-.44,0,7.62,.61,.87,stone,0,0,0,153)
    for(let i=-3;i<=3;i++){
      const h=.86+rand()*.21
      q(bond,m.fracture,i*1.08,-.007,.23,1.18,.37+rand()*.44,.61,rubble(),.2*rand(),0,.22*rand()-.11,108)
      q(cube,m.edge,i*1.08,h/2,0,.094,h,.09,slate,0,0,0,72)
    }
    q(cube,m.bronze,0,.96,0,7.62,.112,.126,brass,0,0,0,113)
    q(cube,m.edge,0,.48,0,7.62,.064,.079,teal,0,0,0,63)
  }
  // The top storey has lost most of its front wall. Lower bays transfer
  // the surviving floors onto the two stone piers beside the stair.
  for(const [i,lo,hi] of [[0,-3,-2],[1,-3,0],[2,-3,0]]){
    const y=i*8.96
    for(let b=lo;b<=hi;b++){
      const u=7.6*b
      vault(p,u,y,.24)
      pier(p,u-3.8,y,.24,4.38)
      if((i-b)%2){
        p(cube,m.trim,u-3.8,y+2.44,.88,.4,.23,.8,iron)
        lamp(p,u-3.8,y+2.99,1.18)
      }
    }
    pier(p,hi*7.6+3.8,y,.24,4.38)
  }
  for(const [u,y,n] of [[-11.4,26.88,7],[-3.8,26.88,2],[3.8,26.88,4],[11.4,26.88,8],[-11.4,4.48,9],[3.8,22.4,3],[11.4,22.4,6],[19,22.4,9]]){
    jagged(p,u,y,y===26.88?.36:7.71,n)
  }
  for(const [u,y] of [[7.6,4.48],[7.6,13.44],[15.2,13.44]]){
    vault(p,u,y,7.74)
    pier(p,u-3.8,y,7.74,4.38)
    lamp(p,u-3.8,y+2.72,8.55)
  }
  pier(p,11.4,4.48,7.74,4.38)
  pier(p,19,13.44,7.74,4.38)
  // The forecourt edge follows the same cuts the player collides with.
  const fissure=random(85)
  for(const t of layout.zones.get(85).cells)if(t.ruinCuts){
    for(const [a,b,,c] of t.ruinCuts){
      let u=t.z+410.4+(b+c)/2,d=34.2-t.x-a
      p(cube,m.stone,u,-7.6,d+.89,c-b+.02,14.23,1.79,slate,0,0,0,154)
      for(let i=-2;i<=2;i++){
        const h=.19+.53*rand()
        p(spall,m.fracture,u+i*.53,h*.22-.18,d-.19,.83,h+.51,.77,rubble(),rand(),.2,rand()-.5,116)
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
    vault(p,u,-3.4,7.39,7.88)
    pier(p,u-3.8,-3.4,7.39,3.75)
    pier(p,u-3.8,-13.5,7.39,10.1)
  }
  pier(p,11.4,-3.4,7.39,3.75)
  pier(p,11.4,-13.5,7.39,10.1)
  for(let i=0;i<58;i++){
    const u=rand()*22-11,d=rand()*13+2
    p(spall,m.fracture,u,-14+rand(),d,2+rand()*2,2.1,2.45,rubble(),rand()*4,.36,rand(),98)
  }
  // A fractured corbel carries the court armillary. Its plinth is outside
  // the existing rail of 89. The playable aisle passes behind it.
  const sky=front(put,25.33,4.48,-411.96,-PI/2)
  for(const [r,h,y,mat,c] of [[3.84,.65,-.48,m.edge,slate],[3.92,.18,-.19,m.bronze,brass],[3.84,.16,-.094,m.stone,ash],
    [1.76,.23,.097,m.bronze,brass],[1.49,.34,.38,m.edge,slate],[1.52,.14,.6,m.bronze,gold],
    [.87,.61,.93,m.bronze,brass],[1.16,.22,1.31,m.bronze,gold],[.56,1.17,1.9,m.bronze,brass]]){
    sky(drum,mat,0,y,0,r,h,r,c,0,0,0,143)
  }
  sky(disc,m.plain,0,.018,0,3.74,3.74,1,0x203150,0,-PI/2)
  for(const r of [3.59,2.76])sky(ring,m.bronze,0,.032,0,r,r,.83,brass,0,PI/2)
  for(let i=0;i<16;i++){
    const a=i*PI/8
    sky(k.star,m.bronze,2.37*sin(a),.056,2.37*cos(a),.28,i%2?.54:.92,.43,gold,a,PI/2)
    sky(stud,m.bronze,1.487*sin(a),.39,1.487*cos(a),.165,.19,.14,gold,a)
  }
  const globe=new T.SphereGeometry(1,32,20),pos=globe.attributes.position,col=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const d=Math.max(0,.73*z+.43*y-.53*x)**4+.15*(1+y)+.043*cos(19*y+5*x)
    col.push(.058+1.4*d*d,.41+4.88*d,2.13+4.78*d)
  }
  globe.setAttribute('color',new T.Float32BufferAttribute(col,3))
  sky(globe,m.enamel,0,5.08,0,1.91,1.91,1.91,0xffffff,0,0,0,160)
  for(let i=0;i<5;i++)sky(ring,m.glow,0,5.08,0,1.885,1.885,.41,ice,i*PI/5,.046,0,61)
  for(const y of [-.98,0,.98]){
    const r=Math.sqrt(1.92**2-y*y)
    sky(ring,m.glow,0,5.08+y,0,r,r,.47,ice,0,PI/2,0,61)
  }
  for(let i=0;i<34;i++){
    const a=rand()*tau,b=rand()*2.2-1.1,r=.04+rand()*.096
    sky(k.star,m.glow,1.924*cos(b)*sin(a),5.08+1.924*sin(b),1.924*cos(b)*cos(a),r,r*1.41,r,ash,a,-b,0,49)
  }
  for(const [radius,yaw,pitch] of [[3.43,-.45,.04],[3.08,.96,-.26],[3.85,.33,1.91],[2.56,-1.14,1.16]]){
    sky(ring,m.bronze,0,5.08,0,radius,radius,4.31,gold,yaw,pitch,0,168)
    sky(ring,m.bronze,0,5.08,0,radius-.16,radius-.16,1.98,brass,yaw,pitch,0,124)
    for(let i=0;i<16;i++){
      const a=i*PI/8,x=radius*cos(a),y=radius*sin(a),z=y*sin(pitch),r=i%4?.109:.218
      sky(stud,m.bronze,x*cos(yaw)+z*sin(yaw),5.08+y*cos(pitch),z*cos(yaw)-x*sin(yaw),r,r,r*2.1,gold,yaw,pitch,a,80)
    }
  }
  sky(k.pinnacle,m.bronze,0,8.49,0,.24,.74,.24,brass,0,0,0,129)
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
    set(cube,m.stone,0,.02,0,len,.53,depth,0x64769a)
    for(let i=0;i<=depth/2;i++){
      const z=depth/2-i*2
      set(timber,m.fracture,.31,-.54,z,len+1.1+rand(),.67,.47,0xab7957)
      set(splint,m.fracture,len*.5+.76,-.5,z,1.79,.46,.36,0xe1ba7e,rand()*.34-.27)
    }
    for(let i=-1;i<=1;i++){
      const x=i*len*.41
      set(scantling,m.fracture,x,-1.11,0,.47,.53,depth+.88,0x835d49)
      set(cube,m.bronze,x,-.49,depth/2+.29,.38,.94,.15,brass)
    }
    const n=Math.ceil(len/1.28)
    for(let i=0;i<n;i++){
      const x=len*((i+.5)/n-.5),w=len/n,z=depth/2-.48*rand()
      set(cube,m.edge,x,.28,z-depth/2,w+.23,.21,depth, i%2?0x7387aa:0x637499,-.089)
      set(cube,m.plain,x+w*.5,.329,z-depth/2,.094,.091,depth,0x243454,0,104)
      for(let j=0;j<4;j++)if(i<n-2||rand()>.45)
        set(k.slab,m.edge,x,.41,depth/2-.67-j*1.18+(i%2)*.35,w+.14,.162,1.16,
          j%2?0x7b8eac:0x8c9bb5,-.112,i>n-3?123:64)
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
      const x=-w*.43+rand()*w*.86
      p(spall,m.fracture,u+x,y+1.05+x*Math.tan(a),d+rand()*l-l*.43,2.24,1.56,1.89,rubble(),rand()*2,.26,rand(),115)
    }
  }
  for(const [u,y,d,a] of [[-18.38,7.49,10.29,.17],[-23.95,8.1,9.12,-.62],[-13.4,2.03,12.16,.39]]){
    p(rib,m.fracture,u,y,d,3.86,3.59,3.62,ash,0,0,a,131)
    p(bead,m.bronze,u,y,d+.21,3.86,3.59,3.62,brass,0,0,a,119)
  }
  roof(-20.02,17.73,7.24,22.1,9.3,-.78,.41)
  roof(-22.8,23.84,4.57,10.34,7.92,-.38,.59)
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
  for(const u of [-22.8,-15.2]){
    for(const s of sides)lancet(p,u+s*1.51,28.13,.49,.96,4.64)
    pier(p,u-3.8,26.78,.66,7.63)
    p(cube,m.trim,u,34.61,.48,7.63,.64,1.39,stone,0,0,0,170)
    p(cube,m.bronze,u,34.29,.93,7.58,.12,.39,brass,0,0,0,151)
  }
  pier(p,-11.4,26.83,.69,7.74)
  jagged(p,-11.4,34.56,.59,1,1.64)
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
  for(const y of [17.92,26.88]){
    vault(p,-30.4,y,.44)
    pier(p,-34.2,y,.49,4.45)
    lancet(p,-30.4,y+1.37,.67,1.56,4.71)
  }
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
  // ends at the outer face of 439, above the ceiling of the real B2 stair.
  box(38,-.33,-475,22.8,.57,60.8,m.stone,slate,0,159)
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
  // The old swift orreries still hang on the queen posts. Only the
  // cladding above the front bays is gone. Carry each cable on its own ring.
  for(const [x,z,r] of [[41.8,-414.2,4.25],[45.6,-395.2,1.42],[72.2,-399,4.25]]){
    put(ring,m.bronze,x,36.37,z,4.25,r,6.21,teal,0,PI/2,0,132)
    box(x,36.55,z,8.94,.36,.36,m.bronze,teal,0,142)
    box(x,36.42,z,.36,.44,r*2+.27,m.bronze,brass,0,112)
    box(x,36.45,-409.25,.69,.64,30.41,m.stone,slate,0,175)
  }
  for(const u of [-12.19,15.2]){
    p(scantling,m.fracture,u,36.26,-22.8,.76,.96,47.8,0x956446,0,0,0,174)
    p(cube,m.bronze,u,35.68,-22.8,.52,.15,47.9,teal,0,0,0,162)
    for(const d of [-43.3,-36.6,-28.5,-19.5,-11.4,-4.2]){
      p(cube,m.bronze,u,36.19,d,.92,1.19,.46,brass,0,0,0,116)
      p(scantling,m.fracture,u,35.26,d,.92,1.43,.92,0x8f694e,0,0,0,118)
    }
  }
  for(const [u,y,d,w,s] of [[-11.28,28.02,.66,6.29,1],[15.26,27.06,.31,8.43,-1]]){
    pier(p,u,26.8,d,5.32)
    p(rib,m.fracture,u,y+2,d,w,4.17,3.86,stone,s===1?0:PI,0,0,156)
    p(bead,m.bronze,u,y+2,d+.2,w,4.17,3.86,brass,s===1?0:PI,0,0,152)
    p(timber,m.fracture,u+s*2.97,33.77,d+.7,8.52,.53,.51,0x956748,0,0,.76*s,147)
    p(scantling,m.bronze,u+s*2.97,33.47,d+.96,8.58,.12,.22,brass,0,0,.76*s,139)
    p(k.star,m.bronze,u,31.13,d+1.18,.83,1.11,.99,gold,0,0,.12,149)
  }
  // Broken roofline, with the eaves reaching farther out than the exposed ties.
  roof(-19.17,35.83,-5.46,15.37,14.5,-.057,.16)
  roof(-30.21,35.52,-4.68,8.49,12.33,-.1,.14)
  roof(15.64,36.28,-5.89,11.54,14.87,.106,.15)
  for(const [u,d,w] of [[-7.31,-18.87,8.88],[7.94,-22.11,7.74],[1.14,-35.28,8.51]]){
    roof(u,36.28,d,w,11.88,.041,.147)
    for(let j=-1;j<=1;j++)p(timber,m.fracture,u+j*2.71,34.75,d+7.14,.46,.63,6.67+rand()*3.27,
      0x996749,0,.23+rand()*.36,0,126)
  }
  // Star pennants, bench lights and outboard telescope platforms.
  for(const [u,y,d,w] of [[-7.6,26.88,1.65,7.68],[7.6,22.4,9.42,7.63],[-7.6,17.92,1.39,7.64]]){
    p(cube,m.stone,u,y-.47,d,w,.91,3.81,stone,0,0,0,154)
    p(cube,m.trim,u,y-.17,d+1.9,w+.19,.29,.42,ash,0,0,0,148)
    for(const s of sides){
      p(timber,m.fracture,u+s*2.75,y-2.12,d,4.32,.45,.38,0xa87656,PI/2,0,-.74,141)
      lamp(p,u+s*3.26,y+.63,d+1.51)
    }
  }
  for(const [u,y,d] of [[-11.4,29.41,1.85],[3.8,25.64,8.76],[18.98,22.51,9.14],[-3.8,17.71,1.15]]){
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
