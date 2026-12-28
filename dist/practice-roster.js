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
    if(!cache.has(id)){
      const guest=Object.hasOwn(newGuests,id)?castGuest(yinling(),id):null
      const entry=guest||{ready:Promise.resolve().then(async()=>{
        if(id==='akari'){
          const avatar=yinling()
          return {id,avatar,actor:await loadAkari(avatar)}
        }
        const avatar=await loadTsubaki()
        return {id,avatar,actor:{...avatar.guest,freeOnly:true}}
      })}
      entry.ready=entry.ready.catch(e=>{if(cache.get(id)===entry)cache.delete(id);throw e})
      cache.set(id,entry)
    }
    const entry=cache.get(id)
    if(id!=='akari')return entry.ready
    // Cache the combat rig, but wait for a fresh skin after each real exit.
    // A cancelled choice can finish loading the rig without starting a GLB.
    const preview=entry.preview??={}
    entry.discard=()=>{entry.preview=null;preview.actor?.cancelPreview?.()}
    return entry.ready.then(async fighter=>{
      if(entry.preview!==preview)throw Error('Akari selection cancelled')
      preview.actor=fighter.actor
      if(fighter.actor.prepare&&!await fighter.actor.prepare()){
        if(entry.preview===preview)entry.discard()
        throw Error('Guest model unavailable: akari')
      }
      return fighter
    })
  }
  function discard(id){if(cache.get(id)?.discard?.())cache.delete(id)}
  return {resident,load,discard}
}

// A late asset response must not replace a more recent choice or a closed session.
export function latestChoice(load,discard){
  let ticket=0,pending=null
  return {cancel(){ticket++;if(pending!==null)discard?.(pending);pending=null},async select(id,commit,fail){
    const mine=++ticket
    if(pending!==null&&pending!==id)discard?.(pending)
    pending=id
    try{const selected=await load(id);if(ticket===mine&&commit(selected)===false)discard?.(id)}
    catch(e){if(ticket===mine)fail(e)}
    finally{if(ticket===mine)pending=null}
  }}
}
