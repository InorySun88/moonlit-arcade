import * as T from './vendor/three.js'
import {PI,tau,sin,cos} from './geometry.js'

// The crossing is in campaign coordinates, not in an individual room's frame.
export const lanternZ=-407
export function chapelStonework({put,kit,m,cube,cap,plane},octagon=new T.CylinderGeometry(1,1,1,8).rotateY(PI/8)){
  const pale=0xdbceaf,limestone=0xb1a694,slate=0x57535a,ink=0x30303a,blue=0x4a515d,gold=0xe3a552
  const warm=new T.Color(2.37,1.28,.5),amber=new T.Color(.767,.439,.237)
  const solid=(g,mat,x,y,z,w,h,d,c,r=0,rz=0)=>put(g,mat,x,y,z,w,h,d,c,r,0,rz,1960)
  function finial(x,y,z,s){
    solid(cap,m.bronze,x,y+s,z,.31*s,2*s,.31*s,gold)
    solid(kit.star,m.glow,x,y+1.61*s,z,.13*s,.38*s,.13*s,warm)
  }
  function turret(x,z,h,w,spire,tint=slate,base=-25){
    const r=w*.57
    solid(octagon,m.stone,x,(h+base)/2,z,r,h-base,r,limestone)
    for(const a of [h-.26,h-2.38])solid(octagon,m.edge,x,a,z,r*1.12,.38,r*1.12,pale)
    solid(cap,m.edge,x,h+spire/2,z,r*1.25,spire,r*1.25,tint,PI/8)
    for(let i=0;i<4;i++){
      const a=i*PI/2
      solid(plane,m.glow,x+sin(a)*r*.93,h-1.37,z+cos(a)*r*.93,.135*w,1.31,1,amber,a)
    }
    finial(x,h+spire,z,.25+w*.081)
  }
  function chapel(g,mat,x,y,v,w,h,d,c,r=0){
    put(g,mat,x,y,v,w,h,d,c,r,0,0,760)
  }
  function window(x,y,v,w,h,r=0){
    const layer=(g,mat,d,u,c)=>chapel(g,mat,x+sin(r)*d,y,v+cos(r)*d,w,h,u,c,r)
    layer(kit.ogive,m.plain,.07,.48,ink)
    layer(kit.ogive,m.glass,.29,.17,pale)
    layer(kit.trefoil,m.glow,.39,.08,amber)
    layer(kit.tracery,m.edge,.74,.52,limestone)
    layer(kit.archivolt,m.edge,.88,.95,pale)
    layer(kit.giltRib,m.bronze,1.03,.39,gold)
  }
  function lantern(upperOnly=false){
    const v=lanternZ
    for(const [y,h,r] of [[88,64,34],[152,54,30],[206,18,24]]){
      if(upperOnly&&y<152)continue
      solid(octagon,m.stone,0,y+h/2,v,r,h,r,blue)
      for(const k of [y+1,y+h-1])solid(octagon,m.edge,0,k,v,r+1.47,1.7,r+1.47,pale)
      for(let j=0;j<8;j++){
        const a=tau*j/8
        window(.921*r*sin(a),y+2.12,v+.921*r*cos(a),r*.307,h*.852,a)
        turret(r*sin(a+PI/8),v+r*cos(a+PI/8),y+h+3.1,4.02,19.91,slate,y)
      }
    }
    solid(cap,m.edge,0,240,v,24.47,36.44,24.47,blue,PI/8)
    for(let i=0;i<8;i++){
      const a=tau*(i+.5)/8
      // Ridge seams converge on the central pinnacle.
      put(cube,m.edge,12.5*sin(a),240,v+12.5*cos(a),.85,44.7,.96,limestone,a,-.588,0,812)
    }
    chapel(kit.pinnacle,m.edge,0,251,v,3.11,18.64,3.11,blue)
    finial(0,268,v,2.7)
  }
  return {finial,turret,chapel,window,lantern}
}
