import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {buildMap} from './dist/area.js'
import {impactCourt} from './dist/court-impact.js'
import * as T from './dist/vendor/three.js'

// Raycast the triangles sent to the renderer, independently of the walking sampler.
function capSurface(m){
 const mat=new T.MeshBasicMaterial(),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
 let cap
 impactCourt({layout:m,m:{stone:mat,trim:{}},put(g,_,x,y,z){
   if(g.name!=='Court · cap')return
   cap=new T.Mesh(g,mat);cap.position.set(x,y,z);cap.updateMatrixWorld()
 }})
 return (x,z)=>{
   ray.set(new T.Vector3(x,3,z),down);return ray.intersectObject(cap)[0]?.point.y
 }
}
export const approachBank={x:3.833,z:-437.774},endBankX=approachBank.x-5.85
function channel(m,open){
 // Cross-section of the entire 85:52 / 85:53 gulf, at the actual player and
 // guide radii. The benefit applies nowhere on the other side of the cliff.
 for(const r of [.29,.44])for(let z=-445;z>=-458;z-=.5)for(let i=-37;i<=37;i++){
   const x=i*.10
   assert.equal(m.clear(x,z,r,0,0),open&&Math.abs(x)+r<=1.36,'oak aperture '+[open,r,x,z])
 }
}
export function checkClosedBank(m,blocked){
 const r=.29,H=capSurface(m),pose=(x,z)=>({x,y:m.floor(x,z,false,0),z})
 const walk=(q,dx,dz)=>m.walk(q,dx,dz,r,blocked)
 const q=pose(approachBank.x,approachBank.z)
 assert(!m.curtain.tree.open);channel(m,false);assert.equal(m.at(q.x,q.z,q.y).id,85)
 walk(q,-5.85,0)
 assert(Math.abs(q.x-endBankX)<1e-5,'85:54 → 85:51, a fully supported 5.85 m stone-bank walk was blocked: '+q.x)
 // Sweep a body-width strip, not just its centre line.
 for(let i=0;i<20;i++)for(let j=0;j<7;j++){
   const x=3.5-i*.30,z=-437.10-j*.185,y=H(x,z)
   assert(Number.isFinite(y)&&m.clear(x,z,r,0,y),'visible 140-point transect '+[x,z])
   assert(Math.abs(m.floor(x,z,false,0)-y)<.002,'mismatched stone cap '+[x,z])
 }
 for(let i=0;i<110;i++){
   const x=endBankX+.05*i,h=H(x,q.z)
   assert(Number.isFinite(h)&&Math.abs(h-m.floor(x,q.z,false,0))<.002,'feet must follow the visible stone at '+x)
   assert(m.clear(x,q.z,r,0,h),'a whole log cell may not hide supported stone')
 }
 walk(q,5.85,0);assert(Math.abs(q.x-approachBank.x)<1e-5,'real return to 85:54 blocked')
 // All closed longitudinal approaches from both shores. A disk may stand
 // on supported south-bank stone but never in the middle of the channel.
 for(let i=-16;i<=16;i++){
   const x=i*.225,s=pose(x,-433.2),n=pose(x,-463.6)
   walk(s,0,-34);walk(n,0,34)
   assert(s.z>-444.6&&n.z<-459.7,'rift crossing before tree '+x)
   if(s.z<-437){
     for(let j=0;j<32;j++){
       const a=j*Math.PI/16,fx=s.x+r*Math.cos(a),fz=s.z+r*Math.sin(a)
       if(fz<-437)assert((H(fx,fz)??-Infinity)>-1.01,'footprint over cliff '+[fx,fz])
     }
   }
 }
 for(const z of [-445,-448.4,-453,-456]){
   assert(!m.clear(0,z,r,0,0),'unsupported centre before tree '+z)
   const e=pose(7.6,z);walk(e,-11,0);assert(e.x>3.79,'side bypass around the locked crossing '+z)
 }
}
export function checkOpenTree(m,blocked){
 assert(m.curtain.tree.open);channel(m,true)
 const across={...approachBank,y:m.floor(approachBank.x,approachBank.z,false,0)}
 m.walk(across,-5.85,0,.29,blocked);assert(Math.abs(across.x-endBankX)<1e-5,'bank after tree fell')
 m.walk(across,5.85,0,.29,blocked);assert(Math.abs(across.x-approachBank.x)<1e-5,'return across felled bark')
 const r=.29,start={x:0,z:-433.2,y:m.floor(0,-433.2,false,0)}
 m.walk(start,0,-30.4,r,blocked);assert(start.z< -463.55,'open oak must reach the north')
 m.walk(start,0,30.4,r,blocked);assert(start.z> -433.25,'open oak must reach the south')
 for(const z of [-445,-448.4,-453,-456]){
   for(const sign of [-1,1]){
     const q={x:0,z,y:0};m.walk(q,4*sign,0,r,blocked)
     assert(sign*q.x<=1.36-r+.001,'may not step off the felled tree into the gulf')
     assert(!m.clear(sign*1.9,z,r,0,0))
   }
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const m=buildMap({...JSON.parse(fs.readFileSync(new URL('./dist/area.json',import.meta.url))),workshopPhase:6})
 checkClosedBank(m);m.curtain.tree.open=true;checkOpenTree(m)
 console.log('Visible court ledge, closed-gulf and felled-oak crossing sweeps passed')
}
