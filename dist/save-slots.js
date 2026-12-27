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
