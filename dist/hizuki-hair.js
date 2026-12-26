import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,abs,max,min,exp,lerp,clamp,fade,grid,sample,random} from './geometry.js'

const bell=x=>exp(-x*x), sq=x=>x*x
const col=hex=>new T.Color(hex).toArray()
const tones=[0x351218,0x5a171b,0x891516,0x511317,0x9f0c14,0x270d12,0x5f1a1d,0xbf5241,0xfa5542,0x431519].map(col)
const shades=[0x702024,0xad3c2f,0xf43727,0x973328,0xff523b,0x3a0c13,0xa9392d,0xffb28a,0xffb69e,0x7b2928].map(col)
const toneMix=(a,b,t,l=1)=>[l*lerp(a[0],b[0],t),l*lerp(a[1],b[1],t),l*lerp(a[2],b[2],t)]
function hairSilk(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.042,side:T.DoubleSide})
  m.name='Hizuki · locks'
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec3 strandDirection;varying vec3 hairAxis;varying vec2 stitch;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      stitch=uv;
      hairAxis=normalize(mat3(modelViewMatrix)*mat3(skinMatrix)*strandDirection);
    `)
    s.fragmentShader='varying vec3 hairAxis;varying vec2 stitch;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float k=stitch.x, l=stitch.y;
      float p=k*38.+.764*sin(l*8.+k*.57)+.38*sin(l*13.+4.*k);
      float broad=sin(p*.741+1.27*sin(k*2.2))*.261+.157*sin(p*1.433)+.238*cos(p*.211);
      float fine=sin(p*2.5)*.245+sin(p*4.33+l*2.3)*.228;
      float fibres=1.+broad*(1.-smoothstep(1.1,4.,fwidth(p)))+fine*(1.-smoothstep(.49,1.1,fwidth(p)));
      diffuseColor.rgb*=clamp(fibres,.242,1.923);
      vec3 fiberAxis=normalize(hairAxis);
    `).replace('#include <opaque_fragment>',`
      vec3 toEye=normalize(vViewPosition);
      float edge=1.-abs(dot(normal,toEye));
      vec3 softbox=normalize(toEye+vec3(-.49,.89,.41));
      float facing=max(.0,dot(softbox,normal));
      float theta=dot(fiberAxis,softbox)+.031*clamp(fibres-1.,-.78,.78);
      float gleam=facing*pow(max(.0,1.-theta*theta),49.);
      float amber=facing*pow(max(.0,1.-theta*theta),9.);
      float strand=clamp(fibres,.22,1.72);
      float penumbra=.526+.354*facing+.134*max(0.,normal.z);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb,.378)*penumbra+vec3(.122,.033,.021)*pow(edge,5.);
      outgoingLight+=vec3(.168,.061,.048)*gleam*strand+diffuseColor.rgb*amber*.618;
      float silk=pow(max(.0,1.-theta*theta),128.)*pow(min(1.,strand*.77),3.);
      outgoingLight+=.051*pow(edge,2.)*strand*vec3(.881,.396,.219)+vec3(.218,.074,.039)*silk*facing;
      #include <opaque_fragment>`)
  }
  return m
}

// Parallel transport along a cubic spine. Width, thickness, twist and the
// local colour of the streak are keyed independently at every station.
export function comb(points,n,guide=V(1,0,0),spanRows=1){
  let span=0
  const nodes=points.map((p,i)=>{
    if(i){const b=points[i-1];span+=Math.hypot(p[0]-b[0],p[1]-b[1],p[2]-b[2])}
    return [span,...p.slice(0,5),p[5]||0,p[6]??0]
  })
  const rows=Array.from({length:n+1},(_,i)=>{
    const t=i/n,cut=span<1.99?0:span<34?.089:.037
    const [x,y,z,w,h,r,k]=sample(nodes,span*(t-cut*sin(PI*t)*cos(PI*t)-(span>43?.112:0)*sin(PI*t)))
    return {p:V(x,y,z),w:max(.002,w),h:max(.002,h),r,k}
  })
  const cross=guide.clone(),rotate=new T.Quaternion()
  for(let i=0;i<=n;i++){
    const f=rows[i],dir=f.dir=V().subVectors(rows[min(n,i+spanRows)].p,rows[max(0,i-spanRows)].p).normalize()
    if(i)cross.applyQuaternion(rotate.setFromUnitVectors(rows[i-1].dir,dir))
    cross.addScaledVector(dir,-dir.dot(cross)).normalize()
    f.side=cross.clone().applyAxisAngle(dir,f.r)
    f.out=V().crossVectors(dir,f.side)
  }
  return rows
}

export function scarletHair({head,hair,front,add,full}){
  const mat=hairSilk(),rnd=random(8242)
  const neck=head.parent
  neck.parent.updateMatrix();neck.updateMatrix();head.updateMatrix()
  const shoulder=new T.Matrix4().multiplyMatrices(neck.matrix,head.matrix)
  // Let the ends rest over the tail roots as the shoulders turn.
  const waist=shoulder.clone().premultiply(neck.parent.matrix)
  const rig={joints:[head,hair,front,neck.parent,neck.parent.parent],inverses:[new T.Matrix4(),...[hair,front].map(j=>new T.Matrix4().makeTranslation(-j.position.x,-j.position.y,-j.position.z)),shoulder,waist]}
  const bind=(part,g,sideCurl=false)=>{
    const p=g.attributes.position,index=new Uint8Array(p.count*4),weight=new Float32Array(index.length)
    // Interpolate the comb direction to shade a continuous highlight
    // through a bend, including when the ribbon is only a few faces wide.
    const stride=max(g.index.array[1],g.index.array[2])
    const axis=new Int8Array(p.count*3),delta=V(),last=V()
    for(let i=0;i<p.count;i++){
      const a=i<stride?i:i-stride,b=i+stride>=p.count?i:i+stride
      delta.fromBufferAttribute(p,b).sub(last.fromBufferAttribute(p,a)).normalize().multiplyScalar(127)
      axis[3*i]=delta.x;axis[3*i+1]=delta.y;axis[3*i+2]=delta.z
      const f=part===hair?fade(p.getY(i),164.43,147.56):part===front?fade(p.getY(i),166.751,154.968):0
      index[4*i+1]=part===hair?1:2
      // The lengths follow the back below the shoulder line when her neck turns.
      const temple=sideCurl?.293:fade(abs(p.getX(i)),part===hair?4.12:6.837,part===hair?8.42:10.902)*fade(p.getZ(i),-6.16,-1.37)
      const rest=fade(p.getY(i),160.52+5.47*temple,149.73+3.32*temple)*(.923-.076*fade(p.getY(i),129,102))
      const hip=0.819*fade(p.getY(i),128,105)
      index[4*i+2]=3;index[4*i+3]=4
      weight[4*i]=(1-f)*(1-rest);weight[4*i+1]=f*(1-rest);weight[4*i+2]=rest*(1-hip);weight[4*i+3]=rest*hip
    }
    g.setAttribute('skinIndex',new T.BufferAttribute(index,4))
    g.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
    g.setAttribute('strandDirection',new T.BufferAttribute(axis,3))
    g.hizukiRig=rig;add(head,mat,g)
  }
  // A widow's peak displaced toward her right. The sweep above it is not mirrored.
  const cap=(a,t)=>{
    const end=1.106+.386*fade(abs(a+.113),0,.862)+.618*fade(abs(a),.688,1.58)+.153*fade(abs(a),1.37,2.831)
    const f=t*end,r=sin(f),v=cos(f)
    const groove=sin(a*23+f)*.033+cos(a*41+sin(f*2))*.017
    const inset=fade(t,.739,1)*fade(abs(a),1.01,.191)
    const x=(8.021+groove-.583*inset)*sin(a)*r
    return [x-.237*v,165.109+10.763*v+.458*inset,-1.186+(10.298+groove-2.064*inset)*cos(a)*r]
  }
  bind(head,grid(full?54:30,full?26:14,(u,v)=>{
    const a=(u-.5)*tau
    const c=toneMix(tones[0],tones[3],.136+.431*sin(v*PI),.926+.156*cos(a*23+v*2))
    return [...cap(a,max(.0001,v)),u*28,v,...c]
  },true,true))
  // Fully closed lock with a gently ridged cross-section, plus a few
  // finer independent fibres. The same strip is visible in a side view.
  function lock(part,points,tone=1,density=1,guides=0,guide=V(1,0,0),inner=false){
    const sideCurl=part===front&&points.at(-1)[1]<130
    const seed=34*rnd(),width=max(...points.map(p=>p[3]))
    const body=width>.666,streak=width>.098
    const fringe=part===head&&density>=1.12
    const m=inner?(full?5:4):full&&fringe?(body?11:7):full||fringe?(body?8:streak?5:3):(body?6:streak?4:3)
    const spacing=inner?(full?1.54:1.31):sideCurl?(full?4.64:3.81):part===hair?(full?2.19:1.66):full?(body?3.72:2.81):(body?2.81:1.96)
    const n=max(6,Math.ceil(points.length*spacing*Math.sqrt(density)))
    // Draw the same tufts in both tiers. Omitted flyaways still consume
    // their random samples so changing detail never restyles the hair.
    const keep=(streak||seed<(full?29:part===head?14:9))&&(full||part!==hair||width>.697||seed<14)
    const rows=keep?comb(points,n,guide):null
    const a=tones[tone],b=shades[tone]
    function strand(f,theta,t,offset=0){
      const {p,w,h,side,out}=f,k=sin(theta),d=cos(theta)
      const groove=.021*sin(5*theta+seed+.81*sin(t*4))+.012*sin(11*theta+.25*sin(9*t+seed))
      const cross=w*k*(1+groove),l=offset+(.96+groove)*h*d
      const x=p.x+cross*side.x+l*out.x,y=p.y+cross*side.y+l*out.y,z=p.z+cross*side.z+l*out.z
      // Brush the temple back from the wing of the eyelid.
      const pull=bell((y-163.24)/2.219)*fade(z,3.382,5.336)*fade(abs(x),4.316,5.747)*fade(abs(x),9.256,6.279)
      // The swept temples clear the eyelids even when viewed in true profile.
      const sweep=fade(y,168,163.8)*(.53+.47*fade(y,152,158))*fade(abs(x),2.98,5.924)*fade(z,1.35,5.706)
      const fall=fade(y,160,141)*fade(z,-3.6,-11.9)
      const gather=.477-.196*fade(y,126,99)-.182*fade(y,153,131)*fade(y,106,122)*fade(x,-8,-18)
      const cheek=fade(y,154,146)*fade(z,1.2,4.5)*fade(abs(x),16.5,12.3)
      const outline=x*(1-gather*fall)+Math.sign(x)*1.76*sweep*fade(abs(x),7.48,5.041)+pull*(x>0?.838:.098)
      const depth=z-3.36*sweep-.296*pull-(2.611+2.453*bell((y-139)/11.3))*fall
        +2.567*cheek-4.1*fade(z,6.03,10.47)*fade(y,157,151)-2.18*bell((y-139)/7.88)*fade(abs(x),9,3)*fade(z,-4,-8)
      // The upper lengths rest on the back, then pass outside the waist knot.
      const rest=.41*max(0,-depth-16.2)*fade(y,151,134)*fade(y,111,131)
      const knot=8.42*bell((y-102.55)/12.97)*fade(abs(outline),16.71,7.18)*fade(depth,-9,-21)
      const back=depth+rest-knot
      return [outline,y,back+0.716*max(0,-back-30.539)*fade(y,121,108)]
    }
    if(keep)bind(part,grid(m,n,(u,t)=>{
      const f=rows[Math.round(t*n)],angle=(u-.5)*tau
      const p=strand(f,angle,t)
      const k=abs(sin(angle)),normal=cos(angle),ribbon=.91+.083*cos(17*angle+t)+.076*sin(9*angle-.71*t+seed)
      const amount=clamp(f.k+.141*sin(12*angle+t)+.087*sin(6*t+seed)+.06*sin(19*angle+seed+.5*sin(4.2*t)))
      const shine=clamp(1-.453*k*k+.15*normal+.18*bell((t-.3)/.13))*ribbon*(.727+.326*fade(t,.066,.274))
      const c=toneMix(a,b,amount,shine)
      return [...p,seed+u*max(.28,width*2.7),t,...c]
    },true,true),sideCurl)
    for(let j=0;j<guides;j++){
      const theta=(j===0?-1:j===1?1:rnd()*1.84-.92)*(.573+.603*rnd())
      const bulge=.048+rnd()*.106,thick=.017+rnd()*.038,offset=rnd()*5.18
      if(!keep||inner||j>=(full?(fringe?4:body?3:1):fringe?2:body&&part===head?1:0))continue
      const lineTone=j===0?7:j%3===1?5:tone===4?8:6
      bind(part,grid(1,n,(u,t)=>{
        const f=rows[Math.round(t*n)],s=max(.001,sin(PI*t))
        const arc=theta+.124*sin(t*4.63+offset)+thick*min(2.1,1/f.w)*(u-.5)*2*s**.615
        const p=strand(f,arc,t,(.095+bulge*s**1.693)*min(1,f.h*3.18,s*5))
        return [...p,seed+.123*u,t,...toneMix(tones[lineTone],shades[lineTone],.58*bell((t-.24)/.1),.657+.47*s)]
      },false,true),sideCurl)
    }
  }
  const H=(p,t,d=1,g=2,axis)=>lock(head,p,t,d,g,axis)
  // Part, lifted fringe and the narrow, saturated band that turns under the right brow.
  H([[-1.269,175.243,1.478,.269,.197,0,.103],[-.45,175.01,5.57,1.88,.634,0,.16],
    [1.331,172.48,7.298,2.556,.882,.013,.443],[3.467,169.14,7.612,2.233,1.164,-.074,.163],
    [5.219,166.151,6.311,1.163,.879,-.2,.117],[5.61,164.409,5.65,.373,.467,-.226,.53],
    [5.747,162.626,5.789,.016,.011,0,.28]],3,1.61,5)
  H([[-1.32,175.336,1.123,.155,.132,0,.054],[-1.367,174.12,6.031,.917,.514,-.136,.176],
    [-.886,171.414,8.388,1.144,.791,-.093,.357],[.151,169.047,8.713,1.139,.619,.071,.227],
    [2.027,167.168,8.171,.781,.395,.131,.247],[4.329,165.176,6.861,.523,.343,.186,.309],
    [5.202,163.432,6.024,.013,.009,.21,.11]],2,1.58,5)
  H([[-1.147,175.401,3.762,.052,.047,0,.033],[-1.254,173.41,7.29,.329,.227,.114,.317],
    [-.763,171.794,8.941,.374,.327,.137,.753],[.297,169.167,9.231,.336,.173,.11,.754],
    [2.223,167.369,8.652,.157,.142,.03,.431],[4.118,164.761,7.208,.012,.011,.08,.68]],4,1.18,3)
  H([[-1.81,173.14,7.13,.075,.046],[-1.053,171.123,8.494,.741,.339],
    [-.062,169.089,8.872,.537,.384,0,.382],[1.775,167.19,8.31,.553,.24,.03,.172],
    [3.0051,165.5702,7.6253,.2042,.1398,.05,.3256],[3.269,164.036,6.9577,.0124,.014]],3,1.17,4)
  H([[-1.441,175.294,1.161,.189,.129,0,.211],[-2.873,174.965,5.127,1.134,.597,.04,.43],
    [-4.15,172.68,6.614,1.389,.854,.16,.39],[-5.646,169.891,6.797,1.351,.784,.218,.226],
    [-6.541,166.54,6.489,.841,.679,.235,.367],[-7.218,163.257,5.904,.617,.333,.371,.27],
    [-6.915,160.763,5.939,.036,.022,.51,.57]],3,1.411,5)
  H([[-1.537,175.163,4.394,.044,.034],[-2.736,173.449,6.793,1.289,.646,.03,.321],
    [-3.432,171.438,7.611,1.089,.843,.191,.38],[-4.669,168.911,7.364,.979,.676,.333,.347],
    [-5.5384,166.227,6.3395,.6616,.3263,.423,.1582],[-5.513,164.143,5.946,.324,.177,.2844,.1372],
    [-5.176,163.216,5.739,.014,.009,.3125,.175]],1,1.37,4)
  H([[-2.274,172.392,7.02,.021,.021],[-3.077,170.998,7.855,.271,.217,.146,.317],
    [-4.119,168.381,7.443,.389,.214,.157,.271],[-4.5902,165.851,6.7657,.154,.1238,.103,.1844],
    [-4.5644,163.3506,6.1063,.0125,.0108,.093,.0925]],0,1.071,2)
  H([[-1.489,175.383,1.493,.179,.149],[1.104,174.867,4.24,1.354,.812,.19,.29],
    [3.758,173.757,5.811,1.974,.961,.241,.435],[6.652,170.384,5.462,1.761,.833,.235,.39],
    [8.791,167.178,3.314,1.368,.688,.297,.242],[9.514,164.548,1.093,.805,.591,.398,.171],
    [9.974,162.76,-.875,.027,.017,.12,.156]],3,1.327,5,V(.17,.9,-.317))
  H([[-.856,175.116,4.073,.056,.022],[1.773,174.345,6.304,.474,.297,.154,.52],
    [4.661,171.364,7.071,.583,.365,.018,.47],[6.392,169.415,6.227,.553,.33,.017,.681],
    [8.207,166.889,4.079,.014,.016,.068,.312]],1,1.191,3,V(.237,.843,-.419))

  // Cover the part from temple to occiput. Pair each broad root with
  // displaced filaments so a raking light separates the layers.
  for(const s of [-1,1])for(let j=0;j<5;j++){
    const t=j/4,h=sin(PI*t)
    H([[-1.315,175.517-.37*t,2.768-5.074*t,.226,.206,0,.141],
      [-1.162+s*(1.103+.52*t),175.213-.235*t,3.879-8.29*t,1.056,.69,.15*s,.341],
      [-.587+s*(4.04+.76*h),173.871-.6*t,4.745-11.756*t,1.559,.854,.225*s,.272],
      [s*(6.089+.88*h),170.877-.937*t,4.76-12.38*t,1.641,.976,.331*s,.37],
      [s*(8.927-2.432*t),167.223-1.652*t,3.297-13.017*t,1.459,.816,.698*s,.291],
      [s*(9.4-2.833*t),162.347,1.055-13.291*t,.927,.509,1.018*s,.208],
      [s*(9.87-3.12*t),156.441,-2.971-10.569*t,.018,.012,1.1*s,.156]],
      [3,1,6,3,0][j],1.01,2,V(.011,.093,-1))
  }
  for(let j=0;j<11;j++){
    const f=j/10,o=sin(j*3.82),w=.024+.044*rnd()
    H([[-1.211,175.62,3.413+.533*o,.004,.004],
      [-1.34+f*.176,174.03,6.738,w,.036,.123,.267],
      [-1.94+1.592*f,171.817+o*.043,8.941+.337*f,w,.038,.156,.52],
      [-1.296+2.871*f,169.31+.641*f,9.477-.261*o,w*.872,.033,.14,.591],
      [.628+2.621*f,167.292+.543*f,8.846-.613*f,w*.811,.033,.25,.29],
      [1.879+2.75*f,166.104+.26*o,8.146-.811*f,w*.549,.026,.29,.243],
      [2.489+2.54*f,164.516+o*.593,7.215-.813*f,.004,.003,.15,.254]],
      [5,1,0,5,2,4,7,2,0,6,3][j],.648,0)
  }
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const o=.507*sin(j*1.51),w=.021+rnd()*.048,k=j/6,drift=s<0?k:.764*k
      H([[s*(3.193+k*2.101),172.343,6.542-k*1.032,.013,.014],
        [s*(5.12+2.714*k),169.024,7.653-2.441*k,w*.836,w*.61,.138,.437],
        [s*(6.271+3.624*k),164.554,6.183-1.245*k+o*.18,w,w*.953,.194,.551],
        [s*(6.242+4.007*k),161.072+o,5.726-1.249*k,w*.781,w*.691,.123,.283],
        [s*(5.726+4.463*drift),159.97-1.918*k+o,5.769+.47*o-1.694*k**3,w*.528,w*.464,.045,.214],
        [s*(5.059+5.487*drift),159.51-1.772*k+o,5.719+.71*o-1.347*k**3,w*.361,w*.275,.033,.181],
        [s*(4.364+5.631*drift),159.407-1.387*k+o,5.908+o-1.328*k**2,w*.171,w*.127,.021,.146],
        [s*(4.232+5.487*drift),159.486-1.298*k+o,6.046+o-1.267*k**2,.002,.001,.013,.166]],[1,5,6,0,7,0,3][j],.994,0)
    }
  }
  // The part runs diagonally into the right comb, over the temple locks.
  const arch=[[-1.386,175.677,3.038,.074,.061,.031,.224],[-.261,175.227,5.607,1.269,.611,.01,.328],
    [1.956,173.072,7.489,1.441,.624,.008,.452],[4.014,170.634,7.535,1.476,.829,.082,.259],
    [6.396,168.026,6.645,1.341,.623,.173,.246],[8.266,165.95,5.439,1.026,.521,.193,.269],
    [10.213,164.296,4.023,.553,.397,.134,.379],[11.147,162.731,2.388,.023,.022,.44,.18]]
  H(arch,3,1.46,6,V(.734,.363,-.574))
  const sparks=[0,5,2,7,3,6,5,1,4,2,5,7,3]
  for(let i=0;i<sparks.length;i++){
    const t=i/(sparks.length-1),r=2*t-1,f=.05*sin(i*12.923+3.71)
    const pts=arch.map(([x,y,z,w,h,tw,k],j)=>{
      const a=j/7,s=sin(PI*a),rho=.028+.018*cos(i*1.739)
      return [x+.809*w*r,y+.479*w*r+f*s,z+h*(.96-r*r*.278)-.482*r*w+f*1.1+.137*s,
        .002+rho*s,.004+rho*s*.799,tw,k+.39*bell((a-.407)/.165)]
    })
    H(pts,sparks[i],.794,0)
  }
  // A few short curved ends cut back towards the cheek on just one side.
  H([[4.271,168.683,6.96,.075,.062],[6.237,165.585,6.281,.419,.262,.094,.58],
    [6.1605,163.1154,5.8951,.4044,.2479,.1688,.4273],[5.701,161.193,5.944,.239,.169,.082,.23],
    [4.926,160.28,6.297,.101,.057,0,.19],[4.325,160.291,6.454,.005,.004]],0,1.07,2)
  H([[5.73,167.111,6.31,.117,.078],[6.576,164.32,5.691,.547,.367,.063,.538],
    [6.311,161.992,5.469,.532,.367,.223,.497],[5.689,160.209,5.66,.491,.277,.214,.412],
    [5.127,159.163,6.13,.231,.127,.193,.241],[4.378,158.897,6.202,.009,.009]],2,1.17,2)
  H([[6.332,166.539,5.219,.312,.197],[6.594,162.64,5.043,.879,.544,.206,.366],
    [6.189,159.722,4.452,.62,.571,.389,.57],[5.287,158.091,4.228,.313,.216,.132,.162],
    [4.477,157.955,4.746,.01,.0128]],3,1.135,2)
  H([[-5.3418,167.3924,6.7137,.1606,.1103],[-5.728,163.657,5.861,.462,.333,-.209,.195],
    [-5.063,161.394,6.025,.399,.232,-.282,.385],[-4.8016,159.9325,6.0088,.1378,.0915,0,.285],
    [-4.5273,159.7877,5.9386,.0116,.0096]],1,1.13,3)
  for(const s of [-1,1]){
    const p=(x,y,z,w,h,r=0,k=0)=>[s*x,y,z,w,h,s*r,k]
    H([p(2.719,173.382,4.045,.146,.109),p(6.091,169.62,5.48,1.327,.773,.147,.198),
      p(7.186,165.42,5.226,1.23,.883,.12,.306),p(7.745,160.969,4.701,1.399,.844,.21,.362),
      p(7.37,155.614,4.349,.966,.728,.207,.429),p(8.201,152.728,4.196,.359,.274,.22,.417),
      p(9.407,150.633,3.94,.018,.012)],3,1.17,3)
    H([p(4.839,169.918,5.241,.033,.044),p(6.85,166.49,6.211,.396,.352,.14,.18),
      p(7.07,162.511,5.704,.346,.276,.23,.426),p(7.056,159.254,5.636,.364,.284,.23,.48),
      p(7.445,155.318,5.152,.237,.186,.168,.25),p(7.968,153.238,4.787,.016,.008)],4,1.052,2)
    H([p(4.14,172.72,3.731,.191,.166),p(7.417,169.721,3.878,1.463,1.017,.316,.29),
      p(8.372,165.421,3.352,1.436,1.218,.493,.267),p(8.91,159.262,2.393,1.919,1.237,.52,.54),
      p(9.447,154.447,-2.739,1.223,.856,.74,.367),p(9.263,148.221,-7.377,.942,.492,.91,.327),
      p(11.743,143.911,-10.88,.008,.014)],0,1.27,3)
    // Long movable side curls share the existing front sway pivot.
    lock(front,[p(7.415,164.918,3.153,.076,.054),p(7.916,160.112,3.848,1.333,.715,.316,.23),
      p(8.326,155.971,1.886,1.253,.757,.189,.386),p(9.407,151.741,-4.337,1.529,1.078,.122,.162),
      p(9.947,148.717,-7.886,1.276,.926,.386,.718),p(11.493,145.182,-9.344,.969,.62,.63,.137),
      p(12.303,141.824,-10.676,.614,.379,.974,.341),p(13.83,137.824,-11.64,.247,.196,1.122,.143),
      p(15.793,135.544,-11.686,.011,.012)],1,1.118,4)
    lock(front,[p(7.194,164.373,4.693,.021,.018),p(7.297,158.762,5.279,.398,.252,.138,.43),
      p(7.093,155.433,5.211,.587,.412,.041,.336),p(7.56,152.021,s<0?5.356:5.686,.345,.271,.019,.341),
      p(8.671,150.813,s<0?5.831:6.021,.237,.155,.087,.416),p(9.628,150.638,s<0?5.614:6.649,.057,.034,.101,.43),
      p(10.042,151.013,s<0?5.63:6.717,.014,.01)],2,1.032,3)
    lock(front,[p(4.679,171.327,5.162,.029,.018),p(7.678,167.574,5.626,.363,.311,.119,.319),
      p(9.071,163.923,5.037,.323,.222,.313,.379),p(10.106,160.17,4.481,.313,.267,.204,.63),
      p(9.597,157.437,4.486,.139,.107,.116,.224),p(8.263,156.297,4.701,.014,.009)],6,1.02,2)
    for(let i=0;i<4;i++){
      const k=i/3,r=2.47*i+s,delay=i*1.41,f=s<0?.61:1
      lock(front,[p(7.473,165.215+delay*.66,.631+1.62*k,.041,.032),
        p(8.719+1.76*k,158.876+delay,1.851-1.71*k,.539*(1-k)+.172,.432,.193,.28),
        p(10.162+2.47*k,151.864+delay,-4.906-2.877*k,.864*(1-k)+.161,.674-.49*k,.431,.424),
        p(12.178+3.41*k*f,147.085+delay,-6.67-3.617*k,.727*(1-k)+.183,.486-.371*k,.573,.257),
        p(12.91+5.07*k*f,141.241+delay,-11.26-2.637*k,.528*(1-k)+.108,.463-.287*k,.212,.471),
        p(13.682+f*(7.43+3.62*sin(r)),133.113+delay,-15.994,.477*(1-k)+.084,.418-.315*k,-.114,.627),
        p(14.372+f*(10.32+3.816*sin(r)),126.241+delay,-18.394,.301*(1-k)+.065,.235-.189*k,.347,.211),
        p(15.66+f*(11.32+3.793*sin(r)),120.736+delay,-19.32,.218*(1-k)+.043,.172-.137*k,.648,.615),
        p(15.312+f*(8.21+4.482*sin(r)),117.64+delay,-18.948,.014,.013)],[3,6,2,1][i],.925,2)
    }
  }
  // Continuous locks from crown to waist. Their roots remain attached
  // while the existing sway joint progressively takes the length.
  const fall=(f,i,thin,inner=false)=>{
    const a=PI-1.754*f,phase=i*2.781+.32,k=abs(f),p=sin(phase),o=cos(1.368*phase),wave=sin(4.938*f+1.18)
    const width=inner?2.176+.228*p:thin?.128+.333*sq(o):1.339+.327*p+.421*k
    const angleEnd=1.619+.211*p+.069*wave
    const points=[.066,.247,.461,.654,.867,1].map(t=>{
      const angle=a+.106*sin(t*3.906+phase*.052)*sin(t*PI)
      const b=t*angleEnd,r=sin(b)
      const gain=(inner?-1.027:thin?.523:.044)+.242*sin(phase+t*3.23)
      return [(8.146+gain)*sin(angle)*r-.237*cos(b),165.061+(10.876+gain*.37)*cos(b),
        -1.181+(10.646+gain)*cos(angle)*r,
        (.074+.991*r)*width,(.141+.596*r)*width,.162*sin(phase+t*3.471),.116+.33*bell((t-.47)/.163)]
    })
    const delta=inner?-1.36:thin?(.173+.241*k):.044
    const [x,y,z]=points.at(-1)
    const swing=sin(3.637*f+.461), side=f>0?1:-1
    const len=78.195-7.78*k+6.833*o+5.167*wave+3.942*p-(thin?5.789*p:0)
    const wide=inner?.388:thin?1.827:1
    const base=[1,0,3,3,6,5,0,1,3,0,2],wire=[2,3,4,0,6,2,1,7,3]
    for(let j=1;j<=13;j++){
      const t=j/13,m=sin(PI*t),arc=sin(t*9.233+f*4.248+o*.53)
      const spread=fade(t,-.041+o*.048,.399+.171*p)
      const dx=(17.972*f+k*3.396*arc+2.73*swing+wide*(.832*p+.447*o))*fade(t,.039,.574)
      const curl=side*(1.673+4.861*o+5.31*p)
      const xx=x+spread*((dx*(.92+.153*wave)+
        (2.631*arc+2.719*sin(11.69*t+p*.526+wave*2.496))*m*wide)*(inner?.731:1)-
        curl*fade(t,.652,.946)+wide*1.064*o*fade(t,.697,1))
      const yy=y-0.824*len*t+(1.976+5.446*sq(p))*fade(t,.835,1)+3.863*sin(phase*.346)*m
      // Fan out several centimetres below the occiput. The endpoints of
      // neighbouring locks reach their shoulders at different heights.
      const zz=z-4.492*fade(t,-.029*sq(p),.456)-7.46*fade(t,.167,.686)-
        ((3.563+4.683*k)-4.576*sin(t*7.866+f*3.221+o*.54))*m*spread-
        (k*6.957+2.84*o)*fade(t,.023,.372)-7.119*fade(t,.664,1)*(1+.281*p)-delta*4*m*spread
      const w=width*(1+.294*m+.121*arc)*(1-.991*fade(t,.642+.137*o,1))
      points.push([xx,yy,zz,w,w*(.686+.101*sin(t*6+phase)),.47*sin(phase+t*4.146)*spread-f*t*1.613,
        (inner?.056:.123)+.408*bell((t-.297-.067*o)/.117)+.371*bell((t-.714-.061*o)/.236)])
    }
    const tip=points.at(-1),pre=points.at(-2)
    const lift=max(.48,2.412+2.341*p)
    tip[1]=pre[1]+lift;tip[0]-=(2.364+4.573*o)*side
    tip[2]+=1.961+p*2.981
    if(i%3!==0){
      const nx=tip[0],ny=tip[1],nz=tip[2]
      tip[3]=width*.279;tip[4]=width*.157
      points.push([nx-side*(1.053+3.192*o),ny+2.378+1.274*p,nz+3.863+1.121*o,.009,.009,.2,p*.41+.482])
    }
    lock(hair,points,(thin?wire:base)[i%(thin?wire.length:base.length)],inner?.907:thin?.733:1.06,inner?1:thin?1:4,V(cos(a),0,-sin(a)),inner)
  }
  for(let i=0;i<=20;i++)fall(i/10-1,i,false)
  for(let i=0;i<21;i++)fall((i+.172)/10.173-1,i,true)
  for(let i=0;i<14;i++)fall(i/7.63-.853,26+i,false,true)
  // The clean dark part follows the forehead. A lighter curve runs along
  // the crest of each side and breaks away as a free tip of its own.
  H([[-1.136,175.882,2.478,.023,.027],[-1.569,175.241,5.796,.253,.219,.139,.246],
    [-1.913,173.621,7.386,.367,.27,.156,.249],[-1.791,171.524,8.549,.452,.295,.198,.186],
    [-1.089,169.278,8.901,.243,.187,.213,.342],[.396,167.907,8.842,.154,.086,.322,.3],
    [2.363,166.181,7.916,.081,.043,.41,.269],[2.864,165.244,7.398,.004,.003,.152,.176]],0,1.247,2)
  for(let j=0;j<15;j++){
    const s=j<8?-1:1,k=j%8/7,d=cos(j*4.619)
    const r=.021+.025*cos(j*7.37)**2
    const tone=[7,3,0,6,1,0,2,3,8,1,4,2,0,6,7][j]
    const line=s<0?[[-1.231,175.991,3.127],[-2.046-.331*k,175.373+.137*d,5.574-.745*k],
      [-3.297-1.491*k,173.303+.516*k,7.806-.882*k],[-4.473-1.52*k,170.94+.474*k,8.242-1.13*k],
      [-5.802-1.636*k,167.172+.313*k,7.346-.591*k],[-6.883-2.796*k,164.31-.187*d,6.882-.749*k],
      [-7.589-4.127*k,160.242+1.52*d,6.611-.872*k],[-7.411-5.542*k,156.557+1.076*d,6.07-.982*k],
      [-6.939-5.982*k,154.162+2.134*d,5.672-1.29*k]]:
      [[-1.241,175.991,3.127],[-1.01+.994*k,175.487+.036*d,5.464+.187*d],[-.37+1.914*k,174.324-.446*k,7.734-.238*k],
      [.984+2.131*k,171.831-.314*k,8.802-.391*k],[3.346+1.752*k,169.78-.481*k,8.712-.58*k],
      [5.531+1.16*k,167.353+.431*d,7.501-.436*k],[7.627+.671*k,165.617+.217*d,6.64-.279*k],
      [9.278+.561*k,163.847+1.052*d,5.147-.262*k],[10.372+.463*k,162.852+1.462*d,3.671-.332*k]]
    H(line.map(([x,y,z],i)=>{
      const t=i/(line.length-1),th=.002+r*sin(PI*t)**.688
      return [x,y+.089*d*sin(PI*t),z+.119*d*sin(PI*t),th,th*.731,.141,.211+.374*bell((t-.404)/.21)]
    }),tone,.675)
  }
  // The short locks on her right sweep out over the ear, then turn back under.
  H([[-1.337,174.621,5.528,.183,.154,.089,.263],
    [-1.709,173.174,7.214,.649,.436,.071,.406],[-2.491,171.381,8.031,.754,.433,.291,.451],
    [-3.336,169.481,7.93,.547,.282,.273,.216],[-4.15,167.379,7.404,.327,.221,.239,.221],
    [-4.171,165.616,7.019,.126,.103,.193,.162],[-3.746,164.257,6.636,.014,.01,.065,.283]],0,1.042,3)
  H([[-1.291,175.286,3.539,.059,.084,.051,.262],[-2.916,174.548,5.771,.684,.563,.138,.367],
    [-5.628,171.48,6.417,1.217,.748,.351,.481],[-7.146,167.166,6.393,.964,.634,.343,.312],
    [-8.581,163.687,5.926,1.013,.481,.384,.376],[-10.229,159.734,5.284,.68,.449,.391,.307],
    [-10.811,156.633,5.241,.454,.287,.424,.528],[-10.599,154.874,5.742,.203,.148,.091,.45],
    [-9.373,153.873,5.854,.014,.009,0,.321]],3,1.38,6,V(.86,.34,-.491))
  H([[-5.142,171.068,6.213,.078,.061],[-6.972,167.821,6.901,.234,.127,.138,.534],
    [-9.683,163.225,6.029,.272,.169,.271,.412],[-12.523,158.83,5.293,.098,.073,.136,.396],
    [-13.731,154.996,5.007,.054,.052,.116,.524],[-13.302,152.98,5.579,.008,.004,.06,.192]],6,1.078,2)
  for(const s of [-1,1]){
    const p=(x,y,z,w,h,r=0,k=.25)=>[s*x,y,z,w,h,s*r,k]
    H([p(4.14,171.39,6.188,.066,.061),p(6.127,167.493,6.417,.759,.411,.134,.527),
      p(7.116,163.711,6.085,.663,.343,.298,.436),p(7.395,159.43,5.539,.648,.373,.241,.326),
      p(7.489,155.573,5.032,.787,.469,.161,.269),p(8.713,152.138,4.183,.453,.341,.231,.384),
      p(9.986,150.907,6.344,.215,.246,.214,.406),p(11.695,150.813,6.711,.011,.009,.121,.363)],
      s<0?1:6,1.172,5)
    for(let i=0;i<9;i++){
      const u=i/8,k=sin(3.83*i),w=.027+.039*rnd()
      H([p(4.613+u,170.664,6.121,.003,.002),p(5.974+u*1.379,167.533,6.684-.186*u,w,.034,.096,.327),
        p(6.699+u*1.294,163.83,6.323-.366*u,w,.032,.334,.55),p(7.327+.717*u,159.588+k,5.938-.134*u,w,.026,.302,.319),
        p(7.086+1.263*u,155.951+.384*k,5.452-.136*u,w*.771,.025,.112,.217),
        p(8.062+1.531*u,151.78+k,4.556-.437*u,w*.536,.017,.097,.213),
        p(9.721+1.817*u,150.484+.84*k,4.326,.003,.002,.17,.397)],
        [0,2,4,1,5,7,3,2,5][i],.704)
    }
  }
  // Short curls at the part break up the straight edge of the fringe.
  for(let i=0;i<9;i++){
    const u=i/8,k=sin(i*3.571),w=.036+.034*sq(cos(i*2.861))
    H([[-1.449,174.152,6.912,.017,.016],
      [-1.989-.713*u,172.586,7.614+.052*k,w*1.173,.041,.061,.274],
      [-2.731-.713*u,171.217+.113*k,7.847+.082*k,w*1.44,.046,.06,.693],
      [-3.069-1.13*u,169.447+.111*k,7.662-.216*u,w*1.033,.052,.136,.241],
      [-3.896-.804*u,167.384+.233*k,7.286-.181*u,w*.802,.033,.093,.167],
      [-4.786+.512*u,165.291+.455*k,6.873-.313*u,.009,.007,.18,.319]],
      [3,1,6,2,5,3,7,4,1][i],.714)
  }

  // The escaping forelocks curve clear of the earrings on the fan side.
  lock(front,[[-5.671,168.221,6.309,.026,.019],[-6.764,165.214,6.464,.305,.164,.38,.369],
    [-8.188,161.977,5.197,.297,.251,.154,.472],[-8.96,159.141,3.684,.286,.197,.083,.282],
    [-9.641,155.576,-1.013,.38,.31,.246,.282],[-10.916,153.28,-5.452,.368,.217,.22,.388],
    [-11.921,151.791,-8.112,.227,.151,.116,.481],[-13.722,150.061,-11.378,.121,.063,.617,.361],
    [-15.776,147.217,-13.813,.011,.007]],1,1.131,4)
  lock(front,[[-7.277,164.797,4.733,.164,.142],[-8.681,161.147,5.638,.767,.421,.24,.396],
    [-9.404,157.331,1.391,.782,.547,.47,.319],[-10.216,154.419,-3.568,.719,.473,.412,.342],
    [-11.42,152.126,-7.716,.771,.462,.613,.39],[-12.739,149.725,-10.664,.528,.342,.793,.471],
    [-14.343,146.575,-12.331,.294,.216,.657,.41],[-15.712,143.008,-14.237,.012,.008]],3,1.036,4)
  for(let i=0;i<7;i++){
    const f=i/6,y=sin(3.693*i),p=.024+.041*sq(cos(2.451*i))
    lock(front,[[-6.021-.417*f,166.817,6.193,.004,.003],
      [-8.237-.241*f,161.136+y,6.223-.72*f,p,.051,.321,.541],[-9.128-1.21*f,156.675,1.58-1.318*f,p,.034,.41,.41],
      [-10.991-1.421*f,153.642+.594*y,-4.267-1.632*f,p,.046,.311,.529],
      [-11.955-1.48*f,151.563+.72*y,-8.273-2.44*f,p*.81,.024,.206,.587],
      [-13.768-1.511*f,149.821+.813*y,-10.167-2.69*f,p*.62,.033,.364,.38],
      [-14.631-1.762*f,146.51+1.361*y,-13.249-3.62*f,.005,.003]],
      [4,1,5,2,7,6,0][i],.773,0)
  }
  // Small locks which lift away from the sweep, from the part to her brooch.
  for(let j=0;j<5;j++){
    const u=j/4,y=sin(j*2.661),w=.036+.033*sq(y)
    H([[-1.834,173.639,6.629,.008,.007],[-1.548+.371*u,171.048,8.855+.224*u,w,.051,.057,.518],
      [-.846+.432*u,169.669+.302*y,9.174-.337*u,w,.052,.183,.546],
      [.879+.37*u,167.569+.294*y,8.836-.31*u,w*.849,.042,.147,.381],
      [2.764+.373*u,166.203+.231*y,8.119-.171*u,w*.554,.031,.147,.246],
      [3.658+.617*u,164.537+.307*y,7.194-.384*u,.004,.003,.119,.37]],[0,1,5,6,2][j],.816,0)
  }
  H([[-1.228,175.299,.211,.179,.137],[-1.297,176.24,2.615,.451,.264,.052,.407],
    [-1.335,175.739,4.483,.688,.391,.371,.249],[-1.457,174.591,5.792,.422,.269,.117,.349],
    [-1.391,173.158,7.681,.308,.184,.057,.411],[-.987,171.917,8.972,.019,.011]],1,1.14,3)
  H([[-1.125,175.093,.432,.131,.141],[-.36,176.126,2.265,.614,.474,.142,.18],
    [1.577,175.857,3.157,.823,.363,.472,.324],[3.798,174.156,5.164,.671,.491,.217,.41],
    [6.817,171.033,5.26,.514,.262,.14,.23],[8.267,168.537,3.523,.019,.007]],3,1.17,5,V(.137,.572,-.685))
  // Wisps describe the lift at the part and the open crescent at her temple.
  // They have a separate outline at grazing angles.
  function wisps(spine,tones,spread,width,part=head){
    for(let j=0;j<tones.length;j++){
      const k=2*j/(tones.length-1)-1,phase=sin(2.23*j+spine[0][0])
      const axis=phase*spread*.473+.053*cos(j*4.771)
      const line=spine.map(([x,y,z],i)=>{
        const t=i/(spine.length-1),d=sin(t*PI)
        const f=.002+width*(.576+.438*sq(cos(j*3.927)))*d**.641
        return [x+spread*k*sin(3.37*t+j*.49)*(.41+d),y+spread*phase*(.377+.659*t),z+axis*d+.21*k*t,f,f*.798,0,.323+.39*bell((t-.32)/.192)]
      })
      lock(part,line,tones[j],.733,0)
    }
  }
  wisps([[-1.469,175.483,1.997],[-2.519,176.159,3.617],[-4.203,174.997,5.868],
    [-6.073,172.308,6.694],[-7.461,168.99,6.933],[-8.178,165.739,6.621],[-9.693,163.471,5.885],[-11.231,161.776,5.714]], [1,6,5,7,1,3],.41,.029)
  wisps([[-1.517,175.294,2.736],[-.833,176.298,4.063],[1.847,175.271,5.813],
    [4.622,173.089,6.58],[7.048,169.593,6.184],[9.474,166.476,5.119],[11.376,165.814,4.635]], [1,0,7,6,2],.247,.033)
  wisps([[-1.501,175.49,3.098],[-1.931,174.127,6.653],[-1.943,171.574,8.886],
    [-1.302,169.642,9.146],[.993,167.194,8.944],[2.42,165.929,8.237],[3.048,164.529,7.12]], [2,0,4,6,1,5,6],.226,.022)
  wisps([[.172,174.951,4.879],[3.342,173.006,7.422],[5.372,170.49,8.013],
    [7.234,168.363,7.183],[9.551,166.126,5.879],[10.873,164.904,4.141]], [7,3,5,2,3,7],.213,.028)
  wisps([[-3.935,172.11,7.214],[-5.287,169.624,7.534],[-6.836,166.301,7.024],
    [-7.483,163.377,6.529],[-7.914,159.811,6.418],[-8.917,156.881,6.109],[-10.881,155.627,5.262]], [3,6,0,7,2,5,3],.276,.022)
  wisps([[5.013,166.128,6.492],[6.733,164.217,6.043],[7.031,161.991,5.812],
    [6.533,159.881,5.727],[5.804,158.673,5.353],[4.782,157.971,5.239],[4.377,157.851,5.011]], [6,5,3],.103,.017)
  wisps([[-7.511,166.009,5.629],[-9.772,163.811,5.876],[-12.329,160.513,5.147],
    [-14.113,158.146,5.326],[-14.69,156.394,5.884],[-13.979,155.762,5.866]], [3,1,5,6,0],.469,.032)
  wisps([[-3.41,169.63,7.544],[-4.321,167.267,7.188],[-4.164,165.349,7.027],
    [-3.88,164.614,6.757],[-3.594,164.11,6.277]], [3,0,5],.287,.019)

  // The front fall splits into a dark core, a copper edge and fine curled ends.
  for(let j=0;j<4;j++){
    const f=[0,-.758,.793,-1.319][j],w=[1.097,.479,.274,.049][j]
    const p=(x,y,z,width,twist,tone)=>[x+f,y-.784*f,z+.638*f,w*width,w*width*.619,twist,tone]
    lock(front,[
      p(-6.581,166.286,4.421,.317,-.076,.127),
      p(-7.396,162.636,5.07,1.021,.124,.257),
      p(-7.835,158.762,5.793,1.138,.156,.272),
      p(-7.927,156.171,6.546,1.233,.248,.452),
      p(-8.096,153.618,7.477,1.153,.291,.292),
      p(-7.816,151.385,8.078,.961,.319,.131),
      p(-7.246,149.915,8.989,.754,.519,.191),
      p(-6.499,148.891,9.638,.432,.664,.358),
      p(-5.342,148.622,10.176,.014,.931,.524)
    ],[1,6,4,7][j],j===0?1.103:.855,j===0?3:1)
  }
  wisps([[-7.361,164.037,6.129],[-7.642,161.023,6.854],[-8.121,157.255,6.817],
    [-8.708,154.786,7.886],[-8.094,151.468,8.452],[-6.974,148.756,9.389],[-4.913,148.004,10.467]],
    [5,3,6,1,4,0,7],.547,.059,front)
  wisps([[-7.483,162.197,5.39],[-8.108,159.271,6.922],[-9.067,155.779,7.509],
    [-9.821,153.561,8.744],[-10.148,152.564,9.433],[-10.721,151.78,9.886],[-11.636,151.619,10.394]],
    [0,5,1,6,3],.351,.031,front)

}
