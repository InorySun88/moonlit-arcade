// Both districts draw this masonry in Avenue coordinates. No walk or block
// is registered here. The outer gate and the breach retain their own doors.
import {PI,grid} from './geometry.js'
import {front,gatePlane} from './outer-gate.js'
import {wallOffset} from './outer-wall-plan.js'

const slate=0x515568,limestone=0xa4a6ad,gold=0xe7b86d,red=0x9d2632
const sides=[-1,1],bay=7.6,west=-18,east=16
export const curtainZ=27*bay

export function barbican({layout,box,put,m,kit:k,cube}){
  const near=layout.curtain,shift=near?wallOffset:0
  const wall=curtainZ-shift,gate=gatePlane-shift,h=(near?near.jump.from.h:31.36)-.55
  function face(x,z,yaw,i,top){
    const p=front(put,x,0,z,yaw)
    for(const y of [top-1.34,top-5.41,8.2])p(cube,m.trim,0,y,0,7.62,.47,.65,limestone,0,0,0,210)
    p(k.clusteredPier,m.edge,3.39,0,.06,.53,top,.53,limestone,0,0,0,195)
    if(i%3===0){
      p(cube,m.bronze,0,top-1.98,.27,3.37,.17,.68,gold,0,0,0,205)
      p(k.pennon,m.cloth,0,top-14.68,.53,1.57,12.7,.46,red,0,0,0,205)
      p(k.crownMark,m.bronze,0,top-9.17,.89,1.13,1.64,.47,gold,0,0,0,184)
    }else p(k.slit,m.glow,0,top-4.92,.07,.31,2.65,.12,gold,0,0,0,163)
  }
  // Keep the lower terrace seats and both original openings, including
  // the tall jamb at x=3.39 that carries the outer lock.
  for(let i=west;i<=east;i++){
    const x=i*bay,roof=i>=-7&&i<=-5||i>=5&&i<=8
    const top=roof?(near?near.jump.to.h:26.88)-.55:h,base=i===0?5.62:i===-8?5.36:-.2
    if(near?.ruins&&Math.abs(x-near.jump.from.x)<.01){
      // The broken ledge overhangs the undercut face of the high walk.
      const spring=near.jump.to.h+.38
      box(x,(spring+base)/2,wall,7.61,spring-base,7.49,m.stone,slate,0,620)
      box(x-.76,(top+spring)/2,wall,6.09,top-spring,7.49,m.stone,slate,0,620)
    }else box(x,(top+base)/2,wall,7.61,top-base,7.49,m.stone,slate,0,620)
    if(near){
      face(x,wall+3.74,0,i,top)
      if(i!==west&&i!==east)face(x,wall-3.74,PI,i,top)
    }
    if(i< -7||i>14){
      box(x,h+.36,wall,7.6,.9,7.93,m.edge,limestone,0,540)
      for(const dx of [-2.61,0,2.61])box(x+dx,h+1.59,wall+3,1.61,1.62,1.36,m.stone,slate,0,330)
    }
  }
  box((west+east)*bay/2,-48.08,wall,(east-west+1)*bay,95.84,7.48,m.stone,slate,0,620)
  for(const s of sides){
    const x=(s<0?west:east)*bay
    // Each side has one unbroken core. The last half bay enters a
    // projecting bond on the main wall, beyond both workshop footprints.
    const end=gate+bay,length=wall-3.74-end,mid=end+length/2
    box(x,(h-96)/2,mid,7.49,h+96,length,m.stone,slate,0,620)
    box(x,h+.36,mid-.1125,7.93,.9,length-.225,m.edge,limestone,0,540)
    for(let i=0;i<24;i++){
      const z=wall-(i+1)*bay
      if(near)for(const d of sides)face(x+3.74*d,z,d*PI/2,i,h)
      for(const dz of [-2.61,0,2.61])box(x+s*3,h+1.59,z+dz,1.36,1.62,1.61,m.stone,slate,0,330)
    }
    // The corner merlon belongs to both faces. Carry the side string
    // courses up to the outside shaft without decorating the buried face.
    for(const dz of [0,-2.61])box(x+s*3,h+1.59,wall+dz,1.36,1.62,1.61,m.stone,slate,0,330)
    if(near){
      face(x+s*3.74,wall,s*PI/2,1,h)
      const u=x+s*3.56,z=wall+3.56
      put(k.clusteredPier,m.edge,u,0,z,.94,h+1,.94,limestone,0,0,0,285)
      put(k.abacus,m.edge,u,h+.87,z,1.19,.61,1.19,limestone,0,0,0,285)
      put(k.pinnacle,m.edge,u,h+1.48,z,1.04,5.26,1.04,slate,0,0,0,285)
    }
    // The return, pier and north curtain overlap at their feet. Keep
    // the through coping intact above this lower T junction.
    box(x,(h-95)/2,gate+4,9.48,h+97,7.6,m.stone,slate,0,620)
    box(x,h+1.29,gate+4,9.84,.86,8,m.edge,limestone,0,540)
    for(const d of sides)put(k.clusteredPier,m.edge,x+d*4.49,0,gate+7.47,.66,h+1,.66,limestone,0,0,0,291)
  }
}

// The existing two gate bastions have staggered foundations. The same
// footprints, including the four receding halls, are used by the two LODs.
export const bastions=[
  {side:-1,x:-262.2,z:-11.4,radius:23,top:139},
  {side:1,x:216.6,z:-26.6,radius:18,top:108}
]
// Start and finish inside the third halls. Step out before the cellar,
// ballroom and lower keep, and turn behind the crypt and waterworks.
export const northWall=[
  [248.6,-144.4],[516.8,-144.4],[516.8,-425.6],[638.4,-425.6],[638.4,-562.4],
  [896.8,-562.4],[896.8,-1094.4],[744.8,-1094.4],[744.8,-1436.4],[410.4,-1436.4],
  [410.4,-1808.8],[-68.4,-1808.8],[-68.4,-1938],[-197.6,-1938],[-197.6,-2196.4],
  [-881.6,-2196.4],[-881.6,-1786],[-980.4,-1786],[-980.4,-1421.2],[-896.8,-1421.2],
  [-896.8,-1026],[-509.2,-1026],[-509.2,-144.4],[-299.2,-144.4]
]
export function mainCurtain({layout,box,put,m,kit:k,rock}){
  const shift=layout.curtain?wallOffset:0,gate=gatePlane-shift
  // The two bastions stand on ridges. Between them keep the bed at
  // Avenue depth, under every vault and well in the two loaded districts.
  // Keep the bed edges past the existing far planes in both districts.
  const xs=[-4300,-342,-285.2,-196,196,234.6,304,4300],zs=[4100,96,-19,-144.4,-163,-5100]
  const bed=grid(xs.length-1,zs.length-1,(u,v)=>{
    const i=Math.round(u*(xs.length-1)),j=Math.round(v*(zs.length-1))
    return [xs[i],(i===2||i===5)&&(j===2||j===3)?-1.5:-95,zs[j]]
  })
  put(bed,m.stone,0,0,-shift,1,1,1,0x172b36,0,0,0,2620)
  for(const {side:s,x,z,radius} of bastions){
    // The wing passes *under* the 17.92 m floor of 44/490 and 494.
    // Its shallow footing stays well above the wine-vault roof.
    const lip=s<0?73.4:58.2,reach=Math.abs(x)+radius
    // Match the apron of the high walks. Recess the deeper footing to
    // the existing face so the rift still sees the west rampart beneath it.
    box(s*(lip+20.6)/2,8.165,gate,lip-20.6,17.27,7.49,m.stone,slate,0,640)
    box(s*(lip+49.5)/2,-6.2,gate,lip-49.5,11.6,7.42,m.stone,slate,0,640)
    box(s*(lip+20.6)/2,17.01,gate,lip-20.6,.62,7.91,m.edge,limestone,0,540)
    const top=36.4,mid=s*(reach+lip)/2,width=reach-lip
    // Continue the shallow footing over the B8 wash channel (456/2–3).
    // Resume full depth one bay east of its centre, past the vault shell.
    const deep=s>0?9*bay:lip
    if(s>0)box((lip+deep)/2,(top-12)/2,gate,deep-lip,top+12,7.49,m.stone,slate,0,1160)
    box(s*(deep+reach)/2,(top-96)/2,gate,reach-deep,top+96,7.49,m.stone,slate,0,1160)
    for(const y of [top+.32,top-2.6,top-8.22,8.2])
      box(mid,y,gate,width,.79,8.15,m.edge,limestone,0,640)
    const bays=Math.round(width/bay),joint=s<0?west*bay:east*bay
    for(let i=0;i<bays;i++){
      const u=s*(lip+(i+.5)*width/bays)
      for(const dx of [-2.51,0,2.51])box(u+dx,top+1.54,gate+3,1.65,1.69,1.5,m.stone,slate,0,395)
      if(i%2)put(k.clusteredPier,m.edge,u,0,gate-3.82,.92,top,.92,limestone,0,0,0,301)
      if(Math.abs(u-joint)<7||Math.abs(u)>=Math.abs(x))continue
      if(i%2){
        put(k.counterfort,m.stone,u,-4,gate+3.74,1.34,top+4,2.53,0x787d8d,0,0,0,358)
        put(k.pinnacle,m.edge,u,top,gate+4.3,.94,5.23,.94,limestone,0,0,0,326)
      }else put(k.slit,m.glow,u,top-7,gate+3.79,.43,3.48,.11,gold,0,0,0,290)
    }
    // East bastion sits further north. Return the entire width of the
    // elbow north into the extant tower rather than meeting at one edge.
    const depth=gatePlane-z
    box(s*reach,(top-96)/2,gate-depth/2,7.49,top+96,depth+7.49,m.stone,slate,0,1160)
    box(s*reach,top+.34,gate-depth/2,8.15,.8,depth+8.15,m.edge,limestone,0,640)
  }
  for(let i=1;i<northWall.length;i++){
    const [x,z]=northWall[i-1],[u,v]=northWall[i]
    const w=Math.abs(x-u)+12,d=Math.abs(z-v)+12,top=42+6*(i%3)
    box((x+u)/2,(top-96)/2,(z+v)/2-shift,w,top+96,d,m.stone,slate,0,2620)
    box((x+u)/2,top,(z+v)/2-shift,w+1.2,1.4,d+1.2,m.edge,limestone,0,2620)
    // The inner corners rise out of the ridge; keep the entire rock skirt
    // within the surveyed clearance to the cellar and the lower districts.
    const count=Math.ceil(Math.max(w,d)/61)
    for(let j=0;j<count;j++){
      const t=(j+.5)/count
      put(rock,m.stone,x+(u-x)*t,-54,z+(v-z)*t-shift,x===u?16:48,62+i%4*3,z===v?16:48,0x373e4e,0,0,0,900)
    }
  }
}
