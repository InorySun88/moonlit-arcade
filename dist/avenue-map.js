// Coordinates in the margins only. Room footprints and leaders come from the live plan.
const labels=[
  [20,277,65,'主塔下层','Lower Keep'],
  [289,493,131,'王座观礼台','Throne balcony'],
  [280,177,282,'铁王壁垒','Iron gate'],
  [1,670,210,'时计塔下层','Clock gate'],
  [308,766,498,'报时观星台','Observatory'],
  [262,505,315,'两王眺台','Lookout'],
  [172,131,501,'天坠王垒','Starfall'],
  [192,137,601,'王垒绞盘','Winch'],
  [233,646,582,'覆雪兵坪','Snow court'],
  [206,222,695,'无名者墓场','Ossuary'],
  [107,719,708,'停摆机廊','Brake'],
  [43,663,795,'礼拜堂','Chapel'],
  [125,169,795,'折剑瓮城','Sword court'],
  [78,666,885,'鹰门顶','Eagle gate'],
  [118,153,926,'外堡闸后','Postern'],
  [0,668,989,'南门','South gate']
]
const outer=[
  [509,144,73,'西封路塔','West tower'],[494,413,73,'门顶望廊','Wall crown'],[501,681,73,'东禁行塔','East tower'],
  [221,144,162,'五喙风喉','Wind pipes'],[8,423,162,'内城大门','Inner gate'],[409,743,162,'悬杯楼','Chalice'],
  [232,144,251,'无月高巢','Dark nest'],[283,420,251,'月下回廊','Moon gallery'],[43,747,251,'绯月王座','Throne'],
  [191,144,686,'风蚀岩廊','Wind cave'],[100,423,686,'半月息亭','Hearth'],[414,742,686,'沉血槽','Blood sluice'],
  [139,144,778,'折翼庭','Wing court'],[0,423,778,'月门前厅','Moon gate'],[329,742,778,'压榨厅','Winepress'],
  [450,153,883,'沉桶配重','Hoist'],[513,423,883,'猩红酒窖','Cellar'],[534,741,883,'运酒暗门','Postern']
]
export function avenueSurvey(area,here,txt){
  const cellar=area.vintage
  const stills=cellar&&[[15,438,63],[42,155,236],[13,467,236],[77,756,236],
    [30,151,438],[7,422,438],[66,756,438],[87,433,556],[3,430,680],
    [27,151,879],[0,430,913],[59,756,879]].map(([id,x,y])=>[id,x,y,area.zones.get(id)?.name,area.zones.get(id)?.name])
  const wall=area.curtain
  const [left,bottom,size]=cellar?[457,960,6]:wall?[466,643,4.17]:[452,1010,6]
  const point=z=>[left+size*(z.v-46+(z.d-1)/2),bottom-size*(z.u+(z.w-1)/2)]
  const gate=id=>area.ports.some(p=>p.room===id)
  const rooms=[...area.zones.values()].sort((a,b)=>a.level-b.level)
  const tiles=rooms.map(z=>{
    const color=cellar?z.level>=-9?'#e8c988':z.level>=-17?'#8fb4e6':z.level>=-23?'#ec8990':'#75d9d8':z.level<1?'#b29acc':z.level>5?'#ef8791':z.level>1?'#7ad8dc':'#98aec5'
    const [x,y]=point(z),w=size*z.d,h=size*z.w
    const path=z.cells.length===z.w*z.d?`M${x-w/2} ${y-h/2}h${w}v${h}h-${w}Z`:
      z.cells.map(c=>'M'+(left+size*(c.v-46.5))+' '+(bottom-size*(c.u+.5))+'h'+size+'v'+size+'h-'+size+'Z').join('')
    return `<path data-focus="${z.id}" fill="${color}" d="${path}"/>`
  }).join('')
  const markers=(cellar?stills:wall?outer:labels).map(([id,x,y,zh,en])=>{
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
    <g stroke="#081323" stroke-width=".9">${tiles}</g>
    ${markers}
    ${pos?`<g transform="translate(${x} ${y})" pointer-events="none"><circle r="19" fill="#7f1832" stroke="#fff6bf" stroke-width="4"/><circle r="7" fill="#fff6bf"/></g>`:''}
    ${wall?`<g font-size="30" fill="#f9d699">
      <text x="450" y="965">${mark(wall.wind)+txt('West pipes','西墙风喉')}　+　${mark(wall.cup)+txt('Chalice','东楼血爵')}　→　${mark(wall.gate)+txt('Inner gate','内城大门')}</text>
      <text x="450" y="1018" fill="#7ee6d2">${mark(wall.hoist)+txt('Hoist','沉桶配重')}　→　${mark(wall.postern)+txt('Postern','运酒暗门')}　→　${txt('Unbar inside','从内侧开门')}</text></g>`:''}
    ${cellar?'<text x="450" y="1062" fill="#e8c988" font-size="26">金 · 井口　蓝 · 桶库　红 · 守桥　青 · 井底</text>':`<g font-size="29"><text x="127" y="1082" fill="#b29acc">◆ ${txt('Below','地下')}</text>
    <text x="337" y="1082" fill="#98aec5">◆ 1F</text><text x="543" y="1082" fill="#7ad8dc">◆ 2–5F</text>
    <text x="755" y="1082" fill="#ef8791">◆ 6–${wall?26:21}F</text></g>`}
  </svg>`
}
