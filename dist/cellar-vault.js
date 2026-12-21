import {shops} from './cellar-shops.js'
import {pierDress,lantern,pendant,stairHead,stairRail,stairBrace} from './cellar-arcade.js'
import {stairRunner} from './cellar-inlay.js'
import * as T from './vendor/three.js'
import {PI,V,grid,join,random} from './geometry.js'

const bay=7.6,half=3.8,sides=[-1,1]
const brass=0xd09a54,iron=0x493d39,beam=0x5b3525,oak=0x855031,boot=0x514955
const amber=new T.Color(1.49,.47,.11)
const racks=[[-40,-39],[-36,-34],[-30,-28],[-25,-25]]
const styles={
  old:{floor:0xc7b6a3,wall:0x958377,trim:0xc1aa91,metal:0xc98b45,wood:0x60311f},
  tax:{floor:0xc9b8b2,wall:0x90817b,trim:0xd8c5ab,metal:0xd19c54,wood:0x602625},
  river:{floor:0xabc5cd,wall:0x687e89,trim:0xa2bcc0,metal:0x78a8a1,wood:0x2d4042}
}
const spring=id=>id===91?15.83:id===1?9.61:[14,25,35,42,57,94].includes(id)?10.18:8.39+id%4*.27
const rise=id=>id===91?3.46:2.33
const cap=t=>t?.step?10.86:t?spring(t.id)+rise(t.id):0
const wash=t=>t.b===29&&t.id!==78

// Each 15.2 m groin is four rotations of one quarter. Matching at the
// half-bays lets the same masonry follow the stepped outline of a shop.
function groins(){
  const profile=u=>Math.sqrt(u*(2-u))
  const skin=join([
    grid(6,6,(u,v)=>[bay*(u-.5),profile(Math.max(u,v)),bay*(v-.5)]),
    grid(1,1,(u,v)=>[bay*(u-.5),1.035,bay*(v-.5)])
  ])
  const rib=grid(9,4,(u,v)=>{
    const k=u*u,a=bay*(k-.5),d=(v-.5)*.49
    return [a+d,profile(k)+Math.abs(d)*.58-.113,a-d]
  })
  const trim=grid(9,1,(u,v)=>{
    const k=u*u,a=bay*(k-.5),d=(v-.5)*.087
    return [a+d,profile(k)-.121,a-d]
  })
  const shell=grid(3,3,(u,v)=>[bay*(u-.5),profile(Math.max(u,v)),bay*(v-.5)])
  return {skin,rib,trim,shell}
}

// Splits follow the grain. The dark subfloor remains just below the seams
// where the ends of two reused timbers no longer meet.
function duckboards(seed){
  const rand=random(seed),parts=[[],[],[],[]]
  for(let i=0;i<19;i++){
    const z=.4*(i-9),seam=(i%3-1)*1.35+rand()-.5
    for(const side of sides){
      const left=side<0?-half:seam,right=side<0?seam:half
      const w=right-left-.031-rand()*.037,x=(left+right)/2
      const top=.006-rand()*.016
      const plank=new T.BoxGeometry(w,.104,.381-rand()*.031).translate(x,top-.052,z)
      parts[Math.floor(rand()*3)].push(plank)
      const score=x+side*(.17-w*.5)
      if(rand()<.48)parts[3].push(new T.BoxGeometry(.76,.008,.026).rotateY(rand()*.074-.037).translate(score+side*.36,top,z-.067))
      if(i%2===0)parts[3].push(new T.CylinderGeometry(.036,.037,.014,5).translate(score,top+.002,z+.071))
    }
  }
  return parts.map(join)
}

// The ten moving lamp slots only cover the immediate foreground. Bake
// diffuse spill into a small single-channel atlas when the hall is built.
// Each tile owns both edges, so upstairs lights cannot leak down a shaft.
function slate({layout,m,lanterns}){
  const edge=12,columns=Math.ceil(Math.sqrt(layout.tiles.size)),size=edge*columns
  const pixels=new Uint8Array(size*size),map=new T.DataTexture(pixels,size,size,T.RedFormat)
  map.minFilter=map.magFilter=T.LinearFilter
  const {defines,uniforms,vertexShader,fragmentShader,side}=m.floor
  // Floor UVs are world-projected. Reuse the interpolator for the light map
  // and store the texel origin in the integer part of each instance tint.
  const material=new T.ShaderMaterial({
    defines,side,uniforms:{...uniforms,spill:{value:map}},
    vertexShader:vertexShader.replace('tint=instanceColor;','tint=fract(instanceColor);')
      .replace('UV=uv;',`UV=(floor(instanceColor.rg)+.5+vec2(uv.x,1.-uv.y)*${edge-1}.)/${size}.;`),
    fragmentShader:'uniform sampler2D spill;\n'+fragmentShader.replace('vec3 color=lit*albedo*ao+extra;',`
      float amber=texture2D(spill,UV).r;
      lit+=vec3(1.92,.86,.302)*amber;
      extra+=vec3(.041,.014,.002)*amber*amber;
      vec3 color=lit*albedo*ao+extra;
    `)
  })
  material.addEventListener('dispose',()=>map.dispose())
  const tiles=new Map(),key=(i,j)=>i+1024*j
  let n=0
  function tile(t,color){
    const u=n%columns*edge,v=Math.floor(n/columns)*edge
    n++
    const k=key(Math.round(t.x/bay),Math.round(t.z/bay))
    if(!tiles.has(k))tiles.set(k,[])
    tiles.get(k).push({t,start:u+v*size})
    const tint=new T.Color(color)
    tint.r+=u;tint.g+=v
    return tint
  }
  function bake(){
    const step=bay/(edge-1)
    for(const lamp of lanterns){
      const x=Math.round(lamp.x/bay),z=Math.round(lamp.z/bay)
      for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
        const near=tiles.get(key(i,j))
        if(!near)continue
        for(const {t,start} of near){
          const height=lamp.y-t.h
          if(height<.25||height>8.3)continue
          const source=tiles.get(key(x,z))?.find(o=>o.t.h===t.h)
          if(source&&source.t.id!==t.id)continue
          const power=213/(.734+.051*height*height)
          const a=t.x-half-lamp.x,b=t.z-half-lamp.z
          for(let r=0;r<edge;r++)for(let c=0;c<edge;c++){
            const d=1-((a+c*step)**2+(b+r*step)**2)/37
            if(d<=0)continue
            const p=start+r*size+c
            pixels[p]=Math.min(255,pixels[p]+Math.round(d*d*d*power))
          }
        }
      }
    }
    map.needsUpdate=true
  }
  return {material,tile,bake}
}

export function cellarVault(parts,furniture){
  const {layout,kit,m,put,box,plane,cube,arch,lanterns,flight}=parts
  const floor=slate(parts)
  const shop=shops(parts,furniture)
  const cage=furniture.make('pier lantern',lantern),finery=furniture.make('shaft bands',pierDress)
  const standard=furniture.make('pennant',pendant)
  const {skin,rib,trim,shell}=groins()
  parts.proxies.set(skin,shell)
  const grille=join(Array.from({length:11},(_,i)=>new T.BoxGeometry(.058,.897,.071).translate(.64*(i-5),.558,0)))
  const bars=join([...Array.from({length:7},(_,i)=>new T.BoxGeometry(.041,1.89,.067).translate((i-3)*.26,.92,0)),
    ...sides.map(s=>new T.BoxGeometry(1.898,.083,.094).translate(0,.85+.51*s,0))])
  const downpipe=join([new T.CylinderGeometry(.155,.162,1,9).translate(0,.5,0),
    ...[.11,.42,.46,.84].map(v=>new T.CylinderGeometry(.212,.208,.017,10).translate(0,v,0))])
  const sewer=join(Array.from({length:23},(_,i)=>new T.BoxGeometry(.431,.029,.082).translate(0,0,bay*(i-11)/23)))
  const bricks=join(sides.flatMap(s=>Array.from({length:8},(_,i)=>
    new T.BoxGeometry(.233,.045,.923).translate(.302*s,0,(i-3.5)*.95))))
  const sleepers=join(Array.from({length:7},(_,i)=>new T.BoxGeometry(2.69,.026,.186).translate(0,0,bay*(i-3)/7)))
  const decking=[duckboards(479),duckboards(1913)]
  const wetWood=[0x796543,0x6f776b,0x4f6460,0x281e16]
  const clay=new T.Shape()
  for(let j=0;j<22;j++){
    const angle=j*PI/11,k=.817+Math.sin(j*84)*.147+Math.cos(j*2.46)*.169
    const x=Math.cos(angle)*k,z=Math.sin(angle)*k
    if(j)clay.lineTo(x,z)
    else clay.moveTo(x,z)
  }
  const silt=new T.ShapeGeometry(clay)
  const brace=join(sides.map(s=>new T.BoxGeometry(3.341,.275,.301).rotateZ(s*.764).translate(s*1.296,-1.164,0)))
  const frame=join([
    new T.BoxGeometry(.55,.51,.55).translate(0,.255,0),
    new T.BoxGeometry(.43,.73,.43).translate(0,.365,0),
    new T.BoxGeometry(.32,1.12,.32).translate(0,.56,0)
  ])
  function lamp(x,y,z,yaw,hang=0){
    if(hang>0)box(x,y+.29+hang/2,z,.039,hang,.039,m.bronze,iron,yaw,43)
    put(cage,furniture.material,x,y,z,1,1,1,0xffffff,yaw,0,0,62)
    lanterns.push(V(x,y,z))
  }
  function rail({x,z,h,angle:r,cell}){
    if(cell.step)return
    const style=styles[cell.zone.kind]
    if(wash(cell)){
      box(x,h+.161,z,bay,.354,.658,m.stone,0x7f887a,r,112)
      box(x,h+.36,z,bay,.104,.709,m.edge,0x616b57,r,72)
      drain(x-.826*Math.sin(r),h,z-.826*Math.cos(r),r+PI/2)
    }
    box(x,h+.06,z,7.61,.143,.23,m.edge,boot,r,147)
    box(x,h+.997,z,7.62,.162,.196,m.plain,oak,r,148)
    put(grille,m.bronze,x,h,z,1,1,1,style.metal,r,0,0,72)
    for(const u of [-3.69,0,3.69])put(frame,m.edge,x+Math.cos(r)*u,h,z-Math.sin(r)*u,.65,1,.65,style.trim,r,0,0,89)
    if((cell.i+cell.j)%3===0)lamp(x,h+1.55,z,r)
  }
  function pier(t){
    const {i,j,x,z,h,id}=t
    const px=x+half,pz=z-half,H=spring(id),style=styles[t.zone.kind]
    // An island column belongs wholly to the corner of four walk cells.
    const adjacent=t.links.filter(l=>l.to.id===id&&!l.to.open&&!l.to.step)
    if(!adjacent.some(l=>l.to.i===i+1)||!adjacent.some(l=>l.to.j===j+1))return
    if(!adjacent.some(l=>l.to.links.some(k=>k.to.id===id&&!k.to.open&&!k.to.step&&k.to.i===i+1&&k.to.j===j+1)))return
    layout.block(px,pz,.568,.568,H).layer=h
    put(kit.clusteredPier,m.edge,px,h,pz,.417,H,.417,style.trim,0,0,0,126)
    put(frame,m.stone,px,h,pz,2,1.08,2,boot,0,0,0,64)
    box(px,h+H-.201,pz,1.14,.554,1.14,m.trim,style.trim,0,86)
    box(px,h+H-.59,pz,.936,.154,.936,m.bronze,style.metal,0,63)
    box(px,h+.937,pz,1.078,.136,1.078,m.bronze,style.metal,0,42)
    put(finery,furniture.material,px,h,pz,1,H,1,style===styles.river?0xc0e6ff:0xffffff,0,0,0,33)
    if([1,2,4,7,11,19,26,29,31,33,39,42,44,45,46,47,54,64,65,66,77,84,86,96,99].includes(id)){
      const yaw=Math.atan2(t.zone.x-px,t.zone.z-pz)
      const a=px+.669*Math.sin(yaw),b=pz+.669*Math.cos(yaw)
      put(standard,furniture.material,a,h+3.091,b,1.51,1.459,1,style===styles.river?0x78deff:0xffffff,yaw,0,0,46)
    }
    if(t.zone.kind==='old'||id===1||id===8){
      for(const r of [0,PI/2]){
        put(brace,m.plain,px,h+H-.17,pz,1,1,1,oak,r,0,0,71)
        box(px,h+H-.14,pz,5.42,.383,.474,m.plain,beam,r,82)
      }
    }
    const side=(i+j)%4===0?1:-1
    box(px,h+2.18,pz+side*.546,.106,.091,.65,m.bronze,iron,0,42)
    lamp(px,h+2.519,pz+side*.776,0)
  }
  function ceiling(t){
    const {id,x,h,z}=t,style=styles[t.zone.kind],H=spring(id),R=rise(id)
    // The two relocated halls retain the vault pattern over their tables.
    const i=t.i+(id===1),j=t.j+(id===2)
    const r=i%2===0?(j%2===0?-PI/2:PI):(j%2===0?0:PI/2)
    put(skin,m.stone,x,h+H,z,1.001,R,1.001,style.wall,r,0,0,196)
    put(rib,m.edge,x,h+H,z,1,R,1,style.trim,r,0,0,86)
    put(trim,m.bronze,x,h+H,z,1,R,1,style.metal,r,0,0,42)
    if(i%2===0&&j%2===0&&id!==91)pier(t)
    if(id===91&&j%2===0){
      box(x,h+15.649,z,7.614,.593,.61,m.plain,beam,0,149)
      if(i%2===0&&!t.rack)lamp(x,h+6.84,z,0,8.32)
    }
  }
  function lintel(x,h,z,r,top,foot=6.73){
    if(top<=foot)return
    box(x,h+(top+foot)/2,z,7.68,top-foot,.57,m.stone,0x8c8380,r,181)
    box(x,h+foot+.06,z,7.69,.36,.786,m.plain,beam,r,98)
  }
  // Vents sit above a worker's head. A set-back lining behind the ironwork
  // blocks the outside view and leaves the passage along the wall clear.
  function vent(x,h,z,r,dx,dz,style,n){
    const cool=style===styles.river,double=style===styles.tax&&n%5!==1
    const level=h+(n%4===1?2.78:3.65)
    for(const u of double?sides:[0]){
      const a=x+dz*u*1.27,b=z-dx*u*1.27
      const recess=(g,material,d,sx,sy,sz,c,range)=>
        put(g,material,a+dx*d,level,b+dz*d,sx,sy,sz,c,r,0,0,range)
      recess(kit.ogive,m.plain,.344,1.08,2.49,.061,0x110f17,88)
      recess(kit.archivolt,m.edge,.5,1.08,2.49,.219,style.trim,83)
      if(n%3===0)recess(kit.slit,cool?m.glass:m.glow,.359,.884,2.231,.044,cool?0x8fa3be:amber,72)
      recess(bars,m.bronze,.421,1,1,1,iron,53)
      box(a+dx*.449,level-.023,b+dz*.449,2.554,.184,.387,m.edge,style.trim,r,68)
    }
  }
  function drain(x,h,z,r){
    box(x,h+.004,z,.451,.014,bay,m.plain,0x151823,r,72)
    put(bricks,m.stone,x,h+.018,z,1,1,1,0xa27358,r,0,0,73)
    put(sewer,m.bronze,x,h+.021,z,1,1,1,0x615456,r,0,0,38)
  }
  function cartway(x,h,z){
    put(sleepers,m.plain,x,h+.008,z,1,1,1,beam,0,0,0,81)
    for(const s of sides){
      box(x+s*.984,h+.022,z,.249,.041,7.603,m.plain,oak,0,131)
      box(x+s*.984,h+.045,z,.127,.017,7.607,m.bronze,0xbba07a,0,93)
    }
  }
  function muck(t){
    const {x,z,h,i,j,id}=t,n=Math.abs(i*71+j*47+i*j+id),timber=wash(t)||id===90||id===88
    const r=(id===74||id===85||id===90?PI/2:0)+(n%5<2?PI:0)
    if(timber){
      box(x,h-.37,z,bay,.593,bay,m.plain,0x211e1a,0,210)
      // Reduce distant board detail to a dark bed, without an unsealed floor.
      for(const [k,g] of decking[n%2].entries()){
        put(g,k===3?m.plain:m.edge,x,h,z,1,1,1,wetWood[k],r,0,0,k===3?36:85)
      }
      if(n%3===0){
        const angle=r+.027*(n%9-4)
        const a=x+(n%4-1.5)*.935,b=z+((n>>2)%4-1.5)*.888
        box(a,h+.022,b,3.32,.039,.41,m.edge,0xa88359,angle,58)
        for(const s of sides)box(a+Math.cos(angle)*s*1.48,h+.043,b-Math.sin(angle)*s*1.48,.088,.012,.332,m.bronze,iron,angle,34)
      }
    }else box(x,h-.305,z,bay,.61,bay,m.stone,n%2?0x677572:0x6d776e,0,205)
    // Only the water caught in low patches reflects the overhead pipes.
    if(n%4!==0){
      const a=x+(n%7-3)*.626,b=z+((n>>3)%7-3)*.619
      put(silt,m.edge,a,h+.009,b,1.58,.723,1,0x4e4831,n,-PI/2,0,52)
      put(silt,m.floor,a,h+.013,b,1.13,.487,1,0x393d31,n,-PI/2,0,51)
    }
  }
  // Empty wall bays hold the press's removable hoops, loading slings
  // and the wash-house's secondary return pipes, all within arm's reach.
  function service(x,h,z,r,dx,dz,id){
    const at=(g,mat,u,y,v,w,b,d,tint,range=48,yaw=r,rx=0,rz=0)=>
      put(g,mat,x+dz*u+dx*v,h+y,z-dx*u+dz*v,w,b,d,tint,yaw,rx,rz,range)
    if(id===66){
      for(const u of [-2.87,2.87]){
        at(downpipe,m.bronze,u,.17,.433,.91,8.25,.91,0x81aa91,71)
        at(kit.dialRim,m.bronze,u,1.33,.62,.421,.421,.71,brass)
        for(let j=0;j<3;j++)at(cube,m.bronze,u,1.33,.64,.82,.037,.048,brass,43,r,0,j*PI/3)
      }
      at(downpipe,m.bronze,-3.8,2.57,.415,1,bay,1,0xc18353,75,r,0,-PI/2)
      return
    }
    at(cube,m.plain,0,2.55,.39,6.91,.293,.246,beam,76)
    for(const s of sides){
      at(cube,m.plain,2.956*s,1.47,.389,.213,2.53,.247,oak,68)
      at(cube,m.bronze,2.956*s,2.558,.485,.297,.379,.157,brass)
    }
    if(id===8){
      for(const u of [-1.65,0,1.65]){
        at(kit.dialRim,m.bronze,u,1.76,.481,.781,.781,1.22,iron,73)
        at(kit.dialRim,m.bronze,u+.082,1.581,.561,.716,.716,1.11,0xaf763a,58)
        at(cube,m.bronze,u,2.361,.574,.084,.462,.112,brass)
      }
    }else for(let k=-4;k<=4;k++){
      if(k===0)continue
      const a=k*.497
      at(cube,m.plain,a,1.688,.442,.069,1.77,.071,oak,50,r,0,.048*k)
      at(cube,m.edge,a+.043*k,.802,.457,.273,.44,.083,0x8d7965,44,r,0,.048*k)
      at(cube,m.bronze,a-.039*k,2.526,.54,.113,.105,.162,brass,46)
    }
  }
  for(const t of layout.tiles.values()){
    if(t.step)continue
    const {x,z,h,id,i,j}=t,style=styles[t.zone.kind]
    if(wash(t)||t.b>=33)muck(t)
    else{
      box(x,h-.318,z,bay,.622,bay,m.stone,boot,0,221)
      put(plane,floor.material,x,h,z,bay,bay,1,floor.tile(t,style.floor),0,-PI/2,0,207)
    }
    if(!t.open)ceiling(t)
    if(id===91){
      if(i===-32)cartway(x,h,z)
      if(i===-33||i===-31||i===-38||i===-26)drain(x,h,z,0)
    }
    if(id===66&&j===60)drain(x,h,z+2.419,PI/2)
    if(id===8&&i===1)drain(x+2.476,h,z,0)
    for(const {to:q} of t.links){
      if(q.step||q.id!==id||!q.open||t.open)continue
      lintel((x+q.x)*.5,h,(z+q.z)*.5,Math.atan2(q.x-x,q.z-z),cap(t)+.2)
    }
    // Rolling timbers let a barrel clear the rough caulking and drains.
    if(id===8&&i===-4)for(const s of sides)box(x+s*.558,h+.018,z,7.61,.061,.196,m.plain,oak,PI/2,85)
  }
  // Four rack islands have no walk cells, but share the cellar's main vault.
  const store=layout.zones.get(91)
  for(const [a,b] of racks){
    const {h}=store
    for(let i=a;i<=b;i++)for(let j=32;j<=41;j++)ceiling({id:91,i,j,x:store.x+(i-store.i)*bay,z:store.z-(j-store.j)*bay,h,zone:store,rack:true})
    // Brackets are fixed to the actual uprights, spaced at 7.46 m.
    const mid=store.z-(36.5-store.j)*bay
    for(const s of sides){
      const x=store.x+((s>0?b:a)-store.i)*bay+s*3.13
      for(let k=s>0?-5:-4;k<=5;k+=2){
        const z=mid+k*7.46
        box(x,h+4.58,z,.97,.318,.811,m.bronze,iron,0,71)
        box(x+s*1.22,h+4.544,z,2.491,.242,.284,m.plain,oak,0,91)
        put(cube,m.plain,x+s*.975,h+3.901,z,1.676,.167,.197,beam,0,0,s*.75,71)
        box(x+s*2.171,h+4.465,z,.204,.416,.34,m.bronze,brass,0,62)
        lamp(x+s*2.171,h+2.87,z,0,1.29)
      }
    }
  }

  // The top of the inclined backing must pass below the last edge of
  // every horizontal tread. Its vertical thickness changes with the slope.
  for(const s of layout.steps){
    const {x,z,dx,dz,h,base,length,angle}=s
    flight({...s,large:false})
    const slope=Math.atan2(h-base,length),depth=.38/Math.cos(slope)
    put(cube,m.stone,x-dx*length/2,(base+h-depth)/2-.029,z-dz*length/2,
      bay+.13,.38,length/Math.cos(slope)+.05,0xa29c9a,angle,-slope,0,255)
  }
  const portal=furniture.make('stair arch',stairHead)
  const truss=furniture.make('stair brace',stairBrace)
  const carpet=furniture.underfoot(furniture.material)
  for(const t of layout.tiles.values()){
    if(!t.step)continue
    const {x,h,z,step:s}=t,kind=t.id===14?'river':t.zone.kind
    const row=Math.round(((s.x-x)*s.dx+(s.z-z)*s.dz)/bay-.5)
    if(!row){
      const runner=furniture.make('stair runner '+kind,b=>stairRunner(b,kind))
      const tread=s.length/s.count
      for(let i=0;i<s.count;i+=7){
        const d=s.length-(i+3.5)*tread
        put(runner,carpet,s.x-d*s.dx,s.base+i*.16,s.z-d*s.dz,1,1,tread,0xffffff,s.angle,0,0,57)
      }
    }
    const slope=Math.atan2(s.h-s.base,s.length)
    const trim=kind==='river'?0x95daed:0xffffff
    const pitch=(bay*s.count/s.length).toFixed(2)
    const rail=furniture.make('stair rail '+pitch+(t.open?' open':''),b=>stairRail(b,slope,t.open))
    put(rail,furniture.material,x,h,z,1,1,1,trim,s.angle,0,0,51)
    if(t.open){
      for(const w of t.sides){
        if(w.door)continue
        const {x:a,z:b,nx,nz,angle}=w
        if(w.open){
          // Keep the void clear above the rail and carry the lantern on a shoe.
          if(row%2===0){
            box(a-nx*.292,h+1.276,b-nz*.292,.312,.264,.303,m.bronze,brass,angle,54)
            lamp(a-nx*.234,h+1.689,b-nz*.234,angle)
          }
        }else{
          if(row%2===0)put(standard,furniture.material,a-nx*.347,h+2.64,b-nz*.347,1.52,1.261,1,trim,angle+PI,0,0,53)
          else{
            box(a-nx*.481,h+3.092,b-nz*.481,.243,.141,.608,m.bronze,brass,angle,52)
            lamp(a-nx*.729,h+3.454,b-nz*.729,angle+PI)
          }
        }
      }
      continue
    }
    put(cube,m.stone,x,h+9.63,z,7.75,.57,bay/Math.cos(slope)+.09,0x8c8380,s.angle,-slope,0,175)
    for(const {to:q,gate} of t.links)if(!gate&&(!q.step||q.open)){
      const u=(x+q.x)*.5,v=(z+q.z)*.5
      lintel(u,q.step?(t.h+q.h)/2:q.h,v,s.angle,Math.max(cap(q),11)+.3)
      if(q.step||q.id===65&&t.id===65)continue // Keep the dragon's own stone lintel.
      put(portal,furniture.material,u,q.h,v,1,1,1,trim,s.angle+(q.h<h?PI:0),0,0,56)
      for(const side of sides)lanterns.push(V(u+side*s.dz*2.627,q.h+3.299,v-side*s.dx*2.627))
    }
    if(row%2===0){
      box(x,h+7.09,z,7.618,.481,.417,m.plain,beam,s.angle,87)
      const side=row%4===0?1:-1
      put(truss,furniture.material,x,h,z,1,1,1,trim,s.angle,0,0,53)
      put(standard,furniture.material,x-side*s.dz*3.458+1.597*s.dx,h+3.411,z+side*s.dx*3.458+1.597*s.dz,
        1.236,1.081,1,trim,s.angle+side*PI/2,0,0,36)
      lamp(x+side*s.dz*2.94,h+3.16,z-side*s.dx*2.94,s.angle,3.54)
    }
  }
  for(const w of layout.walls){
    const {cell:t,other,x,z,h,angle:r,nx,nz,open}=w
    if(w.port||open==='rack'||t.ladder&&nz===(t===t.ladder.foot?-1:1))continue
    if(open){
      if(!(t.id===101&&nz===-1))rail(w)
      shop(w,t)
      continue
    }
    const style=styles[t.zone.kind],H=t.step?12.47:Math.max(cap(t),cap(other))+.33
    const low=t.step?3:.2
    box(x,h+(H-low)*.5,z,7.657,H+low,.596,m.stone,style.wall,r,209)
    if(t.step)continue
    box(x,h+.243,z,7.659,.49,.877,m.edge,boot,r,109)
    box(x,h+spring(t.id)-.46,z,7.67,.539,.897,m.trim,style.trim,r,109)
    const n=Math.abs(13*t.i+7*t.j)
    for(const s of other?sides:[-1]){
      const dx=nx*s,dz=nz*s,ang=s>0?r:r+PI
      const owner=s<0?t:other
      if(owner.mirror||owner.rear||owner.ladder||shop(w,owner))continue
      const work=owner.id===8||owner.id===1||owner.id===66
      if(!owner.open&&(n%3!==2||work))vent(x,h,z,ang,dx,dz,style,n)
      if(work&&(owner.id===66||Math.abs(owner.i-owner.zone.i)<3&&dz>0))service(x,h,z,ang,dx,dz,owner.id)
      if(style===styles.river&&n%3===2&&!work){
        const height=spring(t.id)-.24
        put(downpipe,m.bronze,x+dx*.45+dz*1.762,h+.212,z+dz*.45-dx*1.762,1,height,1,style.metal,ang,0,0,63)
      }
      if(n%2===0){
        box(x+dx*.51,h+1.91,z+dz*.51,.193,.102,.57,m.bronze,brass,r,46)
        lamp(x+dx*.712,h+2.274,z+dz*.712,ang)
      }
    }
  }
  for(const e of layout.arches){
    if(e.gate||e.bridge||e.stair||e.span)continue
    const {x,z,h,cell,other,angle:r}=e,style=styles[cell.zone.kind]
    const top=cell.open&&other.open?7.76:Math.max(cap(cell),cap(other))+.36
    lintel(x,h,z,r,top,7.112)
    put(kit.spandrel,m.stone,x+e.nx*.354,h+3.25,z+e.nz*.354,3.21,3.91,.708,style.wall,r,0,0,158)
    put(arch,m.edge,x,h+4.22,z,.829,.705,1.36,style.trim,r,0,0,123)
    for(const s of sides){
      const a=x+Math.cos(r)*s*3.202,b=z-Math.sin(r)*s*3.202
      box(a,h+2.214,b,1.226,4.44,.736,m.stone,style.wall,r,136)
      put(kit.clusteredPier,m.edge,a,h,b,.563,4.28,.508,style.trim,r,0,0,77)
      box(a,h+4.117,b,1.27,.41,1.194,m.trim,style.trim,r,73)
      box(a,h+.289,b,1.27,.59,1.111,m.edge,boot,r,69)
      for(const f of sides){
        box(a+e.nx*f*.635,h+2.031,b+e.nz*f*.635,.149,.118,.592,m.bronze,brass,r,42)
        lamp(a+e.nx*f*.796,h+2.412,b+e.nz*f*.796,r)
      }
    }
  }
  return floor.bake
}
