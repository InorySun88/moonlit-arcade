import {pineNeedles} from './skybridge-gardens.js'

// Four *scenery* courts beneath the 488/494 walks (01-outer-wall/specs, views 02/04/05).
// No grid tiles, blocks, nav hints, lamps, dynamic reflections or new asset downloads.
// Build against the existing gate/curtain, not across either workshop or its fissure.
export function innerGateCourts({layout,put,box,cube,disc,drum,rock,ring,proxies,kit:k,m}){
  const bay=7.6,z=u=>(1-u)*bay
  const masonry=0x606577,paving=0x747787,coping=0x93959d
  const lawn=0x4b5642,hedge=0x34463b,brass=0xb69860
  // Same serrated pine profile and dark foliage used in the outer-wall valley.
  // Never make another solid cone or use glossy, new botanical material here.
  const needles=pineNeedles()
  const pine=(x,z,y,h,phase,layers)=>{
    const bark=0x542e25
    put(drum,m.plain,x,y+h*.32,z,.13,h*.66,.13,bark,0,0,0,102)
    for(let j=0;j<layers;j++){
      const t=j/(layers-1),r=h*(.205-.125*t)
      put(needles,m.plain,x,y+h*(.17+.52*t),z,r,h*.34,r,
        j%2?0x3a5f56:0x294344,phase+j*.71,0,0,108)
    }
  }
  // Every slab is shallow: the 450–456 cellar descent runs under the east walk.
  const bed=(a,b,n,s,y,depth,mat,tint,range=130)=>{
    box((a+b)/2,y-depth/2,(n+s)/2,Math.abs(b-a),depth,s-n,mat,tint,0,range)
  }
  // A surviving stretch of slate eaves with blind pointed bays. The broken
  // gable ends expose solid masonry, not another open passage. These use
  // the same slate, dressed stone and gothic profiles as the adjacent gate.
  const cloister=(x,z,side)=>{
    const length=20.0,depth=4.2
    box(x,2.46,z,length,5.16,depth,m.stone,masonry,0,122)
    for(const d of [-1,1])
      put(cube,m.stone,x,5.54,z+d*.99,length+.45,.29,2.64,0x44485c,0,d*.42,0,128)
    for(const dx of [-6.5,0,6.5]){
      put(k.ogive,m.plain,x+dx,.12,z+side*2.14,2.62,3.62,.065,0x343946,side<0?Math.PI:0,0,0,98)
      put(k.archivolt,m.edge,x+dx,.07,z+side*2.27,2.64,3.75,.16,coping,side<0?Math.PI:0,0,0,105)
    }
  }
  // Nobody can approach the instruments: the shared 32-sided ring proxy is
  // crisp at the nearest legal camera without the full close-up metal moulding.
  const hoop=proxies.get(ring)
  const innerNorth=z(74.44),innerSouth=z(68.52)
  for(const [id,side,outerWall,south] of [[488,-1,-18,z(64.60)],[494,1,16,z(63.20)]]){
    const walk=layout.zones.get(id).cells.find(t=>t.u===70).x
    const x=d=>side*d,at=(a,b,...rest)=>bed(x(a),x(b),...rest),inner=Math.abs(walk)-bay/2+.015
    const outer=Math.abs(walk)+bay/2-.015,edge=(Math.abs(outerWall)-.5)*bay+.08
    const n=innerNorth,s=innerSouth,cz=(n+s)/2,cx=(bay/2+inner)/2
    at(bay/2-.025,inner,n,s,-.085,.55,m.stone,paving)
    // The actual u68/u69 merlon gaps also see the base behind the south
    // garden edge. Stop at the south face of u67: the eastern u66 stair
    // and the old-tree fault farther south are independent playable space.
    // The east boundary tucks against the existing side chamber; don't cap it.
    const footEast=side>0?1.5*bay-.025:bay/2-.025
    const footSouth=z(66.54)
    at(footEast,inner,s-.03,footSouth,-.18,.48,m.stone,masonry,102)
    // Interrupted coping and a few half-buried masonry blocks terminate the
    // blind terrace instead of a continuous invitation to walk farther south.
    for(const [a,b] of [[footEast,footEast+7.4],[inner-9.2,inner]])
      at(a,b,footSouth-.48,footSouth-.03,.31,.56,m.stone,paving,97)
    for(const [a,d,w,angle] of [[footEast+10.8,1.1,1.57,.29],[inner-12.4,1.95,2.04,-.47],[inner-8.7,3.2,1.12,.74]])
      put(rock,m.stone,x(a),-.03,footSouth-d,w,.37,w*.64,paving,angle,.18,side*.10,96)
    // The west room 46 side wall is visible further south around the u69
    // merlon. Its narrow *outside* footing has no playable tiles: abut the
    // terrace and existing wall, not the east cellar stairs or old-tree fault.
    if(side<0){
      const end=z(64.5)-.02
      at(11.42,26.6,footSouth,end,-.18,.48,m.stone,masonry,102)
      for(const [a,b] of [[11.54,16.4],[21.95,26.6]])
        at(a,b,end-.38,end-.02,.27,.45,m.stone,paving,96)
      for(const [u,v,w,rot] of [[25.7,end-1.9,1.42,.37],[24.5,end-3.1,1.08,-.65]])
        put(rock,m.stone,x(u),-.03,v,w,.36,w*.71,paving,rot,.17,-.13,96)
    }
    // The narrow lane is still the only way to 56: a continuous low terrace lip,
    // not another doorway or staircase into the sunken ornamental courts.
    at(bay/2+.08,bay/2+.88,n,s,1.03,1.14,m.stone,masonry)
    at(bay/2+.04,bay/2+.93,n,s,1.19,.16,m.edge,coping)
    for(const end of [n,s]){
      at(bay/2+.93,inner,end-.38,end+.38,.84,.97,m.stone,masonry)
    }

    // Keep one original gallery end in each water court, the missing opposite
    // stretch is not rebuilt across the ruined courtyards.
    cloister(x(cx),side<0?n+2.75:s-2.75,side<0?1:-1)

    // The old basin and dial still read from the parapet. Reuse the moon-court
    // stone/water and the existing dial bands, without the indoor 21-step
    // armillary carving, extra lights, geometry copies or a new water target.
    put(drum,m.edge,x(cx),.08,cz,5.65,.34,5.65,coping,0,0,0,132)
    put(k.basin,m.edge,x(cx),.21,cz,4.04,1.51,4.04,coping,0,0,0,118)
    put(disc,m.tide,x(cx),1.525,cz,4.20,4.20,1,0x67a5aa,0,-Math.PI/2,0,118)
    put(drum,m.bronze,x(cx),2.30,cz,.38,1.64,.38,brass,0,0,0,99)
    put(hoop,m.bronze,x(cx),4.77,cz,2.30,2.30,1,brass,side*.37,.37,side*.12,107)
    put(hoop,m.bronze,x(cx),4.77,cz,2.13,2.13,1,brass,side*1.61,-.46,.18,99)
    for(const a of [-1,1])for(const b of [-1,1]){
      const px=cx+a*10.75,pz=cz+b*10.0
      at(px-3.92,px+3.92,pz-3.34,pz+3.34,.19,.34,m.stone,masonry)
      at(px-3.48,px+3.48,pz-2.91,pz+2.91,.30,.17,m.plain,hedge)
      // One broken planter in each water court instead of a pristine copy
      // of the pre-damage drawing. Its masonry stays inside the garden.
      if(a*b===side&&a<0){
        for(const q of [-1,1])put(rock,m.stone,x(px+q*1.44),.46,pz+.63*q,1.37,.64,1.02,paving,q*.71,.19,.3,94)
      }else pine(x(px),pz,.30,4.8,px*.18,3)
    }

    // Outboard of each walk is its own broad lawn, bounded by the actual
    // perimeter curtain (different east/west spans), not a road to another zone.
    const ln=z(74.47),width=edge-outer,d=south-ln,mid=(ln+south)/2
    at(outer,edge,ln,south,-.12,.54,m.stone,masonry)
    at(outer+1.4,edge-1.4,ln+1.4,south-1.4,-.02,.15,m.plain,lawn)
    for(const b of [ln+2.3,south-2.3])
      at(outer+2.25,edge-2.25,b-.46,b+.46,.62,.68,m.plain,hedge)
    // The long edging is interrupted where the coping has fallen.
    for(const p of [outer+2.7,edge-2.7]){
      at(p-.45,p+.45,ln+2.45,mid+d*.055,.68,.72,m.plain,hedge)
      at(p-.45,p+.45,mid+d*.15,south-2.45,.57,.61,m.plain,hedge)
    }
    for(const [u,v,h] of [[.16,.21,6.3],[.74,.32,4.7],[.36,.73,5.3],[.83,.79,6.9]]){
      const tx=x(outer+width*u),tz=ln+d*v
      pine(tx,tz,-.02,h,u*7,4)
      // The ground under the cypresses is patchy, irregular and interrupted
      // by the weathered stone already used on the adjacent castle walls.
      for(const q of [-1,1])
        put(rock,m.plain,tx+side*q*h*.59,-.028,tz+h*.32*q,h*.66,.052,h*.38,
          q<0?0x454e38:0x515741,u*7+q,0,0,96)
    }
    // Fallen coping along the edge, deliberately offset and half sunk; the
    // interior is not levelled into a new walkable-looking stone road.
    for(const [u,v,w] of [[.13,.067,3.3],[.32,.94,2.15],[.94,.48,2.6],[.89,.52,1.45]])
      put(rock,m.stone,x(outer+width*u),.16,ln+d*v,w,.37,w*.7,
        u<.5?paving:masonry,u*13,0,side*.13,92)
  }
}
