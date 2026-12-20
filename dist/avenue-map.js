import {wallSections,sectionOf,road} from './outer-wall-plan.js'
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
  return `<g transform="matrix(0 ${-size} ${size} 0 ${left-46.5*size} ${bottom+size/2})">
    <g stroke="#081320" stroke-width=".25" fill-opacity="${opacity}" fill-rule="evenodd">${map}</g>
    <g pointer-events="none" stroke-width=".34">${doors.join('')}</g></g>`
}

// A single world projection would shrink the main road to a few pixels:
// the two mirror courts sit at the coordinates of their later districts.
function wallSurvey(area,here,txt){
  const frames=[
    [267,277,366,724], [17,646,237,355], [17,277,237,355], [646,277,237,355],
    [646,646,237,355], [17,15,427,249], [456,15,427,249]
  ]
  const doors=[0,12,50,92,37,490,39],tones=['#f8cc7f','#d39e85','#b5bdd6','#e6b388','#af93d2','#74dacf','#e6b388']
  const groups=wallSections.map(([en,zh,id],i)=>{
    const [x,y,w,h]=frames[i],tone=tones[i],zones=Array.from(area.zones.values()).filter(z=>sectionOf(z)===i)
    const arches=area.arches.filter(e=>sectionOf(e.cell.zone)===i&&sectionOf(e.other.zone)===i)
    const u=Math.min(...zones.map(z=>z.u)),v=Math.min(...zones.map(z=>z.v))
    const depth=Math.max(...zones.map(z=>z.u+z.w))-u,width=Math.max(...zones.map(z=>z.v+z.d))-v
    const size=Math.min((w-21)/width,(h-101)/depth)
    const left=x+w/2-(v-46+(width-1)/2)*size,bottom=y+h/2+6+(u+(depth-1)/2)*size
    const center=z=>[left+size*(z.v-46+(z.d-1)/2),bottom-size*(z.u+(z.w-1)/2)]
    const color=z=>road.includes(z.id)?'#ffcf68':z.type==='休息'?'#fff':z.type==='宝箱'?'#edb86c':z.type.includes('Boss')?'#f47377':i?tone:'#91b8cf'
    const source=area.zones.get(doors[i])
    const active=zones.find(z=>z.id===here)
    const pins=i?'':[[509,'西','W'],[501,'东','E'],[56,'门','Gate'],[43,'王','Lord'],[0,'始','Start']].map(([key,name,label])=>{
      const [a,b]=center(area.zones.get(key))
      return `<g data-focus="${key}" transform="translate(${a} ${b})"><circle r="23" fill="#172032" stroke="${tone}" stroke-width="2"/><text y="7" fill="${tone}" font-size="${txt(15,22)}">${txt(label,name)}</text></g>`
    }).join('')
    return `<g data-focus="${id}" role="button" tabindex="0" transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" rx="7" stroke="${active?'#fff1ae':'#425777'}" stroke-width="${active?3:1.5}" fill="#101e33"/>
      <text x="${w/2}" y="34" font-size="${txt(23,29)}" fill="${tone}">${i>=5?'◈ ':''}${txt(en,zh)} · ${zones.length}</text>
      <text x="${w/2}" y="${h-15}" fill="#b4c9d9" font-size="${txt(18,23)}">${i?txt('via '+source.en,source.name+(i>=5?'镜门':'入口')):txt('Fallen Bell → Throne → Gate','沉钟葬堂 → 绯月 → 内城门')}</text></g>
      ${footprints({zones,arches},left,bottom,size,color)}
      ${pins}
      ${active?`<g transform="translate(${center(active).join(' ')})" pointer-events="none"><circle r="14" fill="#b21a43" stroke="#fff6bf" stroke-width="4"/><circle r="5" fill="#fff6bf"/></g>`:''}`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1110" text-anchor="middle">
    <rect width="900" height="1110" fill="#081323"/>
    ${groups.join('')}
    <text x="450" y="1047" font-size="27" fill="#f5dbaa">${txt('North ↑    Gold road   ·   ◈ Mirror gate   ·   ● You','北 ↑　金线为主路　　◈ 镜门　　● 当前位置')}</text>
    <text x="450" y="1090" font-size="24" fill="#b8cfe4">${txt('Select a district for its rooms and paths','点选片区查看房间和通路')}</text>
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1090" text-anchor="middle">
    <rect width="900" height="1090" fill="#081323"/>${courts}
    ${plan(undefined,455,1368,10.5)}${markers}
    <text x="450" y="1056" fill="#ffdd98" font-size="30">${txt('North ↑    Gold road   ·   Two mirror courts above','北 ↑　金色为主路　·　上方为两座镜楼')}</text>
  </svg>`
}

export function avenueSurvey(area,here,txt){
  if(area.chapel)return chapelSurvey(area,here,txt)
  if(area.survey)return cellarDiagram(area,here,true)
  if(area.curtain)return wallSurvey(area,here,txt)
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
    ${[0,5,6].map(d=>footprints(area,...offset({district:d}),z=>!z.district?'#edc277':color(z),1,surveyPath,z=>d?z.district===d:z.district<5)).join('')}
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
function surveyPath(z){
  let path=surveyPaths.get(z)
  if(path===undefined){path=roomPath(z);surveyPaths.set(z,path)}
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
  svg+=footprints(area,0,7.6,7.6,z=>color(z.b),overview?.96:.76,surveyPath)
  const line=(a,b)=>'M'+point(a)+'L'+point(b)
  svg+='<g pointer-events="none">'
  for(const s of area.steps){
    const end={x:s.x-s.dx*s.length,z:s.z-s.dz*s.length}
    const decks=area.survey.frame?' data-deck="'+[1+Math.round(s.h/rise),1+Math.round(s.base/rise)].join(' ')+'"':''
    svg+='<path'+decks+' d="'+line(s,end)+'" stroke="#aa4d38" stroke-width="5.4" stroke-dasharray="1.5 1.6"/>'
  }
  for(const e of area.arches){
    const closed=e.gate&&!e.gate.open
    if(area.survey.frame&&closed)svg+='<path data-deck="'+e.cell.zone.level+'" d="'+line(e.cell,e.other)+'" stroke="#f54d50" stroke-width="5"/>'
    if(e.bridge)svg+='<path d="'+line(e.cell,e.other)+'" stroke="#ffe9ac" stroke-width="6" '+(closed?'stroke-dasharray="4 4"':'')+'/>'
    if(e.bridge&&closed)svg+='<rect x="'+(e.x-3)+'" y="'+(e.z-3)+'" width="6" height="6" fill="#fe5a53" stroke="#121423"/>'
  }
  svg+='</g>'
  if(overview){
    const pins=area.survey.plan?.pins
    const labels=pins?.map((id,i)=>[id,x+w*(i%3+.5)/3,i<3?z-95:z+d+95])||(area.keep?[[36,-795,-2010],[2,-470,-2010],[38,-145,-2010],[10,-795,-920],[0,-470,-920],[1,-145,-920]]:[[42,-390,-1250],[15,25,-1250],[13,440,-1250],
      [30,-397,-1146],[7,-115,-1146],[48,165,-1146],[53,448,-1146],
      [66,445,-710],
      [91,-397,-103],[3,-115,-103],[87,165,-103],[77,448,-103],
      [27,-390,-5],[0,25,-5],[59,440,-5]])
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
    if(area.survey.frame)return svg+'</svg>'
    svg+='<path fill="#f7dfb4" d="M545 -1084l-17 58 17-16 17 16Z"/><text x="545" y="-992" fill="#f7dfb4" font-size="30">N</text>'
    for(const [x,b,name] of [[-390,4,'B3–12'],[25,16,'B13–21'],[440,24,'B22–34']])
      svg+='<text x="'+x+'" y="74" fill="'+color(b)+'" font-size="39">◆ '+name+'</text>'
  }
  return svg+'</svg>'
}
