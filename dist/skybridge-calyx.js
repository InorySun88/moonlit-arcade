import * as T from './vendor/three.js'
import {PI,tau,sin,grid,join,rings} from './geometry.js'
import {span} from './area.js'
import {rise} from './tower.js'
import {east,north,sites} from './skybridge-plan.js'

export const calyxTile={room:22,i:0,j:28}
export const dewProfile=[[-4,.05],[-2.4,2.3],[-.8,2.45],[1.72,1.32],[6,.04]]
export function petalOutline(u,t){
  const w=sin(PI*t)**.69,k=2*u-1
  return [k*(.07+4.9*w),9*t*t+1.35*w*k*k,2.6+11*sin(t*1.93)-w*k*k*1.83]
}

// The bridge keeps its animated, detailed spindle. Other districts get only the
// outside whorl, collar, bronze gimbals and drop, anchored to the same grid tile.
export function distantCalyx(put,m){
  const {room,i,j}=calyxTile,x=(east+i)*span,z=-(north+j)*span,y=-sites[room].b*rise+10
  function draw(part,g,mat,h,c){
    g.userData.calyxPart=part
    put(g,mat,x,h,z,1,1,1,c,0,0,0,1960)
  }
  const leaf=grid(4,7,petalOutline)
  draw('petals',join(Array.from({length:6},(_,j)=>leaf.clone().rotateY((j+.5)*tau/6))),m.bronze,y,0x237273)
  draw('spindle',rings([[-5.45,.06],[-1.45,2.5],[-.8,3.65],[.07,4.2]],12,8),m.bronze,y,0x237273)
  draw('gimbals',join([6,7.1,8.5].map((r,j)=>
    new T.TorusGeometry(r,.135,4,24).rotateX(.38+j*.57).rotateY(j*1.22))),m.bronze,y+14,0xf5c780)
  draw('dew',rings(dewProfile,12,8),m.glow,y+14,new T.Color(.29,2.73,1.86))
}
