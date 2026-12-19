// Deterministic eye-height alternative for the cloud image which lacks a Chromium executable.
// Uses the live Three.js instance buffers, camera/LOD and depth-tested projected triangles.
// No textures, post-processing, animated avatar or claim of finished-material WebGL parity.
import fs from 'node:fs'
import path from 'node:path'
import * as T from '../../dist/vendor/three.js'
import {map} from './rooms.mjs'
import {buildCastle} from '../../dist/castle.js'
import {lighting} from '../../dist/light.js'
import {solidKit} from '../../dist/geometry.js'
import {proposal} from './placement.mjs'
const ROOT=new URL('../../dist/sculta.json',import.meta.url),kit=solidKit(JSON.parse(fs.readFileSync(ROOT,'utf8'))),scene=new T.Scene(),castle=buildCastle(scene,map,kit,lighting(scene,{}))
const out=process.argv[2],mode=process.argv[3],extended=process.argv.includes('all');fs.mkdirSync(out,{recursive:true})
const W=700,H=450,cam=new T.PerspectiveCamera(48,W/H,.12,1960),m=new T.Matrix4(),vp=new T.Matrix4(),pvm=new T.Matrix4(),world=new T.Matrix4(),fr=new T.Frustum(),sph=new T.Sphere(),color=new T.Color(),p3=new T.Vector3()
const V={'70-in':[-14.9,1.68,-214,-17.3,.14,-228],'70-back':[-15.1,1.68,-238.9,-17.3,.14,-228],'90-in':[77.3,1.68,-99.6,85.35,.10,-116.25],'90-back':[79,1.68,-124.1,85.35,.10,-116.25],'70-near':[-15.4,1.68,-223.6,-17.3,.09,-228],'90-near':[82.2,1.68,-112.2,85.35,.13,-116.25]}
function center(c){return c.reduce((v,x)=>[v[0]+x.x/c.length,v[1]+x.z/c.length],[0,0])}
let [x48,z48]=center(map.zones.get(48).cells);V['48-south']=[0,1.68,-30.4,0,12,35]
if(extended)for(const id of [17,23,42,82,106,115,160,197]){
 let d=proposal.find(d=>d.id===id);if(!d)continue
 const q=map.zones.get(id),dc=q.cells.filter(c=>Math.abs(c.h-d.y)<.15).sort((a,b)=>Math.abs(Math.hypot(a.x-d.x,a.z-d.z)-6)-Math.abs(Math.hypot(b.x-d.x,b.z-d.z)-6))
 const a=dc[0];V[id+'-in']=[a.x,d.y+1.68,a.z,d.x,d.y+.1,d.z]
 const next=dc.slice(1).find(b=>(a.x-d.x)*(b.x-d.x)+(a.z-d.z)*(b.z-d.z)<0)||dc[dc.length-1]
 V[id+'-back']=[next.x,d.y+1.68,next.z,d.x,d.y+.1,d.z]
}
function render(label,q){
 const [cx,cy,cz,tx,ty,tz]=q;cam.position.set(cx,cy,cz);cam.lookAt(tx,ty,tz);cam.updateMatrixWorld();castle.update(cam.position,.09,cam,cy-1.68);scene.updateMatrixWorld(true);vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(vp)
 const pix=new Uint8Array(W*H*3).fill(28),db=new Float32Array(W*H).fill(Infinity);let triangles=0,instances=0
 const targetDepth=label==='48-south'?250:105, lumin=v=>Math.min(255,Math.max(0,Math.round(255*(v<=.00313?12.92*v:1.055*v**(1/2.4)-.055))))
 function raster(ax,ay,za,bx,by,zb,cx,cy,zc,tint){
 const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<.034)return
 const L=Math.max(0,Math.floor(Math.min(ax,bx,cx))),R=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),U=Math.max(0,Math.floor(Math.min(ay,by,cy))),D=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));if(R<L||D<U)return
 const di=1/det;triangles++
 for(let y=U;y<=D;y++){const dy=y+.5-cy;for(let x=L;x<=R;x++){const dx=x+.5-cx,aa=((by-cy)*dx+(cx-bx)*dy)*di,bb=((cy-ay)*dx+(ax-cx)*dy)*di,cc=1-aa-bb;if(aa<0||bb<0||cc<0)continue
  const depth=1/(za*aa+zb*bb+zc*cc),i=y*W+x;if(depth>=db[i])continue;db[i]=depth;pix[3*i]=tint[0];pix[3*i+1]=tint[1];pix[3*i+2]=tint[2]
 }}
 }
 scene.traverseVisible(o=>{
  if(!o.isInstancedMesh||!o.count)return
  const g=o.geometry,pos=g.attributes.position,idx=g.index?.array,cn=idx?.length||pos.count
  if(!g.boundingSphere)g.computeBoundingSphere()
  const P=pos.array,screen=new Float32Array(pos.count*3)
  for(let k=0;k<o.count;k++){
   o.getMatrixAt(k,m);world.multiplyMatrices(o.matrixWorld,m);sph.copy(g.boundingSphere).applyMatrix4(world)
   if(!fr.intersectsSphere(sph)||sph.distanceToPoint(cam.position)>targetDepth)continue
   if(o.instanceColor)o.getColorAt(k,color);else color.set(0xffffff);pvm.multiplyMatrices(vp,world);const A=pvm.elements,B=world.elements;instances++
   for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],w=A[3]*x+A[7]*y+A[11]*z+A[15];screen[i]=(1+(A[0]*x+A[4]*y+A[8]*z+A[12])/w)*W/2;screen[i+1]=(1-(A[1]*x+A[5]*y+A[9]*z+A[13])/w)*H/2;screen[i+2]=1/w}
   for(let j=0;j<cn;j+=3){const a=(idx?idx[j]:j)*3,b=(idx?idx[j+1]:j+1)*3,c=(idx?idx[j+2]:j+2)*3
    const pa=screen[a+2],pb=screen[b+2],pc=screen[c+2],near=.12,isfront=d=>d>0&&d<=1/near
    if(!isfront(pa)&&!isfront(pb)&&!isfront(pc))continue
    const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2]
    const u1=B[0]*ux+B[4]*uy+B[8]*uz,u2=B[1]*ux+B[5]*uy+B[9]*uz,u3=B[2]*ux+B[6]*uy+B[10]*uz
    const v1=B[0]*vx+B[4]*vy+B[8]*vz,v2=B[1]*vx+B[5]*vy+B[9]*vz,v3=B[2]*vx+B[6]*vy+B[10]*vz
    const nx=u2*v3-u3*v2,ny=u3*v1-u1*v3,nz=u1*v2-u2*v1,nn=Math.hypot(nx,ny,nz)||1
    const light=.48+.5*Math.abs((nx*.4+ny*.72+nz*.56)/nn),tint=[lumin(color.r*light),lumin(color.g*light),lumin(color.b*light)]
    if(isfront(pa)&&isfront(pb)&&isfront(pc))raster(...screen.subarray(a,a+3),...screen.subarray(b,b+3),...screen.subarray(c,c+3),tint)
    else{
      const points=[a,b,c].map(i=>{const depth=1/screen[i+2];return [(screen[i]*2/W-1)*depth,(1-screen[i+1]*2/H)*depth,depth]})
      let clip=[];for(let i=0;i<3;i++){let A=points[(i+2)%3],B=points[i];if((A[2]>=near)!==(B[2]>=near)){let f=(near-A[2])/(B[2]-A[2]);clip.push([A[0]+f*(B[0]-A[0]),A[1]+f*(B[1]-A[1]),near])}if(B[2]>=near)clip.push(B)}
      clip=clip.map(([x,y,z])=>[(1+x/z)*W/2,(1-y/z)*H/2,1/z])
      for(let j=1;j+1<clip.length;j++)raster(...clip[0],...clip[j],...clip[j+1],tint)
    }
   }
  }
 });fs.writeFileSync(path.join(out,label+'-'+mode+'.ppm'),Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),pix]));return {room:map.at(q[0],q[2],q[1]-1.68)?.id,camera:q,instances,triangles}
}
const report={};for(const [k,q] of Object.entries(V)){report[k]=render(k,q);console.log(k,report[k].room,report[k].triangles)}
fs.writeFileSync(path.join(out,mode+'-cameras.json'),JSON.stringify(report,null,2))
