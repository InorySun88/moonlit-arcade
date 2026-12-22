import assert from 'node:assert/strict'

export const point=t=>({x:t.x,y:t.h,z:t.z})

// Start the other district tests after a real gate operation, with no
// injected stats, progress flags or room skips in the travel implementation.
export function enterCity(j){
  j.begin()
  assert(j.enter(point(j.map.curtain.gate.trigger),0).ok)
  assert(j.interact().ok)
  assert(j.travel(1,point(j.area(1).ports[0].cell),0).ok)
}
