import * as T from './vendor/three.js'
import {PI,V,grid,join} from './geometry.js'

const chalk=0xd8caba,ash=0x9592a0,lead=0x545464,coal=0x282739,gilt=0xe0af66
const bronze=0x966739,salt=0x669799,claret=0x6a2033
const honey=new T.Color(3.46,1.28,.32),ice=new T.Color(.392,1.21,1.8),wine=new T.Color(2.29,.133,.118)
const sides=[-1,1],bay=7.6
// The upper and lower walks share this hollow. The cellar is closed everywhere
// else except three shafts over the chapel, keep and clock sightlines.
const lip=t=>t&&t.zone.u>=54&&t.zone.u+t.zone.w<=78&&t.zone.v>=32&&t.zone.v+t.zone.d<=54
const sky=t=>t&&(t.id===27||t.id===30||t.id===59)
const wellX=-22.8,wellZ=-486.4
const nearRim=(e)=>lip(e.cell)&&!e.other&&(e.nx*(wellX-e.x)+e.nz*(wellZ-e.z)>0)
const tint=t=>t.u>115||t.h< -119?ice:t.v<29?honey:t.v>59?ice:wine

export function cellarVault({layout,kit,m,put,box,plane,arch,ring,disc,lanterns}){
  const roofs=new Map()
  const shell=t=>Math.abs(t.v-43)<=13&&Math.abs(t.u-65)<=23
  // Groin vaults span intersecting corridors; their haunches spring from
  // corners. The two diagonal ribs lie on the actual curved soffit.
  const vault=grid(8,8,(u,v)=>{
    const x=2*u-1,z=2*v-1
    return [3.8*x,-2.34*(1-Math.sqrt(1-Math.min(x*x,z*z))),3.8*z,x,z]
  })
  const rib=join(Array.from({length:8},(_,i)=>{
    const theta=a=>PI*(a/8-0.5)
    const x=i=>5.375*Math.sin(theta(i)),y=i=>2.34*Math.cos(theta(i))-2.45
    const dx=x(i+1)-x(i),dy=y(i+1)-y(i)
    return new T.BoxGeometry(Math.hypot(dx,dy)+.067,.264,.253)
      .rotateZ(Math.atan2(dy,dx)).translate(x(i)+dx*.5,y(i)+dy*.5,0)
  }))
  const spindle=join(Array.from({length:11},(_,i)=>new T.CylinderGeometry(.072,.102,.863,5).translate(.67*(i-5),.551,0)))
  function lamp(x,h,z,light,r){
    put(kit.lampBell,m.bronze,x,h+.67,z,1.1,1.17,1.1,gilt,r,0,0,37)
    put(kit.lampBell,m.bronze,x,h,z,1,1.05,1,bronze,r,PI,0,30)
    put(kit.garnet,m.glow,x,h-.073,z,.205,.82,.233,light,r,0,0,74)
    for(const s of sides)box(x+s*.23*Math.cos(r),h+.335,z-s*.23*Math.sin(r),.061,.69,.08,m.bronze,gilt,r,29)
    lanterns.push(V(x,h+.341,z))
  }
  for(const hall of layout.zones.values()){
    const {cells,id,w,d,u,v,height:h}=hall
    const wide=Math.min(w,d)>=3
    let y=h+(sky(cells[0])?9.58:wide?(w*d>=20?14.7:11.95):9.58)
    for(const t of cells)if(t.above)y=Math.min(y,t.above.h-1.61)
    roofs.set(hall,y)
    if(lip(cells[0])||sky(cells[0]))continue
    const x=bay*(v-46+(d-1)/2),z=bay*(1-u-(w-1)/2)
    box(x,y+.37,z,d*bay+.42,.74,w*bay+.42,m.stone,lead,0,shell(cells[0])?274:164)
    const beam=wide&&v<29&&u<105
    for(const t of cells){
      if(beam){
        box(t.x,y-.37,t.z,7.61,.76,.41,m.plain,0x643d2d,0,61)
        box(t.x,y-1.04,t.z,.44,.61,7.61,m.edge,ash,0,68)
      }else{
        put(vault,m.stone,t.x,y,t.z,1,1,1,t.h< -108?lead:ash,0,0,0,78)
        for(const s of sides)put(rib,m.edge,t.x,y,t.z,1,1,1,wide?chalk:ash,s*PI/4,0,0,58)
      }
      const key=y-(beam?1.42:.33)
      if((t.u+t.v+id)%3===0){
        put(kit.abacus,m.bronze,t.x,key,t.z,.47,.38,.47,gilt,0,0,0,43)
        if(!t.cut&&wide&&t.u%2===1){
          box(t.x,key-.87,t.z,.073,1.81,.073,m.bronze,bronze,0,45)
          lamp(t.x,key-2.75,t.z,tint(t),0)
        }
      }
    }
  }
  function railing(e,n){
    const {x,h,z,angle:r,cell,nx,nz,block}=e
    block.top=1.15
    box(x,h+.091,z,7.63,.18,.551,m.edge,ash,r,118)
    put(spindle,m.stone,x,h,z,1,1,1,chalk,r,0,0,52)
    box(x,h+1.032,z,7.63,.161,.484,m.edge,chalk,r,149)
    box(x,h+1.121,z,7.61,.035,.311,m.bronze,gilt,r,57)
    for(const sign of sides){
      const a=x+sign*3.56*nz,b=z-sign*3.56*nx
      put(kit.cornerShaft,m.stone,a,h,b,.284,1.193,.284,ash,r,0,0,58)
      if(sign===1&&n%3===0)lamp(a,h+1.504,b,honey,r)
    }
    // Underside of the elevated walk; stop the drop short of lower walks.
    if(!lip(cell)||e.other)return
    let rise=Math.min(17,h+155)
    for(const k of [cell.u+','+cell.v,(cell.u-nz)+','+(cell.v+nx)]){
      for(let t=layout.tiles.get(k);t&&t.h<h-.01;t=t.above)rise=Math.min(rise,h-t.h-7.2)
    }
    if(rise<1)return
    box(x,h-.48,z,7.65,.58,1.12,m.trim,chalk,r,174)
    box(x,h-rise/2-.23,z,7.63,rise,.8,m.stone,lead,r,198)
    if(rise>7){
      put(arch,m.stone,x,h-6.31,z,.93,1.17,1.7,ash,r,0,0,164)
      put(kit.clusteredPier,m.edge,x+3.35*nz,h-rise,z-3.35*nx,.48,rise-.44,.79,chalk,r,0,0,131)
      put(kit.ogive,m.glow,x+.437*nx,h-6.68,z+.437*nz,.36,3.63,.04,n%2?wine:honey,r+PI,0,0,167)
    }
  }
  const roof=t=>roofs.get(t.zone)
  for(const e of layout.walls){
    const {x,z,h,base,nx,nz,cell:t,other:b,angle:r,block}=e
    if(e.port)continue
    const n=Math.abs(t.v*3+t.u*5+nx+2*nz)
    const shaft=sky(t)&&!b&&(nz===-1||t.id===27&&nx===1)
    if(nearRim(e)||shaft||lip(t)&&lip(b)){
      if(h>base)box(x,(h+base)/2,z,7.61,h-base,.75,m.stone,lead,r,135)
      railing(e,n)
      continue
    }
    const high=Math.max(roof(t),b?roof(b):roof(t))
    const metal=t.u>109||t.h< -122?salt:t.v<29?bronze:gilt
    const height=high-base+.18
    block.top=height
    block[nx?'rx':'rz']=.76
    box(x,base+height/2,z,7.62,height,.78,m.stone,t.h< -112?0x67717d:0x837e83,r,shell(t)?274:169)
    box(x,base+.32,z,7.64,.66,1.09,m.edge,lead,r,97)
    box(x,high-1.83,z,7.62,.57,1.17,m.trim,ash,r,96)
    const face=(g,mat,d,y,w,a,p,c,reach=54)=>put(g,mat,x-nx*d,y,z-nz*d,w,a,p,c,r,0,0,reach)
    // The lower band stays plain in the halls for barrels and retorts.
    const tall=t.zone.d>2&&t.zone.w>2
    if(tall||n%4===0){
      const low=tall?h+3.6:h+.83,size=high-low-1.67
      face(kit.ogive,m.plain,.424,low,2.33,size,.05,coal,89)
      face(kit.archivolt,m.edge,.57,low,2.33,size,.186,ash,78)
      face(kit.giltRib,m.bronze,.602,low,2.33,size,.065,metal,43)
      if(n%3===1){
        face(kit.slit,m.glow,.452,low+.29,1.01,size-.72,.065,tint(t).clone().multiplyScalar(.45),83)
        face(kit.regalLight,m.edge,.53,low+.21,1.069,size-.56,.074,ash,71)
      }
    }
    const px=x+nz*3.46,pz=z-nx*3.46
    put(kit.clusteredPier,m.edge,px,base,pz,.384,height,.61,tall?ash:lead,r,0,0,84)
    box(px,high-2.24,pz,.962,.36,1.38,m.edge,chalk,r,73)
    if(n%3===0){
      const a=x-2.82*nz,c=z+2.82*nx
      box(a,h+1.927,c,.59,.19,1.4,m.bronze,metal,r,51)
      lamp(a-.73*nx,h+2.29,c-.73*nz,n%2?honey:tint(t),r)
    }
  }
  for(const {x,z,h,base,nx,nz,angle:r,cell:t,other:b,stair,gate} of layout.arches){
    const open=lip(t)&&lip(b)
    const high=Math.max(roof(t),roof(b))
    if(gate){
      // Close the gap between roofs above the retracting portcullis.
      const lintel=base+7.72
      box(x,(lintel+high)/2,z,7.623,high-lintel+.16,.85,m.stone,ash,r,172)
      box(x,lintel+.24,z,7.634,.46,1.19,m.trim,gilt,r,97)
      continue
    }
    const spring=base+(open?1.37:4.84)
    const front=t.h>b.h?1:-1
    const landing=t.h>b.h?t:b
    for(const sign of sides){
      const a=x+sign*2.985*nz,c=z-sign*2.985*nx
      if(stair){
        const mid=sign*2.805
        box(x+nz*mid,(base+h)*.5,z-nx*mid,1.994,h-base,.78,m.stone,lead,r,114)
      }
      put(kit.clusteredPier,m.stone,a,base,c,.63,spring-base,.57,ash,r,0,0,103)
      box(a,base+.271,c,1.495,.542,1.013,m.edge,lead,r,88)
      box(a,spring-.18,c,1.611,.352,1.074,m.edge,chalk,r,83)
      box(a,spring-.41,c,1.351,.098,1.026,m.bronze,gilt,r,47)
      if(open)put(kit.pinnacle,m.bronze,a,spring,c,.371,.735,.371,gilt,r,0,0,93)
      else if(stair){
        const u=a-front*nx*.61,v=c-front*nz*.61
        put(kit.cornerShaft,m.edge,u,h,v,.348,1.571,.348,chalk,r,0,0,53)
        put(kit.abacus,m.bronze,u,h+1.48,v,.464,.384,.464,gilt,r,0,0,53)
        lamp(u,h+2.17,v,sign===1?honey:tint(landing),r)
        layout.block(u,v,.462,.462,3.36).layer=h
      }
    }
    if(open)continue
    put(arch,m.edge,x,spring,z,.91,.924,1.284,chalk,r,0,0,103)
    // The spring of the spandrel opening is 48% up the lancet.
    put(kit.spandrel,m.stone,x-.391*nx,spring-3.25,z-.391*nz,3.17,6.8,.782,ash,r,0,0,shell(t)?237:106)
    if(high>spring+4)box(x,(high+spring+4)*.5,z,7.623,high-spring-3.88,.781,m.stone,ash,r,shell(t)?237:118)
    put(kit.garnet,m.glow,x,spring+3.85,z,.233,.661,.91,tint(t),r,0,0,66)
    // A pair of filigree hoods dresses the tall blank above a descent.
    if(stair&&landing.id!==0){
      const a=x-nx*front*.614,c=z-nz*front*.614,phi=front===1?r:r+PI
      put(kit.lancetHood,m.bronze,a,spring+1.27,c,3.428,3.61,.213,gilt,phi,0,0,55)
      for(const s of sides){
        const u=a+s*2.346*nz,v=c-s*2.346*nx
        put(kit.slit,m.glow,u,spring+3.74,v,.467,2.831,.11,tint(landing),phi,0,0,86)
        put(kit.archivolt,m.edge,u-nx*front*.13,spring+3.74,v-nz*front*.13,.48,2.819,.24,chalk,phi,0,0,76)
      }
    }
  }
  cistern()
  shafts()
  function cistern(){
    // Full-height cut through the foundations. Split the back wall at the
    // actual galleries crossing it, including the buried second walk at u=75.
    box(wellX,-32.9,wellZ,177,2.2,193,m.stone,lead,0,285)
    // Retain the bulkheads behind the two descending walks at the far
    // edge of the well, beyond the ordinary floor slab draw distance.
    box(wellX,-90.24,-620.5,22.83,15.56,1.06,m.stone,lead,0,281)
    box(wellX,-114.45,-378.4,22.83,40.7,1.06,m.stone,lead,0,281)
    put(disc,m.seal,wellX,-34.06,wellZ,41,41,1,claret,0,PI/2,0,217)
    for(const width of [17,25,40])put(ring,m.bronze,wellX,-34.47,wellZ,width,width,24,gilt,0,PI/2,0,208)
    for(let i=0;i<16;i++){
      const a=PI*i/8,x=wellX+35*Math.sin(a),z=wellZ+35*Math.cos(a)
      box(x,-34.78,z,1.383,1.604,38,m.trim,chalk,a,227)
      put(kit.garnet,m.glow,x,-37.16,z,.59,2.54,.59,i%2?honey:wine,a,0,0,211)
    }
    box(wellX,-158.5,wellZ,177,4,193,m.stone,coal,0,284)
    put(plane,m.tide,wellX,-155.6,wellZ,176,192,1,0x9a152c,0,-PI/2,0,293)
    for(const side of sides)for(const along of [true,false]){
      const nx=along?side:0,nz=along?0:side,r=Math.atan2(-nx,-nz)
      const east=along?11:12,wide=along?12:11
      for(let j=-wide;j<=wide;j++){
        const i=nx*east+nz*j,k=nz*east-nx*j
        const x=wellX+(i+.5*nx)*bay,z=wellZ+(k+.5*nz)*bay
        let bottom=-158
        const panel=top=>{
          if(top<=bottom)return
          box(x,(top+bottom)/2,z,7.645,top-bottom,.77,m.stone,lead,r,249)
          if(top-bottom>18){
            put(kit.clusteredPier,m.edge,x+nz*3.38,bottom,z-nx*3.38,.618,top-bottom,.91,ash,r,0,0,207)
            put(arch,m.stone,x,top-5.534,z,.915,1.22,1.64,ash,r,0,0,194)
          }
        }
        for(let t=layout.tiles.get((65-k)+','+(43+i));t;t=t.above){
          panel(t.h-.42)
          bottom=roof(t)
        }
        panel(-34)
      }
      // Two galleries of giant lancets above the suspended vessel. Window
      // recesses stop at stone; their old glass takes light from braziers.
      for(let j=-4;j<=4;j++){
        const section=along?13.84:12.52
        const x=wellX+nx*(along?56.34:62.28)+nz*j*section
        const z=wellZ+nz*(along?56.34:62.28)-nx*j*section
        for(const y of [-70,-52]){
          box(x+nx*11,y+9,z+nz*11,section+.04,18,20,m.stone,coal,r,219)
          box(x,y+.58,z,section+.06,1.161,3.28,m.trim,chalk,r,208)
          box(x,y+1.22,z,section+.06,.16,3.41,m.bronze,bronze,r,189)
          put(kit.clusteredPier,m.edge,x-nz*section/2,y,z+nx*section/2,1.12,18,1.451,ash,r,0,0,210)
          put(arch,m.edge,x,y+7.48,z,section*.132,2.27,2.63,chalk,r,0,0,214)
          put(kit.slit,m.glow,x-.057*nx,y+1.27,z-.057*nz,3.05,12.84,.24,(j%3===0?wine:honey).clone().multiplyScalar(.34),r,0,0,209)
          put(kit.tracery,m.stone,x-.38*nx,y+1.25,z-.38*nz,3.11,13.11,.391,ash,r,0,0,208)
          put(kit.archivolt,m.bronze,x-.439*nx,y+1.25,z-.439*nz,3.11,13.11,.497,bronze,r,0,0,182)
          put(kit.abacus,m.edge,x-nz*section/2,y+6.34,z+nx*section/2,1.627,1.46,1.657,chalk,r,0,0,182)
        }
        box(x,-34.58,z,section+.051,1.42,4.53,m.edge,ash,r,181)
        if(j%2===0){
          const a=x-nz*section/2,c=z+nx*section/2
          put(kit.flyer,m.edge,a,-48,c,34,14,.94,ash,r-PI/2,0,0,187)
          put(kit.flyerCap,m.bronze,a,-48,c,34,14,1.07,bronze,r-PI/2,0,0,157)
        }
      }
    }
  }
  function shafts(){
    // Stretch the throat towards the monument. The approach stairs pass
    // through slots below its coping, never through a painted skyline.
    for(const id of [27,30,59]){
      const {height:h,cells}=layout.zones.get(id)
      const {x,z}=cells[(cells.length-1)/2]
      const along=id!==27,wide=id===30?3:2,depth=id===27?8:5
      const dx=along?0:1,dz=along?-1:0,r=along?0:-PI/2
      const edge=(depth+.5)*bay
      const point=(u,v)=>[x+dx*v-dz*u,z+dz*v+dx*u]
      const metal=id===30?gilt:id===59?salt:bronze
      if(along){
        const high=id===30,axis=x-(high?6.46:4.14),spring=high?36:12
        const radius=high?10.71:7.46
        for(const side of sides){
          const a=axis+side*radius
          put(kit.clusteredPier,m.edge,a,.17,z-edge,1.74,spring,1.62,chalk,0,0,0,141)
          for(const y of [1.21,spring-2.16])put(kit.abacus,m.bronze,a,y,z-edge,2.34,2.29,2.27,metal,0,0,0,139)
          put(kit.pinnacle,m.edge,a,spring,z-edge,1.66,14,1.71,ash,0,0,0,138)
        }
        put(arch,m.edge,axis,spring,z-edge,radius/3.22,high?4.51:3.47,4.16,chalk,0,0,0,149)
        put(arch,m.bronze,axis,spring,z-edge,radius/3.34,high?4.32:3.36,1.23,metal,0,0,0,126)
      }
      const left=along?wide:5
      const sill=(a,c,face,top)=>{
        box(a,top*.5,c,7.645,-top+.5,1.28,m.stone,lead,face,144)
        box(a,.15,c,7.679,.51,1.73,m.trim,chalk,face,122)
        box(a,-.27,c,7.69,.28,1.45,m.bronze,metal,face,116)
      }
      for(let j=-left;j<=wide;j++){
        const [a,c]=point(j*bay,edge)
        const passage=along?(j===0||j===-1):(j===0||j===1)
        sill(a,c,r,passage?-8:h-10)
        put(kit.ogive,m.plain,a-dx*.66,h-1,c-dz*.66,2.74,-h-1,.104,coal,r,0,0,128)
        put(kit.archivolt,m.edge,a-dx*.86,h-1,c-dz*.86,2.74,-h-1,.39,ash,r,0,0,110)
        put(kit.clusteredPier,m.edge,a-dz*3.6,h-6,c+dx*3.6,.91,6-h,1.2,chalk,r,0,0,132)
      }
      for(const s of sides){
        const offset=s*((s<0?left:wide)+.5)*bay
        for(let i=3;i<=depth;i++){
          const [a,c]=point(offset,i*bay)
          sill(a,c,r+PI/2,h-14)
          box(a,-2,c,1.82,4.47,1.82,m.edge,ash,r,109)
          if(i%2){
            put(kit.abacus,m.edge,a,.16,c,1.51,1.43,1.51,chalk,r,0,0,127)
            put(kit.pinnacle,m.stone,a,1.38,c,1.38,4+i,1.38,ash,r,0,0,127)
          }
        }
        const [a,c]=point(offset,19)
        put(kit.clusteredPier,m.edge,a,h,c,1.21,8-h,1.24,ash,r,0,0,125)
        for(const y of [h+3.89,-.26,7.11])put(kit.abacus,m.bronze,a,y,c,1.6,1.041,1.6,metal,r,0,0,111)
        put(kit.pinnacle,m.stone,a,8,c,1.96,14,1.96,chalk,r,0,0,152)
        if(along||s>0)put(kit.flyer,m.edge,a,h+7.31,c,12,8.54,1.346,chalk,r+(s===1?PI:0),0,0,142)
      }
      if(!along){
        for(let i=wide+1;i<=left;i++)sill(x+19,z-i*bay,r,h-14)
        box(x+(edge+19)*.5,h-18,z-30.4,edge-19,1.1,22.81,m.stone,lead,0,110)
      }
      const [a,c]=point(0,(edge+19)*.5)
      box(a,h-18,c,(2*wide+1)*bay,1.1,edge-19,m.stone,lead,r,110)
    }
  }
}
