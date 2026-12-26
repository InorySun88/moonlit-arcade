// Sculpts enemies away from the page. Runs the same code as the page does and sends back the
// finished arrays without copying them.
import * as T from './vendor/three.js'
import {carveFoe} from './foes.js'
const tex=new Proxy({},{get:(held,name)=>held[name]??=new T.Texture()})
function pack(g,send){
  if(!g)return null
  const attributes=Object.entries(g.attributes).map(([name,a])=>[name,a.array,a.itemSize,a.normalized])
  for(const a of [g.index,...Object.values(g.attributes)])if(a)send.add(a.array.buffer)
  const s=g.boundingSphere
  return {attributes,index:g.index?.array||null,sphere:s&&[...s.center.toArray(),s.radius]}
}
self.onmessage=({data:{id,level,key}})=>{
  let cast=null
  const send=new Set()
  try{
    const {surfaces,shells}=carveFoe(id,tex,level)
    cast={surfaces:surfaces.map(g=>pack(g,send)),shells:shells.map(({geometry,spans,members})=>({
      geometry:pack(geometry,send),members,spans:spans.map(([j,s])=>[j,[...s.center.toArray(),s.radius]])}))}
  }catch(e){console.warn('Enemy '+id+' could not be prepared:',e)}
  self.postMessage({key,cast},[...send])
}
