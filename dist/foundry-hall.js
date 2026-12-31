import * as T from './vendor/three.js'
import {PI,sin,cos,V,grid,tube,fade,join} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'

const sides=[-1,1],q=PI/2,bay=7.6,X=i=>380+i*bay,Z=j=>-942.4-j*bay
const iron=0x393143,bronze=0xa46035,gold=0xf5ba69,ash=0x747b97,silver=0xc3d1e3,coal=0x424861
const fire=new T.Color(4.8,.92,.085),ember=new T.Color(1.21,.19,.022),ice=new T.Color(.42,1.31,2.54)
const hall=t=>t?.zone.kind==='hall'&&!t.step
// A sightline through the open doors can span 39 bays. Include half a
// floor strip (up to 7.5 bays) because distances use the instance centre.
export const shellRange=366

// The two dies have separate cheek plates. Looking up between them exposes
// the cast inner skin and the lifting beams above the crown.
function casting({put,m,kit,cube,box,ring}){
  const z=Z(12)
  const shell=[[12.9,13],[13,13.6],[12.8,14.7],[11.5,16.1],[10.6,17.4],[9.2,21],
    [8.3,26],[7.6,34],[7.4,38],[7,39.5],[6,40.7],[4,41.4],[2.6,42],[0,42]]
  const lathe=(profile)=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32,0,PI)
  const lip=lathe([[11.53,13],[12.9,13]])
  const inner=shell.map(([r,y])=>[Math.max(0,r-1.37),y-Math.max(0,y-38)*.33]).reverse()
  const walls=join([lathe(shell),lathe(inner)])
  const rim=new T.Shape()
  for(const [i,[r,y]] of shell.entries())rim[i?'lineTo':'moveTo'](r,y)
  for(const [r,y] of inner)rim.lineTo(r,y)
  const cheek=new T.ShapeGeometry(rim)
  const edges=join([lip,cheek.clone().rotateY(q),cheek.rotateY(-q)])
  const band=new T.TorusGeometry(1,.017,4,26,PI).rotateZ(-q).rotateX(q)
  const link=new T.TorusGeometry(.68,.133,4,10).scale(1,1.46,1)
  for(const s of sides){
    const x=380+s*3.24,r=s>0?0:PI,p=front(put,x,0,z,r)
    p(walls,m.bronze,0,0,0,1,1,1,0x986246,0,0,0,180)
    for(const [y,a] of [[13.51,11.52],[17.4,9.16],[21,7.74],[26,6.87],[34,6.18],[38,5.99]]){
      p(band,m.glow,0,y,0,a,7,a,y<20?fire:ember,0,0,0,125)
    }
    for(const d of sides){
      for(let i=1;i<shell.length;i++){
        const [a,y]=shell[i-1],[b,Y]=shell[i],h=Math.hypot(Y-y,a-b)
        p(cube,m.glow,-.05,(Y+y)/2,d*(a+b)/2,.26,h+.06,.25,fire,0,Math.atan2(d*(b-a),Y-y),0,178)
        p(cube,m.bronze,.39,(Y+y)/2,d*((a+b)/2+.11),.78,h+.17,.36,gold,0,Math.atan2(d*(b-a),Y-y),0,169)
      }
      const u=x+3.25*s,v=z+3.72*d
      put(ring,m.bronze,u,41.22,v,1.5,1.53,10,gold,0,0,0,148)
      for(let j=0;j<11;j++)put(link,m.bronze,u,43.02+j*1.49,v,1,1,1,bronze,q*j,0,0,152)
    }
    p(edges,m.glow,0,0,0,1,1,1,ember,0,0,0,180)
    for(const [y,a] of [[13.26,13],[14.41,12.94],[17.34,10.7],[21,9.23],[21.66,9.13],[34,7.64],[34.68,7.58],[38,7.43],[39.5,7.07]]){
      p(band,m.bronze,0,y,0,a,10,a,gold,0,0,0,175)
    }
    for(let i=0;i<12;i++){
      const a=r+PI*(i+.5)/12,bayFace=front(put,x,0,z,a)
      bayFace(kit.garnet,m.glow,0,13.47,13.03,.29,.69,.27,i%3===1?fire:ember,0,0,0,151)
      bayFace(kit.crownMark,m.bronze,0,35.11,7.69,.82,2.36,.41,gold,0,-.061,0,135)
      if(i%3!==1)continue
      bayFace(kit.giltRib,m.bronze,0,21.21,7.34,2.77,12.17,.38,gold,PI,.128,0,126)
      bayFace(kit.giltRib,m.bronze,0,21.21,9.17,3.21,12.17,.67,gold,0,-.128,0,166)
      bayFace(kit.escutcheon,m.bronze,0,23.48,9.01,.69,7.41,.54,gold,0,-.129,0,134)
      for(const d of sides)bayFace(d>0?kit.pinion:kit.leftPinion,m.bronze,0,26.44,8.83,1.88,4.18,.92,gold,0,-.118,0,125)
      bayFace(kit.garnet,m.glow,0,25.63,9.06,.32,3.24,.36,ember,0,-.118,0,164)
      bayFace(kit.sun,m.bronze,0,19.06,10.27,1.54,1.94,1.6,gold,0,-.34,0,128)
    }
  }
  put(kit.ratchet,m.bronze,380,57.11,z,12.62,12.62,9,gold,0,q,0,124)
  put(kit.garnet,m.glow,380,54.21,z,1.16,3.47,1.16,fire,0,0,0,121)
  for(const d of sides){
    box(380,58.47,z+d*3.72,38.21,2.02,1.07,m.bronze,iron,0,176)
    box(380,57.55,z+d*3.72,38.21,.28,1.46,m.bronze,gold,0,176)
  }
}

function cage({scene,stage,layout,kit,m,cube,drum,ring}){
  const {actor,finish}=mechanisms({scene,moving,place})
  const z=Z(6),control={get open(){return !!layout.survey.liftOpen}}
  const car=actor('悬笼',380,0,z,0,control,165,2.3,(mat,t)=>mat.makeTranslation(0,5.1*(1-fade(t,0,1)),0))
  const fence=actor('井唇挡栅',380,0,Z(5.5),0,control,150,2.3,(mat,t)=>mat.makeTranslation(0,-1.76*fade(t,.68,1),0))
  for(const y of [.09,1.05])fence(cube,m.bronze,0,y,0,5.2,.11,.12,gold)
  for(let k=-5;k<=5;k++){
    fence(cube,m.bronze,k*.47,.56,0,.054,1.12,.074,iron)
    fence(kit.grilleSpike,m.bronze,k*.47,1,0,.74,.88,.74,gold)
  }
  car(drum,m.bronze,0,-.28,0,3.74,.56,3.74,iron)
  car(cube,m.bronze,0,-.16,3.52,4.34,.32,.68,iron)
  for(const [y,r] of [[-.53,3.65],[-.09,3.69],[.03,2.74],[4.42,3.45],[4.79,3.56],[5.09,3.49],[6.55,1.41]]){
    car(ring,m.bronze,0,y,0,r,r,2.18,gold,0,0,q)
  }
  car(drum,m.bronze,0,4.72,0,3.44,.55,3.44,iron)
  car(drum,m.bronze,0,6.67,0,1.43,.44,1.43,iron)
  car(drum,m.bronze,0,18.25,0,.21,23,.21,gold)
  car(kit.garnet,m.glow,0,-1.72,0,.32,1.21,.32,fire)
  car(kit.ratchet,m.bronze,0,-.61,0,5.6,5.6,1.53,gold,0,0,q)
  car(ring,m.bronze,0,-.61,0,2.88,2.88,1.9,gold,0,0,q)
  car(kit.abacus,m.bronze,0,-.99,0,.77,.41,.77,gold)
  for(let i=0;i<12;i++){
    const a=(i+.5)*PI/6,b=i*PI/6
    const radial=(g,mat,y,r,w,h,d,c,t=a,rx=0)=>car(g,mat,r*sin(t),y,r*cos(t),w,h,d,c,0,t,rx)
    radial(kit.clusteredPier,m.bronze,.01,3.39,.102,4.51,.102,gold)
    radial(kit.pinnacle,m.bronze,4.93,3.39,.17,.95,.17,gold)
    radial(kit.garnet,m.glow,4.45,3.53,.14,.59,.14,fire)
    radial(kit.archivolt,m.bronze,3.18,3.34,.87,1.38,.15,gold,b)
    radial(cube,m.bronze,5.77,2.32,.131,2.66,.136,gold,a,-.99)
    if(i===0)continue
    for(const y of [.12,1.16])radial(cube,m.bronze,y,3.29,1.8,.088,.11,gold,b)
    radial(kit.tracery,m.bronze,.14,3.35,.85,1.03,.15,gold,b)
    radial(kit.escutcheon,m.bronze,.66,3.42,.33,.86,.11,gold,b)
  }
  const animate=finish()
  return (dt,pos)=>animate(dt,pos,stage.value)
}

function well({layout,kit,put,m,box,cube,drum,lanterns}){
  const bars=join(Array.from({length:17},(_,k)=>new T.BoxGeometry(.061,.87,.08).translate((k-8)*.435,.557,0)))
  for(const e of layout.walls){
    const {cell,nx,nz,x,z,angle,port}=e
    if(!hall(cell)||Math.abs(cell.i+nx)>1||Math.abs(cell.j-nz-7)>1)continue
    e.open='well'
    const p=front(put,x,0,z,angle)
    // Keep the shaft lining at -20 m, but recess its cap below the paving at 0.
    const cap=-.04,bottom=-20
    p(cube,m.stone,0,(bottom+cap)/2,-.33,bay,cap-bottom,.65,coal,0,0,0,112)
    p(cube,m.bronze,0,-.39,0,bay,.68,.51,bronze)
    if(!port){
      p(bars,m.bronze,0,0,0,1,1,1,iron)
      for(const y of [.14,1.06])p(cube,m.bronze,0,y,0,bay,.13,.14,gold,0,0,0,126)
      for(const u of [-2.92,-1.46,0,1.46,2.92]){
        p(kit.giltRib,m.bronze,u,.13,0,.71,.84,.11,gold,0,0,0,49)
      }
    }
    for(const d of sides){
      const k=port?2.64:3.75
      if(port)for(const y of [.14,1.06])p(cube,m.bronze,d*3.22,y,0,1.19,.126,.14,gold)
      p(kit.clusteredPier,m.bronze,d*k,0,0,.139,1.34,.139,bronze)
      p(kit.garnet,m.glow,d*k,1.2,0,.129,.39,.14,fire,0,0,0,124)
      if(port){
        p(kit.pinnacle,m.bronze,d*k,.99,0,.221,1.57,.22,gold)
        p(kit.garnet,m.glow,d*k,1.43,-.14,.19,.74,.14,ice)
      }
      p(drum,m.bronze,d*2.41,-10,.46,.45,20,.45,bronze)
      for(const y of [-15,-8,-3])p(drum,m.bronze,d*2.41,y,.46,.53,.32,.53,gold)
    }
    p(cube,m.glow,0,-12,.03,3.85,12,.07,ember)
    p(kit.tracery,m.edge,0,-18,.26,1.87,14,.21,iron)
    lanterns.push(V(x,-.21,z))
  }
  box(380,-19.9,Z(7),22.8,.24,22.8,m.tide,fire,0,102)
  box(380,54,Z(6),38.26,1.78,1.54,m.bronze,iron,0,162)
  put(drum,m.bronze,380,40,Z(6),.42,29,.42,bronze,0,0,0,163)
  for(const d of sides){
    put(kit.ratchet,m.bronze,380+d*2.49,53.39,Z(6)+.78,6,6,11,gold,0,0,0,153)
    put(drum,m.bronze,380+d*3.73,18.7,Z(6),.14,70.61,.14,bronze,0,0,0,128)
  }
}

function envelope({layout,kit,put,m,box,cube,plane}){
  for(const e of [...layout.walls,...layout.arches]){
    const {x,z,cell,other,nx,door,port,angle}=e,t=hall(cell)?cell:hall(other)?other:null
    if(!t||e.open==='well')continue
    const r=cell===t?angle+PI:angle,p=front(put,x,0,z,r)
    const bottom=door||port?12:0
    // Room 34 crosses over the last two bays of the hall.
    const bridge=nx&&Math.abs(t.i)===6&&t.j>=15
    const top=bridge?26.88:62
    p(cube,m.stone,0,(bottom+top)/2,0,7.61,top-bottom,.72,ash,0,0,0,shellRange)
    if(bridge)p(cube,m.stone,0,50.44,0,7.61,23.12,.72,ash,0,0,0,shellRange)
    p(cube,m.edge,0,12.49,.17,bay,.89,1.24,silver,0,0,0,156)
    p(cube,m.bronze,0,12.12,.72,bay,.22,.21,bronze,0,0,0,154)
    if(!bottom){
      p(kit.ogive,m.bronze,0,.34,.41,2.64,10.93,.14,iron)
      p(kit.archivolt,m.edge,0,.34,.69,2.69,10.93,.28,silver)
      p(kit.giltRib,m.bronze,0,.34,.79,2.7,10.93,.12,gold)
      const panel=Math.abs(t.i+3*t.j)%4
      if(panel===0){
        p(kit.trefoil,m.glow,0,.34,.55,2.7,10.93,.11,ember)
        p(kit.crownMark,m.bronze,0,2.4,.57,1.97,4.19,.17,gold)
      }else if(panel===2){
        p(kit.pennon,m.plain,0,1.45,.48,1.86,6.9,.49,0x87172b)
        p(cube,m.bronze,0,8.41,.47,4.24,.13,.13,gold)
        p(kit.sun,m.bronze,0,5.48,.56,1.21,1.75,.48,gold)
      }else{
        p(kit.ogive,panel===3?m.ruby:m.glass,0,.44,.46,2.38,10.21,.041,silver)
        p(kit.tracery,m.bronze,0,.44,.568,2.39,10.23,.088,bronze)
        p(kit.trefoil,m.glow,0,.44,.51,2.38,10.22,.045,panel===3?ember:ice)
      }
    }
    // The reverse of the bell chamber is visible at eye level on the upper
    // walks. Leave both of the shoulder-bridge mouths open all the way up.
    const back=front(put,x,0,z,r+PI)
    const foot=bridge?39.15:28.16,span=54.62-foot
    const bayNo=Math.abs(t.i*5+t.j*7)
    back(cube,m.edge,0,foot-.14,.317,bay,.445,.532,coal,0,0,0,279)
    back(kit.ogive,bayNo%4===0?m.ruby:m.glass,0,foot,.42,2.64,span,.07,silver,0,0,0,277)
    back(kit.tracery,m.bronze,0,foot,.49,2.65,span,.14,bronze,0,0,0,209)
    back(kit.archivolt,m.edge,0,foot,.633,2.76,span,.29,silver,0,0,0,276)
    back(kit.giltRib,m.bronze,0,foot,.68,2.77,span,.118,gold,0,0,0,219)
    back(kit.clusteredPier,m.edge,3.46,foot,.46,.371,62.15-foot,.391,silver,0,0,0,269)
    back(cube,m.edge,0,56.36,.66,bay,.69,1.26,silver,0,0,0,302)
    back(cube,m.bronze,0,55.92,.68,bay,.21,1.28,bronze,0,0,0,283)
    if(bayNo%3===0){
      back(kit.pennon,m.plain,0,foot+2.76,.524,1.42,span-7,.52,0x711c36,0,0,0,182)
      back(kit.crownMark,m.bronze,0,foot+span*.52,.593,1.06,2.49,.38,gold,0,0,0,181)
    }
    back(kit.escutcheon,m.bronze,0,56.19,.51,1.21,4.98,.33,bronze,0,0,0,265)
    back(kit.star,m.glow,0,59.27,.59,.39,1.23,.13,bayNo%2?ice:ember,0,0,0,219)
    if(bayNo%2===0)back(kit.pinnacle,m.edge,3.46,61.76,.27,1.27,8.49,1.33,silver,0,0,0,302)
    if(bridge)continue
    const y=14.3,h=28.1
    p(kit.ogive,m.glass,0,y,.45,2.93,h,.18,silver,0,0,0,188)
    p(kit.tracery,m.edge,0,y,.69,2.93,h,.27,coal,0,0,0,178)
    p(kit.trefoil,m.glow,0,y,.5,2.93,h,.15,ice,0,0,0,172)
    p(kit.archivolt,m.edge,0,y,.94,2.93,h,.32,silver,0,0,0,184)
    p(kit.clusteredPier,m.edge,3.78,0,.18,.54,45,.54,silver,0,0,0,170)
  }
  // Top of the internal stair opening where the step and floor share an id.
  box(380,34.5,Z(16.5),bay,55,.72,m.stone,ash,0,shellRange)
  put(kit.archivolt,m.edge,380,0,Z(16.5)+.91,3.52,7.36,1.32,silver,0,0,0,144)
  put(kit.giltRib,m.bronze,380,0,Z(16.5)+.98,3.55,7.36,.18,gold,0,0,0,134)
  put(kit.ratchet,m.bronze,380,9.27,Z(16.5)+.67,4.23,4.23,3.15,gold,0,0,0,129)
  put(kit.garnet,m.glow,380,8.1,Z(16.5)+1,.57,2.42,.51,ice,0,0,0,135)
  for(const s of sides){
    box(380+s*34.2,44.57,Z(8),30.44,1.14,129.2,m.stone,ash,0,187)
    box(380+s*19.4,53.22,Z(8),.8,18.5,129.2,m.stone,coal,0,188)
  }
  const vault=grid(24,8,(u,v)=>{
    const x=2*u-1,z=2*v-1
    return [19*x,18*Math.sqrt(1-Math.min(x*x,z*z)),z]
  })
  const rib=tube(Array.from({length:25},(_,k)=>[19*cos(PI*k/24),17.77*sin(PI*k/24),0]),.39,6,24)
  const spans=[-.5,1.5,3.5,5.5,7.5,9.5,13.5,16.5]
  for(const [k,j] of spans.entries()){
    const z=Z(j),half=(spans[k+1]-j)*3.8
    put(rib,m.edge,380,44,z,1,1,1,silver,0,0,0,186)
    if(half)put(vault,m.stone,380,44,z-half,1,1,half+.012,ash,0,0,0,188)
    for(const s of sides){
      const x=X(s*2.5),r=-s*q
      if(half){
        const a=Math.atan2(half,19),p=front(put,x,0,z-half,r)
        put(rib,m.edge,380,43.74,z-half,1/cos(a),1,1,silver,s*a,0,0,178)
        p(kit.archivolt,m.edge,0,9,.18,half-.73,33,1.42,silver,0,0,0,167)
        p(kit.giltRib,m.bronze,0,9,.38,half-.71,33,.18,gold,0,0,0,168)
        p(cube,m.edge,0,43.73,0,2*half,1.08,2.24,coal,0,0,0,164)
      }
      if(j<0||j>16)continue
      layout.block(x,z,2.04,2.04,44).layer=0
      put(kit.clusteredPier,m.edge,x,0,z,1.58,44,1.58,silver,r,0,0,164)
      for(const y of [0,1.34,10.6,27.3,42.74]){
        put(kit.abacus,m.bronze,x,y,z,1.95,.83,1.95,bronze,r,0,0,127)
        put(kit.abacus,m.bronze,x,y+.74,z,1.98,.17,1.98,gold,r,0,0,105)
      }
      for(const d of sides){
        put(plane,m.cloth,x,18.31,z+1.73*d,2.56,13.03,1,0xffffff,d>0?0:PI,0,0,143)
        put(d>0?kit.pinion:kit.leftPinion,m.bronze,x+d*.08,27.84,z+1.2,2.51,4.14,1.73,gold,0,0,0,149)
      }
      put(kit.escutcheon,m.bronze,x,26.75,z+1.97,1.21,3.98,.62,gold,0,0,0,142)
      put(kit.garnet,m.glow,x,27.41,z+2.17,.44,2.61,.4,ember,0,0,0,143)
    }
  }
}

function floor({layout,kit,m,box,put,plane,ring,disc,drum,cube,lanterns,flame}){
  for(const t of layout.tiles.values()){
    if(!hall(t))continue
    const {x,z,i,j}=t
    box(x,-.46,z,bay,.9,bay,m.stone,coal,0,185)
    put(plane,m.floor,x,0,z,bay,bay,1,Math.abs(i)<3?0x9cadc5:0x8491a7,0,-q,0,shellRange)
    if(!i&&(j<=5||j>13)||Math.abs(i)===4){
      for(const d of sides){
        box(x+d*1.72,.007,z,.36,.022,bay,m.bronze,iron,0,107)
        box(x+d*1.72,.02,z,.081,.012,bay,m.bronze,gold,0,102)
        put(kit.star,m.bronze,x+d*1.72,.027,z,.26,.59,.14,gold,0,-q,0,56)
      }
    }
  }
  put(disc,m.seal,380,.009,Z(12),13.37,13.37,1,0xc4a98e,0,-q,0,135)
  for(const a of [12.91,13.41,14.75]){
    put(ring,m.bronze,380,.022,Z(12),a,a,.42,gold,0,q,0,147)
  }
  for(let i=0;i<48;i++){
    const a=i*PI/24
    box(380+14.04*sin(a),.023,Z(12)+14.04*cos(a),i%4?.11:.31,.025,i%4?.56:1.02,i%4?m.bronze:m.glow,i%4?gold:ember,a,99)
  }
  for(const s of sides){
    for(const j of [.5,2.5,4.5,9.5,13.5,15.5]){
      const x=X(s*.5),z=Z(j)
      layout.block(x,z,.75,.75,2.51).layer=0
      put(kit.abacus,m.bronze,x,0,z,.73,.25,.73,bronze,0,0,0,118)
      put(kit.clusteredPier,m.bronze,x,.23,z,.39,1.4,.39,gold,0,0,0,118)
      put(kit.lampBell,m.bronze,x,1.85,z,1.92,1.34,1.92,bronze,0,PI,0,118)
      for(const d of sides)put(kit.pinnacle,m.bronze,x+d*.534,1.56,z,.107,.56,.128,gold,0,0,-d*.26,42)
      put(drum,m.glow,x,1.83,z,.51,.1,.51,ember,0,0,0,112)
      put(flame,m.flame,x,2.2,z,.27,.49,.27,fire,0,0,0,115)
      lanterns.push(V(x,2.4,z))
    }
    for(const j of [2.5,6.5,10.5,13.5]){
      const x=X(s*4.5),z=Z(j)
      layout.block(x,z,2.3,2.3,44).layer=0
      put(kit.abacus,m.bronze,x,0,z,2.24,.81,2.24,bronze,0,0,0,112)
      put(drum,m.bronze,x,1.71,z,1.83,2.05,1.83,iron,0,0,0,139)
      for(const y of [.88,2.44])put(drum,m.bronze,x,y,z,1.96,.24,1.96,gold,0,0,0,128)
      if(s>0){
        put(drum,m.glow,x,2.76,z,1.74,.12,1.74,ember,0,0,0,127)
        put(drum,m.glow,x,4.79,z,.39,4.12,.39,fire,0,0,0,147)
        put(drum,m.bronze,x,25.29,z,1.16,37.6,1.16,bronze,0,0,0,154)
        for(const y of [6.6,7.34,11,23,38])put(drum,m.bronze,x,y,z,1.42,.46,1.42,gold,0,0,0,126)
        lanterns.push(V(x,3.52,z))
      }else{
        const h=4+j*.73
        put(kit.clusteredPier,m.bronze,x,h,z,1.97,5.4,1.97,iron,0,0,0,147)
        for(const y of [h,h+4.72])put(kit.abacus,m.bronze,x,y,z,2.14,.71,2.14,gold,0,0,0,136)
        for(const d of sides){
          put(drum,m.bronze,x+d,22+h/2,z,.14,44-h,.14,bronze,0,0,0,151)
          put(kit.sun,m.bronze,x,h+2.7,z+d*1.92,1.35,1.35,1,gold,0,0,0,128)
        }
        put(kit.ratchet,m.bronze,x,40.61,z,7.21,7.21,13,gold,0,0,0,119)
      }
      for(const d of sides){
        put(cube,m.bronze,x+d*1.96,1.6,z,.23,1.87,.86,bronze)
        put(kit.garnet,m.glow,x+d*2.08,1.23,z,.13,1,.26,ember,d*q,0,0,106)
      }
    }
  }
}

export function buildHall(parts){
  floor(parts)
  well(parts)
  envelope(parts)
  casting(parts)
  return cage(parts)
}
