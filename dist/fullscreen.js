// Keep the canvas, controls and dialogs together when entering the top layer.
export function bindFullscreen(txt,release){
  const root=document.documentElement,body=document.body
  const full=document.getElementById('full'),setting=document.getElementById('displayToggle')
  const notice=document.getElementById('screenNotice'),link=notice.querySelector('a')
  const active=()=>document.fullscreenElement||document.webkitFullscreenElement
  const supported=()=>root.requestFullscreen&&document.fullscreenEnabled!==false||
    root.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false
  const standalone=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches
  let timeout,busy=false
  function message(text){
    clearTimeout(timeout)
    notice.firstElementChild.textContent=text
    link.hidden=self===top
    link.textContent=txt('Open in new tab ↗','新窗口打开 ↗')
    notice.hidden=false
    timeout=setTimeout(()=>notice.hidden=true,6800)
  }
  function sync(){
    if(active()){
      body.classList.remove('fitted')
      notice.hidden=true
    }
    const fit=body.classList.contains('fitted'),on=!!active()
    const label=on?txt('Exit full screen','退出全屏'):fit?txt('Exit fitted view','退出适屏'):
      txt('Full screen','全屏')
    const installed=!on&&!fit&&(matchMedia('(display-mode: fullscreen)').matches||standalone()&&!supported())
    for(const b of [full,setting]){
      b.hidden=installed
      b.setAttribute('aria-pressed',String(on||fit))
      b.setAttribute('aria-label',label)
      b.title=label
      b.querySelector('use').setAttribute('href',on||fit?'#shrink':'#expand')
    }
    setting.lastElementChild.textContent=label
  }
  function fallback(){
    if(active())return
    body.classList.add('fitted')
    message(self!==top?txt('Fitted to this window.','已铺满当前窗口。'):
      txt('Full screen blocked. For a borderless view, launch from your Home Screen. Saves may be separate.',
      '已适屏。浏览器限制全屏，可从主屏幕启动。两处存档可能独立。'))
    sync()
  }
  async function toggle(e){
    e?.stopPropagation()
    if(busy)return
    release()
    busy=true
    const exiting=!!active()
    try{
      if(exiting)await (document.fullscreenElement?document.exitFullscreen():document.webkitExitFullscreen())
      else if(body.classList.contains('fitted')){
        body.classList.remove('fitted')
        notice.hidden=true
      }
      else if(!supported())fallback()
      else if(root.requestFullscreen&&document.fullscreenEnabled!==false)await root.requestFullscreen({navigationUI:'hide'})
      else await root.webkitRequestFullscreen()
    }catch{
      if(exiting)message(txt('Use the system control to exit full screen.','请使用系统控件退出全屏。'))
      else fallback()
    }finally{
      busy=false
      sync()
    }
  }
  full.onclick=toggle
  setting.onclick=e=>{setting.closest('dialog').close();toggle(e)}
  for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,sync)
  document.addEventListener('webkitfullscreenerror',fallback)
  window.addEventListener('pageshow',sync)
  return {toggle,sync}
}
