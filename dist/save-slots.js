export const slot='eclipse.moonlit.rpg.v3'
export const saveSlot=mode=>mode==='challenge'?slot+'.challenge':slot
export const hasSave=(storage,mode)=>{
  const key=saveSlot(mode)
  return storage.getItem(key)!=null||storage.getItem(key+'.backup')!=null
}
export function eraseSave(storage,mode){
  const key=saveSlot(mode)
  storage.removeItem(key+'.backup')
  storage.removeItem(key)
  if(hasSave(storage,mode))throw Error('存档仍在')
}
