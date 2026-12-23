// Run: node design/08-crypt/check-shrine-bays.mjs. This exercises the real crypt
// painter predicate, not movement or the player's collision index.
import assert from 'node:assert/strict'
import {cryptShrineClearance} from '../../dist/crypt-offerings.js'

const q=Math.PI/2
const edge=(x,z,h,dir)=>({x:x+Math.sin(dir*q)*1.248,z:z-Math.cos(dir*q)*1.248,h})
const foot=(x,z,rx=1,rz=1,layer=0,angle=0)=>({x,z,rx,rz,layer,angle})
// Independent brute-force reference, equivalent to the original painter.
function baseline(feet,e,dir){
  const x=e.x-Math.sin(dir*q)*1.248,z=e.z+Math.cos(dir*q)*1.248
  for(const b of feet){
    const dx=Math.abs(b.x-x),dz=Math.abs(b.z-z)
    if(Math.abs(b.layer-e.h)>.01||dx>6||dz>6)continue
    const turned=Math.abs(Math.sin(b.angle||0))>.5
    if(dx<(turned?b.rz:b.rx)+(dir%2===0?2.86:.9)&&
       dz<(turned?b.rx:b.rz)+(dir%2===0?.9:2.86))return false
  }
  return true
}
const feet=[],clear=cryptShrineClearance(feet)
const forced=(x,z,h,d,result,why)=>assert.equal(clear(edge(x,z,h,d),d),result,why)
forced(-16,-32,0,0,true,'initially empty')
feet.push(foot(-16.2,-32,2,1))
forced(-15.8,-32,0,0,false,'new shrine across negative bin boundary')
forced(-15.8,-32,.0101,0,true,'other floor is clear')
forced(-15.8,-32,.01,0,false,'tolerance boundary is included')
feet.push(foot(16.1,0,4,1,4,q))
forced(15.9,3.9,4,0,false,'rotated long axis across column boundary')
forced(15.9,5,4,0,true,'outside rotated shelf')
const tie=[foot(0,0,1,1),foot(6,0,12,12)]
const tieClear=cryptShrineClearance(tie)
assert.equal(tieClear(edge(0,0,0,0),0),false)
assert.equal(cryptShrineClearance([tie[1]])(edge(0,0,0,0),0),false,'exact 6 m prefilter boundary')
assert.equal(cryptShrineClearance([foot(6.00001,0,12,12)])(edge(0,0,0,0),0),true,'outside prefilter')
assert.equal(cryptShrineClearance([foot(0,0,1.14,1)])(edge(4,0,0,0),0),true,'touching, not overlapping')
const bounded=cryptShrineClearance([foot(1,2,1,3)])
assert.equal(bounded(edge(1,2,0,1),1),false)

// Resolve a stable distance tie by input order; the winner blocks the
// neighbouring bay in the next direction immediately, not just next room.
for(const pair of [[-16.2,-15.8],[-15.8,-16.2]]){
  const placed=[],can=cryptShrineClearance(placed),sites=pair.map(x=>edge(x,8,-7,0))
  const first=sites.find(e=>can(e,0))
  assert.equal(first,sites[0])
  placed.push(foot(pair[0],8,2.77,.83,-7,0))
  assert(!can(edge(pair[1],8,-7,1),1))
  assert(can(edge(pair[1],8,8,1),1))
}
// Replay append-only placement, partial and rotated footprints, overlap,
// signed column boundaries, all four facings and nearby stacked floors.
let seed=74182
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const previous=[...feet]
for(let i=0;i<1200;i++){
  const x=(Math.floor(rand()*17)-8)*16+(rand()-.5)*12,z=(Math.floor(rand()*9)-4)*8
  const h=[0,4,8][i%3],d=i%4,query=edge(x,z,h,d)
  if(i%3===0)feet.push(foot(x+rand()*3-1.5,z+.3,4*rand(),5*rand(),h,(rand()-.5)*Math.PI))
  assert.equal(clear(query,d),baseline(feet,query,d),'query '+i)
}
assert.deepEqual(feet.slice(0,previous.length),previous)
// Far rooms must not re-run the exact footprint test on every wall bay.
// Count reads instead of wall-clock time so this regression is stable in CI.
{
  let remoteTests=0
  const many=Array.from({length:128},(_,i)=>({
    x:(i+3)*16,z:2,rx:1,rz:1,get layer(){remoteTests++;return 0},
  }))
  const local=cryptShrineClearance(many)
  for(let i=0;i<64;i++)assert(local(edge(0,0,0,i%4),i%4))
  assert.equal(remoteTests,0)
  many.push(foot(1,0))
  assert.equal(local(edge(0,0,0,0),0),false)
}
console.log('Crypt shrine wall bays: overlap, ties, column edges, floors, rotations and newly fitted additions match.')
