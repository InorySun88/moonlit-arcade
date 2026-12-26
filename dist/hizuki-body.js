import * as T from './vendor/three.js'
import {comb} from './hizuki-hair.js'
import {V,PI,tau,sin,cos,abs,max,min,exp,fade,lerp,sample,clamp,vertexNormals,grid} from './geometry.js'

const bell=x=>exp(-x*x)
// One vertex at each point of the shoulder opening. The same index belongs
// to the torso and to the upper-arm strip. No sphere over the joint.
export function scarletBody(c,point){
  const full=c.full
  const {breast,arms,neck,add}=c
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.597,side:T.DoubleSide})
  material.name='Hizuki · body'
  material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float h=1.-max(0.,dot(normal,normalize(vViewPosition)));
      outgoingLight=mix(outgoingLight,diffuseColor.rgb,.364)+h*h*vec3(.076,.026,.019);
      outgoingLight*=mix(vec3(1.),vec3(.781,.583,.526),smoothstep(.738,.986,h));
      #include <opaque_fragment>`)
  }
  // The hand controller turns the elbow plane to aim the fan. Skin follows
  // the two original segments, without transferring that twist to the neck.
  const joints=[breast,neck],bindArms=[]
  for(const {arm,elbow,palm,s} of arms){
    const follow=(part,target,name)=>{
      const j=c.joint(part,...target.position.toArray());j.name=name+' '+s;return j
    }
    const upper=follow(breast,arm,'deltoid'),bend=follow(upper,elbow,'cubital fold')
    const lower=follow(upper,elbow,'forearm'),wrist=follow(lower,palm,'carpal fold')
    const twists=[1,2,3].map(k=>{const j=c.joint(lower);j.name='Radius '+k+' '+s;return j})
    const item=arms.find(a=>a.arm===arm)
    item.hand=s<0?palm:c.joint(palm)
    if(s>0)item.hand.name='Fitted wrist 1'
    joints.push(upper,bend,lower,...twists,wrist,item.hand)
    const u=elbow.position.clone().normalize(),v=palm.position.clone().normalize()
    const q=new T.Quaternion(),inverse=new T.Quaternion(),p=new T.Vector3()
    const swing=new T.Quaternion(),roll=new T.Quaternion(),neutral=s*1.935
    item.sleeveBones=[upper,bend,lower]
    const armEnd=V(),wristEnd=V(),support=V(),fold=V(),gap=V()
    bindArms.push(low=>{
      q.multiplyQuaternions(arm.quaternion,elbow.quaternion)
      armEnd.copy(elbow.position).applyQuaternion(arm.quaternion)
      wristEnd.copy(palm.position).applyQuaternion(q).add(armEnd)
      // The free hand passes the rising knee when she lands. Offset
      // the soft mesh in the torso frame, leaving the game targets intact.
      if(s>0){
        const {knee,hip}=c.legs[1]
        swing.copy(q).multiply(palm.quaternion)
        gap.set(0,-.074,0).applyQuaternion(swing).add(wristEnd).add(arm.position)
          .applyQuaternion(breast.quaternion).add(breast.position)
          .sub(hip.position).sub(p.copy(knee.position).applyQuaternion(hip.quaternion))
        const clearance=.149*fade(gap.length(),.295,.152)
        p.set(clearance,.168*clearance,.144*clearance).applyQuaternion(inverse.copy(breast.quaternion).invert())
        wristEnd.add(p);armEnd.addScaledVector(p,.53)
        item.hand.position.copy(p).applyQuaternion(inverse.copy(swing).invert())
      }
      // A crossing stroke can put the controller inside the bodice. Only
      // the skin and cloth take the longer route around the front of it.
      const side=s*(arm.position.x+armEnd.x)
      const cross=fade(side,.281,.108)*fade(armEnd.z,.051,.148)
      const high=fade(armEnd.y,-.226,-.026)
      const sink=fade(-armEnd.y,.216,.287)*fade(side,.266,.17)
      item.cross=cross
      item.gather=fade(side,.335,.221)*(.179-.097*cross)+.026*sink
      support.set(s*lerp(.134,.057,high),lerp(-.133,.071,high),.279).normalize().multiplyScalar(elbow.position.length())
      armEnd.lerp(support,cross)
      armEnd.lerp(support.set(s*.137,-.256,.104),sink).setLength(elbow.position.length())
      const tuck=s<0?fade(low,.492,.681):fade(low,.117,.294)
      p.set(0,s<0?.068:0,s<0?.091:.081+.059*fade(low,.54,.713)).applyQuaternion(inverse.copy(breast.quaternion).invert())
      armEnd.addScaledVector(p,tuck)
      upper.quaternion.setFromUnitVectors(u,p.copy(armEnd).normalize())
      inverse.copy(upper.quaternion).invert()
      const span=fold.subVectors(wristEnd,armEnd).length()
      fold.normalize()
      // Shoulder and wrist stay seated. Distribute the extra silk either
      // side of the fold instead of stretching the bracelets or fingers.
      lower.position.copy(wristEnd).addScaledVector(fold,-palm.position.length()).applyQuaternion(inverse)
      bend.position.copy(armEnd).addScaledVector(fold,(span-palm.position.length())*.47).applyQuaternion(inverse)
      lower.quaternion.setFromUnitVectors(v,fold.applyQuaternion(inverse))
      bend.quaternion.identity().slerp(lower.quaternion,.5)
      q.premultiply(inverse).premultiply(inverse.copy(lower.quaternion).invert()).multiply(palm.quaternion)
      // The palm goes past a half-turn when the fan reverses direction.
      // Split flexion from pronation. Measure roll about the neutral grip
      // on each side, so a change of quaternion sign cannot flip the wrist.
      swing.setFromUnitVectors(v,p.copy(v).applyQuaternion(q))
      const phase=2*Math.atan2(q.y,q.w)-neutral
      const angle=neutral+Math.atan2(sin(phase),cos(phase))
      for(let i=0;i<3;i++)twists[i].quaternion.setFromAxisAngle(v,-angle*(i+1)*.25)
      wrist.quaternion.identity().slerp(swing,.5).multiply(roll.setFromAxisAngle(v,-angle))
    })
  }
  c.bindArms=low=>{for(const fit of bindArms)fit(low);for(const item of arms)item.fitSleeve?.(low)}
  const inverses=joints.map(o=>{
    const local=new T.Matrix4()
    for(;o!==breast;o=o.parent){
      o.updateMatrix()
      local.premultiply(o.matrix)
    }
    return local.invert()
  })
  const pos=[],col=[],ids=[],weights=[],faces=[]
  function vertex(x,y,z,j=0,k=0,f=0,l=0,w=0){
    const i=pos.length/3,q=abs(x),fr=fade(z,-.02,.034)
    const hollow=bell((q-.051)/.048)*bell((y-.434-.014*q)/.012)
    const collar=bell((y-.421-.135*q)/.009)*bell((q-.061)/.063)
    const axilla=bell((q-.117)/.037)*bell((y-.363)/.041)
    const cuff=bell((y-.293)/.013)*fade(q,.11,.149)
    const throat=fade(y,.48,.542)
    const neckline=fr*bell((q-.013)/.031)*bell((y-.348)/.05)
    const shade=throat*.52+axilla*.384+hollow*fr*.152+.241*cuff+.194*neckline
    const hot=bell((y-.126)/.044)+.4*bell((y+.179)/.043)+.3*bell((x-.154)/.048)*bell((y-.407)/.06)
    const light=fr*collar*.126+.061*bell((q-.162)/.024)*bell((y-.43)/.03)
    pos.push(x,y,z)
    col.push(.948-.341*shade+light,.581-.385*shade+light-.066*hot,.511-.327*shade+light-.057*hot)
    ids.push(j,k,0,0);weights.push(1-f,f,0,0)
    return i
  }
  function connect(a,b,flip=false){
    for(let i=0;i<a.length-1;i++){
      const x=a[i],y=a[i+1],p=b[i],q=b[i+1]
      if(flip)faces.push(x,p,y,p,q,y)
      else faces.push(x,y,p,p,y,q)
    }
  }
  const M=full?22:14,K=full?48:30,N=full?12:8,U=full?19:13
  const pits=[[],[]],last=[]
  for(let i=-N;i<=M+U;i++){
    const t=clamp(i/M),e=PI*t,opening=i>0&&i<M
    const y=i<0?lerp(.222,.338,1+i/N):i>M?lerp(.447,.551,(i-M)/U):.3925-.0545*cos(e)
    const span=PI*.5-.721*sin(e)
    const rows=[[],[]]
    for(let k=0;k<2;k++){
      for(let j=0;j<=K;j++){
        const a=k*PI+span*(2*j/K-1)
        if(k===1&&!opening&&(j===0||j===K)){rows[1].push(rows[0][K-j]);continue}
        const [x,h,z]=point(a,y),q=abs(x)
        const f=fade(cos(a),.19,.708)
        const clavicle=.00267*bell((h-.418-q*.138)/.0081)*bell((q-.062)/.057)
        const hollow=.00213*bell((h-.435)/.009)*bell((q-.06)/.033)
        const v=z+f*(clavicle-hollow+.00152*bell((q-.021)/.009)*bell((h-.47)/.028))
        const rise=.0039*bell((h-.439)/.017)*fade(q,.088,.14)
        rows[k].push(vertex(x,h+rise,v,0,1,.636*fade(y,.497,.554)))
      }
      if(last[k])connect(last[k],rows[k])
      last[k]=rows[k]
    }
    if(i>=0&&i<=M){
      pits[0][M-i]=rows[0][0];pits[0][M+i]=rows[1][K]
      pits[1][M-i]=rows[0][K];pits[1][M+i]=rows[1][0]
    }
  }
  // Outer and inner contours, heights at the top, front and underarm,
  // the front/back depth. A curved underarm keeps its volume when raised.
  const shoulder=[
    [.144,.445,.126,.396,.122,.344,.068,.054],
    [.165,.439,.137,.391,.12,.34,.066,.056],
    [.183,.424,.145,.379,.115,.332,.062,.054],
    [.192,.404,.148,.367,.111,.327,.055,.053],
    [.195,.372,.149,.349,.107,.32,.052,.052],
    [.195,.335,.149,.326,.105,.311,.05,.049],
    [.194,.303,.151,.301,.108,.298,.047,.048]
  ]
  const limb=[
    [0,.151,.301,.043,.047,.004],[.069,.155,.267,.042,.046,.004],
    [.16,.159,.214,.038,.043,.005],[.27,.164,.158,.032,.036,.005],
    [.323,.165,.132,.033,.035,.002],[.363,.167,.111,.032,.034,.001],
    [.392,.167,.095,.032,.036,.002],[.451,.167,.061,.036,.038,.005],
    [.533,.167,.017,.032,.035,.006],[.656,.167,-.048,.026,.03,.004],
    [.742,.167,-.092,.022,.025,.003],[.79,.167,-.118,.022,.024,.004],
    [.811,.167,-.13,.022,.024,.004],[.838,.167,-.144,.019,.027,.004],
    [.879,.167,-.165,.018,.034,.004],[.921,.167,-.184,.016,.032,.006],
    [.95,.167,-.198,.012,.027,.01],[.979,.167,-.205,.007,.02,.011],
    [1,.167,-.209,.001,.002,.009]
  ]
  for(let k=0;k<2;k++){
    const s=arms[k].s,arm=2+8*k
    let row=pits[k]
    const L=full?16:10
    const stations=Array.from({length:M*2},(_,j)=>{
      const start=pos.slice(row[j]*3,row[j]*3+3),t=j*PI/M,u=cos(t),v=sin(t)
      const outline=shoulder.map(([a,b,m,y,c,d,f,z],l)=>{
        const round=(middle,top,under)=>middle+.5*(top-under)*u+(.5*(top+under)-middle)*u*u
        const x=round(m,a,c),h=round(y,b,d)-.0033*bell((u+.593)/.314)*bell(l/1.449)
        const pad=.147*fade(u,0,-.74)*fade(l,3.75,0)
        return [(l+1)/shoulder.length,x*s,h,.004+(v>0?f*(1+pad):z)*v]
      })
      // The front of the shoulder runs into the pectoral fold. Carry
      // its tangent across the two innermost rows of the deltoid.
      const smooth=fade(abs(v),.241,.873)*(v>0?.729:.774)
      for(let i=0;i<2;i++){
        const f=(i+1)/3
        for(let q=0;q<3;q++)outline[i][q+1]=lerp(outline[i][q+1],lerp(start[q],outline[2][q+1],f),smooth)
      }
      return [[0,...start],...outline]
    })
    for(let i=1;i<=L;i++){
      const u=i/L,line=[]
      for(let j=0;j<2*M;j++){
        const [x,y,z]=sample(stations[j],u)
        const weight=fade(u,.021,.986)
        line.push(vertex(x,y,z,0,arm,weight))
      }
      line.push(line[0])
      connect(row,line,s<0);row=line
    }
    const A=full?49:32
    for(let i=1;i<=A;i++){
      const t=i/A
      const [x,y,w,d,z]=sample(limb,t),line=[]
      for(let j=0;j<2*M;j++){
        const a=j*PI/M,q=cos(a),v=sin(a)
        const inside=.00358*bell((y-.111)/.014)*fade(v,.12,1)
        const h=y+.0056*bell((y-.111)/.033)*v
        const fist=s<0?fade(t,.854,.938):0
        const palm=fade(t,.835,.926)
        const tendon=fade(q,.51,.974)*bell((t-.897)/.057)*(.00105*cos(v*14.38)-.00074)
        const point=[s*(x+w*q+.0048*fist*fade(q,.31,-.68)+tendon),h,z+d*v*(1+.108*palm)-inside]
        if(t<.361)line.push(vertex(...point,arm,arm+1,fade(t,.273,.36)))
        else if(t<.466)line.push(vertex(...point,arm+1,arm+2,fade(t,.36,.466)))
        else if(t<.811){
          const f=4*(t-.466)/.345,segment=min(3,Math.floor(f))
          line.push(vertex(...point,arm+2+segment,arm+3+segment,f-segment))
        }else line.push(vertex(...point,arm+6,arm+7,fade(t,.811,.863)))
      }
      line.push(line[0]);connect(row,line,s<0);row=line
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(ids,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setIndex(faces);vertexNormals(g);g.hizukiRig={joints,inverses}
  add(breast,material,g)
  c.dermis=material
}

// The detached sleeve follows three existing arm frames down to the bangle.
// The free lower edge uses the original drape pivot. Its four attachment
// frames are children of the breakable plate so the whole piece can fall.
export function scarletSleeve(c,item,tie,cloth){
  const full=c.full
  const {s,sleeveBones}=item,{joint,add,metal,silk,crimson,lining}=c
  const hinge=cloth.parent
  const anchors=sleeveBones.map((src,i)=>{
    const a=joint(hinge,...cloth.position.toArray())
    a.name=['Sleeve seam ','Sleeve fold ','Sleeve cuff '][i]+s
    a.position.x+=s*(i?.013:-.014);a.position.y+=i?-.162:.131
    a.updateMatrix();return a
  })
  const transform=new T.Matrix4()
  const free=joint(hinge,...cloth.position.toArray())
  free.name='Sleeve silk '+s
  const offset=new T.Matrix3()
  const toBelt=new T.Matrix4(),corner=V()
  const ends=[V(.018*s,-.38,-.21),V(.119*s,-.482,-.147),V(.225*s,-.568,-.154),V(.366*s,-.637,-.071)]
  const rig={joints:[free,...anchors],inverses:[new T.Matrix4(),...anchors.map(a=>new T.Matrix4().makeTranslation(
    cloth.position.x-a.position.x,cloth.position.y-a.position.y,cloth.position.z-a.position.z))]}
  item.fitSleeve=low=>{
    if(hinge.parent!==tie)return
    hinge.updateWorldMatrix(true,false)
    transform.copy(hinge.matrixWorld).invert()
    offset.setFromMatrix4(free.matrix.multiplyMatrices(transform,c.breast.matrixWorld))
    free.position.set(s*item.gather,0,.242*item.cross).applyMatrix3(offset).add(cloth.position)
    // Keep the outer folds on the outside of the raised hip. Sample the
    // inner edge, mid-pleat and the lowest corner in the belt frame.
    c.waist.updateWorldMatrix(true,false)
    free.updateMatrix()
    toBelt.copy(c.waist.matrixWorld).invert().multiply(hinge.matrixWorld).multiply(free.matrix)
    let spread=0
    for(const tip of ends){
      corner.copy(tip).applyMatrix4(toBelt)
      const height=fade(corner.y,.079,-.067)
      const radius=.354+.19*fade(corner.y,-.067,-.329)
      spread=max(spread,(radius-s*corner.x)*height*fade(corner.z,.372,.167))
    }
    const tuck=fade(low,.318,.57)
    const wrist=item.palm
    wrist.updateWorldMatrix(true,false)
    corner.setFromMatrixPosition(wrist.matrixWorld).applyMatrix4(toBelt.copy(c.waist.matrixWorld).invert())
    const reach=s<0?fade(corner.x,-.36,.16)*(1-tuck):0
    toBelt.multiply(hinge.matrixWorld)
    corner.set(s*(spread+.032*tuck)+.292*fade(reach,.556,1),s<0?.152*tuck:0,.352*fade(reach,0,.608)+(s<0?.089:.124)*tuck)
      .applyMatrix3(offset.setFromMatrix4(toBelt).invert())
    free.position.add(corner)
    for(let i=0;i<anchors.length;i++){
      const a=anchors[i],src=sleeveBones[i]
      src.updateWorldMatrix(true,false)
      a.matrix.multiplyMatrices(transform,src.matrixWorld)
      a.matrixAutoUpdate=false;a.matrixWorldNeedsUpdate=true
    }
  }
  function woven(mat,n,m,fn,loop=false,flip=false){
    const count=(n+1)*(m+1),ids=new Uint8Array(count*4),weights=new Float32Array(count*4)
    let i=0
    const g=grid(n,m,(u,v)=>{
      const [x,y,z,a,b,t,f]=fn(u,v)
      const prev=t<.437?1:2
      const bend=prev===1?fade(t,.298,.437):fade(t,.437,.588)
      ids[i]=prev;ids[i+1]=prev+1
      weights[i]=(1-f)*(1-bend);weights[i+1]=(1-f)*bend;weights[i+2]=f
      i+=4
      return [x,y,z,a,b]
    },loop,flip)
    g.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
    g.hizukiRig=rig
    add(cloth,mat,g)
  }
  const length=.362
  function sleeve(u,t,lift=0){
    const angle=u*tau
    const folds=.0079*sin(9*angle-4*t+.692*sin(6*t))+.0047*sin(15*angle-6.67*t+.46*cos(4.1*t))
    const cuff=fade(t,.846,1),puff=sin(PI*t)**.637
    const r=.048+.021*puff+.005*bell((t-.797)/.144)-.02*cuff
      +folds*(.26+.73*fade(t,.004,.067))*(1-.894*cuff)+lift
    return [s*(.013*fade(t,0,.45)+r*sin(angle)),.004-length*t+.0084*cos(7*angle+4*t)*puff,
      (r*.877+.009)*cos(angle)-.0034*t,.27+1.417*u,.941-.619*t,t,0]
  }
  woven(silk,full?54:34,full?36:22,sleeve,true,s>0)
  for(const [t,r,mat] of [[.003,.019,crimson],[.018,.01,metal],[.937,.043,lining],[.933,.011,metal],[.98,.012,metal]]){
    woven(mat,full?54:34,2,(u,v)=>sleeve(u,t+r*v,.0019+.0009*sin(v*PI)),true,s>0)
  }
  for(const f of [-1,1]){
    const drape=(u,v,lift=0)=>{
      const x=Math.sin(u*PI),y=Math.sin(v*PI)
      const [px,py,pz]=sleeve(f>0?.17+.083*x:.33-.084*x,u)
      const fold=.017*sin(8.87*PI*u+1.857*v)+.0067*sin(16.3*PI*u+.347*v)
      const w=.0016+(.018+.028*x)*y+.021*sin(PI*v)**.56
      const endX=.021+.228*u+.039*sin(u*7.271)+.029*cos(14.931*u)
      const endY=-.342-.298*u-.063*x-.026*cos(u*8.911)+.017*sin(19.19*u)
      const x0=lerp(px,s*endX,v)+s*y*(-.008+.038*sin(4.4*u+3.1*v))+s*fold*v
      const y0=lerp(py,endY,v)-(.016+.039*x)*y+.447*fold
      const z0=lerp(pz,-.106-.114*(1-u)+.052*sin(u*8.12),v)+f*(w*fade(v,0,.29)+lift)+1.68*fold*fade(v,0,.27)
      return [x0,y0,z0,.043+.731*u,.717-v*.662,u,fade(v,.014,.851)]
    }
    woven(silk,full?34:24,full?16:11,drape,false,s*f<0)
    for(const [a,w,mat] of [[.932,.012,crimson],[.949,.008,metal],[.973,.024,crimson],[.994,.006,metal]]){
      woven(mat,full?34:24,1,(u,v)=>drape(u,a+w*v,.0017+.0009*sin(PI*v)),false,s*f<0)
    }
    for(const a of [0,1]){
      woven(crimson,2,full?16:11,(u,v)=>drape(a?.978+.022*u:u*.022,v,.0019),false,s*f<0)
      woven(metal,1,full?16:11,(u,v)=>drape(a?.99+.007*u:u*.007,v,.0029),false,s*f<0)
    }
  }
}

// Millimetres, wrist-local. The directions of the rounded pads, nail beds
// and nail tips all come from the centre line of the same phalanx.
export function scarletHand(c,{hand:palm,s}){
  const full=c.full
  const {add,dermis,black}=c,{bead,wire,enamel,gold}=c.hizukiGold
  const dye=new T.Color(0xb40020).toArray(),ruby=new T.Color(0xf52235).toArray()
  function finger(line,guide,thumb=false){
    const n=full?32:16,m=full?13:8,rows=comb(line,n,guide)
    const v0=thumb?.771:s<0?.776:.777
    const vertex=V()
    const form=(f,w,h)=>{
      const p=vertex.copy(f.p).addScaledVector(f.side,w).addScaledVector(f.out,h)
      return [p.x*.001,p.y*.001,p.z*.001]
    }
    add(palm,dermis,grid(m,n,(u,v)=>{
      const f=rows[Math.round(v*n)],a=tau*(u-.5),x=sin(a),y=cos(a)
      const stop=fade(v,.667,.911)
      const pad=bell((v-.843)/.104)*max(0,-y)
      const w=f.w*x*(1+.074*y*y)
      const h=f.h*y*(1+.064*x*x-.137*stop*fade(y,.541,1))-.436*pad
      const folds=bell((v-.403)/.019)+.746*bell((v-.708)/.016)
      const heat=folds*(.154+.078*max(-y,0))+.161*stop+.074*pad+.131*fade(v,.216,.038)+.099*bell((v-.437)/.114)
      const glow=1-.121*x*x+.013*fade(y,.521,1)
      return [...form(f,w,h),u,v,(.969-.15*heat)*glow,(.593-.573*heat)*glow,(.527-.468*heat)*glow]
    },true,true))
    const base=rows[Math.round(n*v0)],tip=rows[n],peak=base.w*.826
    const length=base.p.distanceTo(tip.p),extra=thumb?2.66:s<0?3.21:4.02
    const nail=(u,t)=>{
      const a=2*u-1,x=a*a
      const w=peak*(.806+.197*sin(PI*t)-.789*t**3.362)
      const along=t*(length+extra)+x*(1.64-2.802*t)
      const at=min(.914,lerp(v0,1,along/length)),step=at*n,k=Math.floor(step),ratio=step-k
      const f=rows[k],g=rows[k+1],out=f.out.clone().lerp(g.out,ratio),side=f.side.clone().lerp(g.side,ratio)
      const p=f.p.clone().lerp(g.p,ratio)
      const turns=s<0&&!thumb?.276:0
      const h=lerp(f.h,g.h,ratio)*(1.026-.294*x)+.426*sin(PI*t)-.088
      p.addScaledVector(f.dir,along-(at-v0)/(1-v0)*length)
      p.addScaledVector(side,w*a*cos(turns)+h*sin(turns)).addScaledVector(out,h*cos(turns)-w*a*sin(turns))
      const rim=fade(x,.568,1)*.152+fade(t,.738,.997)*.4
      const glint=bell((a+.362)/.142)*bell((t-.398)/.257)
      const color=dye.map((q,j)=>lerp(q,ruby[j],clamp(.213+.617*t+rim))+glint*[.637,.384,.313][j])
      return [p.x*.001,p.y*.001,p.z*.001,u,t,...color]
    }
    add(palm,enamel,grid(full?8:5,full?10:6,nail,false,true))
  }
  for(let i=0;i<4;i++){
    const z=[-23.1,-8.43,6.78,21.78][i],width=[6.31,7.11,7.34,6.92][i]
    if(s<0){
      // The index sits a little higher than the curled middle and ring fingers.
      const l=[-.852,.121,.63,.181][i],k=[-3.54,.14,1.34,.67][i]
      const dz=(i-1.5)*1.013
      const line=[[-5,-51.77+k,z,8,7.2],[-5.17,-67.14-k,z,width*1.139,7.61],
        [-1.324,-80.876-k,z+dz*.51,width*1.051,7.273],[6.011,-87.57-k,z+dz*.991,width*1.024,7.018],
        [17.814+l,-88.28-k,z+dz*.836,width*.944,6.783],[27.481+l*2.147,-84.769-k,z+dz*.636,width*.966,6.351],
        [32.522+l*3.91,-78.733-k,z+dz*.387,width*.978,6.099],[35.681+l*3.477,-71.786-k,z+dz*.196,width*.865,5.568],
        [37.912+l*3.542,-67.247-k,z+.287,width*.581,3.649],[38.162+l*3.461,-65.168-k,z+.518,.169,.163]]
      finger(line,V(0,0,1))
    }else{
      const reach=[54.47,69.41,76.93,71.04][i],spread=[-11.391,-5.169,1.805,13.799][i]
      const rise=[22.98,16.93,13.37,21.1][i],height=[64.443,67.72,68.764,68.329][i]
      const line=[[4.681,-51.65,z*.863,9.314,9.101],[4.886,-height,z,width*1.173,7.843]]
      for(const [t,k,r,d] of [[.204,.108,.969,.981],[.401,.235,1.021,.984],[.509,.342,.914,.919],
        [.689,.581,.926,.892],[.783,.708,.844,.806],[.899,.894,.792,.764],[.961,.971,.607,.576],[1,1,.026,.033]]){
        line.push([4.473-rise*k,-height-reach*(t-.092*k*k),z+spread*t**1.245,width*r,width*d])
      }
      finger(line,V(0,0,-1))
    }
  }
  const thumb=s<0?[[3,-17,4,11,13],[9,-34,16,12.42,12.37],[16.43,-45.48,23.56,10.43,10.09],
    [21.86,-54.63,30.66,8.523,8.819],[24.689,-62.47,34.22,7.718,7.461],
    [27.513,-70.813,34.68,6.461,6.382],[27.633,-77.31,33.22,4.484,4.239],[27.218,-79.356,32.634,.094,.086]]:
    [[-3.68,-18.3,4.1,11.688,12.403],[-7.472,-33.939,18.623,12.876,13.796],[-11.298,-45.18,30.271,10.613,10.374],
    [-13.374,-55.81,40.28,8.327,8.832],[-13.72,-66.637,47.491,8.342,7.926],
    [-14.721,-76.627,52.19,7.388,6.934],[-13.591,-83.904,54.831,5.264,4.907],[-13.17,-86.34,55.616,.154,.091]]
  finger(thumb,V(1,0,0),true)
  if(s<0){
    // A lacquer core through the fist. The original animation still pivots
    // at exactly (11,-65,3) mm relative to the wrist.
    const grip=t=>[.0172,-.0681,-.0328+.0671*t]
    c.trail(palm,black,grip,.01177,7)
    for(const t of [.012,.984]){
      bead(palm,...grip(t),.01219,[.972,.481,.107],.01176,.00212,22)
      bead(palm,.0172,-.0681,grip(t)[2]+(t>.5?.002:-.002),.00651,dye,.00674,.00238,16,enamel)
    }
  }
  // An oval bangle follows the palm line even when her wrist turns.
  const hoop=t=>[.0206*sin(t*tau),-.009+.0017*cos(2*tau*t),.0011+.0278*cos(t*tau)]
  wire(palm,hoop,.00164,[1,.623,.223],67)
  for(let i=0;i<23;i++)bead(palm,...hoop(i/23),i%3===0?.00231:.00177,[1,.713,.286],.00224,.00189,9)
  bead(palm,.0222*s,-.0093,.0021,.00262,dye,.00414,.00477,16,enamel)
}
