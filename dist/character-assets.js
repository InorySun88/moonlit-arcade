// Paired, approved exports only. Assets ship inside dist; the game never needs design/ or GitHub.
export const characterAssets={
  fujino:'Fujino', yae:'Yae', sosuke:'Sosuke', yayoi:'Yayoi', akari:'Akari', tsubaki:'Tsubaki',
  sakuya:'Sakuya', v7:'V7',
  makoto:'Makoto', juzo:'Juzo',
  makoto_duel:'MakotoDuel',
  raid_vesperlich:'Vesperlich', raid_rimepyre:'Rimepyre',
  raid_tidemaw:'Tidemaw',
  raid_bellwarden:'Bellwarden',
  moonbreaker:'Moonbreaker', lord_1:'Rider', lord_2:'Bishop', lord_3:'Ziwei', lord_4:'Huansha', lord_5:'Hailongji',
  lord_6:'Qiangwei', lord_7:'Jinri', lord_8:'Chifei',
  court_ember:'Ember', court_thread:'Thread', court_tide:'Tide', court_frost:'Frost'
}
// Standalone portrait tours have authored facial clips, but no playable fallback rig.
export const standingGuests={
  fujino:{english:'Fujino',name:'藤乃',clips:['Lion Oath','Salute','Walk','Run','Draw','Guard','Cleave','Sweep','Rise','Recover','Oathbreaker']},
  sakuya:{english:'Sakuya',name:'雨宫朔夜',clips:['Idle','Expressions','Walk','Run','katana_basic',
    'katana_combo','katana_leap','katana_lotus_spark','katana_mirror_split','ThousandLeaves']},
  v7:{english:'Ritsu',name:'月城律',firstExpression:2,clips:['Tender','Severe','Mock','Disdain','Fury','Laugh','Shock','Grief']},
  makoto:{english:'Makoto',name:'月城真',firstExpression:5,clips:['E01','E02','E03','E04','E05','E06','E07','E08']}
}
export const tierFor=value=>String(value)==='2'?'full':'lite'
export function modelFile(id,tier){
  if(!Object.hasOwn(characterAssets,id)||!['lite','full'].includes(tier))throw Error('Unknown model: '+id+'/'+tier)
  const stem=characterAssets[id]
  return stem+(tier==='lite'?(id==='yae'?'-Web':'-Field'):'')+'.glb'
}
// The host sends .glb uncompressed. The two models met first in the outer wall also ship as
// lossless gzip, about 40% smaller. Browsers without DecompressionStream keep the .glb.
export const packedLite=['fujino','court_ember']
// The plain file behind a packed lite model. The packed full exports have none.
export const plainCopy=(id,tier)=>tier==='lite'&&packedLite.includes(id)?modelFile(id,tier):null
export function shippedFiles(id,tier){
  const file=modelFile(id,tier)
  if(tier==='lite'&&packedLite.includes(id)&&typeof DecompressionStream!=='undefined')return [file+'.gz.1',file+'.gz.2']
  // Some full exports exceed the static host's 25 MiB limit. Stream their lossless
  // gzip as two opaque, immutable parts, without requiring a special Content-Encoding.
  return tier==='full'&&['tsubaki','yae','lord_6','v7'].includes(id)?[file+'.gz.1',file+'.gz.2']:[file]
}

// The optional field copies must be usable models, not merely decodable GLBs.
// Own each parser's images until the asset passes its graph/clip checks. A parser
// may reject while other image decodes are still in flight; close those late
// bitmaps too. Never close images from another parser or the mounted raw retry.
export async function loadFieldModel(GLTFLoader,load,requiredClips,requiredBones=[],signal){
  const loader=new GLTFLoader(),images=new Set(),closed=new WeakSet()
  let asset,failed=false,textureFailed=false
  const close=image=>{
    if(typeof image?.close==='function'&&!closed.has(image)){closed.add(image);image.close()}
  }
  const reject=()=>{
    failed=true
    for(const image of images)close(image)
    images.clear()
  }
  const active=()=>{if(signal?.aborted)throw signal.reason}
  loader.register(parser=>{
    const decoder=parser.textureLoader,load=decoder.load
    decoder.load=function(url,onLoad,onProgress,onError){
      return load.call(this,url,result=>{
        const image=result?.isTexture?result.image:result
        if(typeof image?.close==='function'){
          if(failed)close(image);else images.add(image)
        }
        onLoad(result)
      },onProgress,error=>{
        // GLTFLoader can swallow a texture decode error and complete the graph
        // with a missing map. A partial field model must use the plain copy.
        textureFailed=true
        // Embedded blob URLs are otherwise only revoked on successful decoding.
        if(typeof url==='string'&&url.startsWith('blob:'))URL.revokeObjectURL(url)
        onError?.(error)
      })
    }
    return {name:'FieldModelLifetime'}
  })
  signal?.addEventListener('abort',reject,{once:true})
  try{
    active()
    asset=await load(loader)
    active()
    if(textureFailed)throw Error('Unable to decode a field model texture')
    const clips=new Set(asset.animations?.filter(a=>a.tracks?.length&&a.duration>0).map(a=>a.name))
    if(!asset.scene?.isObject3D||requiredClips.some(name=>!clips.has(name)))throw Error('No usable scene/animations in field model')
    const bones=new Set()
    let skins=0
    asset.scene.traverse(o=>{
      if(o.isBone)bones.add(o.userData.name||o.name)
      if(o.isSkinnedMesh){
        const a=o.geometry?.attributes
        if(!a?.position?.count||!a.skinIndex||!a.skinWeight||!o.skeleton?.bones.length)throw Error('Invalid skin in field model')
        skins++
      }
    })
    if(!skins||requiredBones.some(name=>!bones.has(name)))throw Error('No usable rig in field model')
    return asset
  }catch(error){
    reject()
    // An invalid or cancelled completed graph never reaches a renderer.
    // Dispose its resources without closing the same image twice.
    const resources=new Set()
    asset?.scene?.traverse?.(o=>{
      if(o.geometry)resources.add(o.geometry)
      if(o.skeleton)resources.add(o.skeleton)
      for(const mat of [].concat(o.material||[])){
        resources.add(mat)
        for(const tex of Object.values(mat))if(tex?.isTexture){resources.add(tex);close(tex.image)}
      }
    })
    for(const resource of resources)resource.dispose()
    throw error
  }finally{
    signal?.removeEventListener('abort',reject)
    images.clear()
  }
}
