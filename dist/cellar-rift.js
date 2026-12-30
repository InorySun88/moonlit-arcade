import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,fade,random,grid,join} from './geometry.js'
import {front} from './outer-gate.js'
import {mechanisms} from './outer-cellar.js'
import {moving,place} from './outer-east.js'

const chalk=0xd8caba,ash=0x9592a0,lead=0x545464,coal=0x282739,gilt=0xe0af66
const bronze=0x966739,salt=0x669799,claret=0x6a2033
const honey=new T.Color(3.46,1.28,.32),ice=new T.Color(.392,1.21,1.8),wine=new T.Color(2.29,.133,.118)
const brass=new T.Color(1.76,.686,.195),copper=new T.Color(.77,.289,.073)
const sides=[-1,1],wellX=-22.8,wellZ=-486.4
const bay=7.6,X=i=>wellX+bay*i,Z=j=>wellZ+bay*(40-j)
const oak=0x70412d,tar=0x38282a

// Bake the independent two-row cuts into a single indexed surface per leaf.
function deckGrain(n,half,width,rand){
  const cuts=13,segments=11,row=segments+1,strip=2*row,vertices=n*cuts*strip
  const pos=new Float32Array(vertices*3),uv=new Float32Array(vertices*2)
  const wide=vertices>65535,indices=new (wide?Uint32Array:Uint16Array)(n*cuts*segments*6)
  let vertex=0,index=0
  for(let j=0;j<n;j++){
    const knot=rand()*1.5-.75
    for(let k=0;k<cuts;k++){
      const u=rand()*.77,v=u+rand()*(1-u),line=rand()-.5
      for(let col=0;col<row;col++){
        const t=col/segments,x=u+(v-u)*t-.5,d=x-knot
        const wave=.061*Math.exp(-d*d*132)*sin(line*6)+.016*sin(x*16+line*5)
        const a=vertex+col,b=a+row,z=line+wave
        pos[a*3]=pos[b*3]=x;pos[a*3+1]=pos[b*3+1]=.003
        pos[a*3+2]=z;pos[b*3+2]=z+.021*sin(t*PI)
        uv[a*2]=uv[b*2]=t;uv[b*2+1]=1
        if(col<segments){
          indices[index++]=a;indices[index++]=a+1;indices[index++]=b
          indices[index++]=b;indices[index++]=a+1;indices[index++]=b+1
        }
      }
      vertex+=strip
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  const Index=wide?T.Uint32BufferAttribute:T.Uint16BufferAttribute
  g.setIndex(new Index(indices.buffer,1))
  g.computeVertexNormals()
  g.scale(width,1,half/n*.81)
  // Position quantization matches scale-then-translate on each board.
  const board=cuts*strip*3
  for(let j=0;j<n;j++){
    const z=half*(j+.5)/n
    for(let i=j*board+2;i<(j+1)*board;i+=3)pos[i]+=z
  }
  return g
}

// The deck and its underside turn together. The cables reel out from fixed
// sheaves and track the moving eyes on the deck, even between keyframes.
function drawbridge({scene,stage,kit,m,cube,put,drum,lanterns,ring,arch,layout},run){
  const {actor,finish}=mechanisms({scene,moving,place})
  const {angle,width:w,length,gate}=run
  const h=run.a.h,half=length*.5,reach=half*.83,top=Math.min(23,half*.83)
  // The handle now stands on the pivot bay, one half-bay before the span.
  const seconds=.51
  const lift=t=>1.29*(1-fade(t,0,1))
  const n=Math.ceil(half/1.13),crossings=[0,11.28,17.04,half]
  const planks=[new T.Color(.281,.062,.028),new T.Color(.39,.103,.034)]
  const grain=new T.Color(.142,.026,.014),rand=random(541)
  const deck=new Map(),rotate=(mat,t)=>mat.makeRotationX(-lift(t))
  run.raisedLeaves=0
  for(const end of [0,1]){
    const bit=1<<end,yaw=angle+end*PI,x=run.x+end*length*run.dx,z=run.z+end*length*run.dz
    const q=front(put,x,h,z,yaw)
    // The two leaves have the same ironwork but individually cut oak grain.
    const leaf=actor('断层吊桥',x,h,z,yaw,gate,310,seconds,(mat,t)=>{
      // Only mounted leaves participate; a restored, open bridge starts flat.
      if(t===1)run.raisedLeaves&=~bit
      else run.raisedLeaves|=bit
      rotate(mat,t)
    },deck)
    const cuts=actor('吊桥木纹',x,h,z,yaw,gate,310,seconds,rotate)
    for(let j=0;j<n;j++){
      const p=half*(j+.5)/n
      leaf(cube,m.plain,0,-.147,p,w,.294,half/n-.022,planks[j%2])
      if(j%3===0)leaf(cube,m.bronze,0,-.49,p,w,.45,.32,coal)
    }
    cuts(deckGrain(n,half,w,rand),m.plain,0,0,0,1,1,1,grain)
    leaf(cube,m.plain,0,-.38,half/2,w,.21,half+.084,coal)
    leaf(cube,m.bronze,0,-.46,half-.17,w,.92,.34,brass)
    // These are shallow inlays in the walking surface. The first crossing
    // becomes the lock's heraldic face when the deck stands upright.
    for(let j=0;j<3;j++){
      const from=crossings[j],size=crossings[j+1]-from
      const p=from+size*.5,span=w*.77,spanZ=size-.94,len=Math.hypot(span,spanZ)
      for(const s of sides){
        const tilt=s*Math.atan2(span,spanZ)
        leaf(cube,m.bronze,0,.012+s*.002,p,.53,.029,len,brass,0,tilt)
        leaf(cube,m.glow,0,.032+s*.002,p,.067,.006,len,copper,0,tilt)
        leaf(cube,m.bronze,s*span/2,.018,p,.41,.044,size,brass)
        leaf(cube,m.glow,s*(span/2+.13),.044,p,.063,.009,size,honey)
        for(let k=0;k<11;k++){
          const v=p+spanZ*(k/10-.5)
          leaf(drum,m.bronze,s*span/2,.058,v,.108,.056,.108,bronze)
          if(k>0&&k<10)leaf(drum,m.bronze,s*span*(k/10-.5),.048,v,.099,.033,.099,bronze)
        }
      }
      const r=j===0?2.04:.89
      leaf(drum,m.bronze,0,.061,p,r,.058,r,brass)
      leaf(drum,m.plain,0,.092,p,r*.91,.018,r*.91,claret)
      leaf(ring,m.glow,0,.104,p,r*.846,r*.846,.45,copper,0,0,PI/2)
      if(!j){
        // The inlays fold down with the deck. Keep them below the jewel.
        for(let k=0;k<32;k++){
          const a=k*tau/32
          leaf(cube,m.bronze,1.557*sin(a),.116,p+1.557*cos(a),.041,.025,k%4?.146:.286,brass,0,a)
        }
        for(const s of sides){
          leaf(kit.vineCrest,m.bronze,0,.102,p+2.402*s,.741,1.714,.046,brass,0,s===1?PI:0,-PI/2)
          for(const t of sides)leaf(kit.star,m.bronze,2.334*s,.104,p+1.358*t,.256,.471,.093,brass,0,0,-PI/2)
        }
        leaf(kit.moon,m.glow,0,.118,p,1.325,1.325,.163,honey,0,0,PI/2)
        leaf(kit.garnet,m.glow,.469,.123,p-.643,.467,1.42,.04,wine,0,0,PI/2)
      }else leaf(kit.garnet,m.glow,0,.123,p-.6,.338,1.2,.04,wine,0,0,PI/2)
    }
    // The crown is on the shore side of the pivots, outside the swept arc.
    q(arch,m.edge,0,6.67,-1.32,(w*.5+1.11)/3.22,1.68,3.51,chalk,0,0,0,207)
    q(arch,m.bronze,0,6.67,-1.32,(w*.5+1.11)/3.25,1.66,3.76,brass,0,0,0,206)
    q(ring,m.glow,0,10.34,-1.32,1.83,1.83,1.92,copper,0,0,0,197)
    q(kit.garnet,m.glow,0,8.16,-1.32,.71,4.82,.65,wine,0,0,0,208)
    for(const s of sides){
      const u=s*w*.5,a=s*(w*.5+1.11)
      q(kit.clusteredPier,m.edge,a,-17.1,2,1.09,top+17.1,1.12,ash,0,0,0,232)
      for(const y of [-11,-3.72,.02,top-1.37,top])q(kit.abacus,m.bronze,a,y,2,1.33,.84,1.35,bronze,0,0,0,183)
      q(kit.pinnacle,m.edge,a,top+.79,2,1.02,6.92,1.02,chalk,0,0,0,213)
      q(drum,m.bronze,a,top,2,1.25,2.78,1.25,coal,0,0,PI/2,185)
      q(kit.ratchet,m.bronze,a-s*1.32,top,2,2.91,2.91,2.91,gilt,PI/2,0,0,104)
      q(kit.garnet,m.glow,a,2.1,.68,.36,1.58,.43,honey,0,0,0,144)
      q(kit.clusteredPier,m.edge,a,-1.75,-1.32,.94,8.42,.94,ash,0,0,0,185)
      layout.block(x+a*cos(yaw),z-1.32*cos(yaw),.95,1.12,6.67).layer=h
      q(cube,m.bronze,a,6.49,.37,1.97,.53,5.21,brass,0,0,0,177)
      q(kit.garnet,m.glow,a,2.22,-2.4,.34,2.95,.27,wine,0,0,0,142)
      lanterns.push(V(x+a*cos(yaw),h+2.8,z-a*sin(yaw)))
      q(drum,m.bronze,a,-.57,.62,.91,2.77,.91,gilt,0,0,PI/2,142)
      leaf(cube,m.bronze,u*.77,-.816,half/2,.47,1.14,half,coal)
      leaf(cube,m.bronze,u,1.05,half/2,.228,.192,half,brass)
      leaf(cube,m.glow,u,1.146,half/2,.141,.029,half,copper)
      leaf(cube,m.bronze,u,.18,half/2,.313,.35,half,coal)
      for(let j=0;j<n;j++){
        const p=half*(j+.5)/n
        leaf(kit.rail,m.bronze,u,.31,p,1.18,.94,1.18,bronze)
        if(j%5===0){
          leaf(drum,m.bronze,u,1.22,p,.22,.2,.22,brass)
          leaf(kit.garnet,m.glow,u,1.31,p,.205,.918,.23,wine)
        }
      }
      const cable=actor('吊桥索',x,h+top,z,yaw,gate,310,seconds,(mat,t)=>{
        const y=reach*sin(lift(t))-top,d=reach*cos(lift(t))-2
        mat.makeRotationX(Math.atan2(d,y)).scale(V(1,Math.hypot(y,d),1)).setPosition(0,y/2,2+d/2)
      })
      cable(drum,m.bronze,u,0,0,.107,1,.107,bronze)
      leaf(kit.eyelet,m.bronze,u,0,reach,3.91,3.91,3.91,gilt,0,PI/2)
    }
  }
  const animate=finish()
  return (dt,pos)=>animate(dt,pos,stage.value)
}

export function rift(parts,service){
  const {layout,kit,m,put,box,cube,plane,arch,ring,disc,drum}=parts
  const tiles=[...layout.tiles.values()]
  // Continuous bedrock behind the broken masonry. Only the three surveyed
  // shafts pierce it. Long oblique views through a tunnel must stay indoors.
  const roof=new T.Shape().moveTo(-580,76).lineTo(700,76).lineTo(700,1220).lineTo(-580,1220).closePath()
  // Rectangular retaining walls are split at each floor crossing. Two
  // doors can share a bay at different heights, as can a stair and a sill.
  function envelope(i0,i1,j0,j1,bed,top,well){
    const x=X((i0+i1)/2),z=Z((j0+j1)/2),w=(i1-i0+1)*bay,d=(j1-j0+1)*bay
    box(x,top+1,z,w+1,2,d+1,m.stone,lead,0,328)
    box(x,bed-1,z,w+1,1.8,d+1,m.stone,coal,0,328)
    put(plane,m.tide,x,bed,z,w,d,1,well?0x9a152c:0x19424d,0,-PI/2,0,316)
    const local=tiles.filter(t=>t.i>=i0-1&&t.i<=i1+1&&t.j>=j0-1&&t.j<=j1+1)
    function panel(px,pz,r,index){
      const q=front(put,px,0,pz,r)
      const cuts=[]
      for(const t of local)if(Math.abs(t.x-px)<4&&Math.abs(t.z-pz)<4){
        const d=t.step?4:0
        cuts.push([t.h-1.1-d,t.h+9.6+d])
      }
      function fill(lo,hi){
        if(hi-lo<.05)return
        q(cube,m.stone,0,(lo+hi)/2,-.12,bay+.028,hi-lo,.93,lead,0,0,0,287)
        q(cube,m.plain,0,(lo+hi)/2,.45,.48,hi-lo,.41,index%3===1?oak:tar,0,0,0,166)
        if(index%4===1&&hi-lo>7){
          for(const s of sides){
            const u=.81*s,r=s<0?.367:.217
            q(drum,m.bronze,u,(lo+hi)/2,.9,r,hi-lo,r,s<0?0xbd6a40:salt,0,0,0,166)
            for(const v of [lo+.11,hi-.11])q(drum,m.bronze,u,v,.56,r+.041,.84,r+.041,bronze,0,PI/2,0,136)
            for(let v=hi-.48;v>lo+.34;v-=5.6){
              q(drum,m.bronze,u,v,.9,r+.094,.267,r+.094,gilt,0,0,0,107)
              q(cube,m.plain,u,v,.54,2*r+.136,.179,.86,tar,0,0,0,81)
            }
          }
        }
        for(let y=hi-12;y>lo;y-=12){
          q(cube,m.edge,0,y,.48,bay+.04,.84,.85,ash,0,0,0,172)
          q(cube,m.bronze,0,y+.45,.51,bay+.02,.113,.93,bronze,0,0,0,147)
          if(index%3===0){
            q(kit.slit,m.glow,0,y+.64,.67,1.93,8.72,.14,well?new T.Color(.61,.094,.04):new T.Color(.079,.26,.32),0,0,0,197)
            q(kit.tracery,m.stone,0,y+.64,.82,2.11,8.98,.23,ash,0,0,0,181)
            q(kit.archivolt,m.bronze,0,y+.62,.96,2.11,8.98,.39,bronze,0,0,0,173)
          }
        }
      }
      let lo=bed-1
      for(const [a,b] of cuts.sort((a,b)=>a[0]-b[0])){
        fill(lo,Math.min(top,a))
        lo=Math.max(lo,b)
      }
      fill(lo,top)
    }
    for(let i=i0;i<=i1;i++){
      panel(X(i),Z(j0-.5),PI,i)
      panel(X(i),Z(j1+.5),0,i)
    }
    for(let j=j0;j<=j1;j++){
      panel(X(i0-.5),Z(j),PI/2,j)
      panel(X(i1+.5),Z(j),-PI/2,j)
    }
  }

  // The beams follow only exposed deck edges. A second walk below the
  // landing gets a cantilever rather than a post through its floor.
  function shores(){
    const apron=join([
      cube.clone().scale(bay,.55,.62).translate(0,-.78,-.13),
      ...sides.map(s=>cube.clone().scale(.44,.53,1.53).translate(s*2.42,-1.13,-.47))
    ])
    const frame=join(sides.map(s=>cube.clone().scale(.31,4.1,.36)
      .rotateZ(-s*.7).translate(s*1.31,-2.81,-.38)))
    const low=tiles.filter(t=>t.open&&t.open!=='sky')
    for(const w of layout.walls){
      const {cell,x,z,h,angle,nx,nz,open}=w
      if(!open||cell.step)continue
      // The far side of a parapet may also line a descending flight.
      // Keep the front at the same depth and recess only the backing.
      const neighbour=layout.at(cell.x+nx*bay,cell.z+nz*bay,h)
      const stair=neighbour?.step&&Math.abs(neighbour.h-h)<12
      if(open==='balcony'){
        const p=front(put,x,h,z,angle)
        p(cube,m.stone,0,-16,0,bay+.04,32,.82,lead)
        p(cube,m.edge,0,-.43,0,bay+.12,.86,1.27,chalk)
        p(cube,m.bronze,0,.97,0,bay+.08,.19,.41,gilt)
        p(kit.clusteredPier,m.edge,-3.61,-33,0,.72,34,.68,ash)
        p(kit.pinnacle,m.edge,-3.61,1,0,.64,2.87,.7,chalk)
        continue
      }
      if(open==='sky'){
        // The overhead oval can be larger than the viewing gallery.
        // Retain the stone vault below with a sill low enough to see out.
        const q=front(put,x,h,z,angle+PI)
        const H=cell.id===27&&nx>0?6.54:Math.max(8,-h-5)
        q(cube,m.stone,0,H/2-1.1,stair?-.18:-.48,bay+.04,H+2.2,stair?.15:.75,lead,0,0,0,157)
        q(cube,m.edge,0,H,-.42,bay+.09,.35,1.04,ash,0,0,0,126)
        q(cube,m.plain,0,1.63,stair?-.07:-.37,bay+.07,.21,stair?.377:.977,oak,0,0,0,93)
        q(kit.clusteredPier,m.edge,-3.64,0,stair?-.032:-.19,.36,H,stair?.222:.38,ash,0,0,0,101)
        // Keep the carved recess below the surveyed skyline and behind the
        // handrail, including the low east parapet facing the chapel.
        const rise=H-2.55,y=1.77+rise*.426,n=Math.abs(cell.i+cell.j)
        const trim=cell.id===59?salt:gilt
        q(kit.ogive,m.plain,0,1.77,-.046,3.12,rise,.05,n%3?coal:claret,0,0,0,77)
        q(kit.archivolt,m.edge,0,1.77,.084,3.12,rise,.184,ash,0,0,0,77)
        q(kit.giltRib,m.bronze,0,1.77,.127,3.09,rise,.063,trim,0,0,0,63)
        if(n%3===0){
          q(cube,m.bronze,0,y+rise*.31,.046,2.604,.104,.138,gilt,0,0,0,49)
          q(kit.pennon,m.bronze,0,y-rise*.341,.049,1.221,rise*.651,.48,trim,0,0,0,47)
          q(kit.pennon,m.cloth,0,y-rise*.32,.087,1.16,rise*.63,.48,0xda5242,0,0,0,54)
          q(kit.moon,m.bronze,0,y+rise*.087,.104,.614,.614,.14,gilt,0,0,.81,49)
          q(kit.vineCrest,m.bronze,0,y-rise*.158,.119,.822,.716,.098,trim,0,0,0,46)
          for(const s of sides){
            q(kit.garnet,m.glow,s*2.045,y,.054,.183,.761,.144,cell.id===59?ice:honey,0,0,0,57)
            q(kit.dialRim,m.bronze,s*2.045,y,.088,.377,.879,.73,gilt,0,0,0,46)
          }
        }else if(cell.id===27){
          for(const s of sides){
            q(kit.slit,m.glass,s,2.17,.008,.875,rise*.67,.044,ice,0,0,0,66)
            q(kit.tracery,m.edge,s,2.17,.084,.879,rise*.67,.087,ash,0,0,0,48)
            q(kit.giltRib,m.bronze,s,2.17,.122,.906,rise*.67,.089,gilt,0,0,0,56)
          }
        }else if(cell.id===30){
          for(const r of [1.56,1.94,2.173])q(kit.dialRim,m.bronze,0,y,.031,r,r,1.26,r===1.94?bronze:gilt,0,0,0,59)
          for(const s of sides){
            q(cube,m.plain,s*1.218,y,.039,.152,6.17,.161,oak,0,0,0,51)
            for(const v of sides)q(cube,m.bronze,s*1.218,y+1.51*v,.123,.363,.243,.146,gilt,0,0,0,41)
          }
          q(kit.crownMark,m.bronze,0,y-.568,.018,.886,.967,.109,gilt,0,0,0,42)
        }else{
          q(kit.dialRim,m.bronze,0,y,.03,2.028,2.028,1.12,trim,0,0,0,61)
          for(let j=-4;j<=4;j++)q(cube,m.bronze,0,y+j*.43,.007,2*Math.sqrt(4-(j*.43)**2),.149,.157,salt,0,.347,0,46)
          q(kit.star,m.bronze,0,y,.116,.628,1.647,.119,gilt,0,0,.347,48)
        }
        continue
      }
      if(!['flask','well','rift'].includes(open)||cell.id===6)continue
      const q=front(put,x,h,z,angle)
      q(apron,m.plain,0,0,0,1,1,1,oak,0,0,0,132)
      q(cube,m.bronze,0,-.633,.202,bay,.148,.09,bronze,0,0,0,101)
      const bed=open==='well'?-156:open==='flask'?-102:-137
      const below=low.some(t=>t.h<h-1&&Math.abs(t.x-x)<4.3&&Math.abs(t.z-z)<4.3)
      if(!below&&cell.id!==121&&cell.id!==101&&(cell.i+nz+cell.j+nx)%2===0){
        const H=h-bed-.72
        q(cube,m.stone,0,-H*.5-.72,-.38,1.15,H,1.1,ash,0,0,0,187)
        if(H>8){
          q(frame,m.plain,0,0,0,1,1,1,oak,0,0,0,139)
          for(let y=-4.53;y>-H;y-=9.5)q(cube,m.bronze,0,y,-.38,1.33,.29,1.28,bronze,0,0,0,129)
        }
      }
      if(open==='well'&&cell.b<30){
        const offset=stair?-.134:.41,level=stair?-1.349:-1.16
        q(drum,m.bronze,0,level,offset,.213,bay,.213,0xcf7643,0,0,PI/2,111)
        for(const s of sides)q(drum,m.bronze,s*2.42,level,offset,.28,.172,.28,gilt,0,0,PI/2,88)
      }
    }
  }

  // The ceiling is cut back around the suspension chains. Below it, the
  // rock flares into buttresses behind the two long runs of pointed arches.
  const rock=new T.DodecahedronGeometry(1)
  function bedrock(left,right,south,north,top){
    const rand=random(952+south)
    for(let i=left;i<=right;i++)for(let j=south;j<=north;j+=2){
      const edge=Math.min(i-left,right-i,(j-south)*.6,(north-j)*.6)
      const h=2+8*rand()+Math.max(0,2-edge)*3.6
      const shade=[0x444253,0x5b5463,0x686271,0x545465][Math.floor(4*rand())]
      put(rock,m.stone,X(i)+3*rand(),top,Z(j),6+rand()*7,h,9+rand()*6,shade,rand(),.14,.26,204)
      if(rand()<.28)put(rock,m.edge,X(i),top-3,Z(j),1.1+rand()*2,h*1.17,1.83,shade,rand(),.08,.17,143)
    }
  }
  function brokenSpan(){
    envelope(-5,5,0,16,-101.6,-9.6,false)
    bedrock(-5,5,0,16,-9.6)
    const rand=random(382),h=layout.zones.get(101).h
    // Two fragments of the same bridge. The projecting joists stop short
    // of the falling liquor and leave the transverse walk underneath clear.
    for(const end of [0,1]){
      const y=end?layout.zones.get(106).h:h
      const p=front(put,X(-1),y,Z(end?14.5:4.5),end?0:PI)
      if(!end){
        // The rail broke with the centre span. Keep the collision at the
        // last full board, before the torn ends and the dangling guard chain.
        for(const s of sides){
          p(cube,m.plain,s*2.77,.82,.09,1.92,.19,.22,oak,0,0,.24*s)
          p(cube,m.bronze,s*1.87,.291,.09,.086,.59,.11,gilt)
          p(cube,m.bronze,s*2.44,.365,.09,.074,.73,.11,gilt)
          for(let k=0;k<9;k++)p(kit.link,m.bronze,s*(1.86-.16*Math.sin(.16*k)),.58-k*.24,.18+.04*k,.41,.48,.47,bronze,k%2*PI/2,0,0,47)
        }
      }
      for(let i=-4;i<=4;i++){
        const length=.47+rand()*(end?3.51:2.34)
        p(cube,m.plain,i*.84,-.19,length/2-.04,.79,.29,length,i%2?oak:0x815448,0,.14*rand(),0,116)
        p(rock,m.edge,i*.83,-.72,.084,.74,.91,.56+rand(),ash,i,.43,.8,154)
      }
      for(const s of sides){
        p(cube,m.plain,s*2.96,-1.01,-2.48,.8,.82,13,tar,0,0,0,144)
        p(cube,m.bronze,s*2.96,-1.01,1.04,.87,.91,.26,gilt)
        p(cube,m.plain,s*2.96,-3.15,.16,.49,7.12,.53,oak,0,-.86,0,145)
        p(kit.pinnacle,m.edge,s*3.52,.14,-.16,.76,2.84,.82,ash)
        p(kit.garnet,m.glow,s*3.51,2.41,-.136,.26,1.4,.26,wine)
      }
    }
    for(const s of sides){
      const x=X(3.93*s)
      // The first arch straddles the entrance passage and the boss chamber.
      // Keep the feet in the rock or over water, clear at BOTH elevations.
      const piers=[-.8,4.8,8.53,12.27,16]
      for(const [index,j] of piers.entries()){
        const p=front(put,x,-101.6,Z(j),-s*PI/2)
        p(kit.clusteredPier,m.edge,0,0,0,1.82,64,1.72,0xb8b3a6,0,0,0,197)
        for(const y of [13,29,42,55,63])p(kit.abacus,m.bronze,0,y,0,2.02,.79,1.94,bronze,0,0,0,176)
        p(kit.pinnacle,m.edge,0,64,0,1.96,17.77,1.94,lead,0,0,0,182)
        for(const y of [21,52]){
          p(kit.pennon,m.cloth,0,y,1.89,2.14,9.32,.74,0xa22036,0,0,0,145)
          p(kit.wineDrop,m.bronze,0,y+4.3,2.17,.81,3.22,.41,gilt,0,0,0,139)
          p(kit.garnet,m.glow,0,y+8.22,2.37,.35,1.7,.38,honey,0,0,0,164)
        }
        if(index===piers.length-1)continue
        const reach=(piers[index+1]-j)*bay/2
        for(const y of [31,63]){
          p(arch,m.edge,-s*reach,y,0,(reach-.48)/3.32,3.07,3.43,chalk,0,0,0,193)
          p(kit.giltRib,m.bronze,-s*reach,y,1.56,reach-.48,13.28,.36,gilt,0,0,0,171)
          p(kit.escutcheon,m.bronze,-s*reach,y+10.31,1.49,1.25,3.2,.53,bronze,0,0,0,164)
          p(kit.wineDrop,m.glow,-s*reach,y+10.73,1.81,.49,2.14,.53,wine,0,0,0,155)
        }
      }
    }
    // Scars in the northern rock face catch the light around the vessel.
    for(const s of sides)for(let i=0;i<8;i++){
      const x=X(s*(1.72+i*.41))
      put(rock,m.stone,x,-31-rand()*5,Z(16),5+rand()*4,18+rand()*12,5.3,lead,s*.28*i,.085,s*.11,172)
    }
    // The pressure water falls outside the deck and runs north under the floor.
    for(const s of sides){
      const p=front(put,X(s<0?-4:3.55),-73,Z(14.75),0)
      p(cube,m.stone,0,23,-4.27,7.36,57,7.74,lead,0,0,0,179)
      p(kit.ogive,m.plain,0,0,0,3.38,50,.82,0x121129,0,0,0,177)
      p(kit.archivolt,m.edge,0,0,.77,3.38,51,1.25,ash,0,0,0,171)
      p(kit.giltRib,m.bronze,0,.09,.98,3.31,51,1.35,gilt,0,0,0,164)
      p(plane,m.tide,0,9,1.4,5.22,75,1,0x26a9ce,0,0,0,153)
      for(const u of [-2.6,2.6])p(cube,m.glow,u,9,1.46,.073,75,.11,ice,0,0,0,143)
      for(const y of [46.34,46.83])p(cube,m.bronze,0,y,1.41,6.84,.43,2.36,bronze,0,0,0,148)
    }
  }

  function cistern(){
    envelope(-7,7,33,47,-155.6,-34,true)
    bedrock(-7,7,33,47,-34)
    // The spillway sits 22.4 m over the tasting ring. Spring the ribs
    // from the ends, clear of the walkable lower rim and the bell mouth.
    for(const s of sides){
      const q=front(put,X(.5*s),layout.zones.get(121).h,Z(40),PI/2)
      q(cube,m.plain,0,-1,0,114,1.86,1.1,tar,0,0,0,196)
      q(cube,m.bronze,0,-1.84,0,114,.27,1.31,brass,0,0,0,192)
      for(let n=-2;n<=2;n++){
        q(arch,m.edge,22.8*n,-11.17,0,3.46,2.27,1.78,chalk,0,0,0,192)
        q(kit.garnet,m.glow,n*22.8,-3.76,0,.37,2.21,.38,honey,0,0,0,158)
      }
      for(let j=-2.5;j<=2.5;j++){
        q(cube,m.stone,j*22.8,-6.43,0,1.45,10.7,1.77,ash,0,0,0,192)
        q(kit.abacus,m.bronze,j*22.8,-11.19,0,1.41,.83,1.47,brass,0,0,0,163)
        q(kit.pinnacle,m.edge,j*22.8,-10.86,0,1.02,4.25,.98,ash,0,PI,0,171)
      }
    }
    // Three yokes carry the upper trough. The bridge remains open between
    // them and the suspended bell can be seen from the lower ring.
    for(const j of [34,40,46]){
      const p=front(put,wellX,layout.zones.get(121).h,Z(j))
      for(const s of sides){
        const x=4.32*s
        p(kit.clusteredPier,m.edge,x,-1,0,.79,9.32,.73,chalk,0,0,0,135)
        for(const v of [-1,1,7.96])p(kit.abacus,m.bronze,x,v,0,.97,.47,.88,bronze,0,0,0,109)
        p(kit.pinnacle,m.edge,x,8.4,0,.91,4.12,.88,chalk)
        p(cube,m.bronze,x,24,0,.15,30,.15,gilt,0,0,0,146)
        p(kit.pennon,m.cloth,x+1.55*s,-1.26,0,1.24,9.38,.63,claret,0,0,0,110)
        p(cube,m.bronze,x+1.1*s,8.26,0,3.9,.12,.14,gilt,0,0,0,121)
        for(const f of sides){
          p(kit.lampBell,m.bronze,x,3.68,f*.93,1.56,1.48,1.56,gilt)
          p(kit.garnet,m.glow,x,2.52,f*.95,.48,1.2,.47,wine)
        }
        parts.lanterns.push(V(wellX+x,layout.zones.get(121).h+2.85,Z(j)))
      }
      p(arch,m.edge,0,8.21,0,1.32,1.16,2.03,chalk,0,0,0,152)
      p(arch,m.bronze,0,8.21,0,1.21,1.03,1.23,gilt,0,0,0,152)
      p(ring,m.bronze,0,10.28,0,1.26,1.26,2.5,gilt)
      p(kit.wineDrop,m.glow,0,8.03,0,.63,2.76,.56,honey)
    }
    put(disc,m.seal,wellX,-34.06,wellZ,41,41,1,claret,0,PI/2,0,168)
    for(const width of [17,25,40])put(ring,m.bronze,wellX,-34.47,wellZ,width,width,24,gilt,0,PI/2,0,168)
    for(let i=0;i<16;i++){
      const a=PI*i/8,x=wellX+35*sin(a),z=wellZ+35*cos(a)
      box(x,-34.78,z,1.383,1.604,38,m.trim,chalk,a,153)
      put(kit.garnet,m.glow,x,-37.16,z,.59,2.54,.59,i%2?honey:wine,a,0,0,211)
    }
  }

  // A flared well, its long axis aimed at the actual monument. The short
  // back wall is higher than the lip facing the city.
  function shaft({x,z,h,id}){
    const [tx,tz,reach,span,spring]=id===30?[-471.2,-1201.35,42,11,43]:
      id===59?[380,-958.74,46,8.4,14]:[0,-324,68,12.5,10]
    const yaw=Math.atan2(x-tx,z-tz),dx=sin(yaw),dz=cos(yaw)
    const q=front(put,x,0,z,yaw),metal=id===30?gilt:id===59?salt:bronze
    const spanR=id===30?31:28
    const base=h+8
    for(const s of sides){
      const u=s*span
      q(cube,m.stone,u,-1.94,2-reach,4.82,4.28,9.7,lead,0,0,0,153)
      q(kit.abacus,m.edge,u,0,-reach,2.62,1.23,2.45,ash,0,0,0,153)
      q(kit.clusteredPier,m.edge,u,0,-reach,1.74,spring,1.62,chalk,0,0,0,148)
      for(const y of [1.21,spring-2.16])q(kit.abacus,m.bronze,u,y,-reach,2.34,2.29,2.27,metal,0,0,0,147)
      q(kit.pinnacle,m.edge,u,spring,-reach,1.66,14,1.71,ash,0,0,0,153)
    }
    q(arch,m.edge,0,spring,-reach,span/3.22,span*.43,4.16,chalk,0,0,0,162)
    q(arch,m.bronze,0,spring,-reach,span/3.34,span*.417,1.23,metal,0,0,0,160)
    // The parapet follows the contour around every side of the shaft.
    const sidesN=24,point=i=>[spanR*sin(tau*i/sidesN),(32-reach)/2-(32+reach)/2*cos(tau*i/sidesN)]
    const hole=new T.Path()
    for(let i=0;i<sidesN;i++){
      const [a,b]=point(i),[c,d]=point(i+1)
      const X=x+dz*a+dx*b,Z=z-dx*a+dz*b
      if(i)hole.lineTo(X,-Z)
      else hole.moveTo(X,-Z)
      const u=(a+c)/2,v=(b+d)/2,w=Math.hypot(c-a,d-b)
      const px=x+dz*u+dx*v,pz=z-dx*u+dz*v
      const r=yaw+Math.atan2(b-d,c-a)
      const f=front(put,px,0,pz,r)
      const back=cos(tau*(i+.5)/sidesN)<.03,y=back?12:0
      if(y>base){
        const lo=base,hi=y
        f(cube,m.stone,0,(lo+hi)/2,0,w+.37,hi-lo,1.24,lead,0,0,0,162)
        f(kit.clusteredPier,m.edge,-w*.5,lo,.49,.75,hi-lo,1.07,chalk,0,0,0,152)
        f(kit.ogive,m.plain,0,lo,.67,w*.36,hi-lo-1,.104,coal,0,0,0,145)
        f(kit.archivolt,m.edge,0,lo,.88,w*.36,hi-lo-1,.39,ash,0,0,0,140)
        f(kit.garnet,m.glow,0,hi-4.3,.84,.33,1.6,.33,id===59?ice:honey,0,0,0,114)
      }
      f(cube,m.trim,0,y+.15,0,w+.48,.52,1.73,chalk,0,0,0,155)
      f(cube,m.bronze,0,y-.27,0,w+.45,.28,1.45,metal,0,0,0,135)
      if(Math.abs(u)<span+4&&!back)continue
      f(kit.abacus,m.edge,0,y+.21,0,1.13,1.45,1.44,chalk,0,0,0,142)
      f(kit.pinnacle,m.edge,0,y+1.66,0,1.24,4+i%5*2.31,1.44,ash,0,0,0,152)
    }
    roof.holes.push(hole.closePath())
  }

  function hangingSpans(){
    const link=new T.TorusGeometry(1,.24,4,8)
    const {x,h}=layout.zones.get(6),z=Z(71.5),length=14*bay,width=bay,dx=0,dz=-1
    const q=front(put,x,h,z,PI),pitch=(length-4)/5
    for(const s of sides){
      const u=s*(width/2+.83)
      q(cube,m.plain,u,-.879,length/2,1.73,1.78,length,oak,0,0,0,242)
      q(cube,m.bronze,u,-1.76,length/2,1.89,.32,length,brass,0,0,0,229)
      q(cube,m.glow,u+s*.876,-.62,length/2,.057,.135,length,honey,0,0,0,218)
      for(let j=0;j<=5;j++){
        const p=2+j*pitch
        for(let k=0;k<17;k++)q(link,m.bronze,u,2.93+k*1.867,p,.512,1.16,.649,brass,k%2*PI/2,0,0,198)
        q(kit.abacus,m.edge,u,31.65,p,2.73,3.47,2.74,ash,0,0,0,219)
        q(kit.abacus,m.bronze,u,31.27,p,1.36,.58,1.48,brass,0,0,0,219)
        q(kit.clusteredPier,m.edge,u,-8.28,p,.746,10.44,.83,chalk,0,0,0,217)
        for(const v of [-8.35,-2.38,1.98])q(kit.abacus,m.bronze,u,v,p,.972,.64,.976,brass,0,0,0,214)
        q(kit.garnet,m.glow,u,-11.97,p,.665,3.65,.83,honey,0,0,0,239)
        q(kit.garnet,m.glow,u,2.34,p-.79,.287,1.64,.381,wine,0,0,0,183)
        q(kit.garnet,m.glow,u,2.34,p+.79,.287,1.64,.381,wine,0,0,0,183)
        parts.lanterns.push(V(x+dz*u+dx*p,h+2.7,z-dx*u+dz*p))
        if(j===5)continue
        q(arch,m.bronze,u,-8.07,p+pitch/2,pitch/6.44,1.71,1.55,brass,PI/2,0,0,203)
        if(s===1){
          const v=p+pitch/2
          q(cube,m.edge,0,-.98,v,width+1.4,1.11,1.34,chalk,0,0,0,220)
          q(ring,m.glow,0,-1.64,v,2.08,2.08,2.39,copper,0,PI/2,0,178)
          q(kit.garnet,m.glow,0,-1.62,v,.829,5.32,1.11,wine,0,PI,0,205)
        }
      }
    }
  }

  // The wash water stops below the working bank. The tubs are open at the
  // top so the upper galleries can look down into the sediment.
  function washHouse(){
    const rand=random(8285),mud=0x604234,verdigris=0x55827b
    const silt=0x473226,lime=0xa99c74
    // Two irregular tide marks on each stave. A high chalk crust trails
    // down to long fingers of wet wood, above the old brown waterline.
    const deposits=top=>join(Array.from({length:20},(_,i)=>{
      const edge=Array.from({length:10},()=>rand()**3)
      return grid(9,1,(u,v)=>{
        const streak=edge[Math.round(u*9)]
        return [(u-.5)*.944,top?3.51-v*(.08+1.11*streak):v*(.78+.79*streak),3.247]
      }).rotateY(tau*i/20)
    }))
    const crust=deposits(true),lees=deposits(false)
    const grate=join(Array.from({length:13},(_,i)=>cube.clone()
      .scale(.073,.034,.715).translate((i-6)*.178,.028,0)))
    const scaleLine=Array.from({length:4},()=>{
      const edge=Array.from({length:42},()=>.14+rand()**4*.59)
      return grid(41,1,(u,v)=>[(u-.5)*bay,.014,-.19-v*edge[Math.round(u*41)]])
    })
    // Calcified drainage slots and old bollards stay outside the walking
    // line. Leave the shared north passage from the river to the outlet open.
    for(const {cell,angle,x,h,z,open} of layout.walls){
      if(open!=='rift'||cell.step||![53,74,73,85].includes(cell.id))continue
      const q=front(put,x,h,z,angle),n=Math.abs(cell.i*19+cell.j*13)
      q(scaleLine[n%4],m.plain,0,0,0,1,1,1,n%3===0?0x8b7b5d:0x65573f,0,0,0,48)
      if(n%3!==1){
        q(cube,m.plain,0,.012,-.81,2.32,.016,.69,0x1f2024,0,0,0,49)
        q(grate,m.bronze,0,0,-.81,1,1,1,verdigris,0,0,0,52)
        for(const s of sides)q(cube,m.bronze,0,.021,-.81+s*.358,2.41,.025,.079,bronze,0,0,0,71)
      }
      if(n%3===0)continue
      const u=n%2===0?-2.73:2.71,l=2.86+.29*(n%4)
      q(drum,m.plain,u,l/2-1.82,.48,.241,l,.241,oak,0,0,0,72)
      q(drum,m.plain,u,-.54,.48,.249,1.72,.249,silt,0,0,0,67)
      q(drum,m.edge,u,.36,.48,.258,.17,.258,chalk,0,0,0,49)
      for(let k=0;k<4;k++)q(drum,m.bronze,u,l-2.52+k*.114,.48,.283,.098,.283,k%2?bronze:tar,0,0,0,52)
    }
    const stave=join(Array.from({length:20},(_,i)=>{
      const a=tau*i/20
      return cube.clone().scale(.95,3.56,.212).translate(0,1.78,3.13).rotateY(a)
    }))
    const splits=join(Array.from({length:100},(_,i)=>{
      const a=tau*Math.floor(i/5)/20,x=(i%5-2)*.178+rand()*.094
      const start=rand()*2.18,end=start+rand()*(3.53-start),w=.014+rand()*.044
      return grid(7,1,(u,v)=>[x+.021*sin(7*u+i)+w*v*sin(PI*u),
        start+u*(end-start),3.241]).rotateY(a)
    }))
    const lining=new T.CylinderGeometry(3.07,3.07,3.48,20,1,true)
    const band=new T.TorusGeometry(3.243,.099,4,24).rotateX(PI/2)
    const dirt=new T.DodecahedronGeometry(1)
    const beam=(x,y,z,l,r)=>put(cube,m.plain,x,y,z,.61,.56,l,oak,r,0,0,139)
    const cable=join(Array.from({length:8},(_,k)=>new T.TorusGeometry(.12,.033,4,8)
      .scale(1,1.54,1).rotateY(k%2*PI/2).translate(0,-k*.27,0)))
    for(const [i,j,n,r] of [[-4.05,75.15,3,0],[5.83,76.1,4,PI/2],[7.21,81.41,4,PI/2],[15.4,80,2,0]]){
      const base=-133.14,q=front(put,X(i),base,Z(j),r)
      const length=n*7.69
      q(cube,m.stone,0,-.4,0,8.23,5.72,length,ash,0,0,0,206)
      q(cube,m.plain,0,2.47,0,7.83,.257,length,tar,0,0,0,152)
      for(const side of sides){
        q(cube,m.edge,side*3.98,2.55,0,.33,.7,length,lead,0,0,0,167)
        q(drum,m.bronze,side*3.98,3.13,0,.211,length,.211,verdigris,0,PI/2,0,154)
        q(cube,m.plain,side*3.46,9.83,0,.43,.46,length+.86,oak,0,0,0,163)
        for(let k=0;k<=n;k++){
          const v=(k-n*.5)*7.69
          q(cube,m.plain,side*3.46,6.17,v,.42,7.91,.48,k%2?oak:0x85563c,0,0,0,164)
          q(cube,m.plain,side*3.46,3.53,v,.46,2.18,.53,silt,0,0,0,129)
          q(cube,m.plain,side*3.46,4.68,v,.475,.14,.534,lime,0,0,0,93)
          q(cube,m.plain,side*2.46,9.05,v,.34,3.06,.33,oak,0,0,side*.732,143)
          for(const h of [5.12,9.49])q(cube,m.bronze,side*3.46,h,v,.49,.29,.57,bronze,0,0,0,126)
          if(side===1)q(cube,m.plain,0,10.13,v,8.36,.46,.44,oak,0,0,0,176)
        }
      }
      q(cube,m.plain,0,10.46,0,.34,.35,length+1.12,tar,0,0,0,171)
      q(drum,m.bronze,-3.98,9.67,0,.257,length,.257,0xbc7c4e,0,PI/2,0,172)
      for(let k=0;k<n;k++){
        const v=(k-(n-1)*.5)*7.69
        q(stave,m.plain,0,2.52,v,1,1,1,k%2?oak:0x8d492e,0,0,0,166)
        q(lining,m.plain,0,4.29,v,1,1,1,tar,PI/20,0,0,98)
        q(splits,m.plain,0,2.52,v,1,1,1,tar,k*PI/2,0,0,56)
        q(crust,m.plain,0,2.52,v,1,1,1,lime,k*PI/2,0,0,81)
        q(lees,m.plain,0,2.52,v,1,1,1,silt,k*PI/2,0,0,76)
        for(const y of [2.93,4.06,5.82])q(band,m.bronze,0,y,v,1,1,1,y===5.82?brass:tar,0,0,0,137)
        q(disc,m.tide,0,5.41,v,3.07,3.07,1,k%2?0x4d594a:0x91402f,0,-PI/2,0,166)
        q(drum,m.bronze,-3.98,6.38,v,.236,6.65,.236,0xcc7840,0,0,0,145)
        q(drum,m.bronze,-2.93,7.88,v,.211,2.49,.211,brass,0,0,PI/2,147)
        q(drum,m.bronze,-1.73,7.65,v,.228,.84,.228,bronze,0,0,0,136)
        for(const y of [4.22,6.91,7.74])q(drum,m.bronze,-3.98,y,v,.324,.21,.324,gilt,0,0,0,136)
        q(drum,m.bronze,-1.73,7.31,v,.287,.17,.287,gilt,0,0,0,139)
        if(k===0)q(drum,m.tide,-1.73,6.34,v,.113,1.91,.113,0x89c5bd,0,0,0,132)
        else q(dirt,m.plain,.47,5.29,v,2.47,.82,1.72,mud,.76,0,0,156)
        q(drum,m.bronze,0,9.96,v,.51,.64,.51,bronze,0,0,PI/2,151)
        q(ring,m.bronze,.36,9.96,v,.51,.51,3.9,gilt,PI/2,0,0,85)
        q(cable,m.bronze,0,9.47,v,1,1,1,brass,0,0,0,91)
        q(kit.eyelet,m.bronze,0,7.41,v,1.32,1.32,1.53,bronze,PI/2,0,0,77)
        if(k%2){
          q(drum,m.plain,0,6.88,v,.43,.77,.43,oak,0,0,0,93)
          for(const y of [6.62,7.11])q(drum,m.bronze,0,y,v,.46,.081,.46,brass,0,0,0,95)
        }
        if(!(k%2)){
          q(cube,m.plain,3.86,5.18,v,.26,4.47,.26,oak,0,0,0,139)
          q(kit.lampBell,m.bronze,3.86,8.16,v,1.31,1.24,1.31,brass,0,0,0,121)
          q(kit.garnet,m.glow,3.86,7.38,v,.32,.89,.37,honey,0,0,0,155)
          parts.lanterns.push(V(X(i)+3.86*cos(r)+v*sin(r),base+7.73,Z(j)-3.86*sin(r)+v*cos(r)))
        }
      }
    }

    // Stranded punt. Both chines rise at the bow; two missing boards and a
    // snapped oar leave the stern down in the mud.
    const hull=grid(17,12,(u,v)=>{
      const t=2*u-1,a=v*PI
      return [Math.cos(a)*(1.98-1.6*t**4),1.57*t*t-1.34*Math.sin(a)+t*.59,7.68*t]
    })
    for(const [i,j,yaw] of [[-4.93,79.8,-.43],[5.43,72.95,1.14]]){
      const y=-128.34,q=front(put,X(i),y,Z(j),yaw)
      q(dirt,m.plain,0,-4.31,0,4.27,3.96,10.42,mud,0,0,0,159)
      q(hull,m.plain,0,0,0,1,1,1,oak,0,0,-.19,171)
      // The tow line hangs slack from the spar to brass rings at either end.
      for(const s of sides){
        const tip=6.97*s,high=s<0?.74:1.83
        q(kit.eyelet,m.bronze,0,high,tip,2.04,2.04,2.04,gilt,PI/2,0,0,113)
        const rope=grid(14,5,(u,v)=>[
          2.08*u+.047*sin(tau*v),high+(7.36-high)*u-.92*sin(u*PI)+.047*cos(tau*v),
          tip+(1.83-tip)*u
        ])
        q(rope,m.plain,0,0,0,1,1,1,0xb38956,0,0,0,105)
      }
      // Two washed-out casks still sit in the stern cradle.
      for(const v of [-3.94,-2.31]){
        q(drum,m.plain,0,.56,v,.807,2.14,.807,0x97502e,0,0,PI/2-.19,108)
        for(const s of sides){
          q(drum,m.bronze,s*.86,.56-s*.17,v,.841,.152,.841,bronze,0,0,PI/2-.19,97)
          q(ring,m.bronze,s*1.056,.56-s*.205,v,.744,.744,1.69,gilt,PI/2,.19,0,67)
        }
      }
      const cloth=grid(13,8,(u,v)=>{
        const t=v*(.82+.19*sin(u*12)+.067*cos(u*39)),x=2.23+u*2.41-.62*t
        return [x,7.46-(x-1.82)*.26-3.11*t,1.88+.23*sin(u*PI)+.17*sin(v*3+u*9)]
      })
      q(cloth,m.plain,0,0,0,1,1,1,0x987956,0,0,0,167)
      q(drum,m.plain,1.02,3.68,1.83,.155,8.87,.155,oak,0,0,-.262,126)
      q(cube,m.plain,1.91,7.11,1.83,6.11,.21,.29,oak,0,0,-.262,132)
      for(const s of sides)q(drum,m.bronze,1.97+s*1.32,7.16-s*.35,1.83,.18,.26,.18,brass,0,0,PI/2-.262,98)
      q(cube,m.plain,-.41,5.83,1.83,.056,3.94,.052,tar,0,0,0,132)
      q(kit.lampBell,m.bronze,-.41,3.99,1.83,1.21,1.14,1.21,gilt,0,0,0,119)
      q(kit.garnet,m.glow,-.41,3.26,1.83,.28,.83,.37,honey,0,0,0,154)
      parts.lanterns.push(V(X(i)-.41*cos(yaw)+1.83*sin(yaw),y+3.55,Z(j)+1.83*cos(yaw)+.41*sin(yaw)))
      for(let k=-5;k<=6;k++){
        const t=k/7,y=1.57*t*t+t*.59
        if(k%3===0)q(cube,m.plain,0,y-.31,t*7.68,3.62-2.71*t**4,.15,.57,0xa96839,0,0,-.19,137)
        for(const s of sides){
          if(k===-4&&s<0)continue
          const u=s*(1.98-1.6*t**4)
          q(cube,m.plain,u+.19*y,y-.19*u,7.68*t,.168,.24,1.39,tar,-s*.81*t**3,-.42*t-.077,-.19,142)
        }
      }
      q(cube,m.plain,.39,.28,.14,.13,.18,6.81,0xb88a65,.72,.24,0,134)
      q(cube,m.plain,2.81,-.41,2.9,.52,.18,1.42,oak,.72,.24,0,132)
      for(let k=0;k<18;k++){
        const x=X(i)+rand()*12-6,z=Z(j)+rand()*18-9
        put(dirt,m.plain,x,-132.18,z,1.43+rand()*3,1.48+rand()*.47,2+rand()*3,mud,rand()*PI,0,0,165)
        if(k%4===1)beam(x,-130.88,z,2.1+rand()*3,rand()*PI)
      }
    }
    // Oak queen-post trusses carry the roof over the flooded channel.
    for(let i=-11;i<19;i+=3){
      const q=front(put,X(i),-38,Z(79),0)
      q(cube,m.plain,0,-2,0,1.27,1.53,bay*15,oak,0,0,0,241)
      q(cube,m.plain,0,-7.54,0,.866,.82,bay*15,tar,0,0,0,241)
      for(let j=-3;j<=3;j++){
        const p=j*15.2
        q(cube,m.plain,0,-4.82,p,.78,6.16,.78,oak,0,0,0,194)
        q(cube,m.bronze,0,-7.92,p,.976,.63,1.13,bronze,0,0,0,166)
        for(const s of sides)q(cube,m.plain,0,-4.82,p+s*3.8,.47,9.31,.48,oak,0,-s*.95,0,172)
        if((i+j)%3===0)q(kit.garnet,m.glow,0,-10.7,p,.36,2.54,.38,honey,0,0,0,211)
      }
    }
  }

  // A shallow spill channel turns at real corridor junctions. The folds
  // of the runners continue the same colour on the stairs.
  function runnels(){
    const {uniforms,vertexShader,fragmentShader,side}=service.underfoot(m.tide)
    const water=new T.ShaderMaterial({uniforms,vertexShader,side,
      fragmentShader:fragmentShader.replace(/#ifdef TIDE[^]*?#endif/,`
        float bank=abs(UV.x-.5);
        float run=UV.y-time*.28;
        vec2 p=vec2(UV.x*6.,run*9.);
        float wake=noise2(p+noise2(p*.56+time*.14));
        float flecks=noise2(p*vec2(1.83,3.7)+wake);
        float crest=pow(max(0.,cos(6.283*(run*2.+bank*.36)+wake*.7)),5.);
        color=.08*color+tint*(.014+.084*wake+(.07+.85*flecks)*crest+.67*pow(flecks,7.));
        color+=vec3(.012,.056,.071)*(.42+wake);
        color+=tint*.26*smoothstep(.42,.48,bank);
      `)})
    // Every length is measured in half-bays. At each bend the next piece
    // points down the new channel, including the turn onto the eastern span.
    function course(level,c,...path){
      for(let k=1;k<path.length;k++){
        const [i,j]=path[k-1],[a,b]=path[k],length=Math.hypot(a-i,b-j)
        const di=(a-i)/length,dj=(b-j)/length,r=Math.atan2(-di,dj)
        for(let n=0;n<length;n++){
          const d=Math.min(1,length-n),t=n+d/2,x=X(i+di*t),z=Z(j+dj*t)
          const y=level+.077+(di?.004:0)
          put(plane,water,x,y,z,.4,bay*d,1,c,r,-PI/2,0,72)
          for(const side of sides)box(x+dj*.23*side,y-.009,z+di*.23*side,.061,.04,bay*d,m.bronze,bronze,r,79)
        }
      }
    }
    const h=id=>layout.zones.get(id).h
    const goldWater=new T.Color(1.13,.39,.066),blueWater=new T.Color(.059,.91,1.97)
    course(h(0),goldWater,[0,.2],[0,1])
    for(const s of sides)course(h(0),goldWater,[0,1],[2*s,1],[2*s,1.5])
    course(h(102),goldWater,[-2,4.5],[-2,6],[-3,6],[-3,6.5])
    course(h(104),goldWater,[2,4.5],[2,7.5])
    course(h(106),goldWater,[-3,9.5],[-3,14],[-2,14],[-2,15],[0,15])
    course(h(106),goldWater,[2,10.5],[2,14],[1,14],[1,15],[0,15])
    course(h(106),goldWater,[0,15],[0,71],[7,71],[7,88],[0,88],[0,92.8])
    course(h(13),blueWater,[0,93.2],[0,103.5])
    course(h(15),blueWater,[0,110.5],[0,114.8])
    for(const [i,j,id] of [[-2,1.4,0],[2,1.4,0],[-3,6.4,102],[2,7.4,104],[0,15.44,106],[0,32,120],
      [0,50,122],[0,62,4],[7,71.5,7],[7,85.5,6],[1.5,88,11],[0,91,13],[0,95,13],[0,103.5,14],[0,111,126],[0,114.5,15]]){
      const y=h(id),p=front(put,X(i),y,Z(j),j===88?PI/2:0),tint=j>93?blueWater:honey
      const pit=layout.at(X(i),Z(j),y)?.open
      for(const s of sides){
        const x=2.71*s
        p(cube,m.bronze,x,5.08,0,.045,2.91,.045,bronze)
        p(kit.lampBell,m.bronze,x,3.68,0,1.13,1.08,1.13,gilt)
        p(kit.garnet,m.glow,x,2.66,0,.244,1,.245,tint)
        p(ring,m.bronze,x,3.18,0,.43,.68,1.46,gilt)
        parts.lanterns.push(V(X(i)+(j===88?0:x),y+3.01,Z(j)+(j===88?-x:0)))
      }
      p(cube,m.plain,0,6.49,0,7.73,.28,.28,oak)
      for(const s of sides){
        const u=3.57*s
        if(pit){
          p(cube,m.bronze,u,3.21,0,.146,6.68,.146,bronze)
          layout.block(X(i)+(j===88?0:u),Z(j)+(j===88?-u:0),.073,.073,6.55).layer=y
        }else p(cube,m.bronze,u*.71,8.88,0,.072,4.89,.072,bronze)
      }
    }
  }

  runnels()
  brokenSpan()
  cistern()
  for(const id of [27,30,59])shaft(layout.zones.get(id))
  put(new T.ShapeGeometry(roof),m.stone,0,-5.5,0,1,1,1,coal,0,-PI/2,0,1850)
  for(const s of sides){
    box(60+s*640,-101,-648,3,194,1145,m.stone,coal,0,1800)
    box(60,-101,-648+s*572,1281,194,3,m.stone,coal,0,1800)
  }
  box(60,-196,-648,1280,2,1144,m.stone,coal,0,1800)
  envelope(-12,18,72,86,-131.37,-38,false)
  bedrock(-12,18,72,86,-38)
  shores()
  washHouse()
  hangingSpans()
  return drawbridge(parts,layout.vintage.bridge)
}
