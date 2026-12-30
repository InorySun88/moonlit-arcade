import assert from 'node:assert/strict'
import {PerspectiveCamera} from './dist/vendor/three.js'
import {wallDirections,wallTarget} from './dist/outer-wall-plan.js'

// Use the same on-foot camera and interaction as the game. Let each
// campaign driver handle walking, fights, ladders and optional rests.
export function sightForge(j){
  const c=j.map.curtain.ruins.forge,t=c.watch
  const p={x:t.x,y:t.h,z:t.z}
  const camera=new PerspectiveCamera(48,16/9,.035,180)
  camera.position.set(p.x+1.59,p.y+1.22,p.z-.25)
  const look=yaw=>{
    camera.rotation.set(.095,-yaw,0,'YXZ')
    camera.updateMatrixWorld()
    for(let i=0;i<8;i++)j.observeForge(p,yaw,camera,.05)
  }
  assert.equal(j.state.node,t.id)
  look(0)
  assert(!c.seen&&!c.open,'the blocked stair alone must not give the clue')
  look(-1.49)
  assert(c.seen&&!c.open&&j.state.roomExploration.forgeStairSeen,'look across before returning')
  if(j.map.curtain.breach.open)assert(wallTarget(j.map,j.state,t)===c.release.trigger,'compass points to the actual release')
}

export function passForge(j,reach,stopped=()=>false){
  const m=j.map,c=m.curtain.ruins?.forge
  if(!c||stopped())return
  const out=m.zones.get(22).cells[0]
  assert(!wallDirections(m,out).has(c.trigger),'no shortcut past the cart')
  if(!c.release.open){
    if(!c.seen){
      reach(c.watch)
      if(stopped())return
      sightForge(j)
    }
    reach(c.release.trigger)
    if(stopped())return
    assert.equal(j.prompt(),'扳动机关')
    assert(j.interact().ok&&c.release.open)
  }
  reach(c.trigger,{x:c.x+2,y:0,z:c.z})
  if(stopped())return
  assert.equal(j.prompt(),'推开运料车')
  assert(j.interact().ok&&c.open)
  assert(wallDirections(m,out).has(c.trigger))
}
