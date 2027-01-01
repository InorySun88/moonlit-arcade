// Only the ordinary field-post mesh may use this radius. The two imported poses
// are certified offline for every vertex, interpolation and morph (see check).
// An art update, an old cached rig, or an unavailable digest leaves native behavior alone.
const proof={lite:'56d1319a00949d4f378b47d0583ec6cdc4d6d0e118e21fa3630c5c2b2f658fd7',full:'0091bcc33078198c2064f4fe258e17428af9c32fb9c01fee3982f0bcf1e99eee'}
const identity=o=>!o.position.lengthSq()&&!o.quaternion.x&&!o.quaternion.y&&!o.quaternion.z&&o.quaternion.w===1&&o.scale.x===1&&o.scale.y===1&&o.scale.z===1
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const digest=data=>crypto.subtle.digest('SHA-256',data).then(hex)

// The resident already has these arrays. Never fetch, clone the scene, touch its
// loader, or wait to show the actor. Hash only the data on which the spatial proof
// depends, once, if the player actually reaches the distant walk. Process each
// view separately so a verification never needs a second whole-model buffer.
export function stationFrusta(model){
  // Save only local default transforms and expression weights before the mixer moves.
  // Do not walk mesh attributes, skeleton IDs or clip data near the station.
  try{
    const cast=model?.userData?.cast
    if(cast?.id!=='juzo'||!Object.hasOwn(proof,cast.tier)||!globalThis.crypto?.subtle)return
    const snapshot=[];model.traverse(o=>snapshot.push(o))
    let poses=new Float64Array(snapshot.length*10)
    const morphs=snapshot.map(o=>o.morphTargetInfluences?.slice())
    for(let i=0;i<snapshot.length;i++){
      const o=snapshot[i],j=i*10
      o.position.toArray(poses,j);o.quaternion.toArray(poses,j+3);o.scale.toArray(poses,j+7)
    }
    let controller,retired=false
    function demand(){
      if(controller===undefined){
        try{if(!retired)controller=prepare(model,snapshot,poses,morphs)||null}catch{controller=null}
        finally{snapshot.length=morphs.length=0;poses=null}
      }
      return controller
    }
    return {enter:()=>demand()?.enter(),verify:()=>demand()?.verify(),retire(){retired=true;controller?.retire();controller=null;snapshot.length=morphs.length=0;poses=null}}
  }catch{return} // a future or legacy rig must never break mounting
}
function prepare(model,snapshot,poses,morphs){
  const cast=model?.userData?.cast
  if(cast?.id!=='juzo'||!Object.hasOwn(proof,cast.tier)||!globalThis.crypto?.subtle)return
  const nodes=[],leaves=[],arrays=[],ids=new Map(),signature=[],skins=new Set()
  model.traverse(o=>nodes.push(o))
  if(!identity(model)||nodes.length!==snapshot.length||nodes.some((o,i)=>o!==snapshot[i]))return
  const ref=a=>{
    if(!ids.has(a)){ids.set(a,arrays.length);arrays.push(a)}
    return [ids.get(a),a.constructor.name,a.length]
  }
  const attr=a=>{
    const inter=a.isInterleavedBufferAttribute
    return [a.itemSize,a.count,!!a.normalized,inter?a.data.stride:0,inter?a.offset:0,ref(inter?a.data.array:a.array)]
  }
  for(let i=0;i<nodes.length;i++){
    const o=nodes[i],j=i*10
    signature.push([o.name,nodes.indexOf(o.parent),Array.from(poses.subarray(j,j+3)),Array.from(poses.subarray(j+3,j+7)),Array.from(poses.subarray(j+7,j+10))])
    if(!o.isMesh)continue
    if(o.frustumCulled||!o.geometry?.attributes?.position||o.isInstancedMesh)return
    leaves.push(o)
    const g=o.geometry
    if(!o.isSkinnedMesh){if(g.morphAttributes.position?.length)return;signature.push(attr(g.attributes.position));continue} // static geometry uses Three's original sphere
    if(o.parent!==model||!identity(o)||!g.attributes.skinWeight||!g.attributes.skinIndex||o.morphTargetInfluences?.length!==morphs[i]?.length)return
    const sk=o.skeleton
    if(!skins.has(sk)){
      skins.add(sk)
      signature.push(sk.bones.map((bone,i)=>[nodes.indexOf(bone),sk.boneInverses[i].toArray()]))
    }
    signature.push([o.bindMode,o.bindMatrix.toArray(),[...skins].indexOf(sk),!!g.morphTargetsRelative,
      attr(g.attributes.position),attr(g.attributes.skinWeight),attr(g.attributes.skinIndex),
      (g.morphAttributes.position||[]).map(attr),morphs[i]||[]])
  }
  if(leaves.length!==29||leaves.filter(o=>o.isSkinnedMesh).length!==20)return
  for(const name of ['Carry','Unarmed']){
    const clip=model.animations.find(c=>c.name===name)
    if(!clip)return
    signature.push([name,clip.duration,clip.tracks.map(t=>[t.name,t.getInterpolation(),ref(t.times),ref(t.values)])])
  }
  const tier=cast.tier
  let pending,valid=false,retired=false,pairs=null
  async function verify(){
    try{
      const hashes=[]
      for(const a of arrays){if(retired)return;hashes.push(await digest(a))}
      const key=await digest(new TextEncoder().encode(JSON.stringify([signature,hashes])))
      if(!retired)valid=key===proof[tier]
      return key
    }catch{return}
    finally{arrays.length=signature.length=0;ids.clear();skins.clear()}
  }
  function restore(){
    for(const [o,old] of pairs){o.frustumCulled=false;if(old)o.boundingSphere=old}
  }
  function enter(){
    if(!valid){if(!retired)pending??=verify();return}
    if(!pairs){
      // Three first materializes the actor's real skinned spheres in its own render.
      // Don't manufacture their centers before that happens: they also sort transparency.
      if(leaves.some(o=>o.isSkinnedMesh&&!o.boundingSphere))return
      pairs=leaves.map(o=>{
        const old=o.isSkinnedMesh?o.boundingSphere:null,far=old?.clone()
        if(far)far.radius=Math.max(old.radius,8+far.center.length())
        return [o,old,far]
      })
    }
    for(const [o,,far] of pairs){if(far)o.boundingSphere=far;o.frustumCulled=true}
    return restore
  }
  return {enter,verify:()=>pending??=verify(),retire(){retired=true;valid=false}}
}
