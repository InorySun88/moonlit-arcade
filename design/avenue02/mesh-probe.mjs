import {map} from './rooms.mjs'
import fs from 'node:fs'
import * as T from '../../dist/vendor/three.js'
import {buildCastle} from '../../dist/castle.js'
import {lighting} from '../../dist/light.js'
import {solidKit} from '../../dist/geometry.js'
const layout=map,scene=new T.Scene(),castle=buildCastle(scene,layout,solidKit(JSON.parse(fs.readFileSync(new URL('../../dist/sculta.json',import.meta.url),'utf8'))),lighting(scene,{})),camera=new T.PerspectiveCamera(48,1.57,.12,1960)
const {proposal,families}=await import('./placement.mjs'),reject=[],measure=[]
for(const d of proposal){
 const {id,k,x,y,z,r}=d,[,,w,l]=families[k],co=Math.cos(r),si=Math.sin(r)
 camera.position.set(x,y+1.68,z+.85);camera.lookAt(x,y,z);camera.updateMatrixWorld();castle.update(camera.position,.02,camera,y);scene.updateMatrixWorld(true)
 const models=[];scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();models.push(o)}})
 const heights=[]
 for(const [u,v] of [[0,0],[-.48,-.48],[-.48,.48],[.48,-.48],[.48,.48]]){
   const a=x+u*w*co+v*l*si,b=z-u*w*si+v*l*co
   const ray=new T.Raycaster(new T.Vector3(a,y+1.22,b),new T.Vector3(0,-1,0),.001,1.38)
   const hit=ray.intersectObjects(models,false)[0]?.point.y
   heights.push(Number.isFinite(hit)?Math.round((hit-y)*1000)/1000:null)
 }
 measure.push([id,k,x,z,heights]);if(heights.some(v=>v===null||v>.018||v<-.045))reject.push(id)
}
console.log(JSON.stringify({count:proposal.length, rejected:[...new Set(reject)],measure}))
