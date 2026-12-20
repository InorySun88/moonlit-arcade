const keyFor=(version,mode)=>'eclipse.moonlit.rpg.v'+version+(mode==='challenge'?'.challenge':'')
export const saveSlot=mode=>keyFor(4,mode)
export const slot=saveSlot()
const present=(storage,key)=>storage.getItem(key)!=null||storage.getItem(key+'.backup')!=null
export const hasSave=(storage,mode)=>present(storage,saveSlot(mode))
// Only the paired story-10 generation can be copied into a fresh v4 slot.
// Neither the original v3 text nor its backup is ever modified.
export function previousSave(storage,mode){
  if(storage.getItem(saveSlot(mode)+'.retiredV3'))return
  const raw=storage.getItem(keyFor(3,mode))
  if(!raw)return
  let data
  try{data=JSON.parse(raw)}catch{return}
  const s=data?.state
  if(![undefined,1,2].includes(data?.wallRevision)||![undefined,1].includes(data?.avenueRevision))return
  if([s,s?.checkpoint].every(at=>at?.storySaveVersion===10&&Array.isArray(at.items)&&
    (at.campaignMode==='challenge')===(mode==='challenge')&&at.roomExploration?.rooms&&
    [undefined,2,3].includes(at.roomExploration.cellarRevision)))return {data,raw}
}
export const hasLegacySave=(storage,mode)=>[3,2,1].some(v=>present(storage,keyFor(v,mode)))
export function eraseSave(storage,mode){
  const key=saveSlot(mode)
  // Deleting a newer journey must not resurrect its predecessor.
  if(storage.getItem(keyFor(3,mode))!=null)storage.setItem(key+'.retiredV3','1')
  storage.removeItem(key+'.backup')
  storage.removeItem(key)
  if(hasSave(storage,mode))throw Error('存档仍在')
}
