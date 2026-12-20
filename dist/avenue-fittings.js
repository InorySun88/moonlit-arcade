import * as T from './vendor/three.js'
import {studies} from './avenue-studies.js'
import {halls} from './avenue-plan.js'
import {craft} from './avenue-craft.js'
import {front} from './outer-gate.js'
import {PI,sin,cos,V,tube,grid} from './geometry.js'

function fittings(layout,occupied){
  const bays=new Map(),suspended=new Map()
  const machinery=[...layout.batteries,...layout.shortcuts.map(g=>g.horn),layout.escapement.base]
  for(const e of layout.walls){
    if(e.shortcut||e.port||e.exit)continue
    for(const cell of [e.cell,e.other]){
      if(!cell||cell.bridgeGate||cell===e.cell&&occupied.has(e))continue
      if(cell.u===79&&(cell.v===29||cell.v===30))continue // Both ends of the cliff winch.
      const {id}=cell
      if(!bays.has(id))bays.set(id,[])
      const r=e.angle+(cell===e.other?PI:0)
      if(machinery.some(g=>{
        const dx=g.x-e.x,dz=g.z-e.z
        const d=dx*sin(r)+dz*cos(r),u=dx*cos(r)-dz*sin(r)
        return d>=0&&d<2.53&&Math.abs(u)<3.98
      }))continue
      const face={edge:e,cell,r,x:e.x,z:e.z,shared:!!e.other}
      // The 1.04 m lip opposite a cut belongs to the landing. In these four
      // studies the return hangs on the wall above the climb.
      if(cell.cut&&(cell.cut.dx*e.nx||cell.cut.dz*e.nz)){
        if([191,198,216,246].includes(id))suspended.set(id,{...face,hanging:true})
      }else bays.get(id).push(face)
    }
  }
  const result=[]
  for(const {id,cells} of layout.zones.values()){
    const [surround,main,other,left,right,...tools]=studies[id]
    if(id===34||id===65||id===66){
      result.push({id,cell:cells[0],inlay:main})
      continue
    }
    const faces=bays.get(id)
    // Prefer flat landings and outward faces over shared walls.
    // Keep both armillaries near the middle of the north parapet.
    const mid=id===117||id===298?cells[cells.length-cells[0].zone.d/2-1]:cells[Math.floor(cells.length/2)]
    // Keep the rope and its counterweight opposite, and the two blind windows on the east.
    const wallCost=b=>id===179?(Math.abs(sin(b.r))>.5?400:cos(b.r)>.5?200:0):id===198&&sin(b.r)>-.5?200:0
    const cost=b=>wallCost(b)+(b.cell.above?10:0)+(b.shared?8:0)+
      (b.cell.steps?100:0)+Math.hypot(b.x-mid.x,b.z-mid.z)
    faces.sort((a,b)=>cost(a)-cost(b))
    const chosen=[]
    const separation=b=>Math.min(...chosen.map(a=>Math.hypot(a.x-b.x,a.z-b.z)))
    while(faces.length||chosen.length===1&&suspended.has(id)){
      // Keep the principal pair together, then use the far walls as work stations.
      if(chosen.length>=2)faces.sort((a,b)=>separation(b)-separation(a))
      const b=chosen.length===1&&suspended.has(id)?suspended.get(id):faces.shift()
      // The south wall of Silent Drums is crossed by an exterior cornice.
      if(id===9&&b.x> -33)continue
      if(id===0&&Math.abs(sin(b.r))<.9)continue
      if(!b.hanging&&separation(b)<7.5)continue
      const n=chosen.length
      const motif=id===0?(b.x>0?other:main):n===0?main:n===1?other:'tools'
      const pair=n<2?[left,right]:tools.slice(2*n-4,2*n-2)
      chosen.push(b)
      result.push({...b,id,motif,surround,left:pair[0],right:pair[1],primary:n===0||id===0})
      if(chosen.length===2+tools.length/2)break
    }
  }
  return result
}

const gold=0xffcb73,brass=0xb67539,iron=0x333242,steel=0xc6cedc,oak=0x713920,ivory=0xffedc5
const sides=[-1,1]

export function furnishAvenue(parts,occupied){
  const {layout,put,kit:k,m,cube,drum,cap,disc,ring,lanterns}=parts
  const rim=new T.TorusGeometry(1,.041,4,20)
  const link=new T.TorusGeometry(1,.186,4,10)
  const flank=craft(parts,rim,link)
  const outline=new T.Shape().moveTo(-.41,0).lineTo(.41,0).lineTo(.638,1.831)
    .lineTo(.427,2.262).lineTo(-.427,2.262).lineTo(-.638,1.831).closePath()
  const casket=new T.ExtrudeGeometry(outline,{depth:.42,bevelSize:.046,bevelThickness:.047,bevelSegments:1})
  const crook=tube([[0,0,0],[0,.542,0],[0,.717,.14],[0,.717,.41],[0,.601,.518]],.048,5,11)
  const plume=tube([[0,0,0],[0,.181,0],[.138,.283,-.087],[.32,.186,-.143],[.471,.051,-.153]],.063,5,11)
  const swag=grid(18,4,(u,v)=>[2*u-1,v*.41-.574*sin(u*PI),.079*sin(u*29+v*.62)])
  const torn=grid(16,6,(s,t)=>[2*s-1,t+(1-t)*(.439*Math.abs(s-.5)+.137*sin(39*s)),.071*sin(s*11+t)])
  const sabre=new T.ExtrudeGeometry(new T.Shape()
    .moveTo(-.072,0).quadraticCurveTo(-.047,.683,.19,1)
    .quadraticCurveTo(.183,.79,.116,.526).lineTo(.071,0).closePath(),
    {depth:.047,bevelSize:.015,bevelThickness:.013,bevelSegments:1,curveSegments:7})
  const curtains=sides.map(sign=>grid(14,14,(s,t)=>{
    const pinch=sin(PI*t)
    return [sign*(.734+.432*pinch)+(.144+.457*(1-pinch))*(2*s-1),1.114+2.592*t,.738+.108*cos(s*PI*8)]
  }))
  // Broken bell has an open wedge, with daylight through the actual casting.
  const split=grid(24,8,(u,v)=>{
    const a=.149+u*(PI*2-.292)+.123*sin(17*v),r=.513+.131*(1-v)**6-.131*v-.276*v**9
    return [r*sin(a),v*1.181,r*cos(a)]
  })
  const dressed=new Map()
  parts.fitted=(edge,cell)=>cell.id===63||cell.id===45&&!!edge.nz||dressed.get(edge)?.has(cell)
  const metal=m.bronze
  // The solar crest clears both moving leaves of the south gate.
  const south=front(put,0,0,11.4,PI)
  south(disc,m.edge,0,6.44,1.01,.867,.867,1,0x113438)
  south(ring,metal,0,6.44,1.06,.864,.864,1.51,gold)
  south(k.sun,metal,0,6.44,1.12,.707,.707,.8,gold)
  for(let i=0;i<24;i++){
    const t=i*PI/12
    south(cube,metal,1.103*sin(t),6.44+1.103*cos(t),1.016,.082,i%2?.47:.79,.09,brass,0,0,-t,47)
  }
  for(const {id,cell,edge,x,z,r,motif,inlay,surround,left,right,primary,hanging} of fittings(layout,occupied)){
    const crypt=id>=193&&id<=220,east=id===1||id>=89&&id<=117||id>=231&&id<=248||id>=298
    const prison=id>=279&&id<=297
    const enamel=crypt?0x355053:prison?0x333047:east?0x163963:id>=118?0x651927:0x13514b
    const silk=id===43?0x17584d:id===132?0x383661:id===126||id===268?0xa32434:crypt?0x34505a:prison?0x601828:east?0x285c96:surround==='watch'?0x185046:surround==='vault'?0x681a33:0xa5273b
    const light=crypt?0x6fffee:east?0xffbd62:0xff9737
    if(inlay){
      // The open crossing and the two retractable decks have no fixed perimeter.
      for(const t of cell.zone.cells){
        if(t.bridgeGate)continue // The moving leaf and its piers are built with the siege engines.
        const y=t.h+.074
        put(ring,metal,t.x,y,t.z,1.53,1.53,.1,gold,0,-PI/2)
        if(id===34&&Math.abs(t.x)<.01)put(k.star,m.glow,t.x,y+.018,t.z,.29,.29,.036,light,0,-PI/2)
        put(inlay==='mirror'?disc:inlay==='ivory'?k.sun:k.star,metal,t.x,y+.009,t.z,1.34,1.34,.045,inlay==='mirror'?0x6698ae:ivory,0,-PI/2)
      }
      continue
    }
    if(!dressed.has(edge))dressed.set(edge,new Set())
    dressed.get(edge).add(cell)
    // Leave a 1.26 m apron plus body clearance at both ends of open street bays.
    // Several adjacent openings may share one map marker.
    const crossStreet=primary&&!cell.h&&!halls.has(id)&&sides.some(s=>{
      const next=layout.at(cell.x+edge.nz*s*7.6,cell.z+edge.nx*s*7.6,0)
      return next?.h===0&&next.id!==id&&!halls.has(next.id)&&
        !layout.walls.some(w=>w.cell===cell&&w.other===next||w.other===cell&&w.cell===next)
    })
    const scale=crossStreet?.76:1
    // The ceremonial stair has a wider tread. Recess fittings into the
    // parapet here so that the full 5.61 m stair, including its outer lanes, stays clear.
    const reach=motif==='bell'?1.676:motif==='star'?1.701:
      ['water','fire','candle','clock'].includes(motif)?1.501:1.393
    const depth=cell.steps?.some(step=>step.width>5)?.592/(reach-.354):scale
    const inset=d=>.354+(d-.354)*depth
    const face=front(put,x,cell.h,z,r)
    // Include the over-the-shoulder camera behind the opposite tile. In a
    // two-bay hall the view back to a lit workbench can be over 17 m.
    const bays=Math.max(cell.zone.w,cell.zone.d)
    const roomRange=halls.has(id)?Math.min(24,4.25+7.6*bays):id<65?17.5:24
    const p=(g,mat,u,v,w,sx,sy,sz,c,ry,rx,rz,range=25)=>{
      if(range<=38)range=Math.min(range,roomRange,Math.max(sx,sy,sz)<.224?11.3:25)
      face(g,mat,u*scale,v*scale,inset(w),sx*scale,sy*scale,sz*depth,c,ry,rx,rz,range)
    }
    const box=(u,y,d,w,h,b,c,mat=metal,roll=0)=>p(cube,mat,u,y,d,w,h,b,c,0,0,roll,24)
    const round=(u,y,d,w,h,c,mat=metal)=>p(drum,mat,u,y,d,w,h,w,c,0,0,0,24)
    const hoop=(u,y,d,s,c=gold,angle=0,tilt=0)=>p(rim,metal,u,y,d,s,s,s,c,angle,tilt,0,23)
    const badge=(g,u,y,d,w,h,c=gold)=>p(g,metal,u,y,d,w,h,.065,c,0,0,0,19)
    const colours={silk,enamel,light}
    const flatCoffin=motif==='coffin'&&[202,204,209].includes(id)
    const tall=motif==='throne'||motif==='tablet'||motif==='coffin'&&!flatCoffin
    const bench=['chain','weight','scale','gear','wheel','drum','bell','tack','coin'].includes(motif)
    const wide=flatCoffin||id===235&&primary||id===299&&primary||['spear','blade','sword','axe','tack','shield','horn','bow','black','helm','flag','vial','bone'].includes(motif)
    const paired=motif==='throne'&&(id===254||id===262)
    const span=paired?2.891:motif==='tools'?2.76:wide?2.94:tall?1.65:2.12
    // Anchor to the existing parapet, clear of the centre line even on paired flights.
    const D=.84
    const radius=(inset(reach)-.332)*.5
    const a=x+(.332+radius)*sin(r),b=z+(.332+radius)*cos(r)
    const half=primary?2.88*scale:motif==='tools'?1.482:motif==='wing'||motif==='raven'?1.373:span*.5+.024
    if(hanging){
      for(const s of sides){
        box(s*1.154,1.956,.241,.143,3.91,.172,iron,m.edge)
        p(cap,metal,s*1.154,4.053,.237,.135,.381,.139,gold)
        box(s*1.154,3.671,.411,.097,.134,.709,brass)
      }
      box(0,3.733,.574,2.688,.172,.224,brass)
      if(motif==='bell'){
        chain(0,3.574,3,.552)
        p(k.lampBell,metal,0,2.442,.552,1.162,2.382,1.162,brass)
        round(0,2.341,.561,.091,.193,iron)
      }else if(motif==='candle'){
        box(0,2.218,.514,2.339,.171,.458,0x887d7a,m.edge)
        for(let j=-3;j<=3;j++)taper(j*.257,2.303,.594,.769-.129*Math.abs(j))
        lanterns.push(V(a,cell.h+2.926,b))
      }else for(const s of [-1,0,1]){
        const n=6+s
        chain(s*.552,3.563,n,.584)
        const y=3.497-n*.163
        if(motif==='weight')round(s*.552,y,.579,.179,.395,s?brass:iron)
        else hoop(s*.552,y,.592,.163,steel)
      }
      continue
    }
    layout.block(a,b,Math.abs(sin(r))>.5?radius:half,Math.abs(cos(r))>.5?radius:half,4.4).layer=cell.h
    if(motif==='tools'){
      flank(p,-1,left,colours,.796)
      flank(p,1,right,colours,.796)
      box(0,.036,D,span,.073,.823,enamel,m.edge)
      box(0,.073,1.249,span,.039,.061,gold)
      for(const u of [-1.445,1.445]){
        box(u,1.174,.482,.072,2.348,.117,brass)
        p(cap,metal,u,2.476,.488,.093,.297,.093,gold)
      }
      box(0,2.239,.482,2.89,.056,.103,gold)
      badge(k.star,0,2.231,.561,.193,.223)
      continue
    }
    const base=wide?oak:enamel
    if(primary&&motif==='crown'&&[13,27,136,138,148,252,276].includes(id)){
      p(k.plinth,m.edge,0,0,.844,.939,.922,.467,0x9a8d84)
      box(0,.253,1.318,1.646,.079,.055,brass)
      badge(k.star,0,.592,1.323,.211,.261)
    }else if(motif==='throne'){
      box(0,.071,D,span,.142,1.042,iron,m.edge)
      box(0,.214,.817,span-.137,.143,.937,0x978580,m.edge)
      box(0,.128,1.361,span,.051,.039,gold)
    }else if(tall){
      for(const [y,w,h] of [[.16,1.69,.32],[.53,1.43,.47],[.9,1.62,.25]])box(0,y,D,w,h,.78,crypt?iron:0x91827c,m.edge)
      for(const s of sides)box(s*.681,.534,1.234,.058,.49,.055,brass)
      badge(k.star,0,.54,1.253,.166,.201)
    }else if(bench){
      for(const s of sides){
        const a=s*(span*.5-.167)
        box(a,.496,D,.176,.991,.589,oak,m.edge)
        for(const y of [.118,.841]){
          box(a,y,D,.227,.16,.665,brass)
          round(a,y,1.201,.039,.061,gold)
        }
        box(a*.602,.57,.78,.12,1.028,.176,oak,m.edge,-s*.807)
      }
      box(0,.29,.683,span-.246,.134,.161,oak,m.edge)
      if(motif==='coin'||motif==='tack'){
        for(const s of sides){
          box(s*span*.201,.541,.863,span*.391,.664,.621,oak,m.edge)
          box(s*span*.201,.541,1.184,span*.348,.582,.029,enamel,m.plain)
          hoop(s*.146,.573,1.246,.077)
        }
      }
    }else if(!wide){
      round(0,.14,D,.454,.28,enamel,m.edge)
      round(0,.531,D,.295,.74,brass)
      for(const h of [.26,.78])round(0,h,D,.386,.096,gold)
      for(const side of sides)box(side*.401,.667,D,.078,.921,.213,brass,metal,-side*.918)
    }else for(const sign of sides){
      const u=sign*(span/2-.124)
      box(u,.51,D,.21,1.01,.57,base,m.edge)
      box(u,.12,D,.28,.24,.71,brass)
      box(u,.8,D,.26,.073,.66,gold)
    }
    if(wide&&!bench)box(0,.36,D,span-.22,.19,.52,base,m.edge)
    if(motif!=='throne'){
      box(0,.99,D,span,.14,.84,base,m.edge)
      box(0,1.078,D,span+.046,.047,.86,gold)
    }
    if(wide&&!flatCoffin&&motif!=='bell'&&motif!=='flag'){
      for(const s of sides){
        box(s*1.33,1.98,.65,.136,1.94,.19,oak,m.edge)
        p(cap,metal,s*1.33,3.13,.65,.154,.39,.154,gold)
      }
      for(const y of [1.48,2.79])box(0,y,.68,2.76,.143,.174,brass)
    }
    function lamp(u,y){
      round(u,y+.08,1,.132,.16,brass)
      round(u,y+.305,1,.084,.32,light,m.glow)
      p(cap,metal,u,y+.535,1,.145,.19,.145,gold)
    }
    function banner(u,y,w,h,tint=silk,device=k.sun){
      const cloth=[74,150,164,176,273].includes(id)?torn:k.pennon
      box(u,y,.62,w*2.4,.071,.093,gold)
      p(cloth,metal,u,y-h,.64,w,h,.34,brass)
      p(cloth,m.plain,u,y-h+.068,.67,w*.92,h-.078,.34,tint)
      for(const s of sides)badge(k.star,u+s*w*.529,y-h*.18,.728,w*.093,w*.151)
      if(device)badge(device,u,y-h*(device===k.crownMark?.507:.38),.71,w*.61,w*.65)
      else for(const s of sides)box(u+s*w*.821,y-h*.357,.716,.031,h*.66,.032,brass)
    }
    function blade(u,y,h,kind,roll=0,broken=false){
      const pole=kind==='spear'||kind==='axe'
      const piece=(g,x,v,z,w,b,d,c,a=0)=>p(g,metal,u+x*cos(roll)-v*sin(roll),y+x*sin(roll)+v*cos(roll),z,w,b,d,c,0,0,roll+a,24)
      if(pole){
        piece(cube,0,h*.414,.9,.069,h*.829,.073,oak)
        if(kind==='axe'){
          for(const s of sides)piece(k.moon,s*.101,h*.836,.935,.162,.266,.083,steel,s*PI/2)
          piece(cube,0,h*.853,.957,.094,.507,.092,brass)
        }else{
          piece(cap,0,h*.897,.91,.128,h*.213,.089,steel)
          piece(cube,0,h*.779,.912,.134,.062,.114,gold)
          if(id===85||id===160&&u){
            piece(k.moon,-.058,h*.754,.978,.205,.251,.079,steel,PI)
            piece(k.thorn,.091,h*.691,.972,.147,.227,.064,brass)
          }
        }
        if(id===122||id===121||id===67)piece(k.pennon,0,h*.462,.956,.123,h*.29,.163,silk)
      }else{
        piece(cube,0,h*.128,.938,.098,h*.251,.083,iron)
        for(let i=1;i<4;i++)piece(cube,0,h*i*.056,.976,.105,.024,.034,brass,.215)
        piece(cube,id===267&&u?.087:0,h*.25,.97,id===267&&u?.244:.429,.072,.142,gold,id===267&&u?-.277:0)
        if(id===33)piece(sabre,0,h*.251,.946,.863,h*.748,1,steel)
        else piece(k.brokenBlade,0,h*.251,.974,.54,h*.756,.091,steel)
        if(!broken&&id!==33)piece(k.bladeTip,0,h*.251,.974,.54,h*.756,.091,steel)
        else if(broken)piece(cube,0,h*.68,.975,.149,.029,.031,ivory,-.39)
        piece(k.star,0,h*.252,1.062,.094,.111,.117,gold)
      }
      piece(drum,0,.076,.9,.074,.147,.087,gold)
    }
    function dial(u,y,d,s){
      p(disc,m.edge,u,y,d,s,s,1,id===246?0x6a352b:id===240?0x94c5db:enamel)
      hoop(u,y,d+.032,s)
      for(let i=0;i<12;i++){
        const t=i*PI/6
        box(u+sin(t)*s*.82,y+cos(t)*s*.82,d+.06,.042,s*(i%3?.106:.23),.043,gold,metal,-t)
      }
      const hands=id===99?[0]:id===101?[u<0?-.174:.174,1.573]:id===248?[.91,-1.48]:id===237?[0,PI/2]:id===240?[1.91]:id===246?[-.773]:[-.91,1.48]
      for(const t of hands){
        const h=id===246?1.855:id===236||id===240?1.431:id===99?.969:.76
        box(u+sin(t)*s*h*.41,y+cos(t)*s*h*.41,d+.113,id===240?.106:.059,s*h,.049,id===240?iron:id===8?gold:id===246?0xb36335:ivory,metal,-t)
      }
      badge(k.sun,u,y,d+.16,.153*s,.153*s)
    }
    function chain(u,y,n,d=.95){
      for(let i=0;i<n;i++)p(link,metal,u,y-i*.163,d,.058,.098,.081,i%3?brass:steel,i%2?1.04:0,0,0,14)
    }
    function taper(u,y,d,h,c=ivory){
      round(u,y+h/2,d,.047,h,c,m.plain)
      round(u,y+.051,d,.081,.086,brass)
      p(cap,m.glow,u,y+h+.094,d,.058,.19,.062,light)
    }
    function helmet(u,y,d,tint,crest=true){
      p(k.cheek,metal,u,y,d,.219,.218,.219,tint)
      p(k.helm,metal,u,y+.263,d,.229,.221,.203,tint)
      p(k.visorLip,metal,u,y,d,.224,.224,.222,brass)
      p(k.visorSlit,m.plain,u,y+.287,d,.226,.187,.221,0x17141e)
      p(k.crest,metal,u,y+.377,d,.178,.201,.17,gold,PI/2)
      if(crest)for(const s of sides)p(plume,m.plain,u,y+.594,d,.59,.89,1,id===286?(u?silk:ivory):silk,s<0?PI:0,0,s*.174)
    }
    function wings(y,tint=gold){
      for(const s of sides){
        if(id===130&&s>0||id===132&&s<0||id===291&&s<0)continue
        if(id===169){
          p(s>0?k.batWing:k.leftBatWing,metal,s*.113,y+.669,.751,1.214,1.174,.557,0x8c3348)
          p(s>0?k.batHem:k.leftBatHem,metal,s*.113,y+.669,.783,1.214,1.174,.557,brass)
          continue
        }
        const solo=id===130||id===132||id===291,short=id===185&&s>0
        const high=primary&&(id===289||id===290||id===291||id===298)
        const ridge=primary&&(id===130||id===132),spread=primary&&
          [32,48,53,60,78,84,88,131,135,139,150,168,175,184,239,284,310].includes(id)
        // Each pinion is one feather. Stagger their roots in depth and
        // vary the rake, keeping the broken half-wing on its original side.
        const x=ridge?-s*.579:solo?-s*.261:s*.113
        const n=high||ridge?6:short?2:solo||spread?5:4
        const length=high?2.873:ridge?2.747:solo?1.79:short?.503:spread?1.975:1.276
        const rake=id===150||id===243?.225:id===284||id===168||id===133||id===32?-.273:0
        const sweep=ridge?.739:id===135?1.528:1.185
        for(let j=0;j<n;j++){
          const a=-s*(.477+rake+sweep*j/(n-1)),d=(ridge?1.062:.84)-.034*j
          const w=(high||ridge?.374:spread?.264:short?.107:.189)*(1-.051*j),h=length*(1-.349*j/(n-1))
          const blade=tint===gold?j%2?0xf4c368:0xb97933:tint===iron&&j%2?0x535474:tint===ivory&&j%2?steel:tint
          p(s>0?k.pinion:k.leftPinion,metal,x,y,d,w,h,.239,blade,0,0,a)
          p(s>0?k.rachis:k.leftRachis,metal,x,y,d+.02,w,h,.241,tint===iron?0xc09e71:ivory,0,0,a,16)
        }
      }
    }
    function crown(u,y,d,size,tint){
      round(u,y+.103*size,d,.456*size,.202*size,tint)
      round(u,y+.023*size,d,.476*size,.057*size,gold)
      for(let j=0;j<7;j++){
        const t=j*2*PI/7
        const x=u+sin(t)*.389*size,z=d+cos(t)*.389*size
        const h=size*(j===0?.489:.344)
        p(cap,metal,x,y+.157*size+h/2,z,.154*size,h,.143*size,tint)
        p(k.garnet,m.glow,x,y+.118*size+h,z,.052*size,.107*size,.058*size,id===262&&u>0?0x339bea:0xeb342c)
      }
    }
    // Pair the main piece with its architectural setting. Keep returns lower
    // so the far end of a gallery remains readable from its entrance.
    if(primary){
      flank(p,-1,left,colours)
      flank(p,1,right,colours)
      const width=span*.5+.22
      if(surround==='chapel'||surround==='vault'){
        const top=surround==='chapel'?5.07:4.29
        p(k.ogive,m.edge,0,.06,.474,width,top,.152,enamel)
        p(k.archivolt,m.edge,0,.06,.557,width,top,.211,crypt?iron:0x9d9385)
        p(k.giltRib,metal,0,.06,.586,width,top,.046,brass)
        p(k.trefoil,crypt?m.glass:m.ruby,0,.06,.529,width*.936,top,.036,ivory)
        p(k.tracery,metal,0,.06,.558,width*.971,top,.065,brass)
        for(const s of sides){
          const u=s*(width+.036)
          p(k.clusteredPier,m.edge,u,0,.591,.118,top*.653,.124,0xc0aba1)
          p(k.abacus,metal,u,top*.617,.598,.179,.21,.179,gold)
        }
        for(const s of sides){
          const u=s*(width+.32)
          banner(u,top*.8,.318,2.19)
          box(u,top*.41,.494,.098,top*.82,.112,brass)
          p(cap,metal,u,top*.82+.21,.494,.124,.44,.124,gold)
        }
      }else if(surround==='forge'){
        box(0,2.001,.472,span+.58,3.94,.141,iron,m.edge)
        for(const s of sides){
          const u=width*s
          box(u,2,.57,.163,4,.26,oak,m.edge)
          box(u*.71,3.51,.583,.154,1.37,.137,brass,metal,-s*.78)
          p(k.ratchet,metal,u,3.91,.79,.74,.74,.71,brass,0,0,0,14)
        }
        box(0,3.96,.614,span+1.06,.206,.29,oak,m.edge)
        for(let i=-2;i<=2;i++)box(i*.38,2,.563,.042,3.77,.041,brass)
        for(const s of sides){
          box(s*.471,.54,.566,.083,1.214,.067,brass,metal,s*.981)
          for(const y of [.197,1.842,3.627])badge(k.star,s*width,y,.728,.083,.082,gold)
        }
      }else if(surround==='court'&&!(motif==='flag'&&[10,35,41,70,83,111,129,156,165,167,187,221,256,265,273].includes(id))){
        const w=width+.567
        box(0,4.206,.432,2*w,.081,.098,brass)
        p(swag,m.plain,0,3.794,.548,w,1,.761,silk)
        p(swag,metal,0,3.763,.509,w,1,.761,gold)
        for(const s of sides){
          const u=s*(width+.567)
          box(u,2.19,.396,.139,4.38,.145,brass)
          p(k.grilleSpike,metal,u,4.39,.393,1,1,1,gold)
          banner(u,4.16,.541,3)
          for(const h of [1.24,4.09])box(u,h,.39,.238,.132,.241,gold)
        }
      }else if(surround==='stars'){
        for(const s of sides){
          box(s*width,1.94,.411,.084,3.86,.204,brass)
          badge(k.star,s*width,3.87,.57,.194,.29)
        }
        hoop(0,2.18,.436,1.62,brass)
        for(let i=0;i<9;i++){
          const t=(i-4)*PI/8
          badge(i===4?k.moon:k.star,1.622*sin(t),2.18+1.622*cos(t),.536,i===4?.274:.128,.18)
        }
      }else if(surround==='watch'){
        box(0,1.313,.465,width*2+.537,.154,.176,brass)
        for(const s of sides){
          const u=s*(width+.29)
          box(u,1.4,.363,.208,2.8,.253,iron,m.edge)
          box(u,2.83,.385,.404,.12,.397,brass)
          round(u,3.09,.385,.129,.41,light,m.glow)
          p(cap,metal,u,3.567,.385,.287,.599,.287,enamel)
        }
      }
      if(!cell.steps&&!cell.cut&&!cell.overpass&&surround!=='watch'){
        const length=surround==='court'?3.22:1.37
        const tint=crypt?0x815b70:east?0x5486bd:0xee706a
        p(parts.plane,m.carpet,0,.039,1.36+length/2,span+.87,length,1,tint,0,-PI/2,0,24)
        for(const s of sides)for(const margin of [.083,.191])
          box(s*(span*.5+.435-margin),.051,1.36+length/2,.044,.007,length,gold)
        if(length>2)p(k.sun,metal,0,.061,3.19,.78,.78,.036,gold,0,-PI/2,0,21)
      }
    }
    if(motif!=='throne')for(const side of sides){
      const u=side*(wide?1.282:span*.421)
      if(crypt||surround==='chapel')taper(u,1.11,1.182,side<0?.378:.51)
      else if(bench&&!wide)lamp(u,1.1)
      else if(bench)taper(u,1.104,1.197,.294)
      else if(surround==='stars')p(k.garnet,m.glow,u,1.107,1.022,.119,.391,.121,0x62bcf8)
      else lamp(u,1.097)
    }
    // Rake the shiny reliefs from the side to keep the chasing visible.
    const gilded=motif==='wing'||motif==='raven'||motif==='crown'||motif==='flag'
    const lampX=gilded?(id===132?-.728:.728)*scale:0
    const lampZ=inset(motif==='throne'?2.284:motif==='wing'||motif==='crown'?1.949:gilded?1.613:1.322)
    lanterns.push(V(x+lampZ*sin(r)+lampX*cos(r),cell.h+(gilded?2.264:1.757)*scale,z+lampZ*cos(r)-lampX*sin(r)))

    switch(motif){
      case 'spear': case 'sword': case 'axe': case 'blade': {
        if(id===178&&primary){
          for(const s of sides)box(s*.862,1.579,.911,.102,.973,.164,brass)
          blade(-1.272,1.962,2.544,'sword',-PI/2)
          break
        }
        if(id===71&&primary){
          // Three belts remain on the hooks after the weapons are laid down.
          for(let j=0;j<3;j++){
            const y=1.442+.552*j
            blade(-1.079,y,2.278-j*.086,'sword',-PI/2)
            for(const s of sides)box(s*.813,y-.134,.849,.067,.079,.496,brass)
            const u=(j-1)*.784
            box(u,2.982,.774,.131,.614,.082,0x522919,m.edge)
            p(k.buckle,metal,u,2.939,.831,.084,.069,.166,brass)
          }
          break
        }
        if(id===137||id===75){
          p(torn,m.plain,0,id===75?3.315:1.186,.783,1.106,2.133,.566,id===75?0x922639:0x631628,0,0,id===75?PI:0)
          box(0,3.315,.715,2.486,.098,.149,gold)
          if(id===137){
            for(const s of sides){
              box(s*.766,2.113,.677,.323,1.967,.338,iron,m.edge)
              blade(s*.766,1.133,2.821,'sword')
            }
            badge(k.escutcheon,0,1.521,.947,.491,1.418,brass)
            badge(k.sun,0,2.398,.99,.306,.306,enamel)
            break
          }
        }
        if(id===250&&primary){
          for(let j=0;j<3;j++)
            box(0,1.196+j*.168,.822,1.977-.387*j,.179,.763-.094*j,0x898481,m.edge)
          box(0,1.799,.888,.197,.616,.137,iron)
          box(0,2.137,.888,1.168,.112,.209,brass)
          p(k.brokenBlade,metal,0,2.161,.975,1.723,2.672,.134,steel)
          p(k.garnet,metal,0,2.243,.994,.059,1.287,.07,brass)
          badge(k.crownMark,0,2.023,1.072,.343,.274,gold)
          for(const s of sides)p(k.bladeTip,metal,.662*s,.981,1.043,.921,.958,.123,steel,0,0,s*.352)
          break
        }
        if(id===123)for(const s of sides){
          box(s*.567,2.153,.877,.188,2.313,.147,oak,m.edge,-s*.54)
          for(let j=0;j<3;j++)box(s*.524,1.692+.094*j,1.043,.527,.047,.084,steel,metal,s*.179)
        }
        if(id===157||id===189||id===21)wings(2.153,id===189?steel:brass)
        if(id===149){
          box(0,3.062,.659,.117,.631,.118,brass)
          badge(k.crownMark,0,3.258,.74,.385,.474)
        }
        if(id===140||id===296)for(const s of sides){
          chain(s*.755,2.787,7,1.133)
          hoop(s*.755,1.481,1.131,.177,steel)
        }
        if(id===190)for(const s of sides){
          p(disc,m.edge,s*.679,1.701,1.128,.341,.341,1,iron)
          hoop(s*.679,1.701,1.177,.348)
          badge(k.sun,s*.679,1.701,1.197,.173,.18)
        }
        if(id===222)banner(0,2.987,.975,1.772,0x741829)
        const count=[143,149,222,249].includes(id)?1:id===122?3:2
        for(let i=-count;i<=count;i++){
          const h=(id===190?1.66:motif==='spear'?2.88:!i&&[2,149,173].includes(id)?2.842:2.243)-Math.abs(i)*.183
          const flip=id===75||id===119||id===225||id===157&&i%2
          const broken=(id===125||id===249)&&i!==0||id===149&&!i
          const pole=[67,73,123,160,222].includes(id)&&i%2
          const tilt=id===277&&i?Math.sign(i)*.525:id===189||id===190?-.121*i:
            [173,278].includes(id)?-.065*i:id===33?-.189:0
          const spread=count===1?.728:count===3?.359:id===190?.298:id===189?.323:id===33?.458:.508
          blade(i*spread,flip?1.097+h:1.105,pole?h*.588:h,id===222&&i===0?'axe':motif,flip?PI:tilt,broken)
        }
        if(id===229||id===277||id===173){
          box(0,2.113,1.068,2.471,.137,.066,id===229?0xc82137:brass)
          badge(k.crownMark,0,2.039,1.139,.39,.292)
        }
        if(id===143)badge(k.sun,0,2.05,1.177,.317,.317)
        if(id===119){
          p(k.pennon,m.plain,0,2.846,.721,.54,1.693,.297,silk,0,0,PI)
          badge(k.sun,0,2.292,.766,.208,.216)
        }
        if(id===222||id===249||id===149)for(const s of sides)
          p(k.bladeTip,metal,.486*s,.28,1.058,.58,.83,.087,steel,0,0,s*.449)
        break
      }
      case 'tack':
        for(const u of id===29?[-.881,.881]:[-.88,0,.88]){
          box(u,2.728,.91,.112,.114,.577,gold)
          for(const s of sides){
            box(u+s*.192,2.157,.95,.066,1.091,.081,oak,m.edge,s*.211)
            box(u+s*.222,2.068,1.006,.106,.12,.035,gold)
            hoop(u+s*.28,1.556,1.021,.087,brass)
          }
          hoop(u,2.61,.95,.106)
          hoop(u,1.574,.95,.271,brass)
          box(u,1.612,.99,.647,.072,.079,steel)
          box(u,2.214,1.001,.437,.064,.072,brass)
          badge(k.escutcheon,u,1.947,1.037,.112,.198)
        }
        if(id===29){
          p(k.basin,metal,0,1.123,.861,.421,.47,.437,brass)
          round(0,1.527,.853,.428,.057,0x347787,m.glow)
        }
        break
      case 'bow':
        for(const u of [-.64,.64]){
          box(u,1.97,.92,.12,1.68,.17,oak,m.edge)
          for(const s of sides)box(u+s*.26,2.35,.93,.61,.063,.077,steel,metal,s*.37)
          box(u,2.46,.91,1.11,.024,.024,ivory)
          blade(u,1.21,1.56,'spear')
        }
        if(id===120||id===128){
          const rows=id===128?3:1
          for(let y=0;y<rows;y++)for(let j=0;j<5-y;j++){
            const u=(j-2+y*.5)*.32
            p(k.helm,m.edge,u,1.202+.238*y,1.068,.117,.148,.097,0x6b6664)
            round(u,1.187+.238*y,1.065,.149,.144,iron,m.edge)
          }
          box(0,1.189,1.267,1.72,.117,.11,oak,m.edge)
        }
        break
      case 'black': case 'helm': case 'shield': {
        if(primary){
          if(id===11||id===285){
            // An unbuckled harness: set the parts on two shelves, not on a body.
            for(const row of [1.559,2.337]){
              box(0,row,.889,2.546,.091,.659,oak,m.edge)
              for(const s of sides)box(s*1.152,row-.127,.86,.083,.217,.514,brass)
            }
            for(const s of sides){
              p(k.breastplate,metal,s*.588,1.641,.919,.175,.204,.169,id===11?iron:0x73524a,0,0,s*.202)
              p(k.pauldron,metal,s*.693,1.12,.914,.223,.179,.181,steel,0,0,-s*.313)
              helmet(s*.618,2.394,.934,id===11?iron:steel,false)
            }
            if(id===285){
              for(let i=0;i<3;i++)box(0,2.443+i*.112,.963,.566,.106,.553,i%2?0x573045:0x932b41,m.plain)
              box(-.56,1.911,1.238,.616,.087,.046,brass,metal,-.511)
            }else chain(0,2.827,8,1.184)
            break
          }
          if(id===31||id===163||id===146||id===142)
            for(const s of sides){
              blade(s*1.116,1.114,2.633,'spear')
              if(id===163)badge(k.crownMark,s*1.121,3.114,.986,.193,.183)
              if(id===31)for(let i=-1;i<=1;i++)
                box(s*(.616+.281*i),1.351,1.189,.234,.344,.156,iron,m.edge)
            }
          if(id===166||id===302){
            banner(0,3.798,.691,1.456,id===302?0x1c4f7f:0x921937,k.crownMark)
            if(id===302)dial(0,3.546,.951,.46)
            for(const s of sides)box(s*.781,3.233,.625,.072,1.107,.109,brass)
          }
          if(id===225)for(const s of sides){
            blade(s*.445,3.509,1.802,'sword',PI)
            for(const y of [2.582,2.805])box(s*.445,y,1.06,.211,.089,.078,0xa41932,m.plain)
          }
          if(id===257){
            for(const s of sides)blade(s*.423,1.121,2.197,'sword',s*.533)
            for(let j=-4;j<=4;j++)p(k.jewel,m.edge,j*.191,1.168,1.203,.181,j%2?.041:.073,.134,0x888994)
          }
        }
        const armour=[6,124,146,196,295].includes(id)&&primary
        for(const u of armour?[-.619,.619]:[-.854,0,.854]){
          const tint=id===196?0x56695a:id===146?0x854038:motif==='black'||id===295&&u<0?iron:steel
          if(armour){
            p(k.cuirass,metal,u,1.114,.874,.159,.176,.17,tint)
            p(k.fauld,metal,u,1.171,.876,.155,.176,.169,brass)
            p(k.breastplate,metal,u,1.586,.877,.162,.172,.175,tint)
            p(k.gorget,metal,u,1.987,.878,.177,.202,.191,gold)
            for(const s of sides)p(k.pauldron,metal,u+s*.396,1.878,.89,.139,.169,.157,tint,0,0,s*.285)
            badge(k.sun,u,1.789,1.257,.181,.215)
            if(id===124){
              for(const s of sides)for(let i=0;i<4;i++)for(let j=0;j<3;j++)
                hoop(u+s*(.174+.083*j),1.21+i*.099+(j%2)*.046,1.149,.061,steel)
              hoop(u,1.812,1.161,.249)
            }
            if(id===196){
              for(let j=0;j<4;j++)box(u+.043*j,1.59+.117*j,1.234,.093,.037,.045,0x507162,metal,.336)
              p(k.garnet,m.glow,u,1.822,1.263,.093,.136,.074,0x3ccce9)
            }
            helmet(u,2.16,.944,tint,id!==196)
          }else{
            const roundel=[4,11,31,80,142,163].includes(id)||id===86&&u||id===36&&!u
            const tone=id===16?iron:id===62?0x373149:id===257?0x524340:motif==='black'?iron:id===86?0x35506a:silk
            if(roundel){
              p(disc,metal,u,1.798,.986,.403,.403,1,tone)
              hoop(u,1.798,1.009,.403,id===86?steel:gold)
              for(let j=0;j<6;j++){
                const t=j*PI/3
                badge(k.star,u+.325*sin(t),1.798+.325*cos(t),1.021,.038,.04,ivory)
              }
              p(drum,metal,u,1.798,1.044,.111,.142,.111,brass,0,PI/2)
            }else{
              badge(k.escutcheon,u,1.17,.97,.41,1.18)
              p(k.escutcheon,m.edge,u,1.23,1,.363,1.07,.04,tone)
              badge(id===145?k.crownMark:k.sun,u,id===145?1.732:1.88,1.062,.235,.264)
              for(const s of sides)badge(k.star,u+s*.301,2.203,1.051,.035,.035)
            }
            if(motif!=='shield')helmet(u,2.334,.916,id===16?iron:tint,id!==257&&id!==285&&id!==16&&id!==302)
            if(id===286)for(const s of sides)p(k.pinion,m.plain,u,2.982,.832,.168,u?.644:.983,.113,u?s<0?0x801633:0xc82735:ivory,0,0,s*.35)
            if(id===86||id===16){
              for(const s of sides)box(u+s*.066,2.536,1.147,.056,.226,.051,id===86?steel:iron,metal,s*.171)
              badge(k.star,u,2.708,1.154,.071,.101)
            }else if(id===36||id===166){
              for(const s of sides)p(plume,m.plain,u,2.982,.891,.863,1.482,1.12,id===36?ivory:silk,s<0?PI:0,0,0)
            }else if(id===62||id===163)chain(u,2.789,8,1.229)
            else if(id===225){
              box(u,1.282,1.139,.435,.054,.042,steel)
              for(const s of sides)box(u+s*.126,1.368,1.166,.046,.403,.043,brass,metal,s*.674)
            }
            if(id===302)p(k.lampBell,metal,u,2.951,.96,.39,.788,.39,gold)
          }
        }
        if(id===293)for(let n=-3;n<=3;n++)box(.339*n,2.771,1.328,.052,1.901,.054,iron)
        break
      }
      case 'flag': {
        if(id===256){
          // The memorial urn sits in front of the mast. The long swallowtail
          // flies east, broadside to the southern entrance and the north exit.
          const cloth=(u,v)=>{
            const wave=u*(.32*sin(13*u+v)+.171*sin(19*u-.77*v))
            return [wave,3.088*v+.316*sin(7*u)*u-.242*u,5.36*u-1.11*u**8*sin(PI*v)]
          }
          const flag=grid(36,10,cloth)
          const hem=grid(36,1,(u,v)=>cloth(u,v*.029))
          const welt=grid(36,1,(u,v)=>cloth(u,1-v*.024))
          p(drum,metal,0,4.968,.615,.094,7.986,.094,brass,0,0,0,66)
          for(const y of [1.373,3.039,5.44,8.563,8.892])
            p(drum,metal,0,y,.615,.146,.111,.146,gold,0,0,0,42)
          p(k.grilleSpike,metal,0,8.908,.615,1.563,1.728,1.537,gold,0,0,0,65)
          p(flag,m.plain,0,5.474,.637,1,1,1,0xb21835,0,0,0,86)
          for(const s of sides){
            for(const edge of [hem,welt])p(edge,metal,.017*s,5.474,.637,1,1,1,gold,0,0,0,51)
            p(k.crownMark,metal,.177*s,6.561,1.66,.548,.781,.037,gold,s*PI/2,0,0,43)
          }
          p(k.urn,metal,0,1.117,1.042,1.285,1.574,1.203,brass)
          round(0,2.049,1.041,.228,.072,gold)
          p(k.star,metal,0,1.548,1.341,.173,.201,.024,gold)
          break
        }
        // At the semaphore post a two-colour cross and a saltire can be
        // recognised from the opposite ramp. The lower signals differ too.
        if(id===111){
          for(const s of sides){
            const u=s*.631,top=s<0?3.764:3.324
            box(u,(top+1.1)/2,.536,.109,top-1.1,.113,brass)
            p(k.grilleSpike,metal,u,top,.537,.86,.953,.89,gold)
            for(let j=0;j<2;j++){
              const y=top-.581-j*1.087
              box(u,y+.501,.598,1.188,.062,.086,gold)
              box(u,y,.647,1.014,.944,.037,j?s<0?ivory:0xaa273b:s<0?0x1a568f:ivory,m.plain)
              const paint=j?s<0?iron:gold:s<0?ivory:0xb92335
              if(j)badge(s<0?k.moon:k.star,u,y,.706,.374,.387,paint)
              else for(const a of [0,PI/2])box(u,y,.687,.158,s<0?.993:1.214,.026,paint,m.plain,a+(s<0?0:PI/4))
            }
          }
          break
        }
        if(id===39){
          for(const s of [-1,0,1]){
            round(s*.637,2.223,.724,.051,2.264,brass)
            p(k.grilleSpike,metal,s*.637,3.349,.721,.85,1.107,.84,gold)
            round(s*.637,2.374,.726,.193,1.596,s?0x145346:0x781828,m.plain)
            for(const h of [1.779,2.932])round(s*.637,h,.726,.21,.092,gold)
          }
          break
        }
        if(id===10||id===158||id===167){
          const sail=id===167,w=sail?1.825:id===158?1.671:1.23
          const rig=grid(24,10,(u,v)=>{
            const t=u*2-1,pull=sail?.421*sin(PI*u):0
            return [t*w,1.509+1.819*v+pull*(v-.82),.754+.111*sin(19*u)+pull*sin(PI*v)*.777]
          })
          p(rig,m.plain,0,0,0,1,1,1,silk)
          for(const s of sides){
            box(s*w,1.823,.592,.118,3.646,.142,brass)
            p(k.grilleSpike,metal,s*w,3.635,.592,.88,1.339,.93,gold)
            if(sail){
              p(s>0?k.pinion:k.leftPinion,metal,s*1.832,3.297,.737,.32,1.064,.25,gold,0,0,-s*.754)
              box(s*1.429,2.202,.931,.024,1.848,.026,ivory,metal,s*.455)
            }
            if(id===158)blade(s*1.178,1.127,2.822,'spear')
          }
          box(0,3.385,.727,w*2+.173,.147,.26,gold)
          if(id===10){
            p(drum,metal,0,1.535,.841,.18,2.81,.18,brass,0,0,PI/2)
            p(drum,m.plain,0,1.535,.842,.199,2.453,.199,silk,0,0,PI/2)
          }
          hoop(0,2.444,1.208,.633)
          badge(k.sun,0,2.444,1.222,.577,.588)
          if(sail)for(let j=0;j<16;j++){
            const a=j*PI/8
            box(.829*sin(a),2.444+.829*cos(a),1.209,.052,j%2?.229:.412,.032,gold,metal,-a)
          }
          break
        }
        if(id===156||id===251){
          for(const s of sides){
            p(curtains[s<0?0:1],m.plain,0,0,0,1,1,1,silk)
            box(s*1.329,2.361,.522,.124,2.594,.151,brass)
            box(s*1.144,2.407,.868,.379,.144,.196,gold)
            chain(s*.977,2.404,5,.954)
            if(id===156)box(s*1.147,2.41,.961,.044,1.91,.047,brass)
          }
          p(swag,m.plain,0,3.241,.913,1.418,1,.693,silk)
          box(0,3.678,.652,3.105,.129,.242,brass)
          if(id===251)badge(k.crownMark,0,2.866,1.012,.384,.527)
          break
        }
        const lone=[164,176,270,273].includes(id),lower=[83,221,268].includes(id)
        const n=lone?1:id===187?5:[35,126,268].includes(id)?2:3
        for(let j=0;j<n;j++){
          const u=(j-(n-1)/2)*2.47/n
          const mast=id===129?3.692-j*.43:id===221?3.917:id===41&&j===1?3.849:3.291
          const top=lower?id===83?2.017+.29*j:2.416:lone?3.544:mast-.172
          const tint=id===12&&j!==1?0x335b51:id===70&&j===1?0x224976:id===35?0x332536:silk
          const device=id===273?null:id===253||id===70||id===35?k.crownMark:id===12?k.moon:k.sun
          box(u,1.1+(mast-1.1)*.5,.564,.079,mast-1.1,.086,brass)
          p(k.grilleSpike,metal,u,mast,.564,.724,1.058,.793,gold)
          banner(u,top,(id===187?.754:1.142)/n,top-1.138-Math.abs(u)*.274,tint,device)
          if(id===165||id===268){
            p(k.ratchet,metal,u,mast-.073,.843,.532,.532,.637,brass)
            hoop(u,mast-.073,.899,.162)
            chain(u+.158,mast-.068,10,.934)
            box(u,1.61,.864,.54,.086,.32,brass)
          }
          if(id===253){
            badge(k.escutcheon,u,1.143,.945,.303,.686,brass)
            badge(j===1?k.crownMark:k.star,u,1.425,1.017,.162,.236,silk)
          }
          if(id===265)blade(u,1.124,1.948,'sword')
          if(id===155)for(const s of sides)box(u+s*.229,2.366,.764,.041,1.356,.037,brass)
        }
        if(id===35||id===12)for(const s of sides)blade(s*.749,1.116,2.123,id===35?'spear':'sword',s*.718)
        if(id===70)for(const s of sides){
          box(s*.596,1.252,.996,.931,.163,.296,0x601228,m.edge)
          badge(k.escutcheon,s*.582,1.32,1.106,.242,.661,brass)
        }
        if(id===187)for(const s of [-1,0,1])
          p(k.trumpet,metal,s*.214,1.124,1.043,.512,.674,.61,brass,0,0,-s*.598)
        if(id===164||id===273)for(const s of sides){
          box(s*.713,2.551,.893,.051,1.966,.053,ivory,m.plain,id===273?s*.731:-s*.194)
          chain(s*1.017,2.729,6,1.062)
          p(cap,m.plain,s*1.017,1.552,1.061,.092,.593,.092,silk)
        }
        if(id===270)for(const s of sides){
          box(s*.635,3.406,.714,1.427,.081,.532,gold,metal,-s*.359)
          badge(k.crownMark,s*1.137,3.302,.988,.258,.328)
        }
        if(id===126)for(const s of sides)
          p(s>0?k.pinion:k.leftPinion,metal,s*.697,3.144,.762,.207,.988,.19,gold,0,0,-s*.778)
        break
      }
      case 'horn': {
        const n=id===264?2:id===263?4:3
        for(let i=0;i<n;i++){
          const u=i-(n-1)/2,h=id===266?1.279-i*.261:id===170?.907+i*.175:1.159-Math.abs(u)*.217
          const x=id===264?(i?.826:-.83):u*.52
          p(k.trumpet,metal,x,1.112,.946,.838,h,.837,i%2?brass:gold,0,.05,-u*.227,23)
          round(x,1.335,.948,.148,.047,steel)
        }
        if(id===264){
          box(0,1.737,.931,.205,1.294,.233,oak,m.edge)
          p(torn,m.plain,0,1.391,.559,.633,1.416,.447,0x7d3343)
          hoop(0,2.45,.967,.12)
        }
        if(id===49)wings(2.916)
        if(id===54)for(const s of sides){
          chain(s*1.089,2.747,6,.941)
          p(k.lampBell,metal,s*1.089,1.486,.957,.474,1.115,.468,brass)
        }
        if(id===263||id===266){
          const n=id===263?5:1
          for(let j=0;j<n;j++){
            const x=id===266?1.027:(j-2)*.43
            const y=id===266?1.786:2.219
            chain(x,2.78,id===266?5:3,1.139)
            p(k.lampBell,metal,x,y-.237,1.137,.382,.847,.393,gold)
          }
        }
        if(id===214||id===314)for(let j=-5;j<=5;j++){
          box(j*.235,1.967,1.281,.019,1.693,.021,steel)
          if(j%2===0)p(k.lampBell,metal,j*.235,2.693,1.269,.284,.608,.282,brass)
        }
        if(id===49||id===54)for(const s of sides)badge(k.pinionFace,s*.714,2.19,1.247,.338,.613)
        break
      }
      case 'coin':
        if(id===51){
          // An unequal load tips the assay balance toward the heavier pan.
          round(0,1.864,.627,.054,1.542,brass)
          round(0,1.187,.627,.207,.164,iron)
          box(0,2.579,.852,1.722,.079,.101,gold,metal,.108)
          box(0,2.562,.723,.103,.121,.494,brass)
          badge(k.star,0,2.59,.981,.141,.191,gold)
          for(const s of sides){
            const x=s*.698,y=1.818+s*.075
            for(const t of sides)box(x+t*.133,y+.377,.856,.028,.792,.031,brass,metal,t*.338)
            round(x,y,.854,.313,.061,brass)
            round(x,y+.038,.854,.261,.031,enamel,m.edge)
            if(s<0)for(let n=0;n<4;n++)round(x,y+.079+n*.044,.854,.124,.043,gold)
            else box(x,y+.127,.856,.16,.16,.159,iron)
            box(s*.89,1.203,.93,.171,.204,.174,iron)
            box(s*.89,1.257,.927,.188,.037,.182,brass)
            hoop(s*.89,1.339,.928,.067,brass)
          }
        }
        if(id===272){
          box(0,1.212,.907,1.562,.233,.654,oak,m.edge)
          box(0,1.659,.611,1.553,.935,.119,enamel,m.edge)
          for(const s of sides)box(s*.502,1.663,.69,.088,.94,.05,brass)
          box(0,1.202,1.261,.16,.172,.081,gold)
        }
        for(let i=-2;i<=2;i++){
          const x=i*.279,y=id===272?1.338:1.12
          for(let n=0;n<8-Math.abs(i)*2;n++)round(x,y+n*.055,.924,.128,.05,n%3?gold:brass)
        }
        if(id===260){
          box(0,1.82,.626,.081,1.465,.096,gold)
          box(0,2.514,.716,1.439,.075,.164,gold)
          for(const s of sides){
            box(s*.612,2.163,.869,.03,.754,.043,gold)
            round(s*.611,1.786,.871,.218,.06,brass)
          }
        }
        break
      case 'bone': case 'vial': case 'urn':
        for(let j=0;j<(wide?2:1);j++){
          if(j)box(0,1.91,.83,span,.105,.78,oak,m.edge)
          const three=id===207&&j===0,n=three||!wide?1:3
          for(let i=-n;i<=n;i++){
            const u=i*(three?.878:wide?.363:.472),y=1.113+j*.862
            if(motif==='bone'&&id!==218&&!(id===207&&j===0)){
              const tint=id===215?brass:ivory
              p(k.helm,metal,u,y+.116,.91,.108,.169,.098,tint)
              box(u,y+.083,.957,.181,.16,.179,tint,m.edge)
              for(const s of sides)box(u+s*.064,y+.187,1.049,.076,.092,.034,iron)
              box(u,y+.111,1.055,.032,.077,.026,iron)
              for(let n=-1;n<=1;n++)box(u+n*.047,y+.035,1.061,.021,.058,.033,tint)
              if(id===197||id===206||id===207){
                p(k.archivolt,m.edge,u,y,.8,.158,.754,.104,0xb5b0a0)
                badge(k.star,u,y+.563,.849,.051,.061)
              }
              if(id===205&&i%2)taper(u,y,1.193,.227+.072*j,j?ivory:silk)
            }else if(motif==='vial'){
              p(k.urn,m.ruby,u,y,.882,.536,i%2?.811:1.061,.527,0x98132b)
              round(u,y+(i%2?.391:.509),.882,.066,.107,gold)
              badge(k.garnet,u,y+.109,1.02,.042,.069,0xe22137)
            }else{
              const size=three?.821:wide?.614:.847
              p(k.urn,metal,u,y,.895,size,size*1.51,size,id===207?iron:id===218?ivory:brass)
              round(u,y+.861*size,.895,.139*size,.11,gold)
              round(u,y+.226*size,.895,.257*size,.044,id===194?iron:gold)
              if(id===219){
                box(u,y-.081,1.293,.34,.095,.041,gold)
                p(k.archivolt,m.edge,u,y,.587,.234,1.059,.174,0x5b627c)
                if(i===0)badge(k.crownMark,0,2.151,.683,.361,.408)
              }
              if(id===218)box(u+.173,y+.366,.837,.036,.729,.085,gold)
              if(id===203){
                p(k.archivolt,m.edge,u,y,.669,.227,1.246,.121,ivory)
                p(k.garnet,m.glow,u,1.974,.79,.081,.199,.079,light)
              }
            }
          }
        }
        break
      case 'drum':
        if(id===9){
          p(drum,m.edge,0,1.889,.917,.752,.726,.753,silk,0,PI/2)
          box(0,2.742,.742,.944,.128,.409,oak,m.edge)
          for(const s of sides)box(s*.395,2.766,.961,.081,.212,.143,brass)
          p(disc,m.edge,0,1.889,1.287,.739,.739,1,ivory)
          hoop(0,1.889,1.313,.742)
          badge(k.star,0,1.889,1.319,.43,.456,enamel)
          for(let j=0;j<12;j++){
            const a=j*PI/6
            box(.722*sin(a),1.889+.722*cos(a),.927,.043,.389,.773,brass,metal,-a)
          }
          for(const s of sides){
            box(s*.486,1.342,1.187,.092,.512,.198,oak,m.edge,-s*.531)
            box(s*.351,2.791,.894,.067,1.827,.065,oak,m.edge,s*1.074)
            round(s*.419,3.212,.882,.124,.179,ivory)
          }
          break
        }
        if(id===22){
          p(disc,metal,0,2.782,.982,.601,.601,1,brass)
          hoop(0,2.782,1.006,.597)
          p(drum,metal,0,2.782,1.069,.177,.166,.177,gold,0,PI/2)
          box(0,2.434,.667,.081,1.883,.128,oak,m.edge)
        }
        for(const u of [-.413,.413]){
          round(u,1.56,D,.405,.91,silk,m.edge)
          for(const h of [1.18,1.95])round(u,h,D,.424,.095,gold)
          round(u,2.02,D,.391,.042,ivory,m.edge)
          for(const s of sides){
            box(u+s*.15,1.56,1.23,.036,.77,.044,ivory,metal,s*.34)
            box(u+s*.109,2.075,.886,.031,.585,.028,oak,m.edge,s*.565)
            p(k.garnet,metal,u-s*.047,2.296,.899,.066,.109,.067,gold)
          }
        }
        break
      case 'bell': case 'weight': case 'chain': case 'scale': {
        const bank=motif==='bell'&&primary&&(id===235||id===299),width=bank?1.323:.875
        const beam=motif==='scale'?3.067:3.38
        for(const s of sides){
          box(width*s,(beam+1.074)/2,.65,.124,beam-1.054,.168,brass)
          box(width*s*.837,beam-.183,.619,.076,.473,.085,brass,metal,-s*.77)
          p(cap,metal,width*s,beam+.176,.659,.12,.307,.125,gold)
        }
        box(0,beam,.785,width*2+.303,.176,.482,brass)
        if(motif==='bell'){
          const n=bank?id===299?5:4:id===87?3:1
          const broken=id===216||id===96||id===234
          const down=[231,245].includes(id)
          for(let i=0;i<n;i++){
            const u=(i-(n-1)/2)*width*1.853/n
            const size=n===1?id===301?1.135:1:.61*3/n
            const y=down?1.185:id===217?2.414:n===1?1.652:2.078+.089*(i%2)
            const tint=crypt?0x627d75:id===112?0xab7654:0xb68045
            const a=id===217?PI:id===245?-.203:0
            if(!down&&id!==217)chain(u,3.233,Math.max(1,Math.round((3.3-y-1.171*size)/.163)))
            if(broken)p(split,metal,u,y,.941,size,size,size,tint)
            else p(k.lampBell,metal,u,y,.928,1.819*size,3.721*size,1.819*size,tint,0,0,a)
            if(id===217){
              round(u,1.168,.91,.689,.131,brass)
              for(const s of sides)box(s*.51,1.451,.911,.088,.482,.082,brass)
            }
            if(!a&&!broken)round(u,y+.055*size,.928,.644*size,.081*size,gold)
            if(!down){
              const clapper=id===217?y+.161:y-.133*size
              round(u,clapper,.928,.111*size,.291*size,iron)
              if(broken)box(u,2.001,.925,.079,.879,.068,brass)
            }
            if(!broken&&!a){
              badge(k.sun,u,y+.415*size,.947+.469*size,.164*size,.17*size)
              round(u,y+.762*size,.936,.354*size,.061,gold)
            }
          }
          if(down)for(const s of sides){
            box(s*.661,1.399,.931,.136,.664,.569,oak,m.edge,-s*.267)
            chain(s*.419,3.197,id===245?5:3,1.061)
          }
          if(id===89)dial(0,3.177,1.132,.416)
          if(id===90||id===95)for(const s of sides){
            const tint=id===90?iron:brass
            box(.617*s,2.324,1.261,.084,1.221,.119,tint,metal,s*.216)
            if(id===90)box(0,s*.286+2.283,1.361,1.217,.11,.102,iron)
            else p(k.ratchet,metal,.589*s,2.918,.872,.486,.486,.678,gold)
          }
          if(id===102){
            round(0,1.527,1.219,.066,.641,brass)
            p(k.garnet,metal,0,1.15,1.224,.164,.325,.149,gold)
          }
          if(id===208){
            badge(k.moon,0,2.098,1.455,.369,.403,ivory)
            for(const s of sides)chain(.688*s,3.202,12,1.074)
          }
          if(id===112||id===301){
            for(const s of sides)box(s*.504,2.233,1.23,.066,1.28,.096,iron,metal,s*.287)
            box(0,2.16,1.327,1.089,.083,.103,id===112?iron:gold)
          }
        }else if(motif==='scale'){
          box(0,2.086,.849,.112,1.974,.136,gold)
          box(0,2.859,.993,1.697,.062,.104,gold,metal,.097)
          badge(k.sun,0,2.869,1.075,.17,.17)
          if(id===110){
            box(0,2.337,.701,1.692,.231,.127,brass)
            for(let j=-8;j<=8;j++)box(j*.092,2.326,.786,.028,j%4?.112:.214,.029,iron)
          }
          if(id===151)badge(k.crownMark,0,3.086,.847,.476,.573)
          if(id===153){
            dial(0,3.289,1.082,.397)
            for(const s of sides)banner(s*.651,3.244,.208,.961,s>0?ivory:0x287574,k.star)
          }
          if(id===152)for(const s of sides)chain(s*.579,2.797+s*.057,6,1.029)
          if(id===244)for(const s of sides){
            p(k.ratchet,metal,s*.418,3.177,.831,.987,.987,.916,s<0?brass:steel)
            p(drum,metal,s*.418,3.177,.926,.101,.421,.101,gold,0,PI/2)
          }
          for(const s of sides){
            const u=s*.587,y=1.652+s*.057
            for(const t of sides)box(u+t*.139,y+.59,1.036,.028,1.201,.03,brass,metal,t*.239)
            round(u,y,1.032,.321,.089,id===244||id===153?0x30699a:brass)
            if(id===151&&s<0)badge(k.crownMark,u,y+.054,1.074,.246,.331)
            else if(id===153&&s>0)dial(u,y+.256,.996,.198)
            else if(id===244)p(k.ratchet,metal,u,y+.246,1.083,.516,.516,.526,steel)
            else if(id===259){
              round(u,y+.127,1.012,.199,.161,s<0?0x943036:gold)
              round(u,y+.329,1.012,.071,.242,brass)
              round(u,y+.471,1.012,.117,.083,s<0?0x943036:gold)
            }
            else for(let j=0;j<3;j++)round(u,y+.081+j*.063,1.029,.181-.022*j,.063,gold)
          }
        }else{
          if(id===182){
            // Worn restraint sets are stored as long paired chains and open
            // manacles. Neither of the working gate counterweights is here.
            for(let j=-2;j<=2;j++){
              const n=6+Math.abs(j)*2,u=j*.338
              chain(u,3.235,n,.992)
              hoop(u,3.213-n*.163,1.015,.137,j%2?brass:iron)
              box(u+.11,3.221-n*.163,1.026,.059,.118,.062,gold)
            }
            box(0,1.223,.952,1.322,.244,.473,iron,m.edge)
            for(const s of sides)box(s*.483,1.224,.958,.093,.262,.503,brass)
            box(0,1.236,1.214,.152,.189,.059,gold)
            for(let i=0;i<3;i++)hoop(0,1.366+i*.062,.971,.354,steel,0,PI/2)
            break
          }
          if(id===40||id===50||id===57){
            const lock=id===50,reel=id===57
            for(const s of sides){
              const u=s*.653
              chain(u,3.224,reel?7:10,1.036)
              if(reel){
                round(u,1.819,1.045,.164,.648,iron)
                round(u,1.518,1.046,.172,.088,gold)
              }else hoop(u,1.521,1.022,.117)
              if(id===40)for(let j=0;j<2;j++)box(u*.535+j*.166,2.091,.735,.053,1.903,.083,steel)
            }
            if(reel){
              p(drum,metal,0,2.585,.954,.391,.438,.391,oak,0,PI/2)
              hoop(0,2.585,1.193,.411)
              for(let j=0;j<4;j++)box(0,2.585,1.18,.056,.812,.068,brass,metal,j*PI/4)
              box(0,2.028,.705,.151,1.969,.156,oak,m.edge)
            }else{
              box(0,2.12,.938,1.553,.137,.319,oak,m.edge)
              if(lock){
                hoop(0,2.492,.913,.296,brass)
                box(0,2.07,1.105,.803,.673,.144,iron)
                badge(k.crownMark,0,2.171,1.194,.241,.158)
                p(disc,m.plain,0,2.068,1.193,.098,.098,1,0x171321)
                box(0,1.922,1.193,.094,.204,.026,0x171321)
              }else{
                for(let j=-2;j<=2;j++)p(cap,metal,j*.22,1.793,.762,.091,.431,.076,brass,0,PI)
                box(0,2.811,.747,1.557,.109,.195,gold)
              }
            }
            break
          }
          if(id===105||id===179){
            if(id===179){
              p(k.ogive,m.glass,0,1.103,.675,.535,2.121,.06,ivory)
              p(k.giltRib,metal,0,1.103,.699,.554,2.136,.063,gold)
              p(k.tracery,metal,0,1.103,.717,.496,2.008,.061,brass)
            }
            const y=id===179?3.085:2.601
            p(drum,metal,0,y,.938,.224,1.828,.224,oak,0,0,PI/2)
            for(let j=-6;j<=6;j++)hoop(j*.104,y,.942,j%6?.241:.326,j%6?brass:gold,PI/2)
            for(const s of sides){
              const u=s*.566,len=s<0?.941:1.433
              round(u,y-len/2,1.176,.029,len,brass)
              if(id===179&&s<0)hoop(u,y-len-.127,1.152,.138)
              else round(u,Math.max(1.271,y-len-.104),1.153,.139,.346,iron)
            }
            if(id===105)for(let j=0;j<3;j++)hoop(0,1.178+j*.085,.91,.399,brass,0,PI/2)
            break
          }
          if(id===183){
            const fracture=new T.TorusGeometry(1,.096,6,24,PI*1.643)
            p(fracture,metal,0,2.035,.998,.697,.697,.677,brass,0,0,-1.091)
            for(const s of sides){
              chain(s*.45,3.213,5,.983)
              p(s>0?k.pinion:k.leftPinion,metal,s*.511,2.424,.899,.197,.885,.176,ivory,0,0,-s*.849)
            }
            break
          }
          if(id===279||id===118){
            for(let j=-2;j<=2;j++){
              box(j*.184,2.352,.768,.083,1.926,.124,iron)
              p(cap,metal,j*.184,1.324,.767,.086,.326,.087,steel,0,0,PI)
            }
            box(0,1.933,.774,.986,.122,.166,brass)
            box(0,2.712,.774,.986,.122,.166,brass)
            for(const s of sides){
              const u=s*.673
              if(id===118)p(k.ratchet,metal,u,2.997,1.027,.675,.675,1.276,brass)
              chain(u,3.226,8,1.108)
              if(id===279)box(u,1.573,1.057,.299,.682,.337,iron,m.edge)
              else round(u,1.73,1.074,.123,.411,brass)
            }
            if(id===279)badge(k.escutcheon,0,1.783,.918,.414,1.117,steel)
            else box(.319,2.788,1.088,.147,.765,.135,gold,metal,.738)
            break
          }
          const turn=id===280||id===297
          if(turn)for(const s of sides){
            p(k.ratchet,metal,s*.536,2.91,.723,.813,.813,.862,brass)
            p(drum,metal,s*.536,2.91,.862,.11,.403,.11,steel,0,PI/2)
          }
          if(id===193){
            round(0,1.246,.843,.49,.281,iron,m.edge)
            hoop(0,1.395,.846,.491,gold,0,PI/2)
          }
          if(id===287){
            banner(0,2.902,.728,1.661)
            hoop(0,2.227,.968,.596,brass)
            for(let j=0;j<20;j++){
              const t=j*PI/10
              p(link,metal,.595*sin(t),2.227+.595*cos(t),1.061,.115,.074,.088,j%2?steel:iron,0,0,-t)
            }
            badge(k.crownMark,0,1.984,1.108,.447,.498)
            break
          }
          if(id===199)for(const s of sides){
            box(s*.274,2.047,1.092,.069,1.917,.078,iron)
            p(k.grilleSpike,metal,s*.274,2.996,1.089,.668,.497,.557,brass)
          }
          const n=id===199||id===193||id===97?0:id===311?2:1
          for(let i=-n;i<=n;i++){
            if(!i&&(id===234||id===98))continue
            const u=(id===311?.341:id===282?.583:.48)*i,len=id===292?3:id===193?8:id===97?10:id===307?10-Math.abs(i)*3:id===294?8-Math.abs(i)*2:motif==='chain'?10-Math.abs(i):6+i*2
            const y=3.051-len*.163
            chain(u,3.23,len,1.013)
            if(id===193||id===292){
              hoop(u,y+.073,1.021,.111)
              if(id===193)round(u,y-.132,.972,.221,.299,oak,m.edge)
              else{
                box(u,y-.121,1.042,.037,.263,.046,gold)
                box(u+.038,y-.219,1.047,.105,.057,.051,gold)
              }
            }else if(id===294||id===26){
              hoop(u,y+.069,1.081,.148,steel)
              if(id===294)p(cap,metal,u,y-.183,1.02,.156,.364,.158,iron,0,0,PI)
              else box(u+.131,y+.083,1.087,.097,.142,.074,brass)
            }else if(id===282){
              box(u,y-.013,1.076,.453,.496,.079,0x435061,m.edge)
              for(let line=0;line<3;line++)box(u,y+.067-.099*line,1.131,.269-.041*line,.049,.027,brass)
            }else{
              round(u,y,1.017,.154,.414,i?brass:iron)
              for(const t of sides)round(u,y+t*.144,1.017,.167,.041,gold)
              if(id===307)for(let j=0;j<3;j++)badge(k.star,u,y+.366+j*.391,1.138,.169,.201,j===0?gold:steel)
            }
          }
          if(id===282)hoop(0,2.428,.875,.503,brass)
          if(id===292){
            for(let i=-1;i<=1;i++){
              box(i*.491,1.332,.983,.455,.451,.392,i===0?0x7c1425:0x2a4439,m.edge)
              for(const s of sides)box(i*.491,1.332+s*.152,1.192,.422,.035,.027,brass)
            }
            box(0,3.066,.829,1.53,.091,.199,brass)
          }
          if(id===312||turn)for(let j=-2;j<=2;j++)box(j*.329,2.216,.537,.06,2.201,.078,steel)
        }
        break
      }
      case 'coffin':
        if(flatCoffin){
          if(id===209)for(const s of sides){
            box(s*1.249,2.114,.551,.136,2.048,.137,brass)
            chain(s*.652,2.946,4,.869)
            hoop(s*.652,2.246,.861,.173,iron)
          }
          if(id===209)box(0,3.011,.792,2.653,.157,.532,oak,m.edge)
          const y=id===202?1.827:1.513
          if(id===209)for(let i=-3;i<=3;i++)
            p(drum,metal,i*.353,1.184,.914,.079,.756,.079,brass,0,PI/2)
          p(casket,m.edge,-1.16,y,.641,.619,1.027,1,0xaaa396,0,0,-PI/2)
          box(0,y,1.124,1.922,.057,.059,brass)
          for(const s of sides){
            const u=s*.721
            box(u,y,1.131,.084,.652,.061,brass)
            if(id===202)for(const d of [.706,1.045])chain(u,3.462,10,d)
            else box(u,1.24,.891,.256,.286,.691,iron,m.edge)
          }
          if(id===202){
            box(0,3.56,.853,2.771,.197,.553,iron,m.edge)
            for(const s of sides)box(1.291*s,2.274,.853,.18,2.397,.224,iron,m.edge)
          }
          if(id===204)p(k.lancetHood,m.edge,0,1.712,.664,1.448,1.932,.135,ivory)
          badge(k.sun,0,y,1.174,.216,.203)
        }else{
          p(casket,m.edge,0,1.164,.565,1,1,1,id===200?0xaaa396:0x626369)
          if(id===201){
            for(const s of sides)box(0,2.353,1.113,.094,1.893,.068,0x478777,metal,s*.494)
            hoop(0,2.353,1.142,.326)
            badge(k.sun,0,2.353,1.183,.251,.264,steel)
          }else{
            box(0,2.31,1.081,.109,1.84,.093,ivory)
            box(0,2.62,1.08,.79,.114,.106,ivory)
          }
          for(const y of [1.474,2.911])box(0,y,1.049,y<2?.987:1.296,.086,.079,brass)
          if(id===201)for(const s of sides){
            chain(s*.405,3.171,11,1.091)
            hoop(s*.405,1.442,1.13,.108)
          }
          badge(k.crownMark,0,3.004,1.113,.393,.349)
        }
        break
      case 'tablet': {
        const tilt=id===241?.121:0,slate=crypt||id===271?iron:id===223?0x776959:enamel
        if(id===161||id===195){
          // The two stones part at the head, leaving a real gap under the staples.
          for(const s of sides){
            const u=s*.357
            box(u,2.289,.693,.612,2.44,.48,slate,m.edge,-s*.032)
            for(let j=0;j<7;j++)box(u,1.529+j*.197,.958,j%2?.417:.289,.028,.048,ivory)
            for(const y of [1.746,2.636]){
              box(s*.184,y,.997,.377,.089,.086,brass)
              p(drum,metal,s*.317,y,1.052,.059,.111,.058,steel,0,PI/2)
            }
            if(id===195)for(let j=0;j<3;j++)
              box(s*(.519-j*.127),1.22-j*.025,1.103,.218,.246-j*.051,.222,0x746868,m.edge,s*.383)
          }
          break
        }
        box(0,2.289,.693,1.31,2.44,.48,slate,m.edge,tilt)
        for(const s of sides)box(s*.61,2.29+s*.61*tilt,.951,.063,2.46,.087,gold,metal,tilt)
        if(id===211){
          for(const s of sides){
            p(k.helm,m.edge,s*.263,2.383,.99,.167,.306,.126,ivory)
            p(k.cheek,m.edge,s*.263,2.084,.988,.169,.218,.163,ivory)
            box(s*.263,2.387,1.243,.26,.061,.039,iron)
          }
        }
        const rows=id===211?3:id===47||id===223?4:8
        for(let i=0;i<rows;i++){
          const y=1.481+i*.171
          if(id===238||id===30){
            for(let j=-5;j<=5;j++)if(j!==0)
              box(j*.093,y,.959,.019,(i+j)%3?.061:.114,.052,id===238?ivory:gold)
          }else box((2.289-y)*tilt,y,.959,i%3?.841:.518,.037,.042,ivory,metal,tilt)
        }
        if(id===159){
          for(const s of sides)for(let j=0;j<3;j++){
            const h=2.712+j*.306,w=.407+j*.139
            box(s*w,h,.996,.167,.711,.208,oak,m.edge,-s*.903)
            box(s*w,h+.174,.983,.721,.106,.214,brass)
          }
        }else if(id===47){
          hoop(0,2.762,1.093,.517)
          badge(k.moon,0,2.774,1.118,.387,.396,steel)
          for(let j=-1;j<=1;j++)box(.164*j,2.463,1.174,.057,.452,.039,iron,metal,-.713)
        }else if(id===223){
          for(const s of sides){
            badge(k.escutcheon,s*.298,2.204,1.038,.261,.692,brass)
            for(let j=0;j<3;j++)p(s>0?k.pinion:k.leftPinion,metal,s*.406,2.551,1.114,.138,.692,.107,steel,0,0,-s*(.478+j*.324))
          }
        }else if(id===238)dial(0,3.173,1.064,.332)
        else if(id===271)for(const s of sides){
          blade(s*.871,1.111,2.889,'spear')
          banner(s*.889,3.241,.217,.926)
        }
        else badge(k.crownMark,-.905*tilt,3.01,1,.398,.382)
        break
      }
      case 'throne': {
        // A low two-step dais keeps the seats at sitting height. Each of
        // the twin thrones has its own carved legs, apron, arms and cushion.
        const scale=paired?.923:1
        for(const i of paired?sides:[0]){
          const u=.714*i,tint=i>0?0x356092:id===147?iron:id===191?0x5d5b63:id===177?0x344357:0x931936
          box(u,1.872,.654,scale*1.314,3.175,.238,enamel,m.edge)
          box(u,1.992,.794,scale*.983,2.383,.117,tint,m.plain)
          box(u,.616,.927,1.163*scale,.127,.821,oak,m.edge)
          box(u,.754,1.024,.971*scale,.176,.664,tint,m.plain)
          box(u,.474,1.258,.928*scale,.195,.152,oak,m.edge)
          box(u,.63,1.336,1.122*scale,.073,.041,gold)
          for(const s of sides){
            const a=u+s*.538*scale
            box(u+s*.611*scale,1.945,.771,.089,3.12,.104,gold)
            round(a,.782,1.219,.078,1.018,brass)
            for(const y of [.344,1.208])round(a,y,1.219,.12,.11,gold)
            box(a,1.289,1.014,.169,.126,.671,oak,m.edge)
            p(k.garnet,metal,a,1.342,1.196,.091,.203,.119,gold)
            p(k.grilleSpike,metal,u+s*.611*scale,3.496,.771,.728,.813,.753,gold)
          }
          for(let n=-1;n<=1;n++)for(const y of [1.626,2.046,2.466])
            badge(k.star,u+n*.296*scale,y,.863,.04,.052)
          badge(k.crownMark,u,2.889,.878,.427*scale,.361)
          badge(k.star,u,.483,1.343,.123,.133)
        }
        if(id===147||id===191){
          p(k.archivolt,m.edge,0,.307,.68,.924,3.814,.191,id===191?0x979087:iron)
          p(k.giltRib,metal,0,.307,.781,.921,3.81,.121,id===191?steel:gold)
          for(const s of sides){
            if(id===147){
              box(s*.941,2.217,.64,.141,3.969,.137,brass)
              banner(s*.939,4.171,.273,3.348,iron,k.moon)
            }else{
              chain(s*.537,3.337,10,1.103)
              round(s*.537,1.634,1.113,.116,.354,iron)
            }
          }
          if(id===147)badge(k.crownMark,0,3.492,.901,.522,.537)
        }
        if(id===275)for(const s of sides){
          hoop(.53*s,1.376,1.289,.123)
          for(let i=0;i<3;i++)badge(k.moon,s*.396,1.673+.379*i,.923,.148,.154,brass)
        }
        if(id===289)wings(2.371)
        if(id===254||id===177)for(const s of sides){
          if(id===254)blade(.397*s,3.26,1.141,'sword',s*.798)
          else{
            box(s*.858,2.031,.617,.11,3.492,.114,brass)
            banner(s*.874,3.769,.227,2.639,s<0?0x942136:0x263f66)
          }
        }
        break
      }
      case 'clock': case 'gear': case 'wheel': case 'mirror': case 'star':
        box(0,1.86,.61,.181,1.61,.25,brass)
        p(drum,metal,0,2.311,.741,.156,.419,.156,brass,0,PI/2)
        if(motif==='clock'){
          if(id===101){
            // A master clock and an offset trial dial on a graduated slide.
            for(const s of sides){
              const u=s*.537,y=2.517+s*.346
              box(u,(y+1.099)/2,.658,.104,y-1.099,.093,brass)
              p(drum,metal,u,y,.732,.113,.402,.113,brass,0,PI/2)
              dial(u,y,.916,.607)
            }
            box(0,1.418,.898,1.644,.145,.11,steel)
            for(let i=-8;i<=8;i++)box(i*.093,1.418,.962,.029,i%4?.068:.139,.024,iron)
            box(.302,1.418,.999,.116,.273,.059,brass)
            break
          }
          const narrow=id===236||id===246
          dial(0,2.396,.919,narrow?.699:.946)
          if(id===99){
            hoop(0,2.396,.816,1.198,steel)
            for(let j=0;j<4;j++){
              const a=j*PI/2
              p(k.garnet,m.glow,1.096*sin(a),2.396+1.096*cos(a),.96,.091,.207,.075,0xa3e9fb,0,0,-a)
            }
            p(cap,metal,0,3.458,.987,.117,.217,.127,gold,0,0,PI)
          }
          if(id===237||id===306||id===236){
            for(const s of sides){
              const u=s*(id===306?1.092:.748)
              box(u,1.975,.834,.036,1.179,.04,gold)
              if(id===236)p(k.lampBell,metal,u,1.324,.851,.526,1.189,.512,brass)
              else round(u,1.47,.829,.119,.466,brass)
              if(id===306){
                box(s*.776,3.108,.81,.793,.073,.113,brass)
                round(u,2.231,.832,.048,1.814,steel)
                for(let j=-3;j<=3;j++)round(u,2.447+j*.166,.832,.085,.059,j?brass:gold)
              }
            }
          }
          if(id===237)for(let i=0;i<4;i++){
            const a=i*PI/2
            box(.459*sin(a),2.396+.459*cos(a),.987,.027,.839,.035,brass,metal,-a)
            badge(k.star,1.062*sin(a),2.396+1.062*cos(a),.984,.138,.153)
          }
          if(id===240||id===246)p(k.ratchet,metal,.479,1.589,.85,.739,.739,.684,id===246?0xb35925:brass)
          if(id===246){
            for(const [u,y,r] of [[.287,2.927,-.881],[.334,2.788,.479],[.458,2.647,-1.079]])
              box(u,y,.971,.051,.26,.041,iron,metal,r)
            for(const s of sides){
              chain(.872*s,2.879,6,.938)
              p(k.lampBell,metal,.872*s,1.478,.938,.508,1.329,.518,0xb15933)
            }
          }
          if(id===248){
            for(let j=0;j<8;j++){
              const t=.524*j
              box(1.191*sin(t),2.396+1.191*cos(t),.954,.472,.046,.051,steel,metal,-t)
              p(cap,metal,1.191*sin(t),2.396+1.191*cos(t),.952,.086,.223,.094,gold,0,0,PI/2-t)
            }
          }
          if(id===300){
            box(0,2.397,1.026,.039,2.464,.058,gold)
            p(rim,metal,0,2.397,1.148,.412,1.212,.642,brass)
            badge(k.sun,0,3.478,1.23,.324,.328)
            badge(k.moon,0,1.282,1.236,.223,.201,steel)
          }
        }
        if(motif==='gear'){
          const patina=0x287677
          function wheel(u,y,r,c,d=.909){
            box(u,(1.092+y)/2,.599,.113,y-1.092,.124,iron)
            p(k.ratchet,metal,u,y,d,r*2.37,r*2.37,.937,c)
            p(drum,metal,u,y,.804,.092,.529,.092,gold,0,PI/2)
            hoop(u,y,d+.074,.721*r,c===brass?iron:brass)
          }
          if(id===104){
            // The winding spring leaves the barrel tangentially, behind the ratchet.
            const coil=tube(Array.from({length:59},(_,j)=>{
              const t=j*PI/9,r=.109+j*.011
              return [r*sin(t),r*cos(t),0]
            }),.028,4,91)
            p(disc,m.edge,-.201,2.246,.792,.831,.831,1,0x243040)
            p(coil,metal,-.201,2.246,.87,1,1,1,gold)
            hoop(-.201,2.246,.883,.828,brass)
            wheel(-.201,2.246,.183,patina,1.011)
            wheel(.651,2.914,.371,brass,1.016)
            box(.184,2.747,.96,.065,.949,.061,steel,metal,-.809)
          }else if(id===106){
            for(const s of sides){
              box(.683*s,2.094,.701,.146,2.004,.174,oak,m.edge)
              wheel(.503*s,2.78,.529,s<0?patina:brass)
            }
            p(drum,metal,0,1.833,.816,.311,1.39,.311,oak,0,0,PI/2)
            for(let j=-5;j<=5;j++)hoop(j*.103,1.833,.816,.319,j%2?brass:gold,PI/2)
            box(-.261,2.78,1.099,.519,.091,.062,gold)
            p(drum,metal,-.029,2.78,1.214,.075,.268,.075,oak,0,PI/2)
            chain(.534,1.825,3,1.132)
            round(.534,1.317,1.132,.14,.284,steel)
          }else if(id===107||id===109){
            const fork=id===109
            wheel(0,2.781,fork?.427:.688,fork?brass:patina)
            if(fork){
              for(const s of sides){
                wheel(.636*s,2.584,.283,s<0?iron:steel)
                box(s*.174,3.256,1.074,.086,.497,.072,gold,metal,s*.741)
                box(s*.329,3.089,.979,.081,.107,.313,iron)
              }
              p(drum,metal,0,3.424,.924,.094,.431,.094,steel,0,PI/2)
            }
            box(0,fork?2.5:2.14,1.083,.061,fork?1.916:1.313,.073,brass)
            p(disc,metal,0,1.543,1.168,.341,.341,1,gold)
            hoop(0,1.543,1.18,.327,iron)
            badge(fork?k.sun:k.star,0,1.543,1.188,.204,.213,patina)
            if(!fork)for(const s of sides)box(s*.458,1.533,1.056,.125,.865,.169,iron)
          }else if(id===108){
            // Pins intentionally sit off centre. A diagonal connecting rod
            // runs in front of both eccentric wheels.
            for(const s of sides){
              const u=s*.422,y=2.29+s*.366
              wheel(u,y,.581,s>0?patina:brass)
              p(disc,metal,u,y,1.017,.414,.414,1,s>0?brass:iron)
              p(drum,metal,u,y+.216,1.133,.089,.239,.089,gold,0,PI/2)
            }
            box(0,2.506,1.164,.097,1.12,.093,steel,metal,-.856)
          }else if(id===115){
            wheel(0,2.652,.713,iron)
            for(const s of sides){
              chain(s*.814,3.278,10,.923)
              hoop(s*.814,1.617,.924,.111)
              box(s*.63,1.271,.813,.112,.298,.563,brass)
            }
            box(0,1.203,.856,1.245,.205,.633,iron,m.edge)
            for(let j=-5;j<=5;j++)box(j*.097,1.338,.878+.115*sin(j*2.186),.113,.061,.137,j%3?steel:brass,metal,j*.931)
          }else{
            for(const s of sides)wheel(s*.423,2.17+s*.25,.527,s>0?steel:brass)
            if(id===247){
              wheel(-.423,2.801,.39,patina)
              box(-.423,2.613,1.111,.068,.458,.063,gold)
              p(drum,metal,-.423,2.412,1.219,.071,.224,.071,oak,0,PI/2)
            }
            if(id===232)for(let j=-2;j<=2;j++){
              box(j*.379,2.399,.727,.046,2.464,.058,iron)
              p(cap,metal,j*.379,3.731,.727,.082,.438,.083,steel)
            }
          }
        }
        if(motif==='wheel'){
          hoop(0,2.14,.94,.994)
          hoop(0,2.14,.94,.864,oak)
          for(let i=0;i<6;i++)box(0,2.14,.94,.071,1.97,.083,oak,m.edge,i*PI/6)
          p(drum,metal,0,2.14,.931,.197,.542,.197,brass,0,PI/2)
          badge(k.sun,0,2.14,1.217,.148,.148)
          if(id===192)for(const s of sides)banner(s*.7,3.382,.328,2.021,0x942836)
        }
        if(motif==='mirror'){
          p(disc,id===213?metal:m.glass,0,2.14,.95,.77,.77,1,id===213?iron:0xb4deff)
          hoop(0,2.14,1,.782,id===210?iron:gold)
          if(id===255||id===211){
            p(k.cheek,metal,0,1.619,.997,.319,.359,.197,steel)
            p(k.visorSlit,m.edge,0,2.048,1.028,.292,.259,.193,iron)
          }
          if(id===180||id===258){
            badge(k.moon,0,2.14,1.056,.693,.679,steel)
            if(id===180)for(const s of sides)for(let j=0;j<3;j++)
              p(s>0?k.pinion:k.leftPinion,metal,s*.536,2.592,.811,.139,.842,.162,ivory,0,0,-s*(.484+.328*j))
          }
          if(id===210||id===198)for(let j=0;j<12;j++){
            const t=j*PI/6
            if(id===210)box(.713*sin(t),2.14+.713*cos(t),1.057,.043,.11,.041,iron,metal,-t)
            else if(j%3===0)badge(k.garnet,.813*sin(t),2.14+.813*cos(t),1.041,.127,.226,steel)
          }
          if(id===212)for(const t of [0,.94,2.73,3.91,4.62,5.47]){
            box(.206*sin(t),2.14+.206*cos(t),1.043,.038,.432,.031,iron,metal,-t)
            box(.564*sin(t+.081),2.14+.564*cos(t+.081),1.033,.029,.394,.038,gold,metal,-t-.244)
          }
          if(id===213){
            for(const s of sides){
              box(0,2.14,1.054,.08,1.52,.069,brass,metal,s*PI/4)
              chain(s*.854,2.774,6,.988)
              p(k.garnet,metal,s*.854,1.618,.974,.099,.297,.104,ivory)
            }
            for(let j=0;j<12;j++){
              const t=j*PI/6
              badge(k.star,.666*sin(t),2.14+.666*cos(t),1.021,.058,.072,steel)
            }
          }
        }
        if(motif==='star'){
          for(const tilt of [-.761,0,.781])hoop(0,2.24,.853,.873,gold,.217,tilt)
          hoop(0,2.24,.9,.557,brass,-.813,.69)
          box(0,2.24,.886,.047,2.245,.049,gold,metal,.366)
          p(k.garnet,m.glow,0,1.944,.921,.309,.582,.243,id===171?0x78c7e7:0xed9d3a)
          const count=id===303?12:4
          for(let j=0;j<count;j++){
            const t=j*PI*2/count
            badge(k.star,.867*sin(t),2.24+.867*cos(t),.989,.083,.088,ivory)
          }
          if(id===63||id===100)for(let j=0;j<7;j++){
            const a=-1.382+j*.438
            const r=1.138+(j%2)*.197
            const u=r*sin(a),y=2.214+r*cos(a)
            badge(j===0?k.moon:k.star,u,y,.71,j===0?.154:.099,.111,steel)
            box(u*.5,(2.214+y)/2,.655,.019,r,.021,brass,metal,-a)
          }
          if(id===64)badge(k.crownMark,0,3.431,.658,.511,.491)
          if(id===171){
            for(let j=0;j<3;j++){
              const u=.293+j*.213
              box(u,2.829,.846,.062,1.73-j*.242,.073,steel,metal,-.762)
              p(k.garnet,m.glow,u+.598-j*.076,3.413-j*.091,.881,.082,.211,.084,0x77cafa,0,0,-.762)
            }
          }
          if(id===258){
            p(disc,m.edge,0,2.239,1.199,.501,.501,1,iron)
            badge(k.moon,0,2.262,1.256,.452,.453,ivory)
          }
          if(id===305){
            p(drum,metal,0,2.243,1.271,.128,1.881,.129,brass,0,0,-1.278)
            for(const s of sides)p(drum,metal,s*.873,2.243+s*.266,1.271,.172,.162,.169,steel,0,0,-1.278)
          }
          if(id===308)dial(0,3.483,.946,.41)
          if(id===172)badge(k.crownMark,0,1.197,1.119,.611,.457)
          if(id===117){
            // The clock sits above the armillary rings on the same masonry spine.
            p(k.ogive,m.edge,0,.042,.291,1.682,6.953,.286,enamel,0,0,0,52)
            p(k.archivolt,m.edge,0,.032,.364,1.759,7.169,.143,steel,0,0,0,47)
            p(k.giltRib,metal,0,.034,.403,1.751,7.152,.077,gold,0,0,0,44)
            for(const s of sides){
              const u=1.824*s
              p(k.clusteredPier,m.edge,u,0,.273,.18,4.837,.197,steel,0,0,0,44)
              p(k.abacus,metal,u,4.437,.352,.267,.39,.305,brass)
              p(k.pinnacle,m.edge,u,4.776,.311,.283,1.373,.272,steel,0,0,0,43)
              banner(u,4.041,.353,2.475,0x173e77,k.star)
              lamp(u,4.726)
              box(u,4.729,.713,.297,.091,.753,brass)
            }
            p(disc,metal,0,5.163,.454,1.062,1.062,1,ivory,0,0,0,49)
            dial(0,5.163,.483,.938)
            for(let j=0;j<4;j++)badge(k.star,(j-1.5)*.392,3.941,.577,.092,.103,steel)
            badge(k.star,0,6.531,.486,.217,.341)
            p(k.spire,metal,0,7.12,.188,.392,.796,.342,gold,0,0,0,46)
          }
          if(id===298){
            for(const s of sides)dial(s*.767,1.532,.991,.29)
            for(const s of sides){
              box(s*1.917,1.958,.381,.191,3.918,.205,brass)
              p(cap,metal,s*1.917,4.116,.396,.167,.412,.181,gold)
              box(s*.978,3.674,.465,.137,2.144,.117,brass,metal,-s*1.451)
            }
            wings(3.511)
            hoop(0,3.742,.912,.439,brass)
            badge(k.moon,0,3.742,.938,.411,.392,steel)
            badge(k.star,0,3.742,1.051,.184,.229)
          }
        }
        break
      case 'water': case 'fire': case 'candle':
        if(id===220&&primary){
          // Blue clay urn, with a curved bank of votives rising behind it.
          for(let j=-6;j<=6;j++){
            const u=j*.143,d=.611+.015*j*j,h=1.258+.027*Math.abs(j)
            round(u,(1.094+h)/2,d,.065,h-1.094,iron)
            taper(u,h,d,(j%2?.863:1.273)-Math.abs(j)*.089)
          }
          p(k.urn,metal,0,1.102,1.083,1.117,1.459,1.082,0x265473)
          badge(k.moon,0,1.561,1.352,.142,.187,ivory)
          hoop(0,2.723,.646,.531)
          badge(k.moon,0,2.731,.686,.371,.383,steel)
          break
        }
        round(0,1.293,D,.237,.398,brass)
        p(k.basin,metal,0,1.237,D,.532,.688,.454,id===228?0xc09264:brass)
        round(0,1.823,D,.641,.102,gold)
        if(motif==='water'){
          round(0,1.888,D,.591,.049,0x39b6cc,m.glow)
          if(id===53){
            // A second, winged spout feeds the two stone troughs. The mouths
            // and water are in front of the feathers, clear of the banner.
            wings(2.352)
            round(0,2.184,D,.116,.637,brass)
            p(k.basin,metal,0,2.306,D,.338,.444,.269,gold)
            round(0,2.739,D,.401,.068,brass)
            round(0,2.789,D,.374,.041,0x45b5c0,m.glow)
            p(k.garnet,metal,0,3.031,D,.139,.348,.145,gold)
            for(const s of sides){
              const u=s*1.253
              box(u,.356,.916,1.021,.671,.734,0xb7b09b,m.edge)
              box(u,.715,.916,1.077,.095,.807,brass)
              box(u,.768,.916,.919,.029,.677,0x3193aa,m.glow)
              for(const q of sides)box(u+q*.393,.421,1.29,.081,.627,.073,brass)
              badge(k.moon,u,.388,1.314,.204,.216)
              round(u,.816,.51,.103,.269,brass)
              p(crook,metal,u,.93,.51,.941,1.133,.94,brass)
              round(u,1.219,1,.028,.812,0x58d0ce,m.glow)
              const stream=tube([[s*.327,2.794,.931],[s*.542,2.788,1.042],[s*.775,2.57,1.12],
                [s*.987,2.044,1.144],[s*1.14,1.369,1.142],[s*1.211,.785,1.134]],.038,5,12)
              p(stream,m.glow,0,0,0,1,1,1,0x59d4e0,0,0,0,23)
              for(const rad of [.094,.167])p(rim,metal,s*1.212,.792,1.118,rad,rad,.081,ivory,0,PI/2,0,16)
            }
          }else if(id===116||id===304){
            for(const s of sides){
              const u=s*.399
              round(u,2.647,.642,.087,1.642,0x69c7c2,m.glass)
              for(let i=0;i<9;i++)box(u,1.986+i*.18,.751,i%3?.16:.256,.028,.053,gold)
              round(u,3.457,.642,.146,.144,gold)
            }
            box(0,3.428,.636,.894,.166,.219,brass)
            if(id===304){
              p(k.ratchet,metal,.553,3.414,.736,.574,.574,.619,brass)
              chain(.729,3.351,7,.779)
              round(.739,2.147,.776,.138,.337,brass)
              round(-.399,2.517,.647,.122,.184,gold)
            }
            for(let i=0;i<6;i++)p(k.garnet,m.glow,0,2.103+i*.181,.884,.032,.081,.034,0x38d6d1)
          }else{
            round(0,1.895,.529,.089,.196,brass)
            p(crook,metal,0,1.963,.529,1,1,1,gold)
            round(0,2.196,1.043,.029,.594,0x58d0ce,m.glow)
          }
        }else if(motif==='fire'){
          if(id===19){
            // Torches laid out to cool. Only the lights beside the bowl are lit.
            round(0,1.894,.841,.578,.117,iron,m.edge)
            for(let i=-3;i<=3;i++)p(k.jewel,m.edge,i*.131,1.964,.948,.151,i%2?.096:.061,.158,0x4d4948)
            for(const s of sides){
              box(0,2.073,.872+s*.169,1.48,.09,.089,oak,m.edge,s*.213)
              box(s*.601,2.202,.871+s*.169,.319,.193,.197,iron,m.edge,s*.213)
              box(s*.516,2.184,.871+s*.169,.054,.206,.211,brass,metal,s*.213)
            }
            break
          }
          if(id===91)for(const s of sides){
            box(s*.748,1.879,.733,.077,1.581,.108,brass)
            p(k.garnet,m.glow,s*.748,2.662,.727,.089,.454,.092,light)
          }
          if(id===162){
            box(.669,2.094,1.094,.079,2.106,.066,iron,metal,-.249)
            box(.462,1.372,1.211,.28,.438,.167,iron,metal,-.249)
            hoop(.94,3.184,1.089,.117)
          }
          for(let i=0;i<7;i++){
            const x=(i-3)*.145,h=.761+.269*cos(i*3.2)
            p(parts.flame,m.flame,x,1.876+h*.496,.913,.121,h*.53,.144,light,0,0,(i-3)*-.076,16)
          }
          for(const s of sides)for(const t of [.191,.532])
            box(s*t,2.066,1.193,.047,.586,.053,iron,metal,-s*.261)
          box(0,2.303,1.193,1.379,.089,.068,brass)
          if(id===226)for(const s of sides)box(s*.342,1.923,1.116,.347,.261,.083,0x992439,m.plain,s*.294)
          if(id===113)p(crook,metal,-.782,1.538,.457,1.391,1.561,1.268,brass)
        }else{
          if(id===43){
            // The chapel's silver halo is set above a fretwork reading stand.
            hoop(0,2.747,.808,.79,steel)
            badge(k.star,0,2.828,.92,.562,.568)
            for(const s of sides){
              taper(s*.533,1.873,.854,.88)
              p(cube,m.edge,s*.222,2.158,1.076,.454,.063,.528,oak,0,.832,s*.193)
              p(cube,m.plain,s*.221,2.188,1.105,.394,.048,.481,ivory,0,.832,s*.193)
              for(let j=-1;j<2;j++)
                p(cube,metal,s*.224,2.214+j*.069,1.129-j*.064,.258,.013,.023,brass,0,.832,s*.193)
              box(s*.122,1.997,1.042,.054,.247,.088,brass)
            }
            break
          }
          for(let j=-3;j<=3;j++)taper(j*.153,1.873,.824+Math.abs(j)*.073,.956-Math.abs(j)*.152)
          if(id===72)for(const s of sides)for(let i=0;i<3;i++){
            const x=s*(.638+i*.116)
            round(x,1.562,.819,.069,.926-i*.171,brass)
            taper(x,2.02-i*.084,.819,.483-i*.078)
          }
        }
        break
      case 'wing': case 'raven': {
        const raven=motif==='raven'||id===184||id===290
        const tint=raven||id===284||id===150?iron:id===84||id===135||id===310?ivory:
          id===309||id===48||id===77?0x42827d:id===88||id===132?0xc58a57:gold
        const bird=raven||[60,68,78,84,88,131,175].includes(id)
        for(const s of sides)box(s*.348,1.89,.612,.094,1.659,.155,brass)
        box(0,2.49,.704,1.664,.106,.185,brass)
        if(id===130||id===132||id===169||id===309||id===150)banner(0,2.561,.548,1.408,id===150?0x9f1937:silk)
        if(primary){
          if(id===130||id===132){
            // The hinge and pin follow the roots of the single left or right fan.
            const u=id===130?.578:-.578
            round(u,1.611,.912,.132,1.047,brass)
            hoop(u,2.101,1.203,.438)
            p(disc,m.edge,u,2.101,1.171,.415,.415,1,enamel)
            badge(k.star,u,2.101,1.252,.312,.312)
            if(id===132)for(const y of [1.247,1.374,1.501])round(u,y,.912,.169,.092,silk,m.plain)
          }
          if(id===133||id===284)for(const s of sides)
            blade(s*.683,1.124,2.477,id===133?'sword':'axe',s*.607)
          if(id===48||id===239)for(const s of sides)
            p(k.pauldron,metal,s*.678,1.574,.946,.219,.213,.214,0xac8244,s*.286)
          if(id===76||id===127||id===139)for(const s of sides){
            box(s*.672,1.553,.677,.328,.861,.426,iron,m.edge)
            box(s*.921,1.767,.714,.137,1.399,.219,brass,metal,-s*.711)
            for(const y of [1.292,1.873])hoop(s*.679,y,.951,.088)
            if(id===139)p(k.garnet,m.glow,s*.692,1.413,1,.131,.339,.122,light)
          }
          if(id===131||id===135)for(const s of sides)for(let i=0;i<3;i++)
            box(s*.685,1.192+i*.188,.788,.648-i*.138,.184,.501-i*.069,0xa69e99,m.edge)
          if(id===185)for(let i=0;i<3;i++)
            p(k.pinion,metal,.367,1.151,.848+.116*i,.086,.575,.103,i===2?iron:gold,0,0,-1.393+i*.101)
        }
        wings(bird?2.011:2.104,tint)
        if(bird){
          round(0,1.342,.886,.32,.459,enamel,m.edge)
          for(const s of sides){
            p(k.garnet,metal,s*.114,1.554,.979,.064,.329,.078,gold)
            for(let j=-1;j<=1;j++)box(s*.124+j*.053,1.578,1.053,.034,.051,.194,brass)
          }
          p(k.garnet,metal,0,1.719,.932,.303,.879,.279,tint)
          p(k.helm,metal,0,2.446,.947,.177,.234,.14,raven?iron:ivory)
          p(k.ravenBill,metal,0,2.337,1.074,.169,.211,.119,gold)
          for(const s of sides)p(k.garnet,m.glow,s*.115,2.539,1.146,.038,.068,.037,raven?0xee342a:light)
          if(id===134){
            for(const s of sides){
              chain(.731*s,2.461,6,1.139)
              p(k.garnet,metal,s*.731,1.284,1.14,.125,.287,.125,0x55192a)
            }
            hoop(0,2.221,.931,.916,iron)
            badge(k.moon,0,3.212,.967,.327,.383,steel)
          }
          if(id===131)crown(0,2.682,.951,.882,gold)
          if(id===78||id===175){
            box(0,1.479,.978,1.658,.104,.162,brass)
            for(const s of sides)p(k.thorn,metal,s*.164,1.546,1.173,.122,.192,.111,gold)
          }
        }else{
          badge(k.escutcheon,0,1.679,1.001,.447,1.114,enamel)
          badge(k.sun,0,2.347,1.079,.253,.276)
          if(id===239)helmet(0,2.692,.974,steel)
          if(id===77)for(const s of sides)for(let j=0;j<5;j++){
            const a=.421+j*.412
            p(k.garnet,metal,s*.721*sin(a),2.159-.721*cos(a),1.116,.091,.299,.043,gold,0,0,s*(a-.91))
          }
          if(id===79){
            dial(0,2.283,1.127,.439)
            for(const s of sides){
              chain(s*.613,2.102,4,1.079)
              p(k.lampBell,metal,s*.613,1.273,1.094,.473,.916,.482,gold)
            }
          }
          if(id===168)crown(0,2.678,.936,.716,gold)
        }
        if(id===291&&primary){
          box(-.398,1.729,.888,.069,1.252,.11,brass)
          lamp(-.398,2.346)
        }
        if(id===310){
          chain(0,1.879,3,1.163)
          p(k.lampBell,metal,0,1.226,1.153,.478,.928,.473,steel)
        }
        if(primary&&raven){
          if(id===74||id===174)for(const s of sides){
            box(s*1.093,2.324,.647,.067,2.491,.084,brass)
            banner(s*1.09,3.506,.263,1.717,id===174?0x232234:0x57182b,k.moon)
          }
          if(id===82||id===288){
            box(0,1.491,1.004,1.956,.095,.143,brass)
            for(const s of sides)round(s*.713,1.328,1.012,.062,.487,iron)
            if(id===82)for(let i=-4;i<=4;i++)hoop(i*.171,1.492,1.009,.098,oak,PI/2)
            if(id===288){
              round(.618,1.614,1.093,.184,.147,gold)
              round(.618,1.811,1.093,.058,.317,brass)
              round(.618,1.986,1.093,.106,.071,gold)
            }
          }
          if(id===69){
            hoop(0,2.186,.742,.919)
            badge(k.crownMark,0,2.844,.833,.421,.382)
          }
        }
        if(id===127||id===139||id===310)for(const s of sides){
          chain(s*.713,2.41,6,1.087)
          if(id===310)p(k.lampBell,metal,s*.711,1.248,1.061,.431,.712,.438,steel)
        }
        break
      }
      case 'crown': case 'seal': case 'altar': case 'sun': case 'ivory':
        if(id!==136)for(const s of sides)box(s*.522,1.962,.55,.102,1.717,.177,brass)
        if(motif!=='crown'&&!(motif==='seal'&&[45,93,188,227].includes(id)))
          banner(0,2.771,.658,1.607,silk,motif==='seal'?k.crownMark:k.sun)
        if(motif==='altar'){
          blade(0,1.128,2.596,'sword')
          if(id===5){
            hoop(0,2.435,.821,.753)
            for(let j=-3;j<=3;j++){
              const t=j*PI/6
              badge(k.star,.749*sin(t),2.434+.749*cos(t),.883,.109,.107)
            }
          }
          if(id===42||id===144){
            p(k.basin,metal,0,1.116,.957,.307,.414,.321,brass)
            round(0,1.473,.954,.367,.057,0x842237,m.plain)
            if(id===42)for(const s of sides)p(k.urn,m.ruby,s*.722,1.113,.873,.518,1.24,.554,0xb52335)
          }
          if(id===121)for(const s of sides){
            banner(s*.834,3.027,.277,1.735,s<0?0x951e31:ivory,k.crownMark)
            round(s*.838,2.121,.511,.047,2.032,brass)
          }
          for(const s of sides)for(let j=0;j<(id===230?5:3);j++)
            taper(s*(.272+.113*j),1.1,.977,.458+j*.102,id===144?0xad1e27:ivory)
        }else if(motif==='crown'){
          const stone=0x9a8d84
          if(id===138){
            // The lion mask is built up from the shield, mane, muzzle and eyes.
            badge(k.escutcheon,0,1.121,.759,.913,1.673,iron)
            for(let i=0;i<14;i++){
              const t=i*PI/7
              p(k.garnet,metal,.323*sin(t),2.185+.344*cos(t),.835,.18,i%2?.609:.728,.115,i%2?brass:0x895228,0,0,-t)
            }
            p(k.helm,metal,0,1.936,.981,.331,.574,.165,0x996039)
            for(const s of sides){
              p(k.garnet,metal,s*.275,2.324,.941,.161,.378,.146,brass,0,0,-s*.38)
              p(k.jewel,metal,s*.19,2.183,1.234,.109,.058,.099,iron,0,0,s*.306)
              box(s*.224,2.267,1.227,.271,.075,.109,iron,metal,s*.328)
              p(k.helm,metal,s*.119,1.851,1.161,.126,.228,.093,0xbf8145)
              hoop(s*1.248,1.823,.752,.331,brass)
              p(disc,m.edge,s*1.248,1.823,.722,.302,.302,1,enamel)
              badge(k.sun,s*1.248,1.823,.823,.233,.233)
              box(s*1.029,1.822,.596,.698,.083,.239,brass)
            }
            p(k.jewel,metal,0,2.02,1.316,.157,.093,.099,iron)
            hoop(0,1.733,1.277,.164)
            crown(0,2.623,.783,1.052,gold)
            break
          }
          if(id===136){
            for(const s of sides){
              box(s*.311,1.209,.843,.589,.211,.676,stone,m.edge,s*.082)
              p(k.crownMark,metal,s*.379,1.354,1.172,.374,.633,.116,gold,0,0,-s*.266)
              blade(s*.413,1.164,2.317,'sword',s*.712,true)
            }
            for(let i=-1;i<=1;i++)p(k.jewel,metal,i*.224,1.178,1.269,.093,.047,.068,i?brass:0x972d36)
            break
          }
          if(id===181||id===281){
            if(id===181){
              hoop(0,2.173,.807,.866,iron)
              for(let i=0;i<16;i++){
                const t=i*PI/8,u=.864*sin(t),y=2.173+.864*cos(t)
                p(cap,metal,u,y,.91,.098,.325,.098,brass,0,PI/2)
                p(k.jewel,metal,u,y,1.097,.052,.049,.047,steel)
              }
            }
            for(const s of sides)chain(s*.711,2.723,8,1.063)
            if(id===281)for(let j=-3;j<=3;j++)box(j*.224,2.293,1.317,.049,2.416,.057,iron)
          }
          if(id===13||id===269||id===252){
            p(k.archivolt,metal,0,1.115,.687,.784,1.924,.122,brass)
            p(k.giltRib,metal,0,1.115,.751,.736,1.878,.108,gold)
            for(const s of sides){
              round(s*.79,1.781,.705,.06,1.373,brass)
              p(k.grilleSpike,metal,s*.792,2.462,.715,.837,1.093,.862,gold)
            }
            if(id===252)p(k.jewel,metal,0,2.335,.821,.42,.433,.227,0xa02232)
            if(id===269){
              p(disc,metal,.298,2.011,.912,.405,.405,1,0x822437)
              badge(k.crownMark,.298,1.865,.959,.241,.271)
              crown(-.344,1.107,.914,.811,gold)
              break
            }
          }
          if(id===141||id===154)for(const s of sides){
            if(id===141)blade(s*.719,1.113,2.417,'sword',s*.697)
            else for(let j=0;j<3;j++)blade(s*(.53+j*.237),1.11,1.219+j*.512,'sword')
          }
          if(id===59||id===276){
            const discY=2.154
            hoop(0,discY,.834,.576)
            p(disc,m.edge,0,discY,.818,.569,.569,1,id===59?0x174554:0x902340)
            badge(id===59?k.star:k.crownMark,0,id===59?discY:discY-.173,.922,.369,.437)
            if(id===59)for(const s of sides)for(let j=0;j<6;j++){
              const a=.249+j*.401
              p(k.garnet,metal,s*.82*sin(a),discY-.802*cos(a),.924,.083,.343,.091,gold,0,0,s*(a-1.026))
            }
            if(id===276)for(const s of sides)box(s*.211,1.559,.727,.264,.881,.053,silk,m.plain,s*.395)
          }
          if(id===61){
            p(k.cuirass,metal,0,1.12,.77,.254,.166,.181,iron)
            for(const s of sides)p(k.pauldron,metal,s*.609,1.767,.883,.209,.169,.192,steel)
            helmet(0,2.041,.792,steel,false)
          }
          if(id===148||id===27){
            for(const s of sides){
              p(k.plinth,m.edge,s*.72,1.09,.772,.242,1.529,.259,stone)
              badge(k.crownMark,s*.721,2.567,.843,.292,.469)
            }
            badge(k.escutcheon,0,1.456,.888,.516,1.467,enamel)
            badge(k.sun,0,2.25,.95,.332,.343)
          }
          if(id===44)wings(2.261)
          if(id===262){
            for(const s of sides){
              banner(s*.456,2.809,.419,1.511,s>0?0x275183:0x831729,k.crownMark)
              crown(s*.431,1.103,.89,.806,s>0?steel:gold)
            }
          }else{
            const lift=id===141?3.207:id===61||id===252?2.833:id===13?1.764:id===181?1.835:
              id===276||id===59||id===44?2.693:id===27||id===148?2.871:id===283?2.386:1.101
            if(lift>1.101){
              box(0,lift-.048,.782,1.026,.094,.742,brass)
              for(const s of sides)box(s*.337,(lift+1.068)/2,.518,.096,lift-1.068,.153,brass)
            }
            crown(0,lift,.806,1.133,id===283?iron:gold)
            if(id===283){
              round(0,1.328,.921,.187,.462,brass)
              helmet(0,1.553,.936,iron,false)
            }
            if(!primary||id===0||id===7||id===20||id===154||id===281){
              banner(0,2.771,.658,1.607)
              badge(k.crownMark,0,2.776,.691,.801,.797)
            }
          }
        }else if(motif==='seal'){
          box(0,1.144,.924,1.15,.112,.611,0x871b33,m.plain)
          round(0,1.273,.927,.299,.153,gold)
          round(0,1.598,.927,.089,.586,brass)
          round(0,1.907,.927,.224,.138,iron)
          hoop(0,2.996,.784,.511)
          if(id===45){
            wings(2.712)
            badge(k.sun,0,2.992,.887,.378,.417)
            box(0,2.331,.788,.144,.961,.109,brass)
          }else if(id===93){
            for(const s of sides){
              p(k.ratchet,metal,s*.51,2.431,.872,1.102,1.102,1.053,s<0?steel:brass)
              p(drum,metal,s*.51,2.431,.821,.109,.551,.11,gold,0,PI/2)
              box(s*.561,2.928,.784,.044,.968,.069,brass)
            }
            box(0,3.339,.792,1.27,.108,.125,gold)
            round(0,2.63,1.059,.073,1.394,iron)
            badge(k.star,0,2.991,1.164,.289,.292)
          }else{
            badge(k.crownMark,0,2.791,.844,.41,.392)
            box(0,2.731,.667,1.192,.088,.162,brass)
          }
          if(id===23)for(const s of sides){
            for(let j=0;j<3;j++)round(s*.472,1.192+j*.088,1.032,.152,.077,brass)
            p(k.garnet,metal,s*.467,1.418,1.046,.122,.396,.122,0x8b1b2a)
          }
          if(id===94)for(const s of sides)chain(s*.611,2.699,9,1.061)
          if(id===188){
            box(0,1.855,.587,1.434,1.504,.117,oak,m.edge)
            for(const s of sides){
              box(s*.657,1.822,.843,.114,1.391,.561,oak,m.edge)
              box(s*.657,1.415,1.13,.155,.105,.11,brass)
            }
          }
          if(id===227)for(const s of sides)for(let i=0;i<3;i++)taper(s*(.484+i*.133),1.108,1.202,.417+i*.087)
          if(id===274)for(const s of sides)box(s*.319,.791,1.303,.221,.711,.064,silk,m.plain,s*.29)
          if(id===114||id===188||id===227){
            for(const s of sides)box(s*.443,1.839,.919,.071,1.315,.076,gold)
            box(0,2.48,.944,1.148,.136,.206,brass)
            box(0,2.172,.921,.092,.465,.093,gold)
            box(0,2.598,.926,.881,.059,.061,gold,metal,.187)
          }
        }else{
          if(id===224||id===52)wings(2.381)
          hoop(0,2.821,.842,.684)
          badge(k.sun,0,2.827,.921,.544,.556,motif==='ivory'?ivory:gold)
          for(let j=0;j<12;j++){
            const t=j*PI/6
            box(.768*sin(t),2.821+.768*cos(t),.871,.041,j%2?.174:.419,.039,gold,metal,-t)
          }
        }
        break
      default: throw Error('Missing avenue study '+id)
    }
  }
}
