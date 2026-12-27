import {RepeatWrapping} from './vendor/three.js'
// Guards, bosses and battle opponents share these sheets; the arena adds the
// sigil. The first of them would otherwise decode the lot inside one frame.
const sheets=['sigil','pearl','jacquard','faces','anime','muses','brocade']
// The five that the first enemy of a new game wears, the slowest to upload first.
const opening=['brocade','jacquard','muses','anime','pearl']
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
  let image,bitmap,decoding,wanted=false,settled=false
  function release(){
    if(!bitmap)return
    // Keep the compact <img> for any later upload, such as a restored context.
    if(map.image===bitmap)map.image=image
    bitmap.close();bitmap=null
  }
  function settle(){
    if(settled)return
    settled=true
    map.removeEventListener('dispose',settle)
    if(map.onUpdate===uploaded)map.onUpdate=before
    release()
  }
  function uploaded(...args){settle();before?.(...args)}
  map.onUpdate=uploaded
  map.addEventListener('dispose',settle)
  async function load(){
    image=map.image
    const ready=image?.src&&await decode(image)
    decoding=null
    // An actor got here first, or the sheet was disposed or replaced meanwhile.
    if(settled||map.image!==image){
      if(ready)ready.close()
      return settle()
    }
    if(ready&&!wanted)ready.close()
    else if(ready)map.image=bitmap=ready
  }
  return {
    map,settle,
    get waiting(){return !!bitmap},
    get busy(){return !!decoding},
    get settled(){return settled},
    warm(){
      wanted=true
      if(!settled&&!bitmap)return decoding??=load()
    },
    drop(){wanted=false;release()}
  }
}
// Call before the first frame, even if the images are still on their way. The
// returned function starts the decoding, once and one sheet at a time, so a phone
// never decodes seven at once.
const trackers=new WeakMap()
export function trackFoeSheets(tex){
  if(!trackers.has(tex))trackers.set(tex,track(tex))
  return trackers.get(tex)
}
function track(tex){
  if(!decodesAhead())return Object.assign(()=>{},{next(){},drop(){}})
  const pending=sheets.filter(name=>tex[name]).map(name=>watch(tex[name])),tried=new Set()
  const first=opening.map(name=>pending.find(sheet=>sheet.map===tex[name])).filter(Boolean)
  let warming
  const warm=()=>warming??=(async()=>{
    for(const sheet of pending){
      await sheet.warm()
      if(!sheet.waiting)sheet.settle()
    }
  })()
  // The opening takes the first enemy's sheets one by one instead: next() is a decoded map to upload
  // now, true while one is decoding, or undefined at the end. Nothing else decodes meanwhile.
  function next(){
    const ready=pending.find(sheet=>sheet.waiting)?.map
    // createFoe tiles these two; doing so after the upload would send them again.
    if(ready&&(ready===tex.brocade||ready===tex.pearl))ready.wrapS=ready.wrapT=RepeatWrapping
    if(ready||pending.some(sheet=>sheet.busy))return ready||true
    const sheet=first.find(sheet=>!sheet.settled&&!tried.has(sheet))
    if(!sheet)return
    tried.add(sheet);sheet.warm()
    return true
  }
  // The opening is over, covered or hidden: free what it did not upload. The walk keeps its own.
  function drop(){
    if(warming)return
    tried.clear()
    for(const sheet of pending)sheet.drop()
  }
  return Object.assign(warm,{next,drop})
}
