// Coarse pointers and narrow windows also occur on tablets and desktop computers.
// Require a handset signal, not window dimensions, before installing any input guards.
export const phoneRotation=document.getElementById('phoneRotation')
const ua=navigator.userAgent
export const phone=!/iPad|Tablet/i.test(ua)&&(/\b(iPhone|iPod|Windows Phone)\b/i.test(ua)||
  (/\bAndroid\b/i.test(ua)?/\bMobile\b/i.test(ua):
   !/Macintosh|Windows NT|X11|CrOS/i.test(ua)&&navigator.userAgentData?.mobile===true))
if(phone){
  const box=phoneRotation,portrait=matchMedia('(orientation: portrait)')
  const button=document.getElementById('rotatePhone'),status=document.getElementById('rotationStatus')
  const pressed=new Map(),keys=new Set(),interrupted=new Set()
  let freshTap=true
  const english=()=>document.body.classList.contains('ready')?document.documentElement.lang==='en':
    new URLSearchParams(location.search).get('lang')==='en'
  function upright(){
    // An on-screen keyboard can make the viewport wider than tall while the
    // handset itself is still upright. Never rely on screen.width alone: some
    // older engines keep reporting portrait screen dimensions in landscape.
    const shortSide=Math.min(screen.width,screen.height)
    const physical=screen.orientation?.type?.startsWith('portrait')??
      (typeof window.orientation==='number'&&window.orientation%180===0)
    return portrait.matches||physical&&shortSide>0&&innerWidth<=shortSide
  }
  function sync(){
    const block=upright()
    if(box.open===block)return
    freshTap=false
    for(const key of keys)interrupted.add(key)
    if(block){
      // Cancel ongoing joystick, look/pinch and card captures, including pending
      // capture on a parent of the original target. Do not replay a held gesture.
      for(const [id,path] of pressed)for(const node of path){
        if(node.hasPointerCapture?.(id))node.releasePointerCapture(id)
      }
      pressed.clear()
      const en=english()
      box.lang=en?'en':'zh-CN'
      document.getElementById('rotationTitle').textContent=en?'Rotate to landscape':'请横屏游玩'
      document.getElementById('rotationHelp').textContent=en?
        'Turn your phone sideways to continue. Already sideways? Check auto-rotate, or widen the game window if you are in split screen.':
        '请横放手机继续。若已经横放，请检查系统自动旋转；如在分屏或窄窗口中，请将游戏窗口横向展开。'
      button.textContent=en?'Try landscape mode':'尝试切换横屏'
      button.hidden=typeof screen.orientation?.lock!=='function'
      status.textContent=''
      box.showModal()
    }else box.close() // Native focus restoration also preserves an underlying modal.
    box.dispatchEvent(new Event('rotationchange'))
  }
  const capture={capture:true,passive:true}
  window.addEventListener('pointerdown',e=>{
    if(!box.open){freshTap=true;pressed.set(e.pointerId,e.composedPath())}
  },capture)
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>pressed.delete(e.pointerId),capture)
  window.addEventListener('click',e=>{
    if((box.open||!freshTap&&e.detail>0)&&!box.contains(e.target)){
      e.preventDefault();e.stopImmediatePropagation()
    }
  },true)
  // Stop game shortcuts through the modal and quarantine any press that spans
  // a rotation. Repeats and Space's keyup must not activate restored focus.
  window.addEventListener('keydown',e=>{
    const key=e.code||e.key
    if(!e.repeat&&!keys.has(key))interrupted.delete(key)
    keys.add(key)
    const block=interrupted.has(key)
    if(box.open||block){
      if(block||e.repeat)e.preventDefault()
      e.stopImmediatePropagation()
    }
  },true)
  window.addEventListener('keyup',e=>{
    const key=e.code||e.key
    keys.delete(key)
    const block=interrupted.delete(key)
    if(box.open||block){
      if(block)e.preventDefault()
      e.stopImmediatePropagation()
    }
  },true)
  // A keyup can be lost outside the window; a new non-repeat press can recover.
  window.addEventListener('blur',()=>{
    for(const key of keys)interrupted.add(key)
    keys.clear()
  })
  box.addEventListener('cancel',e=>e.preventDefault())
  button.onclick=async()=>{
    button.disabled=true
    try{await screen.orientation.lock('landscape')}
    catch{
      if(box.open){
        button.hidden=true
        status.textContent=english()?'This browser requires you to rotate the phone manually.':'当前浏览器不支持自动切换，请手动旋转手机。'
      }
    }finally{button.disabled=false}
  }
  portrait.addEventListener('change',sync)
  screen.orientation?.addEventListener?.('change',sync)
  window.addEventListener('orientationchange',sync)
  window.addEventListener('resize',sync)
  window.addEventListener('pageshow',sync)
  sync()
}
