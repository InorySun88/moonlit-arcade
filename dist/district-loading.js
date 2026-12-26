// Reuse the game's real loading panel. The old scene, active modal and save
// remain intact while the requested module is in flight. Native ESM may finish
// after cancellation, but the abandoned request must never move the player.
export function districtLoading(loading,txt){
  const host=document.createElement('dialog'),progress=loading.querySelector('progress'),
    label=loading.querySelector('p'),retry=loading.querySelector('button'),cancel=document.createElement('button')
  host.className='district-loading'
  host.setAttribute('aria-labelledby',label.id)
  const marker=document.createComment('original loading panel')
  loading.before(marker);document.body.append(host)
  let active=null
  function close(){
    if(!active)return
    const {cancelled}=active
    active=null
    host.close()
    marker.after(loading);cancel.remove()
    progress.value=100;progress.hidden=false
    retry.hidden=true;retry.onclick=null
    loading.classList.add('settled')
    cancelled?.()
  }
  cancel.onclick=close
  host.oncancel=e=>{e.preventDefault();close()}
  addEventListener('pagehide',close)
  function wait(promise,resume,labelText,cancelled){
    if(active)return
    const token=active={cancelled}
    host.append(loading);loading.append(cancel)
    label.textContent=labelText||txt('Loading area…','正在读取区域…')
    cancel.textContent=txt('Cancel','取消')
    progress.hidden=false;progress.removeAttribute('value')
    retry.hidden=true
    host.showModal();cancel.focus({preventScroll:true})
    promise.then(value=>{
      if(active!==token)return
      token.cancelled=null;close();resume(value)
    },()=>{
      if(active!==token)return
      label.textContent=labelText?txt('Could not load the demo.','演示加载失败，请重试。'):txt('Could not load this area. Your current location is unchanged.','区域读取失败，你仍在原地。')
      progress.hidden=true;retry.hidden=false;retry.textContent=txt('Reload','重新加载')
      // Browsers may remember a failed module and its dependencies until reload.
      retry.onclick=()=>location.reload()
    })
  }
  return {wait,close,get active(){return !!active}}
}
