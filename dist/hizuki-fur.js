import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,abs,min,lerp,fade,grid,random} from './geometry.js'
import {comb} from './hizuki-hair.js'

// Metres relative to each of the nine plume pivots. The fourth value
// is coat width. Keep the original pivots for the spell choreography.
const contours=[
 [[-.136,-.078,-.292,.078],[-.361,-.087,-.379,.143],[-.49,-.087,-.387,.143],[-.591,-.174,-.395,.117],[-.655,-.292,-.331,.097],[-.611,-.396,-.283,.058],[-.526,-.472,-.218,.024],[-.418,-.491,-.152,.0003]],
 [[-.150,-.041,-.274,.088],[-.317,-.017,-.360,.146],[-.492,-.064,-.434,.167],[-.655,-.143,-.404,.151],[-.79,-.083,-.328,.128],[-.849,.038,-.201,.078],[-.841,.143,-.119,.029],[-.781,.212,-.068,.0002]],
 [[-.148,.011,-.305,.085],[-.302,.169,-.432,.139],[-.472,.173,-.513,.158],[-.656,.191,-.469,.148],[-.752,.268,-.414,.128],[-.786,.399,-.318,.087],[-.748,.503,-.24,.034],[-.647,.553,-.204,.0002]],
 [[-.146,.036,-.319,.087],[-.293,.307,-.455,.134],[-.432,.512,-.548,.157],[-.46,.676,-.506,.149],[-.436,.834,-.398,.126],[-.478,.945,-.275,.074],[-.576,.946,-.195,.038],[-.648,.881,-.156,.0004]],
 [[-.012,.008,-.299,.087],[.019,.332,-.407,.164],[.105,.564,-.577,.164],[.167,.678,-.587,.145],[.211,.809,-.529,.128],[.275,.933,-.428,.082],[.387,.994,-.339,.039],[.476,.978,-.241,.0002]],
 [[.142,-.006,-.284,.081],[.247,.286,-.388,.139],[.359,.519,-.495,.153],[.46,.703,-.538,.144],[.572,.789,-.52,.123],[.708,.793,-.388,.092],[.805,.741,-.278,.047],[.846,.669,-.246,.0003]],
 [[.155,-.026,-.317,.074],[.309,.169,-.448,.133],[.448,.323,-.488,.162],[.572,.457,-.566,.154],[.719,.501,-.571,.138],[.832,.441,-.494,.092],[.886,.341,-.43,.044],[.868,.247,-.356,.0003]],
 [[.128,-.082,-.297,.084],[.260,.010,-.380,.144],[.415,.009,-.488,.162],[.555,.04,-.591,.147],[.667,.106,-.627,.138],[.791,.058,-.54,.094],[.855,-.054,-.459,.047],[.816,-.179,-.374,.0002]],
 [[.137,-.090,-.361,.071],[.228,-.091,-.371,.120],[.364,-.105,-.41,.137],[.437,-.194,-.532,.152],[.556,-.231,-.503,.116],[.604,-.316,-.442,.091],[.614,-.39,-.332,.038],[.546,-.439,-.275,.0003]]
]
function coat(tex){
  const m=new T.MeshStandardMaterial({map:tex.pearl,vertexColors:true,roughness:.718,metalness:0,side:T.DoubleSide})
  m.name='Hizuki · silver fox'
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=vMapUv.x*132.+.441*sin(16.34*vMapUv.y)+1.056*cos(7.612*vMapUv.y);
      float shade=sin(x)*.071+.056*sin(x*1.77)+.082*cos(x*.416);
      diffuseColor.rgb*=1.029+shade*(1.-smoothstep(.639,3.781,fwidth(x)));
      diffuseColor.rgb*=vec3(.954,1.038,1.083);
    `).replace('#include <opaque_fragment>',`
      float furEdge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb,.551)+vec3(.049,.063,.081);
      outgoingLight+=vec3(.174,.153,.191)*furEdge;
      #include <opaque_fragment>`)
  }
  return m
}
const rootColour=[.386,.341,.482],pale=[1.135,1.156,1.265],blush=[1.202,.554,.796]
function tint(t,factor,band){
  const pigment=fade(t,.086,.614),pink=fade(t+.057*band,.734,.995)
  return rootColour.map((a,j)=>lerp(lerp(a,pale[j],pigment),blush[j],pink)*factor)
}
export function scarletPlume(c,joint,i){
  const full=c.full
  const material=c.silverFox??=coat(c.tex),rand=random(i+7142)
  const points=[[0,0,0,.033],...contours[i+4]].map(([x,y,z,w])=>[x*.928,y*.946,z,.878*w,.786*w])
  // Keep the roots seated on the hips when the lifted plumes fan over the skirt.
  const hip=new T.Matrix4().setPosition(joint.position)
  const rig={joints:[joint,joint.parent,joint.parent.parent],inverses:[new T.Matrix4(),hip,hip]}
  const point=V(),next=points[1],axis=V(next[1],-next[0],0).normalize()
  const N=97,rows=comb(points,N,axis,14)
  function layer(j){
    const under=j<0,fly=j>=27,guard=j>=54
    const width=under?1:guard?.0046+.011*rand():fly?.024+.057*rand():.122+.218*rand()
    const angle=2.397*j+.463*i
    const curl=.789+.578*sin(3.527*j)
    const start=.02+.317*rand(),reach=rand()
    const begin=under?0:start,end=under?1:.636+.358*reach
    const lift=(fly?.032:.017)+.038*rand(),bias=.744+.186*rand()
    if(!under&&j%(full?2:fly?4:3))return
    // Closed core, overlapping locks and double-sided guard hairs.
    const around=under?(full?17:11):fly?1:full?4:2
    const count=under?(full?51:35):full?27:18
    const samples=[]
    for(let k=0;k<=count;k++){
      // Place more rings along the hooked ends than at the straight roots.
      const s=k/count,t=s+.193*sin(PI*s)
      const v=lerp(begin,end,t),idx=min(N-1,Math.floor(v*N)),r=min(1,v*N-idx)
      const f=rows[idx],g=rows[idx+1],theta=angle+curl*v+.302*sin(v*6+angle)
      const side=f.side.clone().lerp(g.side,r),tip=f.out.clone().lerp(g.out,r)
      const rim=sin(PI*t)**.715*(.712+.563*t)
      const w=lerp(f.w,g.w,r),h=lerp(f.h,g.h,r)
      const path=under?0:bias+.123*t+.063*sin(9*t+angle)+(guard?.183:fly?.108:.032)
      const out=under?tip:side.clone().multiplyScalar(cos(theta)).addScaledVector(tip,sin(theta))
      const across=under?side:tip.clone().multiplyScalar(cos(theta)).addScaledVector(side,-sin(theta))
      const p=f.p.clone().lerp(g.p,r)
      if(!under){
        p.addScaledVector(side,w*cos(theta)*path).addScaledVector(tip,h*sin(theta)*path)
        p.addScaledVector(out,lift*t**3.21*(1-.711*reach)).addScaledVector(across,.017*sin(4.38*t+angle)*t*t)
        p.addScaledVector(f.dir,(guard?.064:fly?.041:.027)*t**3)
      }
      samples.push({p,across,out,w:under?w:w*width*rim,h:under?h:h*width*rim*.618,v})
    }
    const mesh=grid(around,count,(u,t)=>{
      const a=(u-.5)*tau*(under||fly?1:.591),r=samples[Math.round(t*count)]
      const b=fly?u*2-1:sin(a),d=fly?.412:cos(a),wave=sin(a*9+t*4.891+angle)
      const ridge=under?.951+.003*wave+.007*cos(a*6+angle-t*3):1+.014*wave
      const x=r.w*b*ridge,z=r.h*d*ridge
      point.copy(r.p).addScaledVector(r.across,x).addScaledVector(r.out,z)
      const side=under?.79+.061*wave:guard?1.056:fly?.951+.064*wave:.856+.161*d+.069*wave
      return [point.x,point.y,point.z,u*(under?3.116:fly?.113:.371)+j*.161+.068*sin(6*t+angle),t,
        ...tint(r.v,side,.734*wave+.83*sin(7*a+angle))]
    },under,true)
    const pos=mesh.attributes.position,idx=new Uint8Array(4*pos.count),weights=new Float32Array(idx.length)
    for(let k=0;k<pos.count;k++){
      const bend=0.227+0.773*fade(Math.hypot(pos.getX(k),pos.getY(k),pos.getZ(k)),0.136,0.384)
      // The low outside brush keeps a little of the standing height through her fall.
      const lift=i===4?0.287*fade(-pos.getY(k),.046,.274):0
      idx[k*4+1]=1;idx[k*4+2]=2
      weights[k*4]=bend*(1-lift);weights[k*4+1]=1-bend;weights[k*4+2]=bend*lift
    }
    mesh.setAttribute('skinIndex',new T.BufferAttribute(idx,4))
    mesh.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
    mesh.hizukiRig=rig
    c.add(joint,material,mesh)
  }
  for(let j=-1;j<68;j++)layer(j)
  return points.at(-1)
}
