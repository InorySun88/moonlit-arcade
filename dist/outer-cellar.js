import * as T from './vendor/three.js'
import {PI,tau,sin,cos,join,grid,tube,rings,clamp,fade} from './geometry.js'

const sides=[-1,1],quarter=PI/2
const salt=0xcad2d8,ash=0x8b8b95,slate=0x404454,iron=0x252532,ink=0x141222
const bronze=0x895135,brass=0xbf8a51,gold=0xf7c475,oak=0x74402d,walnut=0x492622
const sealed=0x822339,brick=0x713a39
const flame=new T.Color(4.27,1.21,.161),ruby=new T.Color(1.821,.054,.035),blood=new T.Color(.603,.017,.041)
const ice=new T.Color(.343,.892,1.483),blue=new T.Color(.071,.512,.796)

// Each rigid group shares one instance transform. Bake the carved pieces by
// finish so the individual rivets, chain links and stamps never need updating.
export function mechanisms({scene,moving,place}){
  const actors=[]
  function actor(name,x,y,z,yaw,control,range,seconds,motion){
    const buckets=new Map(),matrix=new T.Matrix4(),local=new T.Matrix4()
    const emit=(geometry,material,u,t,v,w,h,d,tint,range,turn=0,rx=0,rz=0)=>{
      let bucket=buckets.get(tint)
      if(!bucket)buckets.set(tint,bucket=new Map())
      if(!bucket.has(material))bucket.set(material,[])
      bucket.get(material).push(geometry.clone().scale(w,h,d).rotateZ(rz).rotateX(rx).rotateY(turn).translate(u,t,v))
    }
    actors.push(()=>{
      const meshes=[]
      for(const [tint,bucket] of buckets)for(const [material,components] of bucket)
        meshes.push(moving(scene,join(components),material,tint,name))
      buckets.clear()
      let time,shown
      return (dt,pos,stage)=>{
        const visible=!stage&&(!pos||(pos.x-x)**2+(pos.y-y)**2+(pos.z-z)**2<range*range)
        if(shown!==visible){
          for(const mesh of meshes)mesh.visible=visible
          shown=visible
        }
        const t=!dt||!visible||!control.open?+control.open:clamp(time+dt/seconds)
        if(time===t)return
        time=t
        motion(local.identity(),t)
        matrix.makeRotationY(yaw).setPosition(x,y,z).multiply(local)
        for(const mesh of meshes)place(mesh,matrix)
      }
    })
    return emit
  }
  function finish(){
    const actions=actors.map(bake=>bake())
    const animate=(dt,pos,stage)=>{for(const step of actions)step(dt,pos,stage)}
    animate(0)
    return animate
  }
  return {actor,finish}
}

// Casks lie along local +Z. The steel hoops have a flange and a row
// of studs. Individual staves taper between the two recessed end covers.
export function cooperage(parts){
  const {kit,m,cube,drum,cap,disc,front,layout,hoop,cage,chain,pillar,turret,gem}=parts
  const metal=m.bronze
  const caskWood=[],seams=[],rivets=[],bands=[]
  for(let j=0;j<16;j++){
    const theta=j*tau/16
    const stave=grid(1,5,(u,v)=>{
      const a=theta+tau/16*u,r=.813+.173*sin(v*PI)
      return [sin(a)*r,cos(a)*r,v*2.54-1.27,u,v]
    })
    caskWood.push(stave)
    seams.push(grid(1,4,(u,v)=>{
      const a=theta+.021*u,r=.824+.177*sin(v*PI)
      return [r*sin(a),r*cos(a),v*2.527-1.263]
    }))
    for(const s of sides)rivets.push(kit.slab.clone().scale(.066,.066,.078)
      .rotateZ(-theta).translate(.788*sin(theta),.788*cos(theta),s*1.298))
  }
  for(const s of sides){
    for(const [v,r] of [[.571,.961],[1.106,.882],[1.252,.828]])
      bands.push(new T.CylinderGeometry(r,r,.132,16,1,true).rotateX(quarter).translate(0,0,s*v))
    bands.push(new T.TorusGeometry(.823,.062,4,16).translate(0,0,s*1.268))
    caskWood.push(new T.CircleGeometry(.772,16).translate(0,0,s*1.228))
    for(let n=-2;n<=2;n++){
      const w=2*Math.sqrt(.777**2-(n*.272)**2)
      seams.push(cube.clone().scale(.021,w,.013).translate(n*.272,0,s*1.235))
    }
  }
  const planks=join(caskWood),lines=join(seams),hoops=join(bands),studs=join(rivets)
  const tap=tube([[0,-.22,1.27],[0,-.22,1.63],[0,-.246,1.726],[0,-.411,1.763]],.052,6,6)
  const engine=rings([[0,.819],[.082,.929],[.268,.926],[.359,.846],[.543,.821],[.792,.949],
    [.933,.986],[.971,.99],[1,.972]],12,10)
  const spiral=grid(64,1,(u,v)=>{
    const a=u*tau*5
    return [sin(a),u*.969+.031*v,cos(a)]
  })
  const channel=new T.Shape().moveTo(-.591,.004).lineTo(-.627,.382).lineTo(-.357,.517)
    .lineTo(.37,.53).lineTo(.64,.374).lineTo(.59,0).closePath()
  const duct=new T.ExtrudeGeometry(channel,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
  function cask(p,x,h,z,k=1,spigot=false,lean=0){
    p(planks,m.plain,x,h,z,k,k,k,0x996243,91,0,lean)
    p(lines,m.plain,x,h,z,k,k,k,ink,36,0,lean)
    p(hoops,metal,x,h,z,k,k,k,bronze,88,0,lean)
    p(studs,metal,x,h,z,k,k,k,gold,24,0,lean)
    if(lean)return
    for(const s of sides){
      p(kit.crownMark,metal,x,h+.162*k,z+1.249*s*k,.394*k,.287*k,.063*k,brass,49,s===1?0:PI)
      p(kit.star,metal,x,h-.149*k,z+1.258*s*k,.172*k,.227*k,.132*k,gold,37,s===1?0:PI)
    }
    if(spigot){
      p(drum,metal,x,h-.223*k,z+1.34*k,.118*k,.224*k,.118*k,gold,51,0,quarter)
      p(tap,metal,x,h,z,k,k,k,brass,36)
      p(cube,metal,x,h-.106*k,z+1.633*k,.273*k,.037*k,.067*k,gold,27)
      p(drum,metal,x,h-.179*k,z+1.634*k,.034*k,.18*k,.036*k,gold,27)
      p(gem,m.glow,x,h-.519*k,z+1.765*k,.073*k,.086*k,.073*k,ruby,29)
    }else{
      p(drum,m.plain,x,h-.201*k,z+1.279*k,.211*k,.061*k,.211*k,sealed,44,0,quarter)
      p(kit.sun,metal,x,h-.202*k,z+1.325*k,.149*k,.151*k,.288*k,gold,43)
      for(const s of sides)p(kit.pennon,m.plain,x+.129*s*k,h-.697*k,z+1.284*k,.074*k,.391*k,.222*k,sealed,31,0,0,s*.194)
    }
  }
  function rack(p,x,v,n,k=1){
    for(const s of sides){
      // The rack is open on both sides. Cross-braces expose the barrel
      // hoops from the aisle, with a strap over the end of each beam.
      const u=x+s*1.238*k
      for(const j of sides){
        p(cube,m.plain,u,(n+.18)*k,v+.933*j*k,.272*k,(2*n+.36)*k,.289*k,oak)
        for(let a=0;a<n;a++){
          p(cube,m.plain,u+s*j*.057*k,(a*2.088+1.282)*k,v,.095*k,.156*k,2.733*k,oak,68,0,j*.809)
          p(cube,metal,u,(a*2.088+.241)*k,v+j*.917*k,.321*k,.164*k,.368*k,brass,52)
        }
      }
      for(let a=0;a<n;a++)p(drum,metal,u+s*.121*k,(a*2.088+1.282)*k,v,.117*k,.086*k,.117*k,gold,51,0,0,quarter)
      p(kit.plinth,metal,x+s*1.236*k,0,v,.195*k,.266*k,1.109*k,brass,46)
    }
    for(let i=0;i<=n;i++){
      const h=(.241+2.088*i)*k
      for(const s of sides){
        p(cube,m.edge,x,h,v+.923*s*k,2.93*k,.217*k,.251*k,oak,94)
        p(kit.slab,metal,x+s*1.217*k,h,v+1.074*k,.196*k,.186*k,.083*k,brass,39)
      }
      if(i<n)cask(p,x,h+1.041*k,v,k,!i)
    }
    p.foot(x,v+.187*k,1.47*k,1.53*k,(n*2.099+.36)*k)
  }
  function hoist(p,x,h,z,k,tilt=0){
    // Two chain slings to the wheels directly above their cask bands.
    const drop=k*3.213
    cask(p,x,h,z,k,false,tilt)
    for(const s of sides){
      const v=z+s*1.032*k,t=h+drop
      p(drum,metal,x,t,v,.426*k,.298*k,.426*k,brass,94,0,quarter)
      p(drum,metal,x,t,v,.237*k,.373*k,.237*k,iron,94,0,quarter)
      for(const q of sides){
        const start=x+q*.3*k
        chain(p,start,t,v,drop-.784*k+s*k*sin(tilt),k)
        p(kit.binding,metal,start,h+.8*k-s*k*sin(tilt),v,.147*k,.213*k,.193*k,brass,61)
      }
      p(hoop,metal,x,h-s*k*sin(tilt),v,.935*k,.93*k,1.78*k,gold,82)
      p(kit.slab,metal,x,t+.468*k,v,.388*k,.594*k,.353*k,bronze,92)
    }
    p(drum,metal,x,h+drop,z,.107*k,2.82*k,.107*k,gold,86,0,quarter)
  }
  function gantry(p,x,z,k,tilt=0){
    const level=6.548*k+3.216
    for(const s of sides){
      const u=x+s*3.8
      pillar(p,u,z,.659,level)
      p(cube,m.edge,u-s*1.116,level-1.053,z,.361,3.254,.47,walnut,153,0,0,-s*.789)
      p(kit.flyer,metal,u,level-3.492,z+.322,3.52,3.294,.196,bronze,102,s===1?PI:0)
      p(kit.grilleSpike,metal,u,level+.36,z,2.664,3.459,2.664,brass,129)
      cage(p,u,2.914,z+.686,.847)
    }
    p(cube,m.edge,x,level,z,9.71,.678,1.133,oak,174)
    for(const v of [-1.037,1.037])p(cube,metal,x,level,z+v*k,.43,.428,1.514*k,brass,123)
    hoist(p,x,level-3.68*k,z,k,tilt)
  }
  // Full-body and tabletop presses share a worm thread, upright yoke,
  // guide weights, bronze strainer and an inclined wooden trough.
  function press(p,x,t,z,k,big=false){
    const w=1.673*k
    p(turret,m.stone,x,t+.216*k,z,w,.436*k,w,ash,186)
    p(turret,metal,x,t+.489*k,z,w*.889,.171*k,w*.889,bronze,135)
    p(engine,m.plain,x,t+.563*k,z,1.311*k,.746*k,1.311*k,0xb06c49,123)
    p(disc,m.tide,x,t+1.309*k,z,1.214*k,1.214*k,1,blood,92,0,-quarter)
    for(const v of [.64,1.226,1.394,1.777])p(drum,metal,x,t+v*k,z,(v>1.368?.958:1.326)*k,.104*k,
      (v>1.368?.958:1.326)*k,v===1.226?gold:brass,122)
    p(drum,m.plain,x,t+1.677*k,z,.911*k,.478*k,.911*k,oak,111)
    p(drum,metal,x,t+3.168*k,z,.263*k,2.721*k,.263*k,iron,144)
    p(spiral,metal,x,t+1.824*k,z,.319*k,2.672*k,.319*k,gold,139)
    for(const s of sides){
      const u=x+s*1.527*k
      p(cube,m.plain,u,t+1.984*k,z,.404*k,3.429*k,.498*k,0xad6144,212)
      p(cube,metal,u,t+1.933*k,z+.255*k,.097*k,3.273*k,.043*k,brass,111)
      for(const h of [.481,1.286,3.031,3.513]){
        p(kit.slab,metal,u,t+h*k,z,.537*k,.232*k,.638*k,bronze,108)
        p(drum,metal,u,t+h*k,z+.314*k,.061*k,.094*k,.061*k,gold,67,0,quarter)
      }
      p(cube,m.plain,x+s*.993*k,t+2.873*k,z,.224*k,1.433*k,.269*k,0x8c5235,87,0,0,s*.857)
      p(cube,metal,x+s*1.619*k,t+4.28*k,z,.323*k,.189*k,.274*k,brass,89)
      p(drum,metal,x+s*1.619*k,t+4.551*k,z,.086*k,.712*k,.086*k,gold,74)
      p(kit.urn,metal,x+s*1.619*k,t+4.801*k,z,.72*k,.85*k,.72*k,bronze,62)
      chain(p,x+s*1.858*k,t+3.328*k,z,1.746*k,k)
      p(kit.jewel,metal,x+s*1.858*k,t+1.46*k,z,.129*k,.272*k,.164*k,gold)
    }
    p(cube,m.edge,x,t+3.337*k,z,4.07*k,.422*k,.53*k,walnut,144)
    p(drum,metal,x,t+4.27*k,z,.094*k,3.341*k,.094*k,bronze,103,0,0,quarter)
    p(drum,metal,x,t+4.221*k,z,.426*k,.449*k,.426*k,brass,98)
    p(drum,metal,x,t+3.373*k,z+.341*k,.301*k,.119*k,.301*k,bronze,70,0,quarter)
    p(kit.star,metal,x,t+3.373*k,z+.403*k,.251*k,.245*k,.219*k,gold,73)
    if(big){
      for(let j=0;j<28;j++){
        const a=tau*j/28
        p(cube,m.plain,x+1.254*k*sin(a),t+.942*k,z+1.254*k*cos(a),.024*k,.626*k,.11*k,ink,89,a)
      }
      p(duct,metal,x,t+.661*k,z+1.331*k,.719*k,.739*k,1.17*k,bronze,96,0,.281)
      p(cube,m.tide,x,t+.959*k,z+1.44*k,.496*k,.084*k,1.125*k,blood,80,0,.281)
    }else p.foot(x,z,1.963*k,1.654*k,4.94*k)
  }
  function brazier(p,x,z,k){
    p(kit.plinth,m.edge,x,0,z,.766*k,.28*k,.766*k,slate,94)
    p(engine,metal,x,.24*k,z,.685*k,.869*k,.685*k,bronze,88)
    p(drum,metal,x,1.096*k,z,.744*k,.14*k,.744*k,brass,94)
    for(let j=0;j<11;j++){
      const a=2.395*j,h=1.127-.051*j,d=.167*Math.sqrt(j)
      p(cap,m.flame,x+k*sin(a)*d,(1.148+.44*h)*k,z+k*cos(a)*d,.154*k,h*k,.159*k,flame,82)
    }
    p.foot(x,z,.768*k,.768*k,1.799*k)
    p.light(x,1.68*k,z)
  }

  // Furnish the unused wall faces. A door, a cut stair or a shutter is
  // never a mounting surface, even if its neighbouring room is higher.
  function wallBays(id,predicate=()=>true){
    const bays=[]
    for(const e of layout.walls){
      if(e.seal)continue
      const t=e.cell.id===id?e.cell:e.other?.id===id?e.other:null
      if(!t||t.steps||Math.abs(e.h-t.h)>.01||!predicate(t,e))continue
      bays.push(front(e.x,t.h,e.z,e.angle+(e.cell===t?0:PI)))
    }
    return bays
  }
  const swirl=rings([[0,.623],[.19,.992],[.413,.798],[.697,.561],[.93,.232],[1,.024]],7,7,
    (a,y,r)=>[sin(a)*r+.391*sin(y*7.312),y,cos(a)*r])
  const {actor,finish}=mechanisms(parts)
  const kitHouse={...parts,actor,swirl,cask,hoist,press,gantry,brazier,rack,wallBays,engine}
  pressWing(kitHouse)
  wineRoad(kitHouse)
  eaglePostern(kitHouse)
  tastingHall(kitHouse)
  waxWorks(kitHouse)
  bloodWorks(kitHouse)
  northSluice(kitHouse)
  hearthAndCustoms(kitHouse)
  return finish()
}

// The descending branch starts as a loading yard. A covered rack, broken
// hoop stair, wax furnaces and screw presses lead down to the low tide.
function pressWing({kit,m,front,hall,pillar,vault,cube,drum,cap,hoop,disc,turret,engine,
  cage,chain,sign,steeple,pendant,wallBays,rack,press,cask,hoist,gantry,brazier}){
  const metal=m.bronze
  for(const [id,n,levels] of [[321,6,3],[323,5,2],[331,7,4],[338,2,2],[348,3,3],
    [351,3,2],[353,4,2],[354,2,2],[355,3,2],[366,6,3],[370,1,2],[380,1,1],[383,3,3]]){
    const slots=wallBays(id)
    for(let i=0;i<n&&i<slots.length;i++){
      const p=slots[Math.floor((i+.35)*slots.length/n)%slots.length]
      rack(p,0,1.684,levels,.749)
      if(i%2)cage(p,0,(.397+2.093*levels)*.748,1.686,.868)
    }
  }
  for(const [id,height,axis,stride] of [[321,7.674,0,3.8],[331,7.738,quarter,3.8],[351,12.128,quarter,7.6],[366,7.378,quarter,7.6]]){
    const p=hall(id,axis)
    for(const v of [-stride,stride]){
      for(const s of sides)pillar(p,3.8*s,v,.552,height)
      p(cube,m.edge,0,height,v,8.45,.468,.526,oak,111)
      p(kit.archivolt,metal,0,height-3.162,v+.183,3.8,3.19,.359,bronze,97)
      chain(p,0,height,v,1.25)
      cage(p,0,height-2.868,v,1.132)
    }
  }
  // Ribs spring from wall joints, above the barrel racks. In the lock
  // hall they stop before the two clipped corners.
  for(const [id,axis,half,spans] of [
    [326,quarter,11.4,[-11.4,11.4]],[338,0,11.4,[-3.8,3.8]],[339,0,15.2,[-7.6,7.6]],
    [348,0,11.4,[-11.4,11.4]],[353,0,11.4,[-3.8,3.8]],[361,quarter,11.4,[-7.6,0,7.6]],
    [364,0,7.6,[-11.4,-3.8,3.8,11.4]],[366,0,15.2,[-15.2,-7.6,7.6,15.2]],
    [370,0,7.6,[0]],[373,0,7.6,[-3.8,3.8]],[380,quarter,7.6,[-3.8,3.8]],
    [383,0,11.4,[-11.4,-3.8,3.8,11.4]],[404,0,11.4,[-7.6,0,7.6]]
  ]){
    const p=hall(id,axis)
    for(const v of spans)vault(p,0,5.19,v,half-.36,4.105,.65)
  }
  // One line of trestles, with a cask still held over the painted
  // floor marks, is the first sight after descending from the weir.
  const stage=hall(321,-quarter)
  for(const s of sides){
    pillar(stage,s*3.8,-11.4,.658,9.25)
    stage(kit.volute,metal,s*3.739,5.327,-10.872,1.577,1.894,.247,brass,76,s===1?PI:0)
    stage(cube,m.plain,s*3.8,8.798,0,.668,.576,28.936,oak,94)
    stage(cube,metal,s*2.701,.025,.374,.128,.037,36.758,brass,76)
    chain(stage,s*2.495,8.311,-11.4,4.536)
    cage(stage,s*2.495,2.491,-11.4,.886)
  }
  stage(cube,m.plain,0,8.367,-11.4,9.631,.639,1.013,oak,96)
  stage(cube,metal,0,8.036,-11.4,9.672,.12,1.029,bronze,87)
  hoist(stage,0,3.997,-11.4,1.221)
  for(const v of [-7.6,0,7.6]){
    stage(hoop,metal,0,.036,v,1.789,1.789,.496,brass,64,0,quarter)
    stage(kit.star,metal,0,.043,v,.698,1.521,.206,gold,63,0,-quarter)
  }
  // The diagonal racks were abandoned while a crane was still holding one.
  const bay=hall(323)
  for(const s of sides){
    const u=s*7.6
    for(const v of [-11.4,11.4]){
      pillar(bay,u,v,.883,15.25)
      steeple(bay,u,15.16,v,1.47,8.352)
    }
    bay(cube,m.edge,u,15.056,0,1.141,.618,25.394,oak,228)
    bay(cube,metal,u,14.717,0,1.164,.115,23.964,brass,184)
    for(const v of [-7.6,0,7.6]){
      bay(cube,m.edge,u,13.806,v,1.525,2.034,.74,walnut,121)
      hoist(bay,u,8.149,v,1.627,.257*s)
    }
    if(s===1)for(const v of [-11.4,11.4]){
      vault(bay,0,15.12,v,7.61,6.38)
      bay(cube,m.edge,0,15.049,v,16.191,.519,.911,oak,198)
    }
  }
  for(const [id,x,z,k] of [[322,0,3.8,1.1],[332,0,0,1.45],[344,0,0,1.34],
    [356,0,0,1.18],[359,0,3.8,.89]])gantry(hall(id),x,z,k)
  for(const [id,pitch] of [[325,0],[361,quarter]]){
    const p=id===325?front(383.8,-17.92,-87.4):hall(id,pitch)
    for(const s of sides){
      const x=s*(id===325?7.6:3.8)
      p(engine,m.stone,x,0,0,1.841,4.711,1.841,slate,236)
      p.foot(x,0,1.874,1.874,5.44)
      p(kit.ogive,m.glow,x,.688,1.666,.666,1.949,.102,flame,118)
      p(kit.archivolt,metal,x,.648,1.795,.723,2.151,.257,bronze,101)
      for(let i=-2;i<=2;i++)p(cube,metal,x+i*.21,1.458,1.803,.072,1.681,.095,iron,76)
      p.light(x,1.45,2.039)
      p(cap,m.edge,x,5.367,0,2.141,2.45,2.141,ash,165)
      p(drum,m.stone,x,7.251,0,.812,4.954,.812,slate,181)
      for(const y of [.19,3.17,4.48,8.719])p(drum,metal,x,y,0,y<5?1.907:1.04,.233,y<5?1.907:1.04,brass,113)
      if(id===325){
        p(drum,m.stone,x,13.471,0,.678,9.517,.678,slate,236)
        p(drum,metal,x,18.029,0,.822,.506,.822,bronze,187)
        for(const h of [8.801,12.733,16.191])p(hoop,metal,x,h,0,.884,.884,2.368,brass,143,0,quarter)
        brazier(p,x,7.6,1.348)
      }
    }
  }
  // Massive hollow press in the cut-out at the middle of the cellar.
  const pit=hall(329)
  pit(turret,m.stone,0,-5.312,0,3.373,9.812,3.373,slate,186)
  press(pit,0,-.658,0,1.978,true)
  for(const s of sides){
    for(const u of [-3.8,3.8]){
      pillar(pit,u,s*3.8,.684,14.795)
      chain(pit,u,13.816,s*5.154,6.443,1.624)
      cage(pit,u,5.268,s*5.154,1.42)
    }
    pit(cube,m.edge,0,13.642,s*3.8,41.689,.839,.852,oak,165)
    pit(kit.flyer,m.edge,s*3.8,6.49,3.852,10.016,6.803,.668,ash,129,s>0?0:PI)
    pit(kit.flyer,m.edge,s*3.8,6.49,-3.627,10.016,6.803,.668,ash,129,s>0?0:PI)
    for(const v of [-3.8,3.8])press(pit,s*19,0,v,1.542)
    for(const v of [-4.622,4.622]){
      pit(cube,metal,0,.034,v,37.988,.048,.176,gold,94)
      pit(cube,m.plain,v,.02,0,.22,.024,23.24,walnut,85)
    }
  }
  for(const s of sides){
    pit(cube,metal,0,5.827,s*.546,7.85,.117,.133,brass,89)
    pit(cube,metal,0,6.269,s*.542,7.866,.106,.171,brass,84)
    for(const x of [-2.894,2.894]){
      pit(kit.dialRim,metal,x,5.989,s*.573,.387,.387,.754,gold,71)
      pit(kit.star,m.glow,x,5.976,s*.647,.253,.292,.081,ruby,69)
    }
  }
  pit(drum,metal,0,10.906,0,.26,5.409,.26,bronze,107)
  pit(kit.ratchet,m.turn,0,11.245,0,5.616,5.616,3.935,brass,94)
  pit(drum,metal,0,11.245,0,1.889,.619,1.889,iron,77,0,quarter)
  pit(kit.dialRim,metal,0,11.245,.416,1.923,1.923,1.073,gold,92)
  sign(pit,0,11.23,.524,1.553)
  for(const s of sides){
    press(hall(326),s*11.4,0,3.8,1.202)
    press(hall(351),s*15.2,0,-3.8,1.379)
  }
  // The sluice between the press and the yard is at foot level. It
  // broadens into an iron chute under the two halves of a giant jaw.
  for(const [id,yaw,width,length] of [[324,quarter,.513,57],[328,0,.646,37.52],[350,0,.411,43.8],
    [357,quarter,.331,45.472],[359,0,.568,51.442],[367,quarter,.461,45.488],[386,quarter,.372,37.586]]){
    const p=hall(id,yaw)
    p(cube,m.tide,0,.019,0,width,.039,length,blood,132)
    for(const s of sides)p(cube,metal,s*(width+.093)*.5,.033,0,.091,.054,length,brass,97)
    for(let i=-2;i<=2;i++){
      p(cube,metal,0,.053,i*7.6,width+.228,.028,.051,gold,96)
      for(const s of sides)p(cube,metal,s*(width*.5-.046),.051,i*7.6,.057,.035,1.15,bronze,59)
    }
  }
  const jaws=hall(327)
  for(const s of sides){
    const u=3.8*s
    pillar(jaws,u,0,.849,9.617)
    jaws(cube,m.edge,0,s+8.723,0,10.617,.825,.962,oak,181,0,0,.073*s)
    if(s===1)for(let j=-4;j<=4;j++)jaws(kit.grilleSpike,metal,j*.719,7.58,0,1.42,1.726,1.422,gold,107,0,PI)
    jaws(kit.ratchet,metal,u,7.973,.654,3.808,3.808,2.269,brass,137)
    jaws(kit.dialRim,metal,u,7.973,.823,.924,.924,.507,bronze,71)
    jaws(kit.star,m.glow,u,7.973,.895,.59,.81,.753,ruby,73)
    steeple(jaws,u,9.599,0,1.137,5.773)
  }
  // Cellars, docks and timber frames along the return path.
  for(const [id,a] of [[333,quarter],[342,quarter],[346,quarter],[357,quarter],[386,quarter],[388,quarter]]){
    const p=hall(id,a)
    for(const v of [-7.6,7.6]){
      for(const s of sides){
        const u=s*(id===333?3.45:6.853)
        pillar(p,u,v,.418,6.618)
        p(cube,m.edge,u-s*1.931,4.789,v,.311,4.921,.292,oak,94,0,0,-s*.845)
      }
      p(cube,m.edge,0,6.415,v,id===333?8.84:14.86,.448,.368,oak,123)
      if(id===342||id===346){
        // Saddle the rings above the tie beam to clear the trailing camera.
        p(hoop,metal,0,7.94,v,3.38,3.42,5.564,brass,156)
        p(hoop,metal,0,7.94,v,3.106,3.134,5.691,bronze,133)
        for(const s of sides){
          p(cube,metal,s*2.856,6.415,v,1.012,.753,.547,iron,92)
          for(const j of sides){
            p(cube,metal,s*2.856+j*.336,6.415,v,.084,.812,.573,bronze,89)
            p(drum,metal,s*2.856,6.415,v+j*.319,.149,.117,.149,gold,88,0,quarter)
          }
        }
      }else{
        chain(p,0,6.33,v,1.472)
        cage(p,0,3.481,v,.956)
      }
    }
  }
  for(const [id,u,v,k] of [[334,3.8,0,1.42],[334,-3.8,0,1.42],[343,3.8,0,1.13],
    [347,-3.8,3.8,1.05],[347,3.8,-3.8,1.05],[358,0,3.8,1.23],[365,0,3.8,.91]])brazier(hall(id),u,v,k)
  for(const [id,x,z] of [[339,0,0],[347,3.8,3.8],[365,0,-3.8],[391,0,0]]){
    const p=hall(id)
    p(kit.altar,m.edge,x,0,z,1.939,1.147,1.547,ash,109)
    p.foot(x,z,1.508,id===391?1.506:1.21,id===391?2.1:4.49)
    const k=id===391?.78:3.624
    p(kit.cup,metal,x,1.279,z,k,k,k,gold,86)
    for(const s of sides){
      p(kit.urn,metal,x+s*.921,1.303,z+.293,.883,.913,.883,bronze)
      if(id!==391)pendant(p,x+s*.923,3.393,z,.813)
    }
    if(id===391)cask(p,x-.753,1.829,z-.441,.593)
    else{
      p(hoop,metal,x,2.988,z-.653,1.469,1.469,3.19,brass,74)
      p(disc,m.tide,x,3.69,z,.506,.506,1,blood,53,0,-quarter)
    }
  }
  // The press yard reads vertically from the distant south bridge. Three
  // masonry chimneys rise straight through the stone roof of the press.
  for(const [x,z,h] of [[418,-150,48],[453,-169,57],[459,-153,39]]){
    const p=front(x,-7.317,z)
    p(turret,m.stone,0,h*.5,0,3.74,h,3.74,brick,462)
    p(turret,m.edge,0,.376,0,4.363,.792,4.363,ash,375)
    for(let i=1;i<=5;i++){
      const level=i*h/5
      p(turret,m.edge,0,level,0,4.094,.644,4.094,ash,324)
      p(turret,metal,0,level-.48,0,3.891,.164,3.891,brass,179)
    }
    for(let i=0;i<8;i++){
      const a=i*PI/4
      p(kit.clusteredPier,m.stone,3.641*sin(a),0,3.641*cos(a),.414,h,.414,ash,321,a)
      p(kit.slit,m.glow,3.491*sin(a),h-6.473,3.491*cos(a),.441,4.718,.097,flame,389,a)
      p(kit.archivolt,m.edge,3.693*sin(a),h-6.473,3.693*cos(a),.441,4.718,.29,ash,144,a)
    }
    steeple(p,0,h,0,4.452,13.649,iron)
  }
}

// A second supply route runs beneath the main bridge. Its western descent
// is the salt store, its eastern descent follows the pipe under the vats.
// Both converge at a suspended load and lead to the same grate.
function wineRoad({kit,m,hall,front,actor,swirl,turret,cube,drum,disc,hoop,pillar,chain,vault,
  pendant,gem,cage,cask,hoist,rack,wallBays,layout}){
  const metal=m.bronze
  const crystal=new T.OctahedronGeometry(1)
  const link=new T.TorusGeometry(1,.137,5,9)
  const grate=new T.Shape().moveTo(-.77,0).lineTo(.77,0).lineTo(1,.263).lineTo(.79,.574)
    .lineTo(-.782,.574).lineTo(-1,.26).closePath()
  const strap=new T.ExtrudeGeometry(grate,{depth:.097,bevelEnabled:false})
  function grille(frame,p,v){
    // The hanging grille, chains and red wax seal all travel in the slots
    // of the two fixed piers. The portcullis retracts above its stone arch.
    frame(kit.spandrel,m.stone,0,.033,v+.173,3.382,8.368,1.228,ash,116)
    frame(kit.archivolt,m.edge,0,.033,v+.396,3.321,8.273,.646,salt,84)
    frame(kit.giltRib,metal,0,.033,v+.453,3.381,8.373,.147,brass,82)
    frame(kit.giltRib,metal,0,.037,v+.493,3.212,8.039,.127,gold,66)
    for(let j=-8;j<=8;j++){
      const u=.374*j,angle=Math.acos((1+Math.abs(u)/3.18)*.5)
      const h=3.92+4.151*sin(angle)/sin(PI/3)
      p(cube,metal,u,(h-.096)*.5,v,.084,h-.096,.16,j%4===0?brass:iron,111)
      p(kit.grilleSpike,metal,u,h-.69,v,1.046,1.429,1.066,gold,74)
      p(kit.grilleSpike,metal,u,.496,v,1.023,1.322,.984,brass,74,0,PI)
      for(const y of [.723,3.711]){
        p(kit.slab,metal,u,y,v+.067,.159,.187,.169,bronze,81)
        p(drum,metal,u,y,v+.169,.046,.037,.046,gold,42,0,quarter)
      }
    }
    for(const h of [.74,1.89,2.26,3.716,4.292,5.364]){
      const w=h>5.2?5.85:6.681
      p(cube,metal,0,h,v+.063,w,.087,.126,bronze,91)
    }
    for(const s of sides){
      pillar(frame,3.17*s,v+.507,.436,5.27)
      p(kit.volute,metal,1.522*s,3.951,v+.299,1.457,1.553,.247,brass,70,s===1?PI:0)
      p(kit.gunRail,metal,1.76*s,2.064,v+.198,1,1,.979,bronze,61,quarter)
      p(kit.giltRib,metal,s*1.491,.71,v+.17,1.416,4.656,.062,brass,82)
      for(let i=0;i<14;i++){
        const f=i/13
        p(link,metal,s*(.462+2.762*f),2.11+f*1.912-.394*sin(PI*f),v+.296,
          .12,.192,.164,brass,69,i%2?0:.979,0,-s*(.957-.431*f))
      }
      chain(frame,s*2.694,4.59,v+1.459,1.532)
      cage(frame,s*2.694,2.059,v+1.459,.733)
      frame(cube,metal,s*2.951,4.626,v+1.311,.181,.141,1.984,bronze,81)
    }
    p(strap,metal,0,1.808,v+.214,1.124,.956,1,brass,71)
    p(kit.dialRim,metal,0,2.093,v+.342,.761,.761,1.163,gold,91)
    p(drum,m.plain,0,2.093,v+.394,.678,.124,.678,sealed,90,0,quarter)
    p(kit.moon,metal,0,2.08,v+.487,.483,.469,.482,gold,90,0,0,.855)
    p(gem,m.glow,0,2.181,v+.522,.228,.301,.297,ruby,111)
    p(kit.crownMark,metal,0,5.476,v+.202,1.229,.823,.16,gold,86)
    pendant(p,0,5.486,v+.205,1.184)
  }
  const gate=layout.curtain.cellar
  const door=front(gate.x,gate.h,gate.z-3.8)
  const portcullis=actor('wine gate',gate.x,gate.h,gate.z-3.8,0,layout.curtain.hoist,105,1.68,
    (matrix,t)=>matrix.makeTranslation(0,7.48*fade(t,.07,1),0))
  grille(door,portcullis,0)
  Object.assign(layout.block(gate.x,gate.z-3.467,1.149,.343,2.771),
    {layer:gate.h,gate:layout.curtain.hoist})
  // Four bays south of the tasting hall. The open view behind the gate
  // now ends at the real weighing scales, across a continuous walking deck.
  for(let i=0;i<4;i++){
    const z=-3.8-i*7.6
    for(const s of sides){
      const x=s*3.195
      pillar(door,x,z,.366,4.648)
      door(kit.flyer,metal,x,2.62,z+.21,1.847,2.126,.26,bronze,81,s===1?PI:0)
      door(cube,metal,x,2.254,z+.49,.61,.234,.743,brass,73)
      cage(door,x,2.354,z+.548,.817,i%2?ruby:flame)
    }
    door(kit.archivolt,m.edge,0,4.313,z+.312,3.208,4.348,.665,salt,96)
    door(kit.giltRib,metal,0,4.314,z+.338,3.189,4.259,.038,gold,73)
    if(i%2){
      chain(door,0,8.482,z,1.347)
      pendant(door,0,7.228,z,1.52)
    }
  }
  door(cube,m.stone,0,8.796,0,7.613,.719,1.037,ash,99)
  door(kit.archivolt,m.edge,0,.034,-.889,3.327,8.267,.299,salt,84,PI)
  door(kit.giltRib,metal,0,.035,-.914,3.362,8.367,.096,brass,71,PI)
  for(const v of [7.6,15.2]){
    for(const s of sides){
      const u=s*3.273
      pillar(door,u,v,.437,4.573)
      door(kit.flyer,metal,u,2.819,v+.224,1.745,1.587,.238,bronze,88,s===1?PI:0)
      door(kit.abacus,metal,u,1.018,v+.452,.495,.306,.495,gold,74)
      cage(door,u,1.269,v+.497,.774)
      door.foot(u,v+.497,.484,.494,2.373)
    }
    vault(door,0,4.431,v,3.278,4.17,.782)
  }
  for(const s of sides){
    for(const v of [3.273,11.529,18.741]){
      const x=s*3.057
      door(drum,metal,x,5.99,v,.121,7.731,.121,bronze,68,0,quarter)
      door(hoop,metal,x,5.99,v,.147,.147,1.694,gold,64)
    }
  }
  // Down the gallery, a single red seep under the grating connects the
  // door to the customs hearth. Keep it lower than the stair nosings.
  for(const [id,w,d] of [[512,.339,30.361],[480,.339,22.762],[479,.461,22.454],[473,.394,26.94],[471,.354,37.901],
    [472,.411,37.957],[464,.52,37.675],[484,.27,22.349],[482,.35,43.59]]){
    const p=hall(id)
    const x=id===479?-3.8:id===471||id===472?-3.8:0
    p(cube,m.tide,x,.022,0,w,.027,d,blood,73)
    for(const s of sides)p(cube,metal,x+s*(w+.082)*.5,.017,0,.079,.031,d,bronze,76)
    for(let i=1;i<d;i+=.864)p(cube,metal,x,.049,i-d*.5,w+.169,.023,.11,iron,22)
  }
  const platform=hall(479)
  for(const s of sides){
    const x=7.6*s
    for(const v of [-3.8,3.8])pillar(platform,x,v,.742,13.56)
    platform(cube,m.edge,x,13.506,0,.986,.604,9.714,oak,107)
    hoist(platform,x,7.421,0,1.662,.174*s)
    chain(platform,x,13.358,3.259,9.212,1.307)
    cage(platform,x,2.479,3.259,1.161)
  }
  for(const z of [-3.8,3.8])platform(cube,m.edge,0,13.502,z,16.38,.802,.914,walnut,129)
  for(const id of [451,468,471,472,476]){
    const p=hall(id,id===471||id===472?0:quarter)
    const half=id===468?3.529:7.126
    for(const v of [-11.4,11.4]){
      for(const s of sides){
        const u=s*half
        pillar(p,u,v,.363,8.624)
        chain(p,u,7.611,v-.481,4.631,.852)
        cage(p,u,1.86,v-.481,.814)
      }
      p(cube,m.edge,0,8.495,v,2*half+.993,.611,.516,oak,98)
      if(id===451||id===471)hoist(p,0,4.779,v,1.019)
      else vault(p,0,8.479,v,half,4.154,.647)
    }
  }
  // The central basket hangs below a deep dry shaft. All four sides are
  // approachable. It is the crossing point of the cold and the warm lines.
  const pit=hall(450)
  for(const u of [-7.6,7.6])for(const v of [-7.6,7.6]){
    pillar(pit,u,v,1.154,28.54)
    pit(kit.abacus,m.edge,u,13.86,v,1.714,.491,1.714,salt,162)
    pit(kit.abacus,metal,u,17.74,v,1.452,.317,1.452,brass,102)
    cage(pit,u,2.43,v+.876,1.17)
  }
  for(const s of sides){
    for(const h of [12.069,24.129]){
      pit(cube,m.edge,0,h,7.6*s,16.564,.745,1.039,oak,164)
      pit(cube,m.edge,7.6*s,h,0,.964,.738,16.368,oak,164)
    }
    // The trigger and the moving counterweight keep the middle of the dial.
    for(const j of sides){
      pit(cube,metal,7.6*s,.027,6.114*j,.064,.011,12.228,brass,55)
      pit(cube,metal,6.114*j,.029,7.6*s,12.228,.011,.064,brass,55)
    }
    for(const turn of [0,quarter]){
      const q=hall(450,turn)
      q(hoop,metal,0,.035,s*7.6,1.552,1.552,.674,brass,59,0,quarter)
      q(kit.garnet,metal,0,.053,s*7.6+.936,.614,1.872,.096,gold,63,0,-quarter)
      q(kit.garnet,metal,0,.086,s*7.6+.772,.452,1.598,.057,sealed,57,0,-quarter)
    }
    vault(pit,0,11.756,s*7.6,7.6,11.713,1.064)
    const side=hall(450,quarter)
    vault(side,0,11.754,s*7.6,7.6,11.713,1.041)
    for(const v of [-2.1,2.1]){
      if(s===1)pit(drum,metal,0,24.57,v,.283,15.817,.283,bronze,167,0,0,quarter)
      pit(kit.windlass,metal,s*1.896,24.539,v,2.756,2.756,2.74,brass,94)
      chain(pit,s*1.621,23.437,v,7.46,1.982)
    }
  }
  // A detachable weight drops into the shaft beside the handle. The
  // suspended oak cask rises on two slings, under the fixed pulley block.
  const {hoist:winch}=layout.curtain,{x,h,z}=winch.trigger
  const weight=actor('balance weight',x+3.8,h+3.241,z-3.8,-PI/4,winch,87,1.823,
    (matrix,t)=>matrix.makeTranslation(0,-4.74*fade(t,.201,.859)**2,0))
  weight(turret,metal,0,0,0,.594,1.191,.594,bronze)
  for(const t of [-.562,-.399,.399,.562])weight(turret,metal,0,t,0,.618,.075,.618,gold)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    weight(kit.grilleSpike,metal,.387*sin(a),-.594,.387*cos(a),1.133,.924,1.122,brass,71,a,PI)
    weight(kit.star,m.glow,.557*sin(a),0,.557*cos(a),.175,.264,.116,ruby,69,a)
  }
  weight(drum,metal,0,.758,0,.173,.382,.173,brass)
  weight(link,metal,0,1.052,0,.29,.287,.274,gold)
  const slings=hall(450,-PI/4)
  const load=actor('cask sling',x+3.8,h+7.512,z-3.8,-PI/4,winch,92,1.823,
    (matrix,t)=>matrix.makeTranslation(0,4.11*fade(t,.26,1),0))
  cask(load,0,0,0,2.797)
  for(const s of sides){
    const v=s*2.873
    load(hoop,metal,0,0,v,2.617,2.617,4.923,gold)
    for(const d of sides){
      chain(load,d*1.62,7.19,v,5.134,1.678)
      load(kit.binding,metal,d*1.62,1.91,v,.271,.362,.284,brass)
    }
    slings(drum,metal,0,15.727,v,.497,5.291,.497,brass,111,0,0,quarter)
    for(const d of sides)slings(drum,metal,d*1.62,15.727,v,.902,.426,.902,bronze,123,0,0,quarter)
  }
  load(kit.dialRim,metal,0,0,3.474,1.964,1.964,1.811,gold)
  load(drum,m.plain,0,0,3.725,1.683,.134,1.683,sealed,73,0,quarter)
  load(kit.moon,metal,0,-.07,3.894,1.381,1.405,.792,gold,73,0,0,.864)
  load(kit.garnet,m.glow,0,-.32,3.968,.242,.779,.234,ruby)
  const ratchet=front(x+3.8,h,z-3.8,-PI/4)
  ratchet(disc,m.plain,0,.039,0,.722,.722,1,ink,67,0,-quarter)
  for(const r of [.714,.882])ratchet(hoop,metal,0,.06,0,r,r,2.82,gold,86,0,quarter)
  for(const s of sides){
    pillar(ratchet,s*.84,0,.188,4.276)
    ratchet(kit.pinnacle,metal,s*.844,4.231,0,.187,.601,.188,brass)
  }
  ratchet(cube,metal,0,4.186,0,2.066,.167,.176,bronze)
  ratchet(kit.ratchet,metal,0,4.352,.092,1.101,1.101,.99,brass)
  ratchet(kit.star,m.glow,0,4.352,.177,.239,.259,.169,ruby)
  ratchet.foot(0,0,.807,.807,4.34)
  const handle=front(x+3.18,h,z-2.173,-PI/3)
  handle(kit.plinth,m.edge,0,0,0,.477,.281,.463,salt)
  handle(kit.clusteredPier,metal,0,.181,0,.267,1.011,.263,brass)
  handle(drum,metal,0,1.192,0,.477,.293,.477,bronze,76,0,quarter)
  handle(kit.dialRim,metal,0,1.188,.179,.398,.398,.817,gold)
  handle.foot(.23,.269,.659,.6,2.26)
  const latch=actor('release lever',x+2.988,h+1.192,z-2.062,-PI/3,winch,69,.644,
    (matrix,t)=>matrix.makeRotationZ(-1.686*fade(t,0,.847)))
  latch(drum,metal,0,.413,0,.057,.939,.058,gold)
  latch(drum,metal,0,.804,.211,.101,.529,.101,brass,65,0,quarter)
  latch(kit.star,m.glow,0,0,.131,.258,.274,.24,ruby)
  for(const r of [1.477,1.618])front(x,h,z)(hoop,m.glow,0,.062,0,r,r,.416,flame,72,0,-quarter)
  for(const v of [-2.926,2.926])slings(cube,m.edge,0,16.653,v,15.978,.517,.627,walnut,154)
  for(const r of [3.8,4.091,4.632])pit(hoop,metal,0,.038,0,r,r,.682,gold,85,0,quarter)
  for(let i=0;i<16;i++){
    const a=tau*i/16
    pit(kit.star,m.glow,4.327*sin(a),.043,4.327*cos(a),.131,.224,.173,i<8?ice:ruby,92,a,-quarter)
  }
  // A narrow iron flue and a hand-riveted grate under a battered mantel.
  const hearth=front(23.1,-53.76,-353.4)
  hearth(cube,m.stone,0,3.989,1.114,6.556,7.953,1.412,slate,95)
  hearth(kit.ogive,m.plain,0,0,1.948,2.614,5.512,.062,ink,93)
  hearth(kit.archivolt,m.edge,0,0,2.258,2.489,5.378,.458,ash,93)
  hearth(kit.giltRib,metal,0,0,2.343,2.463,5.476,.141,brass,84)
  hearth(cube,m.trim,0,5.983,1.816,7.115,.601,1.496,salt,85)
  hearth.foot(0,1.419,3.334,1.139,7.83)
  for(const s of sides)cage(hearth,s*2.31,6.313,1.826,1.118)
  for(let i=-8;i<=8;i++){
    const x=i*.237,h=1.282+.841*cos(i*1.322)
    hearth(swirl,m.flame,x,.118,2.187,.266,h,.312,i%3?0xe25221:flame,79,i*1.476)
    hearth(cube,metal,x,.672,2.536,.054,1.271,.048,iron,77)
  }
  hearth.light(0,1.13,2.637)
  for(const t of [.23,.988])hearth(cube,metal,0,t,2.527,4.751,.116,.207,bronze,77)
  // Walk down from the west through salt crystals. From the eastern vat
  // stairs, the same warm line is a copper pipe with inspection glasses.
  function ribs(id,cold){
    const room=layout.zones.get(id),turn=room.d>room.w
    const p=hall(id,turn?quarter:0),n=turn?room.d:room.w,w=3.8*Math.min(room.d,room.w)-.516
    for(let i=1;i<n;i++){
      const z=(i-n*.5)*7.6
      p(kit.archivolt,m.edge,0,5.533,z+.342,w,3.507,.684,cold?ash:brick,49)
      for(const s of sides){
        p(kit.giltRib,metal,0,5.531,z+s*.364,w,3.495,.063,brass,43)
        p(kit.volute,m.edge,s*(w-.049),4.769,z+.336,1.166,1.667,.641,cold?salt:brass,42,s>0?PI:0)
      }
      p(kit.abacus,metal,0,8.43,z,.535,.366,.511,brass,49)
      pendant(p,0,8.492,z,cold?.973:1.16)
    }
  }
  for(const id of [464,478])ribs(id,false)
  // The two ice troughs have their inlets at different heights. Carry
  // their common feed around the northeast bend, above both rims.
  const iceFeed=hall(465)
  const siphon=tube([[1.851,2.666,-6.131],[1.851,3.814,-6.131],[2.023,4.22,-6.131],
    [2.698,4.375,-6.131],[7.6,4.375,-6.131],[12.891,4.375,-6.131],
    [13.511,4.375,-5.921],[13.531,4.375,-5.027],[13.531,4.17,-4.279],
    [13.531,3.429,-4.279],[13.531,1.886,-4.279]],.156,10,48)
  iceFeed(siphon,metal,0,0,0,1,1,1,bronze,57)
  for(const x of [3.8,7.6,11.4]){
    iceFeed(drum,metal,x,4.375,-6.131,.239,.198,.239,gold,55,0,0,quarter)
    iceFeed(cube,metal,x,4.376,-6.583,.146,.129,1.036,brass,53)
    iceFeed(gem,m.glow,x,4.17,-6.131,.165,.441,.162,ice,48)
  }
  for(const [x,y,z] of [[1.851,2.734,-6.131],[13.531,1.963,-4.279]]){
    iceFeed(drum,metal,x,y,z,.212,.169,.212,brass,51)
    iceFeed(drum,metal,x,y+.504,z,.193,.115,.193,gold,49)
  }
  for(const id of [439,440,441,442,443,444,445,446,447,448,461,462,463,465,486]){
    const bays=wallBays(id)
    if(id!==486)ribs(id,id!==462&&id!==463)
    for(const [j,p] of bays.entries()){
      if(j%3)continue
      const k=id===447||id===444?1.287:.867
      for(let i=0;i<7;i++){
        const u=(i-3)*.46,h=(.937+.763*sin(i*6.07+id)+.119*i)*k
        p(crystal,i%3?m.edge:m.glow,u,h*.479,1.299,.28,h*.631,.294,i%3?salt:blue,54,0,.132,.088*(i-3))
        p(crystal,m.edge,u,8.922,1.021,.211,h*.93,.241,ash,45,0,.034,-.139*i)
      }
      p.foot(0,1.213,2.181,.661,3.346)
      p(kit.abacus,m.edge,0,0,1.221,2.101,.153,.618,slate,52)
      if(!j){
        for(const s of sides){
          p(kit.clusteredPier,m.stone,s*.609,.139,1.118,.145,1.643,.145,salt,52)
          p(drum,metal,s*.609,1.636,1.118,.217,.223,.217,brass,48)
        }
        p(kit.abacus,metal,0,1.741,1.144,.861,.314,.681,bronze,59)
        cage(p,0,2.053,1.192,.781)
      }
    }
  }
  for(const id of [452,453,454,455,456,457,458,459,460,466,467,469,470,474,475,477,481,482,483,484,485]){
    if(id<=477)ribs(id,false)
    const bays=wallBays(id)
    for(const [j,p] of bays.entries()){
      if((j+id)%2)continue
      p(drum,metal,0,4.27,1.018,.366,8.757,.366,bronze,68)
      for(const h of [.32,2.267,5.448,8.19])p(kit.ferrule,metal,0,h,1.018,.549,.245,.549,brass,42)
      p(cube,m.edge,0,4.232,1.023,.896,1.479,.929,bronze,81)
      for(const y of [3.557,4.89]){
        p(cube,metal,0,y,1.041,1.062,.102,1.096,brass,54)
        for(const s of sides)p(cube,metal,s*.375,y,1.583,.103,.123,.103,gold,39)
      }
      p(kit.dialRim,metal,0,4.137,1.557,.433,.464,.796,gold,65)
      p(disc,m.glow,0,4.137,1.513,.406,.408,1,ruby,65)
      p(cube,metal,0,4.164,1.634,.055,.674,.041,bronze,43,0,0,(j%7-.39)*.431)
      p.foot(0,1.0,.574,.617,8.69)
    }
  }
  for(const [id,count] of [[464,3],[470,2],[474,1],[481,2],[482,2],[483,1],[486,1]]){
    const bays=wallBays(id)
    for(let j=1;j<bays.length&&j<2*count;j+=2)rack(bays[j],0,1.679,2,.795)
  }
}
// Repeated heraldry belongs to the customs house, the hidden door and its
// ticket counter. The separate pinions are Sculta pieces, not a wall decal.
function eagleMark(parts,p,x,y,z,k,spread=false){
  const {kit,m,gem,drum}=parts,metal=m.bronze
  for(const s of sides){
    for(let i=0;i<(spread?4:5);i++){
      const u=x+s*.19*k,t=y+(.491-.147*i)*k,v=z-i*.031*k
      const w=((spread?1.302:1.113)-i*.105)*k,h=((spread?.982:1.168)-.056*i)*k,a=-s*(.019+i*.208)
      p(s>0?kit.pinion:kit.leftPinion,metal,u,t,v,w,h,.269*k,gold,91,0,0,a)
      p(s>0?kit.pinionFace:kit.leftPinionFace,metal,u,t,v+.027,w,h,.269*k,spread?iron:bronze,69,0,0,a)
      p(s>0?kit.rachis:kit.leftRachis,metal,u,t,v+.059,w,h,.281*k,brass,54,0,0,a)
    }
    p(kit.thorn,metal,x+s*.016*k,y-.736*k,z+.143*k,.482*k,.791*k,.066*k,brass,69,s===1?0:PI)
  }
  p(kit.escutcheon,metal,x,y-.58*k,z+.29*k,.459*k,1.341*k,.11*k,gold,99)
  p(kit.escutcheon,m.plain,x,y-.497*k,z+.308*k,.396*k,1.21*k,.081*k,sealed,99)
  p(kit.ravenBill,metal,x,y+.469*k,z+.31*k,.461*k,.623*k,.354*k,brass,91,-.62)
  p(kit.crownMark,metal,x,y+1.079*k,z+.339*k,.479*k,.361*k,.071*k,gold,95)
  p(drum,metal,x,y+.104*k,z+.326*k,.252*k,.157*k,.252*k,gold,84,0,quarter)
  p(gem,m.glow,x,y+.102*k,z+.416*k,.261*k,.242*k,.24*k,ruby,79)
}

// The west face is cut into the bridge abutment. With the two pocket
// leaves retracted, a 3.86 m clear opening reveals the level north road.
function eaglePostern(parts){
  const {actor,front,m,cube,kit,drum,hoop,disc,cage,layout,pillar}=parts
  const {postern}=layout.curtain,{x,h,z}=postern.trigger
  const p=front(x-3.8,h,z,quarter),metal=m.bronze
  for(const s of sides){
    p(cube,m.stone,s*2.898,1.625,-.187,1.821,3.256,1.151,slate,99)
    p(cube,m.edge,s*2.912,.242,.274,1.846,.499,.598,ash,69)
    p(cube,m.edge,s*2.934,2.994,.224,1.773,.404,.72,salt,74)
    p.foot(s*2.865,.097,.935,.638,3.208)
    pillar(p,2.313*s,.321,.343,3.213)
    p(cube,metal,2.021*s,1.568,.488,.113,3.164,.138,brass,89)
    p(kit.volute,metal,3.042*s,3.175,.524,.766,1.664,.139,gold,76,s>0?PI:0)
    p(cube,m.edge,s*3.124,1.176,.631,.691,.287,.939,ash,58)
    cage(p,s*3.124,1.266,.826,.848)
    p.foot(s*3.115,.862,.372,.368,2.471)
    // Door edges travel behind the cheeks. The lower track is flush
    // with the deck. The lock is split into two matched brass escutcheons.
    const leaf=actor(s<0?'south leaf':'north leaf',x-3.8,h,z,quarter,postern,64,1.263,
      (matrix,t)=>matrix.makeTranslation(s*2.018*fade(t,.064,.989),0,0))
    leaf(cube,m.plain,.985*s,1.59,-.107,1.971,3.183,.293,iron)
    for(let i=0;i<5;i++){
      const u=s*(.221+i*.382)
      leaf(cube,m.edge,u,1.602,.079,.369,3.099,.121,ash)
      leaf(cube,metal,u,.59,.168,.027,.756,.063,bronze)
      for(const t of [.258,2.897])leaf(drum,metal,u,t,.193,.059,.07,.059,gold,58,0,quarter)
    }
    for(const t of [.245,.923,2.211,2.91])leaf(cube,metal,s*.983,t,.137,1.958,.144,.118,bronze)
    for(const n of [.056,1.846])leaf(cube,metal,s*n,1.614,.173,.087,3.133,.086,brass)
    leaf(kit.escutcheon,metal,s*.637,.976,.221,.545,1.321,.117,gold)
    leaf(kit.escutcheon,m.plain,s*.637,1.013,.233,.502,1.27,.077,sealed)
    leaf(kit.moon,metal,s*.637,1.75,.289,.362,.362,.052,gold,74,0,0,.862)
    leaf(kit.garnet,m.glow,s*.64,1.702,.343,.063,.212,.082,ruby)
    leaf(hoop,metal,.353*s,1.252,.294,.144,.162,.924,gold)
    leaf(drum,metal,.353*s,1.423,.292,.083,.201,.083,brass,69,0,quarter)
    for(let j=0;j<4;j++){
      const u=s*(.699+.123*j)
      leaf(s>0?kit.pinion:kit.leftPinion,metal,u,1.714-.187*j,.245,.653-.052*j,.926,.184,brass,76,0,0,-s*(.146+.19*j))
    }
  }
  p(cube,m.stone,0,6.413,-.188,7.656,6.323,1.151,slate,123)
  p(cube,m.edge,0,3.337,.142,7.614,.379,1.053,salt,85)
  p(cube,metal,0,3.187,.534,4.278,.13,.311,gold,91)
  p(kit.ogive,m.plain,0,3.514,.441,2.648,5.068,.138,ink,112)
  p(kit.archivolt,m.edge,0,3.398,.637,2.792,5.312,.333,ash,119)
  p(kit.giltRib,metal,0,3.398,.673,2.799,5.427,.11,brass,96)
  p(hoop,metal,0,5.624,.684,1.636,1.693,1.324,brass,92)
  p(disc,m.ruby,0,5.624,.597,1.558,1.586,1,0xd9c39d,97)
  eagleMark(parts,p,0,5.328,.81,1.372)
  p(cube,metal,0,.037,.161,4.153,.063,.511,brass,84)
  for(const d of [.71,1.011])p(cube,metal,0,.029,d,4.463,.051,.061,gold,76)
  for(const r of [1.304,1.521])p(hoop,m.glow,0,.041,3.8,r,r,.281,flame,63,0,quarter)
  // One continuous 7.6 m road under the eagle bridge beyond the doorway.
  // Its pavement is horizontally flush with the real Avenue threshold.
  p(cube,m.stone,0,-.231,-3.826,24.718,.461,7.717,ash,88)
  p(parts.plane,m.floor,0,.002,-3.824,24.77,7.637,1,0xf5e5c8,88,0,-quarter)
  p(cube,m.stone,0,2.847,-7.612,24.684,5.831,.724,0xa6a6a9,91)
  p(cube,m.stone,0,5.629,-3.919,24.72,.549,7.849,slate,87)
  for(const y of [.743,3.418])p(cube,m.edge,0,y,-7.212,24.72,.336,.537,salt,89)
  // South is screen-left from inside the cellar. The amber sconces and
  // the eagle's beak lead the eye that way across the opposite buttress.
  const south=-1
  p(kit.ogive,m.plain,.537,.306,-7.031,2.064,4.701,.149,ink,96)
  p(kit.archivolt,m.edge,.537,.306,-6.923,2.089,4.724,.121,ash,81)
  p(kit.giltRib,metal,.537,.317,-6.866,2.102,4.723,.072,brass,77)
  p(kit.pennon,m.plain,.534,.624,-6.773,1.002,3.873,.161,sealed,71)
  p(hoop,metal,.531,2.336,-6.712,1.319,1.363,1.561,brass,88)
  eagleMark(parts,p,.531,1.948,-6.608,1.018,true)
  for(let i=0;i<3;i++){
    const u=south*(1.687+i*1.247)
    p(kit.abacus,m.edge,u,1.081,-6.737,.465,.213,.43,ash,81)
    p(kit.abacus,metal,u,1.284,-6.739,.446,.098,.416,gold,77)
    cage(p,u,1.381,-6.731,i?.941:1.127)
    for(const s of sides){
      p(cube,metal,u+s*.171,1.884,-6.976,.107,1.336,.184,gold,74)
      p(cube,metal,south*(.457+i*.834),.043,-3.839+s*.307,.112,.052,.957,gold,68,s*.812)
    }
  }
  for(const s of sides){
    p(cube,m.stone,11.832*s,2.677,-4.133,.518,5.615,8.431,ink,98)
    p(kit.cornerShaft,m.edge,s*1.928,0,-.728,.228,3.693,.236,ash,94)
    p(kit.abacus,metal,s*2.479,1.272,-.972,.429,.269,.438,brass,73)
    cage(p,s*2.479,1.527,-.964,.963,ice)
    p(kit.clusteredPier,m.edge,s*3.282,0,-7.135,.333,5.529,.317,ash,87)
    for(let n=0;n<6;n++){
      const t=n*.176
      p(cube,m.stone,s*(9.612+n*.304),.087+t,-3.853,.317,.174,3.593,ash,79)
    }
  }
}

// A forked floor channel and mismatched pans identify the two inspection
// routes at a glance. Amber wax turns west. Fresh blood goes east.
function tastingHall(parts){
  const {kit,m,front,hall,cube,drum,disc,hoop,gem,chain,pillar,pendant,cage,sign,lancet,curtain}=parts
  const p=hall(513),metal=m.bronze
  const wax=0xfbd694,crimson=0x9e1636
  const amber=new T.Color(2.681,1.108,.183)
  const inlay=new T.RingGeometry(.982,1,36)
  const goblet=new T.LatheGeometry([[0,0],[.49,.079],[.761,.23],[.939,.467],[.993,.621],
    [.984,.719],[.915,.721],[.911,.614],[.836,.493],[.601,.291],[0,.174]].map(q=>new T.Vector2(...q)),24)
  const ribbon=grid(17,4,(u,v)=>[(u-.5),v-.643*sin(u*PI),.49*sin(u*PI)+.119*sin(u*13.41*PI)])
  const sealWax=rings([[0,.627],[.034,.794],[.889,.781],[.981,.739],[1,.631]],16,8)
  function channel(x,z,w,d,side){
    const alongX=w>d,len=alongX?w:d,c=side<0?wax:crimson,fluid=side<0?m.plain:m.tide
    p(cube,fluid,x,.023,z,w,.038,d,side<0?c:blood,84)
    for(const s of sides)p(cube,metal,x+(alongX?0:s*.293),.032,z+(alongX?s*.293:0),
      alongX?w:.079,.051,alongX?.079:d,brass,81)
    for(let v=-len/2+.59;v<len/2;v+=1.216){
      p(cube,metal,x+(alongX?v:0),.052,z+(alongX?0:v),alongX?.071:.639,.024,alongX?.639:.071,iron,52)
    }
  }
  channel(0,13.308,.481,3.773,1)
  channel(-5.737,11.4,11.471,.489,-1)
  channel(9.489,11.4,18.974,.489,1)
  channel(-11.4,7.611,.481,7.60,-1)
  channel(-15.171,3.8,7.613,.489,-1)
  for(const [x,z,s] of [[0,11.4,0],[-11.4,11.4,-1],[-11.4,3.8,-1],[11.4,11.4,1]]){
    p(disc,m.plain,x,.072,z,.923,.923,1,ink,88,0,-quarter)
    p(hoop,metal,x,.077,z,.881,.881,.383,gold,75,0,quarter)
    p(kit.star,s?m.glow:metal,x,.076,z,.538,.696,.151,s?s<0?amber:ruby:gold,68,0,-quarter)
  }
  for(const r of [5.945,6.299,7.046])p(inlay,metal,0,.036,0,r,r,1,r<6?bronze:brass,106,0,-quarter)
  for(let i=0;i<48;i++){
    const a=i*PI/24
    p(cube,metal,6.613*sin(a),.027,6.613*cos(a),i%6?.081:.234,.051,i%6?.339:.753,i%6?brass:gold,61,a)
  }
  p(disc,m.seal,0,.026,0,5.911,5.911,1,0xc49173,77,0,-quarter)

  // Suspended balance. The two stations are centred between the player
  // lanes. The deeper blood pan twists the beam down by 7.3 degrees.
  const tilt=-.127,beamY=9.116
  p(cube,metal,0,beamY,0,10.624,.448,.619,bronze,116,0,0,tilt)
  for(const v of [-.34,.34])p(cube,metal,0,beamY,v,10.662,.094,.069,gold,98,0,0,tilt)
  const bowed=tube([[0,.18,0],[1.329,.881,0],[3.094,1.144,0],[4.879,.546,0],
    [5.722,.752,0],[5.967,1.138,0],[5.585,1.316,0],[5.412,1.121,0]],.118,6,17)
  for(const s of sides){
    const u=s*3.169,top=beamY+u*Math.tan(tilt),t=top-7.193,lit=s<0?amber:ruby
    p(bowed,metal,0,beamY+.093,0,1,1,1,gold,97,s>0?0:PI,0,tilt*s)
    p(kit.volute,metal,s*3.03,top+.14,.123,1.567,.864,.187,brass,88,s>0?PI:0)
    p(drum,metal,u,top,0,.579,.941,.579,bronze,94,0,quarter)
    for(const f of sides){
      p(kit.dialRim,metal,u,top,f*.486,.468,.468,.386,gold,94)
      p(kit.star,m.glow,u,top,f*.539,.291,.369,.247,lit,97)
    }
    const pan=t+.912
    p(goblet,metal,u,t,0,1.921,1.278,1.921,s<0?brass:bronze,123)
    for(const r of [1.921,1.849,1.759])p(hoop,metal,u,pan-(1.921-r)*2.591,0,r,r,1.982,gold,87,0,quarter)
    p(kit.spire,metal,u,t+.11,0,.183,.711,.183,brass,83,0,PI)
    for(let i=0;i<4;i++){
      const a=PI/4+i*quarter
      const l=(top-pan-.243)
      const cable=tube([[.279*sin(a),l,.279*cos(a)],[.483*sin(a),.761*l,.483*cos(a)],
        [1.066*sin(a),.318*l,1.066*cos(a)],[1.902*sin(a),0,1.902*cos(a)]],.051,5,6)
      p(cable,metal,u,pan,0,1,1,1,gold,109)
      p(hoop,metal,u+1.842*sin(a),pan+.012,1.842*cos(a),.147,.191,1.18,brass,74,a)
      for(let n=1;n<=5;n++){
        const f=n/6,r=.28+.734*f+.89*f*f
        p(kit.binding,metal,u+r*sin(a),pan+l*(1-f),r*cos(a),.092,.085,.091,brass,48,a)
      }
    }
    if(s<0){
      p(disc,m.plain,u,pan-.103,0,1.712,1.712,1,wax,82,0,-quarter)
      for(let i=0;i<14;i++){
        const a=i*2.399,d=.316*Math.sqrt(i),height=(1.634-.103*i)*(.972+.27*cos(i*2.161))
        const x=u+d*sin(a),z=d*cos(a)
        p(sealWax,m.plain,x,pan-.146,z,.428,height+.137,.428,wax,75)
        p(drum,m.plain,x,pan+height-.029,z,.304,.072,.304,0xc68c51,63)
        p(drum,m.plain,x,pan+height+.081,z,.028,.207,.028,ink,53)
        p(gem,m.flame,x,pan+height+.298,z,.153,.284,.163,amber,78)
      }
      p.light(u,pan+1.254,0)
      for(let i=0;i<17;i++){
        const a=tau*i/17,r=1.763+.119*cos(i*3.137),d=.511+.192*sin(i*3.981)
        p(gem,m.plain,u+r*sin(a),pan-.151,r*cos(a),.363,d,.32,wax,54,a)
      }
    }else{
      p(disc,m.tide,u,pan-.093,0,1.713,1.713,1,blood,109,0,-quarter)
      p(kit.urn,metal,u,pan-.173,0,2.977,4.183,2.977,brass,89)
      for(let i=0;i<8;i++){
        const a=tau*i/8
        p(gem,m.plain,u+.666*sin(a),pan+.999,.666*cos(a),.443,.882,.342,crimson,71,a)
        p(gem,m.glow,u+1.399*sin(a),pan+.112,1.399*cos(a),.142,.312,.151,ruby,67,a)
      }
      p(kit.crownMark,metal,u,pan+2.054,.046,1.065,.799,.179,gold,83)
      p(kit.jewel,m.glow,u,pan+1.287,.814,.159,.28,.249,ruby,98)
      p(drum,m.tide,u,t-.617,0,.076,1.231,.076,blood,68)
      p(drum,m.tide,u,.024,0,.854,.038,.854,blood,77)
    }
    p.foot(u,0,2.051,2.043,9.419)
    p(inlay,metal,u,.057,0,2.224,2.224,1,gold,73,0,-quarter)
  }
  for(const v of [-.483,.483]){
    p(kit.dialRim,metal,0,beamY,v,1.158,1.158,1.211,gold,101)
    p(drum,m.plain,0,beamY,v*.863,.981,.169,.981,sealed,99,0,quarter)
    p(kit.moon,metal,0,beamY-.041,v*1.229,.811,.834,.782,gold,96,0,0,.851)
    p(kit.garnet,m.glow,0,beamY-.217,v*1.484,.157,.614,.134,ruby,83)
  }
  for(const s of sides){
    chain(p,s*.511,14.718,0,4.839,1.43)
    p(kit.volute,metal,0,beamY+1.011,0,1.781,2.107,.298,brass,95,s>0?0:PI)
  }
  p(kit.abacus,m.edge,0,14.092,0,1.937,.811,1.561,salt,108)
  p(kit.abacus,metal,0,13.719,0,1.427,.391,1.227,gold,104)
  chain(p,0,beamY-.947,0,2.469,1.213)
  pendant(p,0,beamY-3.319,0,1.631)
  // Paired galleries overlook the scales. Their stairs are behind screens
  // and the lower arches follow the actual offset doors on each side.
  for(const s of sides){
    const ledge=front(19*s,-62.72,-467.4,-s*quarter)
    ledge(cube,m.edge,0,8.071,1.935,30.096,.598,3.879,ash,122)
    ledge(cube,metal,0,7.732,3.641,30.215,.123,.549,gold,95)
    ledge(cube,m.edge,0,9.539,3.628,30.034,.239,.348,salt,106)
    for(let j=-2;j<=2;j++)pillar(ledge,j*7.6,2.19,.638,14.825)
    for(let j=-2;j<=1;j++){
      const u=j*7.6+3.8
      ledge(kit.archivolt,m.edge,u,4.133,3.888,3.799,3.809,.416,salt,92)
      ledge(kit.giltRib,metal,u,4.144,3.911,3.821,3.854,.113,gold,91)
      ledge(ribbon,m.cloth,u,13.311,3.912,7.597,1.814,.52,s<0?0xcbb777:0xdc7c83,86)
      for(let n=-4;n<=4;n++)ledge(kit.rail,m.edge,u+n*.719,8.343,3.553,.777,1.368,.792,salt,54)
      const open=Math.abs(u-(s<0?-3.8:11.4))<.01
      if(open){
        for(const x of [-2.62,2.62]){
          chain(ledge,u+x,7.719,3.994,3.269,1.164)
          cage(ledge,u+x,2.599,3.994,1.36,s<0?amber:ruby)
        }
        sign(ledge,u,8.186,4.069,1.312)
      }else{
        for(const x of [-2.62,2.62])cage(ledge,u+x,2.883,3.617,.871,s<0?amber:ruby)
      }
    }
    for(const v of [-7.6,7.6]){
      p(kit.flyer,m.edge,15.36*s,9.693,v,12.197,5.112,.844,salt,117,s>0?PI:0)
      p(kit.flyerCap,metal,15.36*s,9.68,v,12.197,5.119,.848,brass,86,s>0?PI:0)
    }
  }
  const screen=front(0,-62.72,-482.6)
  screen(kit.ogive,m.plain,0,.478,1.166,6.217,14.182,.193,ink,114)
  screen(kit.archivolt,m.edge,0,.457,1.493,6.223,14.219,.481,salt,103)
  screen(kit.giltRib,metal,0,.467,1.541,6.342,14.234,.09,brass,91)
  screen.foot(0,1.109,6.593,.464,14.841)
  for(let i=-2;i<=2;i++){
    const u=i*1.812
    lancet(screen,u,2.066,1.599,.768,10.06-Math.abs(i)*2.086,i%2===0,131)
    if(i%2)screen(kit.ogive,m.glass,u,2.066,1.614,.685,10.06-Math.abs(i)*2.037,.108,salt,102)
  }
  for(const s of sides){
    for(const u of [6.416,11.418]){
      pillar(screen,s*u,1.559,.671,14.551)
      cage(screen,s*u,3.691,2.133,1.43,s<0?amber:ruby)
    }
    screen(curtain,m.cloth,s*8.872,3.431,1.569,3.776,10.317,.441,s<0?0xf0c994:0xe47b93,103)
    screen(cube,metal,s*8.84,13.812,1.599,5.19,.177,.248,gold,93)
    screen(kit.altar,m.edge,s*3.8,0,2.178,1.792,1.11,1.511,ash,87)
    screen.foot(s*3.8,2.13,1.472,1.157,2.541)
    for(let n=-1;n<=1;n++)cage(screen,s*3.8+n*.816,1.269,2.161,n?.848:1.093,s<0?amber:ruby)
  }
}
// Western cooperage marks each barrel with pale wax. The finished rows
// with black wax are behind it. The side passage runs to the silver dies.
function waxWorks(parts){
  const {m,kit,cube,drum,disc,hoop,gem,front,hall,pillar,cage,chain,pendant,cask,engine}=parts
  const metal=m.bronze,wax=0xf5d199
  const bolt=rings([[0,.916],[.03,1],[.118,.846],[.417,.793],[.824,.701],[.969,.713],[1,.668]],9,6)
  const ooze=rings([[-1,.011],[-.89,.63],[-.78,.931],[-.551,.792],[-.481,.557],
    [-.272,.749],[-.077,.963],[0,.948]],8,8)
  function taper(p,x,y,z,k,black){
    const c=black?0x27192c:wax
    p(bolt,m.plain,x,y,z,.176*k,.914*k,.176*k,c,67)
    p(drum,m.plain,x,y+.902*k,z,.131*k,.043*k,.131*k,black?sealed:0xd0ab81,59)
    for(let i=0;i<5;i++){
      const a=i*tau/5
      p(ooze,m.plain,x+.132*k*sin(a),y+.91*k,z+.133*k*cos(a),.041*k,(.369+.194*sin(i*5.14))*k,.041*k,c,44)
    }
    p(drum,m.plain,x,y+.966*k,z,.018*k,.181*k,.018*k,ink,35)
    p(gem,m.flame,x,y+1.128*k,z,.159*k,.211*k,.149*k,black?ruby:flame,68)
  }
  function stack(p,x,z,k,black){
    const color=black?0x211b2c:wax
    p.foot(x,z,2.412*k,1.746*k,5.277*k)
    p(kit.slab,m.edge,x,.201*k,z,4.768*k,.403*k,3.129*k,ash,97)
    for(const s of sides){
      p(cube,m.plain,x+s*2.189*k,.997*k,z,.242*k,1.371*k,2.236*k,oak,76,0,0,-s*.187)
      p(cube,metal,x+s*2.289*k,1.53*k,z,.28*k,.141*k,2.269*k,bronze,67)
    }
    for(const [u,h] of [[-1.041,1.391],[1.041,1.391],[0,3.079]]){
      cask(p,x+u*k,h*k,z,k)
      const v=z+1.371*k
      p(drum,m.plain,x+u*k,(h-.199)*k,v,.299*k,.129*k,.299*k,color,62,0,quarter)
      p(kit.moon,metal,x+u*k,(h-.195)*k,v+.074*k,.251*k,.243*k,.157*k,black?brass:bronze,57,0,0,.843)
      for(let j=-1;j<=1;j++)p(ooze,m.plain,x+(u+j*.123)*k,(h-.216)*k,v,.088*k,(.491+.215*sin(j*4.22))*k,.065*k,color,34)
    }
    for(let i=-2;i<=2;i++){
      const u=i*.296
      taper(p,x+u*k,(4.044-u*u*.593)*k,z,(1.027-.249*Math.abs(i))*k,black)
    }
    if(!black)p.light(x,4.717*k,z)
    for(const s of sides)taper(p,x+s*1.651*k,2.157*k,z-.337*k,.781*k,black)
  }
  const cellar=hall(514,quarter)
  for(const [x,z,k] of [[-3.8,11.4,1.173],[3.8,11.4,.867],[-3.8,3.8,.848],[3.8,-3.8,1.138],
    [3.8,-11.4,1.167],[-3.8,-11.4,.884]])stack(cellar,x,z,k,false)
  for(const z of [-7.6,7.6]){
    for(const x of [-3.8,3.8]){
      pillar(cellar,x,z,.514,5.669,3.69)
      cellar(kit.pinnacle,metal,x,3.746,z,.491,1.017,.489,gold,77,0,PI)
      pillar(cellar,Math.sign(x)*10.613,z,.576,9.359)
      cellar(kit.volute,metal,x,5.889,z+.433,1.964,1.964,.167,brass,74,x>0?PI:0)
    }
    cellar(cube,m.plain,0,7.682,z,21.916,.527,.528,oak,91)
    cellar(kit.archivolt,m.edge,0,4.216,z+.217,3.817,3.584,.632,ash,99)
    for(const s of sides){
      chain(cellar,7.621*s,7.548,z,2.763)
      cage(cellar,7.621*s,3.511,z,.881)
    }
  }
  // A brass vise and its heated dies face the route out of room 515.
  const pressRoom=hall(516)
  for(const x of [-7.6,7.6]){
    const s=Math.sign(x)
    pressRoom(kit.altar,m.edge,x,0,0,2.931,1.266,1.794,slate,98)
    pressRoom(cube,m.plain,x,1.432,0,4.973,.239,2.91,oak,91)
    pressRoom.foot(x,0,2.496,1.541,5.814)
    for(const u of [-1.426,1.426]){
      pressRoom(kit.clusteredPier,metal,x+u,1.516,0,.167,3.221,.167,brass,88)
      pressRoom(kit.abacus,metal,x+u,4.641,0,.318,.276,.318,gold,64)
      for(const d of [-1,1])taper(pressRoom,x+u+d*.22,1.518,.918,.544+.192*d,false)
    }
    pressRoom(cube,m.plain,x,4.666,0,3.627,.393,.529,walnut,73)
    pressRoom(kit.ratchet,metal,x,4.666,.236,3.234,3.234,2.721,bronze,71)
    pressRoom(kit.dialRim,metal,x,4.666,.447,.986,.99,.617,brass,68)
    pressRoom(kit.star,m.glow,x,4.666,.519,.664,.741,.284,ruby,83)
    pressRoom(drum,metal,x,3.421,0,.271,2.237,.271,brass,77)
    pressRoom(engine,metal,x,2.613+s*.372,0,.582,.496,.582,gold,75)
    pressRoom(drum,m.plain,x,1.562,0,.819,.123,.819,sealed,57)
    for(const u of [-2,2])pressRoom(kit.urn,metal,x+u,1.529,-.327,1.398,1.664,1.398,brass,74)
  }
  const well=hall(517)
  for(const x of [-7.6,0,7.6]){
    well(engine,m.plain,x,0,0,1.912,2.028,1.912,oak,85)
    well.foot(x,0,2.022,2.028,4.02)
    for(const y of [.192,.694,1.609,2.047])well(drum,metal,x,y,0,y<1.6?1.811:2.017,.141,y<1.6?1.811:2.017,brass,71)
    well(disc,m.tide,x,2.123,0,1.946,1.946,1,blood,79,0,-quarter)
    for(let i=0;i<8;i++){
      const a=i*2.387,r=.41*Math.sqrt(i)
      well(gem,m.glow,x+r*sin(a),2.197,r*cos(a),.164+.056*cos(i),.08+.061*sin(i),.198,ruby,58)
    }
    well(drum,metal,x+.794,2.907,.688,.129,3.14,.131,bronze,74,0,.419,.184)
    well(kit.binding,metal,x-.844,4.054,1.806,.079,.213,.087,gold,42)
    chain(well,x,8.827,0,2.097)
    pendant(well,x,6.859,0,1.084)
  }
  const blackOak=0x23172a
  const dark=hall(523,quarter)
  for(const s of sides){
    stack(dark,3.8,7.6*s,1.271,true)
    stack(dark,-3.8,7.6*s,1.068,true)
    dark(cube,m.plain,0,6.598,7.6*s,17.819,.438,.529,blackOak,83)
    for(let i=-5;i<=5;i++)dark(ooze,m.plain,i*.917,6.551,7.6*s,.318,1.321+.669*sin(i*2.381),.225,blackOak,56)
    dark(hoop,metal,0,4.724,7.6*s,2.116,2.116,2.947,brass,79)
    dark(kit.moon,metal,0,5.102,7.6*s,1.873,1.891,.479,bronze,69,0,0,.846)
  }
  for(const id of [515,536]){
    const q=hall(id,quarter)
    for(const s of sides){
      // The north pipe crosses a rising stair. Allow for the height
      // of the last tread under the lamps, not only the cave floor.
      const h=s>0?6.772:4.814
      q(drum,metal,s*6.196,h,0,.217,id===515?13.628:21.597,.217,0x527980,87,0,quarter)
      for(const v of [-3.8,3.8]){
        q(kit.ferrule,metal,s*6.196,h,v,.339,.439,.339,salt,57,0,quarter)
        chain(q,s*6.196,h,v,.423,.653)
        cage(q,s*6.196,h-1.45,v,.779,ice)
      }
    }
  }
  const dies=front(-76,-53.76,-513)
  for(const x of [-7.6,0,7.6]){
    dies(kit.plinth,m.edge,x,0,1.357,1.772,1.311,1.031,slate,83)
    dies.foot(x,1.372,1.858,1.042,4.174)
    dies(drum,metal,x,2.743,1.297,1.357,.351,1.357,salt,94,0,quarter)
    dies(kit.dialRim,metal,x,2.743,1.512,1.194,1.194,.881,iron,82)
    dies(kit.moon,metal,x,2.743,1.539,1.082,1.087,.623,ash,83,0,0,x*.149+.806)
    dies(kit.star,m.glow,x,2.773,1.639,.192,.386,.038,ice,77)
    for(const s of sides)taper(dies,x+s*1.376,1.289,1.639,.919,true)
  }
}

// The eastern gallery is a line of soaking vats, each fed from the same
// overhead siphon. Seven numbered vintages stand on the next storey.
function bloodWorks(parts){
  const {m,kit,cube,drum,disc,hoop,front,hall,chain,gem,cask,pillar,cage,engine}=parts
  const metal=m.bronze,brine=0x632233,rose=0x9b1643
  const vat=hall(519,-quarter)
  for(const z of [-11.4,-3.8,3.8,11.4]){
    const deep=z>0
    vat(kit.plinth,m.edge,0,0,z,2.532,.277,2.651,ash,96)
    vat.foot(0,z,2.589,2.738,2.275)
    vat(engine,metal,0,.254,z,2.327,.932,2.34,brine,101)
    for(const h of [.258,.474,1.071,1.171])vat(drum,metal,0,h,z,h<1?2.206:2.411,.112,h<1?2.206:2.411,brass,84)
    vat(disc,m.tide,0,1.227,z,2.304,2.307,1,blood,101,0,-quarter)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      vat(kit.grilleSpike,metal,2.331*sin(a),1.187,z+2.331*cos(a),1.073,i%2?.597:1.207,.934,brass,58,a)
    }
    const s=deep?1:-1
    vat(drum,metal,0,6.711,z,.431,3.918,.431,bronze,107)
    vat(drum,metal,0,5.214,z,.641,.362,.641,brass,83)
    vat(drum,metal,0,8.18,z,.671,.38,.671,gold,78)
    vat(drum,m.tide,0,3.084,z,deep?.283:.141,3.785,deep?.283:.141,blood,87)
    for(const r of [.442,.691,1.287])vat(hoop,m.glow,0,1.241,z,r,r,.197,ruby,58,0,quarter)
    for(const y of [2.317,2.817,4.022]){
      const r=deep?.236:.104
      vat(gem,m.tide,r*sin(y*19.1),y,z+r*cos(y*19.1),.142,.457,.137,blood,48)
    }
    for(const side of sides){
      vat(drum,metal,side*3.469,6.143,z,.242,6.991,.242,bronze,98,0,0,quarter)
      vat(kit.ferrule,metal,side*1.181,6.145,z,.342,.391,.342,brass,76,0,0,quarter)
      chain(vat,side*2.347,6.21,z,2.601)
      cage(vat,side*2.347,2.493,z,.798,s*side>0?ruby:ice)
    }
  }
  for(const s of sides){
    vat(drum,metal,s*6.541,6.139,0,.387,37.538,.387,bronze,108,0,quarter)
    for(const v of [-15.2,-7.6,0,7.6,15.2]){
      vat(kit.ferrule,metal,s*6.54,6.141,v,.485,.456,.485,brass,72,0,quarter)
      vat(cube,m.edge,s*6.708,6.334,v,.743,2.819,.671,slate,76)
    }
    for(const n of [-1,1])vat(cube,metal,s*3.8+n*1.611,.027,0,.093,.046,37.869,brass,76)
  }
  // Wrapping vines root in the stair ceiling and stop above the landing.
  const vine=tube([[0,0,0],[-.124,-1.038,.243],[.31,-1.697,.157],[.012,-2.076,.12],
    [-.218,-2.541,0],[-.088,-3.013,.15],[.522,-3.696,.017]],.041,5,14)
  const bract=grid(4,5,(u,v)=>[(u-.5)*Math.pow(sin(v*PI),.764),v,.215*sin(PI*u)*sin(PI*v)+.215*v*v])
  const climb=hall(520)
  for(let i=0;i<21;i++){
    const x=((i*7)%11-5)*1.173,z=((i*13)%17-8)*1.139,l=1.013+.534*sin(i*7.313)
    climb(vine,m.plain,x,9.231,z,.919,l,.917,walnut,58,i*1.638)
    for(let a=0;a<4;a++){
      climb(bract,m.plain,x,8.569-l*a*.781,z,.469,.711,.474,a%2?0x445758:0x98445a,44,i+2.62*a,.926)
    }
  }
  const vintage=hall(521)
  for(let i=0;i<7;i++){
    const x=-10.812+3.61*i,v=-9.624
    vintage(kit.ogive,m.plain,x,.322,v-.811,1.684,8.221,.176,ink,98)
    vintage(kit.archivolt,m.edge,x,.327,v-.623,1.764,8.274,.507,ash,97)
    vintage(kit.giltRib,metal,x,.316,v-.583,1.746,8.316,.139,brass,91)
    vintage(kit.plinth,m.edge,x,0,v,1.682,.719,1.472,slate,91)
    vintage.foot(x,v,1.824,1.602,6.421)
    for(let j=0;j<2;j++){
      cask(vintage,x,1.696+j*1.931,v,.886,!j)
      vintage(cube,m.plain,x,.733+j*1.931,v,3.32,.189,2.276,oak,86)
    }
    vintage(kit.escutcheon,metal,x,4.614,v+.667,.873,1.924,.138,brass,74)
    vintage(kit.escutcheon,m.plain,x,4.691,v+.714,.798,1.802,.084,brine,71)
    // The cut tally on each shield gives the vintage, from one to seven.
    for(let j=0;j<=i;j++)vintage(cube,m.glow,x+(j-i*.5)*.166,5.719,v+.772,.051,.723,.05,ruby,74)
    vintage(kit.star,metal,x,5.182,v+.786,.298,.261,.107,gold,71)
    for(const s of sides)vintage(kit.clusteredPier,m.edge,x+s*1.416,.651,v+.981,.173,4.731,.176,ash,76)
    if(i%2===0)cage(vintage,x,4.579,v-.242,.946)
  }
  // The free-standing barrel trestles occupy intersections of the floor
  // grid and leave the stair mouth and the passage to room 538 unobstructed.
  for(const x of [-7.6,0,7.6]){
    pillar(vintage,x,3.8,.414,8.974)
    vintage(kit.abacus,metal,x,5.229,3.8,.597,.226,.629,brass,74)
    vintage(kit.pennon,m.plain,x,2.319,4.306,1.033,3.208,.59,brine,79)
    vintage(kit.cup,metal,x,3.312,4.478,1.761,1.89,1.046,gold,61)
  }
  const bottle=rings([[0,.177],[.031,.198],[.107,.198],[.124,.153],[.362,.164],
    [.417,.362],[.469,.467],[.599,.519],[.88,.521],[.981,.479],[1,.417]],10,12)
  for(const [id,x,z] of [[522,0,0],[521,-7.6,-3.8],[521,7.6,-3.8]]){
    const rack=hall(id)
    rack(cube,m.plain,x,8.624,z,6.574,.328,3.344,oak,71)
    for(let i=-3;i<=3;i++)for(const s of sides){
      const h=1.386+.549*sin(i*3.653+s),t=6.934-.76*cos(s*i*.369),u=x+i*.79,v=z+s*.711
      rack(bottle,metal,u,t-h,v,.536,h,.527,i%3?brine:0x456964,64)
      rack(kit.binding,metal,u,t-h+.16,v,.132,.124,.128,brass,49)
      rack(drum,m.plain,u,t,v,.219,.056,.219,ink,67)
      rack(drum,metal,u,.5*(8.622+t),v,.022,8.628-t,.022,bronze,71)
      rack(gem,m.glow,u,t-h-.119,v,.082,.191,.095,ruby,48)
    }
  }
  // A rose reliquary faces west, framed by hand-hammered leaves and pools.
  const altar=front(95,-53.76,-494,-quarter)
  for(const s of sides){
    pillar(altar,5.177*s,1.162,.84,9.411)
    altar(kit.altar,m.edge,s*2.267,0,1.311,1.292,.919,1.121,ash,89)
    altar.foot(s*2.267,1.341,1.114,.946,2.141)
    cage(altar,s*2.267,1.061,1.389,.916,ruby)
  }
  altar(disc,m.plain,0,5.223,1.142,3.89,3.89,1,ink,94)
  for(const r of [3.372,3.614,3.91])altar(hoop,metal,0,5.223,1.374,r,r,2.761,brass,78)
  altar.foot(0,.89,3.429,.531,7.17)
  for(let n=0;n<3;n++){
    const r=3.334-n*.849
    for(let i=0;i<12;i++){
      const a=i*PI/6+.265*n
      altar(bract,n%2?m.ruby:m.plain,0,5.223,1.303+n*.164,.721*r,r,r*.879,n===0?rose:0xe15366,94,0,.163,-a)
      if(!n)altar(kit.thorn,metal,r*.79*sin(a),5.223+r*.79*cos(a),1.439,.719,1.139,.123,gold,77,0,0,-a)
    }
  }
  altar(gem,m.glow,0,5.223,2.04,.87,.717,.669,ruby,97)
}

// A cold channel branches north of the fire room. Water and pipes pass
// through the sealed dam. The walkway ends against the iron bars.
function northSluice(parts){
  const {kit,m,cube,drum,disc,hoop,gem,front,hall,pillar,cage,chain,engine}=parts
  const metal=m.bronze,verdigris=0x3b7577,deep=0x293e47,algae=0x4c6757
  const aqua=new T.Color(.069,.426,.45),glint=new T.Color(.164,1.225,1.193)
  const rim=new T.RingGeometry(.928,1,28)
  const frame=front(-19,-44.8,-611.8)
  frame(kit.ogive,m.plain,0,.147,1.032,5.812,8.601,.151,ink,101)
  frame(kit.archivolt,m.edge,0,.036,1.514,5.97,8.623,.649,ash,102)
  frame(kit.giltRib,metal,0,.037,1.591,5.832,8.596,.152,verdigris,98)
  frame(cube,m.tide,0,.09,1.146,11.746,.18,.178,aqua,86)
  for(const r of [1.61,1.86,2.34])frame(hoop,r===1.86?m.glow:metal,-3.38,3.38,1.14,r,r,1.6,r===1.86?glint:brass,90)
  frame(kit.moon,metal,-3.38,3.38,1.16,1.41,1.41,.28,gold,90)
  frame(kit.wineDrop,m.glow,-3.38,2.65,1.22,.5,1.42,.26,new T.Color(3.1,.142,.29),86)
  frame.foot(0,1.527,6.293,.94,8.972)
  const grate=parts.actor('cellar sluice',-19,-44.8,-611.8,0,parts.layout.curtain.sluice,85,1.65,
    (matrix,t)=>matrix.makeTranslation(0,5.1*t*t*(3-2*t),0))
  for(let j=-10;j<=10;j++){
    const x=j*.536,y=4.373+4.349*Math.sqrt(1-(x/5.715)**2)
    grate(cube,metal,x,y*.5,1.378,.143,y,.195,verdigris,87)
    grate(kit.grilleSpike,metal,x,y-.982,1.405,1.697,2.107,1.73,brass,73)
    for(const h of [1.511,3.249,5.041])grate(kit.slab,metal,x,h,1.564,.194,.219,.142,brass,55)
    if(j%3===1||j%3===-1){
      const n=2.105+.706*sin(j*1.922)
      grate(drum,m.tide,x,.791+n*.5,1.222,.091,n,.092,aqua,58)
      grate(drum,metal,x,n+.866,1.094,.187,.399,.187,bronze,62,0,quarter)
    }
  }
  for(const h of [1.514,3.263,5.041])grate(cube,metal,0,h,1.469,11.468,.116,.127,brass,82)
  // The flywheel is seized behind crossed dogs. Its spokes do not turn.
  const wheel=3.931
  grate(kit.ratchet,metal,0,wheel,1.741,5.588,5.588,2.819,bronze,96)
  grate(drum,m.plain,0,wheel,1.892,1.928,.134,1.928,deep,76,0,quarter)
  for(const r of [1.522,1.817,2.061])grate(hoop,metal,0,wheel,1.992,r,r,2.219,r<1.75?verdigris:brass,91)
  for(let i=0;i<12;i++){
    const a=tau*i/12,x=1.416*sin(a),v=1.416*cos(a)
    grate(kit.star,metal,x,wheel+v,2.063,.173,.211,.291,gold,63,0,0,-a)
    if(i%2===0)grate(gem,m.glow,1.14*x,wheel+1.14*v,2.076,.127,.183,.113,glint,65,0,0,-a)
  }
  for(const s of sides)grate(cube,metal,0,wheel,2.113+s*.061,.197,4.989,.146,brass,69,0,0,s*.789)
  grate(kit.dialRim,metal,0,wheel,2.269,.888,.888,.992,gold,88)
  grate(drum,m.plain,0,wheel,2.278,.808,.271,.808,ink,73,0,quarter)
  grate(kit.moon,metal,0,wheel,2.462,.653,.684,.362,salt,83,0,0,.892)
  grate(gem,m.glow,0,wheel+.12,2.571,.299,.623,.256,glint,86)
  const channel=hall(527)
  channel(cube,m.tide,0,.027,-.902,3.148,.033,28.59,aqua,98)
  for(let i=-14;i<=14;i++)channel(cube,metal,0,.047,i*.987-.852,3.268,.041,.111,iron,47)
  for(const s of sides){
    const x=6.273*s
    pillar(frame,x,1.556,.661,8.657)
    frame(kit.volute,metal,x,5.521,1.992,2.898,2.349,.499,verdigris,78,s>0?PI:0)
    frame(kit.volute,metal,x,1.603,2.008,1.326,2.441,.412,brass,81,s>0?PI:0)
    chain(frame,s*4.338,6.936,2.178,3.587,1.23)
    cage(frame,s*4.338,2.037,2.178,.893,glint)
    channel(cube,metal,1.577*s,.044,-.793,.142,.071,28.58,verdigris,85)
    for(const u of [-7.6,0,7.6]){
      pillar(channel,x,u,.538,8.867)
      channel(kit.flyer,m.edge,x,4.715,u+.34,5.253,4.225,.731,ash,82,s===1?PI:0)
      channel(kit.flyerCap,metal,x,4.717,u+.34,5.253,4.225,.741,verdigris,81,s===1?PI:0)
      cage(channel,x,2.069,u+.593,.873,glint)
      channel(kit.abacus,metal,x,1.799,u+.445,.522,.334,.477,brass,72)
      channel.foot(x,u+.451,.557,.57,2.161)
      if(s>0)channel(cube,m.edge,0,8.478,u,13.876,.604,.927,ash,68)
    }
  }
  const feeder=hall(524)
  for(const s of sides){
    feeder(drum,metal,s*6.439,3.187,0,.664,15.086,.664,verdigris,83,0,quarter)
    feeder(drum,metal,s*6.439,4.444,0,.326,15.086,.326,bronze,82,0,quarter)
    for(const v of [-5.08,0,5.08]){
      feeder(kit.ferrule,metal,s*6.44,3.181,v,.773,.463,.782,brass,62,0,quarter)
      feeder(kit.ferrule,metal,s*6.44,4.434,v,.433,.342,.421,brass,62,0,quarter)
      cage(feeder,s*6.436,5.03,v,.918,glint)
    }
  }
  // A broken drinking cup, cut away through two sections of the flared
  // lip. One section lies on its side at the foot of the sanctuary.
  const reliquary=front(0,-44.8,-558.6)
  const shell=[[.223,0],[.623,.021],[.684,.129],[.639,.208],[.267,.311],
    [.183,.472],[.19,1.27],[.434,1.429],[.761,1.688],[.976,2.098],[1,2.782],
    [.894,2.782],[.894,2.22],[.716,1.882],[.446,1.71],[.117,1.615]].map(q=>new T.Vector2(...q))
  const wreck=new T.LatheGeometry(shell,24,.926,4.713)
  const lip=new T.LatheGeometry(shell.slice(8,14),8,.136,1.397)
  reliquary(kit.altar,m.edge,0,0,1.672,2.715,1.181,1.237,ash,88)
  reliquary(wreck,metal,0,1.336,1.531,1.459,1.634,1.301,gold,93,.297)
  reliquary(lip,metal,2.718,1.07,1.436,.557,.611,.481,brass,66,-1.271,1.523,.37)
  reliquary.foot(0,1.558,3.34,1.693,5.92)
  for(const s of sides){
    pillar(reliquary,s*3.691,1.298,.611,9.238)
    reliquary(kit.pennon,m.plain,s*3.677,3.321,1.877,1.151,5.289,.544,deep,73)
    reliquary(kit.star,m.glow,s*3.689,6.141,1.957,.554,1.41,.118,glint,98)
    for(let i=0;i<3;i++){
      const x=s*(1.684+i*.453)
      reliquary(drum,m.plain,x,.744,2.227,.127,1.278,.127,salt,69)
      reliquary(gem,m.flame,x,1.505,2.227,.113,.187,.132,glint,71)
    }
  }
  reliquary(kit.archivolt,m.edge,0,.364,1.431,3.577,8.412,.469,salt,89)
  reliquary(hoop,metal,0,4.764,1.541,2.316,2.316,3.041,verdigris,87)
  const cave=hall(526)
  const rib=rings([[0,.29],[.125,.471],[.185,.331],[.476,.211],[.769,.144],[.897,.158],[1,.009]],7,15,
    (a,q,r)=>[.07+5.936*sin(q*1.34)+r*sin(a),1.202+5.144*q*q,cos(q*5.839)*.47+r*cos(a)*.762])
  const weed=grid(3,8,(u,v)=>[(u-.5)*sin(PI*v)+.456*sin(v*8.88),-v,.814*cos(PI*v)])
  for(let j=-4;j<=4;j++){
    const v=j*2.211,x=.58*sin(j*2.103)
    cave(cube,m.stone,x,8.414,v,2.617,.946,2.789,slate,87)
    cave(kit.binding,m.edge,x,7.738,v,1.251,.641,1.075,salt,74)
    for(const s of sides){
      const r=1+.104*sin(j*2.77)
      cave(rib,metal,x,9.214,v,r,.939,.799,0xa0a68b,85,s>0?PI:0,0,PI)
      for(let n=0;n<3;n++)cave(weed,m.plain,s*(2.721+.761*n),7.412,v,.311,2.347+1.236*cos(j+n),.261,algae,54,j*1.123)
      if(j%2)cave(gem,m.glow,x+s*5.782*r,3.441,v+.297,.119,.591,.1,glint,76)
    }
  }
  // Tarnished bells on the bypass are half submerged in turquoise water.
  const bell=hall(539,-quarter)
  const bronzeBell=new T.LatheGeometry([[.013,1.871],[.446,1.842],[.721,1.627],
    [.821,1.327],[.938,.457],[1.14,.214],[1.217,.144],[1.208,.022],[1.061,.011],
    [.911,.218],[.784,.482],[.637,1.37],[.146,1.61]].map(q=>new T.Vector2(...q)),16)
  for(const v of [-7.6,0,7.6]){
    bell(engine,m.stone,0,0,v,2.469,.866,2.477,slate,84)
    bell(disc,m.tide,0,.872,v,2.393,2.392,1,aqua,78,0,-quarter)
    bell(rim,metal,0,.887,v,2.459,2.445,1,verdigris,74,0,quarter)
    bell(bronzeBell,metal,0,.331,v,1.388,1.537,1.382,v?verdigris:bronze,83,0,v*.018,v*.027)
    bell(hoop,metal,0,3.212,v,.476,.471,2.04,brass,61)
    chain(bell,0,9.241,v,5.716,1.361)
    bell.foot(0,v,2.484,2.484,4.133)
  }
  const vault=front(-41.8,-44.8,-562.4,quarter)
  for(let j=-2;j<=2;j++){
    const u=j*2.809
    vault(cube,m.plain,u,2.832,1.139,2.649,5.614,1.076,walnut,79)
    vault.foot(u,1.216,1.369,.853,5.713)
    for(let i=0;i<6;i++){
      const y=.616+i*.876,pull=i===2&&j===-1?.319:0
      vault(kit.slab,m.plain,u,y,1.746+pull,2.412,.727,.163,oak,72)
      vault(kit.escutcheon,metal,u,y-.193,1.857+pull,.164,.413,.027,gold,57)
      for(const s of sides)vault(hoop,metal,u+s*.723,y,1.879+pull,.197,.117,.542,bronze,49)
    }
  }
}
// At the fire room the north drain and the customs stair are visible
// together. A mantle and split flue keep both approaches unobstructed.
function hearthAndCustoms(parts){
  const {m,kit,cube,drum,disc,hoop,gem,hall,front,cage,chain,pillar,pendant,sign,
    rack,cask,curtain,swirl}=parts
  const metal=m.bronze
  const fire=front(11.4,-44.8,-520.6)
  fire(cube,m.stone,0,4.631,1.059,10.672,9.262,1.734,slate,103)
  fire(kit.ogive,m.plain,0,.183,1.978,3.771,6.064,.076,ink,81)
  fire(kit.archivolt,m.edge,0,.188,2.289,3.861,6.143,.587,salt,88)
  fire(kit.giltRib,metal,0,.186,2.364,3.695,6.182,.141,gold,86)
  fire(kit.slab,m.edge,0,.251,2.181,8.827,.479,1.668,ash,89)
  fire.foot(0,1.633,5.494,1.443,8.229)
  for(const s of sides){
    const x=s*4.427
    pillar(fire,x,2.172,.588,6.138)
    fire(kit.volute,metal,x,4.274,2.671,1.314,1.694,.217,brass,68,s>0?PI:0)
    fire(kit.urn,metal,x,6.748,2.112,2.851,3.247,2.887,bronze,84)
    fire(drum,metal,x,8.528,2.106,.334,1.576,.335,bronze,84)
    cage(fire,x,1.938,2.569,1.329)
    for(const u of [5.937,6.819,7.673]){
      const a=u*5.741,r=.191+.176*Math.abs(sin(a))
      for(let j=0;j<4;j++){
        const z=1.911+.206*sin(a+j)
        fire(drum,m.plain,u*s,.314+r*2*j,z,r,1.428,r,walnut,55,0,quarter)
        fire(disc,m.plain,u*s,.314+r*2*j,z+.734,r*.824,r*.824,1,oak,54)
        fire(hoop,metal,u*s,.314+r*2*j,z+.617,r,r,.61,bronze,51)
      }
    }
    fire.foot(6.742*s,1.842,1.379,1.218,2.793)
    fire(curtain,m.cloth,s*6.732,3.522,1.811,2.519,4.744,.328,0xe59e8e,78)
    fire(cube,metal,s*6.728,8.29,1.763,3.567,.137,.172,brass,81)
  }
  fire(cube,m.trim,0,6.329,1.976,11.781,.682,2.118,salt,111)
  fire(cube,metal,0,6.763,2.91,11.856,.163,.363,gold,77)
  fire(kit.crownMark,metal,0,6.782,1.994,1.838,1.841,.196,gold,84)
  fire(kit.jewel,m.glow,0,7.424,2.115,.279,.424,.274,ruby,102)
  for(let i=-10;i<=10;i++){
    const x=i*.278,h=2.887*(1-.032*Math.abs(i))+.647*sin(i*1.877)
    fire(swirl,m.flame,x,.431,2.426,.333,h,.31,i%3?0xe95e25:flame,93,i*1.119,0,.126*sin(i*2.326))
    fire(swirl,m.flame,x+.094,.412,2.587,.176,h*.53,.234,0xffca72,81)
    if(i%2===0){
      fire(cube,metal,x,.978,2.959,.101,1.286,.097,iron,68)
      fire(kit.grilleSpike,metal,x,1.507,2.954,.967,1.351,.911,brass,64)
    }
  }
  for(const t of [.617,1.167])fire(cube,metal,0,t,2.971,6.817,.116,.164,bronze,69)
  for(const x of [-1.712,1.712])fire.light(x,1.918,2.853)
  const circle=hall(518)
  for(const r of [4.284,4.846])circle(hoop,metal,0,.032,0,r,r,.673,gold,86,0,quarter)
  for(let i=0;i<16;i++){
    const a=i*PI/8
    circle(kit.star,metal,4.582*sin(a),.048,4.582*cos(a),.113,.193,.194,brass,81,a,-quarter)
  }
  const stairhead=front(26.6,-44.8,-516.8,-quarter),water=front(0,-44.8,-520.6)
  for(const s of sides){
    cage(stairhead,s*2.481,5.489,1.228,1.155)
    chain(stairhead,s*2.481,9.152,1.228,2.123)
    cage(water,s*2.458,3.012,1.171,1.117,ice)
    chain(water,s*2.458,9.181,1.171,4.624)
  }
  eagleMark(parts,stairhead,0,7.386,1.364,.971)
  water(kit.moon,metal,0,7.586,1.146,1.242,1.22,.451,salt,95,0,0,.802)
  water(gem,m.glow,0,7.661,1.347,.322,.791,.241,ice,91)
  // Wall-mounted freight cradle with the road turning north beneath it.
  const lift=hall(528)
  for(const s of sides){
    const x=s*6.397
    for(const v of [-7.6,0,7.6]){
      lift(kit.clusteredPier,m.edge,x,0,v,.526,9.672,.481,slate,96)
      lift.foot(x,v,.537,.496,9.719)
      for(const d of [1.983,4.663,7.238])lift(kit.abacus,metal,x,d,v,.643,.184,.541,brass,69)
      lift(kit.ratchet,metal,x,5.347,v+.416,2.278,2.278,2.493,bronze,71)
      lift(kit.star,m.glow,x,5.347,v+.581,.323,.473,.132,ruby,72)
      if(s>0)lift(drum,metal,0,7.612,v,.189,13.661,.189,bronze,75,0,0,quarter)
    }
    lift(cube,m.plain,s*2.089,5.877,0,.264,.319,8.997,oak,73)
    for(const v of [-3.8,3.8])chain(lift,s*2.093,9.261,v,3.859,1.133)
  }
  for(let j=-5;j<=5;j++)lift(cube,m.plain,0,5.438,j*.711,4.618,.211,.658,oak,79)
  for(const s of sides)cask(lift,1.061*s,6.623,0,1.068)
  const shattered=hall(529)
  for(let i=0;i<10;i++){
    const a=i*2.396,z=-5.971+.367*sin(a)
    shattered(cube,m.plain,2.138*cos(a),.32+i*.089,z,.351,.194,1.626+1.691*Math.abs(cos(a)),oak,53,a,.124*i,.176*i)
  }
  shattered.foot(0,-5.901,3.657,1.698,3.454)
  shattered(hoop,metal,0,1.419,-5.664,1.282,1.219,2.928,bronze,76,0,.207,.821)
  shattered(hoop,metal,.912,1.094,-5.447,.913,.876,2.131,brass,71,.842,.323,.166)
  const chute=hall(530)
  for(const x of [1.31,5.418]){
    chute(cube,m.plain,x,5.859,0,.441,.764,20.22,walnut,89,0,-.241)
    chute(cube,metal,x,6.307,0,.418,.106,20.118,brass,81,0,-.241)
  }
  for(let i=-5;i<=5;i++){
    const z=i*1.687,y=5.994+.241*z
    chute(cube,m.plain,3.364,y,z,4.841,.268,1.561,oak,75,0,-.241)
    if(i%3===0)cask(chute,3.367,y+1.226,z,1.022,false,-.241)
  }
  // The lower tax counter is the first large eagle before the postern.
  const desk=front(64.6,-26.88,-573.8)
  desk(kit.ogive,m.plain,0,.188,1.142,5.519,8.994,.161,ink,101)
  desk(kit.archivolt,m.edge,0,.213,1.541,5.558,9.132,.792,salt,93)
  desk(kit.giltRib,metal,0,.29,1.572,5.573,9.114,.126,brass,91)
  desk.foot(0,1.186,5.961,.469,9.26)
  for(const s of sides){
    pillar(desk,s*4.741,1.847,.616,8.883)
    cage(desk,s*4.709,2.116,2.416,1.327)
    chain(desk,s*3.179,7.853,2.321,4.811,1.252)
    pendant(desk,s*3.179,3.149,2.321,.928)
    desk(kit.pennon,m.plain,s*3.594,1.017,1.637,1.166,5.778,.431,sealed,79)
  }
  desk(hoop,metal,0,4.91,1.568,2.973,2.973,3.192,brass,89)
  desk(disc,m.ruby,0,4.91,1.513,2.906,2.906,1,salt,94)
  eagleMark(parts,desk,0,4.366,1.741,1.934)
  const counter=hall(531)
  counter(kit.altar,m.edge,0,0,-3.8,3.429,1.108,1.554,ash,81)
  counter(cube,m.plain,0,1.28,-3.8,5.738,.182,2.763,walnut,86)
  counter.foot(0,-3.8,2.887,1.442,2.551)
  for(let i=-2;i<=2;i++){
    const x=.87*i
    for(let j=0;j<3;j++){
      counter(kit.slab,m.plain,x,1.413+j*.073,-3.84,.632,.071,.891,j===2?sealed:salt,57,.116*i*j)
      if(j===2)counter(kit.star,metal,x,1.603,-3.81,.193,.206,.174,gold,42,.216*i,-quarter)
    }
    if(i%2===0)counter(kit.urn,metal,x,1.398,-4.697,.833,.931,.863,brass,52)
  }
  for(const s of sides)cage(counter,s*2.486,1.337,-3.706,.79)
  // The low flight passes the shaft lights. Empty hooks in the upper
  // repository show that the cast iron keys have already been removed.
  const crack=hall(532)
  for(let i=-5;i<=5;i++){
    const u=i*.738
    crack(cube,m.plain,u,9.032,0,.628,.206,20.841,ink,74)
    if(i%3)crack(cube,m.glow,u,8.894,0,.18,.143,17.463,ice,72)
  }
  for(const v of [-5.796,5.796])crack(cube,metal,0,8.649,v,11.614,.291,.286,bronze,69)
  const keys=front(34.2,-17.92,-589)
  for(const s of sides){
    pillar(keys,s*5.947,1.168,.747,9.092)
    cage(keys,s*5.957,1.686,1.938,1.208)
    keys.foot(s*5.947,1.913,.561,.604,3.482)
  }
  keys(cube,m.plain,0,4.144,.913,10.893,7.45,.291,walnut,91)
  keys.foot(0,1.091,5.479,.611,7.957)
  for(let j=0;j<2;j++){
    const y=6.718-3.19*j
    keys(cube,metal,0,y,1.113,11.146,.324,.477,bronze,79)
    for(let i=-4;i<=4;i++){
      const x=i*1.137
      keys(kit.eyelet,metal,x,y,1.419,1.336,1.368,1.696,brass,61)
      if((i+2*j)%3===1)continue
      const h=1.136+.466*Math.abs(sin(i*j*2.369))
      keys(hoop,metal,x,y-.407,1.593,.296,.302,1.559,gold,77)
      keys(drum,metal,x,y-.647-h*.5,1.603,.049,h,.051,brass,58)
      for(const k of [0,.27])keys(cube,metal,x+.164,y-.587-h+k,1.609,.386,.119,.131,gold,57)
      keys(kit.jewel,m.glow,x,y-.411,1.637,.074,.088,.128,ruby,67)
    }
  }
  const privateStore=front(95,-26.88,-562.4,-quarter)
  for(const x of [-7.6,-3.8,0,3.8,7.6]){
    rack(privateStore,x,1.874,3,.814)
    if(x%7.6)sign(privateStore,x,6.614,1.741,1.011)
    else cage(privateStore,x,5.394,1.892,.896)
  }
}
