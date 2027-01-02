// The files of a film, fetched ahead of its cast. They stay here until their loader asks: some browsers keep
// nothing this large in their cache, and a second download would cost the player more than waiting.
const packs=new Map()
export function bring(path,options){
  const {href}=new URL('./art/'+path,import.meta.url)
  let pack=packs.get(href)
  if(!pack){
    packs.set(href,pack={})
    pack.data=fetch(href,options).then(async response=>{
      if(!response.ok)throw Error(path+' '+response.status)
      pack.from={url:{value:response.url},redirected:{value:response.redirected}}
      return response.blob()
    }).finally(()=>{pack.here=true;if(!pack.wanted)packs.delete(href)})
    pack.data.catch(()=>packs.delete(href))
  }
  pack.wanted=true
  return pack.data
}
// After the fight. A download on its way goes on, for the browser's cache and the next fight.
export function forget(){
  for(const [href,pack] of packs){pack.wanted=false;if(pack.here)packs.delete(href)}
}
export function supply(url,options){
  const {href}=new URL(url,import.meta.url),pack=packs.get(href)
  return pack?pack.data.then(data=>{
    options.signal?.throwIfAborted()
    packs.delete(href)
    return Object.defineProperties(new Response(data),pack.from)
  },()=>fetch(url,options)):fetch(url,options)
}
