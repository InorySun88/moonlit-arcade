// Paired, approved exports only. Assets ship inside dist; the game never needs design/ or GitHub.
export const characterAssets={
  fujino:'Fujino', yae:'Yae', sosuke:'Sosuke', yayoi:'Yayoi', akari:'Akari', tsubaki:'Tsubaki',
  lord_1:'Rider', lord_2:'Bishop', lord_3:'Ziwei', lord_4:'Huansha', lord_5:'Hailongji',
  lord_6:'Qiangwei', lord_7:'Jinri', lord_8:'Chifei',
  court_ember:'Ember', court_thread:'Thread', court_tide:'Tide', court_frost:'Frost'
}
export const tierFor=value=>String(value)==='2'?'full':'lite'
export function modelFile(id,tier){
  if(!Object.hasOwn(characterAssets,id)||!['lite','full'].includes(tier))throw Error('Unknown model: '+id+'/'+tier)
  const stem=characterAssets[id]
  return stem+(tier==='lite'?(id==='yae'?'-Web':'-Field'):'')+'.glb'
}
export function shippedFiles(id,tier){
  const file=modelFile(id,tier)
  // Only three full exports exceed the static host's 25 MiB limit. Stream their lossless
  // gzip as two opaque, immutable parts, without requiring a special Content-Encoding.
  return tier==='full'&&['tsubaki','yae','lord_6'].includes(id)?[file+'.gz.1',file+'.gz.2']:[file]
}
