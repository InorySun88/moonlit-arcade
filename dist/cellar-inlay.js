import {PI,sin,cos,grid} from './geometry.js'
import {wood,metal,cloth,stone,glass,light,rime,oak,walnut,iron,gold,brass,ivory,wine,sides,half} from './cellar-workshop.js'

const steel=0x84c2cb,azure=0x205766
function border(b,c){
  const {box,part,egg}=b
  for(const s of sides){
    for(const u of [2.603,2.884,3.131])box(u*s,.029,0,u===2.884?.088:.035,.012,7.6,c,metal)
    for(let j=-2;j<=2;j++){
      const z=1.52*j
      part(egg,s*2.886,.037,z,.182,.006,.293,c,metal)
      part(egg,s*2.886,.044,z,.087,.007,.164,wine,cloth)
      for(const a of sides)part(egg,s*2.883,.034,z+a*.381,.048,.006,.082,c,metal)
    }
  }
}
function medal(b,kind){
  const {part,box,pin,kit,egg}=b
  const cold=kind==='frozen'||kind==='wind'
  const c=cold?steel:gold
  const hoopAt=(r,w,y,tint)=>{
    const band=grid(48,1,(u,v)=>{
      const radius=r+(v-.5)*w
      return [radius*sin(u*2*PI),0,radius*cos(u*2*PI)]
    },true,true)
    part(band,0,y,0,1,1,1,tint,metal)
  }
  hoopAt(2.593,.106,.041,c)
  hoopAt(2.127,.058,.044,brass)
  hoopAt(2.487,.029,.043,brass)
  hoopAt(2.195,.021,.044,c)
  for(let i=0;i<16;i++){
    const a=i*PI/8,x=sin(a),z=cos(a)
    part(egg,x*2.358,.048,z*2.358,.104,.011,i%2?.139:.236,i%2?brass:c,metal,0,0,a)
    if(!(i%2))part(egg,x*2.868,.044,z*2.868,.173,.011,.322,c,metal,0,0,a)
    for(const s of sides){
      const k=a+s*.091
      part(egg,2.359*sin(k),.046,2.359*cos(k),.059,.008,.101,c,metal,0,0,k)
    }
  }
  // Lookout, altar and gateway seals occupy the inner circle.
  if(kind==='rim')return
  if(cold){
    hoopAt(1.608,.071,.058,steel)
    for(let i=0;i<12;i++){
      const a=i*PI/6
      // The bright seal inside 1.39 m remains legible from every approach.
      part(egg,1.85*sin(a),.058,1.85*cos(a),.177,.012,.278,steel,metal,0,0,a+(kind==='wind'?.741:0))
      if(kind==='frozen')part(egg,1.85*sin(a),.069,1.85*cos(a),.079,.008,.164,0xb9eeff,rime,0,0,a+half)
    }
    return
  }
  if(kind==='charcoal'||kind==='well'){
    pin(0,.037,0,2.045,.013,0x251c26,stone)
    hoopAt(1.931,.097,.052,c)
    for(let i=0;i<12;i++){
      const a=i*PI/6,x=sin(a),z=cos(a)
      part(b.cube,x*1.26,.054,z*1.26,.096,.014,1.215,brass,metal,0,0,a)
      if(kind==='charcoal'){
        part(egg,x*1.634,.054,z*1.634,.253,.041,.303,iron,stone,0,0,a)
        if(i%3===0)part(egg,x*1.621,.086,z*1.621,.186,.041,.188,0xf46d19,light,0,0,a)
      }
    }
    for(const r of [.597,.893,1.481])hoopAt(r,.069,.065,c)
    pin(0,.067,0,.534,.012,kind==='charcoal'?0xe55c32:0x4b987d,light)
    part(kit.star,0,.079,0,.387,.479,.02,c,metal,0,-half)
    return
  }
  if(kind==='crown'){
    for(const s of sides){
      part(kit.moonLeaf,s*.165,.059,.479,.828,1.121,.019,c,metal,0,-half,s*.448)
      for(let j=0;j<4;j++)part(egg,s*(.445+.373*j),.054,.643-.193*j,.124,.016,.264,c,metal,0,0,s*(.92+.136*j))
    }
    part(kit.crownMark,-.13,.061,-.523,.874,.939,.031,c,metal,0,-half,.116)
    part(egg,.994,.068,-.997,.195,.027,.321,wine,cloth,0,0,.944)
    return
  }
  if(kind==='gear'){
    for(let i=0;i<24;i++){
      const a=i*PI/12
      part(b.cube,1.863*sin(a),.052,1.863*cos(a),.116,.011,.371,c,metal,0,0,a)
    }
    hoopAt(1.679,.069,.054,c)
  }
  if(kind==='vintage'||kind==='water')pin(0,.038,0,1.998,.012,kind==='water'?azure:wine,cloth)
  part(kit.moon,-.192,.057,.099,1.376,1.376,.022,c,metal,.823,-half)
  part(kit.star,.242,.061,-.349,.343,.398,.026,ivory,metal,0,-half)
  for(const s of sides)box(s*1.729,.047,0,.086,.009,.393,c,metal)
}
function decking(b,ice,bridge=false){
  const {box,part,cube}=b
  if(bridge){
    for(let j=0;j<16;j++){
      const z=(j-7.5)*.475
      box(0,.012,z,4.249,.048,.457,j%3?oak:walnut,wood)
      for(const s of sides){
        box(s*1.729,.037,z,.073,.014,.071,brass,metal)
        box(s*2.348,.036,z,.264,.013,.407,0x155a56,light)
      }
    }
    for(const s of sides){
      box(s*1.883,.042,0,.093,.018,7.6,brass,metal)
      for(const z of [-3.661,3.661]){
        box(s*1.706,.048,z,.663,.021,.165,brass,metal)
        for(let i=-1;i<=1;i++)box(s*1.711+.182*i,.061,z,.059,.018,.063,iron,metal)
      }
    }
  }
  for(const s of sides){
    const x=s*2.349
    if(!bridge)box(x,.054,0,.526,.026,7.596,ice?azure:iron,metal)
    for(const u of [-.211,.211])box(x+u,.072,0,.037,.019,7.6,ice?steel:brass,metal)
    for(let j=-8;j<=8;j++)box(x,.073,(bridge?.475:.443)*j,.398,.013,.041,ice?steel:oak,metal)
  }
  if(ice)box(0,.017,0,3.847,.021,7.586,0x377a86,rime)
  if(ice)for(let j=0;j<12;j++){
    const a=sin(j*5.243),z=j*.579-3.15,x=cos(j*4.181)*1.18
    part(cube,x,.032,z,.037,.009,.979,steel,light,0,0,a)
    part(cube,x+.242,.028,z-.151,.024,.012,.738,steel,glass,0,0,a+1.339)
  }
}
function inset({box,part,egg}){
  for(const s of sides){
    const x=s*2.49
    box(x,.026,2.159,.038,.013,4.307,brass,metal)
    box(x,.026,4.328,.411,.018,.052,brass,metal)
    for(let j=0;j<3;j++)part(egg,x,.032,2.261+j*.637,.126,.011,.183,j===1?wine:gold,metal)
  }
  box(0,.024,4.399,5.06,.012,.049,brass,metal)
}

export function inlays({make,draw,material,underfoot}){
  const warm=make('vine border',b=>border(b,brass)),ice=make('silver border',b=>border(b,steel))
  const slip=make('slotted drain',b=>decking(b,false)),cracks=make('split glaze',b=>decking(b,true))
  const foot=make('counter apron',inset)
  const bridge=make('suspension boards',b=>decking(b,false,true))
  function floor(p,id,finish,centre,protectedFloor,cold){
    if(finish==='ice'||finish==='deck'||finish==='wave'){
      draw(p,finish==='ice'?cracks:finish==='deck'?bridge:slip,0,0,0,1,1,1,finish==='deck'?119:41)
    }else if(finish!=='track')draw(p,cold?ice:warm,0,0,0,1,1,1,44)
    if(!centre)return
    const kind=id===59?'wind':id===75?'frozen':protectedFloor?'rim':id===45?'crown':id===68?'charcoal':id===89?'well':
      finish==='velvet'?'vintage':finish==='wave'?'water':finish==='brass'||finish==='track'?'gear':'crescent'
    const medalMesh=make('floor '+kind,b=>medal(b,kind))
    draw(p,medalMesh,0,finish==='track'||finish==='deck'?.052:0,0,1,1,1,52)
  }
  return {floor,underfoot,apron:p=>p(foot,underfoot(material),0,0,0,1,1,1,0xffffff,0,0,0,28)}
}

// Each flight has a multiple of 28 treads. Seven folded strips share one
// mesh, stretched only along the run so every fold stays on a real riser.
export function stairRunner({part,tile},kind){
  const cool=kind==='river',field=cool?0x115861:kind==='tax'?0x971428:0x6e301d
  const trim=cool?0xbfe3d9:gold
  for(let i=0;i<7;i++){
    const y=i*.16,z=i-3.5
    const strip=(x,w,c,rim=0)=>{
      const f=rim?metal:cloth
      part(tile,x,y+.168+rim,z+.439,w,1.019,1,c,f,0,-half)
      part(tile,x,y+.087,z-.061-rim*3,w,.168,1,c,f,0,0,PI)
    }
    strip(0,2.92,field)
    for(const s of sides){
      strip(s*1.371,.046,trim,.004)
      strip(s*1.159,.022,trim,.004)
      part(tile,1.266*s,y+.088,z-.081,.074,.074,1,trim,metal,PI/4,0,PI)
      part(tile,1.266*s,y+.174,z+.442,.084,.232,1,trim,metal,PI/4,-half)
    }
    // The tax stair has gilt lozenges, the cooperage has paired barrel
    // hoops, and on the lower stairs the short chevrons point upstream.
    const n=3-Math.abs(i-3)
    for(const s of sides)if(n||s>0||kind!=='tax'){
      const u=cool?.143+(i%3)*.134:kind==='old'?.322+.136*sin(PI*i/6):n*.155
      const angle=cool?-1:kind==='old'?.754*cos(PI*i/6):i>3?-1:1
      part(tile,u*s,y+.089,z-.081,.124,.042,1,trim,metal,s*angle*.66,0,PI)
      part(tile,u*s,y+.176,z+.427,.087,.506,1,trim,metal,s*angle*.312,-half)
    }
  }
}
