import * as T from './vendor/three.js'
import {skyline} from './avenue-skyline.js'
import {avenueFoundations} from './avenue-foundations.js'
import {towerSite} from './avenue-plan.js'
// Reuse the avenue survey in world space. The distant tower model stops
// below the lowest walkable gallery. The bridge runs under its east wing.
export function buildVista(parts){
  const {layout:{avenue},cube,cap,ring,disc,arch,m,kit}=parts
  // Keep the lower city in moonlight outside the red windows' local haze.
  const {defines,uniforms,vertexShader,fragmentShader,side}=m.edge
  const distantStone=new T.ShaderMaterial({defines,vertexShader,fragmentShader,side,
    uniforms:{...uniforms,haze:{value:new T.Vector3(.59,.71,.68)}}})
  // Match the lower hemisphere of the night sky before the 1,960 m clip.
  const valley=new T.ShaderMaterial({vertexShader,fragmentShader:`
    varying vec3 P;
    void main(){
      float fade=smoothstep(1130.,1910.,distance(P,cameraPosition));
      gl_FragColor=vec4(mix(vec3(.046,.093,.165),vec3(.021,.043,.087),fade),1.);
    }`})
  function put(g,mat,x,y,z,w,h,d,c,r,rx,rz){
    if(x< -266&&z< -1090&&y+h/2>397.1)return
    if(x< -540||x>495||y< -8&&Math.max(w,d)<30)return
    // The foot of the survey is visible from the top parapet. Extend it beyond the far plane.
    if(y<0&&w>1600&&d>1600)return parts.put(g,valley,x,y,z,6000,h,6000,c,r,rx,rz,1960)
    // These three low-detail meshes have world-sized vertices and unit instance scale.
    if(g.userData.skybridgeCalyx)return parts.put(g,mat===m.glow?mat:distantStone,x,y,z,w,h,d,c,r,rx,rz,1960)
    const size=Math.max(w,h,d)
    if(x>340&&x<420&&z< -940&&z> -1020&&y>410){
      // The gallery sees the north and west dials, including both hands.
      if(g===disc||g===ring||g===cube&&d===.16){
        if(r<Math.PI)return
      }else if(size<4&&g.type!=='CylinderGeometry')return
    }else if(y>295&&z< -960&&x>=-300&&x<365){
      if(size<4&&g!==arch)return
    }else if(z>21||Math.abs(z+152)<12&&Math.abs(x)<38){
      if(size<8&&(g!==disc||w<2))return
    }else if(size<28||Math.max(w*d,w*h,d*h)<400)return
    if(g===cube||g===cap||g===ring||g===disc||g===arch||g===kit.pinnacle||
      g.type==='CylinderGeometry'||g.type==='ConeGeometry'||g.type==='ExtrudeGeometry')
      parts.put(g,mat===m.glow?mat:distantStone,x,y,z,w,h,d,c,r,rx,rz,1960)
  }
  const box=(x,y,z,w,h,d,mat,c,r)=>put(cube,mat,x,y,z,w,h,d,c,r)
  const distant={...parts,layout:avenue,put,box}
  skyline(distant)
  avenueFoundations(distant)
  const {x,z}=towerSite(avenue,true)
  parts.box(x,392.5,z,44,11.2,44,m.stone,0x4a515d,0,900)
}
