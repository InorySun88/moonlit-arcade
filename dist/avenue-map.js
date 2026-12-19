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
export function avenueSurvey(area,here,txt){
  const point=z=>[452+6*(z.v-46+(z.d-1)/2),1010-6*(z.u+(z.w-1)/2)]
  const gate=id=>area.ports.some(p=>p.room===id)
  const rooms=[...area.zones.values()].sort((a,b)=>a.level-b.level)
  const tiles=rooms.map(z=>{
    const color=z.level<1?'#b29acc':z.level>5?'#ef8791':z.level>1?'#7ad8dc':'#98aec5'
    const [x,y]=point(z),w=6*z.d,h=6*z.w
    const path=z.cells.length===z.w*z.d?`M${x-w/2} ${y-h/2}h${w}v${h}h-${w}Z`:
      z.cells.map(c=>'M'+(449+6*(c.v-46))+' '+(1007-6*c.u)+'h6v6h-6Z').join('')
    return `<path data-focus="${z.id}" fill="${color}" d="${path}"/>`
  }).join('')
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
    <g stroke="#081323" stroke-width=".9">${tiles}</g>
    ${markers}
    ${pos?`<g transform="translate(${x} ${y})" pointer-events="none"><circle r="19" fill="#7f1832" stroke="#fff6bf" stroke-width="4"/><circle r="7" fill="#fff6bf"/></g>`:''}
    <g font-size="29"><text x="127" y="1082" fill="#b29acc">◆ ${txt('Below','地下')}</text>
    <text x="337" y="1082" fill="#98aec5">◆ 1F</text><text x="543" y="1082" fill="#7ad8dc">◆ 2–5F</text>
    <text x="755" y="1082" fill="#ef8791">◆ 6–21F</text></g>
  </svg>`
}
