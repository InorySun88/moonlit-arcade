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
async function decode(map){
  const image=map?.image
  if(!image?.src||map.onUpdate)return
  let uploaded=false
  map.onUpdate=()=>{uploaded=true}
  let bitmap
  try{
    // The loader already holds this file. Never download it a second time.
    const file=await fetch(image.src,{mode:'same-origin',cache:'only-if-cached'})
    // Match TextureLoader's upload state: flipped rows, straight alpha, raw colour.
    if(file.ok)bitmap=await createImageBitmap(await file.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  }catch{} // The <img> still works; it only decodes later.
  map.onUpdate=null
  if(!bitmap)return
  // An actor got here first, or the sheet was replaced meanwhile.
  if(uploaded||map.image!==image)return bitmap.close()
  map.image=bitmap
  map.onUpdate=()=>{
    // Pixels live on the GPU now. Keep the compact <img> for any later upload.
    map.onUpdate=null
    map.image=image
    bitmap.close()
  }
}
// One at a time, so a phone never decodes seven sheets at once.
export async function warmFoeSheets(tex){
  if(!decodesAhead())return
  for(const name of sheets)await decode(tex[name])
}
