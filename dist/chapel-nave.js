import * as T from './vendor/three.js'
import {V,grid,tube,join,tau,PI,cos,sin} from './geometry.js'
import {chapelStonework,lanternZ} from './chapel-lantern.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'

const sides=[-1,1],bay=7.6,Z=j=>-326.8-j*bay
const midnight=0x343b56,ash=0x80879e,pearl=0xddd9d1,slate=0x596581,oak=0x452931
const gilt=0xeab473,brass=0xb68149,silver=0xbac9ed,black=0x211923,wine=0x931735
const candle=new T.Color(5.6,2.09,.43),ruby=new T.Color(3,.027,.107),frost=new T.Color(.54,1.06,2.18)
const street=31.36,choir=58.24,quarter=PI/2

// The bell is hollow. The lip turns inward and the vault of the casting
// closes above the clapper, so the player can stand under it and look up.
function eclipseBell({put,kit,m,scene,layout,stage,drum}){
  const z=Z(11),lip=72
  const bronze=new T.LatheGeometry([
    [.09,18],[2.27,18],[2.55,17.7],[3.86,17.3],[4.21,16.4],[4.28,14.9],
    [4.39,13.1],[4.75,9.2],[5.26,6.8],[5.91,4.36],[6.66,2.65],[7.97,.72],[8,.21],
    [7.73,0],[7.16,0],[6.95,.39],[6.93,.89],[6.17,2.16],[5.45,4.05],
    [4.81,6.62],[4.02,10.76],[3.85,14.4],[3.64,15.57],[2.16,16.51],[.09,16.51]
  ].reverse().map(p=>new T.Vector2(...p)),48)
  const hoop=new T.TorusGeometry(1,.023,5,48)
  const at=(g,mat,y,w,h,c)=>put(g,mat,0,y,z,w,h,w,c,0,0,0,352)
  at(bronze,m.bronze,lip,1,1,0x554349)
  for(const [h,r] of [[.32,8],[.86,7.91],[2.72,6.67],[3.31,6.4],[6.77,5.28],[13.1,4.42],[15.03,4.31],[17.33,3.88]]){
    put(hoop,m.bronze,0,lip+h,z,r,r,5.7,gilt,0,quarter,0,352)
  }
  const chain=new T.TorusGeometry(1,.161,5,10)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    const set=(g,mat,y,r,w,h,d,c,rx=0)=>put(g,mat,r*sin(a),lip+y,z+r*cos(a),w,h,d,c,a,rx,0,198)
    set(kit.archivolt,m.bronze,6.8,5.25,1.02,6.31,.46,brass,-.126)
    set(kit.garnet,m.bronze,7.42,5.1,.55,3.45,.49,gilt,-.163)
    set(kit.sun,m.bronze,4.91,5.93,.79,1.23,.92,gilt,-.28)
    set(kit.crownMark,m.bronze,14.46,4.4,.88,1.92,.41,brass,-.063)
    set(kit.garnet,m.glow,.91,7.92,.22,1.33,.22,candle,-.61)
    if(i%4!==2)continue
    for(let j=0;j<23;j++){
      const r=3.1+.23*j
      put(chain,m.bronze,r*sin(a),lip+18+j*1.97,z+r*cos(a),.82,1.42,.96,brass,a+j*quarter,0,0,192)
    }
  }
  at(drum,m.bronze,74.5,.47,31,brass)
  at(kit.abacus,m.bronze,59,1.38,1.63,gilt)
  // Separate facets reflect the light along the polished edges.
  const facets=[[0,.01],[3.42,1.63],[7.58,1.73],[10.11,1.08],[12.44,.06]]
  const facet=grid(1,4,(u,v)=>{
    const [y,w]=facets[v*4],a=tau*(u-.5)/8
    return [w*sin(a),y,w*cos(a)]
  })
  const glow=[new T.Color(1.27,.011,.032),ruby,new T.Color(.59,.001,.024),new T.Color(3.2,.21,.28)]
  for(let i=0;i<8;i++){
    const a=i*tau/8
    put(facet,m.glow,0,48,z,1,1,1,glow[i%4],a+.15,0,0,249)
    put(kit.garnet,m.bronze,1.76*sin(a),50.44,z+1.76*cos(a),.221,8.35,.24,brass,a,0,0,210)
    put(kit.lancetHood,m.bronze,1.68*sin(a),55.42,z+1.68*cos(a),.74,3.46,.36,gilt,a,-.18,0,213)
  }
  const bands=new T.TorusGeometry(1,.009,6,96)
  const zodiac=join(Array.from({length:48},(_,i)=>{
    const mesh=i%4?new T.BoxGeometry(.009,.018,.006):new T.OctahedronGeometry(.026)
    return mesh.translate(0,1,0).rotateZ(i*tau/48)
  }))
  const rings=[11.54,13.27,15].map((radius,i)=>{
    const points=moving(scene,zodiac,m.bronze,gilt,'zodiac')
    const orbit=moving(scene,bands,m.glow,candle,'eclipse')
    const scale=V(radius,radius,radius),matrix=new T.Matrix4()
    const tilt=new T.Matrix4().makeRotationX(quarter+.29+i*.11).scale(scale)
    return (t,pos)=>{
      orbit.visible=points.visible=!stage.value&&pos.y>24&&Math.hypot(pos.x,pos.z-z)<352
      if(!orbit.visible)return
      matrix.makeRotationY(t*(i===1?-.38:.26)+i*tau/3)
      matrix.multiply(tilt).setPosition(0,lip+3+i*3.9,z)
      place(orbit,matrix)
      place(points,matrix)
    }
  })
  let phase=0
  return (dt,pos)=>{
    if(!layout.chapel.devices[0].open)phase+=dt
    for(const turn of rings)turn(phase,pos)
  }
}

// True openings at the foot and at the high gallery. The lower part of
// the wheel is unglazed, exposing the avenue through the metal tracery.
function roseWindow({put,kit,m,box,cube,ring}){
  const z=-326,y=100.27
  const reveal=grid(64,1,(u,v)=>{
    const a=u*tau,x=sin(a),h=cos(a)
    const r=v?21.8/Math.max(Math.abs(x),Math.abs(h)):17.97
    return [r*x,r*h,0]
  })
  put(reveal,m.stone,0,y,z,1,1,1,ash,0,0,0,405)
  box(0,130.14,z,43.6,16.17,1.3,m.stone,slate,0,257)
  box(0,69.84,z,43.62,17.32,1.3,m.stone,slate,0,257)
  for(const [r,d,c] of [[18.77,.21,pearl],[17.86,.65,gilt],[16.94,.51,pearl],[7.36,.29,gilt],[2.51,.18,gilt]]){
    put(ring,c===gilt?m.bronze:m.edge,0,y,z-d,r,r,8,c,0,0,0,405)
  }
  for(let i=0;i<16;i++){
    const a=i*tau/16
    const petal=(g,mat,r,w,h,d,b,c)=>put(g,mat,r*sin(a),y+r*cos(a),z-d,w,h,b,c,0,0,-a,405)
    if(i<6||i>10)petal(kit.ogive,m.ruby,6.72,2.11,9.27,.22,.16,pearl)
    petal(kit.tracery,m.edge,6.72,2.11,9.27,.39,.31,slate)
    petal(kit.giltRib,m.bronze,6.72,2.11,9.27,.68,.15,gilt)
    petal(kit.trefoil,m.glow,6.72,2.11,9.27,.56,.078,i%2?candle:ruby)
    petal(cube,m.bronze,16.52,.27,2.62,.95,.54,gilt)
    if(i%2===0){
      petal(kit.archivolt,m.edge,1.58,1.59,6.34,.83,.61,pearl)
      petal(kit.garnet,m.glow,2,.31,1.74,1.37,.36,ruby)
    }
  }
  put(kit.sun,m.glow,0,y,z-1.42,2.57,2.57,.84,candle,0,0,0,405)
}

// Stone webs meet along the diagonal ribs. The 30.4 m crossing is
// double the usual bay depth and takes the load of the suspended bell.
function highVault({kit,put,m,box,layout,cube,plane}){
  const high=94.08,arches=[-.5,1.5,3.5,5.5,7.5,9.5,13.5,15.5,17.5,19.5,21.5,23.5,26.5,29.5,32.5,35.5,38.5]
  const crown=t=>Math.sqrt(1-t*t)
  const web=grid(16,10,(u,v)=>{
    const x=u*2-1,z=v*2-1
    return [19*x,22*crown(Math.min(Math.abs(x),Math.abs(z))),z]
  })
  const rib=tube(Array.from({length:23},(_,i)=>{
    const a=PI*(i/22-.5)
    return [19*sin(a),21.9*cos(a),0]
  }),.52,5,24)
  const diagonal=tube(Array.from({length:23},(_,i)=>{
    const a=PI*(i/22-.5)
    return [sin(a),21.87*cos(a),0]
  }),.019,5,24)
  for(const [index,j] of arches.entries()){
    const z=Z(j),span=(arches[index+1]-j)*bay
    // Only the real crossing has to support the distant lantern after the other bays fade.
    const crossing=Math.abs(z-lanternZ)<25
    put(rib,m.edge,0,112,z,1,1,1,pearl,0,0,0,257)
    if(span){
      put(web,m.stone,0,112,z-span/2,1,1,span/2,ash,0,0,0,crossing?1100:257)
      for(const s of sides){
        const len=Math.hypot(19,span/2)
        put(diagonal,m.edge,0,112,z-span/2,len,1,len,pearl,s*Math.atan2(span/2,19),0,0,235)
      }
      put(kit.abacus,m.bronze,0,132.53,z-span/2,1.65,1.67,1.65,gilt,0,0,0,219)
    }
    for(const s of sides){
      const x=s*19,r=-s*quarter
      const foot=j>=32.5?85.12:j>=19.5?choir:street
      // No pier crosses the south window walk or the choir stair.
      put(kit.clusteredPier,m.edge,x,foot,z,1.73,112-foot,1.73,pearl,r,0,0,crossing?1100:246)
      for(const y of [foot,46,56,74,110]){
        if(y<foot)continue
        put(kit.abacus,m.edge,x,y,z,2.2,1.74,2.2,ash,r,0,0,185)
        put(kit.abacus,m.bronze,x,y+1.4,z,2.24,.32,2.24,gilt,r,0,0,134)
      }
      layout.block(x,z,2.18,2.18,80).layer=foot
      if(j===1.5||j===3.5)layout.block(x,z,1.73,1.73,21).layer=high
      if(j<19.5&&j>0){
        put(plane,m.cloth,x-1.96*s,44.9,z,3.58,15.41,1,0xffffff,r,0,0,173)
        put(cube,m.bronze,x-1.87*s,52.71,z,4.51,.15,.23,gilt,r,0,0,168)
      }
      if(!span)continue
      const depth=z-span/2
      const layer=(g,mat,y,d,w,h,b,c,range=257)=>put(g,mat,x-s*d,y,depth,w,h,b,c,r,0,0,range)
      const wide=span*.458,lower=j>=19.5?choir:street
      if(j<26.5){
        layer(kit.spandrel,m.stone,lower,.45,wide,(76-lower)/1.07,1.37,slate)
        layer(kit.archivolt,m.edge,lower,.98,wide,(76-lower)/1.07,2.12,pearl)
        layer(kit.giltRib,m.bronze,lower,1.12,wide,(76-lower)/1.07,.27,gilt,158)
      }
      layer(cube,m.edge,76,0,span,2.6,2.53,pearl)
      if(j>=32.5){
        layer(cube,m.stone,119,-1.49,span,36,1.28,slate)
        layer(kit.archivolt,m.edge,85,0,wide,16,1.08,pearl)
        layer(kit.giltRib,m.bronze,85,.37,wide,16,.25,gilt)
        for(const side of sides)layer(kit.ogive,m.ruby,104,side*.81,wide*.7,22,.32,pearl)
        layer(kit.tracery,m.edge,104,1.1,wide*.7,22,.62,ash)
        continue
      }
      if(j===1.5){
        layer(cube,m.stone,85,-1.49,span,18,1.28,slate)
        layer(kit.spandrel,m.stone,high,.45,7.06,20,1.37,slate)
        layer(kit.archivolt,m.edge,high,.81,7.06,20,2.11,pearl)
        layer(cube,m.stone,125,-1.49,span,21,1.28,slate)
        const q=front(put,x+s*2.26,high,depth,s*quarter)
        q(kit.archivolt,m.edge,0,0,.14,7,20.1,2.6,pearl)
        q(kit.giltRib,m.bronze,0,0,.31,7.07,20.33,.32,gilt)
        q(kit.ogive,m.glass,0,21,.09,4.73,16.2,.24,pearl)
        q(kit.regalLight,m.edge,0,21,.53,4.73,16.2,.41,ash)
        q(kit.trefoil,m.glow,0,21,.24,4.73,16.2,.06,candle)
        continue
      }
      layer(cube,m.stone,106,-1.49,span,60,1.28,slate,crossing?1100:257)
      const count=span>17?2:1
      for(let k=0;k<count;k++){
        const p=(g,mat,offset,d,c)=>put(g,mat,x-s*offset,78.6,depth+(k-(count-1)/2)*span/count,
          span*.395/count,47.48,d,c,r,0,0,252)
        p(kit.ogive,m.glass,-.68,.12,pearl)
        p(kit.trefoil,m.glow,-.46,.11,frost)
        p(kit.tracery,m.edge,-.14,.31,midnight)
        p(kit.archivolt,m.edge,.44,1.1,ash)
        p(kit.giltRib,m.bronze,.54,.15,gilt)
        const q=front(put,x+s*2.17,78.6,depth+(k-(count-1)/2)*span/count,s*quarter)
        const w=span*.395/count
        q(kit.ogive,m.glass,0,0,.095,w,47.48,.21,pearl,0,0,0,202)
        q(kit.tracery,m.edge,0,0,.53,w,47.48,.39,ash,0,0,0,202)
        q(kit.archivolt,m.edge,0,0,.85,w,47.48,1.29,pearl,0,0,0,202)
        q(kit.trefoil,m.glow,0,0,.22,w,47.48,.11,frost,0,0,0,202)
        q(kit.clusteredPier,m.edge,-span*.5/count,-4.4,.26,1.07,57,1.07,pearl,0,0,0,194)
        q(kit.pinnacle,m.edge,-span*.5/count,52.6,.26,1.36,10,1.36,ash,0,0,0,194)
      }
      // A low gallery roof, below the south rose walk.
      if(j<26.5)box(s*34.13,75.52,depth,30.61,1.31,span+.12,m.stone,ash,0,crossing?1100:249)
    }
  }
}

// Split the loft on the processional axis. The gap above the portal must
// stay open between the high bridge, the bell and the south rose.
function organ({put,box,kit,m,drum,cube}){
  const z=Z(26.5)
  const velvet=grid(28,8,(u,v)=>[(u-.5)*(1+.12*v-.29*sin(v*PI)),v-.18*(1-v)*sin(u*PI),sin(u*14*PI)+.25*cos(v*2*PI)])
  box(0,121,z,43.1,30,1.06,m.stone,midnight,0,279)
  for(const s of sides){
    box(s*13.72,88,z,15.68,36,1.06,m.stone,midnight,0,280)
    box(s*12.18,72.15,z+3.83,12.99,1.89,8.21,m.edge,ash,0,254)
    for(const y of [73.23,75.91])box(s*12.18,y,z+7.72,13.33,.33,.88,m.bronze,gilt,0,272)
    put(kit.archivolt,m.edge,0,95,z+s*.76,5.98,11.34,1.46,pearl,s<0?PI:0,0,0,216)
    put(kit.giltRib,m.bronze,0,95,z+s*.99,6.05,11.5,.23,gilt,s<0?PI:0,0,0,218)
    put(kit.clusteredPier,m.edge,s*5.97,choir,z,.46,38,.71,pearl,0,0,0,252)
    put(velvet,m.carpet,s*15.9,75,z+3.23,6.81,35.42,1.25,wine,0,0,0,257)
    for(const d of [4.54,12.21]){
      const x=s*d
      put(kit.clusteredPier,m.edge,x,choir,z+1.15,.98,13.68,.98,pearl,0,0,0,228)
      put(kit.abacus,m.bronze,x,69.33,z+1.15,1.71,1.77,1.71,gilt,0,0,0,221)
    }
  }
  for(const k of [-2,-1,1,2]){
    const x=k*5.35+Math.sign(k)*3.37,H=35-(Math.abs(k)-1)*8.9
    const depth=z+5.73-Math.abs(k)*.43
    put(kit.ogive,m.plain,x,73.5,depth-1.22,2.58,H+2,1.43,black,0,0,0,260)
    for(let j=-3;j<=3;j++){
      const u=x+j*.679,h=H-1-Math.abs(j)*1.76,d=depth-.163*Math.abs(j)
      put(drum,m.bronze,u,74+h/2,d,.321,h,.321,silver,0,0,0,258)
      box(u,77+.41*Math.abs(j),d+.33,.47,.75,.09,m.plain,black,0,225)
      box(u,76.57+.41*Math.abs(j),d+.33,.57,.111,.19,m.bronze,gilt,0,219)
      put(drum,m.glow,u+.167,74+h/2,d+.28,.028,h,.028,frost,0,0,0,179)
      for(const off of [74.7,78.98,73.55+h])put(drum,m.bronze,u,off,d,.356,.27,.356,gilt,0,0,0,225)
    }
    put(kit.archivolt,m.bronze,x,73.2,depth+.57,2.54,H+2,.87,gilt,0,0,0,253)
    put(kit.lancetHood,m.edge,x,72.84+H,depth+.32,3.21,5.45,1.1,pearl,0,0,0,249)
    put(kit.sun,m.glow,x,76+H,depth+.75,.92,1.61,.26,candle,0,0,0,251)
    put(kit.pinnacle,m.bronze,x,78.5+H,depth,.51,4.53,.51,gilt,0,0,0,247)
    put(velvet,m.carpet,x,68.61,z+8.33,5.18,4.46,.21,wine,0,0,0,255)
    put(kit.garnet,m.glow,x,66.67,z+8.57,.29,2.36,.33,ruby,0,0,0,249)
  }
  for(let i=-9;i<=9;i++){
    if(Math.abs(i)<4)continue
    const x=i*1.85
    put(kit.tracery,m.edge,x,73.46,z+7.91,.89,2.44,.43,pearl,0,0,0,138)
    if(i%3===0){
      put(kit.pinnacle,m.bronze,x,75.79,z+7.74,.51,2.44,.5,gilt,0,0,0,215)
      put(kit.garnet,m.glow,x,77.84,z+7.74,.19,1.2,.2,candle,0,0,0,224)
    }
  }
  put(kit.sun,m.glow,0,106.41,z+.97,2.37,2.37,.19,candle,0,0,0,255)
}

// The sanctuary and bridge share a single vault. Its transverse ribs
// clear the route from the high landing back to the bell and rose.
function apse({layout,put,m,kit,cube,box,craft}){
  const floor=layout.zones.get(44).h,deck=layout.zones.get(98).h
  const width=6.5*bay,span=3*bay,spring=109
  const crown=grid(24,1,(u,v)=>[width*cos(u*PI),29*sin(u*PI),span*(.5-v)])
  const rib=tube(Array.from({length:25},(_,i)=>[width*cos(i*PI/24),28.46*sin(i*PI/24),0]),.914,6,36)
  for(let j=38.5;j<=50.5;j+=3){
    const z=Z(j)
    put(rib,m.edge,0,spring,z,1,1,1,pearl,0,0,0,228)
    for(const s of sides){
      const x=s*width,face=-s*quarter
      put(kit.clusteredPier,m.edge,x,floor,z,1.22,spring-floor,1.22,pearl,face,0,0,172)
      for(const y of [floor,deck,107.4])put(kit.abacus,m.bronze,x,y,z,1.54,1.56,1.54,gilt,0,0,0,134)
      if(j===50.5)continue
      // At either end a vaulted side room passes through this plane.
      const sill=j===38.5||j===47.5?100:77.46,H=spring-sill
      const p=craft.at(x,sill,z-span/2,face)
      p(cube,m.stone,0,H/2,0,span,H+.12,.72,midnight,0,0,0,172)
      p(kit.ogive,m.glass,0,1,.41,8.19,H-2,.21,pearl,0,0,0,153)
      p(kit.tracery,m.edge,0,1,.76,8.19,H-2,.58,ash,0,0,0,151)
      p(kit.giltRib,m.bronze,0,1,.95,8.21,H-2,.17,gilt,0,0,0,147)
      p(kit.trefoil,m.glow,0,1,.68,8.19,H-2,.16,s<0?candle:frost,0,0,0,150)
    }
    if(j!==50.5)put(crown,m.stone,0,spring,z-span/2,1,1,1,ash,0,0,0,235)
  }
  // The choir screen rises either side of the stair. The clerestory
  // behind the library portal catches the eye from the first landing.
  for(const s of sides){
    box(33.16*s,119.5,Z(38.5),32.68,38.1,1.39,m.stone,midnight,0,161)
    box(30.4*s,119.5,Z(50.5),38.1,38.1,1.39,m.stone,midnight,0,269)
    for(const j of [38.5,50.5]){
      const p=craft.at(30.4*s,98,Z(j),j===38.5?PI:0)
      p(kit.archivolt,m.edge,0,3,.74,11.08,31,1.21,pearl,0,0,0,189)
      p(kit.ogive,m.ruby,0,3,.819,10.29,30,.28,wine,0,0,0,217)
      p(kit.regalLight,m.edge,0,3,.991,10.4,30,.427,gilt,0,0,0,167)
      p(kit.trefoil,m.glow,0,3,.982,10.4,30,.148,ruby,0,0,0,163)
    }
  }
  const end=Z(50.5)
  // Return both ends of the lower hall into the bridge abutments.
  box(0,81,Z(52),53.21,7.49,22.81,m.stone,midnight,0,176)
  box(0,81,Z(38.5),33.86,7.52,.86,m.stone,midnight,0,169)
  box(0,120,end,22.84,37,1.16,m.stone,midnight,0,460)
  box(0,94,Z(56.5)-1.02,23,19,.86,m.stone,midnight,0,470)
  for(let i=-1;i<=1;i++){
    const x=i*7.6,H=i?18:28
    put(kit.ogive,m.glass,x,103,end+.68,3.4,H,.27,pearl,0,0,0,469)
    put(kit.tracery,m.edge,x,103,end+.85,3.41,H,.33,gilt,0,0,0,455)
    put(kit.trefoil,m.glow,x,103,end+.77,3.4,H,.17,candle,0,0,0,446)
  }
  const soffit=grid(12,1,(u,v)=>[11.4*cos(PI*u),6.61*sin(PI*u)-7.47,83.6*(.5-v)])
  const tie=tube(Array.from({length:13},(_,i)=>[11.4*cos(PI*i/12),6.56*sin(PI*i/12)-7.54,0]),.167,5,14)
  put(soffit,m.edge,0,deck,Z(44),1,1,1,ash,0,0,0,132)
  for(let i=-5;i<=5;i++)put(tie,m.bronze,0,deck,Z(44+i),1,1,1,gilt,0,0,0,105)
  // Longitudinal arches carry the reading bays. A pair of illuminated
  // folios face the two aisles below. Their spines continue as pendants.
  for(const side of sides){
    const p=craft.at(11.4*side,deck,Z(44),side*quarter)
    p(cube,m.edge,0,-.92,0,83.61,1.73,.82,ash,0,0,0,168)
    for(const y of [-.32,-1.48])p(cube,m.glow,0,y,.43,83.61,.087,.07,candle,0,0,0,133)
    for(const s of sides){
      const x=34.2*s
      p(kit.clusteredPier,m.edge,x,-26.88,0,1.56,26.36,1.56,pearl,0,0,0,147)
      p.block(x,0,3.12,3.12,26.36).layer=floor
      p(kit.abacus,m.bronze,x,-20,0,1.9,1.2,1.9,brass,0,0,0,134)
      p(kit.garnet,m.glow,x,-11.3,1.46,.357,5.721,.194,candle,0,0,0,129)
    }
    p(cube,m.edge,0,-4.49,0,83.61,6.37,.78,slate,0,0,0,136)
    for(let i=-5;i<=5;i++){
      const d=i*bay
      p(kit.giltRib,m.bronze,d,-7.63,.449,3.73,5.8,.199,gilt,0,0,0,125)
      p(kit.star,m.glow,d,-4.26,.57,.49,.94,.137,candle,0,0,0,118)
    }
    p(cube,m.bronze,0,-7.53,0,83.61,.227,1.36,gilt,0,0,0,140)
    p(kit.archivolt,m.edge,0,-24.13,.15,33.42,16.66,1.48,pearl,0,0,0,146)
    p(kit.giltRib,m.bronze,0,-24.06,.75,33.55,16.63,.41,gilt,0,0,0,151)
    const book=p.offset(0,-2.5,bay+.14)
    for(const s of sides){
      const leaf=book.offset(s*4.091,0,0,-s*.16)
      leaf(cube,m.bronze,0,0,0,8.45,10.77,.49,brass,0,0,0,114)
      leaf(cube,m.plain,0,.092,.351,8.13,10.28,.41,pearl,0,0,0,110)
      craft.panel(leaf,s<0?5:6,0,.11,.568,7.94,10.08,0xffeed7,0,0,106)
      const cover=leaf.offset(0,0,-.272,PI)
      craft.panel(cover,8,0,0,0,7.91,10.34,0xe4c375,0,0,105)
      cover(kit.pinion,m.bronze,0,-1.46,.12,1.51,3.64,.73,gilt,0,0,0,87)
      leaf(kit.giltRib,m.bronze,0,-4.86,.64,3.908,9.842,.16,gilt,0,0,0,82)
      book(kit.garnet,m.glow,8.19*s,0,.83,.314,2.64,.27,candle,0,0,0,98)
      book.light(4.3*s,-.32,2.15)
    }
    book(cube,m.bronze,0,-2.84,.61,.284,15.7,.231,gilt,0,0,0,102)
    book(kit.garnet,m.glow,0,-10.36,.65,.6,3.94,.63,ruby,0,0,0,117)
    book(kit.sun,m.glow,0,5.89,.03,1.29,1.31,.18,candle,0,0,0,123)
  }
}

function screen({layout,put,m,kit,cube,box,craft}){
  const nave=t=>t?.zone.kind==='nave',rose=t=>t?.zone.kind==='rose'
  function rail(x,h,z,r){
    box(x,h+.97,z,7.6,.17,.31,m.bronze,gilt,r,145)
    box(x,h+.023,z,7.6,.049,.35,m.edge,ash,r,177)
    for(let i=-5;i<=5;i++){
      if(!x&&!i)continue
      put(kit.rail,m.edge,x+i*.69*cos(r),h+.051,z-i*.69*sin(r),.89,1.1,.89,pearl,r,0,0,49)
    }
  }
  for(const e of [...layout.walls,...layout.arches]){
    const {cell,other,x,z,angle:r,door,gate,port}=e
    // The eastern tribune crosses the transept. Its own floor and
    // windows close the upper storey, including above the gate.
    const tribune=e.h<choir-1&&layout.at(x-.1*e.nx,z-.1*e.nz,choir)?.id===97&&
      layout.at(x+.1*e.nx,z+.1*e.nz,choir)?.id===97
    const head=tribune?choir-.81:76
    if(gate||port){
      if(nave(cell)||nave(other)){
        const top=port?45.48:head-.26
        box(x,(e.h+12+top)*.5,z,bay,top-e.h-11.96,.66,m.stone,ash,r,212)
      }
      continue
    }
    if(rose(cell)||rose(other)){
      if(!door)rail(x,e.h,z,r)
      continue
    }
    const t=nave(cell)?cell:nave(other)?other:null
    if(!t||t.step)continue
    if(nave(cell)&&nave(other))continue
    const {h,i,j}=t
    const n=t===cell?1:-1,out=n*e.nz
    if(j===19&&out===-1||j===20&&out===1){
      if(j===20){
        rail(x,h,z,r)
        // End the screen just below the choir paving; its foot stays at street level.
        const cap=choir-.04
        box(x,(cap+street)/2,z,bay,cap-street,.96,m.stone,slate,r,232)
        put(kit.ogive,m.ruby,x,street+1,z+.63,2.87,22,.19,pearl,0,0,0,210)
        put(kit.tracery,m.edge,x,street+1,z+.91,2.87,22,.44,ash,0,0,0,210)
      }
      continue
    }
    if((j===-1||j===0)&&out===1&&Math.abs(i)<=2){
      if(j===0){
        box(x,46.19,z,bay,30,1.12,m.stone,ash,r,216)
      }else {
        box(x,53.36,z,bay,16.78,.86,m.stone,ash,r,228)
        put(kit.spandrel,m.stone,x,h,z+.26,3.16,12.92,.71,ash,PI,0,0,231)
        put(kit.archivolt,m.edge,x,h,z-.51,3.11,12.97,1.09,pearl,PI,0,0,186)
        put(kit.giltRib,m.bronze,x,h,z-.62,3.13,12.98,.21,gilt,PI,0,0,142)
        rail(x,h,z,r)
      }
      continue
    }
    if(Math.abs(i)===1&&j>=14&&j<=19&&n*e.nx===-i)continue
    if(e.stair&&!door)continue
    const p=front(put,x,h,z,t===cell?r+PI:r)
    const height=j===26&&out===-1&&!i?12:head-h
    const cut=door?8.5:0
    p(cube,m.stone,0,(cut+height)/2,0,7.62,height-cut,.72,slate,0,0,0,260)
    if(!tribune&&e.nx&&Math.abs(i)>=6){
      const q=front(put,x,66,z,t===cell?r:r+PI)
      q(kit.ogive,m.glass,0,0,.41,2.59,8.43,.16,pearl,0,0,0,133)
      q(kit.tracery,m.edge,0,0,.71,2.59,8.43,.21,ash,0,0,0,128)
      q(kit.archivolt,m.edge,0,0,1,2.59,8.43,.58,pearl,0,0,0,126)
      q(kit.clusteredPier,m.edge,3.72,-.6,.55,.64,10.72,.66,pearl,0,0,0,126)
      q(cube,m.edge,0,9.77,.43,bay,.62,1.87,pearl,0,0,0,154)
    }
    if(door){
      p(kit.spandrel,m.stone,0,0,.26,2.57,8,.68,ash)
      for(const s of sides)p(cube,m.stone,s*3.4,4.25,0,.85,8.5,.75,ash)
      p(kit.archivolt,m.edge,0,0,.68,2.61,8.08,1.25,pearl)
      p(kit.giltRib,m.glow,0,0,.74,2.61,8.08,.19,frost)
      p(kit.garnet,m.glow,0,8.5,.91,.38,1.97,.34,candle)
    }
    const heightLeft=height-cut
    if(heightLeft<11)continue
    if(t.id===1)continue // The workshop windows rise from the instrument benches.
    const leaded=!door&&heightLeft>24
    const bottom=leaded?13.956:cut+1.92,H=height-bottom-2.25
    if(!door){
      const a=craft.at(x,h,z,t===cell?r+PI:r)
      if(leaded){
        const motif=(Math.abs(i)*3+j)%4
        if((j+i)%3===0){
          for(const s of sides)craft.window(a,motif,1.31*s,2.417,.434,2.21,9.628)
        }else craft.window(a,motif,0,2.417,.434,4.72,10.362)
        p(cube,m.trim,0,13.414,.519,7.61,.428,1.071,pearl)
        for(const s of sides){
          p(kit.clusteredPier,m.edge,3.481*s,0,.66,.312,13.448,.328,ash)
          for(const y of [.25,2.014,12.693])p(kit.plinth,m.bronze,3.481*s,y,.66,.442,.201,.416,gilt,0,0,0,47)
        }
      }
      p(craft.timber,craft.inlay,0,.822,.433,7.584,1.472,.244,pearl)
      for(let u=-2;u<=2;u++)craft.panel(a,8,u*1.421,.803,.569,1.377,1.354,pearl,0,0,46)
      p(cube,m.bronze,0,1.56,.544,7.61,.084,.231,gilt)
    }
    p(kit.ogive,m.glass,0,bottom,.44,2.77,H,.21,pearl,0,0,0,229)
    p(kit.tracery,m.edge,0,bottom,.84,2.77,H,.38,midnight,0,0,0,207)
    p(kit.archivolt,m.edge,0,bottom,1.12,2.77,H,.64,ash,0,0,0,167)
    p(kit.trefoil,m.glow,0,bottom,.61,2.77,H,.08,frost,0,0,0,220)
    p(cube,m.edge,0,bottom-.22,.59,6.12,.52,1.38,pearl)
  }
  for(const s of sides){
    // The bottom of the inclined stair is open masonry, the upper
    // gallery has a continuous soffit and cannot leak into the crypt.
    put(cube,m.stone,s*3.8,(choir+street)/2-1.35,Z(16.5),.59,2.15,53.01,ash,0,Math.atan2(choir-street,45.6),0,143)
    box(s*60.8,75.53,Z(11.5),22.81,1.41,30.42,m.stone,slate,0,245)
  }
  box(0,61.17,Z(-1),23.18,1.21,8.51,m.stone,ash,0,235)
  box(0,61.17,-324.78,43,1.21,4.2,m.stone,ash,0,235)
  for(let i=-2;i<=2;i++){
    const x=i*7.6,z=Z(-.5)-.72
    put(kit.ogive,m.glass,x,42.11,z,2.71,16.92,.35,pearl,PI,0,0,235)
    put(kit.regalLight,m.edge,x,42.11,z-.43,2.71,16.92,.4,pearl,PI,0,0,229)
    put(kit.archivolt,m.edge,x,42.11,z-.85,2.71,16.92,.71,ash,PI,0,0,224)
    put(kit.giltRib,m.bronze,x,42.11,z-1.08,2.71,16.92,.28,gilt,PI,0,0,177)
    box(x,51.56,z+.49,bay,19.25,.42,m.stone,slate,0,249)
    put(kit.ogive,m.ruby,x,63.06,-326.9,2.46,12.2,.24,pearl,PI,0,0,235)
    put(kit.tracery,m.edge,x,63.06,-327.24,2.46,12.2,.29,ash,PI,0,0,230)
  }
  for(let i=-1.5;i<=1.5;i++){
    const x=bay*i
    put(kit.clusteredPier,m.edge,x,street,Z(-.5),.76,30.15,.76,pearl,PI,0,0,201)
    layout.block(x,Z(-.5),.78,.78,30).layer=street
  }
  put(kit.archivolt,m.edge,0,street,Z(-.5)-.61,3.22,10.42,1.07,pearl,PI,0,0,218)
}

function stalls({put,kit,m,layout,box,cube,drum,lanterns,flame,roses,craft}){
  function light(x,y,z){
    put(kit.abacus,m.bronze,x,y,z,.45,.31,.45,gilt,0,0,0,62)
    put(kit.cornerShaft,m.bronze,x,y+.25,z,.128,1.85,.128,brass,0,0,0,94)
    for(const k of [-1,0,1]){
      const a=x+k*.31,h=y+2.12-.24*Math.abs(k)
      box(a-k*.15,h-.026,z,.34,.051,.073,m.bronze,gilt,0,66)
      put(drum,m.plain,a,h+.13,z,.067,.27,.067,pearl,0,0,0,74)
      put(flame,m.flame,a,h+.36,z,.057,.14,.06,candle,0,0,0,99)
    }
    put(kit.garnet,m.glow,x,y+2.27,z,.1,.45,.12,candle,0,0,0,154)
    lanterns.push(V(x,y+2.35,z))
  }
  for(const s of sides){
    for(let j=2.5;j<9;j++){
      const z=Z(j)
      for(const u of [3.8,11.4]){
        const x=s*u
        if(u>4&&j===5.5)continue
        layout.block(x,z,2.17,.76,1.74).layer=street
        box(x,street+.69,z+.39,4.13,1.27,.19,m.plain,oak,0,157)
        box(x,street+.51,z-.12,4.08,.18,.86,m.plain,oak,0,147)
        box(x,street+1.31,z+.39,4.11,.06,.25,m.bronze,brass,0,71)
        for(const d of sides){
          const a=x+d*1.95
          put(kit.ogive,m.plain,a,street,z,.61,1.41,.23,oak,d*quarter,0,0,130)
          put(kit.archivolt,m.bronze,a+d*.03,street,z,.61,1.36,.15,brass,d*quarter,0,0,42)
          put(kit.pinnacle,m.bronze,a,street+1.12,z+.19,.13,.74,.13,gilt,0,0,0,47)
        }
        for(let k=-2;k<=2;k++)
          put(kit.lancetHood,m.bronze,x+k*.71,street+.72,z+.505,.338,.387,.042,brass,0,0,0,37)
      }
      if(j%2===.5){
        light(s*2.34,street,Z(j-.23))
        layout.block(s*2.34,Z(j-.23),.46,.46,2.54).layer=street
        roses(s*2.18,street,Z(j-.23),1.73,11)
      }
    }
    for(let j=20.5;j<=25.5;j++){
      const x=s*11.4,z=Z(j)
      const p=front(put,x,choir,z,-s*quarter)
      layout.block(x,z,1.71,2.26,6.35).layer=choir
      p(cube,m.plain,0,2.06,-.98,4.1,4.11,.24,oak)
      p(cube,m.plain,0,.41,.19,4.09,.8,1.26,oak)
      p(cube,m.carpet,0,.84,.19,3.96,.14,1.23,wine)
      p(cube,m.edge,0,4.25,.04,4.49,.31,2.64,oak)
      p(kit.lancetHood,m.bronze,0,4.31,1.26,2.2,1.51,.41,gilt)
      p(kit.escutcheon,m.plain,0,1.54,-.69,.63,1.81,.22,wine)
      p(kit.sun,m.bronze,0,2.47,-.54,.38,.61,.64,gilt)
      for(const d of sides){
        p(kit.cornerShaft,m.bronze,d*2,0,1.12,.176,4.13,.18,brass)
        p(kit.pinnacle,m.bronze,d*2,4.3,1.12,.19,1.61,.19,gilt)
      }
      p(craft.timber,craft.inlay,0,.379,.86,3.961,.73,.106,pearl)
      p(kit.archivolt,m.bronze,0,1.239,-.246,1.723,3.063,.228,brass)
      p(kit.ogive,m.plain,0,4.291,1.132,2.1,1.472,.164,oak)
      craft.panel(p,11,0,4.677,1.159,1.162,.795)
      for(const d of sides){
        p(kit.giltRib,m.bronze,d*.948,1.135,-.344,.828,2.671,.117,brass)
        p(craft.timber,craft.inlay,1.91*d,1.297,-.061,.223,.751,1.953,pearl)
        p(cube,m.bronze,1.91*d,1.661,-.056,.239,.084,1.951,gilt)
      }
      const candleX=s*(j>=24.5?6.42:4.18)
      light(candleX,choir,z)
      layout.block(candleX,z,.46,.46,2.54).layer=choir
    }
    for(const j of [.5,10.5,12.5]){
      const x=s*3.8,z=Z(j)
      light(x,street,z)
      layout.block(x,z,.46,.46,2.54).layer=street
    }
    for(const j of [14.5,17.5]){
      const x=s*11.4,z=Z(j)
      light(x,street,z)
      layout.block(x,z,.46,.46,2.54).layer=street
    }
  }
}

export function buildNave(parts){
  const {layout,put,m,kit,box,plane,disc,ring,cube}=parts
  for(const t of layout.tiles.values()){
    const {i,x,j,z,h,zone}=t
    if(t.step||zone.kind!=='nave'&&zone.kind!=='rose')continue
    box(x,h-.43,z,bay,.84,bay,m.stone,midnight,0,269)
    put(plane,m.floor,x,h,z,bay,bay,1,silver,0,-quarter,0,266)
    if(zone.kind==='rose'){
      if(j===2)box(x,h-.81,z+3.76,bay,1.05,.69,m.edge,ash,0,237)
      continue
    }
    if(!i&&(j<10||j>=13)){
      put(plane,m.carpet,x,h+.016,z,3.23,bay,1,0xffffff,0,-quarter,0,247)
      for(const s of sides){
        box(s*1.64,h+.02,z,.059,.026,bay,m.bronze,gilt,0,103)
        put(kit.star,m.bronze,s*1.64,h+.039,z,.118,.27,.17,gilt,0,-quarter,0,46)
      }
    }
  }
  put(disc,m.seal,0,street+.015,Z(11),10.96,10.96,1,pearl,0,-quarter,0,122)
  for(const radius of [7.9,10.84,11.28]){
    put(ring,m.bronze,0,street+.017,Z(11),radius,radius,.68,gilt,0,-quarter,0,116)
  }
  for(const j of [0,4,7,11,13,21,25,28,31,39,44,50]){
    const s=j%2?1:-1
    parts.beamSites.push([s*6,j<20?street:j<38?choir:layout.zones.get(98).h,Z(j),s,.28])
  }
  // Follow each physical tread and riser. No sloping sheet across the steps.
  for(const id of [50,55]){
    const stair=layout.zones.get(id).cells.find(t=>t.step).step
    const run=stair.length/stair.count
    for(let i=0;i<stair.count;i++){
      const z=stair.z+stair.length-(i+.5)*run,y=stair.base+.16*i
      box(0,y+.16,z,3.23,.009,run+.015,m.carpet,0xffffff,0,221)
      box(0,y+.081,z+run*.5+.016,3.23,.163,.01,m.carpet,0xffffff,0,223)
      box(0,y+.151,z+run*.5+.021,3.35,.023,.021,m.bronze,gilt,0,158)
    }
    // The long flight is visible all the way from the avenue doorway.
    // Lantern posts stand on its solid cheeks, outside the carpet and treads.
    for(const s of sides){
      const x=stair.width*.5*s
      const incline=Math.atan2(stair.h-stair.base,stair.length)
      const length=Math.hypot(stair.h-stair.base,stair.length)
      for(const lift of [.27,1.22]){
        put(cube,m.bronze,x,(stair.h+stair.base)*.5+lift,stair.z+stair.length*.5,
          length,.077,.17,gilt,quarter,0,incline,207)
      }
      for(let i=0;i<=stair.count;i+=14){
        const z=stair.z+stair.length-i*run,y=stair.base+i*.16
        box(x,y+.758,z,.321,1.661,.321,m.edge,pearl,0,195)
        for(const lift of [.161,.44,1.204,1.509])box(x,y+lift,z,.451,.102,.451,m.bronze,brass,0,176)
        put(kit.garnet,m.glow,x,y+1.566,z,.166,.713,.168,i%28?frost:candle,0,0,0,183)
        for(const d of sides)box(x+.164*d,y+1.863,z,.044,.624,.044,m.bronze,gilt,0,136)
        put(kit.pinnacle,m.bronze,x,y+2.177,z,.197,.482,.197,brass,0,0,0,161)
        if(i%28===0)parts.lanterns.push(V(x,y+1.971,z))
      }
    }
  }
  for(const s of sides){
    const x=38*s
    // The last two bays bridge the lateral aisles of the hall below.
    // Return the side walls onto the vault instead of through the aisle.
    for(const d of sides){
      const edge=x+d*3.8
      box(edge,74.09,Z(28.5),.65,44.15,30.41,m.stone,slate,0,133)
      box(edge,85.18,Z(31.5),.65,21.97,15.21,m.stone,slate,0,133)
    }
    box(x,95.68,Z(29.5),7.94,.64,45.72,m.stone,midnight,0,157)
    for(let k=0;k<3;k++){
      const z=Z(27+2*k)
      put(kit.archivolt,m.edge,x,58.24+k*8.96,z,3.59,16,.84,pearl,0,0,0,121)
      put(kit.garnet,m.glow,x,72.95+k*8.96,z+.26,.36,1.6,.37,candle,0,0,0,123)
    }
  }
  // The inner bell and the crossing vault stay hollow. The open seat begins at
  // the vault crown (134 m), reaches the 152 m course, and bears on the side walls.
  const seat=new T.CylinderGeometry(30,18.8,18.4,8,1,true).rotateY(PI/8)
  put(seat,m.stone,0,143,lanternZ,1,1,1,slate,0,0,0,1100)
  for(const side of sides)
    put(cube,m.edge,side*10,140,lanternZ,Math.hypot(20,10),.92,40,slate,0,0,-side*Math.atan2(10,20),1100)
  chapelStonework(parts).lantern(true)
  highVault(parts)
  roseWindow(parts)
  screen(parts)
  stalls(parts)
  organ(parts)
  apse(parts)
  return eclipseBell(parts)
}
