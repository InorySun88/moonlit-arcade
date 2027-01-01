import {wallSections,sectionOf,wallDirections} from './outer-wall-plan.js'
import {rise} from './tower.js'
// Coordinates in the margins only. Room footprints and leaders come from the live plan.
const labels=[
  [43,647,63,'礼拜堂','Chapel'],[67,260,65,'七圣阶','Votive stairs'],
  [78,258,162,'鹰门桥','Eagle bridge'],[46,148,238,'第三杯','Third Cup'],
  [47,713,213,'谢幕','Curtain Fall'],[45,145,712,'鸦旗','Raven Flag'],
  [44,450,712,'幽骑女王','Rider Queen'],[68,755,712,'酒窖暗门','Cellar'],
  [270,231,806,'折剑楼','Sword Tower'],[302,669,806,'回音楼','Echo Tower']
]
// Trace the outside of each room in grid coordinates. Shared edges cancel.
// Separate loops keep courtyards, shafts and racks open to the floor below.
export function roomPath({u,v,w,d,cells}){
  if(cells.some(c=>c.log&&!c.log.open))cells=cells.filter(c=>!c.log)
  if(cells.length===w*d)return 'M'+u+' '+v+'h'+w+'v'+d+'h-'+w+'Z'
  const edges=new Map()
  for(const {u,v} of cells){
    const corners=[u+' '+v,(u+1)+' '+v,(u+1)+' '+(v+1),u+' '+(v+1)]
    corners.forEach((a,i)=>{
      const b=corners[(i+1)%4]
      if(!edges.delete(b+' '+a))edges.set(a+' '+b,[a,b])
    })
  }
  const next=new Map()
  for(const [a,b] of edges.values()){
    if(!next.has(a))next.set(a,[])
    next.get(a).push(b)
  }
  let path=''
  while(next.size){
    const start=next.keys().next().value
    let a=start
    do{
      path+=(a===start?'M':'L')+a
      const ends=next.get(a)
      if(ends.length===1)next.delete(a)
      a=ends.pop()
    }while(a!==start)
    path+='Z'
  }
  return path
}

// North is +u and east is +v. Project the same outline into each survey.
function footprints(area,left,bottom,size,color,opacity=1,pathFor=roomPath,show=()=>true){
  const rooms=[...area.zones.values()].filter(show).sort((a,b)=>a.level-b.level)
  const map=rooms.map(z=>`<path data-focus="${z.id}" fill="${color(z)}" d="${pathFor(z)}"/>`).join('')
  const doors=[]
  for(const {cell,other,nx,nz,gate,stair,bridge} of area.arches){
    if(bridge||!show(cell.zone)||!show(other.zone))continue
    const u=cell.u+.5-nz*.5,v=cell.v+.5+nx*.5
    const tone=gate&&!gate.open?'#e64d47':stair?'#ee955f':'#fff5da'
    const level=area.survey?.frame?' data-deck="'+(cell.step?other:cell).zone.level+'"':''
    doors.push(`<path${level} stroke="${tone}" d="M${u-.3*nx} ${v-.3*nz}l${.6*nx} ${.6*nz}"/>`)
  }
  for(const {cell,nx,nz} of area.dividers||[]){
    if(!show(cell.zone))continue
    const u=cell.u+.5-nz*.5,v=cell.v+.5+nx*.5
    doors.push(`<path stroke="#081320" d="M${u-.5*nx} ${v-.5*nz}l${nx} ${nz}"/>`)
  }
  return `<g transform="matrix(0 ${-size} ${size} 0 ${left-46.5*size} ${bottom+size/2})">
    <g stroke="#081320" stroke-width=".25" fill-opacity="${opacity}" fill-rule="evenodd">${map}</g>
    <g pointer-events="none" stroke-width=".34">${doors.join('')}</g></g>`
}

// A single world projection would shrink the main road to a few pixels:
// the two mirror courts sit at the coordinates of their later districts.
function wallSurvey(area,here,txt,road){
  const tones=['#a8bed9','#d6a6a4','#8cc9d6','#b9addd']
  const dividers=area.walls.filter(e=>e.cell.partition?.has(e.other))
  // The retired 913–907 grate is masonry for new journeys. Only show the
  // old passage in the atlas of a player who really opened it before.
  const live=area.curtain.seals.filter(g=>g!==area.curtain.oldDiningValve||g.open)
  const passages=area.arches.concat(live.map(g=>({...g.edge,gate:g})))
  const groups=wallSections.map(([en,zh,id],i)=>{
    const x=12+296*(i%4),y=12+239*Math.floor(i/4),w=288,h=231
    const tone=tones[Math.floor(i/4)],zones=Array.from(area.zones.values()).filter(z=>sectionOf(z)===i)
    const arches=passages.filter(e=>sectionOf(e.cell.zone)===i&&sectionOf(e.other.zone)===i)
    const u=Math.min(...zones.map(z=>z.u)),v=Math.min(...zones.map(z=>z.v))
    const depth=Math.max(...zones.map(z=>z.u+z.w))-u,width=Math.max(...zones.map(z=>z.v+z.d))-v
    const size=Math.min((w-21)/width,(h-65)/depth)
    const left=x+w/2-(v-46+(width-1)/2)*size,bottom=y+h/2+18+(u+(depth-1)/2)*size
    const center=z=>[left+size*(z.v-46+(z.d-1)/2),bottom-size*(z.u+(z.w-1)/2)]
    const color=z=>z.bossTile?'#f47377':road.has(z.id)?'#ffcf68':z.type==='休息'?'#fff':z.type==='宝箱'?'#b7dea0':tone
    const active=zones.find(z=>z.id===here)
    return `<g data-focus="${id}" role="button" tabindex="0" transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" rx="7" stroke="${active?'#fff1ae':'#425777'}" stroke-width="${active?3:1.5}" fill="#101e33"/>
      <text x="${w/2}" y="29" font-size="${txt(21,24)}" fill="${tone}">${txt(en,zh)} · ${zones.length}</text></g>
      ${footprints({zones,arches,dividers:i===4?dividers:[]},left,bottom,size,color)}
      ${active?`<g transform="translate(${center(active).join(' ')})" pointer-events="none"><circle r="14" fill="#b21a43" stroke="#fff6bf" stroke-width="4"/><circle r="5" fill="#fff6bf"/></g>`:''}`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" class="wall" viewBox="0 0 1200 1008" text-anchor="middle">
    <rect width="900" height="1110" fill="#081323"/>
    ${groups.join('')}
    <text x="600" y="994" font-size="24" fill="#f5dbaa">${txt('North ↑    Gold road   ·   Red bosses   ·   Green chests   ·   White shrines   ·   ● You','北 ↑　金色主路　　红色首领　　绿色宝箱　　白色圣像　　● 当前位置')}</text>
  </svg>`
}

// Keep the nave legible on a phone. Both distant mirror courts are
// drawn as insets. Only the overview moves them, never the floor plan.
function chapelSurvey(area,here,txt){
  const aisle=new Set([1,0,49,2,50,7,13,32,55,57,98,20])
  const tone=z=>aisle.has(z.id)?'#ffcb70':z.type.includes('Boss')?'#f18085':
    z.shrine?'#fff8d2':z.b>=-2?'#57c9c9':z.b<=-19?'#b3a4e2':'#91b3ce'
  const head=(id,x,y)=>`<g data-focus="${id}" role="button" tabindex="0" transform="translate(${x} ${y})">`
  const room=area.zones.get(here)
  function plan(box,x,y,s){
    const drawn=footprints(area,x,y,s,tone,1,surveyPath,z=>z.outpost===box)
    if(!room||room.outpost!==box)return drawn
    return drawn+`<circle cx="${x+room.i*s}" cy="${y-(44+room.j)*s}" r="12" stroke="#fff5ba" stroke-width="4" fill="#971c34" pointer-events="none"/>`
  }
  const courts=area.chapel.mirrors.map(g=>{
    const x=g.side<0?12:456
    return head(g.base,x,12)+`
      <rect width="432" height="195" rx="8" stroke="#547494" fill="#101e33"/>
      <text x="286" y="58" font-size="${txt(26,36)}" fill="#f3d89c">${txt(g.en,g.name)}</text>
      <text x="286" y="111" font-size="27" fill="#bae6f1">${txt('Bolt','南扉')} ${g.open?'✓':txt('locked','未开')}</text>
      <text x="286" y="154" font-size="27" fill="#bae6f1">${txt('Ladder','悬梯')} ${g.ladder.open?'✓':txt('raised','收起')}</text></g>`+
      plan(g,x+95-(g.x-1)*14,110+(44+g.j-4.5)*14,14)
  }).join('')
  const pins=[[24,122,397],[44,122,563],[71,122,744],[20,455,256],[66,778,364],[98,778,475],
    [7,778,606],[87,778,758],[33,147,968],[0,450,968],[34,753,968]]
  const markers=pins.map(([id,x,y])=>{
    const z=area.zones.get(id),label=z.name,color=tone(z)
    const u=455+10.5*z.i-x,v=1368-(44+z.j)*10.5-y
    return head(id,x,y)+`
      <path d="M0 0L${u} ${v}" stroke="#051324" stroke-width="6"/>
      <path d="M0 0L${u} ${v}" stroke="${color}" stroke-width="2"/>
      <circle cx="${u}" cy="${v}" r="7" stroke="#091327" stroke-width="2" fill="${color}"/>
      <rect x="-106" y="-32" width="212" height="64" fill="#0b182b" fill-opacity=".94" stroke="${color}" rx="6"/>
      <text y="11" font-size="33" fill="${color}">${label}</text></g>`
  }).join('')
  return `<svg class="chapel" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1090" text-anchor="middle">
    <rect width="900" height="1090" fill="#081323"/>${courts}
    ${plan(undefined,455,1368,10.5)}${markers}
    <text x="450" y="1056" fill="#ffdd98" font-size="30">${txt('North ↑    Gold road   ·   Two mirror courts above','北 ↑　金色为主路　·　上方为两座镜楼')}</text>
  </svg>`
}

// Reuse the road between gate changes unless standing at a doorway changes the Avenue objective.
const roads=new WeakMap()
export function mainRoad(area){
  const plan=area.curtain||area.avenuePlan
  if(!plan)return
  const state=plan.devices.map(g=>g.open?'1':'0').join('')+(plan.observatory?plan.revision:'')+':'+(area.routeRevision?.()||0)
  const target=area.avenuePlan?area.routeTarget?.():undefined
  let last=roads.get(area)
  if(!last||last.state!==state||last.target!==target)roads.set(area,last={state,target,road:traceRoad(area,target)})
  return last.road
}
function traceRoad(area,avenueTarget){
  // The entire current main route is inside the shattered forecourt; the
  // minimap draws its measured turns, while the overview highlights its room.
  if(area.curtain?.story?.split&&!area.curtain.story.astrology)return new Set([area.curtain.storyEntrance.cell.id])
  const cart=area.curtain?.ruins?.forge
  if(cart&&!cart.open&&!area.curtain.clock.open&&area.curtain.breach.open){
    const goal=cart.seen?cart.release.trigger:cart.watch,way=wallDirections(area,goal)
    const road=new Set()
    for(let t=cart.seen?cart.watch:area.curtain.breach.trigger;t;t=way.get(t)?.to)road.add(t.id)
    return road
  }
  const current=area.avenuePlan?avenueTarget:area.routeTarget?.(area.zones.get(0).center)
  if(current===null)return new Set() // Completed Avenue route: no active road to highlight.
  const goal=current||area.curtain?.gate.trigger||area.zones.get(43).center
  const tree=wallDirections(area,goal,!area.curtain||area.curtain.clock.open)
  const road=new Set()
  if(area.curtain&&!area.curtain.breach.open){
    const {breach,winch,outer}=area.curtain
    // The unopened mechanism is a discovery, not a destination already
    // painted in gold on the atlas. The Field Post remains the early guide.
    const legs=winch.open?[[breach.trigger,winch.trigger],[winch.trigger,outer.back]]:
      [[area.zones.get(0).cells[0],breach.trigger]]
    for(const [from,to] of legs){
      const leg=wallDirections(area,to,false)
      for(let t=from;t;t=leg.get(t)?.to)road.add(t.id)
    }
  }
  for(let t=area.zones.get(0).cells[0];t;t=tree.get(t)?.to)road.add(t.id)
  return road
}

export function avenueSurvey(area,here,txt,road=mainRoad(area)){
  if(area.chapel)return chapelSurvey(area,here,txt)
  if(area.survey)return cellarDiagram(area,here,true)
  if(area.curtain)return wallSurvey(area,here,txt,road)
  const [left,bottom,size]=[450,641,12.6]
  const offset=z=>z.district===5?[231+62*13,975+149*13,13]:z.district===6?[669-50*13,975+116*13,13]:[left,bottom,size]
  const point=z=>{
    const [a,b,d]=offset(z)
    return [a+d*(z.v-46+(z.d-1)/2),b-d*(z.u+(z.w-1)/2)]
  }
  const gate=id=>area.ports.some(p=>p.room===id)
  const color=z=>z.level<1?'#b29acc':z.level>5?'#ef8791':z.level>1?'#7ad8dc':'#98aec5'
  const markers=labels.map(([id,x,y,zh,en])=>{
    const [a,b]=point(area.zones.get(id)),tone=gate(id)?'#ffdb9b':'#c6deed'
    return `<g data-focus="${id}" role="button" tabindex="0" transform="translate(${x} ${y})" fill="${tone}">
      <path d="M0 0L${a-x} ${b-y}" stroke="${tone}" stroke-width="2"/>
      <path transform="translate(${a-x} ${b-y})" d="M0 -9L7 0 0 9 -7 0Z" stroke="#071221" stroke-width="2"/>
      <rect x="-121" y="-33" width="242" height="66" fill="#101d2f" stroke="${tone}" stroke-opacity=".52" rx="5"/>
      <text y="10">${txt(en,zh)}</text></g>`
  }).join('')
  const pos=area.zones.get(here),[x,y]=pos?point(pos):[]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1120" font-size="32" text-anchor="middle">
    <rect x="1" y="1" width="898" height="1118" fill="#081323" stroke="#536074"/>
    <g stroke="#94c9dc" opacity=".1">${Array.from({length:14},(_,i)=>`<path d="M0 ${42+80*i}h900 M${50+80*i} 0v1120"/>`).join('')}</g>
    <path fill="#ffe3aa" d="M832 33l-19 65 19-19 19 19Z"/><text x="832" y="132" fill="#ffe3aa">N</text>
    ${[0,5,6].map(d=>footprints(area,...offset({district:d}),z=>road.has(z.id)?'#edc277':color(z),1,surveyPath,z=>d?z.district===d:z.district<5)).join('')}
    ${markers}
    ${pos?`<g transform="translate(${x} ${y})" pointer-events="none"><circle r="19" fill="#7f1832" stroke="#fff6bf" stroke-width="4"/><circle r="7" fill="#fff6bf"/></g>`:''}
    <g font-size="29"><text x="127" y="1082" fill="#b29acc">◆ ${txt('Below','地下')}</text>
    <text x="337" y="1082" fill="#98aec5">◆ 1F</text><text x="543" y="1082" fill="#7ad8dc">◆ 2–5F</text>
    <text x="755" y="1082" fill="#ef8791">◆ 6–8F</text></g>
  </svg>`
}

// Same north-up projection for the interactive detail and the whole cellar.
export const cellarFrame={x:-545,z:-1110,w:1140,d:990}
export const surveyFrame=area=>area.keep?{x:-950,z:-1910,w:960,d:890}:area.survey.frame||cellarFrame
// Cell footprints are fixed when a surveyed district is built. Only retain the
// outline; gate colours, bridges, labels and the current room stay live.
const surveyPaths=new WeakMap()
function surveyPath(z,trace=roomPath){
  let path=surveyPaths.get(z)
  if(path===undefined){path=trace(z);surveyPaths.set(z,path)}
  return path
}
// Survey footprints already contain an ordered grid of walkable cells. Trace
// only exposed sides; shared sides never reach the SVG. Keep cell/edge order
// so corners that touch at a single point still form the original loops.
function cellarOutline(zone){
  const cells=zone.cells
  if(!cells.length||zone.w!=null||cells.some(c=>c.log))return roomPath(zone)
  let u=Infinity,v=Infinity,U=-Infinity,V=-Infinity
  for(const c of cells){u=Math.min(u,c.u);v=Math.min(v,c.v);U=Math.max(U,c.u);V=Math.max(V,c.v)}
  const stride=U-u+3,size=stride*(V-v+3)
  if(!Number.isSafeInteger(size)||size>4096)return roomPath(zone)
  const occupied=new Uint8Array(size),at=c=>(c.v-v+1)*stride+c.u-u+1
  for(const c of cells){const i=at(c);if(occupied[i])return roomPath(zone);occupied[i]=1}
  const next=new Map()
  function edge(a,b){let ends=next.get(a);if(ends)ends.push(b);else next.set(a,[b])}
  for(const c of cells){
    const i=at(c)
    if(!occupied[i-stride])edge(i,i+1)
    if(!occupied[i+1])edge(i+1,i+stride+1)
    if(!occupied[i+stride])edge(i+stride+1,i+stride)
    if(!occupied[i-1])edge(i+stride,i)
  }
  let path=''
  while(next.size){
    const start=next.keys().next().value
    let a=start
    do{
      path+=(a===start?'M':'L')+(a%stride+u-1)+' '+(Math.floor(a/stride)+v-1)
      const ends=next.get(a)
      if(ends.length===1)next.delete(a)
      a=ends.pop()
    }while(a!==start)
    path+='Z'
  }
  return path
}
export function cellarDiagram(area,here,overview=false){
  const {x,z,w,d}=surveyFrame(area)
  const bands=area.survey.bands
  const color=bands&&!area.keep?b=>b<=bands[0]?'#e9c994':b<=bands[1]?'#b8c9ec':'#79d1db':area.keep?b=>b<0?'#e9c994':b===0?'#b8c9ec':'#79d1db':b=>b<=12?'#e9c994':b<=21?'#b8c9ec':'#79d1db'
  const point=p=>p.x.toFixed(1)+' '+p.z.toFixed(1)
  const frame=overview?[x,z-210,w,d+420]:[x,z,w,d]
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+frame.join(' ')+'" text-anchor="middle">'
  svg+='<rect x="'+x+'" y="'+frame[1]+'" width="'+w+'" height="'+frame[3]+'" fill="#081320"/>'
  svg+=footprints(area,0,7.6,7.6,z=>color(z.b),overview?.96:.76,area.vintage?z=>surveyPath(z,cellarOutline):surveyPath)
  const line=(a,b)=>'M'+point(a)+'L'+point(b)
  svg+='<g pointer-events="none">'
  for(const s of area.steps){
    const end={x:s.x-s.dx*s.length,z:s.z-s.dz*s.length}
    const decks=area.survey.frame?' data-deck="'+[1+Math.round(s.h/rise),1+Math.round(s.base/rise)].join(' ')+'"':''
    svg+='<path'+decks+' d="'+line(s,end)+'" stroke="#aa4d38" stroke-width="5.4" stroke-dasharray="1.5 1.6"/>'
  }
  for(const e of area.arches){
    const closed=(e.gate||e.routeGate)&&!(e.gate||e.routeGate).open
    if(area.survey.frame&&closed&&!e.bridge)svg+='<path data-deck="'+e.cell.zone.level+'" d="'+line(e.cell,e.other)+'" stroke="#f54d50" stroke-width="5"/>'
    if(e.bridge)svg+='<path data-deck="'+e.cell.zone.level+'" d="'+line(e.cell,e.other)+'" stroke="#ffe9ac" stroke-width="6" '+(closed?'stroke-dasharray="4 4"':'')+'/>'
    if(e.bridge&&closed)svg+='<rect data-deck="'+e.cell.zone.level+'" x="'+(e.x-3)+'" y="'+(e.z-3)+'" width="6" height="6" fill="#fe5a53" stroke="#121423"/>'
  }
  if(area.vintage)for(const g of [...area.vintage.mirrors,area.vintage.home]){
    for(const t of [g.origin,g.landing])svg+='<path data-deck="'+t.zone.level+'" d="M'+point(t)+'m0 -6l5 6-5 6-5-6Z" fill="'+(t.mirror?.gate?.open===false?'#ea9872':'#86fcff')+'" stroke="#111927" stroke-width="2"/>'
    if(g.ladder)svg+='<path data-deck="'+g.ladder.foot.zone.level+' '+g.ladder.trigger.zone.level+'" d="'+line(g.ladder.foot,g.ladder.trigger)+'" stroke="'+(g.ladder.open?'#ffe9ac':'#fe5a53')+'" stroke-width="5" stroke-dasharray="2 1"/>'
  }
  svg+='</g>'
  if(overview){
    const labels=area.survey.plan?.pins?.map((id,i)=>[id,x+w*(i%3+.5)/3,i<3?z-95:z+d+95])||(area.keep?[[36,-795,-2010],[2,-470,-2010],[38,-145,-2010],[10,-795,-920],[0,-470,-920],[1,-145,-920]]:area.chapel?[[24,-297,-963],[20,0,-963],[66,297,-963],[71,-297,-191],[0,0,-191],[87,297,-191]]:[127,42,15,13,135,91,114,0,115,59]
      .map((id,i)=>[id,x+w*(i%5+.5)/5,i<5?z-98:z+d+68]))
    for(const [id,u,v] of labels){
      const t=area.zones.get(id)
      svg+='<path d="M'+u+' '+v+'L'+point(t)+'" stroke="'+color(t.b)+'" stroke-opacity=".5" stroke-width="1.8" pointer-events="none"/>'
    }
    for(const [id,u,v] of labels){
      const t=area.zones.get(id),tone=color(t.b),label=area.keep&&id===2?'王族墓门':t.name.split('·藏兵室')[0]
      svg+='<g data-focus="'+id+'" role="button" tabindex="0" transform="translate('+u+' '+v+')" fill="'+tone+'">'+
        '<rect x="-114" y="-39" width="228" height="78" rx="6" fill="#101d2f" stroke="'+tone+'" stroke-opacity=".65"/>'+
        '<text y="15" font-size="'+Math.min(45,216/label.length)+'">'+label+'</text></g>'
    }
    const t=area.zones.get(here)
    if(t)svg+='<circle cx="'+t.x+'" cy="'+t.z+'" r="15" stroke="#fff5ba" stroke-width="5" fill="#971c34" pointer-events="none"/>'
    if(area.survey.plan||area.chapel)return svg+'</svg>'
    svg+='<g transform="translate('+(x+w-32)+' '+(z+18)+')" fill="#f7dfb4"><path d="M0 0l-15 52 15-15 15 15Z"/><text y="87" font-size="30">N</text></g>'
    for(const [i,b,name] of [[0,4,'高廊／塔楼'],[1,16,'B13–21'],[2,24,'B22–34']])
      svg+='<text x="'+(x+w*(i+.5)/3)+'" y="'+(z+d+166)+'" fill="'+color(b)+'" font-size="36">◆ '+name+'</text>'
  }
  return svg+'</svg>'
}
