import assert from 'node:assert/strict'
import {frameForge} from './dist/royal-breach.js'
import {PerspectiveCamera} from './dist/vendor/three.js'
import {wallDirections,wallTarget} from './dist/outer-wall-plan.js'

// Use the same on-foot camera and interaction as the game. Let each
// campaign driver handle walking, fights, ladders and optional rests.
export function sightForge(j){
  const c=j.map.curtain.ruins.forge,t=c.watch
  const p={x:t.x,y:t.h,z:t.z}
  const camera=new PerspectiveCamera(48,16/9,.035,180)
  camera.position.set(p.x+1.59,p.y+1.22,p.z-.25)
  assert.equal(j.state.node,t.id)
  assert(j.canObserveForge(p),'entering the surviving upper landing should offer the view')
  // The distant 3F gold wheel was the old sight target. It is a landmark,
  // not the working release; looking at it must not advance the objective.
  camera.lookAt(c.wheel);camera.updateMatrixWorld()
  assert(!j.observeForge(p,0,camera)&&!c.seen&&!c.open)
  const before={eye:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov}
  frameForge(c,camera,before,1)
  assert(j.observeForge(p,0,camera)&&c.seen&&!c.open&&j.state.roomExploration.forgeStairSeen)
  assert(!j.canObserveForge(p)&&!j.observeForge(p,0,camera),'the clue should not replay')
  if(j.map.curtain.breach.open)assert(wallTarget(j.map,j.state,t)===c.release.trigger,'compass points to the actual release')
}

export function passForge(j,reach,stopped=()=>false){
  const m=j.map,c=m.curtain.ruins?.forge
  if(!c||stopped())return
  const out=m.zones.get(22).cells[0]
  if(!c.open)assert(!wallDirections(m,out).has(c.trigger),'no shortcut past the cart')
  // Known old cart-only progress may already pass the hall without the door.
  if(!c.open){
    if(!c.seen){
      reach(c.watch)
      if(stopped())return
      sightForge(j)
    }
    reach(c.release.trigger)
    if(stopped())return
    assert.equal(j.prompt(),'扳动机关')
    assert(j.interact().ok&&c.release.open&&c.open,'the real release opens the cart in the same interaction')
    assert(!j.prompt()?.includes('扳动机关'),'the release cannot be fired again')
  }
  assert(c.open)
  assert(wallDirections(m,out).has(c.trigger),'the unlocked route needs no second interaction')
  assert(m.clear(c.x,c.z,.29,0,0),'the ore-cart portal opens automatically')
}
