import * as T from './vendor/three.js'
import {PI,tau,sin,grid,join,rings} from './geometry.js'

import {east,north,sites} from './skybridge-plan.js'
import {span} from './area.js'
import {rise} from './tower.js'

export const calyxTile={room:22,i:0,j:28}

// Shared silhouette of room 22. No veins, motion, or tiny jewels at skyline distance.
export function calyxPetal(u,t){
  const w=sin(PI*t)**.69,k=2*u-1
  return [k*(.07+4.9*w),9*t*t+1.35*w*k*k,2.6+11*sin(t*1.93)-w*k*k*1.83]
}
export const dewProfile=[[-4,.05],[-2.4,2.3],[-.8,2.45],[1.72,1.32],[6,.04]]
const leaf=grid(4,7,calyxPetal)
const cup=join(Array.from({length:6},(_,i)=>leaf.clone().rotateY((i+.5)*tau/6)))
const dew=rings(dewProfile,12,8)
// Fixed representative gimbal phase; local actors keep animating normally.
const orbit=join([6,7.1,8.5].map((r,i)=>
  new T.TorusGeometry(r,.135,4,24).rotateX(.38+i*.57).rotateY(i*1.22)))
for(const g of [cup,dew,orbit])g.userData.skybridgeCalyx=true

export function distantCalyx(put,m,drum){
  // Same deck and tile as the native animated spindle, in campaign world coordinates.
  const {room,i,j}=calyxTile
  const x=(east+i)*span,z=-(north+j)*span,y=-sites[room].b*rise+10
  const draw=(g,mat,h,w,b,d,c)=>put(g,mat,x,h,z,w,b,d,c,0,0,0,1960)
  draw(drum,m.bronze,y-1.1,3.6,2.2,3.6,0x237273)
  draw(cup,m.bronze,y,1,1,1,0x237273)
  draw(orbit,m.bronze,y+14,1,1,1,0xf5c780)
  draw(dew,m.glow,y+14,1,1,1,new T.Color(.29,2.73,1.86))
}
