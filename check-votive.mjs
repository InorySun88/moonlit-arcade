import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {cellarFloor} from './dist/cellar-floor.js'
import {regions} from './dist/regions.js'
import {rooms,doors} from './dist/avenue-plan.js'
import area from './dist/area.json' with {type:'json'}
import parts from './dist/sculta.json' with {type:'json'}
import {V,solidKit} from './dist/geometry.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import {buildVotives,votiveAt,framePrayer,prayerLight} from './dist/votive.js'

let shrines=0
for(const layout of [buildMap(area),buildMap({region:1,rooms,doors}),cellarFloor(regions[9])]){
  const lanterns=[],casts=new Set(),proxies=new Map()
  buildVotives({layout,lanterns,proxies,m:{},put:g=>casts.add(g)})
  layout.index()
  const sites=[...layout.zones.values()].filter(z=>['休息','入口'].includes(z.type))
  assert(sites.length>1&&casts.size)
  if(layout.vintage){
    assert.equal(sites.length,19)
    assert.equal(proxies.size,casts.size)
    for(const g of casts)assert(proxies.get(g).attributes.position.count<=g.attributes.position.count)
  }
  assert.equal(lanterns.length,sites.length)
  for(const zone of sites){
    const t=zone.shrine||zone.center||zone.cells[0],a=votiveAt(zone)
    assert(!layout.clear(a.x,a.z,.29,0,a.y),zone.name)
    const cart=layout.curtain?.ruins?.cart
    if(t===cart?.trigger){
      // The blocked north doorway must not occupy the kneeling pose or its approach.
      for(let i=0;i<=15;i++)assert(layout.clear(t.x,t.z-i*.1,.29,0,t.h),zone.name)
      assert(!layout.clear(t.x,t.z-3,.29,0,t.h))
      cart.open=true
    }
    for(let i=-30;i<=30;i++)assert(layout.clear(t.x,t.z+i*.1,.29,0,t.h),zone.name)
    if(t===cart?.trigger)cart.open=false
  }
  shrines+=sites.length
}
const camera=new T.PerspectiveCamera(50,1,.12,1960)
for(const aspect of [.45,.8,1,1.78])for(const t of [0,1.72,3.2]){
  camera.aspect=aspect
  framePrayer(camera,V(),t)
  for(const p of [V(-.45,3.09,1.21),V(0,0,0),V(2.1,1.8,.23),V(2.84,0,.29)]){
    p.project(camera)
    assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)
  }
}
const tex=Object.fromEntries(portraitMaps.map(k=>[k.split('-').pop(),new T.Texture()]))
const hero=createYinling(tex,solidKit(parts)),scene=new T.Scene(),light=prayerLight(scene)
const joint=name=>hero.root.getObjectByName(name).getWorldPosition(V())
for(const t of [0,.52,1,1.75,2.65,3.32]){
  hero.pose(t,.04,0)
  hero.pray(t)
  light(hero.root.position,t)
  const knee=joint('left shin').y
  if(t===1.75){
    assert(knee>.04&&knee<.06&&joint('right shin').y>.48)
    assert(joint('right hand').distanceTo(joint('left hand'))<.052)
    assert(V(0,0,1).applyQuaternion(hero.head.getWorldQuaternion(new T.Quaternion())).y<-.57)
    assert(scene.children.every(m=>m.visible))
  }
  if(t===3.32)assert(knee>.48&&scene.children.every(m=>!m.visible))
}
const wrists=[]
for(const height of [0,.12,.35,2.1,8.96]){
  hero.pose(height,.04,0)
  hero.climb(height,1)
  const left=joint('left hand'),right=joint('right hand')
  assert([left,right,joint('right shin'),joint('left shin')].every(p=>Number.isFinite(p.length())))
  wrists.push(left.y-right.y)
}
assert(wrists[0]*wrists[2]<-.07)
console.log('Prayer checks passed at',shrines,'shrines')
