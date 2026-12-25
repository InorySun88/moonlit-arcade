import {RepeatWrapping} from './vendor/three.js'
// Guards, bosses and battle opponents share these sheets; the arena adds the
// sigil. The first of them would otherwise decode the lot inside one frame.
const sheets=['sigil','pearl','jacquard','faces','anime','muses','brocade']
// Same cut-off as GLTFLoader: older engines ignore or misread the bitmap options.
function decodesAhead(agent=globalThis.navigator?.userAgent||''){
  if(typeof createImageBitmap==='undefined')return false
  const firefox=agent.match(/Firefox\/(\d+)/)
  if(firefox)return +firefox[1]>=98
  return /chrome|android/i.test(agent)||!/safari/i.test(agent)||+agent.match(/Version\/(\d+)/)?.[1]>=17
}
async function decode(image){
  try{
    // The loader already holds this file. Never download it a second time.
    const file=await fetch(image.src,{mode:'same-origin',cache:'only-if-cached'})
    // Match TextureLoader's upload state: flipped rows, straight alpha, raw colour.
    if(file.ok)return await createImageBitmap(await file.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  }catch{} // The <img> still works; it only decodes later.
}
// three never reports a finished upload again until the version changes. So watch
// each sheet from the start: one that is already on the GPU must not get a bitmap.
function watch(map){
  const before=map.onUpdate
  let image,bitmap,settled=false
  function settle(){
    if(settled)return
    settled=true
    map.removeEventListener('dispose',settle)
    if(map.onUpdate===uploaded)map.onUpdate=before
    if(!bitmap)return
    // Keep the compact <img> for any later upload, such as a restored context.
    if(map.image===bitmap)map.image=image
    bitmap.close();bitmap=null
  }
  function uploaded(...args){settle();before?.(...args)}
  map.onUpdate=uploaded
  map.addEventListener('dispose',settle)
  const warm=async()=>{
    if(settled)return
    image=map.image
    const ready=image?.src&&await decode(image)
    // An actor got here first, or the sheet was disposed or replaced meanwhile.
    if(!ready||settled||map.image!==image){
      if(ready)ready.close()
      return settle()
    }
    map.image=bitmap=ready
  }
  warm.waiting=()=>bitmap&&map
  return warm
}
// Call before the first frame, even if the images are still on their way. The
// returned function starts the decoding, once and one sheet at a time, so a phone
// never decodes seven at once. A page that covers the scene can also take each
// decoded sheet from next() and upload it there, one at a time.
const trackers=new WeakMap()
export function trackFoeSheets(tex){
  if(!trackers.has(tex))trackers.set(tex,track(tex))
  return trackers.get(tex)
}
function track(tex){
  if(!decodesAhead())return Object.assign(()=>{},{next(){}})
  const pending=sheets.filter(name=>tex[name]).map(name=>watch(tex[name]))
  let warming
  return Object.assign(()=>warming??=(async()=>{for(const warm of pending)await warm()})(),
    {next(){
      const map=pending.find(warm=>warm.waiting())?.waiting()
      // createFoe tiles these two; doing so after the upload would send them again.
      if(map&&(map===tex.brocade||map===tex.pearl))map.wrapS=map.wrapT=RepeatWrapping
      return map
    }})
}
