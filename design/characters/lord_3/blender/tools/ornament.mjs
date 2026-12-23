import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {V} from './source.mjs'
const {sin,cos,PI}=Math,tau=2*PI
export function detail({parts,materials,b,record}){
 const enamel=(name,hex,metal=.5,rough=.29,glow=null)=>materials.push({name,color:new T.Color(hex).toArray(),metal,rough,alpha:1,glow})-1
 const silver=enamel('Filigree',0xf1c688,.654),violet=enamel('Violet glass',0xe82b82,.257,.19,[.148,.016,.255])
 const steel=enamel('Nocturne',0x47234c,.436),lace=enamel('Orchid',0x4c2868,.08,.463)
 const moon=enamel('Snowglass',0xe4ccff,.27,.202,[.38,.22,.731]),gauntlet=enamel('Silk gloves',0x321d3e,.124,.39)
 const weapon='08 '+role.weapon
 for(const p of parts){
   if(p.name.includes('_Grip_')&&p.name.includes('Nails')){p.mat=gauntlet;delete p.rgb}
   if(/(Hand_Grip_|Elbow_)Porcelain/.test(p.name))p.mat=gauntlet
   if(/Weapon_Gilt/.test(p.name))p.mat=silver
   if(/Weapon_Amethyst/.test(p.name))p.mat=violet
 }
 function add(name,joint,mat,group,grids){
   const xyz=[],tri=[],weights=[],joints=[],point=V()
   for(const [u,v,fn] of grids){
     const base=xyz.length/3
     for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
       const k=base+(u+1)*j+i
       point.fromArray(fn(i/u,j/v)).add(b[joint].bind)
       xyz.push(...point.toArray());joints.push(record[joint],0,0,0);weights.push(1,0,0,0)
       if(j<v&&i<u)tri.push(k,k+1,k+u+1,k+u+1,k+1,k+u+2)
     }
   }
   parts.push({name,group,mat,xyz:Float32Array.from(xyz),tri:Uint32Array.from(tri),weights:Float32Array.from(weights),joints:Uint16Array.from(joints),shapes:{}})
 }
 const drop=(x,y,z,r,h,depth=r)=>[10,10,(u,v)=>[x+r*sin(PI*v)*cos(tau*u),y-h*cos(v*PI),z-depth*sin(v*PI)*sin(tau*u)]]
 const line=(curve,r=.0015,n=40)=>[9,n,(u,v)=>{
    const [x,y,z]=curve(v),w=typeof r==='function'?r(v):r
    return [x+w*sin(tau*u),y,z+w*cos(tau*u)]
 }]
 add('Face_Neck','Head',parts.find(p=>p.name.startsWith('Body_Porcelain')).mat,'01 Portrait',[[36,17,(u,v)=>{
    const r=.036+.013*sin(PI*v)+.012*(1-v)**3-.018*v**6
    return [r*sin(tau*u),-.153+.238*v,r*cos(tau*u)-.011-.009*sin(PI*v)]
 }]])
 const neck=parts.at(-1)
 for(let j=0;j<neck.xyz.length/3;j++){
   const w=Math.min(1,Math.max(0,(1.562-neck.xyz[j*3+1])/.107))
   neck.joints[4*j+1]=record.Ribs;neck.weights[4*j]=1-w;neck.weights[4*j+1]=w
 }
 for(const s of [-1,1]){
   const side=s<0?'Right':'Left'
   const streams=Array.from({length:4},(_,i)=>[10,25,(u,v)=>{
     const k=sin(PI*u),w=(.047+.065*sin(PI*v))*(1-v**5),fan=1-(1-v)**6
     return [s*(.013+(.03+.029*sin(9*v)+i*.011)*fan+w*(u-.5)),-(.286+.024*i+.037*sin(i*1.619))*v,
       -.032-.034*i*fan-.186*v-.036*v*sin(11*v+2*u)+.014*k]
   }])
   add(side+'_Veil',side+'Veil',lace,'04 Costume',streams)
 }
 const links=[]
 for(const s of [-1,1])for(let j=0;j<3;j++)links.push(line(t=>[s*(.004+.142*t),-.197-j*.018-.062*sin(t*2.719)+.04*t,.131-.066*t*t+j*.006],.002))
 add('Skirt_Chains','Ribs',silver,'04 Costume',links)
 add('Skirt_Drops','Ribs',violet,'04 Costume',[-1,1].map(s=>drop(s*.03,-.24,.138,.012,.032)))
 // Gold crescent over the parting, stellate drops and temple chains.
 const trinkets=[],stars=[],curls=[]
 const circle=(x,y,z,r,w=.002,offset=0,arc=tau)=>[56,7,(u,v)=>{
   const a=offset+u*arc
   return [x+(r+w*cos(tau*v))*cos(a),y+(r+w*cos(tau*v))*sin(a),z+w*sin(tau*v)]
 }]
 trinkets.push(circle(.008,.178,.113,.021,.0038,PI*.77,PI*1.46),circle(.008,.183,.112,.019,.0023,PI*.79,PI*1.43))
 stars.push(drop(.008,.147,.12,.006,.013))
 for(const s of [-1,1]){
   for(let j=0;j<3;j++)trinkets.push(line(t=>[s*(.015+.086*t),.179-.018*j+(.042-.018*j)*t-.024*sin(PI*t),.109-.084*t*t],.0012))
   for(let j=0;j<3;j++){
     const x=s*(.086+j*.003)
     trinkets.push(line(t=>[x+.002*sin(t*5),.065-t*(.083+.015*j),.007+.013*j+.005*t],.0014,13))
     stars.push(drop(x,-.017-.015*j,.014+.013*j,.004,.011))
   }
   for(let j=0;j<14;j++){
     const phase=.93*j
     curls.push([12,49,(u,v)=>{
       const t=v*13+phase,a=u*tau,rad=sin(PI*v**.72)**.6
       const k=.005+.014*rad,r=k*(1-v**5)
       return [s*(.043+.0067*j+.048*rad+.04*sin(t)*rad+r*cos(a)),.154-(.484+.019*j+.057*sin(phase))*v+.029*cos(t*1.41)*rad,-.065-.236*v+.053*rad*cos(t)-.003*j+r*sin(a)]
     }])
   }
 }
 add('Ornament_Crescent','Head',silver,'02 Hair',trinkets)
 add('Ornament_Garnet','Head',violet,'02 Hair',stars)
 const ametrine=enamel('Black mulberry',0x462050,.14,.42)
 add('Mane_Hair_Spirals','Mane',ametrine,'02 Hair',curls.map(([n,m,f])=>[n,m,(u,v)=>{
   const [x,y,z]=f(u,v)
   return [x,y+b.Head.bind.y-b.Mane.bind.y,z-b.Mane.bind.z]
 }]))
 // Hinged covers, a leaf, a folding clasp and the book's articulated carrying loop.
 function block(x,y,z,X,Y,Z){
   const faces=[]
   for(let d=0;d<3;d++)for(const s of [-1,1])faces.push([2,2,(u,v)=>{
      const p=[x,y,z],q=[X,Y,Z],a=(d+1)%3,c=(d+2)%3
      p[d]+=.5*s*q[d];p[a]+=(u-.5)*s*q[a];p[c]+=(v-.5)*q[c]
      return p
   }])
   return faces
 }
 const gilt=enamel('Old gold',0xeabc71,.82,.22),paper=enamel('Vellum',0xe8b985,.04,.71)
 const dark=enamel('Oxblood tooling',0x391529,.21,.46)
 const emboss=[],ribs=[],lines=[]
 add('Book_Handle','Handle',dark,weapon,[[26,7,(u,v)=>[role.radius*cos(tau*u),role.radius*sin(tau*u),.12*(v-.5)]]])
 add('Book_Finial','Handle',gilt,weapon,[-1,1].map(s=>drop(0,0,s*.063,.016,.016,.008)))
 ribs.push(circle(0,-.015,0,.017,.0041))
 for(const s of [-1,1])ribs.push(line(t=>[s*.068*t,-.03-.039*t,.002],.0034))
 add('Book_Binding','Codex',dark,weapon,[...block(0,-.193,-.027,.188,.253,.012),...block(-.091,-.193,0,.013,.255,.059)])
 add('Book_PageBlock','Codex',paper,weapon,block(.002,-.193,-.001,.176,.241,.039))
 add('Book_Page','Leaf',paper,weapon,[[24,18,(u,v)=>[.179*u,-.005-.241*v,.012*sin(PI*u)]]])
 add('Book_Folio','Cover',steel,weapon,block(.091,-.124,0,.188,.253,.013))
 for(let j=0;j<5;j++)ribs.push(...block(-.093,-.083-j*.055,0,.019,.006,.063))
 for(let j=0;j<6;j++)ribs.push(...block(.09,-.193,-.017+.006*j,.002,.238,.0012))
 for(const x of [.009,.015,.167,.173])emboss.push(...block(x,-.125,.007,.0023,.228,.003))
 for(const y of [-.011,-.017,-.232,-.238])emboss.push(...block(.091,y,.007,.169,.0024,.004))
 for(const r of [.022,.05,.054,.069])emboss.push(circle(.091,-.124,.009,r,.0014))
 for(let i=0;i<16;i++){
    const a=tau*i/16
    const end=i%4?.059:.076
    emboss.push(line(t=>[.091+(.023+t*(end-.023))*cos(a),-.124+(.023+t*(end-.023))*sin(a),.01],t=>.0029-.0026*t,10))
 }
 for(let j=0;j<7;j++)lines.push(...block(.092,-.046-.02*j,.012,.115-.013*(j%3),.002,.0009))
 // Inner star chart is on the page block, so it stays under the turning flyleaf.
 const ink=enamel('Astronomical ink',0x4a2442,.05,.64)
 const chart=[],dots=[],z=.01948
 for(const r of [.071,.064,.042,.019])chart.push(circle(.001,-.184,z,r,.00084))
 const sky=[[-.054,-.152],[-.032,-.164],[-.021,-.186],[.001,-.186],[.023,-.209],[.047,-.205],[.034,-.177],[.001,-.186]]
 for(const [i,[x,y]] of sky.slice(0,-1).entries()){
   const [u,v]=sky[i+1]
   chart.push(line(t=>[x+(u-x)*t,y+(v-y)*t,z],.00123,8))
   dots.push(drop(x,y,z+.00084,.0041,.0056,.0011))
 }
 for(const x of [-.073,.075])chart.push(...block(x,-.193,z,.0011,.219,.0009))
 for(const y of [-.083,-.301])chart.push(...block(0,y,z,.151,.0011,.0009))
 for(let i=0;i<12;i++)chart.push(...block(-.057+i*.0107,-.276,z,.0038,.014-.003*(i%3),.0009))
 add('Book_Chart','Codex',ink,weapon,chart)
 add('Book_Dipper','Codex',violet,weapon,dots)
 for(const x of [.004,.178])for(const y of [-.006,-.242]){
    const dx=x<.1?1:-1,dy=y<-.12?1:-1
    emboss.push([9,9,(u,v)=>[x+dx*.034*u,y+dy*.034*v*(1-u),.0095]])
    emboss.push(circle(x+dx*.017,y+dy*.017,.0102,.012,.0018))
 }
 add('Book_Lettering','Leaf',dark,weapon,lines)
 add('Book_Brass','Codex',gilt,weapon,ribs)
 add('Book_Compass','Cover',gilt,weapon,emboss)
 add('Book_Cabochon','Cover',violet,weapon,[drop(.091,-.124,.016,.013,.02,.005)])
 // The large left sphere keeps the three original independently rotating bands.
 const zodiac=[]
 for(let j=0;j<12;j++)zodiac.push(drop(.181*cos(tau*j/12),.181*sin(tau*j/12),0,j%3?.004:.009,.008))
 add('Weapon_Zodiac','Equator',gilt,weapon,zodiac.concat([circle(0,0,0,.176,.0045),circle(0,0,0,.19,.0029)]))
 add('Weapon_Aster','Orrery',moon,weapon,[circle(0,0,0,.079,.0037)])
}
