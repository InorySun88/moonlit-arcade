import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from '../../dist/vendor/three.js'
import {map,halls} from './rooms.mjs'
import {buildCastle} from '../../dist/castle.js'
import {lighting} from '../../dist/light.js'
import {solidKit} from '../../dist/geometry.js'
import {placements} from '../../dist/avenue-room-detail-points.js'
const scene=new T.Scene(),kit=solidKit(JSON.parse(fs.readFileSync(new URL('../../dist/sculta.json',import.meta.url),'utf8')))
buildCastle(scene,map,kit,lighting(scene,{}))
const realFootsteps=(t,to)=>{let v={x:t.x,y:t.h,z:t.z},dx=to.x-t.x,dz=to.z-t.z,n=Math.ceil(Math.hypot(dx,dz)/.09);for(let i=0;i<n;i++)map.walk(v,dx/n,dz/n);assert(Math.hypot(v.x-to.x,v.z-to.z,v.y-to.h)<.04,'blocked '+t.id+'/'+to.id)}
function explore(){const start=map.ports[0].cell,reach=new Map([[start,0]]),q=[start];for(const t of q)for(const [ox,oz] of [[7.6,0],[-7.6,0],[0,7.6],[0,-7.6]]){let to=map.at(t.x+ox,t.z+oz,t.h);if(!to||to.bridgeGate&&!to.bridgeGate.open||to.flood&&!to.flood.open)continue
  let broad=!t.h&&!to.h&&!halls.has(t.id)&&!halls.has(to.id),eq=(a,b)=>a===b||broad&&a.id===b.id
  if(t.id!==to.id&&!map.arches.some(e=>eq(e.cell,t)&&eq(e.other,to)||eq(e.cell,to)&&eq(e.other,t)))continue
  realFootsteps(t,to);if(!reach.has(to)){reach.set(to,1+reach.get(t));q.push(to)}
}return reach}
const shut=explore();assert.equal(shut.size,2028);assert.deepEqual(Array.from(map.ports,p=>shut.get(p.cell)),[0,42,239,176,21])
for(const g of map.batteries)g.open=true;const open=explore();assert.equal(open.size,2030);assert.equal(map.zones.size,315);assert.equal(map.arches.length,368)
for(const [room,,x,y,z] of placements)assert.equal(map.at(x,z,y).id,room)
console.log('Area 02: 315 rooms; 368 arches; closed '+shut.size+'/2030; open '+open.size+'/2030; 5 exit lengths unchanged. Placements '+placements.length)
