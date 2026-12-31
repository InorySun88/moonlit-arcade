import assert from 'node:assert/strict'
import {Vector3} from './dist/vendor/three.js'

// Observe the real painter collection without exposing it from the runtime.
export function observeKeepLamps(paint,build,U){
  const original=paint.shell
  let lamps,castle
  paint.shell=parts=>{lamps=parts.lanterns;return original(parts)}
  try{castle=build()}finally{paint.shell=original}
  const count=lamps.length,off=[0,-80,0]
  assert(count>10)
  const add=(x,y,z,taper=false)=>{
    const p=new Vector3(x,y,z);p.taper=taper;lamps.push(p);return p
  }
  function check(pos,label){
    castle.update(pos)
    // Exhaustive old path, deliberately independent of the survey and spy below.
    const d=p=>pos.distanceToSquared(p)
    const nearest=lamps.filter(p=>d(p)<31**2).sort((a,b)=>d(a)-d(b)).slice(0,10)
    assert.deepEqual(U.lamps.value.map(p=>p.toArray()),Array.from({length:10},(_,i)=>nearest[i]?.toArray()??off),label)
    assert.deepEqual(Array.from(U.tapers.value),Array.from({length:10},(_,i)=>+!!nearest[i]?.taper),label+' warm/cool')
    return nearest
  }
  try{
    const x=10000,y=100,z=-11000,eye=(dx=0,dy=0,dz=0)=>new Vector3(x+dx,y+dy,z+dz)
    const inside=add(x+30.999,y,z,true),edge=add(x+31,y,z),enter=add(x+38.99,y,z,true)
    const surveyEdge=add(x+39,y,z);add(x+39.001,y,z)
    const above=add(x,y+38.99,z,true)
    let scans=0
    const high=add(x,y+100,z),squared=high.distanceToSquared
    high.distanceToSquared=function(p){scans++;return squared.call(this,p)}
    assert.deepEqual(check(eye(),'at strict radius'),[inside])
    const before=scans
    assert(check(eye(7.995),'within original anchor').includes(enter))
    assert.equal(scans,before,'distant lamp rescanned before 8 m anchor moved')
    check(eye(3),'return within anchor')
    assert(!check(eye(8),'strict 31 m at exactly 8 m reanchor').includes(surveyEdge))
    assert(check(eye(9),'beyond anchor').includes(edge))
    assert.deepEqual(check(eye(200),'teleport to empty space'),[])
    check(eye(),'teleport back')
    assert(check(eye(0,7.995),'vertical movement inside same anchor').includes(above))
    assert.deepEqual(check(eye(0,100),'teleport to upper floor'),[high])
    const z2=z-200,ties=[[5,0,0],[-5,0,0],[0,5,0],[0,-5,0],[0,0,5],[0,0,-5],
      [3,4,0],[-3,4,0],[3,-4,0],[-3,-4,0],[4,0,3],[-4,0,3],[4,0,-3],[-4,0,-3]]
    const order=ties.map(([dx,dy,dz],i)=>add(x+dx,y+dy,z2+dz,i%2===1))
    assert.deepEqual(check(eye(0,0,-200),'stable painter-order cutoff'),order.slice(0,10))
    order[0].taper=true
    check(eye(0,1,-200),'re-rank and read current colours inside same anchor')
    // Returning to the actual district must immediately restore its real lamps.
    check(lamps[0].clone(),'real keep after synthetic survey')
  }finally{lamps.length=count}
  return castle
}
