import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {wallFittings} from './dist/outer-fittings.js'

// Probe the actual runtime floor and meshes, not the source text. Use the scene
// already built by the legacy and current-workshop geometry checks.
export function checkFloorWayfinding(map,scene,castle,lights,kit){
  const {floor,carpet,bronze,glow,plain}=lights.surfaces,down=new T.Vector3(0,-1,0)
  const shown=o=>o.material.userData.plain||o.material // broad paving is drawn in two steps
  function surface(x,h,z){
    const foot=new T.Vector3(x,h+.18,z)
    castle.update(foot);scene.updateMatrixWorld(true)
    const meshes=scene.children.filter(o=>o.visible&&o.isInstancedMesh&&o.count&&[floor,carpet,bronze,glow,plain].includes(shown(o)))
    for(const o of meshes)o.computeBoundingSphere()
    const hit=new T.Raycaster(foot,down,0,.181).intersectObjects(meshes,false)[0]
    return hit&&shown(hit.object)
  }
  const route=wallDirections(map,map.zones.get(43).cells[1],false)
  let cells=0
  for(const id of [0,1,636])for(const t of map.zones.get(id).cells){
    const to=route.get(t)?.to;if(!to||t.steps)continue
    const forward=new T.Vector3(to.x-t.x,0,to.z-t.z).normalize()
    const right=new T.Vector3(-forward.z,0,forward.x)
    for(const [a,b] of [[.08,.55],[.003,1.56],[.983,.1],[0,3.03]]){
      const p=new T.Vector3(t.x,t.h,t.z).addScaledVector(right,a).addScaledVector(forward,b)
      assert.equal(surface(p.x,p.y,p.z),floor,'old navigator still covers paving: '+[id,t.x,t.z,a,b])
    }
    assert(map.clear(t.x,t.z,.29,0,t.h),'former runner changed walking space')
    cells++
  }
  assert(cells>=8,'exercise the tutorial approach and both turns of room 636')
  // The Observatory gate insignia belong on the lintels. Check the centre,
  // backing disc and both former rings on the actual paving.
  for(const [t,x] of [[map.zones.get(37).cells[0],0],[map.curtain.clock.trigger,1.13]])
    for(const dz of [0,.8,1.21,1.71])
      assert.equal(surface(t.x+x,t.h,t.z+dz),floor,'floor route marker in '+t.id)
  // This small gold line and stars used to steer players past Scarlet Moon.
  const boss=map.zones.get(43).cells[1]
  for(const dz of [.37,2.87,5.37])
    assert.equal(surface(boss.x-2.34,boss.h,boss.z+dz),floor,'old boss-bypass marking remains')
  // Walk the approach and both bends of the Royal Works ladder route. Probe
  // the middle and both former gold borders on each leg in the rendered scene.
  const forge=map.curtain.ruins?.forge
  if(forge){
    const {x,z,h}=forge.trigger
    for(const [u,v,dx,dz] of [[0,10,1,0],[8,0,0,1],[15.2,-3,1,0]])
      for(const side of [-1,0,1])
        assert.equal(surface(x+u+side*dx,h,z+v+side*dz),floor,'ladder route must retain its original paving')
  }
  // Preserve an actual ceremonial carpet that is not a navigation layer.
  const door=map.zones.get(56).cells[0]
  assert.equal(surface(door.x,door.h,door.z),carpet,'interior gate carpet must remain')

  // The two directional plaques in room 644 keep the physical post and its
  // star badges and bounding dimensions; gold arrow glyphs inside are absent.
  const m=lights.surfaces
  const {size,meshes}=wallFittings({kit,m,cube:new T.BoxGeometry(),plane:new T.PlaneGeometry(),
    drum:new T.CylinderGeometry(1,1,1,10),cap:new T.ConeGeometry(1,1,8),disc:new T.CircleGeometry(1,48)})('arrow')
  assert.deepEqual(size.toArray().map(x=>+x.toFixed(3)),[1.862,2.946,.552])
  const g=meshes.find(o=>o.mat===m.enamel).g,{position,color}=g.attributes
  const gold=new T.Color(0xf7bb60)
  let stars=0
  for(let i=0;i<position.count;i++){
    if(Math.abs(color.getX(i)-gold.r)>1e-5||Math.abs(color.getY(i)-gold.g)>1e-5||Math.abs(color.getZ(i)-gold.b)>1e-5)continue
    const x=Math.abs(position.getX(i)),y=position.getY(i)
    if(Math.min(Math.abs(y-1.446),Math.abs(y-2.126))>=.185)continue
    assert(x<=.20||x>=.92,'directional gold glyph remains inside a sign plaque')
    if(x<.10)stars++
  }
  assert(stars>0,'neutral star decoration was lost')
  console.log('Floor wayfinding:',cells,'sampled cells, both Room 636 orientations, clear boss bypass, preserved gate carpet and post.')
}
