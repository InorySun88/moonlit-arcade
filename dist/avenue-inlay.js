import * as T from './vendor/three.js'
import {PI,sin,cos,join,V,grid} from './geometry.js'
import {halls,towerSite} from './avenue-plan.js'
import {front} from './outer-gate.js'
import {studies} from './avenue-studies.js'

const gold=0xeebd72,bronze=0xb7804c,pearl=0xffe6ba
const sides=[-1,1]
const crypt=id=>id>=193&&id<=220

// Leave the existing road, burial aisles, duelling ring and astronomical
// pavements intact. Run the border along actual returns, including notches.
export function marquetry({layout,put,plane,kit:k,cube,m,disc,cap,drum,arch,fitted,lanterns,flame},occupied){
  const metal=m.bronze
  const band=new T.RingGeometry(.973,1,40)
  const corner=join(sides.flatMap(s=>[
    new T.PlaneGeometry(2.317,.048).rotateZ(s*PI/4).translate(0,.812,0),
    new T.PlaneGeometry(.338,.338).rotateZ(PI/4).translate(s*.819,1.607,0)
  ]))
  // Follow the exposed edges of the drill ground and the swept eaves.
  // The feathered ends of each drift subside into the old pavement.
  const drift=grid(17,4,(u,v)=>{
    const f=sin(u*PI),wind=.9+.079*sin(17*u)+.069*cos(24*u)
    return [2*u-1,f*(.036+.096*wind)*(1-v*v)-.004,v*wind*(.374+.626*f)]
  },false,true)
  const frost=new T.Color(2.314,2.755,3.176)
  // Pleats narrow where the gold ties pull the long hall drapes together.
  const velvet=grid(12,14,(u,v)=>{
    const waist=Math.exp(-69*(v-.357)**2)
    return [(2*u-1)*(1-.731*waist),v+.015*(1-v)*cos(17*u),.063*(1-waist)*sin(21*u+.71*v)]
  })
  const crystal=new T.Color(1.94,.82,.246)
  // The lamp pavilion spans a single open bay beside the procession.
  const pavilion=layout.zones.get(58).cells[0]
  const roof=new T.ConeGeometry(1,1,4).rotateY(PI/4)
  const {x:px,z:pz,h:floor}=pavilion
  put(roof,m.edge,px,floor+6.312,pz,5.921,2.814,5.921,0x315a61)
  put(k.spire,metal,px,floor+7.457,pz,.611,.927,.611,gold)
  // Gilded swags hang from the eaves, leaving the north approach open.
  const swag=grid(18,3,(u,v)=>[2*u-1,.28*v-(.422+.11*v)*sin(u*PI),.062*sin(21*u+v)])
  const centre=front(put,px,floor,pz)
  for(const h of [3.256,3.902]){
    centre(drum,metal,0,h,0,.456,.103,.456,bronze,0,0,0,28)
    centre(drum,metal,0,h+.061,0,.391,.071,.391,gold,0,0,0,23)
  }
  centre(drum,m.glow,0,3.607,0,.332,.562,.332,crystal,0,0,0,32)
  centre(cap,metal,0,4.184,0,.489,.46,.489,bronze,0,0,0,26)
  centre(k.garnet,metal,0,2.884,0,.206,.343,.205,gold,0,0,0,21)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    centre(cube,metal,.394*sin(a),3.593,.394*cos(a),.046,.654,.043,gold,a,0,0,18)
    if(i<3)centre(k.chain,metal,0,4.438+i*.2,0,1,1,1,bronze,i*PI/2,0,0,19)
  }
  lanterns.push(V(px,floor+3.57,pz))
  for(let i=0;i<4;i++){
    const r=i*PI/2,p=front(put,px,floor,pz,r)
    // Three columns sit within existing walls. The open northeast corner
    // hangs from the trusses so the full ballista dodge lane stays open.
    if(i!==1){
      p(k.clusteredPier,m.edge,3.723,0,3.723,.243,2.871,.243,pearl)
      p(k.abacus,metal,3.723,.026,3.723,.289,.241,.289,bronze)
    }
    p(k.abacus,metal,3.723,2.671,3.723,.356,.241,.356,bronze)
    p(cube,metal,0,3.274,3.723,7.612,.106,.123,bronze)
    p(arch,m.edge,0,2.741,3.723,1.059,.624,.829,0xac9b81)
    p(arch,metal,0,2.741,3.723,1.011,.596,.903,bronze)
    p(cube,m.edge,0,4.894,3.723,7.847,.337,.79,0x7e7769)
    p(cube,metal,0,5.086,3.723,8.036,.081,.87,gold)
    p(k.sun,metal,0,4.757,3.261,.337,.337,.139,gold,PI)
    for(const s of sides){
      p(swag,metal,s*1.604,4.544,3.192,1.611,1,1,gold,PI,0,0,29)
      p(swag,m.plain,s*1.604,4.59,3.159,1.611,1,1,0x8a1427,PI,0,0,28)
      p(k.pennon,m.plain,s*3.041,2.517,3.117,.395,2.126,.827,0x912239,PI,0,0,29)
      p(k.sun,metal,s*3.041,3.72,3.056,.247,.26,.046,gold,PI,0,0,21)
      p(s>0?k.pinion:k.leftPinion,metal,s*.144,5.13,4.221,.862,.891,.309,bronze,0,0,0,38)
    }
    p(k.escutcheon,metal,0,4.755,4.246,.433,.944,.086,gold,0,0,0,29)
    p(k.star,m.glow,0,5.354,4.268,.267,.271,.063,crystal,0,0,0,23)
    p(drum,metal,3.723,4.17,3.723,.253,2.718,.253,bronze)
    p(k.spire,metal,3.723,5.476,3.723,.525,1.123,.525,gold)
  }
  function eagle(p,x,y,d,s){
    for(const side of sides){
      p(side>0?k.pinion:k.leftPinion,metal,x+side*.1,y+.29,d,.574,.85,.37,bronze,0,0,side*.31,28)
      p(side>0?k.rachis:k.leftRachis,metal,x+side*.1,y+.29,d+.044,.574,.85,.371,gold,0,0,side*.31,21)
      p(cube,metal,x+side*.104,y+.088,d+.131,.084,.179,.254,bronze,0,0,0,18)
    }
    p(k.garnet,metal,x,y+.113,d+.073,.264,.753,.323,gold,0,0,0,33)
    p(k.helm,metal,x,y+.798,d+.106,.184,.236,.168,pearl,-s*.5,0,0,25)
    p(k.ravenBill,metal,x-s*.086,y+.767,d+.286,.186,.176,.165,gold,-s*.5,0,0,24)
    p(k.jewel,m.glow,x-s*.013,y+.935,d+.361,.049,.046,.04,0xbc2d19,0,0,0,18)
  }
  // The reviewing stand and the three secret rites have a second layer
  // of architecture, separate from their accessible work tables.
  function rite(id,p,r,frontBay,display){
    if(id===44||id===46){
      const s=Math.sign((frontBay?1:-1)*(sin(r)-cos(r))),a=s*2.988
      const goldBird=id===44&&frontBay||id===46&&cos(r)>.5
      const y=goldBird?3.178:2.739
      // A narrow shaft lies within the parapet. The flared cap sits above head height.
      p(k.clusteredPier,m.edge,a,0,.169,.211,y,.207,0xaba392,0,0,0,36)
      p(k.abacus,metal,a,y-.262,.253,.383,.283,.371,bronze,0,0,0,38)
      if(goldBird)eagle(p,a,y,.411,s)
      else{
        p(k.basin,metal,a,y,.363,.362,.492,.357,bronze,0,0,0,31)
        p(flame,m.flame,a,y+.81,.363,.233,.52,.234,crystal,0,0,0,21)
      }
      if(!display){
        p(swag,metal,0,3.031,.413,2.958,1,1,gold,0,0,0,27)
        p(swag,m.plain,0,3.082,.46,2.958,1,1,0x8c1f34,0,0,0,26)
        for(const sign of sides){
          p(cube,metal,sign*2.868,1.662,.173,.107,3.326,.121,bronze,0,0,0,26)
          p(k.grilleSpike,metal,sign*2.868,3.323,.173,1.169,1.593,1.16,gold,0,0,0,26)
        }
        if(id===46){
          p(cube,metal,0,1.816,.137,.208,3.587,.213,bronze,0,0,0,37)
          p(k.ogive,m.glass,0,2.414,.561,.659,2.107,.088,0x5e99bc,0,0,0,34)
          p(k.giltRib,metal,0,2.414,.644,.69,2.137,.141,gold,0,0,0,26)
          p(k.moon,metal,0,3.305,.667,.436,.447,.08,pearl,0,0,0,21)
        }
      }
    }else if(id===45&&Math.abs(cos(r))>.5){
      p(k.ogive,m.edge,0,.15,.387,1.535,5.342,.184,0x271529,0,0,0,30)
      p(k.giltRib,metal,0,.15,.433,1.536,5.342,.088,gold,0,0,0,31)
      const h=cos(r)>0?3.8:2.435
      for(const s of sides){
        if(cos(r)>0)p(s>0?k.pinion:k.leftPinion,metal,s*.13,2.017,.541,.799,1.217,.20,gold,0,0,0,22)
        else p(cube,metal,0,2.29,.455,.1,4.18,.063,bronze,0,0,s*.591,24)
      }
      p(disc,m.edge,0,h,.558,.883,.883,1,0x671329,0,0,0,25)
      p(band,metal,0,h,.59,.879,.879,1,gold,0,0,0,25)
      p(k.sun,metal,0,h,.604,.801,.817,.116,gold,0,0,0,23)
    }else if(id===47&&!display){
      for(const s of sides){
        p(swag,metal,1.61*s,4.106,.68,1.619,1,1,gold,0,0,0,27)
        p(swag,m.plain,1.61*s,4.15,.713,1.619,1,1,0x9d2637,0,0,0,26)
      }
      p(k.pennon,m.plain,0,2.142,.663,.711,2.635,.822,cos(r)<-.5?0x961436:0x23524c,0,0,0,30)
      p(k.moonLeaf,metal,-.497,2.706,.703,.989,1.137,.061,gold,0,0,0,21)
      p(k.star,metal,0,4.031,.758,.26,.31,.058,pearl,0,0,0,25)
    }
  }
  const amberSlit=new T.Color(.386,.11,.016)
  // Side elevations of the five district crossings. Keep both jambs
  // in the thickness of the parapet. Leave the original gates independent.
  function gateSide(p,id,r,display){
    const cellar=id===68
    const clock=id===1||id===0&&sin(r)<0
    const crest=id===43?k.sun:clock?k.star:k.crownMark
    const tint=id===43?0x136366:clock?blue:wine
    const y=cellar?5.236:id===0||id===43?5.895:id===20?5.371:4.852
    const stone=cellar?0x696273:id===43?0xd6c4b2:0x898994
    const arch=(g,mat,z,w,b,c)=>p(g,mat,0,.719,z,w,b,.148,c,0,0,0,44)
    if(cellar){
      arch(k.ogive,m.edge,.083,3.084,y-.693,iron)
      for(const s of [-1,0,1]){
        const v=s*1.306
        const height=s?2.557:3.262
        p(k.slit,m.glow,v,1.211,.156,.258,height,.059,amberSlit,0,0,0,28)
        p(k.giltRib,metal,v,1.205,.207,.321,height+.083,.074,bronze,0,0,0,27)
        p(cube,metal,v,1.192+height*.441,.243,.048,height*.887,.038,iron,0,0,0,28)
        for(const y of [1.746,2.452])p(cube,metal,v,y,.245,.538,.068,.027,bronze,0,0,0,28)
      }
      p(cube,m.edge,0,.587,.098,7.604,.985,.38,stone,0,0,0,47)
    }
    if(cellar||id===0||id===43){
      arch(k.archivolt,m.edge,.21,3.112,y-.695,stone)
      arch(k.giltRib,metal,.254,3.143,y-.692,gold)
    }
    for(const s of sides){
      const u=3.392*s
      p(k.clusteredPier,m.edge,u,0,.026,.228,y,.231,stone,0,0,0,42)
      p(k.abacus,metal,u,y-.387,.069,.31,.396,.314,bronze,0,0,0,44)
      p(k.pinnacle,m.edge,u,y,.031,.333,cellar?.974:1.499,.331,stone,0,0,0,48)
      if(cellar)continue
      const a=s*(id===0?2.674:2.942)
      p(cube,metal,a,y-.742,.218,1.066,.087,.111,gold,0,0,0,34)
      p(k.pennon,m.plain,a,y-3.312,.224,.456,2.552,.386,tint,0,0,0,34)
      p(crest,metal,a,y-2.036,.303,.303,.441,.031,gold,0,0,0,26)
      p(k.basin,metal,u,2.157,.258,.234,.403,.213,bronze,0,0,0,32)
      p(flame,m.flame,u,2.796,.266,.165,.356,.178,crystal,0,0,0,17)
    }
    p(cube,m.edge,0,y,.067,7.41,.224,.331,stone,0,0,0,43)
    p(cube,metal,0,y+.103,.091,7.414,.066,.373,gold,0,0,0,39)
    if(cellar){
      eagle(p,0,y+.094,.113,sin(r))
      for(const s of sides){
        p(swag,m.plain,s*1.633,y-.041,.316,1.597,.682,.28,wine,0,0,0,29)
        p(k.star,metal,s*3.141,y-.349,.362,.174,.231,.04,gold,0,0,0,26)
      }
    }else if(clock){
      p(k.ratchet,metal,0,y,.334,1.934,1.934,1.121,bronze,0,0,0,39)
      p(disc,m.edge,0,y,.428,.549,.549,1,blue,0,0,0,37)
      p(k.moon,metal,0,y,.463,.493,.478,.11,gold,0,0,0,36)
    }else{
      for(const s of sides)p(s>0?k.pinion:k.leftPinion,metal,s*.434,y-.078,.327,.923,.789,.276,bronze,0,0,-s*.382,37)
      p(k.escutcheon,metal,0,y-.524,.321,.629,1.344,.137,tint,0,0,0,37)
      p(crest,metal,0,y+.174,.374,.469,.437,.098,gold,0,0,0,37)
      if(!display)eagle(p,0,1.084,.163,sin(r))
    }
  }
  // Frame only the closed returns. Work benches, beds and audience tiers
  // occupy the strip between a solid wall and its brass floor border.
  const wood=0x68362b,wine=0x891b33,blue=0x1b4066,iron=0x363744
  const cot=join(sides.flatMap(s=>[
    new T.BoxGeometry(2.375,.168,.093).translate(0,.457,s*.447),
    new T.BoxGeometry(.104,.467,.947).translate(s*1.127,.592,0),
    ...sides.map(q=>new T.BoxGeometry(.137,.918,.138).translate(s*1.153,.459,q*.438))
  ]))
  const blanket=grid(10,8,(u,v)=>{
    const end=Math.max(0,(v-.625)/.375)
    return [u*1.625-.785,.692+.028*sin(u*21+v)-.406*end*end,.986*Math.min(v,.756)-.22+.041*sin(19*u)*end]
  },false,true)
  const grill=join([
    ...[-3,-2,-1,0,1,2,3].map(j=>new T.BoxGeometry(.069,3.46-j*j*.096,.072).translate(.247*j,2.552-j*j*.048,0)),
    ...[1.418,2.738].map(y=>new T.BoxGeometry(1.87,.079,.106).translate(0,y,0))
  ])
  function seats(e,t,r,p,tint){
    const duel=t.id===254,X=Math.abs(sin(r))>.5
    const d=duel?1.723:1.525,mid=(.39+d)*.5,radius=(d-.39)*.5
    layout.block(e.x+mid*sin(r),e.z+mid*cos(r),X?radius:2.77,X?2.77:radius,duel?1.32:1.04).layer=t.h
    for(const s of sides){
      const x=s*1.37
      if(duel){
        for(let j=0;j<2;j++){
          const h=.41+j*.419,z=1.424-j*.618
          p(cube,m.edge,x,h/2,z,2.714,h,.616,0x857f80,0,0,0,41)
          p(cube,m.plain,x,h+.047,z,2.569,.099,.579,tint,0,0,0,29)
          p(cube,metal,x,h+.029,z+.287,2.577,.036,.049,gold,0,0,0,22)
        }
        for(const j of [-1,0,1])p(k.star,metal,x+.83*j,.215,1.739,.094,.118,.031,bronze,0,0,0,18)
      }else{
        p(cot,m.edge,x,0,.974,1,1,1,wood,0,0,0,32)
        p(cube,m.plain,x,.559,.975,2.211,.181,.846,0xcbb598,0,0,0,29)
        p(drum,m.plain,x+s*.889,.716,.971,.176,.818,.177,pearl,0,PI/2,0,22)
        p(blanket,m.plain,x-s*.147,0,.976,1,1,1,tint,0,0,0,28)
        for(const q of sides){
          p(cube,metal,x+q*1.153,.897,1.412,.156,.096,.161,gold,0,0,0,22)
          p(cube,metal,x+q*.574-s*.147,.548,1.449,.057,.25,.033,gold,0,0,0,17)
        }
      }
    }
  }
  const manacle=new T.TorusGeometry(.087,.012,4,10)
  // Recessed pieces in the spare window bays identify the workshops from
  // as far away as the next doorway. All brackets sit above the low sill.
  function wallTools(p,t,r){
    const {id}=t,station=t.u-t.zone.u
    const cold=id===100||id===255
    const mark=cold?0x6ec5c2:gold
    const box=(x,y,z,w,h,d,c,angle=0)=>p(cube,metal,x,y,z,w,h,d,c,0,0,angle,26)
    if(id===90||id===112||id===313){
      // Twin mould straps on the west side, unstrapped castings to the east.
      box(0,4.844,.838,2.435,.157,.458,wood)
      for(const s of sides){
        box(.852*s,4.465,.735,.159,1.034,.146,bronze,-s*.626)
        box(.196*s,4.328,.879,.053,.941,.069,bronze)
      }
      p(k.lampBell,metal,0,2.435,.84,1.712,5.417,1.285,id===313?gold:0x527879,0,0,0,34)
      p(drum,metal,0,2.457,.84,.614,.12,.462,gold,0,0,0,32)
      p(drum,metal,0,2.283,.821,.109,.267,.124,bronze,0,0,0,25)
      if(sin(r)>.5||id===112)for(const s of sides)box(s*.27,3.343,1.185,.081,1.534,.083,iron,-s*.268)
      p(k.star,metal,0,3.183,1.248,.167,.254,.041,mark,0,0,0,23)
    }else if(id===95||id===100||id===238||id===255){
      const y=id===95?3.688:3.347
      p(disc,id===255?m.glass:m.edge,0,y,.745,1.088,1.088,1,cold?blue:iron,0,0,0,36)
      p(band,metal,0,y,.807,1.113,1.113,1,mark,0,0,0,33)
      if(id===100){
        const sign=Math.sign(sin(r))
        p(band,metal,0,y,.841,.763,.412,1,gold,0,0,sign*(.233*station+.317),29)
        p(k.moon,metal,0,y,.891,.337,.394,.158,pearl,0,0,sign*.863,26)
        for(let i=0;i<7;i++){
          const a=i*2*PI/7+.433*station
          p(k.star,m.glow,.878*sin(a),y+.878*cos(a),.849,.066,.102,.056,0x99e2fa,0,0,-a,26)
        }
      }else if(id===255){
        const s=sin(r)>.5?1:-1
        p(k.helm,metal,.209*s,y+.119,.81,.424,.563,.394,pearl,s*.841,0,0,27)
        p(k.cheek,metal,.179*s,y-.56,.829,.407,.539,.334,bronze,s*.841,0,0,26)
        p(k.visorSlit,m.plain,.179*s,y+.014,.879,.499,.472,.414,iron,s*.841,0,0,27)
        p(k.moon,metal,-.328*s,y,.936,.648,.818,.162,bronze,0,0,s<0?PI:0,26)
      }else{
        for(let j=0;j<12;j++){
          const a=j*PI/6
          box(.898*sin(a),y+.898*cos(a),.827,.051,j%3?.127:.262,.055,bronze,-a)
        }
        if(id===95){
          box(0,y+.366,.883,.082,.763,.059,pearl)
          box(0,y-.561,.87,.076,1.122,.077,gold)
          p(disc,metal,0,2.566,.951,.397,.397,1,bronze,0,0,0,28)
          p(k.star,metal,0,2.566,1.003,.173,.273,.047,gold,0,0,0,22)
        }else for(let j=-2;j<=2;j++)box(j*.218,y,.849,.043,1.298-.14*Math.abs(j),.074,pearl,j===2?-.542:0)
      }
    }else if(id===106||id===109||id===232||id===247){
      const pikes=id===232
      const n=pikes?2:1
      for(let j=-n;j<=n;j++){
        const u=j*(pikes?.373:.637),y=2.892+(j%2)*.312
        box(u,3.188,.749,.068,2.152,.092,pikes?wood:bronze)
        if(pikes)p(cap,metal,u,4.482,.749,.152,.583,.116,pearl,0,0,0,31)
        if(Math.abs(j)>1)continue
        p(k.ratchet,metal,u,y,.871,.916,.916,1,j?bronze:gold,0,0,.172*station,18)
        p(drum,metal,u,y,.857,.108,.458,.108,iron,0,PI/2,0,26)
      }
      for(const y of [2.197,3.897])box(0,y,.794,2.085,.115,.186,bronze)
    }else if(id===124||id===144){
      p(k.pennon,m.plain,0,2.101,.73,1.117,2.491,.582,id===124?iron:wine,0,0,0,32)
      for(const s of sides){
        const x=id===124?.428*s:.629*s
        p(id===124?k.escutcheon:k.brokenBlade,metal,x,2.331,.826,id===124?.413:.951,1.273,.046,gold,0,0,0,27)
        if(id===124)p(k.star,metal,x,3.106,.88,.194,.276,.096,iron,0,0,0,23)
        else{
          p(k.bladeTip,metal,x,2.331,.826,.951,1.273,.046,pearl,0,0,0,23)
          p(k.garnet,m.glow,x,2.136,.878,.107,.245,.119,0xe74337,0,0,0,27)
        }
      }
      box(0,4.665,.713,2.398,.139,.14,bronze)
    }
  }
  function indoorBay(e,t,r,p){
    const {id}=t,side=Math.abs(sin(r))>.5
    const guard=id===119||id===299,store=id===51||id===272,chain=id===50||id===57||id===140||id===281
    const tint=id===299||id===177&&sin(r)>.5?blue:chain?iron:wine
    if(guard&&side&&!t.steps)seats(e,t,r,p,tint)
    if(chain||store){
      const key=id===281||store
      for(const s of sides){
        const u=s*1.772
        if(key){
          p(grill,metal,u,0,.583,1,1,1,id===281?iron:bronze,0,0,0,31)
          p(k.escutcheon,metal,u,1.764,.65,.408,.821,.093,iron,0,0,0,25)
          p(k.crownMark,metal,u,2.035,.697,.263,.248,.063,gold,0,0,0,24)
          continue
        }
        // Each outer shackle hangs from its own hook above the window.
        p(cube,metal,u,4.83,.711,1.687,.137,.227,bronze,0,0,0,28)
        for(const q of sides){
          const n=id===140?5+s*q:7-q
          const x=u+q*.717
          for(let j=0;j<n;j++)p(manacle,metal,x,4.714-.23*j,.693,.731,1.465,.917,iron,j%2?PI/2:0,0,0,19)
          p(band,metal,x,4.55-.23*n,.729,.215,.246,1,gold,0,0,0,24)
        }
      }
    }
    const mark=id===277?k.brokenBlade:guard&&id===299?k.star:id===140?k.moon:k.crownMark
    const roll=id===119?PI:0
    p(cube,metal,0,4.535,.752,2.317,.108,.134,bronze,0,0,0,31)
    p(k.pennon,m.plain,0,roll?4.516:1.918,.785,.914,2.601,.374,tint,0,0,roll,37)
    p(mark,metal,0,mark===k.star||mark===k.moon?3.59:3.008,.838,.593,mark===k.brokenBlade?1.447:.753,.093,gold,0,0,0,29)
    for(const s of sides)p(k.star,metal,s*.518,4.149,.832,.107,.144,.023,pearl,0,0,0,21)
  }
  // Gold, white and red courts follow the open edge of their foundations.
  // The piers stand on the existing parapet, leaving both traffic and sky
  // visible between them. The zodiac's twelve bays each mark a different hour.
  const centreStar=layout.zones.get(303).cells[12]
  const bearing=e=>(Math.atan2(e.x-centreStar.x,centreStar.z-e.z)+2*PI)%(2*PI)
  const zodiac=layout.walls.filter(e=>e.cell.id===303&&!fitted(e,e.cell)).sort((a,b)=>bearing(a)-bearing(b))
  function loggia(e,t,r,p){
    const {id}=t,side=Math.abs(sin(r))>.5
    const chime=[89,91,93,96,99,101,117,235,237,239,301,303].includes(id)
    const split=id===254||id===262
    const spear=[121,125,136,138,143,145,147,250,252,253,267,279,283].includes(id)
    const tint=id===279||id===283?iron:chime||split&&t.u-t.zone.u>=t.zone.w/2?blue:wine
    const stone=chime?0x829298:id===279?0x494856:0xa4998a
    const full=split||id===117&&side||id===303||id===250||id===143||id===279
    const archHeight=full?5.863:chime?4.738:4.331
    const rise=archHeight-1.067
    const cornice=full||spear&&side||!side&&chime
    if(cornice&&e.open){
      p(k.archivolt,m.edge,0,1.026,.186,3.169,rise,.431,stone,0,0,0,52)
      p(k.giltRib,metal,0,1.04,.249,3.178,rise,.074,gold,0,0,0,42)
    }
    if(e.open)for(const s of sides){
      const u=s*3.457
      p(k.clusteredPier,m.edge,u,.984,0,.219,archHeight-.871,.223,stone,0,0,0,41)
      for(const y of [1.211,archHeight-.246])p(cube,metal,u,y,.032,.589,.154,.558,bronze,0,0,0,36)
      p(cap,metal,u,archHeight+.451,.034,.324,.907,.316,tint,0,0,0,43)
      if(id===125||id===136){
        p(k.brokenBlade,metal,u,archHeight+.74,.12,.841,1.723,.163,pearl,0,0,0,43)
        p(cube,metal,u,archHeight+.878,.137,.751,.135,.152,gold,0,0,0,34)
      }else if(id===91||id===93||id===237||id===301){
        p(k.garnet,m.glow,u,archHeight+.617,.043,.116,.814,.129,crystal,0,0,0,37)
      }
      if(!cornice||split||id===70){
        p(k.pennon,m.plain,s*2.865,1.596,.239,.463,archHeight-1.638,.367,tint,0,0,0,38)
        p(chime?k.star:k.crownMark,metal,s*2.865,archHeight-.824,.272,.281,.42,.053,gold,0,0,0,26)
      }
    }
    p(cube,m.edge,0,archHeight,.018,7.608,.257,.474,stone,0,0,0,49)
    p(cube,metal,0,archHeight+.143,.019,7.61,.061,.491,gold,0,0,0,42)
    if(id===303){
      const angle=zodiac.indexOf(e)*PI/6,y=3.975
      p(cube,metal,0,5.214,.136,.081,1.214,.12,bronze,0,0,0,35)
      p(disc,m.edge,0,y,.169,.978,.978,1,blue,0,0,0,43)
      p(band,metal,0,y,.217,.994,.994,1,gold,0,0,0,41)
      for(let j=0;j<12;j++){
        const a=j*PI/6
        p(cube,metal,.815*sin(a),y+.815*cos(a),.239,.043,j%3?.091:.181,.031,bronze,0,0,-a,24)
      }
      p(cube,metal,.329*sin(angle),y+.329*cos(angle),.242,.072,.692,.064,gold,0,0,-angle,32)
      p(k.star,m.glow,.718*sin(angle),y+.718*cos(angle),.288,.149,.217,.163,crystal,0,0,-angle,31)
      p(k.sun,metal,0,y,.302,.174,.177,.109,pearl,0,0,0,26)
    }else if(chime){
      const n=id===235||id===301||id===96?1:0
      for(let j=-n;j<=n;j++){
        const size=n?1.18-.317*Math.abs(j):.929
        const u=j*1.014,y=archHeight-.81+.173*Math.abs(j)
        p(cube,metal,u,y+.41,.017,.071,.828,.071,bronze,0,0,0,27)
        if(id===235||id===301||id===96||id===89){
          p(k.lampBell,metal,u,y-.237,.051,size,size*1.389,size,id===96?0x457363:bronze,0,0,0,29)
          p(drum,m.glow,u,y-.252,.051,.074,.242,.076,crystal,0,0,0,22)
        }else{
          p(cap,metal,u,y+.016,.072,.352,.516,.349,bronze,0,0,0,26)
          p(drum,m.glow,u,y-.312,.072,.183,.497,.192,crystal,0,0,0,39)
          p(cap,metal,u,y-.651,.072,.268,.265,.257,gold,0,PI,0,25)
        }
      }
    }else{
      const y=archHeight-.624
      if(spear&&!side||id===254||id===70||id===256){
        for(const s of sides){
          p(swag,metal,s*1.62,y+.248,.257,1.63,1,.54,bronze,0,0,0,32)
          p(swag,m.plain,s*1.62,y+.293,.287,1.63,1,.54,tint,0,0,0,34)
        }
      }
      p(k.escutcheon,metal,0,y-.574,.251,.677,1.332,.137,bronze,0,0,0,42)
      p(k.escutcheon,m.plain,0,y-.481,.291,.574,1.178,.088,tint,0,0,0,39)
      p(id===143||id===279?k.sun:k.crownMark,metal,0,y+.053,.339,.357,.411,.054,gold,0,0,0,31)
      p(k.star,metal,0,y-.114,.349,.136,.183,.055,pearl,0,0,0,25)
    }
    if(id===254&&side&&!t.steps)seats(e,t,r,p,tint)
  }
  // All supports stand on parapets, not on the narrow bridge decks.
  function bridgeBay(p,t,r){
    const {id}=t,n=t.u-t.zone.u+t.v-t.zone.v
    const sign=sin(r+.79)<0?-1:1
    const dark=id===257||id===280
    const tint=dark?iron:id===148||id===151||id===253?wine:blue
    const rod=(u,y,w,b,c=bronze,a=0,d=.082)=>p(cube,metal,u,y,d,w,b,.114,c,0,0,a,36)
    const badge=(g,u,y,d,w,b,c)=>p(g,metal,u,y,d,w,b,.059,c,0,0,0,27)
    const hanging=id===97||id===98||id===234,scales=id===151||id===153
    const top=hanging?5.716:scales?4.635:id===120?2.584:dark?3.571:4.322
    for(const s of sides){
      const u=s*2.82
      p(k.clusteredPier,m.edge,u,.989,.013,.191,top-.854,.191,dark?0x514858:0x959091,0,0,0,39)
      p(cap,metal,u,top+.316,.013,.297,.709,.297,tint,0,0,0,41)
      rod(u,top-.179,.547,.113,gold)
      if(id===298||id===302||scales){
        p(drum,m.glow,u,top+.573,.008,.086,.42,.089,crystal,0,0,0,32)
        p(k.spire,metal,u,top+.679,.013,.409,.631,.409,gold,0,0,0,35)
      }
    }
    rod(0,top,5.959,.172,dark?iron:bronze)
    if(hanging){
      const count=id===97?0:1
      for(let j=-count;j<=count;j++){
        if(count&&!j)continue
        const x=j*1.246,y=top-.32,broken=id===234&&j===sign
        const length=broken?1.114:id===97?3.375:2.927
        const a=.292*sin(n*1.419+sign)*(j||1)
        const u=x+length*sin(a),v=y-length*cos(a)
        rod(x,top-.153,.541,.298,gold)
        rod((x+u)/2,(y+v)/2,.096,length,bronze,a)
        badge(k.ratchet,x,y,.181,.978,.978,bronze)
        if(broken){
          badge(k.brokenBlade,u,v-.372,.195,.559,.638,pearl)
          continue
        }
        const size=count?.581:.792
        p(disc,metal,u,v,.187,size,size,1,n%2?0x438084:bronze,0,0,0,39)
        badge(band,u,v,.201,size,size,gold)
        badge(id===234?k.moon:k.star,u,v,.234,.413,.48,pearl)
      }
    }else if(scales){
      // The western pan carries a crown. Across the gap a dial balances it.
      rod(0,top-.445,.091,.805)
      const y=top-.904
      rod(0,y,4.046,.124,gold,-sign*.116)
      for(const s of sides){
        const x=s*1.764,h=y-.206*sign*s-1.456
        for(const i of sides)rod(x+i*.341,h+.722,.044,1.592,bronze,i*.44)
        rod(x,h,1.456,.099,gold)
        if(s===sign){
          if(id===151)badge(k.crownMark,x,h+.018,.169,.578,.577,gold)
          else{
            p(disc,metal,x,h+.467,.161,.469,.469,1,blue,0,0,0,31)
            badge(band,x,h+.467,.206,.473,.473,gold)
            rod(x,h+.648,.061,.388,pearl,0,.236)
            rod(x+.113,h+.472,.313,.059,pearl,0,.235)
          }
        }else for(let j=0;j<3;j++)rod(x,h+.101+.134*j,1.032-.211*j,.127,j%2?bronze:gold)
      }
    }else if(id===120||id===280){
      if(id===120){
        for(let i=-4;i<=4;i++){
          const x=i*.579
          rod(x,1.938,.099,1.922,wood)
          p(cap,metal,x,3.158,.082,.186,.837,.183,pearl,0,0,0,32)
        }
      }else for(const s of sides){
        const x=s*1.329
        badge(k.ratchet,x,top-.22,.192,1.577,1.577,bronze)
        for(let j=0;j<10;j++)p(manacle,metal,x,top-.254-j*.197,.125,1.164,1.499,1.163,iron,j%2?PI/2:0,0,0,22)
        badge(k.escutcheon,x,1.064,.243,.377,.691,bronze)
      }
      rod(0,1.327,5.759,.139,bronze,0,.142)
    }else if(id===298||id===302||id===92){
      const bells=id===92||id===302
      for(let j=-1;j<=1;j++){
        const u=j*1.493,b=top-.639-((n+j+3)%3)*.222
        rod(u,(b+top)/2,.059,top-b)
        if(bells){
          const scale=id===92?1.246-.136*j:1.031
          p(k.lampBell,metal,u,b-.64*scale,.065,scale,2*scale,scale,n%2?0x4c7d76:gold,0,0,0,35)
          p(drum,m.glow,u,b-.662*scale,.065,.081,.246,.084,crystal,0,0,0,26)
        }else{
          badge(band,u,b-.477,.123,.517,.517,gold)
          badge(j?k.moon:k.star,u,b-.477,.168,.384,.416,pearl)
        }
      }
    }else{
      for(const s of sides){
        const x=s*1.423
        p(k.pennon,m.plain,x,1.599,.141,.897,top-1.572,.496,id===253&&s>0?0x941925:tint,0,0,0,39)
        badge(k.escutcheon,x,1.925,.211,.614,1.48,bronze)
        badge(k.escutcheon,x,2.066,.235,.532,1.269,dark?iron:0x554243)
        if(dark){
          p(k.helm,metal,x,2.568,.202,.208,.321,.108,0x95877d,0,0,0,26)
          p(k.cheek,metal,x,2.349,.201,.212,.282,.114,bronze,0,0,0,26)
        }else badge(id===148||n%2?k.crownMark:k.sun,x,2.583,.267,.392,.373,gold)
      }
    }
  }
  // Fit the crest within the existing approach ring, facing the traveller.
  for(const {room,cell,nx,nz,yaw} of layout.ports){
    const {x,z,h}=cell
    const radius=room===68?.823:1.449
    const p=front(put,x+nx*2.44,h,z+nz*2.44,-yaw)
    p(band,metal,0,.042,0,radius,radius,1,bronze,0,-PI/2,0,29)
    if(room===1){
      for(let j=0;j<12;j++){
        const a=j*PI/6
        p(plane,metal,1.19*sin(a),.048,-1.19*cos(a),.061,j%3?.159:.297,1,gold,-a,-PI/2,0,28)
      }
      for(const a of [-.691,1.341])p(plane,metal,.383*sin(a),.054,-.383*cos(a),.074,.924,1,pearl,-a,-PI/2,0,26)
      p(k.sun,metal,0,.062,0,.17,.17,.023,gold,0,-PI/2,0,25)
    }else{
      const symbol=room===0?k.sun:room===20?k.crownMark:room===43?k.star:k.moon
      p(symbol,metal,0,.052,room===20?.443:0,radius*.629,radius*.708,.03,gold,0,-PI/2,0,32)
      for(const s of sides)p(k.star,metal,s*radius*.842,.052,0,.105,.161,.021,pearl,0,-PI/2,0,23)
    }
  }

  for(const e of layout.walls){
    if(e.port||e.exit||e.shortcut||e.cell.bridgeGate||e.other?.bridgeGate)continue
    for(const t of [e.cell,e.other]){
      if(!t||crypt(t.id))continue
      const {id,h}=t,r=e.angle+(t===e.cell?0:PI),p=front(put,e.x,h,e.z,r)
      if(e.nx&&([0,1,20,43].includes(id)||id===68&&!fitted(e,t)))gateSide(p,id,r,fitted(e,t))
      if(id>=44&&id<=47)rite(id,p,r,t===t.zone.cells.at(-1),fitted(e,t))
      const [frame,emblem]=studies[id]
      const royal=frame==='court'||emblem==='crown'||emblem==='throne'
      const tint=royal?0x982933:frame==='stars'?0x2c5c91:frame==='forge'?0x775245:0x24635e
      const spare=!fitted(e,t)&&!occupied.has(e)&&!t.overpass
      if(spare&&e.nx&&[90,95,100,106,109,112,124,144,232,238,247,255,313].includes(id))wallTools(p,t,r)
      if(id===161&&e.cell.id===162){
        // The west face of the sentry platform is the blind footing of
        // the floor above. The two stone courses split around this seam.
        for(const s of sides){
          p(cube,m.edge,1.584*s,2.141,.401,3.073,3.489,.141,0x6a6361,0,0,s*.028,31)
          p(k.escutcheon,metal,s*1.731,1.198,.516,.894,1.986,.087,bronze,0,0,0,27)
          p(k.sun,metal,s*1.731,2.329,.563,.577,.599,.098,iron,0,0,0,24)
          p(drum,m.glow,s*2.846,2.736,.522,.123,.582,.143,crystal,0,0,0,32)
          p(cap,metal,s*2.846,3.247,.527,.222,.452,.227,bronze,0,0,0,26)
        }
        for(const [u,y,a] of [[.143,1.148,-.33],[.115,2.242,.44],[.03,3.296,-.334]])
          p(cube,m.plain,u,y,.502,.087,1.241,.027,0x14141d,0,0,a,28)
      }
      if(spare&&[50,51,57,119,140,177,272,277,281,299].includes(id))indoorBay(e,t,r,p)
      if(spare&&id===55&&!t.steps){
        // Specimen cases straddle the mullions. Keep the lowest shelf and
        // its retaining bar above eye level, including the chest bay.
        const count=e.nz?1:2,base=count===2?2.166:2.391
        p(cube,m.edge,0,base+count*.468,.601,1.473,count*.946,.129,wood,0,0,0,32)
        for(const s of sides)p(cube,metal,s*.683,base+count*.461,.742,.083,count*.977,.258,bronze,0,0,0,26)
        for(let j=0;j<count;j++){
          const y=base+.922*j
          p(cube,m.edge,0,y,.738,1.561,.119,.522,wood,0,0,0,31)
          p(cube,metal,0,y+.121,.968,1.482,.043,.067,bronze,0,0,0,24)
          for(let i=-1;i<=1;i++){
            const u=i*.389,big=j?i:!i
            p(k.urn,m.ruby,u,y+.059,.823,.631,big?1.357:.947,.531,big?0xec2231:0x951738,0,0,0,31)
            p(drum,metal,u,y+(big?.701:.504),.823,.082,.098,.086,gold,0,0,0,22)
            p(k.garnet,m.glow,u,y+.239,.953,.045,.107,.039,0xff2931,0,0,0,21)
          }
        }
        p(cube,metal,0,base+count*.922,.757,1.612,.102,.439,gold,0,0,0,31)
        p(k.garnet,m.ruby,0,base+count*.92,.795,.233,.54,.134,wine,0,0,0,31)
      }
      if(spare&&e.open&&!e.other&&e.h===h){
        if(id===48||id===88||id===149){
          // Keep the skyline between the pairs open to the gate beyond.
          for(const s of sides){
            const u=s*1.917,y=id===48?2.176:id===88?2.961:3.489
            p(k.clusteredPier,m.edge,u,0,0,.218,y,.207,0x8d8684,0,0,0,44)
            p(k.abacus,metal,u,y-.166,.023,.306,.172,.298,bronze,0,0,0,38)
            if(id===88){
              eagle(p,u,y,.08,s)
              p(k.sun,metal,u,y-.557,.227,.218,.242,.124,gold,0,0,0,28)
            }else if(id===48){
              p(k.escutcheon,metal,u,y-.908,.232,.569,1.229,.102,bronze,0,0,0,34)
              p(k.escutcheon,m.edge,u,y-.784,.27,.461,1.047,.072,0x245b60,0,0,0,32)
              p(k.star,metal,u,y-.14,.311,.219,.414,.185,gold,0,0,0,33)
              p(k.helm,metal,u,y+.133,.087,.311,.378,.266,bronze,0,0,0,35)
              for(const sign of sides)for(let j=0;j<3;j++){
                p(sign>0?k.pinion:k.leftPinion,metal,u+sign*.176,y+.023,.041+j*.047,
                  .222,.854-j*.088,.137,j%2?bronze:gold,0,0,-sign*(.237+.266*j),34)
              }
            }else{
              p(cube,metal,u,y,.139,1.829,.134,.153,gold,0,0,0,34)
              p(k.pennon,m.plain,u,1.229,.193,.74,2.232,.412,wine,0,0,0,36)
              p(k.brokenBlade,metal,u,1.94,.243,1.02,1.447,.049,pearl,0,0,0,34)
              p(k.bladeTip,metal,u-s*.246,2.157,.274,.929,1.223,.037,gold,0,0,-s*.38,34)
              p(cube,metal,u,1.935,.285,.946,.123,.058,gold,0,0,0,32)
              p(k.spire,metal,u,y+.018,.046,.437,.683,.442,bronze,0,0,0,33)
            }
          }
        }
        if((id===49||id===54)&&e.nz||id===59&&e.nx){
          const awards=id===59
          for(const s of sides){
            const u=s*2.511
            p(cube,metal,u,1.764,.017,.105,3.537,.122,bronze,0,0,0,42)
            p(cube,metal,u,3.263,.091,1.339,.101,.108,gold,0,0,0,38)
            p(k.pennon,m.plain,u,1.483,.14,.539,1.771,.561,id===49?blue:wine,0,0,0,38)
            p(awards?k.crownMark:k.star,metal,u,awards?2.36:2.671,.179,.372,.467,.043,gold,0,0,0,31)
            p(drum,m.glow,u,3.655,.026,.151,.411,.15,crystal,0,0,0,36)
            p(cap,metal,u,4.084,.026,.249,.481,.25,bronze,0,0,0,39)
          }
        }
      }
      if(id===9&&e.nz&&cos(r)<-.5){
        // On the south wall the gongs clear the tower's lower stone band.
        // The west drum and the stair exit remain on their original sides.
        p(cube,metal,0,4.797,.723,5.982,.143,.188,bronze,0,0,0,39)
        for(const s of sides){
          const u=s*1.48
          p(k.pennon,m.plain,u,2.107,.742,1.078,2.616,.629,wine,0,0,0,38)
          for(const q of sides)p(cube,metal,u+q*.463,4.363,.871,.061,.836,.059,gold,0,0,0,24)
          p(disc,metal,u,3.297,.891,.836,.836,1,bronze,0,0,0,36)
          p(band,metal,u,3.297,.933,.796,.796,1,gold,0,0,0,29)
          p(disc,m.edge,u,3.297,.946,.654,.654,1,iron,0,0,0,32)
          p(k.sun,metal,u,3.297,.958,.442,.442,.122,gold,0,0,0,31)
          p(k.jewel,metal,u,3.297,1.017,.148,.121,.187,pearl,0,0,0,26)
        }
      }
      const gallery=spare&&e.h===h&&!t.cut&&!t.above&&
        (id===303||id===117&&(e.nx||e.nz<0)||!e.other&&e.open&&[70,89,91,93,96,99,101,121,125,136,138,143,145,147,235,237,239,250,252,253,254,256,262,267,279,283,301].includes(id))
      if(gallery){
        const face=id===303&&!e.open?front(put,e.x+.799*sin(r),h,e.z+.799*cos(r),r):p
        loggia(e,t,r,face)
      }
      // The tall opening in Clock Window has no glass. From the star on
      // the pavement the sightline reaches the south face of the real dial.
      if(id===261&&e.other?.id===262){
        const sill=e.h-h+1.446
        p(cube,m.edge,0,sill-.147,.092,5.712,.287,.791,0x868689,0,0,0,66)
        p(cube,metal,0,sill,.102,5.824,.079,.862,gold,0,0,0,56)
        p(k.archivolt,m.edge,0,sill,.261,2.194,7.241,.581,0xac9f87,0,0,0,65)
        p(k.giltRib,metal,0,sill,.292,2.146,7.169,.092,gold,0,0,0,52)
        p(k.giltRib,metal,0,sill,.163,2.507,7.842,.195,bronze,0,0,0,55)
        for(const s of sides){
          p(k.clusteredPier,m.edge,s*2.603,0,.109,.291,sill+4.302,.231,0xbcb3a3,0,0,0,56)
          p(k.abacus,metal,s*2.603,sill+4.127,.129,.389,.274,.376,bronze,0,0,0,45)
          p(k.spire,metal,s*2.603,sill+4.389,.133,.846,1.076,.846,gold,0,0,0,48)
          p(k.pennon,m.plain,s*2.632,sill+.37,.44,.433,3.614,.648,0x862739,0,0,0,41)
          p(k.sun,metal,s*2.632,sill+2.741,.472,.267,.317,.119,gold,0,0,0,36)
        }
        const clock=towerSite(layout,false),dx=clock.x-e.x,dz=clock.z+20.46-e.z
        const x=e.x-7.76,z=e.z-7.76*dz/dx
        put(band,metal,x,h+.035,z,.642,.642,1,gold,0,-PI/2,0,24)
        put(k.star,metal,x,h+.039,z,.381,.591,.058,pearl,Math.atan2(dx,dz),-PI/2,0,22)
      }
      if((id===251&&Math.abs(sin(r))>.5||id===265&&Math.abs(cos(r))>.5)&&!fitted(e,t)){
        for(const s of sides){
          const u=s*1.098
          p(velvet,m.plain,u,.932,.544,.726,3.894,1,0x8b152a,0,0,0,32)
          p(cube,metal,u,2.322,.569,.416,.117,.158,gold,0,0,0,21)
          p(k.garnet,metal,u,2.081,.646,.072,.246,.07,bronze,0,0,0,19)
          p(cube,metal,u,4.81,.562,1.638,.134,.186,bronze,0,0,0,28)
          p(swag,m.plain,u,4.643,.738,.778,.681,.561,0x6f1126,0,0,0,29)
        }
      }
      if(id===314){
        // Seven open bays on each bank. Keep the aisle between the long
        // bell rack and the silver strings as wide as the two approaches.
        const centre=t.v-t.zone.v===3,top=centre?5.987:5.136
        p(k.archivolt,m.edge,0,.928,.197,3.221,top-.927,.421,0x667788,0,0,0,47)
        p(k.giltRib,metal,0,.943,.261,3.203,top-.941,.133,gold,0,0,0,41)
        for(const s of sides){
          p(k.clusteredPier,m.edge,s*3.481,0,.04,.223,5.198,.224,0x959399,0,0,0,37)
          p(k.abacus,metal,s*3.481,4.944,.093,.307,.306,.264,bronze,0,0,0,33)
          p(k.spire,metal,s*3.481,5.183,.054,.524,.653,.517,gold,0,0,0,42)
          p(k.pennon,m.plain,s*3.478,2.236,.382,.284,2.327,.376,0x1a4777,0,0,0,28)
          p(k.star,metal,s*3.478,3.541,.402,.197,.238,.052,gold,0,0,0,25)
        }
        if(!centre){
          p(cube,metal,0,5.243,.094,7.604,.182,.336,bronze,0,0,0,44)
          p(cube,metal,0,4.389,.284,.045,1.193,.045,bronze,0,0,0,22)
          p(k.garnet,m.glow,0,3.285,.291,.193,.567,.172,crystal,0,0,0,28)
          p(cap,metal,0,3.91,.283,.31,.243,.294,gold,0,0,0,23)
        }else if(cos(r)>.5){
          for(let i=-5;i<=5;i++){
            const a=i*.218
            p(k.trumpet,metal,2.34*sin(a),3.23+2.34*cos(a),.422,.687,.696,.688,gold,0,0,-a,22)
          }
          for(let i=-9;i<=9;i++){
            const x=i*.139
            p(cube,metal,x,4.022,.465,.021,2.819-.136*Math.abs(i),.025,0xd6e7ee,0,0,0,19)
          }
        }else{
          for(const s of sides)for(const y of [2.913,4.167]){
            p(cube,metal,s*1.962,y,.463,1.939,.078,.076,bronze,0,0,0,24)
            for(let j=0;j<3;j++){
              const u=s*(1.337+j*.603)
              p(cube,metal,u,y-.19,.492,.034,.383,.037,gold,0,0,0,19)
              p(k.lampBell,metal,u,y-.692,.493,.701,1.149,.714,gold,0,0,0,22)
              p(drum,metal,u,y-.698,.49,.066,.159,.066,bronze,0,0,0,17)
            }
          }
        }
      }
      if(id===243&&fitted(e,t)&&sin(r)<-.5){
        // Standing seams, a wind vane and three tuned chimes on the lee edge.
        const slope=.371
        p(cube,m.edge,0,5.084,1.238,7.368,.181,2.61,0x236369,0,slope,0,48)
        for(let j=-5;j<=5;j++)p(cube,metal,j*.703,5.178,1.278,.059,.072,2.64,bronze,0,slope,0,36)
        p(cube,metal,0,4.61,2.461,7.404,.219,.137,gold,0,0,0,44)
        for(const s of sides){
          p(cube,m.edge,s*3.326,2.81,.104,.224,5.61,.238,0x41434b,0,0,0,42)
          p(cube,metal,s*3.326,4.081,1.232,.112,.149,2.397,bronze,0,-.369,0,32)
          p(k.spire,metal,s*3.326,5.514,.104,.611,.84,.61,gold,0,0,0,39)
        }
        for(let j=-1;j<=1;j++){
          p(cube,metal,.301*j,4.29,2.456,.026,.468,.028,bronze,0,0,0,17)
          const length=.642+.189*j
          p(drum,metal,.301*j,4.077-length/2,2.456,.066,length,.066,gold,0,0,0,21)
        }
        p(cube,metal,0,6.147,.268,.134,1.379,.134,bronze,0,0,0,47)
        p(cube,metal,0,6.463,.269,2.749,.065,.068,gold,0,0,0,42)
        p(cap,metal,-1.387,6.463,.268,.233,.617,.094,gold,0,0,PI/2,42)
        for(const s of sides)p(k.pinion,metal,.571,6.508,.271+s*.027,.747,.483,.144,pearl,0,0,s*.179,25)
      }
      const snow=(id===233||id===242)&&!fitted(e,t)
      if(snow){
        const swept=id===242
        const margin=t.cut&&(e.nx*t.cut.dx||e.nz*t.cut.dz) ? .746 : swept?1.448:2.142
        for(const sign of sides){
          const u=sign*(swept?2.086:1.588)
          p(drift,m.edge,u,.002,.135,swept?1.543:2.133,swept?1.03:.81,margin*(sign>0?.776:1),frost,0,0,0,34)
          if(e.other)continue
          const y=t.h>7?1.551:1.061
          p(drift,m.edge,sign*2.412,y,-.278,t.h>7?.686:1.014,.751,.637,frost,0,0,0,32)
          for(const j of [-1,0,1]){
            const length=.31+.178*cos(j*5.37+sign*1.996+t.u)
            p(cap,m.glass,sign*2.413+.118*j,y-length/2,.333,.052,length,.047,0x89bfda,0,PI,0,19)
          }
        }
      }
      if(!snow&&!t.steps&&!t.overpass&&id!==65&&id!==66&&id!==52){
        p(plane,m.edge,0,.011,.828,7.58,.389,1,tint,0,-PI/2,0,29)
        for(const s of sides){
          p(plane,metal,0,.018,.828+s*.211,7.585,.051,1,bronze,0,-PI/2,0,29)
          p(plane,metal,s*2.965,.025,.828,.31,.31,1,gold,PI/4,-PI/2,0,23)
        }
      }
      // The vault's armillary is backed by a constellation across the west wall.
      if(id===63&&sin(r)>.5){
        p(disc,m.edge,0,2.759,.437,1.391,1.391,1,0x163555,0,0,0,29)
        for(const d of [.741,1.34])p(band,metal,0,2.759,.472,d,d,1,gold,0,0,0,21)
        p(k.moon,metal,-.23,2.873,.51,.621,.624,.047,pearl,0,0,0,19)
        for(let i=0;i<10;i++){
          const a=i*PI/5
          p(k.star,metal,1.015*sin(a),2.759+1.015*cos(a),.492,.083,.142,.029,gold,0,0,-a,18)
        }
      }
      // A winged crest in the drum room. Only mount it on the blind panel.
      if(id===9&&sin(r)<-.5||id===63&&cos(r)>.5){
        const y=id===63?3.371:3.018
        for(const s of sides){
          p(s>0?k.pinion:k.leftPinion,metal,s*.153,y,.716,1.082,1.22,.373,bronze,0,0,0,24)
          p(s>0?k.pinionFace:k.leftPinionFace,metal,s*.153,y,.739,1.082,1.22,.373,gold,0,0,0,19)
          p(k.pennon,m.plain,s*2.623,2.27,.608,.453,2.221,.695,0x79152a,0,0,0,27)
          p(k.sun,metal,s*2.623,3.59,.646,.29,.303,.045,gold,0,0,0,17)
        }
        p(k.escutcheon,metal,0,y-.3,.916,.469,1.238,.127,0x214356,0,0,0,23)
        p(k.star,metal,0,y+.416,.94,.297,.414,.076,gold,0,0,0,20)
      }
      if(id===12&&sin(r)<-.5){
        // The whole standard stays inside the canal wall, outside the artillery lanes.
        for(const s of sides){
          const u=s*2.319
          p(cube,metal,u,2.116,0,.117,4.23,.103,bronze,0,0,0,41)
          p(k.grilleSpike,metal,u,4.221,0,1.323,1.38,1.317,gold,0,0,0,34)
          p(cube,metal,u,3.937,0,1.591,.081,.089,gold,0,0,0,32)
          p(k.pennon,m.plain,u,1.378,.093,.672,2.526,.534,0x9b1633,0,0,0,41)
          p(k.crownMark,metal,u,2.76,.126,.43,.506,.054,gold,0,0,0,26)
          p(k.star,metal,u,2.259,.129,.147,.216,.052,gold,0,0,0,23)
        }
      }
      // Tiered votive stands ride the outer parapets of the candle court.
      // All the wax, rails and sockets lie inside the existing masonry width.
      if(id===72&&!fitted(e,t)){
        for(const s of sides){
          const u=s*1.347
          for(const sign of sides)p(cube,metal,u+sign*.676,1.479,.091,.086,.849,.184,bronze,0,0,0,27)
          for(const tier of [0,1]){
            const y=1.512+tier*.307,d=.219-tier*.167,n=4-tier
            p(cube,metal,u,y,d,1.591,.066,.141,gold,0,0,0,27)
            for(let j=-n;j<=n;j++){
              const v=u+j*(tier?.206:.167),length=.224+(n-Math.abs(j))*.076+.054*sin(j*3.1+s)
              p(drum,m.plain,v,y+length*.5,d,.047,length,.047,pearl,0,0,0,22)
              p(cap,m.glow,v,y+length+.064,d,.038,.156,.039,crystal,0,0,s*.106,19)
            }
          }
        }
        lanterns.push(V(e.x+.57*sin(r),h+2.151,e.z+.57*cos(r)))
      }
      if(!e.open||h!==e.h||halls.has(id)||fitted(e,t)||occupied.has(e))continue
      if(h===0&&Math.abs(e.x)<26.62||id===107&&e.nx<0||id===172&&e.nz)continue
      // Inset roundels and brace rails sit inside the thickness of the parapet.
      for(const s of sides){
        p(cube,metal,1.95*s,.55,.299,3.244,.061,.035,bronze,0,0,0,26)
        p(k.escutcheon,metal,s*1.83,.153,.323,.331,.691,.042,tint,0,0,0,19)
        p(royal?k.crownMark:k.star,metal,s*1.83,royal?.413:.53,.354,.207,.203,.026,gold,0,0,0,17)
      }
      if(spare&&(id===80||id===129||id===137)&&!e.other&&e.nx&&!t.steps){
        const stage=t.u-t.zone.u
        for(const s of sides){
          const u=s*2.391,y=id===129?3.68+(stage%4)*.486+.223*s:3.97
          p(cube,metal,u,y*.5,.052,.114,y,.116,bronze,0,0,0,41)
          p(cap,metal,u,y+.32,.052,.162,.691,.153,gold,0,0,0,34)
          if(id===137){
            p(k.brokenBlade,metal,u,2.382,.198,1.047,2.116,.144,pearl,0,0,0,31)
            p(k.bladeTip,metal,u,2.382,.198,1.047,2.116,.144,pearl,0,0,0,31)
            p(cube,metal,u,2.378,.162,1.094,.16,.237,gold,0,0,0,29)
            p(k.star,metal,u,2.372,.282,.178,.221,.218,wine,0,0,0,24)
          }else{
            p(cube,metal,u,y-.222,.114,2.121,.082,.072,gold,0,0,0,34)
            p(k.pennon,m.plain,u,1.581,.185,.918,y-1.801,.721,id===80?iron:wine,0,0,0,37)
            p(id===129?k.crownMark:k.sun,metal,u,y-1.431,.243,.544,.567,.052,gold,0,0,0,26)
          }
        }
      }
      if(spare&&!e.other&&!t.above&&!t.cut&&!t.steps&&
        (e.nx?[92,97,98,120,148,151,234,253,257]:[153,280,298,302]).includes(id)){
        bridgeBay(p,t,r)
        continue
      }
      if([0,1,20,43,68].includes(id)||gallery||id===80||id===129||id===137||id===314||e.other||t.above||t.cut||t.overpass||(t.u+t.v)%2===0)continue
      // A cedar staff replaces the unlit cap. A finial and split pennon
      // stay within the parapet, with the bay next to it left open to the sky.
      const flag=royal||frame==='chapel'
      p(drum,metal,0,1.443,0,.237,.559,.237,bronze,0,0,0,37)
      if(flag){
        p(cube,metal,0,3.019,0,.108,3.19,.104,bronze,0,0,0,48)
        p(cube,metal,0,4.03,0,1.793,.071,.103,gold,0,0,0,42)
        p(k.grilleSpike,metal,0,4.461,0,1.38,1.89,1.38,gold,0,0,0,39)
        p(k.pennon,m.plain,0,1.84,.171,.701,2.19,.652,tint,0,0,0,33)
        p(k.crownMark,metal,0,3.131,.214,.486,.422,.135,gold,0,0,0,23)
        p(k.sun,metal,0,2.735,.234,.222,.242,.179,pearl,0,0,0,19)
      }else{
        p(drum,m.glow,0,2.031,0,.164,.61,.164,crystal,0,0,0,35)
        p(cap,metal,0,2.613,0,.328,.687,.328,tint,0,0,0,43)
        p(k.spire,metal,0,2.815,0,.246,.31,.246,gold,0,0,0,36)
      }
    }
  }
  for(const {x,z,h,base,angle,cell,other} of layout.arches){
    if(crypt(cell.id)||crypt(other.id))continue
    for(const t of [cell,other]){
      if(!halls.has(t.id))continue
      const p=front(put,x,(h+base)/2,z,angle+(t===cell?0:PI))
      for(const s of sides){
        const u=2.942*s
        p(k.clusteredPier,m.edge,u,0,.362,.293,3.612,.212,pearl,0,0,0,22)
        p(k.abacus,m.bronze,u,3.231,.411,.411,.44,.279,bronze,0,0,0,13)
        p(k.escutcheon,metal,u,3.871,.447,.434,1.349,.085,0x314451,0,0,0,25)
        p(k.sun,metal,u,4.741,.479,.257,.277,.058,gold,0,0,0,22)
      }
    }
  }

  // The lamps sit at each road tile's centre. Cut the new metalwork to
  // surround their luminous diamonds instead of paving over them.
  function inlay(p,g,x,z,w,d,c=gold,a=0,y=.041,mat=metal){
    p(g,mat,x,y,z,w,d,.012,c,a,-PI/2,0,43)
  }
  function wings(p,span,z){
    for(const s of sides)for(let i=0;i<5;i++){
      const root=span*(.071+i*.016)
      inlay(p,s>0?k.pinion:k.leftPinion,s*root,z+span*(i*.024-.012),
        span*.163,span*(.736-.048*i),i%2?bronze:gold,-s*(.221+.311*i),.045+.003*i)
    }
  }
  function blade(p,x,z,span,broken){
    inlay(p,k.brokenBlade,x,z,.58*span,span,pearl,0,.054)
    inlay(p,k.bladeTip,x+(broken?.136*span:0),z-(broken?.092*span:0),.59*span,span,broken?gold:pearl,broken?.158:0,.056)
    inlay(p,plane,x,z,span*.47,.162,gold,0,.059)
    inlay(p,plane,x,z+span*.15,span*.094,span*.319,bronze,0,.061)
    inlay(p,k.star,x,z,span*.081,span*.099,iron,0,.068)
  }
  for(const {id,cells,w,d,height:h} of layout.zones.values()){
    if(id===68){
      // The moon in the centre points to the wine door. The narrow copper
      // channels stop before the flights and leave both stair lips bare.
      const p=front(put,cells[1].x,h,cells[1].z-3.8)
      for(const s of sides){
        for(const u of [1.516,1.796])inlay(p,plane,s*u,0,.074,15.176,bronze)
        for(let j=-3;j<=3;j++)inlay(p,plane,s*1.657,j*2.093,.33,.33,gold,PI/4,.044)
      }
      for(let j=-1;j<=1;j++){
        const z=j*3.8
        inlay(p,band,0,z,1.231,1.231,bronze)
        inlay(p,j?k.star:k.moon,0,z,j?.367:.836,j?.98:.84,pearl,0,.053)
      }
    }
    if([196,202,204,206,208,219].includes(id)){
      // Tombs follow the real paving joints under the vaulted spans. Keep
      // the procession's original east-west strips and medallions on top.
      const x=cells[0].x+3.8*(d-1),z=cells[0].z-3.8*(w-1),p=front(put,x,h,z)
      for(const t of cells){
        if(t.cut)continue
        const u=t.x-x,v=t.z-z
        for(const s of sides){
          inlay(p,plane,u+s*3.629,v,.131,7.552,0x23303c,0,.0106,m.edge)
          inlay(p,plane,u,v+s*3.629,7.552,.131,0x23303c,0,.0107,m.edge)
          if(id===196||id===204||id===206||id===219)
            inlay(p,plane,u,v,.103,10.256,0x505154,s*PI/4,.0117,m.edge)
        }
        inlay(p,plane,u,v,.689,.689,bronze,PI/4,.0124)
        inlay(p,plane,u,v,.536,.536,iron,PI/4,.0131,m.edge)
        inlay(p,k.star,u,v,.183,.297,pearl,0,.0142)
      }
      if(id===196){
        inlay(p,k.escutcheon,0,2.875,2.739,5.536,bronze,0,.034)
        inlay(p,k.escutcheon,0,2.578,2.499,5.04,0x1d4545,0,.04,m.edge)
        for(const s of sides)for(let j=0;j<4;j++)
          inlay(p,plane,s*.841,1.081-.768*j,1.728,.388,j%2?bronze:gold,s*.233,.048)
        inlay(p,k.star,0,0,.693,1.843,iron,0,.068)
      }else if(id===202){
        // The eight lids have a corresponding footprint beneath their chains.
        for(const s of sides)for(let i=0;i<4;i++){
          const q=front(put,x+s*5.15,h,z+(1.5-i)*6.38,-s*.616)
          inlay(q,plane,0,0,2.551,4.637,0x353943,0,.021,m.edge)
          for(const j of sides){
            inlay(q,plane,j*1.102,0,.071,4.245,bronze)
            inlay(q,plane,0,j*1.913,2.171,.092,bronze)
          }
          inlay(q,k.crownMark,0,-.614,.707,.596,gold,0,.055)
          for(const j of sides)inlay(q,plane,0,.719,.119,1.931,pearl,j*.889)
        }
      }else if(id===204){
        // A twelve-pointed rose mirrors the suspended votive lights.
        for(const r of [1.284,2.315,2.786])inlay(p,band,0,0,r,r,bronze)
        for(let i=0;i<12;i++){
          const a=i*PI/6
          inlay(p,k.star,1.957*sin(a),1.957*cos(a),.226,.811,i%3?bronze:pearl,a,.052)
        }
        inlay(p,k.moon,0,0,1.014,1.062,pearl,-.732,.053)
      }else if(id===206){
        // Rows of nameless, sealed plots stay clear of the transverse aisle.
        for(let i=-2;i<=2;i++)for(const v of [-10.751,-3.231,10.787]){
          if(i===-2&&v<0||i===-1&&v>0)continue
          const u=7.6*i
          for(const s of sides){
            inlay(p,plane,u+s*1.783,v,.114,5.173,bronze,0,.032)
            inlay(p,plane,u,v+s*2.532,3.561,.114,bronze,0,.032)
            inlay(p,k.star,u+s*1.783,v-2.539,.254,.347,pearl,0,.044)
          }
          inlay(p,plane,u,v-1.161,2.08,.752,iron,0,.028,m.edge)
          inlay(p,plane,u,v-1.161,1.821,.48,0x6d6d67,0,.037,m.edge)
        }
      }else if(id===208){
        // Leave the north star of the processional path intact.
        const echo=new T.RingGeometry(.973,1,32,1,PI*.742,PI*1.516)
        for(let i=-1;i<=1;i++){
          const r=i?2.143:2.943
          for(let j=0;j<3;j++)inlay(p,i?band:echo,5.94*i,0,r-.433*j,r-.433*j,j%2?pearl:bronze)
          inlay(p,k.star,5.94*i,0,r*.279,r*.411,gold,0,.052)
        }
      }else{
        for(let j=0;j<8;j++){
          const u=(j-3.5)*3.184
          inlay(p,plane,u,-3.368,1.813,2.782,bronze,0,.024)
          inlay(p,plane,u,-3.368,1.648,2.613,iron,0,.028,m.edge)
          for(let i=0;i<3;i++)inlay(p,plane,u,-3.178+i*.338,1.153-i*.143,.063,gold)
          inlay(p,k.crownMark,u,-3.622,.546,.577,pearl,0,.053)
        }
      }
    }
    if(crypt(id)||h<0||id===65||id===66)continue
    if(id===4){
      // Three shield bosses in each runner echo the two wall racks.
      for(const t of cells){
        const p=front(put,t.x,h,t.z)
        for(const s of sides)inlay(p,plane,0,s*1.049,7.6,.093,bronze)
        for(let j=-1;j<=1;j++){
          const r=j?.477:.804,u=j*2.181
          inlay(p,plane,u,0,1.95*r,1.95*r,bronze,PI/4,.027)
          inlay(p,disc,u,0,r,r,wine,0,.034,m.edge)
          inlay(p,band,u,0,r,r)
          inlay(p,k.star,u,0,.616*r,.827*r,pearl,0,.051)
        }
      }
    }
    if(id===81||id===85){
      // One unbroken bay across the turning platform, outside the stair cut.
      const a=cells[id===81?0:2],p=front(put,a.x+3.8,h,a.z-(id===81?1.254:0))
      if(id===81){
        for(const s of sides){
          inlay(p,plane,s*1.834,0,.199,4.627,bronze,0,.037)
          inlay(p,plane,1.271,s*1.791,6.472,.154,bronze)
        }
        for(let j=-2;j<=2;j++){
          inlay(p,k.pinion,j*.493,.917,.381,1.739-j*.161,j%2?iron:bronze,-.272,.048+.003*j)
        }
        inlay(p,plane,.374,0,3.549,.177,iron,.647,.064,m.edge)
      }else{
        inlay(p,disc,0,0,2.849,2.849,iron,0,.026,m.edge)
        for(const s of sides){
          inlay(p,k.moon,s*.435,-.793,1.271,1.478,gold,s>0?PI:0,.043)
          inlay(p,plane,s*2.967,0,.156,s<0?7.04:12.994,bronze)
          for(const z of s<0?[0,2.976]:[-4.376,0,4.376])inlay(p,k.star,s*2.967,z,.355,.481,pearl,0,.054)
        }
        inlay(p,band,0,0,2.763,2.763)
        inlay(p,plane,0,.304,.25,7.614,bronze,0,.047)
        inlay(p,k.bladeTip,0,1.308,2.991,4.774,pearl,0,.066)
      }
    }
    if(id===48||id===88){
      const x=id===48?cells[3].x:cells[2].x+3.8,z=id===48?cells[3].z:cells[2].z-3.8
      const p=front(put,x,h,z)
      for(const s of sides){
        const r=id===48?4.618:5.077
        inlay(p,plane,s*r,0,.095,22.46,bronze)
        for(let j=-2;j<=2;j++){
          inlay(p,plane,s*r,j*4.519,.631,.631,gold,PI/4,.045)
          inlay(p,plane,s*r,j*4.519,.387,.387,iron,PI/4,.05,m.edge)
        }
      }
      if(id===48){
        // Two facing ranks, with the original three lamps on the axis.
        for(const t of [cells[0],cells[3],cells[6]]){
          const d=t.z-z
          inlay(p,band,0,d,1.082,1.082)
          inlay(p,band,0,d,1.44,1.44,bronze)
          for(const s of sides)inlay(p,k.star,0,d+s*1.99,.265,.714,pearl)
          wings(p,3.422,d+1.509)
        }
      }else{
        for(const s of sides){
          const q=front(put,x,h,z+s*6.743,s>0?0:PI)
          inlay(q,k.escutcheon,0,2.486,2.941,4.869,0x214c4e,0,.025,m.edge)
          inlay(q,k.escutcheon,0,2.201,2.639,4.319,bronze,0,.04)
          inlay(q,k.escutcheon,0,1.974,2.472,3.902,iron,0,.045,m.edge)
          wings(q,3.669,.722)
          inlay(q,k.star,0,.201,.661,1.256,pearl,0,.065)
        }
        inlay(p,k.crownMark,0,.733,1.657,1.755,gold,0,.056)
        inlay(p,band,0,0,2.244,2.244,bronze)
      }
    }
    if(id===49||id===54){
      const {x,z}=cells[3],east=id===49,p=front(put,x,h,z,east?PI/2:-PI/2)
      // The horn flares toward the lock. The three arcs of sound surround
      // the lamp, and the approach keeps its own blue or crimson border.
      const sound=new T.RingGeometry(.966,1,26,1,1.081,PI-2.162)
      for(const s of sides){
        inlay(p,plane,s*2.777,.049,.493,21.382,east?blue:wine,0,.023,m.edge)
        inlay(p,plane,s*2.541,.049,.056,21.382)
        for(let j=-3;j<4;j++)inlay(p,k.star,s*2.794,3.216*j,.183,.321,pearl)
        inlay(p,plane,s*.590,-3.438,.144,3.879,gold,s*.216)
        inlay(p,plane,s*.156,-5.776,.091,.883,bronze)
      }
      for(const r of [1.443,1.869,2.378])inlay(p,sound,0,0,r,r,pearl,PI)
      for(const z of [-6.169,-4.752,-2.735,-1.553]){
        const width=z<-5?.618:2.182+.428*(z+1.553)
        inlay(p,plane,0,z,width,.147,gold,0,.048)
      }
      for(const z of [-7.6,0,7.6])inlay(p,band,0,z,1.071,1.071,gold)
      for(const z of [3.031,4.108,5.159])for(const s of sides)
        inlay(p,plane,s*.457,z,.135,1.33,gold,-s*.811)
    }
    if(id===50||id===57){
      const {x,z}=cells[3],east=id===50,p=front(put,x,h,z)
      for(const r of [1.118,2.094,2.698])inlay(p,band,0,0,r,r)
      for(let i=0;i<16;i++){
        const q=front(put,x,h,z,i*PI/8)
        inlay(q,plane,0,2.397,i%2?.217:.421,.586,i%2?bronze:gold)
        if(i%4===0)inlay(q,plane,0,1.603,.214,.936,bronze)
      }
      // The bare circular centre fits both the guide lantern and the
      // eastern hoard. On the west the two counterweights hang unequally.
      for(const s of sides){
        const links=east?6:s<0?7:4
        for(let j=0;j<links;j++){
          inlay(p,band,0,s*(3.198+j*.934),j%2?.146:.476,.613,j%2?bronze:gold)
        }
        const end=s*(2.79+links*.934)
        if(east){
          inlay(p,plane,0,end,1.619,1.341,bronze)
          inlay(p,disc,0,end,.233,.233,iron,0,.045,m.edge)
          inlay(p,plane,0,end+s*.254,.184,.394,iron,0,.048,m.edge)
        }else{
          inlay(p,disc,0,end,.83,.83,iron,0,.032,m.edge)
          inlay(p,band,0,end,.818,.818,gold,0,.048)
          inlay(p,k.ratchet,0,end,1.392,1.392,bronze)
        }
        for(const u of [.937,1.113])inlay(p,plane,s*u,0,.066,19.747,bronze,0,.033)
      }
    }
    if(id===51||id===55){
      const x=cells[2].x+(id===55?-3.8:3.8),z=cells[2].z,p=front(put,x,h,z)
      if(id===51){
        // A struck coin. The grid of weights continues to the pay desk.
        inlay(p,disc,0,0,3.067,3.067,0x6e4836,0,.028,m.edge)
        for(const r of [2.984,2.373])inlay(p,band,0,0,r,r)
        for(let j=0;j<32;j++){
          const a=j*PI/16
          inlay(p,plane,2.677*sin(a),2.677*cos(a),.145,j%4?.329:.606,gold,a)
        }
        inlay(p,k.crownMark,0,.783,1.651,1.86,pearl,0,.052)
        for(const s of sides){
          inlay(p,plane,0,5.368*s,7.245,.066,bronze)
          for(let j=0;j<6;j++){
            const u=1.267*j-3.168
            inlay(p,plane,u,s*5.367,.762,.762,gold,PI/4,.048)
            inlay(p,disc,u,s*5.367,.292,.292,iron,0,.055,m.edge)
            inlay(p,k.star,u,s*5.367,.131,.236,pearl,0,.062)
          }
        }
      }else{
        // Crimson glass within a gold-edged stone escutcheon.
        inlay(p,k.escutcheon,0,3.437,2.938,6.639,bronze,0,.041)
        inlay(p,k.escutcheon,0,3.062,2.673,5.982,0x443041,0,.046,m.edge)
        inlay(p,disc,0,.377,1.199,1.199,wine,0,.049,m.ruby)
        inlay(p,band,0,.377,1.222,1.222,gold,0,.054)
        inlay(p,plane,0,-1.143,.826,1.179,wine,0,.056,m.ruby)
        inlay(p,plane,0,-1.753,1.277,.362,gold,0,.064)
        inlay(p,k.star,0,.386,.481,.746,pearl,0,.064)
        for(const s of sides)for(let i=0;i<3;i++){
          inlay(p,plane,s*3.259,3.059*(i-1),.62,.62,bronze,PI/4)
          inlay(p,plane,s*3.259,3.059*(i-1),.386,.386,wine,PI/4,.046,m.ruby)
        }
      }
    }
    if(id===53){
      // Between two guide lights, the road crosses a shallow pool under
      // a flush brass grille. Four diagonal rills lead to the corners.
      const {x,z}=cells[4],mid=z+3.8,p=front(put,x,h,mid)
      for(let i=0;i<4;i++){
        const q=front(put,x,h,mid,PI*(.25+i/2))
        q(plane,m.edge,0,.022,5.768,1.321,5.68,1,0x788582,0,-PI/2,0,53)
        q(plane,m.floor,0,.025,5.665,.858,5.66,1,0x30929e,0,-PI/2,0,53)
        for(const s of sides)q(plane,metal,s*.474,.034,5.727,.098,5.67,1,bronze,0,-PI/2,0,53)
        for(let j=0;j<5;j++)q(plane,metal,0,.035,3.839+j*.943,1.091,.074,1,gold,0,-PI/2,0,33)
        q(disc,m.edge,0,.032,8.528,.827,.827,1,0x2a454c,0,-PI/2,0,39)
        q(band,metal,0,.039,8.528,.809,.809,1,gold,0,-PI/2,0,39)
        q(k.star,metal,0,.053,8.528,.441,.657,.026,pearl,0,-PI/2,0,35)
      }
      p(disc,m.edge,0,.036,0,3.329,3.329,1,0x31404c,0,-PI/2,0,56)
      p(disc,m.floor,0,.038,0,2.728,2.728,1,0x298e9f,0,-PI/2,0,56)
      for(const radius of [3.287,2.802,2.594,1.021,.854])p(band,metal,0,.047,0,radius,radius,1,gold,0,-PI/2,0,44)
      for(let i=0;i<24;i++){
        const a=i*PI/12,q=front(put,x,h,mid,a)
        q(plane,metal,0,.045,1.787,i%3?.041:.113,1.585,1,i%3?0x499893:gold,0,-PI/2,0,32)
        q(k.moonLeaf,metal,0,.049,3,.199,.389,.017,i%3?bronze:pearl,.725,-PI/2,0,37)
      }
      for(const s of sides)for(let j=0;j<5;j++){
        const a=s*(.468+j*.241)
        p(s>0?k.pinion:k.leftPinion,metal,s*.328,.057+j*.002,.263,.438,1.98-.114*j,.012,j%2?gold:pearl,-a,-PI/2,0,39)
      }
      p(k.star,metal,0,.075,0,.674,.889,.019,gold,0,-PI/2,0,42)
    }
    if(id===56){
      const {x,z}=cells[4],p=front(put,x,h,z)
      // One half of each seal reaches over the second guide light.
      for(const s of sides){
        const u=s*2.174
        for(const r of [2.906,3.135])inlay(p,band,u,0,r,r,s>0?pearl:gold,0,s>0?.037:.041)
        inlay(p,disc,u,0,1.438,1.438,s>0?blue:wine,0,.025,m.edge)
        if(s<0)inlay(p,k.crownMark,u,.566,1.067,1.161,gold,0,.054)
        else{
          for(let i=0;i<12;i++){
            const a=i*PI/6
            inlay(p,plane,u+1.247*sin(a),1.247*cos(a),.083,i%3?.174:.379,gold,a)
          }
          for(const a of [-.61,1.36])inlay(p,plane,u-.534*sin(a),-.534*cos(a),.106,1.103,pearl,a,.051)
        }
      }
    }
    if(id===59){
      const p=front(put,cells[1].x,h,cells[1].z-3.8)
      // The folds of the ribbon lead from the west dais to the medallion.
      for(const s of sides){
        inlay(p,plane,-5.479,s*1.134,6.486,1.558,0x9e263e,-s*.084,.029,m.carpet)
        for(const d of sides)inlay(p,plane,-5.479,s*1.134+d*.683,6.485,.083,gold,-s*.084)
        for(let j=0;j<9;j++){
          const a=.267+.317*j
          inlay(p,k.moonLeaf,s*3.617*sin(a),3.617*cos(a),.551,.928,j%3?gold:pearl,-s*(1.045+a),.058)
        }
      }
      inlay(p,disc,0,0,3.21,3.21,0x214553,0,.032,m.edge)
      for(const r of [2.417,2.894,3.118])inlay(p,band,0,0,r,r)
      for(let j=0;j<4;j++)inlay(p,k.star,0,0,.718,2.334,j%2?bronze:gold,j*PI/4,.046+j*.002)
      inlay(p,disc,0,0,1.054,1.054,wine,0,.054,m.edge)
      inlay(p,k.crownMark,0,.394,.796,.829,pearl,0,.069)
    }
    if(id===106||id===238||id===248){
      // The two stair landings stop short of the first and last bays.
      const anchor=cells[id===238?4:2]
      const x=anchor.x+(id===238?0:3.8),z=anchor.z-3.8,p=front(put,x,h,z)
      const dial=id===238?4.973:3.917
      inlay(p,disc,0,0,dial,dial,id===106?0x493735:0x24364e,0,.024,m.edge)
      for(const r of [dial,dial-.818,dial*.439])inlay(p,band,0,0,r,r)
      for(let i=0;i<60;i++){
        const a=i*PI/30,u=(dial-.388)*sin(a),v=(dial-.388)*cos(a)
        inlay(p,plane,u,v,i%5?.072:.19,i%5?.282:.603,i%5?bronze:pearl,a)
      }
      if(id===106){
        inlay(p,k.ratchet,0,0,6.9,6.9,bronze)
        inlay(p,disc,0,0,1.792,1.792,iron,0,.047,m.edge)
        inlay(p,band,0,0,1.753,1.753,gold,0,.051)
        for(let j=-5;j<=5;j++)inlay(p,plane,.231*j,0,.125,1.635,gold,0,.054)
        for(const s of sides)inlay(p,plane,0,s*.855,2.831,.157,pearl,0,.059)
      }else if(id===238){
        for(let j=0;j<12;j++){
          // Three upright tablets at each quarter are cut with a five-bar tally.
          const q=front(put,x,h,z,j*PI/6)
          for(let i=-1.5;i<=1.5;i++)inlay(q,plane,i*.227,3.091,.081,.897,bronze)
          inlay(q,plane,0,3.082,.093,1.242,pearl,1.183,.052)
        }
        inlay(p,plane,.387,-.491,.147,3.281,gold,-.692,.051)
        inlay(p,k.sun,0,0,.835,.881,gold,0,.054)
        for(const s of sides)for(let j=0;j<15;j++){
          inlay(p,plane,s*5.877,j*1.777-12.438,j%5?.58:1.298,.091,j%5?bronze:gold)
        }
      }else{
        for(let j=0;j<12;j++){
          const q=front(put,x,h,z,j*PI/6)
          for(const s of sides)inlay(q,plane,0,2.391+.186*s,.169,.631,gold,-.865*s)
        }
        inlay(p,k.moon,0,0,1.081,1.113,pearl,PI/4,.052)
        inlay(p,plane,-.603,-.462,1.551,.109,gold,-.654,.057)
      }
    }
    if(id===149||id===265){
      const {x,z}=cells[4],p=front(put,x,h,z)
      if(id===149){
        for(const s of sides){
          const q=front(put,x,h,z,s>0?0:PI)
          inlay(q,plane,0,7.714,4.07,7.121,0xec8e8a,0,.031,m.carpet)
          for(const d of sides){
            for(const u of [1.621,1.864])inlay(q,plane,d*u,7.714,.081,7.123,bronze)
            for(let j=0;j<3;j++)inlay(q,plane,d*.698,6.627+1.021*j,.17,1.698,gold,d*.996)
          }
        }
        inlay(p,plane,0,0,6.156,6.156,bronze,PI/4,.032)
        inlay(p,plane,0,0,5.826,5.826,iron,PI/4,.036,m.edge)
        for(const s of sides){
          inlay(p,plane,s*2.671,0,.762,.762,bronze,PI/4,.041)
          inlay(p,k.star,s*2.671,0,.217,.354,pearl,0,.049)
        }
        blade(p,0,1.168,3.441,true)
      }else{
        for(const s of sides){
          inlay(p,plane,s*3.186,0,1.157,14.48,0xe28a76,0,.029,m.carpet)
          for(const q of sides)inlay(p,plane,s*3.186+q*.476,0,.071,14.48,gold)
        }
        inlay(p,disc,0,0,4.451,4.451,0x3e2332,0,.036,m.edge)
        for(const r of [4.399,4.072,3.371])inlay(p,band,0,0,r,r)
        for(let j=0;j<16;j++){
          const a=j*PI/8
          inlay(p,k.star,3.731*sin(a),3.731*cos(a),.278,.411,gold,a,.046)
        }
        for(let i=-1;i<=1;i++)blade(p,1.266*i,1.14,i?2.73:3.92,false)
      }
    }
    if(id===299){
      // Five watch faces between the bed rows. Each watch advances two hours.
      const x=cells[1].x+3.8
      for(let j=0;j<5;j++){
        const a=-(2*j+1)*PI/6,p=front(put,x,h,cells[4*j].z)
        for(const s of sides){
          inlay(p,plane,s*3.185,0,.321,7.592,blue,0,.027,m.edge)
          inlay(p,plane,s*3.375,0,.093,7.592,bronze)
          inlay(p,k.star,s*3.185,0,.298,.611,pearl)
        }
        inlay(p,disc,0,0,2.066,2.066,blue,0,.026,m.edge)
        for(const r of [1.557,2.093])inlay(p,band,0,0,r,r)
        for(let i=0;i<12;i++)inlay(p,plane,1.821*sin(i*PI/6),1.821*cos(i*PI/6),.131,.261,bronze,i*PI/6)
        inlay(p,plane,.672*sin(a),.672*cos(a),.129,1.365,gold,a,.054)
        inlay(p,k.moon,0,0,.567,.592,pearl,a,.067)
      }
    }
    if(id===34){
      // Ivory Rest is completely open on all four sides. Frame the junction
      // with three walkable laurel stones set around the original guide light.
      for(const {x,z} of cells){
        put(plane,m.floor,x,h+.031,z,6.118,6.118,1,new T.Color(1.8,1.52,1.21),0,-PI/2)
        for(let j=0;j<4;j++){
          const a=j*PI/2,p=front(put,x,h,z,a)
          p(plane,metal,0,.046,2.94,6.034,.089,1,gold,0,-PI/2)
          p(k.star,metal,2.667,.052,2.667,.34,.34,.089,bronze,0,-PI/2)
          for(let i=0;i<4;i++){
            const q=PI*(i+.51)/8
            p(k.moonLeaf,metal,1.93*cos(q),.055,1.93*sin(q),.233,.472,.018,gold,-q,-PI/2)
          }
        }
      }
    }
    if(id===270){
      // Two spans of scarlet cloth cover the flat bays between the stairs.
      const p=front(put,cells[1].x,h,cells[1].z-3.8)
      const tent=grid(12,32,(u,v)=>[2*u-1,1.339*(1-Math.abs(2*u-1))-.226*sin(v*2*PI)**2+.047*cos(17*PI*u),2*v-1])
      p(tent,m.plain,0,5.129,0,3.745,1,7.471,0xa61f31,0,0,0,55)
      for(const s of sides){
        p(cube,metal,s*3.731,5.068,0,.162,.154,15.231,gold,0,0,0,48)
        for(const d of sides){
          p(swag,metal,s*3.73,4.733,d*3.722,3.716,1,.818,bronze,s*PI/2,0,0,35)
          p(swag,m.plain,s*3.707,4.795,d*3.722,3.716,1,.821,0x961936,s*PI/2,0,0,34)
        }
        p(k.crownMark,metal,0,5.383,s*7.596,.613,.543,.103,gold,s>0?0:PI,0,0,37)
      }
      for(const z of [-7.47,0,7.47]){
        p(cube,m.edge,0,5.015,z,7.614,.196,.199,0x6c4231,0,0,0,48)
        for(const s of sides){
          p(k.clusteredPier,m.edge,s*3.717,0,z,.218,5.069,.217,0xa98c73,0,0,0,41)
          p(cube,metal,s*1.862,5.799,z,3.971,.137,.146,gold,0,0,-s*.344,42)
          p(k.spire,metal,s*3.717,5.142,z,.663,.695,.668,bronze,0,0,0,39)
        }
        p(cube,metal,0,5.723,z,.118,1.223,.118,bronze,0,0,0,42)
      }
    }
    // Barrack runners follow the original doors. On the guard hall the
    // centre line is offset by half a bay, in line with the empty chair.
    if([119,137,140,177,277].includes(id)){
      const horizontal=id===277
      for(const t of cells){
        const axis=horizontal?t.u-t.zone.u:t.v-t.zone.v
        if(axis!==Math.floor(horizontal?(w-1)/2:d/2)||t.steps)continue
        const p=front(put,t.x,h,t.z,horizontal?PI/2:0)
        const dark=id===140||id===137
        const len=id===177&&t.u===t.zone.u?3.542:7.58
        const z=(len-7.58)/2
        p(plane,dark?m.edge:m.carpet,0,.029,z,3.64,len,1,dark?0x263043:0xe0827a,0,-PI/2,0,52)
        for(const s of sides){
          for(const u of [1.587,1.744])p(plane,metal,s*u,.035,z,.065,len,1,bronze,0,-PI/2,0,47)
          if(id===137){
            p(plane,metal,s*.062,.036,0,.052,len,1,gold,0,-PI/2,0,38)
            p(k.star,metal,0,.054,s*3.081,.246,.414,.061,pearl,0,-PI/2,0,28)
          }
        }
        p(band,metal,0,.041,z,1.154,1.154,1,gold,0,-PI/2,0,42)
        if(id===119||id===137||id===277){
          const a=id===119?PI:0
          for(const g of [k.brokenBlade,k.bladeTip])p(g,metal,0,.058,z+.441*cos(a),.763,1.331,.016,pearl,a,-PI/2,0,36)
          p(plane,metal,0,.057,z+.457*cos(a),.961,.131,1,gold,0,-PI/2,0,36)
          p(plane,metal,0,.057,z+.702*cos(a),.148,.465,1,gold,0,-PI/2,0,36)
        }else if(id===140){
          p(plane,metal,0,.05,0,.142,1.782,1,gold,0,-PI/2,0,32)
          for(const s of sides)p(k.moon,metal,s*.209,.054,-.333,.392,.497,.033,pearl,s*PI/2,-PI/2,0,28)
        }else p(k.crownMark,metal,0,.06,z+.339,.761,.819,.031,gold,0,-PI/2,0,28)
      }
    }
    if(id===254){
      // The north and south standards meet on either side of the crossed swords.
      const x=cells[0].x+19,z=cells[0].z-15.2
      for(const s of sides){
        const p=front(put,x,h,z,s>0?0:PI)
        p(plane,m.carpet,0,.026,14.54,4.141,6.145,1,s>0?0xe5806e:0x698dc7,0,-PI/2,0,52)
        p(k.crownMark,metal,0,.047,15.09,1.396,1.582,.018,gold,0,-PI/2,0,42)
        for(const sign of sides){
          p(plane,metal,sign*1.893,.04,14.54,.112,6.16,1,gold,0,-PI/2,0,52)
          p(k.star,metal,0,.054,14.55+sign*2.097,.401,.639,.031,pearl,0,-PI/2,0,38)
        }
      }
    }
    if(id===301){
      // Continue the inlaid line from the east and west entrances to the
      // clapper's rosette. The outer ring lands on the four paving joints.
      const {x,z}=cells[12],p=front(put,x,h,z)
      p(disc,m.edge,0,.015,0,7.38,7.38,1,0x334653,0,-PI/2,0,62)
      for(const radius of [7.34,6.81,4.22,2.041])p(band,metal,0,.029,0,radius,radius,1,gold,0,-PI/2,0,53)
      for(let i=0;i<8;i++){
        const a=i*PI/4,q=front(put,x,h,z,a)
        q(plane,metal,0,.042,4.374,.104,4.618,1,bronze,0,-PI/2,0,43)
        q(k.star,metal,0,.054,5.338,.566,1.286,.022,i%2?bronze:pearl,0,-PI/2,0,41)
        q(disc,metal,0,.045,7.091,.346,.346,1,gold,0,-PI/2,0,37)
        q(disc,m.edge,0,.057,7.091,.224,.224,1,0x386862,0,-PI/2,0,32)
      }
      p(k.sun,metal,0,.051,0,1.717,1.717,.018,gold,0,-PI/2,0,40)
    }
    if([80,89,90,92,95,97,98,100,120,124,129,144,148,151,153,232,234,253,255,257,280,298,302].includes(id)){
      // Set the long floor pattern across both rows of slabs. Omit a whole
      // cross-section at each stair, including flights coming from the side.
      const alongX=d>w,tiles=Math.max(w,d),origin=cells[0]
      const north=id===298||id===302,roof=id===80||id===129
      const swing=id===97||id===98||id===234,scale=id===151||id===153
      const forge=id===90||id===232||id===280
      const guard=id===124||id===148||id===253||id===257
      for(let i=0;i<tiles;i++){
        const a=alongX?cells[i]:cells[2*i],b=alongX?cells[i+tiles]:cells[2*i+1]
        if(a.steps||b.steps||a.cut||b.cut)continue
        const x=alongX?a.x:origin.x+3.8,z=alongX?origin.z-(north?7.6:3.8):a.z
        const p=front(put,x,h,z,alongX?PI/2:0)
        const lay=(g,u,v,width,length,tint=bronze,angle=0,y=.039)=>
          p(g,metal,u,y,v,width,length,.023,tint,angle,-PI/2,0,37)
        const width=north?2.95:roof?4.443:4.867
        for(const s of sides){
          lay(plane,s*width,0,.089,7.6,gold,0,.028)
          lay(plane,s*(width-.213),0,.045,7.6,bronze,0,.028)
          if(north)continue
          lay(plane,s*3.263,0,3.209,.063)
          lay(k.star,s*(width-.116),0,.449,.391,pearl,0,.051)
        }
        if(roof){
          for(const s of sides)for(let j=-3;j<=3;j++){
            lay(plane,s*3.827,j*1.067,.904,.098,id===80?iron:bronze,-s*.261)
          }
          continue
        }
        if(id===255||id===257){
          for(const s of sides)lay(plane,0,s*1.889,.126,5.386,bronze,s*PI/4,.033)
          for(const s of sides)lay(plane,0,s*1.889,.096,5.386,bronze,-s*PI/4,.035)
          if(i!==2)continue
        }
        const central=(i===Math.floor(tiles/2)),size=central?1.943:swing?1.189:.981
        const tint=id===144||guard||id===151?wine:id===98||forge?0x3d605e:blue
        if(!swing)p(disc,m.edge,0,.044,0,size,size,1,tint,0,-PI/2,0,36)
        lay(band,0,0,size,size,gold,0,.053)
        if(central)lay(band,0,0,size*.862,size*.862,bronze,0,.053)
        const symbol=(g,u=0,v=0,b=.632,c=pearl,y=.063)=>lay(g,u*size,v*size,size*b,size*b,c,0,y)
        if(swing){
          const split=id===98,breakPoint=id===234&&i===2
          for(const s of split?sides:[1]){
            const u=s*(split?.404:0)*size
            lay(plane,u,-size*.201,.093,size*(breakPoint?.36:.89))
            lay(disc,u,(breakPoint?.622:.32)*size,.286*size,.286*size,breakPoint?iron:gold)
          }
        }else if(forge){
          symbol(k.ratchet,0,0,1.73,gold)
          symbol(k.star,0,0,.278,pearl,.074)
        }else if(scale||id===95||id===89){
          if(id===151)symbol(k.crownMark,0,.267,.598,gold)
          else{
            for(let j=0;j<12;j++){
              const angle=j*PI/6
              lay(plane,.762*size*sin(angle),.762*size*cos(angle),.063,.163*size,gold,angle,.062)
            }
            lay(plane,0,-.293*size,.077,.613*size,pearl,0,.063)
            if(id!==95)lay(plane,.226*size,0,.436*size,.083,pearl,0,.064)
          }
        }else if(guard){
          symbol(k.escutcheon,0,.582,.831,gold)
          symbol(id===148||id===253?k.crownMark:k.star,0,.218,.417,iron,.077)
        }else if(id===100||north){
          symbol(k.star)
          lay(band,0,0,size*1.531,size*.614,gold,i*PI/6,.07)
        }else if(id===120){
          symbol(k.brokenBlade,0,.449,.685,gold)
          symbol(k.bladeTip,0,.449,.685)
          lay(plane,0,.441*size,1.138*size,.092,pearl,0,.073)
        }else symbol(id===255?k.moon:id===144?k.sun:k.star)
      }
    }
    if(id===276){
      // The unbroken southern passage leads directly onto the duelling floor.
      for(const t of cells.slice(0,7)){
        const p=front(put,t.x,h,t.z,PI/2)
        p(plane,m.carpet,0,.027,0,3.095,7.601,1,0xfaa18c,0,-PI/2,0,57)
        for(const s of sides){
          p(plane,metal,s*1.472,.035,0,.057,7.602,1,gold,0,-PI/2,0,46)
          p(k.star,metal,0,.039,s*2.192,.135,.273,.054,gold,0,-PI/2,0,28)
        }
        p(k.crownMark,metal,0,.061,.261,.608,.579,.025,gold,0,-PI/2,0,35)
      }
    }
    // Count the seven vows across the one-metre landing of the centre flight.
    if(id===71||id>=225&&id<=230){
      const n=id===71?1:id-223,t=cells[1]
      for(const s of sides)put(plane,metal,t.x+s*.917,h+.038,t.z,.117,.117,1,gold,PI/4,-PI/2,0,19)
      for(let j=0;j<n;j++)put(k.star,metal,t.x+(j-(n-1)/2)*.232,h+.041,t.z,.086,.228,.026,pearl,0,-PI/2,0,19)
      // A player crossing a landing sees the side of the middle flight.
      // Put its emblem on the existing rail, inside the blocked 18 cm strip.
      const {x,z,width,base,length}=t.cut
      const inset=1.296,foot=.992-(h-base)*inset/length
      for(const s of sides){
        const p=front(put,x+s*width/2,h,z+inset,s*PI/2)
        const mark=(g,u,y,d,w,b,c=gold,a=0)=>p(g,metal,u,y,d,w,b,.022,c,0,0,a,31)
        const colour=[0,0x346062,iron,0xa42121,0x712739,0x297480,blue,wine][n]
        p(cube,metal,0,foot+1.149,0,.113,2.387,.113,bronze,0,0,0,38)
        p(k.grilleSpike,metal,0,foot+2.284,0,.579,1.137,.59,gold,0,0,0,34)
        p(cube,metal,0,2.428,0,1.476,.088,.081,gold,0,0,0,33)
        p(k.pennon,m.plain,0,.817,0,.627,1.625,.246,colour,0,0,0,38)
        for(const u of [-.498,.498])p(cube,metal,u,1.754,.023,.039,1.153,.019,bronze,0,0,0,25)
        if(n===2){
          mark(k.helm,0,1.676,.031,.258,.342,pearl)
          mark(k.cheek,0,1.302,.032,.253,.384)
          mark(k.visorSlit,0,1.635,.041,.265,.364,iron)
        }else if(n===3){
          for(let i=-1;i<=1;i++)p(k.garnet,m.glow,i*.193,1.391,.061,.093,i?.479:.833,.036,crystal,0,0,-i*.379,26)
          mark(k.moon,0,1.415,.049,.396,.313,bronze,PI/2)
        }else if(n===4){
          for(const u of sides)p(cube,metal,u*.144,1.477,.043,.129,.693,.03,pearl,0,0,-u*.196,26)
          mark(disc,0,1.791,.066,.346,.346,0xd14032)
          mark(band,0,1.791,.074,.359,.359)
          mark(k.crownMark,0,1.69,.087,.268,.267)
        }else if(n===5){
          mark(k.moon,0,1.434,.069,.442,.415,pearl,PI/2)
          p(k.garnet,m.glow,0,1.682,.052,.138,.445,.036,frost,0,0,0,30)
        }else{
          const angle=n===6?.45:0
          for(const sign of n===6?sides:[1]){
            const u=n===6?-sign*.187:0
            mark(k.brokenBlade,u,1.368,.046,.837,.931,pearl,-sign*angle)
            mark(k.bladeTip,u,1.368,.046,.837,.931,gold,-sign*angle)
            p(cube,metal,u,1.381,.073,n===6?.548:.791,.075,.023,gold,0,0,-sign*angle,30)
          }
          if(n===6)mark(k.crownMark,0,1.623,.084,.313,.331)
          if(n===7)for(const u of sides)mark(k.star,u*.279,1.898,.073,.145,.234)
        }
      }
    }
    if(id>=44&&id<=47){
      const t=cells.at(-1),p=front(put,t.x,h,t.z+(id===44?0:3.8))
      const length=id===44?5.834:13.238
      for(const s of sides){
        p(plane,metal,2.786*s,.038,0,.049,length,1,bronze,0,-PI/2,0,29)
        p(plane,metal,0,.039,s*length/2,5.61,.041,1,bronze,0,-PI/2,0,29)
      }
      const size=id===44?1.42:id===46?2.014:1.109
      for(const scale of [1,.902])p(band,metal,0,.041,0,size*scale,size*scale,1,gold,0,-PI/2,0,26)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        p(plane,metal,size*.983*sin(a),.048,size*.983*cos(a),j%2?.042:.091,size*(j%2?.355:.685),1,gold,a,-PI/2,0,22)
      }
      if(id===44){
        for(const s of sides)p(s>0?k.pinion:k.leftPinion,metal,s*.14,.053,.151,1.025,.746,.031,gold,0,-PI/2,0,20)
        p(k.crownMark,metal,0,.084,.553,.532,.615,.031,pearl,0,-PI/2,0,28)
      }else p(id===47?k.star:k.sun,metal,0,.061,0,size*.791,size*.791,.045,gold,0,-PI/2,0,28)
    }
    // Winged seals sit flat underfoot, away from the last step.
    if(id===9||id===58||id===63||id===60){
      const t=cells.at(-1)
      const scale=id===60?.85:1
      const p=front(put,t.x,h,t.z+(id===60?1.647:0))
      for(const d of [1.489,1.61])p(band,metal,0,.026,0,d*scale,d*scale,1,bronze,0,-PI/2,0,28)
      for(const s of sides){
        p(s>0?k.pinion:k.leftPinion,metal,s*.114*scale,.037,.316*scale,.868*scale,.926*scale,.028,gold,0,-PI/2,0,19)
        for(let j=-1;j<=1;j++)p(k.star,metal,s*(.71+.2*j)*scale,.037,(1-.132*j)*scale,.074,.086,.021,gold,0,-PI/2,0,19)
      }
      p(id===63?k.star:k.sun,metal,0,.056,0,.437*scale,.791*scale,.026,pearl,0,-PI/2,0,22)
    }
    if(halls.has(id)&&![251,281,299,306,313].includes(id)){
      for(const t of cells)if(!t.steps){
        for(let i=0;i<4;i++){
          const a=(i+.5)*PI/2
          put(corner,metal,t.x+sin(a)*3.095,h+.021,t.z+cos(a)*3.095,1,1,1,bronze,a,-PI/2,0,26)
        }
      }
    }
    if(![69,70,91,93,96,99,101,117,118,121,125,136,138,143,145,146,147,172,233,235,237,239,250,252,256,258,267,279,283].includes(id))continue
    const xs=cells.map(t=>t.x),zs=cells.map(t=>t.z)
    const x=(Math.min(...xs)+Math.max(...xs))/2-(id===252?3.8:0),z=(Math.min(...zs)+Math.max(...zs))/2
    // The Raven Barbican and Skyfall Bastion have stairs inset in the pavement.
    let size=Math.min(w,d)*1.901
    for(const t of cells)if(t.cut){
      const gap=delta=>Math.max(0,Math.abs(delta)-3.8)
      size=Math.min(size,Math.hypot(gap(t.x-x),gap(t.z-z))-.36)
    }
    if(id===252){
      // Both courtyard doors are one half-bay west of the geometric centre.
      for(const s of sides){
        const carpet=front(put,x,h,z+s*11.418)
        carpet(plane,m.carpet,0,.026,0,3.674,7.542,1,0xffa59c,0,-PI/2,0,46)
        for(const t of sides){
          carpet(plane,metal,1.744*t,.033,0,.068,7.54,1,gold,0,-PI/2,0,41)
          carpet(plane,metal,1.611*t,.033,0,.034,7.54,1,bronze,0,-PI/2,0,34)
        }
        for(const j of [-1,0,1])carpet(k.star,metal,0,.039,j*2.136,.327,.611,.04,gold,0,-PI/2,0,36)
      }
    }
    const [frame,emblem]=studies[id]
    const dial=frame==='stars'||emblem==='clock'||emblem==='bell'
    const crown=emblem==='throne'||emblem==='crown'||emblem==='seal'
    const tint=id===143||id===121?0x8c2230:dial?0x264569:0x355256
    put(disc,m.edge,x,h+.012,z,size,size,1,tint,0,-PI/2,0,51)
    for(const s of [1,.905,.519])put(band,metal,x,h+.024,z,s*size,s*size,1,gold,0,-PI/2,0,47)
    for(let i=0;i<(dial?24:16);i++){
      const a=i*PI/(dial?12:8),p=front(put,x,h,z,a)
      if(id===143)p(k.moonLeaf,metal,0,.032,size*.87,size*.208,size*.427,.023,gold,0,-PI/2)
      else p(plane,metal,0,.033,size*.704,size*(i%2?.018:.041),size*(i%2?.153:.31),1,bronze,0,-PI/2,0,42)
      if(i%4===0)p(k.star,metal,0,.038,size*.952,size*.05,size*.055,.011,pearl,0,-PI/2,0,39)
    }
    const crest=(g,u,v,w,b,c=gold,a=0,y=.055)=>put(g,metal,x+u*size,h+y,z+v*size,w*size,b*size,.018,c,a,-PI/2,0,38)
    if(id===117){
      for(let j=0;j<4;j++){
        const a=j*PI/2
        crest(k.star,.303*sin(a),-.303*cos(a),.163,.632,j?gold:pearl,-a)
      }
      crest(k.sun,0,0,.192,.192,pearl,0,.068)
    }else if(emblem==='sword'||emblem==='altar'){
      // The broken sword has two unconnected halves with the tip lying askew.
      crest(k.brokenBlade,0,.23,.486,.648)
      crest(k.bladeTip,emblem==='altar'?0:.109,.23,.486,.648,pearl,emblem==='altar'?0:-.426)
      crest(plane,0,.236,.489,.058)
      crest(plane,0,.326,.069,.188)
      crest(k.star,0,.232,.072,.084,pearl,0,.066)
    }else if(emblem==='clock'){
      for(const a of id===99?[0]:id===237?[0,PI/2]:[-PI/4,PI/3]){
        const b=a>0?.288:.425
        crest(plane,.5*b*sin(a),-.5*b*cos(a),.043,b,pearl,-a)
      }
      crest(k.sun,0,0,.147,.147,gold,0,.069)
    }else if(emblem==='shield'||emblem==='black'||emblem==='wing'||emblem==='raven'){
      for(const s of sides)crest(s>0?k.pinion:k.leftPinion,s*.036,.066,.281,.239)
      crest(k.escutcheon,0,.389,.207,.601,emblem==='raven'?0x221f29:bronze,0,.083)
      crest(k.star,0,.065,.138,.187,pearl,0,.096)
    }else if(emblem==='chain'){
      for(let i=-1;i<=1;i++)crest(band,i*.233,0,.207,.119,i?gold:pearl,PI/4)
    }else if(emblem==='axe'){
      for(const s of sides)crest(k.moon,s*.118,-.153,.188,.252,pearl,s*PI/2)
      crest(plane,0,.066,.061,.717)
    }else{
      crest(crown?k.crownMark:dial?k.star:k.sun,0,crown?.211:0,.422,.453,id===233?pearl:gold)
      if(id===136)crest(plane,0,-.053,.043,.531,tint,PI/9,.071)
      if(emblem==='bell')for(const s of sides)crest(k.moon,s*.282,.019,.165,.307,pearl,s<0?PI:0,.062)
    }
  }
}
