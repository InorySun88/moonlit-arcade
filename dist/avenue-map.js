import {rise} from './tower.js'
// Coordinates in the margins only. Room footprints and leaders come from the live plan.
const labels=[
  [43,648,71,'礼拜堂','Chapel'],[67,221,118,'七圣阶','Votive stairs'],
  [78,450,296,'鹰门桥','Eagle bridge'],[46,148,288,'第三杯','Third Cup'],
  [47,752,218,'谢幕','Rite of Oblivion'],[45,145,728,'鸦旗','Rite of Banners'],
  [44,452,732,'幽骑女王','Rider Queen'],[68,755,728,'酒窖暗门','Cellar'],
  [270,169,903,'折剑楼','Sword Tower'],[302,725,903,'回音楼','Echo Tower']
]
const outer=[
  [509,144,73,'西封路塔','West tower'],[494,413,73,'门顶望廊','Wall crown'],[501,681,73,'东禁行塔','East tower'],
  [221,144,162,'五喙风喉','Wind pipes'],[8,423,162,'内城大门','Inner gate'],[409,743,162,'悬杯楼','Chalice'],
  [232,144,251,'无月高巢','Dark nest'],[283,420,251,'月下回廊','Moon gallery'],[43,747,251,'绯月王座','Throne'],
  [191,144,686,'风蚀岩廊','Wind cave'],[100,423,686,'半月息亭','Hearth'],[414,742,686,'沉血槽','Blood sluice'],
  [139,144,778,'折翼庭','Wing court'],[0,423,778,'月门前厅','Moon gate'],[329,742,778,'压榨厅','Winepress'],
  [450,153,883,'沉桶配重','Hoist'],[513,423,883,'猩红酒窖','Cellar'],[534,741,883,'运酒暗门','Postern']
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
    const level=area.survey?.plan?' data-deck="'+(cell.step?other:cell).zone.level+'"':''
    doors.push(`<path${level} stroke="${tone}" d="M${u-.3*nx} ${v-.3*nz}l${.6*nx} ${.6*nz}"/>`)
  }
  return `<g transform="matrix(0 ${-size} ${size} 0 ${left-46.5*size} ${bottom+size/2})">
    <g stroke="#081320" stroke-width=".25" fill-opacity="${opacity}" fill-rule="evenodd">${map}</g>
    <g pointer-events="none" stroke-width=".34">${doors.join('')}</g></g>`
}

export function avenueSurvey(area,here,txt){
  if(area.survey)return cellarDiagram(area,here,true)
  const wall=area.curtain
  const [left,bottom,size]=wall?[466,643,4.17]:[450,659,14]
  const offset=z=>z.district===5?[241+62*9,988+149*9,9]:z.district===6?[655-50*9,988+116*9,9]:[left,bottom,size]
  const point=z=>{
    const [a,b,d]=offset(z)
    return [a+d*(z.v-46+(z.d-1)/2),b-d*(z.u+(z.w-1)/2)]
  }
  const gate=id=>area.ports.some(p=>p.room===id)
  const color=z=>z.level<1?'#b29acc':z.level>5?'#ef8791':z.level>1?'#7ad8dc':'#98aec5'
  const markers=(wall?outer:labels).map(([id,x,y,zh,en])=>{
    const [a,b]=point(area.zones.get(id)),tone=wall?.devices.some(g=>g.trigger.id===id&&g.open)?'#7ee6d2':gate(id)||wall&&[221,409,450,513].includes(id)?'#ffdb9b':'#c6deed'
    return `<g data-focus="${id}" role="button" tabindex="0" transform="translate(${x} ${y})" fill="${tone}">
      <path d="M0 0L${a-x} ${b-y}" stroke="${tone}" stroke-width="2"/>
      <path transform="translate(${a-x} ${b-y})" d="M0 -9L7 0 0 9 -7 0Z" stroke="#071221" stroke-width="2"/>
      <rect x="-121" y="-33" width="242" height="66" fill="#101d2f" stroke="${tone}" stroke-opacity=".52" rx="5"/>
      <text y="10">${txt(en,zh)}</text></g>`
  }).join('')
  const mark=g=>g.open?'◆ ':'◇ '
  const pos=area.zones.get(here),[x,y]=pos?point(pos):[]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1120" font-size="32" text-anchor="middle">
    <rect x="1" y="1" width="898" height="1118" fill="#081323" stroke="#536074"/>
    <g stroke="#94c9dc" opacity=".1">${Array.from({length:14},(_,i)=>`<path d="M0 ${42+80*i}h900 M${50+80*i} 0v1120"/>`).join('')}</g>
    <path fill="#ffe3aa" d="M832 33l-19 65 19-19 19 19Z"/><text x="832" y="132" fill="#ffe3aa">N</text>
    ${wall?footprints(area,left,bottom,size,color):
      [0,5,6].map(d=>footprints(area,...offset({district:d}),z=>!z.district?'#edc277':color(z),1,surveyPath,z=>d?z.district===d:z.district<5)).join('')}
    ${markers}
    ${pos?`<g transform="translate(${x} ${y})" pointer-events="none"><circle r="19" fill="#7f1832" stroke="#fff6bf" stroke-width="4"/><circle r="7" fill="#fff6bf"/></g>`:''}
    ${wall?`<g font-size="30" fill="#f9d699">
      <text x="450" y="965">${mark(wall.wind)+txt('West pipes','西墙风喉')}　+　${mark(wall.cup)+txt('Chalice','东楼血爵')}　→　${mark(wall.gate)+txt('Inner gate','内城大门')}</text>
      <text x="450" y="1018" fill="#7ee6d2">${mark(wall.hoist)+txt('Hoist','沉桶配重')}　→　${mark(wall.postern)+txt('Postern','运酒暗门')}　→　${txt('Unbar inside','从内侧开门')}</text></g>`:''}
    <g font-size="29"><text x="127" y="1082" fill="#b29acc">◆ ${txt('Below','地下')}</text>
    <text x="337" y="1082" fill="#98aec5">◆ 1F</text><text x="543" y="1082" fill="#7ad8dc">◆ 2–5F</text>
    <text x="755" y="1082" fill="#ef8791">◆ 6–${wall?26:8}F</text></g>
  </svg>`
}

// Same north-up projection for the interactive detail and the whole cellar.
export const cellarFrame={x:-545,z:-1110,w:1140,d:990}
const chapelFrame={x:-441,z:-865,w:882,d:599}
export const surveyFrame=area=>area.keep?{x:-950,z:-1910,w:960,d:890}:area.survey.frame||(area.chapel?chapelFrame:cellarFrame)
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
  const color=bands&&!area.keep?b=>b<=bands[0]?'#e9c994':b<=bands[1]?'#b8c9ec':'#79d1db':area.keep?b=>b<0?'#e9c994':b===0?'#b8c9ec':'#79d1db':area.chapel?b=>b<=-13?'#e9c994':b<=-7?'#b8c9ec':'#79d1db':b=>b<=12?'#e9c994':b<=21?'#b8c9ec':'#79d1db'
  const point=p=>p.x.toFixed(1)+' '+p.z.toFixed(1)
  const frame=overview?[x,z-210,w,d+420]:[x,z,w,d]
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+frame.join(' ')+'" text-anchor="middle">'
  svg+='<rect x="'+x+'" y="'+frame[1]+'" width="'+w+'" height="'+frame[3]+'" fill="#081320"/>'
  svg+=footprints(area,0,7.6,7.6,z=>color(z.b),overview?.96:.76,surveyPath)
  const line=(a,b)=>'M'+point(a)+'L'+point(b)
  svg+='<g pointer-events="none">'
  for(const s of area.steps){
    const end={x:s.x-s.dx*s.length,z:s.z-s.dz*s.length}
    const decks=area.survey.plan?' data-deck="'+[1+Math.round(s.h/rise),1+Math.round(s.base/rise)].join(' ')+'"':''
    svg+='<path'+decks+' d="'+line(s,end)+'" stroke="#aa4d38" stroke-width="5.4" stroke-dasharray="1.5 1.6"/>'
  }
  for(const e of area.arches){
    const closed=e.gate&&!e.gate.open
    if(area.survey.plan&&closed)svg+='<path data-deck="'+e.cell.zone.level+'" d="'+line(e.cell,e.other)+'" stroke="#f54d50" stroke-width="5"/>'
    if(e.bridge)svg+='<path d="'+line(e.cell,e.other)+'" stroke="#ffe9ac" stroke-width="6" '+(closed?'stroke-dasharray="4 4"':'')+'/>'
    if(e.bridge&&closed)svg+='<rect x="'+(e.x-3)+'" y="'+(e.z-3)+'" width="6" height="6" fill="#fe5a53" stroke="#121423"/>'
  }
  svg+='</g>'
  if(overview){
    const labels=area.survey.plan?.pins?.map((id,i)=>[id,x+w*(i%3+.5)/3,i<3?z-95:z+d+95])||(area.keep?[[36,-795,-2010],[2,-470,-2010],[38,-145,-2010],[10,-795,-920],[0,-470,-920],[1,-145,-920]]:area.chapel?[[24,-297,-963],[20,0,-963],[66,297,-963],[71,-297,-191],[0,0,-191],[87,297,-191]]:[[42,-390,-1250],[15,25,-1250],[13,440,-1250],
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
    if(area.survey.plan||area.chapel)return svg+'</svg>'
    svg+='<path fill="#f7dfb4" d="M545 -1084l-17 58 17-16 17 16Z"/><text x="545" y="-992" fill="#f7dfb4" font-size="30">N</text>'
    for(const [x,b,name] of [[-390,4,'B3–12'],[25,16,'B13–21'],[440,24,'B22–34']])
      svg+='<text x="'+x+'" y="74" fill="'+color(b)+'" font-size="39">◆ '+name+'</text>'
  }
  return svg+'</svg>'
}
