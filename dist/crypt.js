import {offerings} from './crypt-offerings.js'
import * as T from './vendor/three.js'
import {V,PI,sin,cos,fade,grid,tube} from './geometry.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {towerSite} from './avenue-plan.js'
import {buildCrown} from './crypt-crown.js'
import {buildVault} from './crypt-vault.js'
import {furnishCrypt} from './crypt-goods.js'

const gold=0xfac67e,iron=0x373646,onyx=0x222439,marble=0xa2b6cd,velvet=0x782043
const mint=new T.Color(.18,2.53,1.45),ember=new T.Color(2.78,.44,.23)
const signs=[-1,1]

// The only exterior sightline is a three-bay shaft in the northwest gallery.
// Retain the upper keep from the avenue, in its original world coordinates.
function lightwell(parts){
  const layout=parts.layout.avenue,{x,z}=towerSite(layout,true)
  const visible=(a,h,b)=>h>360&&Math.abs(a-x)<90&&Math.abs(b-z)<90
  skyline({...parts,layout,underground:true,
    box:(a,h,b,...p)=>visible(a,h,b)&&parts.box(a,h,b,...p),
    put:(g,m,a,h,b,...p)=>visible(a,h,b)&&parts.put(g,m,a,h,b,...p)})
}

function river({layout,put,box,kit,plane,m,cube,drum},actor){
  const {x,h,z}=layout.zones.get(78).center
  const p=(g,mat,u,y,v,w,H,d,c,r=0,rx=0,rz=0,range=244)=>
    put(g,mat,x+u,h+y,z+v,w,H,d,c,r,rx,rz,range)
  // Quay and water share a vault. The lower shelf stops at the true edge.
  for(const t of layout.tiles.values())if(t.zone.kind==='ferry'){
    box(t.x,h+28,t.z,7.61,.63,7.61,m.stone,iron,0,244)
    if(t.j===-27)box(t.x,h-2,t.z+3.68,7.61,4,.31,m.edge,iron,0,244)
    if(t.i%3===0&&t.j%3===0&&(t.j>-24||t.i<-4||t.i>9)){
      const a=t.x+3.8,b=t.z-3.8
      layout.block(a,b,1.24,1.24,26).layer=h
      put(kit.clusteredPier,m.edge,a,h,b,1.1,28,1.1,marble,0,0,0,157)
      for(const y of [0,1.1,19,26]){
        put(kit.abacus,m.bronze,a,h+y,b,1.24,.43,1.24,gold,0,0,0,86)
      }
      for(const s of signs){
        put(kit.pennon,m.plain,a,h+8,b+s*1.1,1.87,10,.92,velvet,s<0?PI:0,0,0,105)
        put(kit.wineDrop,m.glow,a,h+2.3,b+s*1.18,.32,1.53,.32,mint,0,0,0,92)
      }
    }
  }
  p(plane,m.tide,3.8,-.49,69,139,70,1,0x247e86,0,-PI/2)
  p(cube,m.stone,3.8,28,69,139,.63,70,iron)
  p(cube,m.stone,3.8,12,103,139,32,1.3,iron)
  // The lifting beam spans the quay so that the central landing stays clear.
  for(const y of [14.62,15.37])p(cube,m.bronze,3.8,y,34.2,137,.17,2.48,gold)
  p(cube,m.edge,3.8,15,34.2,137,.71,2.41,iron)
  for(const s of signs){
    const end=3.8+s*68.5
    p(cube,m.stone,end,12,69,1.2,32,70,iron)
    for(const v of [34.2,68,101]){
      p(kit.clusteredPier,m.edge,end-s*1.5,-2,v,1.87,30,1.87,marble)
      for(const y of [1,12,14.49,23])p(kit.abacus,m.bronze,end-s*1.5,y,v,2,.51,2,gold)
    }
    for(const v of [51,85]){
      p(kit.ogive,m.glass,end-s*.76,1,v,10.4,21,.39,marble,-s*PI/2)
      p(kit.regalLight,m.edge,end-s*.96,1,v,10.4,21,.46,onyx,-s*PI/2)
      p(kit.archivolt,m.edge,end-s*1.15,0,v,11,23,.76,gold,-s*PI/2)
    }
  }
  for(let i=-4;i<=4;i++){
    const u=3.8+i*15.2
    p(kit.ogive,m.glass,u,-2,102.2,5.6,26,.3,marble,PI)
    p(kit.regalLight,m.edge,u,-2,102,5.67,26,.42,onyx,PI)
    p(kit.archivolt,m.edge,u,-2,101.8,5.8,26,.8,gold,PI)
    for(const v of [76,101]){
      p(kit.clusteredPier,m.edge,u+7.6,-2,v,1.87,30,1.87,marble)
      p(kit.archivolt,m.edge,u,12,v,6.8,16,1.8,marble,PI)
      p(kit.giltRib,m.bronze,u,12,v-.8,6.8,16,.16,gold,PI)
      p(kit.wineDrop,m.glow,u+7.6,2,v-2,.74,3,.76,mint)
    }
    p(kit.archivolt,m.edge,u+7.6,15,55,20.7,13,1.4,marble,PI/2)
    if(i<4){
      p(kit.clusteredPier,m.edge,u+7.6,15,34.2,.64,13,.64,marble)
      p(kit.abacus,m.bronze,u+7.6,14.2,34.2,1.32,1.59,1.32,gold)
      p(kit.lampBell,m.bronze,u+7.6,13.69,34.2,3.6,2.5,3.6,gold)
      p(kit.wineDrop,m.glow,u+7.6,11.54,34.2,.79,2.61,.79,mint)
    }
    for(const v of [-18.99,3.81,26.61]){
      p(kit.archivolt,m.edge,u,18,v,7.61,10,1,marble,PI)
      p(kit.abacus,m.bronze,u+7.6,17.7,v,1.25,.51,1.24,gold)
      p(kit.wineDrop,m.glow,u+7.6,15.26,v,.55,2.59,.55,mint)
      p(drum,m.bronze,u+7.6,22.91,v,.12,10.27,.12,gold)
    }
  }
  // Curved strakes rise into two beaks. Releasing the anchor draws the barge alongside.
  const boat=actor('冥河渡船',x,h-.49,z+57,0,layout.survey.devices[5],232,4,
    (mat,t)=>mat.makeTranslation(0,0,-14*fade(t,0,1)))
  const hull=(k,f)=>[17*k,7.6*k**8+f*3.8-1.11,(2.7+1.75*f)*(1-k**4)]
  for(const s of signs){
    const side=grid(48,5,(u,v)=>{const [a,b,c]=hull(2*u-1,v);return [a,b,s*c]},false,s<0)
    boat(side,m.edge,0,0,0,1,1,1,onyx)
    for(const f of [.36,.89,1])boat(tube(Array.from({length:33},(_,i)=>{
      const [a,b,c]=hull(i/16-1,f)
      return [a,b,c*s]
    }),f===1?.17:.095,6,48),m.bronze,0,0,0,1,1,1,gold)
    boat(kit.pinnacle,m.bronze,s*16.95,9.8,0,.63,3.45,.63,gold)
    boat(kit.garnet,m.glow,s*16.92,13,0,.32,1.1,.32,mint)
    for(let i=-5;i<=5;i++){
      const [a,b,c]=hull(i/6,.62)
      boat(kit.star,m.bronze,a,b,s*(c+.05),.61,.62,.12,gold,0,s<0?PI:0)
    }
    for(const f of signs){
      const a=s*6.2,b=f*3.28
      boat(kit.clusteredPier,m.bronze,a,2.08,b,.27,5.52,.27,gold)
      boat(kit.pinnacle,m.bronze,a,7.55,b,.43,2.3,.43,gold)
      boat(kit.lampBell,m.bronze,a,6,b+f*.61,2.2,2,2,gold)
      boat(kit.wineDrop,m.glow,a,4.49,b+f*.61,.59,1.8,.59,mint)
      boat(kit.pennon,m.plain,a*.84,2,b-f*.32,1.6,5,1,velvet,0,f<0?PI:0)
    }
    boat(kit.archivolt,m.bronze,0,3.4,s*3.29,6,4.16,.39,gold,0,s<0?PI:0)
    boat(cube,m.bronze,0,7.56,s*3.29,13,.29,.34,gold)
  }
  boat(grid(48,1,(u,v)=>{const [a,b,c]=hull(u*2-1,.85);return [a,b,c*(v*2-1)]},false,true),m.edge,0,0,0,1,1,1,iron)
  boat(new T.SphereGeometry(1,20,9,0,2*PI,0,PI/2),m.edge,0,7.57,0,9,3.81,5.2,iron)
  for(let k=-2;k<=2;k++){
    const scale=Math.sqrt(1-(k/2.5)**2)
    boat(tube(Array.from({length:19},(_,i)=>[0,3.84*scale*sin(i*PI/18),5.22*scale*cos(i*PI/18)]),.12),m.bronze,k*3.6,7.57,0,1,1,1,gold)
  }
  boat(kit.pinnacle,m.bronze,0,11.14,0,1.12,4.9,1.12,gold)
  boat(kit.plinth,m.edge,0,2.08,0,3.89,1.29,1.69,marble)
  boat(kit.abacus,m.bronze,0,3.36,0,3.93,.22,1.74,gold)
}

function portals({layout,kit,m,ring,cube,put,lanterns},actor){
  const grates=new Map(),wheels=new Map()
  function seal({x,h,z},c){
    for(const a of [1.31,1.61])put(ring,m.glow,x,h+.034,z,a,a,.72,c,0,-PI/2)
    put(kit.star,m.bronze,x,h+.027,z,1.43,1.43,.09,gold,0,-PI/2)
  }
  for(const z of layout.zones.values())if(['休息','祭坛','宝箱'].includes(z.type))seal(z.center,z.type==='祭坛'?ember:mint)
  for(const {x,h,z,angle:r,gate,port,cell} of [...layout.walls,...layout.arches]){
    if(!gate&&!port)continue
    const range=cell.zone.kind==='ferry'||gate?.id===64?244:133
    const p=(g,mat,u,y,v,w,H,d,c,turn=0)=>put(g,mat,x+cos(r)*u+sin(r)*v,h+y,z+cos(r)*v-sin(r)*u,w,H,d,c,r+turn,0,0,range)
    p(cube,m.stone,0,9,0,7.63,6.1,.61,iron)
    for(const s of signs){
      p(cube,m.stone,s*3.19,3,0,1.33,6.1,.83,iron)
      p(kit.clusteredPier,m.edge,s*3.18,0,0,.65,8,.71,marble)
      for(const a of [0,1.4,5.9,7.8])p(kit.abacus,m.bronze,s*3.18,a,0,.72,.22,.76,gold)
      for(const f of signs)p(kit.wineDrop,m.glow,s*3.18,2.35,f*.79,.26,1.3,.2,mint)
      p(kit.archivolt,m.edge,0,0,s*.51,2.77,8.28,.83,marble,s<0?PI:0)
      p(kit.giltRib,m.bronze,0,0,s*.59,2.74,8.24,.19,gold,s<0?PI:0)
      p(kit.crownMark,m.bronze,0,8.81,s*.49,1.85,1.43,.33,gold,s<0?PI:0)
    }
    if(port){
      p(cube,m.edge,0,3,0,5.27,6,.25,onyx)
      for(const s of signs)p(kit.ogive,m.glass,s*1.22,.6,-.17,.98,5.32,.05,marble,PI)
      p(kit.wineDrop,m.glow,0,2,-.33,.46,2.41,.23,mint)
      seal(cell,mint)
      continue
    }
    const grate=actor(gate.name,x,h,z,r,gate,range,1.2,(mat,t)=>mat.makeTranslation(0,6.15*fade(t,0,1),0),grates)
    for(let i=-6;i<=6;i++){
      grate(cube,m.bronze,i*.4,3,0,.109,6,.153,iron)
      grate(kit.grilleSpike,m.bronze,i*.4,0,0,1.42,1.48,1.46,gold)
    }
    for(const y of [.81,3.1,4.73])grate(cube,m.bronze,0,y,0,5.21,.18,.21,gold)
    for(const s of signs)grate(kit.wineDrop,m.glow,0,1.67,.17*s,.45,2.1,.18,ember)
    const {x:u,h:y,z:v}=gate.trigger,a=u+(gate.trigger.i%2?2.3:-2.3),b=v-2.54
    seal(gate.trigger,mint)
    layout.block(a,b,.77,.84,2.78).layer=y
    put(kit.abacus,m.edge,a,y,b,.8,.38,.81,marble)
    put(kit.clusteredPier,m.bronze,a,y+.37,b,.48,1.23,.48,gold)
    put(kit.sun,m.bronze,a,y+1.42,b+.42,.71,.72,.31,gold)
    lanterns.push(V(a,y+2,b+.69))
    const wheel=actor(gate.name,a,y+1.49,b+.65,0,gate,52,.74,(mat,t)=>mat.makeRotationZ(1.75*fade(t,0,1)-.85),wheels)
    wheel(cube,m.bronze,0,.56,0,.13,1.26,.13,gold)
    wheel(kit.garnet,m.glow,0,1.09,0,.22,.67,.26,mint)
  }
}

export function buildDistrict(parts){
  const {scene,layout,flight,stage}=parts
  const {actor,finish}=mechanisms({scene,moving,place})
  const dressWalls=buildVault(parts)
  const crown=buildCrown(parts)
  river(parts,actor)
  portals(parts,actor)
  furnishCrypt(parts)
  dressWalls(offerings(parts))
  for(const s of layout.steps)flight(s)
  lightwell(parts)
  const move=finish()
  return (dt,pos)=>{move(dt,pos,stage.value);crown(dt,pos)}
}
