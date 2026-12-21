import * as T from './vendor/three.js'
import {skyline} from './avenue-skyline.js'
import {avenueFoundations} from './avenue-foundations.js'
import {towerSite} from './avenue-plan.js'
// Reuse the avenue survey in world space. The distant tower model stops
// below the lowest walkable gallery. The bridge runs under its east wing.
export function buildVista(parts){
  const {layout:{avenue},cube,cap,ring,disc,arch,m,kit}=parts
  const railLight=new T.Color(.88,.476,.215)
  // Keep the blue valley legible below the red-lit audience stair.
  const {defines,uniforms,vertexShader,fragmentShader,side}=m.edge
  const distantStone=new T.ShaderMaterial({defines,vertexShader,fragmentShader,side,
    uniforms:{...uniforms,haze:{value:new T.Vector3(.87,1.04,1.24)}}})
  // Match the lower hemisphere of the night sky before the 1,960 m clip.
  const valley=new T.ShaderMaterial({vertexShader,fragmentShader:`
    varying vec3 P;
    void main(){
      float fade=smoothstep(1130.,1910.,distance(P,cameraPosition));
      gl_FragColor=vec4(mix(vec3(.046,.093,.165),vec3(.021,.043,.087),fade),1.);
    }`})
  // A cloud bank below the lowest bridge softens the cut from
  // distant roofs to bedrock. All walkable levels are above it.
  const cloud=new T.ShaderMaterial({vertexShader,uniforms:{time:uniforms.time},transparent:true,depthWrite:false,
    fragmentShader:`
      varying vec3 P;
      uniform float time;
      float mist(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 q=vec4(0.,1.,79.,80.)+dot(i,vec2(1.,79.));
        vec4 h=fract(sin(q)*43758.54);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
      void main(){
        vec2 uv=P.xz*vec2(.006,.012)+vec2(-.004,.001)*time+P.y*.024;
        float n=.49*mist(uv)+.31*mist(uv*2.72)+.14*mist(uv*7.48)+.06*mist(uv*17.4);
        float fade=1.-smoothstep(1320.,1890.,distance(P,cameraPosition));
        float density=mix(.65,.28,smoothstep(55.,283.,P.y));
        gl_FragColor=vec4(mix(vec3(.022,.05,.099),vec3(.131,.226,.381),n),fade*density*(.22+.96*n));
      }`})
  for(const y of [48,154,269])
    parts.put(parts.plane,cloud,0,y,-1020,5400,5200,1,0xffffff,0,-Math.PI/2,0,1960)
  function put(g,mat,x,y,z,w,h,d,c,r,rx,rz){
    if(x< -266&&z< -1090&&y+h/2>397.1)return
    if(x< -540||x>732||y< -8&&Math.max(w,d)<30)return
    // The foot of the survey is visible from the top parapet. Extend it beyond the far plane.
    if(y<0&&w>1600&&d>1600)return parts.put(g,valley,x,y,z,6000,h,6000,c,r,rx,rz,1960)
    // This landmark is already a reduced mesh with world-sized vertices (unit instance scale).
    if(g.userData.calyxPart)return parts.put(g,mat===m.glow?mat:distantStone,x,y,z,w,h,d,c,r,rx,rz,1960)
    const size=Math.max(w,h,d)
    // Keep the eastern eaves and their masonry together. At this scale
    // omitting the footing leaves turrets suspended above the mist.
    if(z< -576&&x>254&&y<275){
      if(g===parts.plane&&mat===m.glow&&h>4&&z< -766)
        return parts.put(g,m.glow,x,y,z,1.46,h,d,c,r,rx,rz,1460)
      if(g===kit.star&&mat===m.glow&&h>.51)
        return parts.put(disc,m.glow,x,y,z,1.56,1.68,1,c,-Math.PI/2,-.55,0,1520)
      if(g===cube||g.type==='CylinderGeometry'||g.type==='ConeGeometry'||g.type==='DodecahedronGeometry'){
        if(size>10&&Math.max(w,d)>3.6)
          return parts.put(g,distantStone,x,y,z,w,h,d,c,r,rx,rz,1670)
      }
    }
    // Retain the clock's narrow lit lancets and the ends of the rooflines
    // that are visible behind the bridge on the downward view from 119.
    if(z< -873&&x>250&&mat===m.glow&&h>5&&(g===cube||g===kit.slit))
      return parts.put(cube,m.glow,x,y,z,Math.max(.6,w),h,d,c,r,rx,rz,1480)
    if(x>340&&x<420&&z< -940&&z> -1020&&y>410){
      // The gallery sees the north and west dials, including both hands.
      if(g===disc||g===ring||g===cube&&d===.16){
        if(r<Math.PI)return
      }else if(size<4&&g.type!=='CylinderGeometry')return
    }else if(y>295&&z< -960&&x>=-300&&x<365){
      // Carry the glints along the high parapet across the valley.
      if(g===cube&&w>16&&h===.15&&d===.24&&c===0xe3a552)
        return parts.put(g,m.glow,x,y,z,w,.57,.6,railLight,r,rx,rz,1260)
      // Preserve the existing bridge finials as small points of light.
      if(g===kit.star&&mat===m.glow)return parts.put(disc,m.glow,x,y,z,1.32,1.63,1,c,-Math.PI/2,-.62,0,1100)
      if(size<4&&g!==arch)return
    }else if(z>21||Math.abs(z+152)<12&&Math.abs(x)<38){
      if(size<8&&(g!==disc||w<2))return
    }else if(size<15||Math.max(w*d,w*h,d*h)<168)return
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
