// Three pieces of the same collapsed clockwork gallery. Anchor coordinates are
// local to the surviving lower room, not an invented map tile or teleport.
export function starFrame(high,low,walls,block){
 const span=high.z-low.z,mid=(high.h+low.h)/2
 const deck=(cell,h,x0,z0,x1,z1,width)=>{
   const dx=x1-x0,dz=z1-z0,length=Math.hypot(dx,dz)
   return {cell,h,x0,z0,dx:dx/length,dz:dz/length,width,length,yaw:Math.atan2(dx,dz)}
 }
 // Skirt the vacant centre of the former room 933 instead of invisibly
 // reconstituting its floor. Only this offset maintenance strip survives.
 const upper=deck(high,high.h,1.29,10.99,1.00,span-2.79,2.14)
 const shelf=deck(null,mid,2.13,9.18,1.75,11.05,1.94)
 // The narrow surviving plate misses the sheared slab's standable centre;
 // the player meets it at an angle instead of walking on restored paving.
 const lower=deck(low,low.h,.88,.74,2.76,9.11,1.86)
 const decks=[upper,shelf,lower]
 const mouths=[]
 for(const [cell,nz,a,b] of [[high,-1,-.67,1.79],[low,1,.03,2.19]]){
   const e=walls.find(e=>e.cell===cell&&!e.other&&e.nz===nz)
   if(!e?.block)throw Error('Missing clockframe wall socket')
   const old=e.block,z=e.z,thick=old.rz,h=old.top
   e.starFrameMouth=true;mouths.push({e,a,b})
   old.x=low.x+(-3.8+a)/2;old.rx=(a+3.8)/2
   Object.assign(block(low.x+(3.8+b)/2,z,(3.8-b)/2,thick,h),{layer:cell.h,late:!!old.late})
 }
 const path=[[1.14,11.68,high.h],[1.91,10.43,mid],[2.05,9.73,mid],[2.49,8.25,low.h]]
 const drop={high,low,from:high,to:low,rot:0,kind:'drop',w:'e',name:'沿残钟架落回下层回廊',
   cacheReturn:true,delta:high.h-low.h,holes:[],path,clockFrame:true}
 high.ruinDrop=drop;high.drop=low
 // Cardinal support is important: there is an occupied roof above the lower
 // run. Y and the actual oriented footprint both have to match.
 function at(x,z,y,r=0){
   const u=x-low.x,v=z-low.z
   if(u< -1||u>4||v<.3||v>span-2.49||!Number.isFinite(y))return
   for(const d of decks)if(Math.abs(d.h-y)<.17){
     const x=u-d.x0,z=v-d.z0,along=x*d.dx+z*d.dz,across=x*d.dz-z*d.dx
     if(along>=r&&along<=d.length-r&&Math.abs(across)<=d.width/2-r)return d
   }
 }
 const pt=(d,t,side=0,dy=0)=>[low.x+d.x0+d.dx*t+d.dz*side,d.h+dy,low.z+d.z0+d.dz*t-d.dx*side]
 const f={high,low,drop,decks,upper,lower,shelf,mouths,at,pt};low.clockFrame=f
 return f
}

export function drawStarFrame({layout,put,cube,m},rocks){
 const f=layout.curtain.ruins.clockFrame
 if(!f)return
 const {scantling,stud,course,spall}=rocks
 const {high,low,pt}=f,slate=0x706f7a,iron=0x594c4c,verdigris=0x778b85,brass=0xa47f56
 const part=(g,mat,p,w,h,d,c,yaw=0,rx=0,rz=0)=>put(g,mat,...p,w,h,d,c,yaw,rx,rz,112)
 function rod(a,b,w,colour){
   const [x,y,z]=b.map((v,i)=>v-a[i])
   part(scantling,m.fracture,a.map((v,i)=>(v+b[i])/2),w,w,Math.hypot(x,y,z),colour,Math.atan2(x,z),-Math.atan2(y,Math.hypot(x,z)))
 }
 for(const d of f.decks){
   // Loaded plates have continuous, level upper faces. Small rivets and broken
   // side chords explain the structure without turning it into a route marker.
   const plate=(a,b,bed=0)=>part(cube,m.edge,pt(d,(a+b)/2,0,-.12-bed),d.width,.24,b-a,slate,d.yaw)
   // Gunmetal beds underneath the surviving paving inside its socket. A flush
   // overlapping face flickers as the player approaches. Keep both takeoffs
   // and both landing bearings exactly level above the actual void.
   if(d===f.upper||d===f.lower){
     const high=d===f.upper,edge=high?f.high.z-low.z-3.8:3.8
     const joint=(edge-d.z0+(high?-1:1)*Math.abs(d.dx)*d.width/2)/d.dz
     plate(0,joint,high?0:.012);plate(joint,d.length,high?.012:0)
   }else plate(0,d.length)
   const n=Math.ceil(d.length/1.65)
   for(const s of [-1,1]){
     const side=s*(d.width/2-.11)
     part(scantling,m.fracture,pt(d,d.length/2,side,-.26),.19,.29,d.length+.08,iron,d.yaw)
     for(let k=1;k<n;k++)part(stud,m.bronze,pt(d,k*d.length/n,side,-.008),.11,.035,.11,brass,d.yaw)
   }
   for(let k=1;k<n;k++)part(scantling,m.fracture,pt(d,k*d.length/n,0,-.36),d.width+.16,.15,.22,verdigris,d.yaw)
 }
 // Cantilevers are bedded in their original wall sockets. The middle service
 // shelf is hung from the upper rear chord, behind the second takeoff, clear of the
 // surviving gallery pier under 968.
 for(const side of [-.74,.74]){
   rod(pt(f.upper,8.1,side,-3.67),pt(f.upper,.27,side,-.26),.24,iron)
   rod(pt(f.lower,.40,side,-2.94),pt(f.lower,f.lower.length-.22,side,-.25),.22,iron)
   rod(pt(f.upper,2.68,side,-.21),pt(f.shelf,1.65,side,-.28),.16,verdigris)
 }
 const {e,a,b}=f.mouths[0]
 for(const s of [-1,1]){
   const edge=s<0?a:b,w=3.8-s*edge,x=low.x+(s*3.8+edge)/2
   // Keep the defined walkable socket down at boot level. The two remnants
   // break back at different heights: this is a ripped wall, not a doorframe.
   const heel=s<0?.52:.74,retreat=s<0?[.17,.81,1.17,1.68,2.08]:[.07,.26,.61,.96]
   part(cube,m.stone,[x,high.h+heel/2,e.z],w,heel,.78,slate)
   for(let k=0;k<retreat.length;k++){
     const width=w-retreat[k],u=low.x+s*(3.8-width/2)
     part(k%3===1?spall:course,m.fracture,[u,high.h+heel+.27+.51*k,e.z],width,.64,.82,k%2?slate:verdigris,0,0,s*(.05+.025*(k%3)))
   }
   // One spent wall tie shows on each broken face; neither reaches the walkable line.
   const tie=low.x+edge+s*(s<0?.42:.29)
   part(scantling,m.fracture,[tie,high.h+heel+.69,e.z-.01],.14,.16,.73,brass,s*.16,0,s*.34)
 }
}
