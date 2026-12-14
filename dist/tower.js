import {abs,clamp} from './geometry.js'

export const rise=4.48
const levels=[
  [0,1,3,5,6,7,8,13,18,45,46,82],
  [2,4,9,11,14,15,16,17,19,22,23,29,30,57],
  [12,24,25,26,27,28,31,33,34,35,36,37,38,39,40,54,56],
  [42,43,44,47,48,49,50,51,55]
]
export function story(id){
  const level=levels.findIndex(ids=>ids.includes(id))
  if(level<0)throw Error('Missing floor for room '+id)
  return level
}

// Walkable decks share x,z coordinates. Stairs rise east, the return gallery runs west.
export const decks=[]
function deck(i,x0,x1,z0,z1,flight=false){
  decks.push({x0,x1,z0,z1,h:i*rise,flight})
}
for(let i=0;i<4;i++){
  deck(i,-3.8,1.9,11.4,23.56)
  deck(i,9.06,13.6,11.4,23.56)
  deck(i,1.9,9.06,13.28,17.12)
  // Leave the stairwell open above the top flight.
  if(i<3)deck(i,1.9,9.06,19.28,23.56,true)
}
// From the upper three landings to the lower wall, outer gallery and lookout.
deck(1,-11.4,-3.8,13.28,17.12)
deck(2,-26.6,-3.8,13.28,17.12)
deck(3,-36.08,-3.8,13.28,17.12)
deck(3,-39.92,-36.08,13.28,30.52)
deck(3,-51.28,-39.92,26.68,30.52)
deck(3,-55.12,-51.28,19,30.52)

export function deckHeight(x,z,y,tread=false){
  if(z<11.3999||z>30.52||x< -55.12||x>13.6||!Number.isFinite(y))return
  for(const p of decks){
    if(x<p.x0-.0001||x>p.x1+.0001||z<p.z0-.0001||z>p.z1+.0001)continue
    const t=p.flight?clamp((x-p.x0)/(p.x1-p.x0)):0
    const h=p.h+rise*t
    if(abs(h-y)<rise*.5)return tread?p.h+Math.ceil(t*28)*.16:h
  }
}

