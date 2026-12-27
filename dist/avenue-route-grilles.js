import * as T from './vendor/three.js'
import {join} from './geometry.js'
import {moving} from './outer-east.js'

// The gate's logical state is shared by the compass and walking resolver.
// No per-frame new geometry or extra raycasting. The broad promenade's three
// grille bays open from the inside to permit old/optional-route retreat.
export function routeGrilles({layout,scene,cube,m,stage}){
  const gates=layout.routeBars||[]
  if(!gates.length)return
  const rods=[],bands=[]
  for(let i=-6;i<=6;i++)rods.push(cube.clone().scale(.137,5.22,.18).translate(i*.344,2.61,0))
  for(const h of [.34,1.72,3.74,4.69])bands.push(cube.clone().scale(4.51,.17,.23).translate(0,h,0))
  const bars=moving(scene,join(rods),m.bronze,0x323340,'Avenue route grilles',gates.length)
  const trim=moving(scene,join(bands),m.bronze,0xdca461,'Avenue route bands',gates.length)
  bars.count=trim.count=0
  bars.visible=trim.visible=false
  const pose=new T.Matrix4(),scale=new T.Vector3(1,1,1);let previous=''
  return (dt,p)=>{
    // Only closed gates within local view share the two meshes. When a gate
    // opens or the player steps away, update instance count/bounds once.
    const active=gates.filter(g=>!stage.value&&!g.open&&Math.hypot(p.x-g.x,p.z-g.z,p.y-g.h)<81)
    const key=active.map(g=>gates.indexOf(g)).join(',')
    bars.visible=trim.visible=!!active.length
    if(previous===key)return
    previous=key;bars.count=trim.count=active.length
    for(const [i,g] of active.entries()){
      scale.x=g.width/4.51
      pose.makeRotationY(g.angle).scale(scale).setPosition(g.x,g.h,g.z)
      bars.setMatrixAt(i,pose);trim.setMatrixAt(i,pose)
    }
    for(const object of [bars,trim]){object.instanceMatrix.needsUpdate=true;object.computeBoundingSphere()}
  }
}
