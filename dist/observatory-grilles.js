import * as T from './vendor/three.js'
import {join} from './geometry.js'
import {moving} from './outer-east.js'

// The same iron casting spans all flat return doors. Two instanced calls
// for the whole building, rather than a separate mesh pair per shutter.
export function observatoryGrilles({layout,scene,kit,cube,m,stage}){
  const {observatory}=layout.curtain,all=observatory.flatMap(c=>c.shutters)
  const rods=[],bands=[]
  for(let i=-6;i<=6;i++){
    rods.push(cube.clone().scale(.137,5.22,.18).translate(i*.344,2.61,0))
    bands.push(kit.grilleSpike.clone().scale(.79,.82,.79).translate(i*.344,4.61,0))
  }
  for(const h of [.34,1.72,3.74,4.69])bands.push(cube.clone().scale(4.51,.17,.23).translate(0,h,0))
  const bars=moving(scene,join(rods),m.bronze,0x323340,'Observatory return grilles',all.length)
  const trim=moving(scene,join(bands),m.bronze,0xdca461,'Observatory return bands',all.length)
  const pose=new T.Matrix4(),fold=new T.Vector3(1,1,1),last=new Array(all.length),centre=layout.zones.get(940).cells[0]
  return (dt,p)=>{
    bars.visible=trim.visible=!stage.value&&Math.hypot(p.x-centre.x,p.z-centre.z,p.y-centre.h)<112
    if(!bars.visible)return
    let changed=false
    for(const [i,g] of all.entries()){
      const target=+g.open,edge=g.edge
      const v=last[i]===undefined||!dt?target:Math.max(0,Math.min(1,last[i]+(target?1:-1)*dt/.33))
      if(last[i]===v)continue
      last[i]=v;changed=true
      // Telescope into the lintel, never through the deck above it.
      fold.y=1-.85*v
      pose.makeRotationY(edge.angle).scale(fold).setPosition(edge.x,edge.base+5.65*v,edge.z)
      bars.setMatrixAt(i,pose);trim.setMatrixAt(i,pose)
    }
    if(changed)for(const mesh of [bars,trim]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}
  }
}
