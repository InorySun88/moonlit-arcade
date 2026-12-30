// The lower half of each ruined workshop gallery. No new map edge is registered:
// both the ascent and the descent are the same physical broken masonry.
// Coordinates are local to the lower arm: (s, c) from its original entry point.
const forms=[ // run, rise, transverse centre, deck width, deck length
 [0,0,0,1.52,.66],[.74,.59,-.13,1.43,.55],[1.51,1.29,.11,1.52,.57],
 [2.23,1.87,-.11,1.37,.53],[3.03,2.56,.09,1.54,.58],[3.74,3.17,-.12,1.36,.54],
 [4.48,3.86,.11,1.44,.55],[5.20,4.48,0,1.52,.67]]
const clamp=(a,l=0,h=1)=>Math.min(h,Math.max(l,a)),smooth=u=>(u=clamp(u))*u*(3-2*u)
const radius=.29,cap=.075
export function rubbleCourse(p){
 const [a,b]=p.path,dt=b[2]-a[2],len=Math.hypot(b[0]-a[0],b[1]-a[1]),rot=p.rot*Math.PI/2,
   dx=Math.cos(rot)*(b[0]-a[0])/len-Math.sin(rot)*(b[1]-a[1])/len,
   dz=Math.sin(rot)*(b[0]-a[0])/len+Math.cos(rot)*(b[1]-a[1])/len,
   x=p.low.x+a[0]*Math.cos(rot)-a[1]*Math.sin(rot),z=p.low.z+a[0]*Math.sin(rot)+a[1]*Math.cos(rot)
 const r={x,z,dx,dz,base:a[2],length:len,rise:dt,forge:p.w==='w',pads:[]}
 for(const [s,h,c,w,l] of forms){const d=s/5.20*len,j=r.pads.length,offset=c*(r.forge?1:-1)
   r.pads.push({j,s:d,c:offset,w,l,h:r.base+h/4.48*dt,x:x+dx*d-dz*offset,z:z+dz*d+dx*offset})}
 // One contiguous fallen wall under the broken coping. Its same triangulated
 // talus forms the rendered silhouette and the collision boundary. No slope is
 // registered as walking ground: only the eight separated coping faces are.
 const rows=[],left=r.forge?-1:1
 for(let i=0;i<12;i++){
   const u=i/11,d=-.37+(len+.73)*u,peak=Math.max(-.105,dt*clamp(d/len)-.69+.038*Math.sin(i*4.06)),base=-.17,
     edge=(.05*Math.sin(2.3*i)+.05*Math.sin(3.35*i))*left,n=(z,h)=>[d,base+(peak-base)*h,z]
   rows.push([n(-.96,.02),n(-.84+edge*.35,.29+.17*Math.abs(Math.cos(i*2.67))),n(-.64+edge,.72+.11*Math.sin(i)),n(-.27+edge,.95),n(.22+edge,1),n(.62+edge,.84+.10*Math.sin(i*2.17)),n(.83+edge*.35,.33+.13*Math.abs(Math.sin(i*1.77))),n(.96,.01)])
 }
 r.faces=[]
 function face(a,b,c){const ds=b[0]-a[0],dc=b[2]-a[2],es=c[0]-a[0],ec=c[2]-a[2],det=ds*ec-es*dc,g=[((b[1]-a[1])*ec-(c[1]-a[1])*dc)/det,((c[1]-a[1])*ds-(b[1]-a[1])*es)/det];r.faces.push({a,b,c,g,mag:Math.hypot(...g),s0:Math.min(a[0],b[0],c[0]),s1:Math.max(a[0],b[0],c[0]),c0:Math.min(a[2],b[2],c[2]),c1:Math.max(a[2],b[2],c[2])})}
 for(let j=0;j<rows.length-1;j++)for(let k=0;k<7;k++){const a=rows[j][k],b=rows[j+1][k],c=rows[j+1][k+1],d=rows[j][k+1];if((j+k)%2){face(a,c,b);face(a,d,c)}else{face(a,d,b);face(b,d,c)}}
 return r
}
function local(r,x,z){const a=x-r.x,b=z-r.z;return [a*r.dx+b*r.dz,b*r.dx-a*r.dz]}
// The core has a flat bearing polygon with chipped corners. This polygon is
// shared by rendering, support and the capsule test, never an invisible incline.
export function capPolygon(p){const u=p.l/2,v=p.w/2;return [[-u,-v+cap],[-u+cap,-v],[u-cap,-v],[u,-v+cap],[u,v-cap],[u-cap,v],[-u+cap,v],[-u,v-cap]]}
function distance(p,s,c){const a=Math.abs(s-p.s)-p.l*.5,b=Math.abs(c-p.c)-p.w*.5
 if(a<-cap||b<-cap)return Math.max(0,a,b)
 if(a>0&&b+cap<a)return Math.hypot(a,b+cap)
 if(b>0&&a+cap<b)return Math.hypot(a+cap,b)
 return Math.max(0,(a+b+cap)*Math.SQRT1_2)
}
export function supportRubble(r,x,z,y){const [s,c]=local(r,x,z);if(s<-.36||s>r.length+.36||Math.abs(c)>1.02)return
 return r.pads.find(p=>Math.abs(y-p.h)<.18&&distance(p,s,c)<1e-6)?.h
}
// Maximum triangular rock height under a horizontal capsule disk. The extrema
// of a linear face are its vertices, its edges at the circle, or the gradient
// direction on the circle. The sloping debris blocks, but never snaps feet up.
function bedHits(t,s,c,h,rad){if(s+rad<t.s0||s-rad>t.s1||c+rad<t.c0||c-rad>t.c1)return false
 const R=rad*rad,a=t.a,b=t.b,d=t.c,g=t.g,above=(x,z)=>a[1]+(x-a[0])*g[0]+(z-a[2])*g[1]>h+.001,
       cross=(A,B,x,z)=>(B[0]-A[0])*(z-A[2])-(B[2]-A[2])*(x-A[0]),within=(x,z)=>cross(a,b,x,z)<1e-8&&cross(b,d,x,z)<1e-8&&cross(d,a,x,z)<1e-8
 const x=s+(t.mag?g[0]/t.mag*rad:0),z=c+(t.mag?g[1]/t.mag*rad:0)
 if(within(x,z)&&above(x,z))return true
 const pts=[a,b,d];for(let k=0;k<3;k++){const A=pts[k],B=pts[(k+1)%3],u=B[0]-A[0],v=B[2]-A[2],ox=A[0]-s,oz=A[2]-c,len=u*u+v*v,j=(ox*u+oz*v)/len,dis=j*j-(ox*ox+oz*oz-R)/len
   if(ox*ox+oz*oz<=R&&A[1]>h+.001)return true
   if(dis<0)continue;const w=Math.sqrt(dis);for(const f of [-j-w,-j+w])if(f>=0&&f<=1&&A[1]+(B[1]-A[1])*f>h+.001)return true
 }return false
}
export function rubbleSolid(r,x,z,y,size){const [s,c]=local(r,x,z)
 if(y<r.base-.15||y>=r.base+r.rise-.002||s<-.5-size||s>r.length+.5+size||Math.abs(c)>1.05+size)return false
 return r.pads.some(p=>y<p.h-.002&&y+1.65>p.h-.63&&distance(p,s,c)<size-.0001)||r.faces.some(t=>bedHits(t,s,c,y-r.base,size))
}
export function priorRubblePose(tile,pos){for(const f of tile?.ruinFlights||[]){const r=f.rubble;if(!r)continue;const [s,c]=local(r,pos.x,pos.z)
 if(s>.006&&s<r.length-.006&&Math.abs(c)<=.88&&Math.abs(pos.y-r.base-r.rise*s/r.length)<.001)return true}
 return false
}
const copy=p=>({x:p.x,y:p.y??p.h,z:p.z}),metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function sample(a,b,t){const up=b.y>a.y,lo=up?a:b,hi=up?b:a,v=up?t:1-t,delay=.18+.115*clamp((.72-metres(lo,hi))/.19),k=smooth((v-delay)/(.90-delay)),rise=hi.y-lo.y
 // The rising foot clears the higher stone before crossing its leading face.
 // The exact reversed arc clears that same face on the way down.
 const y=lo.y+rise*v+(.61+.17*rise)*4*v*(1-v)
 return {x:lo.x+(hi.x-lo.x)*k,y,z:lo.z+(hi.z-lo.z)*k}
}
export function rubbleTraversal(){let hop=null,pose=null
 function cancel(){hop=pose=null}
 function matches(map,p){return !!hop&&hop.map===map&&metres(hop.now,p)<.001&&Math.abs(hop.now.y-p.y)<.001}
 function begin(map,p,request,guard){
   if(hop||!request)return false
   const tile=map.at(p.x,p.z,p.y),len=Math.hypot(request.x,request.z);if(len<.12)return false
   for(const f of tile?.ruinFlights||[]){const r=f.rubble;if(!r)continue
     const [s,c]=local(r,p.x,p.z),v=(request.x*r.dx+request.z*r.dz)/len
     if(Math.abs(v)<.62)continue
     const i=r.pads.findIndex(k=>Math.abs(k.h-p.y)<.003&&Math.abs(s-k.s)<k.l/2+.035&&Math.abs(c-k.c)<k.w/2-radius+.025&&distance(k,s,c)<1e-6),d=Math.sign(v),q=r.pads[i+d]
     if(i<0||!q||!map.clear(p.x,p.z,radius,0,p.y))continue
     const from=copy(p),to=copy(q),dur=.50+.10*Math.abs(to.y-from.y),heading=Math.atan2(to.x-from.x,to.z-from.z)
     if(Math.abs(map.floor(to.x,to.z,false,to.y)-to.y)>.001||!map.clear(to.x,to.z,radius,0,to.y))continue
     // Certify the entire trajectory before taking the player's feet off their
     // support. The tiny positive eye skips ONLY ground-hole tests in the air;
     // closed doors, collision bins, rubble solids and progression remain live.
     let last=from,ok=true
     for(let n=1;n<=72;n++){const a=sample(from,to,n/72)
       if(!map.at(a.x,a.z,a.y)||!map.clear(a.x,a.z,radius,.002,a.y)||guard?.(a.x,a.z,last)){ok=false;break}last=a}
     if(!ok)continue
     hop={map,from,to,now:from,contact:from,time:0,dur,heading,d,index:q.j,start:i};pose=null;return true
   }
   return false
 }
 function advance(dt,map,p){if(!matches(map,p)){cancel();return null}
   const a=hop,old=copy(p);a.time=Math.min(a.dur+.115,a.time+Math.min(.07,dt))
   const t=clamp((a.time-.045)/(a.dur-.045));a.now=sample(a.from,a.to,t);Object.assign(p,a.now)
   const air=Math.sin(Math.PI*t),phase=(a.index%2?1:-1)*a.d,hold=t===1,gather=1-air,
     feet=[-1,1].map(side=>({x:side*10.2,y:air*(side===phase?25:11),z:side*.9+air*(side===phase?14:-11),pitch:air*(side===phase?.13:.40),yaw:side*.045,hold:1}))
   pose={lift:0,weight:1,body:[-9*gather,-1,.105+.13*air,.07,.025,phase*.49*air,.12,-.52,-phase*.49*air,.12,-.52],feet,flow:.2+.45*air,u:t,sequence:a.index}
   if(hold)a.contact=a.to
   const landed=hold&&!a.sounded;if(hold)a.sounded=true
   const result={metres:metres(old,p),heading:a.heading,landed,contact:a.contact,done:a.time>=a.dur+.115-1e-8}
   if(result.done)cancel()
   return result
 }
 return {begin,advance,matches,cancel,get contact(){return hop?.contact},get active(){return !!hop},get pose(){return pose},get heading(){return hop?.heading}}
}
