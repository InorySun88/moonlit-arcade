// Item illustrations. Five profiles × four crests, with school-colored enamel.
const stones='7de8ff ec4675 b079ff 61ebb8 ffb845 ff6244 ff91be 8ba6ff ffe294 7de1e5 a7caff d48b54'.split(' ')
const hues={katana:'b03b060435972a580a12',daggers:'012',greatsword:'805',hammer:'583',spear:'358',bow:'407',whip:'620',special:'042'}
const metals=[
  '#99643c #fff0cc #fff4c0 #ac7037 #6b3520 #ebba76 #fff0bd',
  '#526684 #f2fbff #fff5db #87a5cb #38485f #adcdee #fff9ee',
  '#962346 #ffad8e #fff3cd #cf6352 #602233 #ffae8d #fff3d8',
  '#ca7921 #ffe79b #fffeef #ca7525 #733926 #ffc962 #fffed6'
]
const mirror=s=>s+'<g transform="scale(-1 1)">'+s+'</g>'
const place=(s,x=0,y=0,r=0,k=1)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+k+')">'+s+'</g>'
const P=(d,f='none',c='none',w=1)=>'<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>'
const R=(r,c,w=1,f='none')=>'<circle r="'+r+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'"/>'
const line=(d,c,w)=>P(d,'none',c,w)
const gold='url(#g)',silver='url(#s)',silk='url(#v)',light='#fffcea',ink='#100e23',indigo='#21203f'
const glint=P('M0 -7Q.5 -.5 5 0Q.5 .5 0 7Q-.5 .5 -5 0Q-.5 -.5 0 -7',light)
const radial=(n,s)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+i*360/n+')">'+s+'</g>').join('')
function crystal(x,y,size,r=0){
  return place(P('M0 -10L7 -2 5.8 5 0 10 -5.8 5 -7 -2Z',silk,gold,1.8)+
    P('M0 -8L-5.8 -2 0 -4 5.8 -2Z M-5.8 -2L-1 2 -3.5 4Z','#fff8')+
    P('M0 9L.5 1.5 6 -2 5 4Z M0 9L-4 4 .5 1.5Z','#120f555c')+P('M-2 -5L0 -2 -3 0 -4 -2Z',light),x,y,r,size)
}
const crests=[
 'M-1 2Q11 -6 16 -4L26 -14Q24 -5 18 -3L21 1 8 4 4 10Z',
 'M0 1L11 1 23 -3 29 0 24 4 19 9 18 4 6 5Z',
 'M1 1L9 -6 12 -3 16 -9 26 -7 22 -5 18 1 21 4 11 3 7 10Z',
 'M0 0Q15 -15 23 -18L18 -7 29 -11Q26 -6 19 -4L24 -2 11 4 8 10Z']
const facets=[
 'M3 2L21 -9 15 -3 17 0Z','M4 3L22 -1 26 0 21 2Z',
 'M4 0L19 -6 14 -1 16 1 9 1 6 6Z','M3 1L19 -13 14 -4 24 -8 17 -2Z']
function crest(type,x,y,k=1,r=0){
  return place(mirror(P(crests[type],gold,ink,1.4)+P(facets[type],silk)+line('M7 1L14 -2',light,.9))+
    R(7,gold,2,indigo)+crystal(0,0,.77),x,y,r,k)
}
function handle(x,y,h,r=0,k=1){
  return place('<rect x="-4" y="0" width="8" height="'+h+'" rx="2" fill="'+indigo+'" stroke="'+gold+'" stroke-width="1.9"/>'+
    line('M-3 3l6 4 -6 4 6 4 -6 4M3 3l-6 4 6 4 -6 4 6 4',gold,1.35)+
    place(R(5,gold,2,ink)+crystal(0,0,.47),0,h),x,y,r,k)
}
function katana(p,c,a){
  const tip=[8,17,23,11,26][p]
  const top=['L4 -45','Q21 -44 10 -36','L11 -41 15 -41 5 -24','Q15 -54 8 -42L9 -39','Q22 -44 10 -36L12 -36'][p]
  const edge='M-10 33Q-9 -24 '+tip+' -57'
  return place(P('M'+tip+' -57'+top+'Q-4 -9 -5 33L-18 33Q-15 -23 '+tip+' -57Z',silver,ink,1.5)+
    line(edge,light,1.4)+line('M-12 27Q-8 -24 '+(tip-7)+' -46',a,2)+
    line('M-7 24Q-6 0 '+(tip-9)+' -39',gold,1.3)+
    (p%2?P('M-9 56Q-19 25 -54 18Q-34 22 -30 41Q-38 16 -20 50Z',silk,gold,1):'')+
    (c>1?P('M-4 12Q10 -19 7 -28Q12 -22 13 -15Q12 1 -4 12',silk)+line('M-6 18Q6 4 12 0',gold,1.6):'')+
    handle(-10,30,29)+crest(c,-10,30,.72,-4)+crystal(-9,15,.46,3)+place(glint,tip-6,-45),0,0,28+p*2+c*5)
}
function daggers(p,c){
  const blades=[
    'M0 -64Q-14 -33 -10 -8L-6 14H6L12 -15 7 -12Z',
    'M6 -64Q3 -48 -13 -29L-10 -4 -5 14H5Q-1 -10 10 -29Z',
    'M-3 -64L-8 -30 -12 -35 -9 -11 -14 -16 -5 14H5L12 -22 8 -23Z',
    'M4 -64L-15 -18 -11 0 -5 14H6L17 -14 11 -15Z',
    'M10 -63Q-11 -40 -13 -12L-6 14H6Q13 -5 18 -25L8 -18Z']
  const b=P(blades[p],silver,ink,2)+P('M0 -46L-8 -13 -1 13 7 -13Z',silk)+
    line('M0 -38L-4 -14 -1 6',light,1.2)+crystal(0,-11,.74)+handle(0,13,30)+crest(c,0,13,.8)
  return place(mirror(place(b,0,7,[37,33,43,34,42][p]+(c-1)*3,.99))+
    R(7,gold,2,ink)+crystal(0,0,.72)+place(glint,32,-32),0,-1)
}
const points=[
 'M0 -65L17 -45 13 -33 12 23H0Z',
 'M0 -65L11 -47 11 -19 19 -7 14 2 12 23H0Z',
 'M0 -65L17 -31 12 -21 16 -24 11 0 16 9 10 23H0Z',
 'M0 -65L15 -52 11 -39 16 -43 13 -12 20 -18 9 23H0Z',
 'M0 -65Q7 -48 17 -42L12 -18 19 -23 15 1 19 5 11 23H0Z']
function point(p){
  return mirror(P(points[p],silver,ink,1.6)+P('M0 -54L8 -38 6 3 9 16 0 21Z',indigo,gold,1.2))+
    P('M0 -48L4 -33 1 1 0 8 -2 -26 -4 -33Z',silk)+
    line('M-1 -44L-2 -32 -1 -19',light,1.3)+
    place(glint,0,-34,0,.7)+crystal(0,-7,.6)
}
function greatsword(p,c){
  return place(point(p)+handle(0,22,34)+crest(c,0,20,1.37)+crystal(0,1,.5),0,0,[17,24,32,12,26][p]+c*6)
}
function hammer(p,c){
  const head=[
    'M0 -48H26L31 -54 41 -50 45 -34 40 -15 31 -12 25 -18H0Z',
    'M0 -44L18 -43 24 -54 42 -43 49 -19 28 -11 20 -19H0Z',
    'M0 -49L16 -49 22 -44 26 -51 42 -46 47 -33 42 -14 33 -21 28 -13 13 -20H0Z',
    'M0 -45L18 -51 31 -52 44 -40 46 -21 37 -10 25 -17 18 -16 10 -12 0 -20Z',
    'M0 -44L23 -53 34 -49 45 -36 41 -18 30 -8 20 -18 13 -13 0 -17Z'][p]
  return place(handle(0,30,28)+P('M-5 -20H5V34L0 40 -5 34Z',gold,ink,1.4)+
    line('M0 -17V32',indigo,4)+crest(c,0,24,.62)+
    mirror(P(head,gold,ink,1.8)+P('M12 -33L27 -45 36 -40 39 -30 34 -21 28 -22Z',indigo)+
      P('M20 -33L29 -41 29 -25Z M32 -39L36 -31 32 -25Z',silk)+line('M37 -39L40 -32 37 -23',light,1.9))+
    place(R(18,gold,3,indigo)+R(14,silver,1.3)+
      radial(3+c,P('M0 -29L6 -18 0 -12 -6 -18Z',gold,ink,.8)+P('M0 -25L3 -18 0 -16 -3 -18Z',silk)),0,-33)+
    crystal(0,-33,1.63)+place(glint,-6,-41,0,1.3),0,2,[32,38,33,27,35][p]+(c-1)*3)
}
function spear(p,c){
  const sash=[
    'M0 -13Q-34 -7 -42 29L-29 20 -28 30Q-19 -5 0 -9',
    'M0 -15Q-46 -17 -53 10L-42 4 -38 13Q-26 -7 0 -9',
    'M0 -15C-34 2 -15 27 -47 37L-31 35 -35 42Q-8 42 -10 13L0 -12',
    'M0 -14C-34 -24 -19 -1 -54 6L-40 9 -50 13C-12 18 -35 -8 0 -9',
    'M0 -10Q-30 -9 -49 22L-37 17 -41 25Q-16 1 -8 5L-1 14Z'][p]
  return place(handle(0,27,33)+P('M-3 -19H3V34H-3Z',gold,ink,1.4)+
    line('M0 -12V33',indigo,2.7)+line('M-4 23H4M-4 19H4',light,2)+P(sash,silk,gold,1.15)+
    (c%2?place(P(sash,silk,gold,1),0,-1,27,.78):'')+place(point(p),0,-26,0,.6)+crest(c,0,-13,.92)+crystal(0,6,.53)+place(glint,-6,-48),0,0,35+p*2)
}
function bow(p,c,a){
  const arc=[
    'M-20 0Q-29 -23 -4 -40L18 -56 10 -42 16 -43Q-13 -22 -14 0Z',
    'M-20 0Q-34 -22 -14 -37L0 -43 24 -55 9 -35 -4 -32Q-20 -23 -14 0Z',
    'M-22 0Q-21 -37 -6 -36Q11 -35 16 -59L21 -48 25 -49Q2 -27 -7 -29L-14 0Z',
    'M-19 0L-26 -28 -10 -35 -7 -42 24 -56 7 -39 18 -43 -12 -25 -14 0Z',
    'M-21 0Q-39 -34 4 -44L17 -59 18 -45 25 -48Q18 -35 0 -35Q-24 -28 -14 0Z'][p]
  const tip=[18,24,16,24,17][p],angle=[34,28,45,31,36][p]
  const wing=P(arc,gold,ink,1.6)+line('M-18 -7Q-18 -36 2 -39L'+tip+' -54',a,3.2)+
    P('M-17 -8Q-29 -14 -36 -31L-31 -29 -31 -37Q-21 -27 -17 -8Z',silver,gold,1)+
    crystal(-17,-23,.51,22)+line('M'+tip+' -54L43 0',light,1)
  return place('<g>'+wing+'<g transform="scale(1 -1)">'+wing+'</g></g>'+
    line('M-44 0H45',gold,3)+line('M-45 0H38',light,1.3)+
    P('M-60 0L-38 -8 -42 0 -38 8Z M31 0L42 -5 53 -4 45 0 53 4 42 5Z',silk,light,1.3)+
    crest(c,-18,0,.95,-90)+place(glint,-50,0),0,0,angle)
}
function whip(p,c,a){
  const ribbons=[
    'M-22 13C62 56 59 -61 -3 -51C-60 -41 -48 1 3 -14',
    'M-22 13C-9 30 62 13 39 -32S-44 -42 -39 -16S16 6 13 -25',
    'M-22 13C-8 -34 21 6 44 -15C57 -30 3 -70 -26 -36C-50 -7 -13 1 -3 -22',
    'M-22 13C-3 32 20 44 41 15Q53 -17 10 -22C-48 -14 -34 -53 -7 -55Q23 -56 25 -41',
    'M-22 13C39 20 44 -11 30 -29C14 -61 -55 -47 -42 -16Q-35 5 -4 -9'][p]
  const tips=[[3,-14,60],[13,-25,15],[-3,-22,24],[25,-41,120],[-4,-9,63]]
  const thorns=[
    [[25,20,156],[42,-7,95],[32,-39,49],[-33,-39,320],[-40,-23,257]],
    [[22,14,155],[41,-4,115],[16,-52,17],[-10,-51,340],[-32,-36,310]],
    [[26,-8,181],[43,-29,55],[25,-44,26],[-1,-49,355],[-34,-18,267]],
    [[9,32,189],[25,30,154],[44,1,86],[-24,-48,330],[6,-54,7]],
    [[14,12,166],[32,1,128],[36,-14,84],[10,-45,18],[-17,-46,349],[-38,-36,313]]][p]
  const leaf=P(['M-5 1Q4 -3 8 -13L7 -4 4 2Z','M0 -13L5 -6 0 4 -5 -6Z','M0 0L-2 -10 3 -7 11 -14 5 0Z','M0 3L-8 -9 -1 -5 6 -13 5 0Z'][c],gold,ink,1)
  return line(ribbons,ink,11)+thorns.map(t=>place(leaf,...t)).join('')+
    line(ribbons,gold,8)+line(ribbons,indigo,5)+line(ribbons,a,3.6)+
    '<g stroke-dasharray="'+[3,9,1,5][c]+' 10">'+line(ribbons,light,1.5)+'</g>'+
    crystal(tips[p][0],tips[p][1],1.07,tips[p][2])+handle(-19,11,36,37)+crest(c,-19,11,1.05,38)+
    place(glint,20,p===3?30:-39,0,1.3)
}
function special(p,c,a,i){
  const count=[4,6,5,8,3][p]
  const orbit='<ellipse rx="62" ry="21" fill="none" stroke="'+gold+'" stroke-width="2"/>'
  const ring=R(46,gold,4,ink)+R(39,a,1.6)+R(35,silver,1.5)
  const crown=P('M0 -64L7 -46 0 -39 -7 -46Z',gold,ink,1.3)+crystal(0,-47,.75)+
    place(P(facets[c],gold),0,-44)
  const medallion=[
    radial(12,P('M0 -23L1.5 -18 0 -16 -1.5 -18Z',light))+line('M-8 -11L0 0 13 -9',gold,3)+crystal(0,0,.62),
    P('M-7 -17H7V-14L4 -12V-4Q23 9 7 17H-7Q-23 9 -4 -4V-12L-7 -14Z',indigo,light,2)+
      P('M-9 3Q-4 5 8 1Q16 13 5 15H-5Q-15 13 -9 3',silk)+place(glint,-6,8,0,.6),
    crystal(0,0,2.75,p%2*25)
  ][i%3]
  return place(ring+radial(count,crown)+radial(12,line('M0 -34V-28','#fcd789',2))+
    place(orbit,0,0,28)+place(orbit,0,0,-28)+
    R(25,gold,2,'url(#h)')+medallion+place(glint,-7,-13,0,1.6),0,0,(c-1)*9)
}
const forms={katana,daggers,greatsword,hammer,spear,bow,whip,special}
function gradient(id,tints){
  return '<linearGradient id="'+id+'" x2="1" y2=".35">'+tints.map((v,i)=>'<stop offset="'+i/(tints.length-1)+'" stop-color="'+v+'"/>').join('')+'</linearGradient>'
}
export function relicArt(family,index){
  const i=Number.isInteger(index)&&index>=0&&index<20?index:0
  if(!Object.hasOwn(forms,family))family='katana'
  const p=i%5,c=Math.floor(i/5),h=hues[family]
  const a='#'+stones[parseInt(h[i%h.length],16)]
  const svg='<svg width="160" height="160" viewBox="-72 -72 144 144" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">'+
    '<defs><radialGradient id="h"><stop stop-color="'+a+'"/><stop offset="1" stop-color="#080b20"/></radialGradient>'+
    gradient('g',metals[c].split(' '))+
    gradient('s',['#caebff','#fbfdff','#8298ba','#24395c','#bad5ef','#ffffff'])+
    gradient('v',[ink,a,light,a,indigo])+'</defs>'+
    '<rect x="-72" y="-72" width="144" height="144" fill="#080b1d"/>'+
    '<g opacity=".54">'+R(78,'none',0,'url(#h)')+'</g>'+
    '<g opacity=".37">'+R(68,gold,1.8)+R(54,a,.7)+R(51,gold,.8)+
    P('M-57 25Q-11 -12 42 -33Q-16 -2 -57 25M-34 30Q12 20 51 -24Q4 25 -34 30',a)+
    radial(4,line('M-29 -38h.35M-22 -35h.3M-36 -29h.45M-13 -42h.7M-13 -48h.3M-49 4h.5',light,1.5))+
    radial(8,P('M0 -67L2 -61 0 -56 -2 -61Z',gold))+'</g>'+
    place(glint,-38,-37,0,.7)+place(glint,42,26,0,.65)+place(glint,23,47,0,.47)+
    forms[family](p,c,a,i)+'</svg>'
  return 'data:image/svg+xml,'+encodeURIComponent(svg)
}

// One immutable image URL per catalog illustration for the lifetime of this
// document. Keeping this bounded cache alive also keeps restored BFCache pages
// and detached satchel rows valid; the browser releases it on document teardown.
const imageUrls=new Map()
const blobIcons=new Map()
let dataOnly=false
export function relicArtUrl(family,index){
  const i=Number.isInteger(index)&&index>=0&&index<20?index:0
  if(!Object.hasOwn(forms,family))family='katana'
  const key=family+':'+i
  if(imageUrls.has(key))return imageUrls.get(key)
  const data=relicArt(family,i)
  let url=data
  if(!dataOnly&&typeof document!=='undefined'&&typeof globalThis.URL?.createObjectURL==='function'&&typeof Blob==='function'){
    try{
      url=URL.createObjectURL(new Blob([decodeURIComponent(data.slice('data:image/svg+xml,'.length))],{type:'image/svg+xml'}))
      blobIcons.set(url,[family,i])
    }catch{
      // A browser without Blob URL support can still use the original image.
    }
  }
  imageUrls.set(key,url)
  return url
}

// Creation can succeed even when img-src forbids loading blob: images.
// Capture the non-bubbling image error without an inline event handler.
export function watchRelicImages(menu,cachedRows){
  menu.addEventListener('error',({target})=>{
    if(!blobIcons.has(target?.getAttribute?.('src')))return
    if(!dataOnly){dataOnly=true;imageUrls.clear()}
    const repair=root=>{
      for(const img of root.querySelectorAll('img[src^="blob:"]')){
        const icon=blobIcons.get(img.getAttribute('src'))
        if(icon)img.src=relicArtUrl(...icon)
      }
    }
    repair(menu)
    // Filtering can retain detached rows, including already-failed lazy images.
    for(const row of cachedRows()||[])if(!menu.contains(row))repair(row)
  },true)
}
