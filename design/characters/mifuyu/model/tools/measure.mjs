import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,Texture,Vector3,Box3} from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {rig,studyPose} from '../motion.mjs'

export const V=(...args)=>new Vector3(...args)
export const cm=(o,p=V())=>p.clone().multiplyScalar(.01).applyMatrix4(o.matrixWorld).multiplyScalar(100)
export const vertex=(o,i,v=V())=>o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).multiplyScalar(100)
export async function decode(file,Loader=GLTFLoader){
  const buf=fs.readFileSync(file)
  const {scene,animations}=await new Loader().register(()=>({
    name:'geometryOnly',loadTexture:()=>Promise.resolve(new Texture())
  })).parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
  const mixer=new AnimationMixer(scene),b={},parts=[]
  scene.traverse(o=>{
    b[o.name]=o
    if(!o.isSkinnedMesh)return
    const g=o.geometry
    const ranges=o.userData.ranges||{[o.name.split('_')[0]]:[0,g.attributes.position.count,0,g.index.count]}
    for(const [label,[start,n,first,len]] of Object.entries(ranges)){
      parts.push({name:label.split(' | ')[0],label,m:o,start,n,first,len})
    }
  })
  function sample(t){
    mixer.setTime(t)
    scene.updateMatrixWorld(true)
  }
  function play(clip){
    mixer.stopAllAction()
    mixer.clipAction(clip).reset().play()
    sample(0)
  }
  return {scene,animations,b,parts,sample,play}
}

// Distances in cm, posed and skinned. Keep #128's 8 mm band at 126.25,
// and cut triangles at three precise heights for the slope of the nape.
export function profile({scene,b,parts,animations,play}){
  play(animations[0])
  studyPose(rig(scene),0)
  scene.updateMatrixWorld(true)
  let crown=-Infinity,chin=Infinity,seam=-Infinity,sole=Infinity,front=-Infinity,back=Infinity
  const neck=[],ear=[new Box3(),new Box3()]
  for(const {name,m,start,n,first,len} of parts){
    if(!/^(Crown|Locks|Face|Sash|Mantle silk|Piping|Cedar|Neckline|Mantle|Kyudo|Kosode|Do|Inlay|Boots|Helix|Ear)$/.test(name))continue
    const points=[]
    for(let i=start;i<start+n;i++){
      const p=vertex(m,i),{x,y,z}=p
      if(name==='Crown'||name==='Locks')crown=Math.max(crown,y)
      else if(name==='Face')chin=Math.min(chin,y)
      else if(name==='Boots')sole=Math.min(sole,y)
      else if(name==='Helix'||name==='Ear')ear[+(x>0)].expandByPoint(p)
      else{
        if(/^(Sash|Mantle silk|Piping|Cedar)$/.test(name)&&x< -5)seam=Math.max(seam,y)
        if(name==='Mantle'||name==='Neckline')points[i]=p
        if(Math.abs(y-126.25)<.4&&(name!=='Mantle'||Math.abs(x)<10)){
          front=Math.max(front,z)
          back=Math.min(back,z)
        }
      }
    }
    if(points.length)neck.push([points,m.geometry.index.array.subarray(first,first+len)])
  }
  const nape=[0,2.5,5].map(height=>{
    const h=height+seam
    let z=Infinity
    for(const [p,ids] of neck)for(let j=0;j<ids.length;j++){
      const a=p[ids[j]],v=p[ids[j%3===2?j-2:j+1]]
      if(a.y===v.y||(a.y-h)*(v.y-h)>0)continue
      z=Math.min(z,a.z+(h-a.y)*(v.z-a.z)/(v.y-a.y))
    }
    assert(Number.isFinite(z))
    return z
  })
  const ears=ear.map(box=>box.getCenter(V()).toArray())
  const shoulders=[b.right_arm,b.left_arm].map(o=>cm(o).toArray())
  const height=crown-sole,head=crown-chin,depth=front-back
  return {height,head,heads:height/head,gap:chin-seam,depth,percent:depth/height*100,back:shoulders[0][2]-back,
    nape,upper:nape[2]-nape[1],ears,shoulders,seam,crown,sole}
}
export const rounded=value=>JSON.parse(JSON.stringify(value,(_,v)=>typeof v==='number'?+v.toFixed(5):v))
