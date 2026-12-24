import {tracks} from './music/tracks.js'

const $=id=>document.getElementById(id)
const stamp=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const modes=['repeatAll','repeatOne','shuffle']
const key='eclipse.moonlit.music.v1'

// Shuffle one full rotation so Back retraces what played and no song repeats early.
export function songOrder(list,current,shuffle){
  if(!shuffle)return list
  const order=list.filter(t=>t!==current)
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  if(list.includes(current))order.unshift(current)
  return order
}

export function bindMusicBox(txt,storage){
  const box=$('musicBox'),audio=$('bgm'),volume=$('musicVolume'),seek=$('musicSeek')
  const filters=$('musicFilters'),list=$('musicList'),status=$('musicStatus')
  const genre=$('musicGenre'),search=$('musicSearch')
  let saved={}
  try{saved=JSON.parse(storage?.getItem(key))||{}}catch{}
  const picks=new Set(tracks.filter(t=>Array.isArray(saved.picks)&&saved.picks.includes(t.id)).map(t=>t.id))
  let song=tracks.find(t=>t.id===saved.id)||tracks[0]
  let mode=modes.includes(saved.mode)?saved.mode:modes[0],filter=0,order,resume=false,gain
  // Mobile browsers can reserve the element volume for hardware controls.
  try{audio.volume=.5}catch{}
  const nativeVolume=audio.volume===.5
  let request,upcoming,failed=false
  const active=()=>!!request||!audio.paused&&!audio.error
  const covers=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries)if(isIntersecting){
      target.src=target.dataset.cover
      covers.unobserve(target)
    }
  },{root:list,rootMargin:'72px'})
  if(Number.isInteger(saved.volume))volume.value=saved.volume
  const albums=[
    tracks,
    tracks.filter(t=>t.id[0]==='C'),
    tracks.filter(t=>t.style[0].endsWith(' metal')),
    tracks.filter(t=>t.id[0]==='B')
  ]
  const styles=new Map(tracks.map(t=>t.style))
  function groups(){
    const query=search.value.trim().toLowerCase()
    const sets=[...albums,tracks.filter(t=>picks.has(t.id))]
    if(!genre.value&&!query)return sets
    return sets.map(set=>set.filter(t=>
      (!genre.value||genre.value===t.style[0])&&
      (!query||[t.id,...t.title,...t.style].join(' ').toLowerCase().includes(query))))
  }
  function queue(){
    order=songOrder(groups()[filter],song,mode==='shuffle')
    audio.loop=mode==='repeatOne'
  }
  function save(){
    try{storage?.setItem(key,JSON.stringify({id:song.id,mode,volume:volume.valueAsNumber,picks:[...picks]}))}catch{}
  }
  function label(el,name,icon){
    el.title=name
    el.setAttribute('aria-label',name)
    if(icon)el.querySelector('use').setAttribute('href','#'+icon)
  }
  function sync(){
    const title=txt('Music Box','音乐盒')
    $('musicTitle').textContent=$('musicBtn').lastElementChild.textContent=$('musicSetting').lastElementChild.textContent=title
    $('musicCredits').textContent=txt('Credits','制作名单')
    label($('musicClose'),txt('Close','关闭'))
    label($('musicPrev'),txt('Previous track','上一首'))
    label($('musicNext'),txt('Next track','下一首'))
    label(seek,txt('Playback position','播放进度'))
    label(volume,txt('Music volume','音乐音量'))
    search.placeholder=txt('Title or ID','搜索曲名或编号')
    label(search,search.placeholder)
    label(genre,txt('Genre','曲风'))
    const selected=genre.value
    genre.replaceChildren(new Option(txt('All genres','全部曲风'),''))
    for(const [en,zh] of styles)genre.add(new Option(txt(en,zh),en))
    genre.value=selected
    covers.disconnect()
    list.replaceChildren()
    filters.replaceChildren()
    level()
  }
  function level(){
    const value=volume.valueAsNumber/100
    if(nativeVolume)audio.volume=value
    else if(gain)gain.gain.value=value
    const mute=audio.muted||value===0
    label($('musicMute'),mute?txt('Unmute','取消静音'):txt('Mute','静音'),mute?'audio-off':'audio-on')
    $('musicLevel').textContent=(mute?0:volume.value)+'%'
  }
  function progress(){
    if(!box.open)return
    const duration=Number.isFinite(audio.duration)?audio.duration:song.duration
    seek.max=duration
    seek.disabled=!audio.readyState
    seek.value=audio.currentTime
    $('musicElapsed').textContent=stamp(audio.currentTime)
    $('musicLength').textContent=stamp(duration)
    seek.setAttribute('aria-valuetext',stamp(audio.currentTime)+' / '+stamp(duration))
  }
  function playback(){
    const playing=active()
    $('musicBtn').classList.toggle('playing',playing)
    box.classList.toggle('playing',playing)
    label($('musicPlay'),playing?txt('Pause','暂停'):txt('Play','播放'),playing?'pauseSong':'playSong')
    if(failed||audio.error)status.textContent=txt('Audio unavailable. Press play to retry.','音频加载失败，点播放重试。')
    else status.textContent=playing&&audio.readyState<3?txt('Loading…','载入中…'):''
  }
  function favorite(button,t){
    const on=picks.has(t.id)
    button.setAttribute('aria-pressed',on)
    label(button,txt('Favorite','收藏')+' · '+txt(...t.title))
  }
  function refresh(scroll=true){
    playback()
    if(!box.open)return
    if(!list.childElementCount){
      filters.innerHTML=[txt('All','全部'),txt('New','新曲'),txt('Metal','金属'),txt('Gems','精选'),txt('Picks','收藏')]
        .map((title,i)=>'<button data-group="'+i+'">'+title+' <span></span></button>').join('')
      list.innerHTML=tracks.map(t=>`
        <div class="song" data-id="${t.id}">
          <button class="selectSong"><img alt="" fetchpriority="low" data-cover="${t.cover}">
            <span><b>${txt(...t.title)}</b><span>${t.id} · ${txt(...t.style)}</span></span>
            <time>${stamp(t.duration)}</time>
          </button>
          <button class="pickSong"><svg><use href="#heart"/></svg></button>
        </div>`).join('')+'<p role="status"></p>'
      for(const img of list.querySelectorAll('img'))covers.observe(img)
    }
    const sets=groups()
    for(const [i,b] of Array.from(filters.children).entries()){
      b.setAttribute('aria-pressed',i===filter)
      b.firstElementChild.textContent=sets[i].length
    }
    const modeName={repeatAll:txt('Repeat list','列表循环'),repeatOne:txt('Repeat one','单曲循环'),shuffle:txt('Shuffle','随机播放')}
    label($('musicMode'),modeName[mode],mode)
    $('musicMode').classList.toggle('selected',mode!=='repeatAll')
    $('musicPrev').disabled=$('musicNext').disabled=!order.length
    $('musicArt').src=song.cover
    $('songTitle').textContent=txt(...song.title)
    $('songAlt').textContent=txt(song.title[1],song.title[0])
    $('songStyle').textContent=song.id+' · '+txt(...song.style)
    favorite($('musicPick'),song)
    const visible=new Set(sets[filter])
    for(const [i,t] of tracks.entries()){
      const row=list.children[i]
      row.hidden=!visible.has(t)
      row.firstElementChild.setAttribute('aria-current',t===song)
      favorite(row.lastElementChild,t)
    }
    list.lastElementChild.hidden=!!order.length
    if(!order.length)list.lastElementChild.textContent=genre.value||search.value.trim()
      ?txt('No matches in this list.','当前列表中没有匹配的曲目。')
      :txt('Tap a heart to add a favorite.','轻点爱心，收藏你喜欢的曲目。')
    progress()
    if(scroll)list.querySelector('.song:not([hidden]) [aria-current=true]')?.scrollIntoView({block:'nearest'})
  }
  function pause(){
    request?.abort()
    request=null
    audio.pause()
    playback()
  }
  async function download(t,job){
    const response=await fetch('./music/'+t.id+'.mp3',{signal:job.signal})
    if(!response.ok)throw Error(response.status)
    return response.blob()
  }
  // Fetch the following song during the last seconds, so it can start without a silent wait.
  function lookAhead(){
    if(audio.loop||audio.paused||!(audio.duration-audio.currentTime<20))return
    const t=following(1)
    if(!t||t===song||upcoming?.song===t)return
    upcoming?.job.abort()
    const job=new AbortController()
    // A failed early fetch resolves empty; play() then makes its usual request.
    upcoming={song:t,job,file:download(t,job).catch(()=>null)}
  }
  async function play(t,reusePending=false){
    if(!nativeVolume){
      if(!gain){
        const ctx=new AudioContext()
        gain=ctx.createGain()
        ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination)
        level()
      }
      if(gain.context.state!=='running')gain.context.resume()
    }
    // A transport click must wake mobile audio even when it can keep the in-flight MP3.
    if(reusePending&&t===song&&request&&!audio.hasAttribute('src')&&!audio.error)return
    if(t!==song||!audio.hasAttribute('src')||audio.error){
      pause()
      if(audio.hasAttribute('src')){
        URL.revokeObjectURL(audio.src)
        audio.removeAttribute('src')
        audio.load()
      }
      song=t
      failed=false
      const ready=upcoming?.song===t?upcoming:null
      if(!ready)upcoming?.job.abort()
      upcoming=null
      const job=request=ready?.job||new AbortController()
      save()
      refresh()
      // The static host ignores byte ranges. Keep just the selected MP3 seekable.
      try{
        const file=ready&&await ready.file||await download(t,job)
        if(job.signal.aborted)return
        request=null
        audio.src=URL.createObjectURL(file)
      }catch{
        if(job.signal.aborted)return
        request=null
        failed=true
        playback()
        return
      }
    }
    audio.play().catch(error=>{
      if(error.name!=='AbortError'&&!audio.error)status.textContent=txt('Press play to resume.','点播放继续。')
    })
    refresh()
  }
  function following(delta){
    const i=order.indexOf(song)
    return i<0?(delta>0?order[0]:order.at(-1)):order[(i+delta+order.length)%order.length]
  }
  function advance(delta){
    if(!order.length)return
    const next=following(delta)
    if(next===song)audio.currentTime=0
    play(next,true)
  }
  function pick(t){
    if(picks.has(t.id))picks.delete(t.id)
    else picks.add(t.id)
    if(filter===albums.length)queue()
    save()
    refresh(false)
  }
  function refilter(){
    queue()
    list.scrollTop=0
    refresh()
  }
  genre.onchange=search.oninput=refilter
  search.onkeydown=e=>e.stopPropagation()
  filters.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    filter=+button.dataset.group
    refilter()
  }
  list.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const t=tracks.find(t=>t.id===b.parentElement.dataset.id)
    if(b.classList.contains('pickSong'))pick(t)
    else if(t===song&&active())pause()
    else play(t)
  }
  $('musicPlay').onclick=()=>active()?pause():play(song)
  $('musicPrev').onclick=()=>advance(-1)
  $('musicNext').onclick=()=>advance(1)
  $('musicPick').onclick=()=>pick(song)
  $('musicMode').onclick=()=>{
    mode=modes[(modes.indexOf(mode)+1)%modes.length]
    queue()
    save()
    refresh(false)
  }
  $('musicMute').onclick=()=>{
    if(volume.valueAsNumber===0){volume.value=50;audio.muted=false;save()}
    else audio.muted=!audio.muted
    level()
  }
  volume.oninput=()=>{audio.muted=false;level();save()}
  seek.oninput=()=>{audio.currentTime=seek.valueAsNumber;progress()}
  audio.onloadedmetadata=progress
  audio.ontimeupdate=()=>{progress();lookAhead()}
  audio.onplay=audio.onplaying=audio.onpause=audio.onwaiting=audio.onerror=playback
  audio.onended=()=>advance(1)
  queue()
  return {sync,refresh,hidden(yes){
    if(yes){resume=active();pause()}
    else if(resume){resume=false;play(song)}
  }}
}
