import {newGuests,castGuest} from './cast-guests.js'

// Only characters playable in the shipped game belong here. Load a rig on selection,
// never while rendering the title, the deck editor, or the roster itself.
export const trainees={
  yinling:{name:'银绫',weapon:'我的牌组'},
  akari:{name:'朱里',english:'Akari',weapon:'双刀 · 朝凪与夕凪'},
  tsubaki:{name:'椿',english:'Tsubaki',weapon:'长鞭 · 返棘'},
  ...newGuests
}

export function practiceRoster(yinling,loadAkari=hero=>import('./akari.js').then(m=>m.loadAkari(hero)),
  loadTsubaki=()=>import('./tsubaki.js').then(m=>m.tsubaki())){
  const cache=new Map()
  function resident(){return {id:'yinling',avatar:yinling(),actor:null}}
  function load(id){
    if(id==='yinling')return Promise.resolve(resident())
    if(!Object.hasOwn(trainees,id))return Promise.reject(Error('未知演武角色'))
    if(!cache.has(id))cache.set(id,Promise.resolve().then(async()=>{
      if(id==='akari'){
        const avatar=yinling()
        return {id,avatar,actor:await loadAkari(avatar)}
      }
      if(Object.hasOwn(newGuests,id))return castGuest(yinling(),id)
      const avatar=await loadTsubaki()
      return {id,avatar,actor:{...avatar.guest,freeOnly:true}}
    }).catch(e=>{cache.delete(id);throw e}))
    return cache.get(id)
  }
  return {resident,load}
}

// A late asset response must not replace a more recent choice or a closed session.
export function latestChoice(load){
  let ticket=0
  return {cancel(){ticket++},async select(id,commit,fail){
    const mine=++ticket
    try{const selected=await load(id);if(ticket===mine)commit(selected)}
    catch(e){if(ticket===mine)fail(e)}
  }}
}
