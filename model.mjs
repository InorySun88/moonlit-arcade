// Rebuild the shared hard-surface pieces. Sculta uses Z up. The scene uses Y up.
import { evalPipe, exportMesh } from 'sculta-3d'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const lathe = (rings, n=16) => 'revolve([' + rings.map(r => '('+r+')').join() + '],segs='+n+')'
const plate = (points,d) => 'extrude2d([' + points.map(p=>'('+p+')').join()+'], z0='+(-d/2)+', z1='+d+') | rot(90,0,0)'
const star = Array.from({length:16}, (_,i)=>{
  const a=i*Math.PI/8, r=i%2 ? .15 : i%4 ? .48 : 1
  return [r*Math.sin(a),r*Math.cos(a)]
})

// Processional armour. Draw the sections facing +Z in game space. Supply one
// segment per corner so Sculta retains the arris down the middle of each plate.
const pair=([x,z])=>'('+[+x.toFixed(6),+(-z).toFixed(6)]+')'
const loft=rows=>'loft(['+rows.map(([y,points])=>'('+y+',['+points.map(pair)+'])').join()+'],segs='+rows[0][1].length+')'
function armour(rows){
  return loft(rows.map(([y,w,f,b])=>[y,[
    [0,f],[.42*w,.84*f],[.78*w,.55*f],[.96*w,.27*f],[w,0],
    [.91*w,-.53*b],[.68*w,-.82*b],[.4*w,-.95*b],[0,-b],
    [-.4*w,-.95*b],[-.68*w,-.82*b],[-.91*w,-.53*b],[-w,0],
    [-.96*w,.27*f],[-.78*w,.55*f],[-.42*w,.84*f]
  ]]))
}
// The visor lip dips at the chin, then folds back towards the rivets.
function visor(rows,thickness){
  const strip=rows.map(([y,w,d,rise])=>[-1,-.68,-.31,0,.31,.68,1].map(u=>{
    const v=Math.abs(u)
    return '('+[u*w,-d*(1-.27*v-.65*v*v),y+v*rise].map(n=>+n.toFixed(5))+')'
  }))
  return 'sheet(['+strip.map(row=>'['+row+']')+'], t='+thickness+')'
}
const quill=[
  [0,.068,.03,0],[.16,.26,.11,.07],[.31,.52,.18,.15],[.402,.625,.19,.188],
  [.415,.495,.191,.19],[.427,.628,.192,.196],[.603,.69,.2,.21],[.617,.55,.199,.207],
  [.629,.679,.195,.205],[.785,.52,.155,.165],[.8,.418,.147,.153],
  [.812,.49,.14,.15],[.914,.25,.083,.088],[1,.008,.008,0]
]
function feather(kind,side){
  return loft(quill.map(([y,w,h,bend])=>{
    const bow=side*.647*Math.sin(Math.PI*y)
    const rib=kind==='rib',inset=kind==='inlay'
    if(inset){w*=.862;h*=.9}
    const top=bend+h
    if(rib)w=.098*w+.003
    const section=rib
      ? [[0,top+.062],[.8*w,top+.047],[w,top+.013],[.64*w,bend],[0,bend-.02],
         [-.64*w,bend],[-w,top+.013],[-.8*w,top+.047]]
      : [[0,top],[.57*w,top-.53*h],[w,bend],[.57*w,bend-.19*h],
         [0,bend-.39*h],[-.57*w,bend-.19*h],[-w,bend],[-.57*w,top-.53*h]]
    return [y,section.map(([x,z])=>[x+bow,z])]
  }))
}

// Both citadels use the same two-centred pointed arch. Width is specified as
// a half span. The spring line is 48% up. Keep all front planes at local Z=0
// so the successive archivolts and their reveals mate without double faces.
function lancet(w=1,h=1,x=0,y=0,n=8){
  const side=Array.from({length:n+1},(_,i)=>{
    const a=i*Math.PI/(3*n)
    return [w*(2*Math.cos(a)-1),h*(.48+.52*Math.sin(a)/Math.sin(Math.PI/3))]
  })
  return [[w,0],...side,...side.slice(0,-1).reverse().map(([u,v])=>[-u,v]),[-w,0]]
    .map(([u,v])=>[x+u,y+v])
}
function relief(edge,holes=[]){
  const path=list=>'['+list.map(p=>'('+p.map(v=>+v.toFixed(6))+')').join()+']'
  return 'extrude2d('+path(edge)+',holes=['+holes.map(path)+'],z0=-1,z1=0) | rot(90,0,0)'
}
const roundel=(x,y,w,h,n=12)=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n
  return [x+w*Math.sin(a),y+h*Math.cos(a)]
})
const trefoil=[0,1,2].map(i=>{
  const a=i*2*Math.PI/3
  return roundel(.253*Math.sin(a),.755+.069*Math.cos(a),.181,.05)
})
// Throne-room light, 20.8 by 93 m. The upper opening leaves five metal
// teeth above the long central drop. Each half-path starts and ends on axis.
const mirrorOpening=half=>[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])]
const crownLight=mirrorOpening([
  [0,.956],[.377,.852],[.649,.738],[.843,.618],[.881,.534],[.582,.513],
  [.664,.679],[.414,.59],[.331,.759],[.15,.644],[0,.833]
])
const dropLight=mirrorOpening([
  [0,.668],[.092,.493],[.217,.34],[.338,.222],[.363,.145],[.295,.078],[.162,.038],[0,.023]
])
const wingLight=[
  [.174,.527],[.506,.463],[.91,.49],[.914,.031],[.385,.032],[.452,.124],[.419,.247],[.288,.333]
]
// Fluted hanging metalwork. The side tails and the centre point are all
// modelled in the lower edge rather than discarded by a fragment shader.
const pennon='sheet(['+[0,.327,.766,1].map(t=>{
  const points=[.073,.136,.232,.156,.077,0,.077,.156,.232,.136,.073]
  return '['+points.map((v,i)=>{
    const depth=(.5-.5*Math.cos(i*Math.PI*.8))*(.151-.089*t)
    return '('+[(i-5)*.2,depth,v+(1-v)*t].map(n=>+n.toFixed(5))+')'
  })+']'
})+'], t=.021)'
const clusteredPier=loft([0,1].map(y=>[y,Array.from({length:16},(_,i)=>{
  const a=i*Math.PI/8,r=[1,.843,.623,.843][i%4]*(1-.05*y)
  return [r*Math.sin(a),r*Math.cos(a)]
})]))
const counterfort=loft([[0,1,1],[.242,1,1],[.294,.833,.864],[.516,.833,.864],
  [.556,.724,.692],[.75,.724,.692],[.791,.61,.54],[.929,.61,.54],[1,.476,.33]]
  .map(([y,w,d])=>[y,[[-w*.74,0],[w*.74,0],[w,.093],[w,d-.094],
    [w*.712,d],[-w*.712,d],[-w,d-.094],[-w,.093]]]))
// Projecting stone scroll with a matching raised fillet. Offset the centre
// line along its normals so both ribs follow the same shrinking spiral.
function scroll(width){
  const curve=[[0,1],[.018,.894],[.063,.774],[.133,.673],[.225,.6],[.346,.551],[.47,.532]]
  for(let i=0;i<=44;i++){
    const t=i/44,a=Math.PI*(.5-t*3.05),r=.269-.233*t
    curve.push([.612+r*Math.cos(a),.26+r*Math.sin(a)])
  }
  const edge=s=>curve.map(([x,y],i)=>{
    const a=curve[Math.max(0,i-1)],b=curve[Math.min(curve.length-1,i+1)]
    const dx=b[0]-a[0],dy=b[1]-a[1]
    const k=s*width*(1-.741*i/curve.length)/Math.hypot(dx,dy)
    return [x-dy*k,y+dx*k]
  })
  return relief([...edge(1),...edge(-1).reverse()])
}
// South curtain. The five sails share a wrist, with a raised ridge on each
// finger. Thicken a short strip of the same surface for the rolled gold hem.
function batWing(side,hem=false){
  const tips=[[.306,.334],[.873,.217],[1,-.245],[.769,-.565],[.466,-.758],[.147,-.813]]
  const rows=(hem?[.976,.988,1.003]:[.119,.213,.356,.567,.75,.92,1]).map(t=>{
    const row=[]
    for(let j=0;j<=30;j++){
      const i=Math.min(4,Math.floor(j/6)),u=j/6-i,bow=Math.sin(u*Math.PI)
      const a=tips[i],b=tips[i+1]
      const curl=Math.sin(t*Math.PI)
      const angle=(1-u)*Math.atan2(a[1],a[0])+u*Math.atan2(b[1],b[0])+.075*(1-t)
      const r=t*((1-u)*Math.hypot(...a)+u*Math.hypot(...b)+[.067,-.14,-.177,-.211,-.232][i]*bow)
      const x=side*r*Math.cos(angle),y=r*Math.sin(angle)
      const z=.016+.111*(1-t)+.043*curl*(1-.857*bow)+(hem?.007:0)
      row.push('('+[x,-z,y].map(n=>+n.toFixed(6))+')')
    }
    return '['+row+']'
  })
  return 'sheet(['+rows+'],t='+(hem?.009:.005)+')'
}
const halfMoon=relief([[0,.003],[.211,.029],[.425,.094],[.658,.225],[.836,.393],
  [.957,.611],[1,.82],[.956,1],[.903,.815],[.803,.672],[.681,.564],[.617,.607],[.611,.52],
  [.426,.432],[.367,.507],[.338,.398],[.14,.353],[0,.487]],
  [roundel(.651,.392,.059,.057),roundel(.332,.232,.079,.073),roundel(.851,.584,.036,.034)])
// The decanter and its applied flutes share the same turning template.
// Y=0 at the bronze drain, Y=42 at the suspension collar.
const carafe=[
  [2.12,0],[2.23,1.37],[2.91,2.84],[4.29,4.68],[6.43,6.79],
  [9.34,9.55],[11.52,11.93],[13.08,14.21],[14.23,16.87],
  [14.88,19.68],[15.05,22.57],[14.79,25.02],[13.92,27.31],
  [12.49,29.42],[10.34,31.26],[8.07,32.72],[6.32,34.12],
  [5.24,35.71],[4.65,37.64],[4.54,40.03],[4.84,42]
]
const pieces = {
  // Wardrobe dimensions in centimetres.
  buckle:'box(3.35,0.5,3.1) | bevel(all,0.14,2) | cut(box(2.6,1.2,2.35) | bevel(vertical,0.13,2))',
  link:'torus(0.54,0.115,segs=12) | scale(0.74,1.17,1) | rot(90,0,0)',
  jewel:lathe([[.02,-.58],[.75,-.14],[.78,.04],[.46,.36],[.24,.42]],8)+' | rot(90,0,0) | scale(1,1,1.55)',
  heel:lathe([[.78,0],[.81,.34],[.73,.44],[.69,3],[.84,5.2],[1.08,6.3],[1.56,7.25],[2.68,8.12],[2.76,9.16]],14),
  // Castle kit in metres. Put the same star in Yinling's fittings and in the architecture.
  star:plate(star,.045),
  moon:'cyl(1,0.13,segs=80) | cut(cyl(0.92,0.5,segs=80,at=(0.37,0.31,0))) | rot(90,0,0)',
  slab:'box(1,1,1) | bevel(all,0.032,1)',
  column:lathe([[.69,0],[.69,.12],[.61,.18],[.61,.22],[.55,.25],[.55,.38],[.49,.44],[.46,.46],[.45,.53],[.52,.55],[.52,.61],[.43,.66],[.405,.72],[.385,3.72],[.41,3.76],[.465,3.78],[.465,3.86],[.415,3.9],[.52,4],[.61,4.24],[.64,4.245],[.64,4.3],[.68,4.34],[.68,4.4]],16),
  rail:lathe([[.17,0],[.17,.065],[.13,.09],[.12,.165],[.086,.21],[.069,.31],[.09,.42],[.143,.51],[.14,.56],[.09,.63],[.077,.69],[.085,.74],[.157,.79],[.157,.825]],8),
  spire:lathe([[.38,0],[.38,.18],[.28,.22],[.31,.35],[.31,.48],[.22,.52],[.18,.7],[.25,.76],[.20,.84],[.045,1.57],[.062,1.62],[.01,1.82]],8),
  altar:lathe([[.78,0],[.78,.115],[.675,.14],[.67,.22],[.53,.29],[.49,.34],[.45,.79],[.49,.85],[.62,.91],[.62,.98],[.75,1.015],[.75,1.115],[.69,1.147]],12),
  cup:lathe([[.155,0],[.155,.025],[.125,.036],[.122,.07],[.077,.083],[.055,.168],[.07,.211],[.045,.28],[.042,.48],[.082,.50],[.055,.58],[.12,.605],[.175,.63],[.17,.676],[.14,.679],[.14,.655]],12),
  reredos:plate([[-.68,0],[.68,0],[.68,1.94],[.51,2.26],[.21,2.53],[0,2.85],[-.21,2.53],[-.51,2.26],[-.68,1.94]],.21),
  basin:lathe([[.01,.01],[.95,.01],[.95,.1],[.83,.16],[.65,.18],[.51,.26],[.4,.35],[.38,.48],[.63,.52],[.93,.58],[1.08,.72],[1.19,.81],[1.21,.89],[1.12,.92],[1.05,.83],[.85,.73],[.59,.68],[.01,.68]],24),
  urn:lathe([[.004,0],[.19,0],[.19,.03],[.13,.06],[.15,.1],[.24,.17],[.25,.23],[.15,.36],[.125,.52],[.17,.56],[.165,.58],[.13,.58],[.106,.49],[.08,.44],[.004,.43]],12),
  chain:'torus(0.072,0.014,segs=10) | scale(0.77,1.5,1) | rot(90,0,0)',
  // Avenue of Triumph. The bust is seated at Y=3, with the helm crest at 13.
  plinth:loft([[0,1],[.84,1],[1,.965]].map(([y,r])=>[y,[
    [-.68*r,r],[.68*r,r],[r,.68*r],[r,-.68*r],[.68*r,-r],[-.68*r,-r],[-r,-.68*r],[-r,.68*r]
  ]])),
  binding:armour([[0,1,1,1],[.69,1,1,1],[1,.98,.98,.98]]),
  keel:loft([[.025,.027,1.85],[.38,.208,1.913],[1.432,.238,1.854],[2.034,.243,2.064],
    [2.526,.273,2.142],[3.017,.281,2.232],[4.228,.398,2.511]].map(([y,w,z])=>[y,[
      [0,z],[.29*w,z-.074],[.62*w,z-.083],[w,z-.175],[.9*w,z-.485],
      [-.9*w,z-.485],[-w,z-.175],[-.62*w,z-.083],[-.29*w,z-.074]
    ]])),
  cuirass:armour([[0,2,1.72,1.38],[.24,2.06,1.79,1.44],[1.32,1.73,1.68,1.35],
    [2.08,1.74,1.69,1.37],[3.25,2.12,2,1.6],[4.27,2.61,2.17,1.67],[5.04,2.57,1.97,1.55],[5.53,1.38,1.28,1.08]]),
  fauld:armour([[0,1.85,1.804,1.49],[.111,1.87,1.815,1.5],[.528,1.878,1.928,1.515],
    [1.088,2.037,2.013,1.59],[1.707,2.244,2.109,1.633],[2.114,2.162,1.945,1.601]]),
  breastplate:armour([[0,1.96,1.96,1.59],[.21,2.16,2.08,1.65],[1.17,2.78,2.34,1.82],
    [1.64,2.81,2.28,1.81],[2.15,2.53,2.08,1.59],[2.82,1.21,1.21,1.2]]),
  pauldron:armour([[0,1.32,1.64,1.61],[.19,1.35,1.66,1.63],[1.32,1.18,1.48,1.49],
    [1.86,.82,1.13,1.07],[2.12,.46,.72,.68],[2.2,.12,.28,.25]]),
  gorget:armour([[0,1.83,1.78,1.5],[.18,1.84,1.73,1.48],[.42,1.55,1.48,1.33],
    [.98,1.39,1.26,1.21],[1.22,1.48,1.34,1.29]]),
  helm:armour([[0,1.34,1.68,1.41],[.11,1.35,1.69,1.45],[.38,1.23,1.4,1.36],
    [.8,.96,1.01,1.14],[1.08,.54,.61,.81],[1.16,.21,.28,.46]]),
  crest:plate([[-1.35,.02],[-.84,.78],[-.37,1.16],[.21,1.36],[.94,1.29],
    [1.47,.95],[1.09,.86],[.86,.23]],.22),
  cheek:visor([[0,.98,1.68,.52],[.43,.96,1.6,.34],[.98,1.07,1.48,.16],[1.4,1.24,1.56,.025]],.105),
  visorLip:visor([[0,.994,1.714,.52],[.081,.99,1.711,.485]],.085),
  visorSlit:visor([[0,1.12,1.525,.056],[.13,1.16,1.554,.012]],.047),
  pinion:feather('edge',1),rachis:feather('rib',1),pinionFace:feather('inlay',1),
  leftPinion:feather('edge',-1),leftRachis:feather('rib',-1),leftPinionFace:feather('inlay',-1),
  // Four primary rays distinguish the winged sun from the wardrobe star.
  sun:plate([[0,1],[.148,.149],[1,0],[.148,-.149],[0,-1.08],[-.148,-.149],[-1,0],[-.148,.149]],.078),
  sunRay:plate([[0,0],[.95,-.086],[1,.081],[.16,.047]],.078),
  // The return along the inside of this profile leaves the bell open.
  trumpet:lathe([[.068,0],[.074,.015],[.073,.03],[.046,.063],[.036,.114],
    [.031,.181],[.042,.35],[.066,.61],[.068,.85],[.1,1.09],[.134,1.28],
    [.178,1.41],[.239,1.54],[.31,1.64],[.395,1.73],[.392,1.749],
    [.363,1.75],[.283,1.661],[.211,1.559],[.154,1.433],[.102,1.297],[.064,1.12],[.027,.83]],24),
  ferrule:lathe([[.82,-.5],[.98,-.41],[1,-.17],[.89,-.13],[.89,.13],[1,.17],[.98,.41],[.82,.5]],14),
  eyelet:'torus(.159,.021,segs=20) | rot(90,0,0)',
  ratchet:'gear(14,module=.052,h=.116,bore=.077) | rot(90,0,0)',
  windlass:lathe([[.378,-.43],[.4,-.39],[.4,-.32],[.335,-.296],[.286,-.22],
    [.286,.22],[.335,.296],[.4,.32],[.4,.39],[.378,.43]],16)+' | rot(90,0,0)',
  grilleSpike:lathe([[.004,0],[.137,.34],[.11,.382],[.058,.414],[.058,.52]],6),

  // The two torsion engines. Y=0 on the rail denotes the arrow axis.
  gunBase:lathe([[1.1,0],[1.1,.16],[1.046,.2],[.984,.217],[.954,.282],[.799,.376],
    [.797,.573],[.838,.61],[.842,.698],[.742,.744],[.703,.79]],12),
  gunCheek:plate([[-.696,-.623],[-.503,-.385],[-.179,.095],[0,.181],[.192,.115],
    [.467,-.363],[.64,-.512],[.661,-.623]],.102),
  gunRail:plate([[-.183,.063],[-.183,-.153],[-.112,-.206],[.112,-.206],[.183,-.153],
    [.183,.063],[.088,.063],[.088,-.078],[-.088,-.078],[-.088,.063]],1.905)+' | move(0,.654,0)',
  arrowGuide:lathe([[.165,-.51],[.178,-.475],[.178,-.432],[.142,-.395],[.117,-.072],
    [.118,.246],[.139,.391],[.163,.406],[.18,.455],[.18,.498],[.163,.51]],16)+
    ' | cut(cyl(.071,1.15,segs=16)) | rot(90,0,0)',
  capstan:lathe([[.236,0],[.307,.012],[.341,.053],[.341,.099],[.304,.122],[.294,.181],
    [.319,.203],[.316,.232],[.225,.259],[.146,.269],[.116,.312],[.09,.322]],16),
  // A single twisted strand, repeated around each vertical bundle.
  skein:loft(Array.from({length:5},(_,j)=>{
    const a=j*.357
    return [(j-2)*.146,Array.from({length:8},(_,i)=>{
      const b=i*Math.PI/4
      return [.145*Math.sin(a)+.039*Math.sin(b),.145*Math.cos(a)+.039*Math.cos(b)]
    })]
  })),
  bowArm:loft([[0,.085,.091,0],[.206,.093,.129,.018],[.402,.079,.144,-.009],
    [.67,.071,.13,-.146],[.958,.059,.109,-.443],[1.25,.043,.088,-.758],
    [1.385,.042,.081,-.841],[1.474,.038,.061,-.807]].map(([y,h,w,z])=>[y,[
      [-h*.7,z+w],[h*.7,z+w],[h,z+w*.598],[h,z-w*.598],[h*.7,z-w],
      [-h*.7,z-w],[-h,z-w*.598],[-h,z+w*.598]
    ]])),
  pawlLink:'extrude2d([(-.021,.08),(.021,.08),(.043,.054),(.043,-.054),(.021,-.08),(-.021,-.08),(-.043,-.054),(-.043,.054)],'+
    'holes=[[(-.014,.06),(.014,.06),(.023,.043),(.023,-.043),(.014,-.06),(-.014,-.06),(-.023,-.043),(-.023,.043)]],'+
    'z0=-.009,z1=.009) | rot(90,0,0)',

  // Lower keep and clock tower. The vault, clerestory and flying arches
  // are solids with cut-through openings, including the trefoil tracery.
  volute:scroll(.073),scrollFillet:scroll(.018),
  spandrel:relief([[-1.2,0],...lancet().reverse(),[1.2,0],[1.2,1.07],[-1.2,1.07]]),
  ogive:relief(lancet()),
  slit:relief(lancet(1,1,0,0,3)),
  archivolt:relief([...lancet(1.084,1.041),...lancet(.988,.995).reverse()]),
  giltRib:relief([...lancet(1.019,1.012),...lancet(.997,1.001).reverse()]),
  tracery:relief(lancet(),[lancet(.239,.482,-.568,.052,4),lancet(.239,.482,.568,.052,4),lancet(.251,.595,0,.052,4),...trefoil]),
  regalLight:relief(lancet(),[crownLight,dropLight,wingLight,wingLight.map(([x,y])=>[-x,y]).reverse()]),
  trefoil:relief(roundel(0,.755,.457,.123,20)),
  clusteredPier,counterfort,
  abacus:lathe([[.79,0],[.89,.071],[.89,.195],[.811,.266],[.829,.326],
    [.972,.626],[1,.672],[1,.782],[.931,.847],[1,.901],[1,1]],8),
  flyer:relief([[0,0],[.034,0],[.092,.19],[.189,.367],[.344,.52],[.549,.666],
    [.788,.75],[1,.783],[1,1],[.732,.869],[.413,.679],[.195,.518],[0,.294]],
    [lancet(.034,.12,.101,.272),lancet(.043,.085,.769,.761),lancet(.047,.126,.899,.799)]),
  flyerCap:relief([[0,.277],[.195,.504],[.413,.664],[.732,.85],[1,.987],[1,1.033],
    [.732,.896],[.413,.706],[.195,.545],[0,.324]]),
  lancetHood:relief([[-1,0],[0,.896],[1,0],[.89,.224],[0,1.139],[-.89,.224]]),
  cornerShaft:lathe([[1,0],[1,.106],[.943,.121],[.909,.139],[.894,.607],
    [.938,.616],[.938,.645],[.898,.655],[.873,.91],[.926,.943],[.992,.963],[.992,1]],8),
  pinnacle:lathe([[1,0],[1,.038],[.892,.071],[.643,.293],[.59,.334],[.614,.359],
    [.587,.378],[.504,.437],[.314,.602],[.119,.83],[.066,.927],[.019,1]],8),
  crownMark:relief([[-1,.737],[-.64,.446],[-.448,.805],[-.257,.524],[0,1],
    [.257,.524],[.448,.805],[.64,.446],[1,.737],[.744,.124],[.744,0],[-.744,0],[-.744,.124]]),
  brokenBlade:relief([[-.142,0],[.142,0],[.175,.476],[.118,.553],[-.014,.477],[-.161,.627]]),
  bladeTip:relief([[-.158,.736],[-.02,.588],[.161,.69],[0,1]]),
  escutcheon:relief([[-1,.949],[-.499,.912],[0,1],[.499,.912],[1,.949],[.927,.522],
    [.741,.277],[.327,.098],[0,0],[-.327,.098],[-.741,.277],[-.927,.522]]),
  pennon,
  dialRim:'pipe(1,.885,.115,segs=32) | rot(90,0,0)',
  // Split ogival leaves, their appliqué and the basalt beaks facing the bridge.
  moonLeaf:relief([[0,0],...lancet().slice(0,10)]),
  batWing:batWing(1),leftBatWing:batWing(-1),batHem:batWing(1,true),leftBatHem:batWing(-1,true),
  halfMoon,
  thorn:relief([[0,0],[.174,.057],[.278,.197],[.267,.321],[.133,.477],[.078,.601],[.111,.734],
    [.211,.837],[.416,.89],[.458,1],[.526,.901],[.727,.87],[.876,.774],[.986,.599],[.869,.67],
    [.911,.527],[.766,.612],[.781,.492],[.675,.586],[.634,.676],[.513,.718],[.411,.691],
    [.369,.615],[.417,.512],[.559,.382],[.609,.26],[.586,.136],[.487,.036],[.297,0]],
    [roundel(.451,.229,.069,.11)]),
  garnet:armour([[0,.012,.031,.028],[.361,.826,.607,.592],[.505,1,.758,.663],
    [.608,.979,.764,.586],[.847,.497,.394,.301],[1,.017,.022,.013]]),
  ravenBill:loft([[0,.028,1.76,1.648],[.168,.113,1.812,1.497],[.391,.341,1.697,.944],
    [.502,.519,1.612,.049],[.763,.648,1.382,-.394],[1.028,.473,.831,-.318],[1.154,.232,.449,-.09]]
    .map(([y,w,f,b])=>[y,[[0,f],[.36*w,f*.95+.05*b],[w,f*.564+.436*b],[.918*w,b],
      [0,b-.028],[-.918*w,b],[-w,f*.564+.436*b],[-.36*w,f*.95+.05*b]]])),
  lampBell:lathe([[.027,.002],[.338,.002],[.351,.04],[.271,.079],[.223,.172],
    [.14,.226],[.123,.264],[.137,.275],[.103,.301],[.029,.323]],12),
  // Scarlet Cellar.
  carafe:lathe(carafe,48),
  carafeRib:loft(carafe.map(([r,y])=>{
    const w=.061+.013*r
    return [y,[[0,r+1.5*w],[w,r+.6*w],[w,r-.42],[-w,r-.42],[-w,r+.6*w]]]
  })),
  wineDrop:lathe([[.02,0],[.44,.041],[.767,.128],[.933,.238],[1,.36],
    [.934,.476],[.712,.597],[.371,.717],[.154,.853],[.119,1]],24),
  // Turn back inside the lip, leaving a true depression for the wine.
  winePan:lathe([[.41,-1],[.44,-.92],[.46,-.78],[.56,-.64],[.87,-.43],
    [.947,-.31],[.947,-.195],[.991,-.144],[1,-.074],[.985,0],[.94,0],
    [.926,-.108],[.829,-.207],[.44,-.29],[.01,-.29]],48),
  vineCrest:relief(mirrorOpening([[0,1],[.132,.813],[.074,.488],[.27,.281],
    [.49,.214],[.597,.313],[.436,.373],[.591,.563],[.781,.427],[.88,.24],
    [1,.172],[1,.027],[.36,.037],[0,0]]),[roundel(0,.233,.156,.11)]),
  cellarBat:loft([[0,.067,.36,.31],[.17,.51,.83,.46],[.33,.665,1.13,.487],
    [.474,.803,1.184,.57],[.566,.942,.811,.733],[.73,1,.636,.814],
    [.882,.82,.435,.707],[1,.24,.17,.29]].map(([y,w,f,b])=>[y,[
      [0,f],[.28*w,.924*f],[.47*w,.468*f],[.8*w,.562*f],[w,0],
      [.69*w,-.855*b],[0,-b],[-.69*w,-.855*b],[-w,0],[-.8*w,.562*f],
      [-.47*w,.468*f],[-.28*w,.924*f]
    ]])),
  cellarEar:loft([[0,.42,.07],[.24,.54,.193],[.547,.387,.267],[.85,.149,.193],[1,.02,.051]]
    .map(([y,w,d])=>[y,[[0,-.022],[w*.81,d],[w,d*.63],[.63*w,-d*.8],
      [0,-d*.954],[-.63*w,-d*.8],[-w,d*.63],[-w*.81,d]]]))
}
const shapes={}
for(const [name,code] of Object.entries(pieces)){
  const script='part = '+code
  const result=await evalPipe(script, {strict:true})
  const stats=result.parts?.part
  assert(result.ok && stats?.watertight && stats.consistent_winding && !stats.degenerate_faces, name+' '+result.text)
  const stl = Buffer.from(await exportMesh(script,'stl',{strict:true}))
  const vertices=[], indices=[], ids=new Map()
  for(let i=0;i<stl.readUInt32LE(80);i++) for(let j=0;j<3;j++){
    const k=96+i*50+j*12
    const p=[stl.readFloatLE(k),stl.readFloatLE(k+8),-stl.readFloatLE(k+4)].map(n=>+n.toFixed(6))
    const key=p.join()
    if(!ids.has(key)){ ids.set(key,vertices.length/3); vertices.push(...p) }
    indices.push(ids.get(key))
  }
  console.log(name,stats.tris,'triangles')
  shapes[name]=[vertices,indices]
}
writeFileSync('dist/sculta.json',JSON.stringify(shapes))
