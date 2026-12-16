import {regions,foxHall} from './regions.js'
import {span} from './area.js'
const $=id=>document.getElementById(id)
function button(parent,label,action){
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=action
  parent.append(b)
  return b
}

// Draw irregular rooms as joined cells so the empty parts of their bounds remain clickable.
function shape(b,z){
  if(z.cells.length===z.w*z.d)return
  b.classList.add('irregular')
  const label=document.createElement('span')
  label.textContent=b.textContent
  b.textContent=''
  const dist=c=>(c.u-z.u-(z.w-1)/2)**2+(c.v-z.v-(z.d-1)/2)**2
  const center=z.cells.reduce((a,c)=>dist(c)<dist(a)?c:a)
  for(const c of z.cells){
    const cell=document.createElement('span')
    const x=c.u-z.u,y=c.v-z.v
    cell.style.cssText='left:'+x*100/z.w+'%;top:'+y*100/z.d+'%;width:calc('+100/z.w+'% + 1px);height:calc('+100/z.d+'% + 1px)'
    if(center===c)cell.append(label)
    b.append(cell)
  }
}
export function atlas({trip,map,currentRoom,currentFloor,txt,jump,goLift}){
  const nav=$('regions'),container=$('rooms'),picker=$('roomPicker'),places=$('landmarks'),floors=$('floors'),routes=$('routes')
  const visited=trip.state.visited,active=map.area.id
  const title=a=>txt(a.en,a.name)
  const tab=[]
  nav.replaceChildren()
  for(const a of regions){
    const b=button(nav,a.id===8?txt('Crown','王城上层'):title(a),()=>render(a.id))
    b.title=title(a)
    b.dataset.region=a.id
    b.style.setProperty('--tone','#'+a.color.toString(16).padStart(6,'0'))
    const n=document.createElement('small')
    n.textContent=String(a.id+1).padStart(2,'0')
    b.prepend(n)
    if(active===a.id)b.setAttribute('aria-current','location')
    tab.push(b)
  }
  function render(id){
    const area=trip.area(id),all=Array.from(area.zones.values()),local=id===active
    const here=local?currentRoom:-1,seen=n=>visited[id+':'+n]
    const count=all.filter(r=>seen(r.id)).length
    $('visited').textContent=txt('Explored ','已探索 ')+count+' / '+all.length+'　·　'+txt('Castle ','全城 ')+Object.keys(visited).length
    $('chartTitle').textContent=title(area.area)
    tab.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)))
    for(const el of [container,picker,places,floors,routes])el.replaceChildren()
    const prompt=txt('Go to a room…','选择房间前往…')
    picker.setAttribute('aria-label',prompt)
    picker.add(new Option(prompt,''))
    picker.onchange=()=>{if(picker.value)jump(area,area.zones.get(+picker.value))}
    const locate=(type,en,zh,room)=>{
      const z=room??all.find(z=>z.type===type)
      if(z)button(places,txt(en,zh),()=>jump(area,z)).title=title(z)
    }
    if(!id){
      for(const [room,en,zh] of [[0,'Moon gate','月门前厅'],[1,'First duel','烛火祭坛'],[2,'Chests','藏兵侧室'],[18,'Rest','篝火小憩'],[43,'Lord','领主之间'],[44,'Trials','秘仪']])
        locate('',en,zh,area.zones.get(room))
      if(trip.state.relics.includes(foxHall.gateRelic))locate('','Peony Court',foxHall.name,area.zones.get(foxHall.id))
    }else{
      locate('入口','Entrance','入口')
      const target=all.map(z=>trip.patrol(id,z)).find(Boolean)
      const hunt=button(places,target?txt('Patrol','巡逻首领'):txt('Cleared','已清剿'),()=>jump(area,target.zone,target))
      hunt.disabled=!target
      locate('宝箱','Vault','宝箱')
      locate('休息','Rest','休息')
      locate('主Boss','Lord','领主之间')
      locate('隐藏Boss','Trials','秘仪')
    }
    const routeHead=document.createElement('small')
    routeHead.textContent=txt('Gates','跨区门')
    routes.append(routeHead)
    for(const p of area.ports){
      const z=area.zones.get(p.room)
      button(routes,z.level+'F　› '+title(regions[p.to]),()=>jump(area,z,p.cell)).title=txt('Go to gate','前往门厅')
    }
    let caption=''
    const note=()=>{$('mapNote').textContent=caption||txt('Tap a room to travel. Gold marks explored rooms, blue marks stairs.','点房间前往　金色已到访　◆ 楼梯　✦ 跨区门')}
    const mark=(z,b,x,y,style)=>{
      const dot=document.createElement('i')
      dot.className=style
      dot.style.left=(100*(x-z.u)/z.w)+'%';dot.style.top=(100*(y-z.v)/z.d)+'%'
      b.append(dot)
    }
    for(const [i,z] of all.entries()){
      const n=String(i+1).padStart(2,'0'),current=here===z.id
      const label=z.level+'F · '+n+' · '+title(z)
      const b=button(container,current?'✦':n,()=>jump(area,z))
      b.setAttribute('aria-label',label)
      b.title=label
      picker.add(new Option(label,String(z.id)))
      if(current)b.setAttribute('aria-current','location')
      b.dataset.floor=z.level
      b.dataset.room=z.id
      if(z.level>area.area.baseFloors){
        const role=document.createElement('small')
        role.textContent=txt(z.en.split(' ')[0],z.type)
        b.append(role)
        b.dataset.role=z.type
      }
      b.className=(seen(z.id)?'found ':'')+(current?'here':'')
      if(z.type==='主Boss')b.classList.add('throne')
      shape(b,z)
      b.onpointerenter=b.onfocus=()=>$('mapNote').textContent=label
      b.onpointerleave=b.onblur=note
      for(const a of area.arches)if(a.cell.id===z.id||a.other.id===z.id)
        mark(z,b,1.5-a.z/span,46.5+a.x/span,a.stair?'stairs':'')
      for(const p of area.ports)if(p.room===z.id)mark(z,b,p.cell.u+.81,p.cell.v+.2,'gate')
    }
    let deck=local?currentFloor:1
    const tower=document.createElement('button')
    function filter(level){
      deck=level||(local?currentFloor:1)
      for(const b of floors.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',String(+b.dataset.level===level))
      const rooms=level?all.filter(z=>z.level===level):all
      const u=Math.min(...rooms.map(z=>z.u)),v=Math.min(...rooms.map(z=>z.v))
      const w=Math.max(...rooms.map(z=>z.u+z.w))-u,d=Math.max(...rooms.map(z=>z.v+z.d))-v
      container.style.gridTemplateColumns='repeat('+w+',1fr)'
      container.style.gridTemplateRows='repeat('+d+',1fr)'
      container.style.aspectRatio=w+'/'+d
      container.style.minWidth=w*(level?39:30)+'px'
      container.style.maxWidth=w*(level?Math.max(48,Math.min(108,innerHeight*.38/d)):44)+'px'
      container.classList.toggle('filtered',!!level)
      for(const [i,z] of all.entries()){
        const b=container.children[i]
        b.classList.toggle('remote',!!level&&z.level!==level)
        b.style.gridColumn=(z.u-u+1)+' / span '+z.w
        b.style.gridRow=(z.v-v+1)+' / span '+z.d
      }
      const vault=level&&rooms.find(z=>z.name.includes('藏兵室「'))
      caption=vault?txt('Vault · ',level+'F　')+vault.name+(trip.state.cleared[id+':'+vault.id]?txt(' · Opened',' · 已开启'):''):''
      const onDeck=here===-2&&deck===currentFloor
      tower.textContent=(onDeck?'✦ ':'↕ ')+txt('Lift',area.area.tower+'升降梯')+' · '+deck+'F'
      if(onDeck)tower.setAttribute('aria-current','location')
      else tower.removeAttribute('aria-current')
      const view=container.parentElement
      const current=container.querySelector('.here:not(.remote)')
      const focus=current&&(!level||+current.dataset.floor===deck)?current:container.querySelector('[data-floor="'+deck+'"]')
      if(focus){
        const rect=focus.getBoundingClientRect(),frame=view.getBoundingClientRect()
        view.scrollTop+=rect.top-frame.top+(rect.height-frame.height)*.5
        view.scrollLeft+=rect.left-frame.left+(rect.width-frame.width)*.5
      }
      note()
    }
    for(let i=0;i<=area.lift.stops.length;i++){
      const b=button(floors,i?i+'F':txt('All','全览'),()=>filter(i))
      b.dataset.level=i
      if(i)b.title=area.lift.stops[i-1].name
    }
    tower.onclick=()=>goLift(area,deck)
    floors.append(tower)
    filter(0)
  }
  render(active)
}
