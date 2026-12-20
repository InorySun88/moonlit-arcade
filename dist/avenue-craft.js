import * as T from './vendor/three.js'
import {PI,sin,cos,grid,tube} from './geometry.js'

const brass=0xbd7e39,gold=0xf8c46b,steel=0xc4cee0,ink=0x252338,oak=0x87432a,wood=0x4a271e,bone=0xf5deaa
const sides=[-1,1]

// A side bay is just over one metre wide. Keep the working face towards the aisle.
// Share curved pieces across the district so each material stays instanced.
export function craft({kit:k,m,cube,drum,cap,disc},hoop,link){
  const plume=tube([[0,0,0],[0,.13,-.1],[.067,.21,-.26],[.146,.109,-.33],[.21,-.068,-.36]],.044)
  const scroll=grid(7,3,(a,b)=>[(a-.5)*.74,.04*sin(PI*a)+.12*b,.21-b*.44])
  const metal=m.bronze
  return function furnish(p,side,kind,{silk,enamel,light},offset=2.29){
    const u=side*offset
    function part(g,x,y,z,w,h,d,c,mat=metal,roll=0,tilt=0,yaw=0,far=17){
      p(g,mat,u+x,y,z,w,h,d,c,yaw,tilt,roll,far)
    }
    function bar(x,y,z,w,h,d,c=oak,roll=0,mat=m.plain){
      part(cube,x,y,z,w,h,d,c,mat,roll)
    }
    function cylinder(x,y,z,r,h,c,tilt=0,roll=0,mat=metal){
      part(drum,x,y,z,r,h,r,c,mat,roll,tilt)
    }
    function band(x,y,z,r,c=gold,tilt=0){
      part(hoop,x,y,z,r,r,r,c,metal,0,tilt)
    }
    function boss(x,y,z,r,c=gold,g=k.star){
      part(g,x,y,z,r,r,.07,c)
    }
    function foot(h=.75){
      bar(0,h*.48,.94,.738,h*.94,.59,enamel,0,m.edge)
      for(const y of [.08,h-.063])bar(0,y,.94,.87,.126,.73,brass,0,metal)
      boss(0,h*.5,1.25,.16)
    }
    function bench(){
      for(const s of sides){
        bar(.369*s,.423,.94,.092,.85,.5,wood)
        bar(.369*s,.146,.94,.117,.063,.549,brass,0,metal)
      }
      bar(0,.297,.94,.8,.119,.39)
      bar(0,.885,.935,.958,.113,.681)
      bar(0,.9,1.283,.969,.048,.036,gold,0,metal)
    }
    function flame(x,y,z,r){
      cylinder(x,y+.066,z,.16*r,.14,brass)
      part(cap,x,y+.29*r,z,.115*r,.49*r,.112*r,light,m.glow)
    }
    function shield(x,y,r){
      cylinder(x,y,1.147,r,.087,brass,PI/2)
      cylinder(x,y,1.197,r*.928,.064,enamel,PI/2,0,m.plain)
      boss(x,y,1.248,r*.64)
      for(let j=0;j<8;j++)boss(x+.814*r*cos(j*PI/4),y+.814*r*sin(j*PI/4),1.244,r*.064)
    }
    function helm(y){
      for(const [g,h,c] of [[k.helm,.292,steel],[k.cheek,0,ink],[k.visorLip,0,gold],[k.visorSlit,.265,ink]]){
        part(g,0,y+h,.96,.178,.184,.174,c)
      }
      part(k.crest,0,y+.391,.958,.173,.185,.18,gold,metal,0,0,PI/2)
      for(const s of [-1,0,1])part(plume,0,y+.603,.98,1,1,1,s?silk:0xc23732,m.plain,s*.26)
    }
    function rope(x,y,r,n){
      for(let j=0;j<n;j++)band(x,y+.048*j,.94,r,j%2?0x996039:0xd59252,PI/2)
    }
    function bird(dark){
      const colour=dark?0x545167:gold
      foot(1.015)
      for(const s of sides){
        for(let j=0;j<3;j++)part(s>0?k.pinion:k.leftPinion,s*.06,1.395,.987-j*.038,.111,.877-j*.153,.244,
          j===1?dark?ink:brass:colour,metal,-s*(.204+j*.215))
        part(k.garnet,s*.066,1.015,1,.035,.259,.057,brass)
      }
      part(k.garnet,0,1.111,.97,.19,.706,.218,colour)
      part(k.helm,0,1.715,.977,.142,.186,.124,dark?ink:bone)
      part(k.ravenBill,0,1.637,1.043,.131,.169,.146,brass)
      for(const s of sides)boss(.078*s,1.782,1.16,.04,light)
    }
    switch(kind){
      case 'helm': case 'armour': case 'plume':
        if(kind==='armour'){
          foot(.335)
          for(const s of sides){
            cylinder(.151*s,.762,.96,.104,.88,ink)
            part(k.helm,s*.151,.336,1.019,.091,.16,.157,steel)
            part(k.escutcheon,s*.151,.705,1.082,.096,.263,.042,brass)
            part(k.pauldron,s*.347,1.724,.94,.102,.145,.129,steel,metal,s*.31)
            cylinder(s*.378,1.51,.943,.074,.473,ink)
            part(k.helm,s*.383,1.191,1,.08,.15,.085,brass)
          }
          for(const [g,y,c] of [[k.cuirass,1.081,ink],[k.fauld,1.142,steel],[k.breastplate,1.48,steel],[k.gorget,1.812,brass]])
            part(g,0,y,.932,.115,.134,.135,c)
          boss(0,1.673,1.26,.126)
          helm(1.944)
        }else{
          foot(.87)
          cylinder(0,1.119,.939,.102,.574,brass)
          helm(1.31)
          if(kind==='plume')for(let i=-2;i<=2;i++)part(k.moonLeaf,i*.077,1.994,.981,.137,.62,.059,i%2?gold:silk,metal,i*.229)
        }
        break
      case 'eagle': case 'raven':bird(kind==='raven');break
      case 'wing':
        foot(.62)
        for(let j=0;j<4;j++)part(side<0?k.pinion:k.leftPinion,side*.196,.616,.884+j*.027,.139,
          1.846-.201*j,.32,j%2?brass:gold,metal,side*(.087+.149*j))
        shield(0,.91,.301)
        break
      case 'shield':
        foot(.458)
        for(const s of sides)bar(s*.235,1.197,.929,.112,1.573,.133,wood)
        shield(0,.943,.458)
        shield(0,1.876,.39)
        break
      case 'sword': case 'lance': case 'broken': case 'bolts': case 'quiver':
        foot(.694)
        for(let j=-1;j<=1;j++){
          const l=kind==='lance'?2.41:kind==='sword'?1.74:kind==='broken'?1.26+j*.43:1.14
          const x=j*.246,h=l+.655-.13*Math.abs(j)
          const sword=kind==='sword'
          bar(x,.65+(h-.65)*.5,.95,sword?.108:.046,h-.65,.055,sword?steel:wood,0,sword?metal:m.plain)
          if(sword)bar(x,1.091,.953,.216,.053,.123,gold,0,metal)
          if(kind!=='broken'||j>0)part(cap,x,h+.107,.95,.08,.29,.075,steel)
          if(kind==='lance')part(k.pennon,x+.064,h-.588,1.006,.117,.595,.14,silk,m.plain,.135)
          if(kind==='quiver')for(const s of sides)part(k.moonLeaf,x,1.568,.99,.082,.252,.028,bone,metal,s*.368)
        }
        if(kind==='bolts'||kind==='quiver'){
          bar(0,.925,.934,.849,.625,.457,oak)
          for(const y of [.692,1.178])bar(0,y,.937,.887,.075,.497,brass,0,metal)
        }
        break
      case 'saddle': case 'belt':
        bench()
        if(kind==='saddle'){
          cylinder(0,1.252,.928,.319,.527,wood,PI/2)
          part(k.pauldron,0,1.303,.929,.321,.162,.218,oak,m.plain)
          bar(0,1.569,1.177,.252,.168,.142,brass,0,metal)
        }
        for(const s of sides){
          const x=s*.286
          bar(x,1.036,1.257,.074,.822,.052,oak)
          band(x,.56,1.262,.112)
          bar(x,.477,1.28,.195,.041,.042,steel,0,metal)
        }
        if(kind==='belt')rope(0,.979,.226,4)
        break
      case 'rope': case 'pack': case 'cloth': case 'tile':
        bar(0,.367,.926,.904,.735,.691,wood)
        for(let j=-2;j<=2;j++)bar(j*.175,.368,1.281,.163,.644,.041,j%2?oak:0x63301b)
        for(const s of sides)bar(.35*s,.371,.939,.063,.762,.762,brass,0,metal)
        bar(0,.359,1.311,.065,.989,.036,oak,.872)
        if(kind==='rope')rope(0,.779,.283,6)
        if(kind==='tile'||kind==='cloth'){
          for(let n=0;n<5;n++)bar(.023*(n%2),.793+n*.115,.94,.685,.093,.505,kind==='tile'?0x63818a:n%2?silk:enamel,.019*n)
          if(kind==='cloth')bar(0,1.019,.938,.043,.604,.526,gold,0,metal)
        }
        if(kind==='pack')for(const s of sides)cylinder(.162*s,.876,.947,.131,.498,bone,PI/2)
        break
      case 'barrel': case 'pail': case 'drum':
        for(let i=0;i<(kind==='drum'?2:1);i++){
          const h=kind==='pail'?.616:kind==='drum'?.744:1.18,y=i*h
          cylinder(0,y+h/2,.95,.364,h,kind==='drum'?silk:oak,0,0,m.plain)
          for(const a of [.079,h-.079])cylinder(0,y+a,.95,.384,.089,brass)
          cylinder(0,y+h+.009,.95,.345,.022,kind==='drum'?bone:wood,0,0,m.plain)
          for(const t of sides)bar(.168*t,y+h*.5,1.283,.035,h*.828,.041,gold,t*.273,metal)
          if(kind==='pail')band(0,.588,.95,.364,steel)
        }
        break
      case 'wheel': case 'gear': case 'spring':
        foot(.594)
        bar(0,1.104,.79,.194,1.09,.19,wood)
        if(kind==='wheel'){
          band(0,1.15,1,.493,brass)
          for(let i=0;i<5;i++)bar(0,1.15,1,.94,.047,.068,oak,i*PI/5)
        }else if(kind==='gear')part(k.ratchet,0,1.16,1,1.18,1.18,1.067,brass)
        else for(let j=0;j<6;j++)band(0,1.16,1,.121+j*.063,j%2?gold:steel)
        cylinder(0,1.15,1.049,.095,.297,gold,PI/2)
        break
      case 'reel': case 'winch':
        bench()
        for(const t of sides)bar(t*.316,1.276,.927,.104,.707,.139,wood)
        cylinder(0,1.521,.947,.229,.661,oak,0,PI/2,m.plain)
        for(let i=-3;i<=3;i++)part(hoop,i*.071,1.521,.943,.241,.241,.241,gold,metal,0,0,PI/2)
        for(const t of sides)cylinder(.338*t,1.521,.936,.301,.085,brass,0,PI/2)
        if(kind==='winch'){
          bar(.378,1.781,.957,.056,.537,.054,steel)
          cylinder(.395,2.021,.956,.069,.181,wood,0,PI/2)
        }
        break
      case 'pendulum': case 'chain': case 'weight': case 'shackle': case 'chime': case 'bell': case 'gong': {
        const tall=kind==='pendulum'||kind==='chain'
        const h=tall?3.46:2.335
        for(const s of sides){
          bar(s*.441,h/2,.872,.103,h,.149,wood)
          bar(s*.441,.122,.871,.136,.244,.515,brass,0,metal)
          bar(s*.328,h-.216,.891,.078,.487,.079,brass,-s*.69,metal)
        }
        bar(0,h,.931,1.087,.146,.349,brass,0,metal)
        if(kind==='gong'||kind==='pendulum'){
          bar(0,(h+.883)/2,.959,.037,h-.866,.065,gold,0,metal)
          cylinder(0,.911,.968,.383,.115,brass,PI/2)
          band(0,.911,1.042,.326)
          boss(0,.911,1.049,.207)
        }else if(kind==='bell'){
          band(0,h-.157,.954,.126)
          part(k.lampBell,0,h-1.104,.943,1.122,2.487,1.122,brass)
          cylinder(0,h-1.097,.943,.383,.047,gold)
          cylinder(0,h-1.229,.943,.079,.163,steel)
        }else if(kind==='chime'){
          for(let i=-2;i<=2;i++){
            const l=.607+.208*(i+2)
            cylinder(i*.147,h-.156-l*.5,.946,.041,l,gold)
            band(i*.147,h-.125,.946,.066)
            cylinder(i*.147,h-l-.159,.946,.063,.053,brass)
          }
        }else for(const s of sides){
          const n=kind==='chain'?15:7+s
          for(let j=0;j<n;j++)part(link,s*.177,h-.168-j*.153,.957,.054,.097,.077,j%3?steel:brass,metal,0,0,j%2?.983:0,13)
          if(kind==='weight')cylinder(s*.177,h-n*.153-.337,.954,.126,.524,brass)
          else band(s*.177,h-n*.153-.114,.956,.147,steel)
        }
        break
      }
      case 'glass':
        bar(0,.487,.929,.942,.98,.55,ink,0,m.edge)
        part(k.ogive,0,.918,1.045,.493,2.406,.139,steel,m.glass)
        part(k.tracery,0,.918,1.104,.492,2.423,.101,ink,m.edge)
        part(k.giltRib,0,.918,1.135,.485,2.404,.052,gold)
        bar(0,.91,.946,1.086,.178,.632,brass,0,metal)
        break
      case 'mask': case 'coffin': case 'bone': case 'chair':
        foot(.43)
        if(kind==='coffin'){
          part(k.escutcheon,0,.423,1.163,.459,1.91,.47,ink,m.edge)
          for(const h of [.92,1.996])bar(0,h,.935,.899,.102,.545,steel,0,metal)
          bar(0,1.44,1.22,.057,.804,.05,bone)
          bar(0,1.642,1.22,.46,.061,.047,bone)
        }else if(kind==='chair'){
          bar(0,1.073,.672,.707,1.697,.16,wood)
          bar(0,1.213,.775,.562,1.339,.145,silk)
          bar(0,.538,.949,.81,.222,.692,silk)
          for(const s of sides){
            bar(.378*s,.741,.937,.098,.574,.57,brass,0,metal)
            bar(.378*s,1.332,.686,.097,1.50,.115,oak)
          }
          part(k.crownMark,0,1.91,.766,.381,.317,.127,gold)
        }else if(kind==='mask'){
          part(k.ogive,0,.428,.927,.489,1.785,.218,ink,m.edge)
          part(k.garnet,0,.947,1.025,.401,1.057,.309,steel,m.edge)
          part(k.ravenBill,0,1.221,1.17,.105,.203,.115,brass)
          for(const s of sides)bar(s*.134,1.548,1.23,.167,.069,.12,ink,s*.318)
        }else for(let j=0;j<3;j++){
          bar(0,.61+j*.455,.933,.803,.335,.491,ink,0,m.edge)
          bar(0,.776+j*.455,.945,.844,.063,.53,brass,0,metal)
          for(const s of sides)boss(.176*s,.61+j*.455,1.196,.129,bone,k.moon)
          bar(0,.866+j*.455,.928,.631,.11,.372,wood)
        }
        break
      case 'ingot': case 'coin': case 'seal': case 'press': case 'gem':
        bench()
        if(kind==='coin'||kind==='ingot'){
          for(let n=0;n<3;n++)for(let j=0;j<3-n;j++){
            const x=(j+n*.5-1)*.28
            if(kind==='ingot')bar(x,1.036+n*.178,.941,.249,.153,.384,gold,0,metal)
            else for(let l=0;l<3;l++)cylinder(x,.976+n*.19+l*.058,.941,.122,.053,l%2?gold:brass)
          }
        }else if(kind==='gem'){
          part(k.garnet,0,.941,.966,.359,.679,.377,0xdd2841)
          band(0,1.282,.94,.4,gold,PI/2)
        }else{
          cylinder(0,.987,.953,.271,.083,0xaa242b)
          cylinder(0,1.176,.953,.219,.265,brass)
          cylinder(0,1.457,.953,.103,.314,gold)
          if(kind==='press'){
            for(const s of sides)bar(s*.378,1.519,.958,.092,1.178,.138,wood)
            bar(0,2.065,.952,.931,.148,.271,brass,0,metal)
            cylinder(0,1.982,.95,.059,.91,steel)
            bar(0,2.426,.962,.697,.071,.087,oak,.169)
          }
        }
        break
      case 'book': case 'scroll': case 'map': case 'measure':
        bench()
        if(kind==='book')for(let i=0;i<4;i++){
          const y=.967+.136*i,x=i%2?.037:-.019
          bar(x,y+.062,.928,.567,.108,.36,bone)
          for(const t of [0,.12])bar(x,y+t,.931,.583,.022,.381,i%2?enamel:wood)
          bar(x,y+.06,1.112,.576,.137,.04,i%2?enamel:wood)
          for(const s of sides)bar(x+s*.193,y+.06,1.136,.022,.132,.018,brass,0,metal)
        }else{
          bar(0,1.061,.931,.753,.233,.443,wood)
          part(scroll,0,1.186,.927,1,1,1,bone,m.plain)
          if(kind==='measure'){
            bar(0,1.164,1.177,.851,.113,.058,gold,0,metal)
            for(let j=-4;j<=4;j++)bar(j*.088,1.168,1.209,.012,j%2?.039:.079,.012,ink)
          }else{
            for(const s of sides)cylinder(.368*s,1.257,.925,.061,.472,bone,PI/2,0,m.plain)
            if(kind==='map'){
              part(k.star,0,1.317,.913,.183,.173,.046,ink,metal,0,-1.31)
              band(0,1.32,.913,.148,brass,-1.31)
            }else for(let i=-1;i<=1;i++)cylinder(.167*i,.487,.927,.081,.429,bone,PI/2,0,m.plain)
          }
        }
        break
      case 'telescope': case 'globe': case 'dial': case 'mirror': case 'sun':
        foot(.811)
        cylinder(0,1.176,.941,.075,.79,brass)
        if(kind==='telescope'){
          cylinder(0,1.581,.951,.113,.882,brass,0,1.18)
          cylinder(-.28,1.695,.951,.145,.301,enamel,0,1.18)
          cylinder(-.415,1.75,.951,.138,.039,0x70d3fa,0,1.18,m.glow)
          for(const s of sides)bar(s*.183,1.099,.941,.056,.682,.078,wood,s*.57)
        }else if(kind==='globe'){
          for(const t of [.11,.95,1.97])part(hoop,0,1.563,.866,.397,.397,.397,gold,metal,.38,t,.64)
          part(k.garnet,0,1.411,.866,.169,.31,.177,0x72b4da)
          bar(0,1.561,.935,.038,.946,.047,brass,.31,metal)
        }else{
          part(disc,0,1.551,1,.457,.457,1,kind==='mirror'?steel:enamel,kind==='mirror'?m.glass:m.plain)
          band(0,1.551,1.037,.466)
          if(kind==='sun')for(let i=0;i<12;i++){
            const a=i*PI/6
            part(k.star,.413*cos(a),1.551+.413*sin(a),1.061,.047,.171,.085,gold,metal,a-PI/2)
          }
          if(kind==='dial'){
            for(let j=0;j<12;j++)boss(.38*cos(j*PI/6),1.551+.38*sin(j*PI/6),1.034,.037)
            bar(.097,1.637,1.093,.039,.314,.043,gold,-.823,metal)
            bar(-.123,1.629,1.093,.034,.366,.035,gold,1.027,metal)
          }
          boss(0,1.551,1.087,kind==='dial'?.079:.21,gold,kind==='mirror'?k.moon:k.sun)
        }
        break
      case 'flame': case 'candle': case 'ash': case 'water':
        foot(.678)
        cylinder(0,.857,.937,.157,.382,brass)
        cylinder(0,1.128,.937,.367,.209,brass)
        cylinder(0,1.242,.937,.34,.027,kind==='water'?0x3d97c9:ink,0,0,kind==='water'?m.glow:m.edge)
        if(kind==='flame')flame(0,1.241,.937,1.36)
        if(kind==='candle')for(let i=-2;i<=2;i++){
          const h=.448-.096*Math.abs(i)
          cylinder(i*.127,1.25+h*.5,.939,.048,h,bone,0,0,m.plain)
          flame(i*.127,1.25+h,.939,.356)
        }
        if(kind==='water'){
          bar(0,1.54,.689,.112,.748,.144,brass,0,metal)
          cylinder(0,1.874,.838,.078,.373,gold,PI/2)
          cylinder(0,1.533,1.001,.023,.581,0x3899cc,0,0,m.glow)
        }
        if(kind==='ash')for(let i=-2;i<=2;i++)part(k.garnet,i*.126,1.235,.939,.067,.131,.115,i%2?ink:0x874635,m.edge)
        break
      case 'standard': case 'laurel': case 'crown':
        foot(.632)
        if(kind==='standard'){
          cylinder(0,1.918,.899,.066,2.653,brass)
          bar(0,2.974,.942,.971,.072,.089,gold,0,metal)
          part(k.pennon,0,1.263,1.017,.414,1.694,.266,silk,m.plain)
          boss(0,2.361,1.052,.251)
          part(k.grilleSpike,0,3.193,.902,1,1,1,gold)
        }else{
          bar(0,1.011,.931,.166,.802,.177,wood)
          band(0,1.478,.987,.412)
          if(kind==='laurel')for(const s of sides)for(let i=1;i<=7;i++){
            const a=i*.334
            part(k.moonLeaf,s*.395*sin(a),1.478-.395*cos(a),1.036,.082,.221,.039,gold,metal,s*(a-1.28))
          }
          part(k.crownMark,0,1.319,1.086,.311,.318,.083,gold)
          if(kind==='crown')for(const t of [-1,0,1])part(k.garnet,t*.233,1.588,1.088,.047,.16,.054,0xff3941)
        }
        break
      case 'mould': case 'mallet': case 'trumpet':
        bench()
        if(kind==='trumpet'){
          for(const s of sides)part(k.trumpet,s*.151,.949,.926,.644,.756,.653,gold,metal,-s*.125)
        }else if(kind==='mould'){
          part(k.lampBell,0,.946,.928,1.059,2.606,1.059,0xb26d46,m.edge)
          cylinder(0,.997,.928,.396,.081,ink)
          cylinder(0,1.498,.928,.261,.04,brass)
          bar(0,1.316,1.243,.027,.699,.051,wood,.029)
        }else{
          for(const s of sides){
            bar(.201*s,1.504,.954,.069,1.12,.077,wood)
            cylinder(.201*s,1.978,.957,.147,.366,brass,0,PI/2)
          }
          bar(0,1.017,.948,.76,.138,.291,oak)
        }
        break
      case 'urn': case 'cup': case 'vial':
        foot(.957)
        if(kind==='vial')for(const t of [-1,0,1]){
          part(k.urn,t*.274,.958,.944,.529,.818,.526,0x9a1230)
          cylinder(t*.274,1.45,.944,.063,.073,gold)
        }else if(kind==='cup'){
          part(k.cup,0,.956,.959,1.72,1.35,1.72,gold)
          for(const s of sides)band(s*.249,1.632,.958,.151)
        }else{
          part(k.urn,0,.954,.948,1.36,1.529,1.377,steel)
          cylinder(0,1.847,.948,.197,.053,brass)
          part(k.garnet,0,1.88,.947,.083,.154,.083,gold)
        }
        break
      case 'rubble':
        for(const [x,y,r] of [[-.22,0,.225],[.205,0,.217],[-.108,.42,.261],[.254,.407,.124],[-.272,.881,.16]])
          part(k.garnet,x,y,.933,r,2*r,r*1.268,steel,m.edge,x*.79)
        break
      default:throw Error('Unknown side bay '+kind)
    }
  }
}
