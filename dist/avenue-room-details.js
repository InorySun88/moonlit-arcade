import * as T from './vendor/three.js'
import {placements} from './avenue-room-detail-points.js'
// Room-scale work traces, not quest objects: the same placement design used by
// the review atlas. No collision registration, extra lights, animation or LOD.
export function dressAvenue({put,cube,drum,m}){
  const near=29,brass=0xb59860,iron=0x535b5a,dark=0x302c2d,pale=0xcbbfa4,green=0x517067,terra=0x865745
  const annulus=new T.RingGeometry(.66,1,16)
  const silhouette=new T.Shape().moveTo(-.08,-.48).bezierCurveTo(-.12,-.30,-.15,.02,-.35,.31).quadraticCurveTo(-.42,.38,-.48,.40).lineTo(-.46,.47).bezierCurveTo(-.35,.43,-.21,.33,-.14,.16).bezierCurveTo(-.06,-.06,-.05,-.35,-.025,-.47).closePath()
  const profile=new T.ShapeGeometry(silhouette,10)
  for(const [id,kind,x,y,z,r] of placements){
    const co=Math.cos(r),si=Math.sin(r)
    function part(g,mat,u,t,v,w,h,d,col,rot=0,rx=0){put(g,mat,x+u*co+v*si,y+t,z-u*si+v*co,w,h,d,col,r+rot,rx,0,near)}
    const slab=(u,t,v,w,h,d,color=iron,rot=0,mat=m.bronze)=>part(cube,mat,u,t,v,w,h,d,color,rot)
    const disk=(u,t,v,rad,h,col,mat=m.bronze)=>part(drum,mat,u,t,v,rad,h,rad,col)
    const ring=(u,t,v,w,d,col,g=annulus,rot=0)=>part(g,m.bronze,u,t,v,w,d,1,col,rot,-Math.PI/2)
    if(kind==='ferrule'){
      slab(0,.026,0,.53,.046,.58,green);ring(0,.055,0,.19,.19,brass)
      disk(0,.052,0,.119,.033,dark,m.plain)
      for(const s of [-1,1])slab(s*.205,.060,s*.18,.061,.022,.115,pale,.13*s)
    }else if(kind==='gauge'){
      slab(0,.031,0,1.38,.055,2.33,terra,0,m.plain)
      slab(0,.068,0,.035,.014,2.07,pale)
      // A bell sweeps out at the lip; an ordinary ellipse looks like another seal.
      for(const s of [-1,1])part(profile,m.bronze,s*.045,.082,0,s*1.29,2.04,1,brass,0,-Math.PI/2)
      for(const v of [-.86,-.45,.01,.46,.89])slab(0,.078,v,.13,.016,.034,iron)
      disk(0,.077,-.88,.067,.035,pale)
    }else if(kind==='hitch'){
      slab(0,.026,0,.55,.046,.70,0x654936,0,m.plain);ring(0,.076,0,.241,.278,iron);slab(0,.104,-.195,.24,.075,.091,brass)
      for(const s of [-1,1])disk(s*.199,.06,s*.245,.036,.033,pale)
    }else if(kind==='seal'){
      slab(0,.026,0,.76,.047,1,green);disk(0,.071,-.12,.262,.05,0x985e44,m.plain);ring(0,.098,-.12,.19,.19,brass)
      slab(0,.101,-.12,.203,.009,.059,pale,-.6);for(const s of [-1,0,1])slab(s*.188,.064,.31,.105,.016,.032,pale)
    }else if(kind==='measure'){
      slab(0,.026,0,.44,.047,1.57,0x444d4b,0,m.edge);slab(-.07,.054,0,.065,.014,1.47,brass)
      for(let i=-3;i<=3;i++)slab(i%3?.018:.061,.057,i*.197,i%3?.16:.243,.012,.028,i%3?green:pale)
    }else if(kind==='repair'){
      for(const s of [-1,1]){
        slab(s*.024,.033,s*.324,.47,.05,.089,iron,s*.132)
        for(const v of [-1,1])slab(v*.201+s*.024,.039,s*.324,.099,.05,.159,brass,-s*.12)
      }
    }else if(kind==='tally'){
      slab(0,.028,0,.59,.052,.99,green)
      for(let i=0;i<3;i++){slab(-.135+i*.139,.057,.01,.085,.019,.62,dark);if(i!==1)slab(-.135+i*.139,.076,-.06+i*.061,.081,.023,.42,i?pale:brass)}
      disk(.21,.055,.399,.038,.02,pale)
    }else if(kind==='mortuary'){
      slab(0,.021,0,.51,.034,1.06,0x434045,0,m.edge);for(let i=-1;i<=1;i++)slab(-.045,.047,.23*i,.34-i*.042,.018,.052,i===0?pale:iron)
      disk(.182,.052,-.395,.038,.019,brass)
    }else if(kind==='loading'){
      slab(0,.028,0,.86,.049,1.64,iron)
      for(const s of [-1,1]){slab(s*.214,.057,0,.082,.018,1.47,dark);for(const t of [-1,1])disk(s*.335,.060,t*.697,.047,.026,brass)}
    }else if(kind==='votive'){
      disk(0,.038,0,.274,.071,0x777a70,m.edge);ring(0,.082,0,.233,.233,brass);disk(.045,.111,.014,.129,.061,iron);disk(.045,.145,.014,.082,.035,0x9a8471,m.plain)
    }
  }
}
