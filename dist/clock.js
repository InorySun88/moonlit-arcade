import {clockDetails,clockShapes,stations} from './clock-details.js'
import * as T from './vendor/three.js'
import {PI,V,cos,sin,fade} from './geometry.js'
import {skyline} from './avenue-skyline.js'
import {mechanisms} from './outer-cellar.js'
import {moving,place} from './outer-east.js'
import {buildEngine} from './clock-engine.js'
import {buildMasonry} from './clock-masonry.js'
import {furnishClock} from './clock-furnish.js'

// Share the avenue's actual skyline but cut out its solid eastern tower
// and the high bridge stub where they would bury the playable decks.
function valley(parts){
  const {layout,cube,m}=parts
  function put(g,mat,x,y,z,w,h,d,c,r=0,rx,rz,far){
    if(x>100&&z< -795&&y+Math.max(h,w,d)*.5>220)return
    if(y<0||Math.max(w,h,d)<1.5&&mat!==m.glow)return
    // Drop only the subpixel cornice bands on the distant avenue turrets.
    if(mat===m.edge&&h<=.4&&!rz)far=Math.min(far,420)
    // Avenue lancets are hundreds of metres from these galleries. Render
    // the front of each thin jamb and lit pane without its hidden box faces.
    if(g===cube&&d<=.31&&h>2*w&&!rx&&!rz){
      x+=sin(r)*d*.5
      z+=cos(r)*d*.5
      g=parts.plane
    }
    parts.put(g,mat,x,y,z,w,h,d,c,r,rx,rz,far)
  }
  const box=(x,y,z,w,h,d,mat,c,r,far)=>put(cube,mat,x,y,z,w,h,d,c,r,0,0,far)
  skyline({...parts,layout:layout.avenue,box,put})
}
export function buildDistrict(parts){
  parts={...parts,...clockShapes()}
  const {scene,layout,kit,m,cube,ring,put,stage,lanterns,flight}=parts
  valley(parts)
  const bays=new Map([...layout.zones].map(([id,z])=>[id,stations(layout,z)]))
  buildMasonry(parts,bays)
  const turn=buildEngine(parts),furnish=furnishClock(parts,bays)
  for(const s of layout.steps)flight(s)
  const {actor,finish}=mechanisms({scene,moving,place})
  const gold=0xe9aa54,iron=0x343044,blue=new T.Color(.18,1.55,2.9),amber=new T.Color(4.5,1.46,.18)
  function mark({x,h,z},color){
    put(ring,m.glow,x,h+.07,z,1.55,1.55,.68,color,0,-PI/2)
    put(kit.ratchet,m.bronze,x,h+.055,z,1.38,1.38,.22,gold,0,-PI/2)
  }
  for(const z of layout.zones.values())if(['休息','祭坛','宝箱'].includes(z.type))mark(z.center,gold)
  const lift={get open(){return !!layout.survey.liftOpen}}
  for(const e of [...layout.walls,...layout.arches]){
    if(!e.gate&&!e.port)continue
    const {x,z,h,angle:r,gate}=e,hoist=e.port?.room===0
    const p=(g,mat,u,y,v,w,a,d,c)=>put(g,mat,x+cos(r)*u+sin(r)*v,h+y,z+cos(r)*v-sin(r)*u,w,a,d,c,r,0,0,106)
    for(const s of [-1,1]){
      p(cube,m.stone,s*3.25,3,0,1.31,6,.65,iron)
      p(kit.clusteredPier,m.edge,s*3.1,0,0,.64,6.5,.76,0xbcc5db)
      for(const y of [.2,1.4,4.4,5.8])p(kit.abacus,m.bronze,s*3.1,y,0,.76,.22,.85,gold)
      for(const v of [-.8,.8])p(kit.garnet,m.glow,s*3.11,2.6,v,.21,.77,.14,gate?amber:blue)
    }
    p(cube,m.stone,0,9,0,7.63,6.2,.65,iron)
    p(kit.archivolt,m.edge,0,3.9,0,2.71,3.9,.81,0xbabacf)
    p(kit.giltRib,m.bronze,0,3.9,0,2.7,3.88,.94,gold)
    if(!gate){
      mark(e.cell,blue)
      p(cube,m.plain,0,3,.29,5.35,6,.28,iron)
      p(ring,m.glow,0,2.9,0,1.86,1.86,1,blue)
      p(kit.dialRim,m.bronze,0,2.9,-.1,1.7,1.7,2,gold)
      p(kit.moon,m.bronze,0,2.9,-.18,1.44,1.44,1,gold)
      if(!hoist)continue
      for(const s of [-1,1])p(kit.chain,m.bronze,s*2.3,6,-.6,.44,11.8,.44,gold)
    }
    const grate=actor(gate?.name||'东塔升降梯',x,h,z,r,gate||lift,110,1.3,(mat,t)=>mat.makeTranslation(0,5.9*fade(t,0,1),0))
    for(let i=-6;i<=6;i++){
      grate(cube,m.bronze,i*.4,3,-.39,.098,6,.16,iron)
      grate(kit.grilleSpike,m.bronze,i*.4,0,-.39,1.42,1.43,1.4,gold)
    }
    for(const y of [.7,3,4.1])grate(cube,m.bronze,0,y,-.39,5.19,.16,.21,gold)
    for(const s of [-1,1])grate(kit.garnet,m.glow,0,2,-.39+s*.14,.38,1.7,.19,amber)
    if(!gate)continue
    mark(gate.trigger,amber)
    const a=gate.trigger.x+2.39,b=gate.trigger.z-2.4,y=gate.trigger.h
    layout.block(a,b,.88,.91,2.7).layer=y
    put(kit.abacus,m.edge,a,y,b,.86,.32,.86,iron)
    put(kit.clusteredPier,m.bronze,a,y+.3,b,.5,1.26,.5,gold)
    put(kit.ratchet,m.bronze,a,y+1.41,b+.4,.73,.72,1,gold)
    lanterns.push(V(a,y+2,b+.74))
    const lever=actor(gate.name,a,y+1.45,b+.59,0,gate,66,.75,(mat,t)=>mat.makeRotationZ(1.62*fade(t,0,1)-.81))
    lever(cube,m.bronze,0,.52,0,.15,1.15,.15,gold)
    lever(kit.garnet,m.glow,0,1,0,.22,.65,.24,blue)
  }
  clockDetails(parts,bays)
  const move=finish()
  return (dt,pos)=>{move(dt,pos,stage.value);turn(dt,pos);furnish(dt,pos)}
}
