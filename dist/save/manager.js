import {wantsEnglish,campaignQuery} from '../language.js'
import {saveSlot,hasSave,hasLegacySave,eraseSave,retiredSlots,eraseConfirmedRetired} from '../save-slots.js'

const $=id=>document.getElementById(id)
const caption=(id,s)=>$(id).textContent=s
const plainClick=e=>e.button===0&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey
function manageSave(panel,params,backToTitle,afterErase){
  const mode=params.get('mode')==='challenge'?'challenge':'all-cards',cn=!wantsEnglish(params)
  const txt=(en,zh)=>cn?zh:en
  const modeName=mode=>mode==='challenge'?txt('Challenge','闯关档'):txt('All Cards','全卡档')
  panel.innerHTML=`<div>
    <div class="zone"><img width="38" height="38" alt="">Outer Wall<i></i><span lang="zh">外墙</span></div>
    <h2 id="saveTitle">本机存档</h2>
    <p id="saveStatus" role="status"></p>
    <div class="buttons">
      <a id="keepSave">返回标题</a>
      <button id="eraseSave" class="primary" hidden>永久删除存档</button>
    </div>
  </div>`
  panel.querySelector('img').src=new URL('../moon.svg',import.meta.url)
  const remove=$('eraseSave'),back=$('keepSave')
  panel.lang=document.documentElement.lang=cn?'zh-CN':'en'
  document.title=txt('Manage save','管理存档')+' · '+modeName(mode)+' · Eclipse Saga'
  const q=campaignQuery(mode,params)
  const returnURL=new URL('../',import.meta.url)
  returnURL.search=q
  back.href=returnURL.href
  if(backToTitle)back.onclick=e=>{if(plainClick(e)){e.preventDefault();backToTitle()}}
  remove.textContent=txt('Delete this save permanently','永久删除此档')
  panel.hidden=false
  function show(title,detail,canDelete=false){
    caption('saveTitle',modeName(mode)+' · '+title)
    caption('saveStatus',detail)
    back.textContent=canDelete?txt('Cancel','取消'):txt('Back to title','返回标题')
    remove.hidden=!canDelete
    back.focus()
  }
  function refresh(deleted=false){
    try{
      if(!hasSave(localStorage,mode)){
        if(hasLegacySave(localStorage,mode)){
          show(deleted?txt('Save deleted','存档已删除'):txt('Incompatible save','存档不兼容'),
            txt('Old saves have not been deleted here. Return to the title to check for incompatible retired saves before entering the game.','此处没有删除旧档。请返回标题页，进入游戏前检查不兼容的已停用存档。'))
          return true
        }
        show(deleted?txt('Save deleted','存档已删除'):txt('No save on this browser','此浏览器没有存档'),
          deleted?txt('Progress and backup for this mode are gone. The other mode is unchanged.','此模式的进度和备份已清除，另一模式不受影响。'):txt('If you played on another browser or device, open the game there.','如果你在其他浏览器或设备上玩过，请在那里打开本页。'))
        return
      }
      show(txt('Delete this local save?','删除本机存档？'),
        txt('This permanently deletes levels, gear, decks, exploration, checkpoints and backups for this mode only. Other devices are unaffected.','将永久删除此浏览器内此模式的等级、装备、牌组、探索进度、归返点和备份，无法恢复。另一模式及其他设备不受影响。'),true)
    }catch{show(txt('Cannot read saves','无法读取存档'),txt('Allow local storage for this site and try again.','请允许此站点访问本地存储后重试。'))}
  }
  remove.onclick=()=>{
    try{eraseSave(localStorage,mode)}
    catch{show(txt('Deletion failed','未能完成删除'),txt('Reopen this page to check the save.','请重新打开本页检查存档。'));return}
    const legacy=refresh(true)
    afterErase?.(!!legacy)
  }
  const onShow=()=>refresh()
  const key=saveSlot(mode)
  const onStorage=e=>{if(e.key===key||e.key===key+'.backup'||e.key===null)refresh()}
  addEventListener('pageshow',onShow)
  addEventListener('storage',onStorage)
  refresh()
  return ()=>{removeEventListener('pageshow',onShow);removeEventListener('storage',onStorage)}
}

if(document.body.dataset.page==='save')manageSave($('saveManager'),new URLSearchParams(location.search))

// A cross-document link exits fullscreen and releases document-scoped orientation
// on phones. Keep the native landscape session; the real link still works on its
// own, and reloading ?save=manage resolves to the standalone manager as before.
export function bindTitleSave(link,prefs,dialog,afterErase){
  const gate=$('phoneRotation')
  let stop,oldTitle
  const open=params=>{
    if(dialog.open||gate.open)return
    oldTitle=document.title
    prefs.close()
    dialog.showModal()
    stop=manageSave(dialog.firstElementChild,params,()=>history.back(),afterErase)
  }
  link.addEventListener('click',e=>{
    if(!plainClick(e))return
    const params=new URL(link.href).searchParams,returnURL=new URL(location.href)
    // Keep the active route in Back/Forward, including a temporary shared-link language.
    if(params.has('lang'))returnURL.searchParams.set('lang',params.get('lang'))
    else returnURL.searchParams.delete('lang')
    try{
      if(returnURL.href!==location.href)history.replaceState(history.state,'',returnURL)
      returnURL.searchParams.set('save','manage')
      history.pushState({eclipseTitleSave:true},'',returnURL)
    }catch{return} // Keep the canonical link if this embed cannot update history.
    e.preventDefault()
    open(params)
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();history.back()})
  const sync=()=>{
    if(history.state?.eclipseTitleSave){open(new URLSearchParams(location.search));return}
    if(!dialog.open)return
    stop();dialog.close();document.title=oldTitle
    $('configBtn').focus({preventScroll:true})
  }
  addEventListener('popstate',sync)
  // A browser Forward while upright must not show Delete above the rotate prompt.
  gate.addEventListener('close',sync)
}

/** Campaign-entry gate. Run only on a player's normal attempt to enter; browsing
 * the title, settings, save-manager and tours does not authorize removal.
 */
export function bindRetiredSaveGate(dialog,txt,getStorage,onCancel){
  const title=$('retiredSaveTitle'),detail=$('retiredSaveDetail'),list=$('retiredSaveList')
  const cancel=$('cancelRetiredSave'),retry=$('retryRetiredSave'),remove=$('eraseRetiredSave')
  let pending=null,confirmed=[]
  const label=key=>{
    const group=key.startsWith('workshop-ruins-preview-v2:')?txt('Workshop preview 2','工坊灰盒第二版'):
      key.startsWith('workshop-ruins-preview:')?txt('Workshop preview 1','工坊灰盒初版'):txt('v7 campaign','正式 v7')
    const mode=key.includes('.challenge')?txt('Challenge','闯关档'):txt('All Cards','全卡档')
    return group+' · '+mode
  }
  function focusCancel(){
    if(!dialog.open)dialog.showModal()
    cancel.focus({preventScroll:true})
  }
  function refreshLabels(){
    dialog.lang=document.documentElement.lang
    title.textContent=txt('Old saves must be deleted','必须删除不兼容的旧档')
    cancel.textContent=txt('Cancel','取消')
    list.setAttribute('aria-label',txt('Old entries to delete','待删除的旧档'))
    retry.textContent=txt('Check again','重新检查')
    remove.textContent=txt('Permanently delete old saves','永久删除旧档')
  }
  function show(keys,changed=false){
    confirmed=keys
    refreshLabels()
    detail.textContent=(changed?txt('The list has changed. Please confirm again. ','检测到旧档清单变化，请重新确认。 '):'')+
      txt(keys.length+' incompatible entries (saves and backups) must be removed to enter this version. Deletion cannot be undone. Current v8 saves, their backups and settings are not erased. Cancel to stay at the title.',
      '进入本版本必须清除 '+keys.length+' 项不兼容的旧档（主档及备份）。删除后无法恢复；不会删除现行 v8 存档、备份或设置。取消则留在标题页。')
    const groups=new Map()
    for(const key of keys){
      const name=label(key),kind=key.endsWith('.backup')?txt('backup','备份'):txt('save','主档')
      if(!groups.has(name))groups.set(name,[])
      groups.get(name).push(kind)
    }
    list.replaceChildren(...Array.from(groups,([name,kinds])=>{
      const li=document.createElement('li')
      li.textContent=name+' · '+kinds.join(txt(' / ',' / '))
      return li
    }))
    detail.setAttribute('role','status')
    retry.hidden=true
    list.hidden=false
    remove.hidden=false
    focusCancel()
  }
  function failure(possibleDeletion){
    confirmed=[]
    refreshLabels()
    detail.textContent=possibleDeletion?
      txt('Deletion could not be verified. Some confirmed old entries may already be gone. Your current v8 saves and settings were not targeted. Check again or cancel.','未能确认删除完成。部分已确认的旧档可能已清除；现行 v8 存档和设置不在删除范围内。请重新检查或取消。'):
      txt('Could not check the browser’s local storage. Allow this site to access local storage and check again, or cancel.','无法检查浏览器本地存储。请允许本站访问本地存储后重新检查，或取消。')
    detail.setAttribute('role','alert')
    list.replaceChildren()
    list.hidden=remove.hidden=true
    retry.hidden=false
    focusCancel()
  }
  function finish(){
    const resume=pending
    pending=null;confirmed=[]
    dialog.close()
    resume?.()
  }
  cancel.onclick=()=>{
    pending=null;confirmed=[];dialog.close();onCancel?.()
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();cancel.click()})
  dialog.addEventListener('close',()=>{
    if(!dialog.open){pending=null;confirmed=[]}
  })
  retry.onclick=()=>{
    let keys
    try{keys=retiredSlots(getStorage())}catch{return failure(false)}
    if(!keys.length)return finish()
    show(keys)
  }
  remove.onclick=()=>{
    if(!pending||!confirmed.length)return
    let result
    try{result=eraseConfirmedRetired(getStorage(),confirmed)}
    catch{return failure(true)}
    if(result.changed){
      if(!result.remaining.length)return finish()
      return show(result.remaining,true)
    }
    finish()
  }
  return {
    get needed(){try{return retiredSlots(getStorage()).length!==0}catch{return true}},
    allow(resume){
      if(dialog.open)return false
      let keys
      try{keys=retiredSlots(getStorage())}catch{pending=resume;failure(false);return false}
      if(!keys.length)return true
      pending=resume;show(keys)
      return false
    }
  }
}
