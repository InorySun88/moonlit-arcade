// #484. Load the shipped meshes in bind pose only. No renderer or animation playback.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {Triangle,Vector3} from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {shippedFiles} from './dist/character-assets.js'

globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const loader=new GLTFLoader().register(parser=>({
  name:'bindOnly',
  async beforeRoot(){
    parser.json.animations=[]
    // GLTFLoader normalizes even broken weight sets when it builds a SkinnedMesh.
    for(const mesh of parser.json.meshes)for(const {attributes} of mesh.primitives){
      if(attributes.WEIGHTS_0===undefined)continue
      const w=await parser.getDependency('accessor',attributes.WEIGHTS_0)
      for(let i=0;i<w.count;i++){
        const a=w.getX(i),b=w.getY(i),c=w.getZ(i),d=w.getW(i)
        assert(Math.min(a,b,c,d)>=0&&Math.abs(a+b+c+d-1)<1e-6,mesh.name+' weights '+i)
      }
    }
  }
}))
const vec=()=>new Vector3()
const name=o=>o.userData.name||o.name
async function read(id,tier){
  const files=id==='yinling'?['yinling/'+(tier==='lite'?'Yinling-Field':'Yinling')+'.glb']:shippedFiles(id,tier).map(f=>'cast/'+f)
  const parts=await Promise.all(files.map(f=>readFile(new URL('./dist/art/'+f,import.meta.url))))
  const b=parts.length===1?parts[0]:gunzipSync(Buffer.concat(parts))
  const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
  const meshes=[]
  scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
  const rig=meshes[0].skeleton
  assert(rig.boneInverses.every(m=>m.elements.every(Number.isFinite)&&m.determinant()!==0),id+' inverse binds')
  for(const m of meshes){
    const {skinIndex:j,skinWeight:w,position:p}=m.geometry.attributes
    assert(m.skeleton===rig)
    assert.equal(j.count,p.count)
    assert.equal(w.count,p.count)
    for(let i=0;i<p.count;i++)for(let k=0;k<4;k++)assert(j.getComponent(i,k)<rig.bones.length)
  }
  const signature=rig.bones.map((o,i)=>[name(o),rig.bones.indexOf(o.parent),rig.boneInverses[i].elements])
  const bind=Object.fromEntries(rig.bones.map((o,i)=>[name(o),vec().setFromMatrixPosition(rig.boneInverses[i].clone().invert())]))
  return {scene,rig,meshes,signature,bind}
}
function legs({bind,rig,meshes},id){
  const lengths=[],contacts=[]
  for(const side of ['Left','Right']){
    const [hip,knee,foot]=id==='tsubaki'?['Thigh','Knee','Foot'].map(n=>side+n):['Thigh','Shin','Foot'].map(n=>n+'.'+side[0])
    lengths.push(1000*(bind[hip].distanceTo(bind[knee])+bind[knee].distanceTo(bind[foot])))
    // The crossed stance puts both boots on the same side of X. Use the foot joint.
    const joint=rig.bones.findIndex(o=>name(o)===foot)
    let heel=Infinity,sole=Infinity
    for(const mesh of meshes){
      const {skinIndex:j,skinWeight:w,position:p}=mesh.geometry.attributes
      for(let i=0;i<p.count;i++)for(let k=0;k<4;k++)if(j.getComponent(i,k)===joint&&w.getComponent(i,k)>.5){
        if(p.getZ(i)<bind[foot].z+.03)heel=Math.min(heel,p.getY(i))
        else sole=Math.min(sole,p.getY(i))
      }
    }
    assert(Math.abs(heel)<.0002&&Math.abs(sole)<.0002,id+' '+side+' boot contact')
    contacts.push([heel,sole])
  }
  assert(contacts[0].every((h,i)=>Math.abs(h-contacts[1][i])<.00001),id+' uneven boot contact')
  const expected=id==='tsubaki'?[832.59,853.68]:[933.47,959.35]
  assert.deepEqual(lengths.map(n=>+n.toFixed(2)),expected)
  return lengths
}
function yinling({scene,rig,meshes,bind},tier){
  const {Skin,Enamel,Leather,Linen}=Object.fromEntries(meshes.map(m=>[name(m),m]))
  const bones=Object.fromEntries(rig.bones.map(b=>[name(b),b]))
  const reset=()=>{rig.pose();scene.updateMatrixWorld(true)}
  const points=m=>Array.from({length:m.geometry.attributes.position.count},(_,i)=>m.localToWorld(m.getVertexPosition(i,vec())))
  let total=0,lateral=0,forward=0
  for(const side of ['left','right']){
    reset()
    const arm=side+' arm',elbow=side+' elbow',hand=side+' hand'
    assert(bones[arm].parent===bones.ribs&&bones[elbow+' arc']&&bones[side+' knee arc'])
    const p=points(Skin),edges=new Map(),index=Skin.geometry.index.array
    const d=bind[elbow].clone().sub(bind[arm])
    // Count a shared edge once, and only if its whole triangle lies in the bind-space patch.
    for(let i=0;i<index.length;i+=3){
      const f=index.subarray(i,i+3)
      if(f.some(a=>p[a].distanceTo(bind[arm])>.085))continue
      for(let k=0;k<3;k++){
        const a=f[k],b=f[(k+1)%3],len=p[a].distanceTo(p[b])
        if(len>=.002)edges.set(Math.min(a,b)*p.length+Math.max(a,b),[a,b,len])
      }
    }
    total+=edges.size
    function stretch(horizontal){
      scene.updateMatrixWorld(true)
      const offset=bones[elbow].getWorldPosition(vec()).sub(bind[arm])
      assert((horizontal?Math.abs(offset.y):Math.hypot(offset.x,offset.z))<1e-6)
      const q=points(Skin)
      let long=0
      for(const [a,b,len] of edges.values()){
        const ratio=q[a].distanceTo(q[b])/len
        assert(ratio>0&&ratio<2.1,side+' shoulder edge '+a+'–'+b)
        if(ratio>1.5)long++
      }
      return long
    }
    bones[arm].quaternion.setFromUnitVectors(d.clone().normalize(),vec().set(0,-1,0))
    assert.equal(stretch(false),0)
    reset()
    bones[arm].rotateZ(Math.sign(d.x)*Math.atan2(-d.y,Math.abs(d.x)))
    lateral+=stretch(true)
    reset()
    bones[arm].rotateX(-Math.atan2(-d.y,d.z))
    forward+=stretch(true)
    reset()
    const joint=rig.bones.indexOf(bones[hand]),forearm=rig.bones.indexOf(bones[elbow])
    const rigid=(mesh,i)=>mesh.geometry.attributes.skinIndex.getX(i)===joint&&mesh.geometry.attributes.skinWeight.getX(i)===1
    const gem=points(Enamel),band=points(Leather),ix=Leather.geometry.index.array
    const ids=gem.flatMap((v,i)=>v.distanceTo(bind[hand])<.07?[i]:[])
    assert(ids.length>0&&ids.every(i=>rigid(Enamel,i)))
    for(const mesh of [Leather,Linen]){
      const {skinIndex:j}=mesh.geometry.attributes
      let count=0
      for(let i=0;i<j.count;i++)if([0,1,2,3].some(k=>[joint,forearm].includes(j.getComponent(i,k)))){
        assert(rigid(mesh,i),side+' cuff')
        count++
      }
      assert(count>0,side+' missing cuff')
    }
    let gap=Infinity
    for(let i=0;i<ix.length;i+=3){
      const f=ix.subarray(i,i+3)
      if(!f.every(k=>rigid(Leather,k)))continue
      const tri=new Triangle(...Array.from(f,k=>band[k]))
      for(const k of ids)gap=Math.min(gap,tri.closestPointToPoint(gem[k],vec()).distanceTo(gem[k]))
    }
    assert(gap<.00025,side+' enamel must sit on the cuff')
    const axis=bind[hand].clone().sub(bind[elbow]).normalize()
    for(const angle of [-Math.PI/4,Math.PI/4]){
      reset()
      bones[hand].rotateOnAxis(axis,angle)
      scene.updateMatrixWorld(true)
      const q=points(Enamel)
      for(const k of ids){
        const expected=gem[k].clone().sub(bind[hand]).applyAxisAngle(axis,angle).add(bind[hand])
        assert(q[k].distanceTo(expected)<1e-6,side+' enamel must move rigidly with hand')
      }
    }
  }
  console.log('Yinling',tier,'lateral',lateral,'forward',forward,'of',total)
  assert.equal(total,tier==='lite'?734:1456)
  assert(lateral/total<.02&&forward/total<.04,'excessive shoulder stretch')
}
for(const id of ['yinling','tsubaki','sakuya']){
  const lite=await read(id,'lite'),full=await read(id,'full')
  assert.deepEqual(full.signature,lite.signature,id+' joint names, parents and inverse binds')
  if(id==='yinling'){yinling(lite,'lite');yinling(full,'full')}
  else{
    const lengths=legs(lite,id)
    assert.deepEqual(legs(full,id),lengths)
    console.log(id,'left/right (mm)',...lengths.map(n=>n.toFixed(2)),'difference',(lengths[1]-lengths[0]).toFixed(2))
  }
}
