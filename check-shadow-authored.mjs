// Twelve shipped grip sockets, all 301 original samples: compare the upper
// and lower detail models at each actor's own impact time. The raw source
// authoring suite remains intact; feed this check the actual committed card.
import assert from 'node:assert/strict'
import {Vector3} from './dist/vendor/three.js'
import data from './dist/burial-motion.js'
import {createBattleBurial} from './dist/burial.js'
export function verifyBattleClock(rig,clip){
 const shot=createBattleBurial(rig,clip),v=new Vector3()
 const base=new Float32Array(Uint8Array.from(atob(data.lead[2]),c=>c.charCodeAt(0)).buffer)
 function wall(actor,source){
   let lo=0,hi=300
   for(let i=0;i<44;i++){
     const m=(lo+hi)/2,q=actor.frameAt(m)
     if(q===source)return m
     if(q<source)lo=m;else hi=m
   }
   return (lo+hi)/2
 }
 try{
   assert.equal(new Set([55,...shot.ghosts.map(g=>g.frameAt(55))]).size,6,'six distinct windup poses')
   for(const h of clip.impacts.filter(h=>h.shadowIndex)){
     const clock=shot.ghosts[h.shadowIndex-1].frameAt
     assert(Math.abs(clock(Math.round(h.at*30))-h.sourceFrame)<1e-8,'each resolved strike samples its own authored contact')
   }
   for(let f=0;f<=300;f++){
     shot.draw(f)
     if(shot.heroine.root.visible)for(const [i,g] of shot.heroine.grips.entries())
       assert(g.position.distanceTo(v.fromArray(base,18*f+i*6))<.0001,'unmodified body sockets at source '+f)
     for(const actor of shot.ghosts){
       shot.draw(wall(actor,f))
       if(actor.root.visible)for(const [i,g] of actor.grips.entries())
         assert(g.position.distanceTo(v.fromArray(actor.trace,18*f+i*6))<.0001,'clone sockets at authored impact phase '+f)
     }
   }
 }finally{shot.dispose()}
}
