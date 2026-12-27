const keyFor=(version,mode)=>'eclipse.moonlit.rpg.v'+version+(mode==='challenge'?'.challenge':'')
export const saveSlot=mode=>keyFor(8,mode)
export const slot=saveSlot()
const present=(storage,key)=>storage.getItem(key)!=null||storage.getItem(key+'.backup')!=null
export const hasSave=(storage,mode)=>present(storage,saveSlot(mode))
// Old entries are only a title-screen notice. Never deserialize or repurpose them.
export const hasLegacySave=(storage,mode)=>[7,6,5,4,3,2,1].some(v=>present(storage,keyFor(v,mode)))
export function eraseSave(storage,mode){
  const key=saveSlot(mode)
  storage.removeItem(key+'.backup')
  storage.removeItem(key)
  if(hasSave(storage,mode))throw Error('存档仍在')
}

/** Only the retired v7 campaign and the two actual workshop preview namespaces.
 * Exact allowlist: do not interpret arbitrary prefixes or read old save payloads.
 */
const retiredKeys=Object.freeze(['','workshop-ruins-preview:','workshop-ruins-preview-v2:']
  .flatMap(prefix=>['all-cards','challenge'].flatMap(mode=>{
    const key=prefix+keyFor(7,mode)
    return [key,key+'.backup']
  })))
export function retiredSlots(storage){
  const present=new Set(),length=storage.length
  if(!Number.isSafeInteger(length)||length<0)throw Error('Local storage unavailable')
  for(let i=0;i<length;i++){
    const key=storage.key(i)
    if(typeof key!=='string')throw Error('Storage changed during enumeration')
    present.add(key)
  }
  if(storage.length!==length||present.size!==length)throw Error('Storage changed during enumeration')
  return retiredKeys.filter(key=>present.has(key))
}
/** Consent identifies the exact key names shown in the dialog, not their contents.
 * Another tab changing the list requires renewed consent. Never erase a new entry
 * which wasn't shown. An exception or a silent failure must not permit entry.
 */
export function eraseConfirmedRetired(storage,confirmed){
  const current=retiredSlots(storage)
  if(current.length!==confirmed.length||current.some((key,i)=>key!==confirmed[i]))
    return {changed:true,remaining:current}
  for(const key of current)storage.removeItem(key)
  if(retiredSlots(storage).length)throw Error('Retired saves remain')
  return {changed:false,remaining:[]}
}
