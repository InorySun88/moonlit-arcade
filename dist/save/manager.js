import {saveSlot,hasSave,hasLegacySave,previousSave,eraseSave} from '../save-slots.js'

const $=id=>document.getElementById(id)
const caption=(id,s)=>$(id).textContent=s
const params=new URLSearchParams(location.search)
const mode=params.get('mode')==='challenge'?'challenge':'all-cards'
const cn=params.get('lang')!=='en'
const txt=(en,zh)=>cn?zh:en
const modeName=mode=>mode==='challenge'?txt('Challenge','闯关档'):txt('All Cards','全卡档')
function manageSave(){
  const panel=$('saveManager'),remove=$('eraseSave'),back=$('keepSave')
  panel.lang=document.documentElement.lang=cn?'zh-CN':'en'
  document.title=txt('Manage save','管理存档')+' · '+modeName(mode)+' · Eclipse Saga'
  const q=new URLSearchParams()
  if(mode==='challenge')q.set('mode',mode)
  if(!cn)q.set('lang','en')
  back.href='../'+(q.size?'?'+q:'')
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
        if(previousSave(localStorage,mode)){
          show(txt('Previous journey found','找到旧版进度'),
            txt('Choose Continue on the title screen to copy your journey to the chapel. The original save will stay here.','返回标题页选择「继续冒险」，从沉钟葬堂接续原有进度。旧档原文会保留。'))
          return
        }
        if(hasLegacySave(localStorage,mode)){
          show(deleted?txt('Save deleted','存档已删除'):txt('Incompatible save','存档不兼容'),
            txt('Your old save is unchanged. Return to the title to start a new game.','旧版存档已保留，请返回标题页开始新游戏。'))
          return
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
    refresh(true)
  }
  addEventListener('pageshow',()=>refresh())
  const key=saveSlot(mode)
  addEventListener('storage',e=>{if(e.key===key||e.key===key+'.backup'||e.key===null)refresh()})
  refresh()
}
manageSave()
