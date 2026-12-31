import * as T from './vendor/three.js'
import {PI,tau,sin,cos,join,tube,rings,grid,V} from './geometry.js'

const sides=[-1,1],half=PI/2
const gold=0xf7bb60,bronze=0xa46a42,iron=0x393440,silver=0xc9d7ea,slate=0x686981
const oak=0x854533,ebony=0x412224,red=0x9e1931,blue=0x1e3555,frost=0x6ec6d9,wax=0xffdfa3
const amber=new T.Color(5.9,2.23,.51),ice=new T.Color(.54,1.28,2.28),ruby=new T.Color(3.2,.09,.14)

// geometry.translate() and its siblings walk every vertex through a Vector3 and six
// accessor calls, and building the wall does that for its whole furniture. Run the same
// arithmetic on plain Float32 triples directly: equal bits, for every caller in the game.
const plain=a=>a.array instanceof Float32Array&&a.itemSize===3&&!a.normalized&&
  (a.constructor===T.BufferAttribute||a.constructor===T.Float32BufferAttribute)
const attribute=T.BufferAttribute.prototype,{applyMatrix4,applyNormalMatrix}=attribute
const {setFromBufferAttribute}=T.Box3.prototype
attribute.applyMatrix4=function(matrix){
  if(!plain(this))return applyMatrix4.call(this,matrix)
  const p=this.array,[a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,q]=matrix.elements,end=this.count*3
  for(let v=0;v<end;v+=3){
    const x=p[v],y=p[v+1],z=p[v+2],w=1/(d*x+h*y+l*z+q)
    p[v]=(a*x+e*y+i*z+m)*w
    p[v+1]=(b*x+f*y+j*z+n)*w
    p[v+2]=(c*x+g*y+k*z+o)*w
  }
  return this
}
attribute.applyNormalMatrix=function(matrix){
  if(!plain(this))return applyNormalMatrix.call(this,matrix)
  const p=this.array,[a,b,c,d,e,f,g,h,i]=matrix.elements,end=this.count*3
  for(let v=0;v<end;v+=3){
    const x=p[v],y=p[v+1],z=p[v+2]
    const s=a*x+d*y+g*z,t=b*x+e*y+h*z,u=c*x+f*y+i*z,l=1/(Math.sqrt(s*s+t*t+u*u)||1)
    p[v]=s*l
    p[v+1]=t*l
    p[v+2]=u*l
  }
  return this
}
T.Box3.prototype.setFromBufferAttribute=function(a){
  if(!plain(a))return setFromBufferAttribute.call(this,a)
  const p=a.array,{min:{x:x0,y:y0,z:z0},max:{x:x1,y:y1,z:z1}}=this.makeEmpty(),end=a.count*3
  let l=x0,b=y0,n=z0,r=x1,t=y1,f=z1
  for(let v=0;v<end;v+=3){
    const x=p[v],y=p[v+1],z=p[v+2]
    l=Math.min(l,x);b=Math.min(b,y);n=Math.min(n,z)
    r=Math.max(r,x);t=Math.max(t,y);f=Math.max(f,z)
  }
  this.min.set(l,b,n);this.max.set(r,t,f)
  return this
}

// Same result, bit for bit, as geometry.scale().applyQuaternion().translate(),
// in one pass over the plain Float32 buffers. Each of those calls stores its
// result in 32 bits and renormalizes the normals, hence the rounding between steps.
// Terms that multiply or add zero are kept: they decide between 0 and -0.
const turn=new T.Matrix4(),shrink=new T.Matrix4(),quat=new T.Quaternion(),euler=new T.Euler()
const shrinkN=new T.Matrix3(),turnN=new T.Matrix3(),f32=Math.fround
export function bake(g,x,y,z,w,h,d,rx,ry,rz){
  if(g.attributes.tangent){
    quat.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
    return g.scale(w,h,d).applyQuaternion(quat).translate(x,y,z)
  }
  bakeArrays(g.attributes.position.array,g.attributes.normal.array,x,y,z,w,h,d,rx,ry,rz)
  g.boundingBox=g.boundingSphere=null
  return g
}
function bakeArrays(p,n,x,y,z,w,h,d,rx,ry,rz){
  quat.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
  const r=turn.makeRotationFromQuaternion(quat).elements
  const s=shrinkN.getNormalMatrix(shrink.makeScale(w,h,d)).elements,t=turnN.getNormalMatrix(turn).elements
  for(let i=0;i<p.length;i+=3){
    let e=p[i],m=p[i+1],o=p[i+2]
    let a=f32(w*e+0*m+0*o+0),b=f32(0*e+h*m+0*o+0),c=f32(0*e+0*m+d*o+0)
    e=f32(r[0]*a+r[4]*b+r[8]*c+0)
    m=f32(r[1]*a+r[5]*b+r[9]*c+0)
    o=f32(r[2]*a+r[6]*b+r[10]*c+0)
    p[i]=e+0*m+0*o+x
    p[i+1]=0*e+m+0*o+y
    p[i+2]=0*e+0*m+o+z
    e=n[i];m=n[i+1];o=n[i+2]
    a=s[0]*e+s[3]*m+s[6]*o;b=s[1]*e+s[4]*m+s[7]*o;c=s[2]*e+s[5]*m+s[8]*o
    let l=1/(Math.sqrt(a*a+b*b+c*c)||1)
    a=f32(a*l);b=f32(b*l);c=f32(c*l)
    e=t[0]*a+t[3]*b+t[6]*c;m=t[1]*a+t[4]*b+t[7]*c;o=t[2]*a+t[5]*b+t[8]*c
    l=1/(Math.sqrt(e*e+m*m+o*o)||1)
    e=f32(e*l);m=f32(m*l);o=f32(o*l)
    // Moving a shape still sends its normals through an identity matrix.
    a=e+0*m+0*o;b=0*e+m+0*o;c=0*e+0*m+o
    l=1/(Math.sqrt(a*a+b*b+c*c)||1)
    n[i]=a*l
    n[i+1]=b*l
    n[i+2]=c*l
  }
}

// JOINERY has no image map. Its one-component UV is the finish selector.
function paintFinish(u,colors,color){
  const tint=new T.Color(color)
  u.fill(color===oak||color===ebony?-1:
    [iron,gold,bronze,silver].includes(color)?1:color===red||color===blue?.4:0)
  for(let i=0;i<colors.length;i+=3){
    colors[i]=tint.r;colors[i+1]=tint.g;colors[i+2]=tint.b
  }
}
function bakePart(a,enamel,color,x,y,z,w,h,d,rx,ry,rz){
  bake(a,x,y,z,w,h,d,rx,ry,rz)
  if(enamel){
    const n=a.attributes.position.count,u=a.attributes.uv.array.subarray(0,n),colors=new Float32Array(3*n)
    paintFinish(u,colors,color)
    a.setAttribute('uv',new T.BufferAttribute(u,1))
    a.setAttribute('color',new T.BufferAttribute(colors,3))
  }
  return a
}

// The Avenue's enamel parts reference immutable kit shapes until this one model is joined.
// Keep any unusual layout or clone/copy hook on the original path.
function canPack(g){
  const {position:p,normal:n,uv}=g.attributes,i=g.index,keys=Object.keys(g.attributes)
  const stock=a=>a.clone===a.constructor.prototype.clone&&a.copy===a.constructor.prototype.copy
  return T[g.type]===g.constructor&&g.clone===T.BufferGeometry.prototype.clone&&g.copy===g.constructor.prototype.copy&&
    !g.morphTargetsRelative&&!Object.keys(g.morphAttributes).length&&keys.length===3&&keys[0]==='position'&&
    p&&n&&uv&&plain(p)&&plain(n)&&stock(p)&&stock(n)&&stock(uv)&&
    (uv.constructor===T.BufferAttribute||uv.constructor===T.Float32BufferAttribute)&&
    uv.array.constructor===Float32Array&&uv.itemSize===2&&!uv.normalized&&
    p.count===n.count&&p.count===uv.count&&p.count*3===p.array.length&&n.count*3===n.array.length&&uv.count*2===uv.array.length&&
    (!i||(stock(i)&&(i.constructor===T.BufferAttribute||i.constructor===T.Uint16BufferAttribute||i.constructor===T.Uint32BufferAttribute)&&
      (i.array.constructor===Uint16Array||i.array.constructor===Uint32Array)&&i.itemSize===1&&!i.normalized&&i.count===i.array.length))
}
const partRecipe=Symbol()
function joinParts(bits){
  if(!bits.some(b=>b[partRecipe]))return join(bits)
  // join returns a singleton unchanged, including groups, draw range and attribute subclasses.
  if(bits.length===1||!bits.every(b=>b[partRecipe]))return join(bits.map(b=>b[partRecipe]
    ?bakePart(new T.BufferGeometry().copy(b.source),true,b.color,...b.pose):b))
  // Reuse join's position packing and exact index selection (including unused trailing vertices).
  const g=join(bits.map(({source:{index,attributes:{position}}})=>({index,attributes:{position}})))
  const p=g.attributes.position.array,n=new Float32Array(p.length),u=new Float32Array(p.length/3),c=new Float32Array(p.length)
  let start=0
  for(const {source,color,pose} of bits){
    const end=start+source.attributes.position.count
    const norm=n.subarray(3*start,3*end)
    norm.set(source.attributes.normal.array)
    bakeArrays(p.subarray(3*start,3*end),norm,...pose)
    paintFinish(u.subarray(start,end),c.subarray(3*start,3*end),color)
    start=end
  }
  // Match the first shape's attribute order; a generated grid can put UV before normal.
  for(const key of Object.keys(bits[0].source.attributes)){
    if(key==='normal')g.setAttribute(key,new T.BufferAttribute(n,3))
    if(key==='uv')g.setAttribute(key,new T.BufferAttribute(u,1))
  }
  g.setAttribute('color',new T.BufferAttribute(c,3))
  return g
}

// Bake the joinery once per design. Rivets and carved edges share the instanced
// draw of the whole object, including where the same room repeats a fitting.
export function wallFittings({proxies,kit:k,m,cube,drum,cap,plane,disc,packJoinery=false},reuseNear=false){
  const cache=new Map()
  const hoop=new T.TorusGeometry(1,.052,5,24),link=new T.TorusGeometry(1,.148,4,10)
  const sphere=new T.SphereGeometry(1,12,8),gem=new T.OctahedronGeometry(1)
  // These profiles double back along the inner surface of the mouth.
  const lathe=rows=>new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),14)
  const bowl=lathe([[0,.17],[.04,.26],[.28,.84],[.56,1],[.63,1],[.65,.91],[.52,.91],[.16,.18],[.16,0]])
  const flask=rings([[0,.86],[.08,1],[.51,1],[.68,.39],[.94,.36],[.96,.48],[1,.48]],9,9)
  const barrel=rings([[-.5,.85],[-.31,.95],[0,1],[.31,.95],[.5,.85]],14,6).rotateX(half)
  const taper=new T.CylinderGeometry(.76,1,1,9)
  const cloth=grid(14,6,(u,v)=>[u-.5,v+.12*(1-v)*Math.abs(2*u-1),.036*sin(25*u+v)])
  const arc=tube([[-.91,0,0],[-.82,.93,0],[-.46,1.58,0],[0,1.81,0],[.46,1.58,0],[.82,.93,0],[.91,0,0]],.036)
  let groups,farSource=null
  const simple=new Map([[drum,new T.CylinderGeometry(1,1,1,6)],[sphere,new T.SphereGeometry(1,7,5)],
    [hoop,new T.TorusGeometry(1,.052,3,14)],[link,new T.TorusGeometry(1,.148,3,8)]])
  const farShape=g=>proxies.get(g)??simple.get(g)??g
  function part(g,color,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0,mat=m.enamel){
    if(farSource&&mat!==m.enamel)return
    const key=mat===m.enamel?mat:color
    if(!groups.has(key))groups.set(key,{mat,tint:mat===m.enamel?0xffffff:color,bits:[]})
    const group=groups.get(key)
    if(farSource){
      const low=farShape(g),i=group.bits.length
      // Multi-piece joins only read their inputs. Reuse the baked high part
      // if this draw calls for the exact same source at the same recipe step.
      // A lone high part was centred in place; a custom far clone must run.
      if(farSource.same?.[i]===g&&low===g&&farSource.bits.length>1&&
        T[g.type]===g.constructor&&g.clone===T.BufferGeometry.prototype.clone&&g.copy===g.constructor.prototype.copy){
        group.bits.push(farSource.bits[i])
        return
      }
      g=low
    }
    // join reads only attribute and index buffers when combining parts. Don't
    // build a default primitive merely to overwrite it with the source buffers.
    // A lone far part escapes join as-is; retain its class and any custom clone.
    const buffersOnly=mat===m.enamel&&(!farSource||(
      farSource.bits.length>1&&T[g.type]===g.constructor&&
      g.clone===T.BufferGeometry.prototype.clone&&g.copy===g.constructor.prototype.copy
    ))
    const a=packJoinery&&buffersOnly&&canPack(g)?{[partRecipe]:true,source:g,color,pose:[x,y,z,w,h,d,rx,ry,rz]}:
      bakePart(buffersOnly?new T.BufferGeometry().copy(g):g.clone(),mat===m.enamel,color,x,y,z,w,h,d,rx,ry,rz)
    if(!farSource&&proxies&&mat===m.enamel){
      const low=farShape(g)
      if(reuseNear&&g===low)(group.same??=[])[group.bits.length]=g
      // join keeps a lone part as-is; for two or more it always builds an
      // index, using each non-indexed part's vertex count.
      group.farIndexed=group.bits.length>0||low.index!=null
      group.farCount=(group.farCount??0)+(low.index?.count??low.attributes.position.count)
    }
    group.bits.push(a)
  }
  const box=(x,y,z,w,h,d,c=oak,angle=0)=>part(cube,c,x,y,z,w,h,d,angle)
  const rod=(x,y,z,r,h,c,angle=0,tilt=0)=>part(drum,c,x,y,z,r,h,r,angle,tilt)
  const rim=(x,y,z,r,c=gold,rx=0)=>part(hoop,c,x,y,z,r,r,r,0,rx)
  const star=(x,y,z,r,c=gold)=>part(k.star,c,x,y,z,r,r*1.35,.25)
  const moon=(x,y,z,r)=>part(k.moon,gold,x,y,z,r,r,.32,.87)
  const light=(x,y,z,r,h,c=amber)=>part(gem,c,x,y,z,r,h,r,0,0,0,m.glow)
  // Rest a rotated octahedron on its lowest vertex. A tilted stone
  // below the floor would raise the entire fitting when it is centred.
  function chip(x,z,w,h,d,angle,c){
    const y=Math.max(w*Math.abs(sin(angle)),h*Math.abs(cos(angle)))
    part(gem,c,x,y,z,w,h,d,angle)
  }
  function foot(w=1.33,h=.7,c=slate,x=0){
    part(k.plinth,iron,x,0,0,w*.56,.135,.57)
    part(k.plinth,c,x,.128,0,w*.49,h-.238,.491)
    part(k.plinth,bronze,x,h-.159,0,w*.504,.062,.508)
    part(k.plinth,c,x,h-.1,0,w*.535,.1,.539)
    if(h>.52)star(x,h*.51,.502,.127)
  }
  function pole(x,h,z=0,r=.079,color=ebony){
    rod(x,h/2,z,r,h,color)
    for(const y of [.13,h-.16,h-.03])rod(x,y,z,r*1.39,.081,gold)
    part(gem,gold,x,h+.109,z,r*1.24,.178,r*1.24)
  }
  function frame(w,h,z=-.2){
    for(const s of sides){
      const x=s*w/2
      box(x,h/2,z,.147,h,.195,ebony)
      box(x,.115,0,.272,.23,.86,oak)
      box(x,h-.15,z,.211,.189,.241,bronze)
      part(gem,gold,x,h+.119,z,.091,.185,.086)
    }
    for(const y of [.261,h-.122]){
      box(0,y,z,w+.19,.178,.174,oak)
      box(0,y-.065,z+.096,w,.029,.026,gold)
    }
  }
  function candle(x,y,z,h=.27){
    rod(x,y+h/2,z,.049,h,wax)
    rod(x,y+.02,z,.087,.051,bronze)
    light(x,y+h+.088,z,.042,.103)
  }
  function flames(x,y,z){
    for(let i=-2;i<=2;i++){
      const b=.43-.079*Math.abs(i)
      part(cap,red,x+i*.147,y+b*.5,z,.196,b,.144,-i*.21)
      light(x+i*.147,y+b*.61,z+.1,.101,b*.92)
    }
  }
  function chain(x,y,z,h){
    const n=Math.max(1,Math.round(h/.163))
    for(let i=0;i<n;i++)part(link,i%2?bronze:gold,x,y+(i+.5)*h/n,z,.066,.118,.108,0,0,i%2*.99)
  }
  function shield(x,y,z,r){
    rod(x,y,z,r,.144,blue,0,half)
    rim(x,y,z+.086,r)
    moon(x,y,z+.113,r*.478)
    for(let j=0;j<8;j++){
      const t=j*PI/4
      part(gem,bronze,x+cos(t)*r*.791,y+sin(t)*r*.791,z+.1,.041)
    }
  }
  function wings(x,y,z,r){
    for(const s of sides)for(let i=0;i<5;i++){
      const a=-s*(i*.155+.171)
      part(s>0?k.pinion:k.leftPinion,i%2?0x989caf:silver,x+s*.103*r,y-i*.069*r,z+.039*i,.365*r,(1.616-.128*i)*r,.39*r,a)
      part(s>0?k.rachis:k.leftRachis,i%2?bronze:gold,x+s*.103*r,y-i*.069*r,z+.039*i+.006,.365*r,(1.616-.128*i)*r,.401*r,a)
    }
  }
  function table(h=1,w=2.28){
    for(const s of sides){
      for(const t of sides){
        box(s*(w/2-.17),h/2,t*.37,.132,h,.137,ebony)
        box(s*(w/2-.17),.126,t*.37,.165,.093,.169,bronze)
      }
      box(0,.301,s*.37,w-.24,.083,.132,oak)
    }
    for(let j=-1;j<=1;j++)box(0,h-.081,j*.354,w,.162,.344,j?oak:0x9f6044)
    for(const s of sides)box(s*(w/2-.08),h-.078,0,.084,.166,1.069,bronze)
  }
  // The plotting stool is pulled out toward the map, so the feet
  // and the brass foot ring share the table's collision footprint.
  function stool(x,z){
    for(let i=0;i<3;i++){
      const a=i*tau/3
      rod(x+.24*cos(a),.341,z+.24*sin(a),.061,.689,oak)
    }
    rim(x,.249,z,.243,gold,half)
    rod(x,.706,z,.342,.112,ebony)
    rod(x,.756,z,.313,.062,bronze)
    rod(x,.793,z,.287,.071,red)
  }
  function roll(x,y,z,r=.088){
    rod(x,y+r,z,r,.69,wax,0,half)
    rod(x,y+r,z,r*1.04,.106,red,0,half)
  }
  function cask(x,y,r){
    part(barrel,oak,x,y,0,r,r,1.1)
    for(const s of sides){
      const z=s*.542
      rod(x,y,z,r*.826,.026,ebony,0,half)
      rim(x,y,z*1.017,r*.865,bronze)
      rim(x,y,s*.32,r*.967,iron)
    }
    rod(x,y-.21*r,.592,.057,.121,gold,0,half)
    rod(x,y-.254*r,.636,.029,.179,bronze)
    box(x,y-.085*r,.636,.13,.028,.028,gold)
    for(let j=0;j<14;j++){
      const a=j*PI/7
      for(const s of sides)part(gem,bronze,x+r*.964*sin(a),y+r*.964*cos(a),s*.321,.021)
    }
    for(const s of sides)box(x+s*r*.36,y,.558,.024,r*1.438,.027,oak)
  }
  function flasks(y,n){
    for(let j=0;j<n;j++){
      const x=(j-(n-1)*.5)*.343,h=.412+.073*((j+n)%3)
      const glass=[red,0x731531,0xb92b3b][j%3]
      part(flask,glass,x,y,.052,.126,h,.126)
      if((j+n)%3===0)part(sphere,glass,x,y+h*.311,.052,.153,h*.291,.151)
      rod(x,y+h,.052,.056,.095,bronze)
      rod(x,y+h*.36,.052,.13,.063,gold)
      part(gem,wax,x-.055,y+h*.487,.175,.017,.045,.022)
    }
  }
  function recess(w,h){
    part(k.ogive,blue,0,0,-.239,w,h,.167)
    part(k.archivolt,slate,0,0,-.09,w,h,.278)
    part(k.giltRib,gold,0,0,-.072,w,h,.048)
    for(const s of sides)part(k.clusteredPier,slate,w*s,0,-.17,.11,h*.622,.157)
  }
  function spool(x,y,z,r,w,angle=0){
    rod(x,y,z,r,w,oak,angle)
    for(const s of sides)rod(x-s*sin(angle)*w*.49,y+s*cos(angle)*w*.49,z,r*1.273,.084,bronze,angle)
    for(let i=-3;i<=3;i++)rod(x-sin(angle)*i*w*.113,y+cos(angle)*i*w*.113,z,r*1.06,w*.093,0xb28752,angle)
  }
  function firebox(h){
    recess(1.12,h)
    for(const s of sides){
      box(.81*s,.576,0,.37,1.152,.78,slate)
      rod(0,.39,s*.109,.118,1.11,ebony,half+s*.277)
    }
    box(0,.092,.106,2.33,.184,.974,iron)
    box(0,1.277,0,2.298,.262,.81,iron)
    box(0,1.418,.007,2.356,.072,.853,bronze)
    flames(0,.482,.126)
  }
  function draw(key){
    switch(key){
    case 'eagle':
    case 'beast':
    case 'wing':
      foot(1.35,.974)
      if(key!=='beast')wings(0,1.397,-.192,1)
      if(key==='wing'){
        part(gem,red,0,1.475,.022,.349,.661,.274)
        light(0,1.51,.24,.081,.28,ruby)
      }else{
        part(sphere,slate,0,1.53,0,.357,.647,.302)
        part(k.escutcheon,bronze,0,1.223,.32,.251,.521,.062)
        star(0,1.527,.332,.139,silver)
        part(k.helm,silver,0,1.981,.146,.226,.358,.208)
        const bill=key==='beast'?bronze:gold
        part(k.ravenBill,bill,0,1.918,.362,.257,.246,.165)
        part(k.ravenBill,iron,0,1.927,.359,.233,.071,.16,PI)
        for(const s of sides){
          for(let i=-1;i<=1;i++)part(k.ravenBill,bronze,s*.178+i*.079,.971,.179,.077,.131,.129)
          for(let j=0;j<4;j++){
            const x=s*(.098+.043*j)
            part(k.escutcheon,j%2?0x9eacbe:silver,x,1.802-j*.067,.268,.066,.261,.092,s*.281)
          }
          part(gem,iron,s*.151,2.176,.429,.088,.076,.043,s*.177)
          part(k.escutcheon,silver,s*.173,2.214,.447,.061,.166,.052,-s*1.149)
          light(s*.151,2.172,.464,.031,.032,key==='beast'?ruby:ice)
          if(key==='beast')part(k.thorn,iron,s*.09,1.88,-.102,.57,.958,.225,-s*.26,0,s<0?PI:0)
        }
      }
      break
    case 'votive':
      frame(2.16,2.568,-.365)
      for(let i=0;i<3;i++){
        const y=.491+.611*i,z=.336-i*.291
        box(0,y,z,2.18,.108,.324,bronze)
        for(const s of sides)box(1.066*s,y,(z-.365)/2,.096,.087,z+.589,ebony)
        box(0,y,z+.164,2.139,.038,.026,gold)
        for(let j=-4;j<=4;j++)candle(j*.22,y+.054,z,.223+.132*cos(j*2+i))
      }
      moon(0,2.729,-.347,.308)
      break
    case 'signal':
      // Two halyards on separate staffs. Each taper follows the same wind
      // as the neighbouring pennon, right down to the stitched gold edges.
      for(const s of sides){
        const x=.738*s-.591,h=3.387-s*.419
        pole(x,h,0,.062)
        part(k.plinth,iron,x,0,0,.31,.252,.343)
        const point=(u,v)=>[u*1.403,-.644+.16*sin(u*5.45)+.766*(v-.5)*(1-u),.17*sin(9*u+s)*u]
        part(grid(18,3,point),s>0?blue:red,x,h,0,1)
        for(const side of [0,1]){
          const edge=Array.from({length:14},(_,j)=>point(j/13,side))
          part(tube(edge,.022,4,18),gold,x,h,0,1)
          rod(x,h-.644+.377*(2*side-1),0,.097,.068,gold)
        }
        star(x+.298,h-.493,.055,.154)
        part(gem,gold,x+1.403,h+point(1,0)[1],point(1,0)[2],.067,.118,.067)
        part(tube([[x,h-.913,0],[x+.141,h-1.377,.074],[x+.088,1.067,.191],[x,.724,.059]],.018),bronze,0,0,0,1)
      }
      break
    case 'tattered':
    case 'standard':
    case 'pennant':
      for(const s of sides){
        const x=s*.678,h=key==='pennant'?3.16+.266*s:4.38
        pole(x,h)
        part(k.plinth,iron,x,0,0,.308,.267,.335)
        box(x,h-.359,0,1.227,.081,.102,gold)
        if(key==='tattered'){
          // Separate tongues of torn silk below a continuous embroidered yoke.
          const silk=grid(28,9,(u,v)=>{
            const i=Math.round(28*u)
            const tear=i%7===3?.606:i%5===2?.259:.035*cos(9*i)
            const hem=.631*(1-Math.abs(2*u-1))+tear+.094*sin(i+s)
            return [u-.5+.093*s*(1-v),hem*(1-v)+v*2.864,.046*sin(25*u+v*s)*(1-v)]
          })
          part(silk,s<0?red:0x7a1228,x,h-3.234,.117,1)
          for(const j of sides){
            box(x,h-.618+j*.047,.152,1,.018,.01,gold)
            box(x+j*.372,h-.371,.061,.068,.158,.154,bronze)
            star(x+j*.367,h-1.75,.168,.071,silver)
          }
        }else{
          part(k.pennon,gold,x,h-2.871,.103,.527,2.5,.52)
          part(k.pennon,s<0?red:blue,x,h-2.79,.136,.49,2.419,.53)
        }
        moon(x,h-1.28,.184,.244)
        star(x,h-1.873,.19,.139)
      }
      break
    case 'shrine':
    case 'reliquary':
    case 'alcove':
      recess(1.035,3.55)
      foot(2.09,key==='alcove'?.58:1)
      if(key==='alcove'){
        box(0,.61,.062,1.87,.118,.79,red)
        part(k.ogive,ebony,0,.716,-.013,.818,2.619,.057)
        for(const r of [.877,.731])part(k.giltRib,gold,0,.718,.029,r,2.833*r+.237,.07)
        for(const s of sides){
          part(k.volute,bronze,.491*s,1.556,.057,.489,.762,.079,0,0,s<0?PI:0)
        }
        box(0,1.337,.085,1.404,.092,.21,bronze)
        for(let j=-2;j<=2;j++)candle(j*.213,1.384,.112,.301+cos(j)*.121)
        moon(0,2.349,.092,.297)
      }
      else{
        rim(0,2.14,.055,.774)
        if(key==='shrine')part(k.moon,silver,0,2.121,.103,.611,.611,.32,.87)
        else star(0,2.14,.099,.545)
        light(0,1.99,.183,.119,.316,key==='shrine'?ruby:ice)
      }
      for(const s of sides)for(let j=0;j<3;j++)candle(s*(.58+j*.157),key==='alcove'?.67:1,.151,.217+j*.141)
      break
    case 'thurible':
    case 'censer':
    case 'kettle':
      if(key==='kettle'){
        for(const s of sides){
          rod(.469*s,1.351,0,.062,2.829,iron,.348*s)
          rod(.908*s,.106,0,.09,.179,bronze,.348*s)
          rod(0,.275,s*.141,.132,1.142,oak,half+s*.26)
        }
        rod(0,1.337,-.231,.068,2.696,iron,0,.186)
        for(const y of [2.389,2.454,2.518])rim(0,y,-.018,.157,bronze,half)
        for(let i=0;i<9;i++){
          const a=i*tau/9
          chip(.74*cos(a),.448*sin(a),.287,.149,.174,a,i%2?slate:iron)
        }
        part(arc,bronze,0,1.093,0,.666,.449,.84)
        chain(0,1.916,0,.546)
      }else{
        frame(2.04,2.83)
        for(const s of sides)chain(s*.402,1.16,0,1.56)
        chain(0,1.163,-.391,1.56)
      }
      part(bowl,key==='kettle'?iron:bronze,0,.779,0,.604,.801,.564)
      rim(0,1.267,0,.593,gold,half)
      if(key==='kettle')flames(0,.35,.091)
      else if(key==='thurible'){
        // The cold censer has been emptied. Its lid leans against a leg.
        rod(0,1.037,0,.426,.022,iron)
        part(cap,bronze,.507,.501,.249,.443,.348,.449,0,1.064)
        rim(.507,.417,.097,.449,gold,.507)
        part(gem,gold,.507,.612,.429,.078,.103,.091)
      }else{
        part(cap,bronze,0,1.462,0,.589,.437,.533)
        part(gem,gold,0,1.729,0,.088,.184,.088)
        for(let i=-2;i<=2;i++)light(.151*i,1.398,.381-.026*i*i,.043,.074)
      }
      break
    case 'salute':
      frame(2.51,1.887,-.184)
      box(0,1.263,-.226,2.53,.617,.162,ebony)
      for(const s of sides){
        for(const v of sides){
          const x=s*.551,a=.357*v,y=1.837,r=1.658
          rod(x,y,-.276+v*.069,.049,r*2,oak,a)
          const tip=x-sin(a)*r,high=y+cos(a)*r
          rod(tip,high,-.276+v*.069,.079,.296,bronze,a)
          part(gem,silver,tip-sin(a)*.28,high+cos(a)*.28,-.27+v*.069,.111,.481,.091,a)
          part(k.thorn,silver,tip,high-.126,-.26+v*.069,.273,.367,.036,a,0,v<0?PI:0)
        }
        box(0,1.267+s*.344,-.136,2.518,.063,.082,bronze)
      }
      for(let j=-1;j<=1;j++){
        const x=j*.772,y=j?.497:.433
        part(k.escutcheon,gold,x,y,.044,.368,1.371,.162)
        part(k.escutcheon,blue,x,y+.073,.058,.326,1.254,.077)
        moon(x,y+.821,.105,.219)
        for(const s of sides){
          part(gem,gold,x+.264*s,y+1.225,.094,.041)
          box(x+.144*s,y+.347,.083,.034,.373,.017,gold,-s*.529)
        }
      }
      break
    case 'spears':
    case 'shield':
      frame(2.39,key==='spears'?1.797:2.221)
      if(key==='shield')for(const s of sides){
        rod(0,1.611,-.331,.048,3.248,oak,-s*.572)
        part(gem,silver,1.017*s,3.187,-.331,.141,.414,.087,-s*.572)
        rod(.834*s,2.907,-.331,.083,.171,gold,-s*.572)
      }
      for(let i=-2;i<=2;i++){
        const x=.44*i
        if(key==='spears'){
          rod(x,1.666,0,.051,2.883,oak)
          for(const y of [.412,1.692,3.036])rod(x,y,0,.076,.145,gold)
          part(gem,silver,x,3.46,0,.133,.439,.104)
          if(Math.abs(i)===2)part(k.thorn,silver,x,2.867,0,.324,.462,.081,0,0,i<0?PI:0)
          part(k.escutcheon,i%2?blue:red,x,.397,.093,.196,.896,.053)
          moon(x,.998,.111,.131)
          part(k.pennon,red,x+.051,2.19,.061,.128,.816,.27,.151)
        }else if(Math.abs(i)<2)shield(i*.781,1.19,.044,.377)
      }
      if(key==='shield')box(0,1.19,-.103,2.424,.139,.167,bronze)
      break
    case 'armor':
      foot(1.811,.481)
      box(0,3.567,-.349,1.912,.081,.097,gold)
      part(k.pennon,red,0,.671,-.351,.736,2.867,.619)
      for(const s of sides){
        pole(s*.816,3.561,-.349,.057,bronze)
        rod(s*.751,1.722,.234,.039,3.139,iron)
        part(gem,silver,s*.751,3.381,.234,.126,.353,.083)
        rod(s*.751,3.057,.234,.067,.178,gold)
      }
      for(const s of sides){
        const a=.214*s
        rod(a,1.024,0,.134,1.038,iron)
        part(k.helm,silver,a,.478,.129,.112,.157,.176)
        part(k.gorget,silver,a,.657,.014,.088,.307,.094)
        part(gem,bronze,a,1.116,.117,.128,.187,.106)
        rod(s*.445,2.002,0,.103,.898,iron,s*.064)
        part(k.pauldron,silver,s*.419,2.239,0,.155,.167,.169,s*.261)
        part(k.gorget,bronze,s*.463,1.646,.073,.071,.213,.073)
      }
      part(k.cuirass,slate,0,1.499,0,.164)
      part(k.breastplate,silver,0,1.948,0,.164)
      part(k.binding,gold,0,1.812,0,.334,.068,.331)
      part(k.gorget,iron,0,2.341,0,.156,.263,.156)
      part(k.cheek,slate,0,2.55,0,.177)
      part(k.helm,silver,0,2.832,0,.177)
      part(k.visorSlit,iron,0,2.782,.023,.181,.276,.177)
      part(k.crest,red,0,2.906,0,.263,.301,.288,0,0,half)
      moon(0,2.166,.399,.126)
      break
    case 'rubbing':
    case 'command':
    case 'chart':
    case 'bench':
    case 'banquet':
    case 'seal':
    case 'blackseal':
      table()
      if(key==='command')stool(.389,.947)
      candle(-.919,1,-.276,.422)
      candle(.891,1,-.276,.356)
      if(key==='banquet'){
        box(0,1.009,0,.812,.021,1.071,red)
        for(const s of sides){
          box(0,.802,s*.522,.812,.436,.027,red)
          for(const x of [-.349,.349])box(x,.82,s*.538,.026,.398,.016,gold)
          star(0,.786,s*.541,.114)
        }
        for(let i=-1;i<=1;i++){
          rod(i*.66,1.057,.187,.238,.068,silver)
          part(k.cup,gold,i*.66,1,-.237,.677)
          for(const s of sides)rod(i*.66+s*.263,1.042,.164,.013,.386,s>0?gold:silver,0,half)
          for(let j=-1;j<=1;j++)part(sphere,j===1?0x772649:0xd38143,i*.66+j*.092,1.128,.135+j*.046,.076,.062,.069)
          rim(i*.66,1.091,.187,.216,gold,half)
          for(const s of sides)part(gem,gold,i*.66+s*.263,1.044,.364,.023,.017,.035)
        }
      }else if(key==='bench'||key==='rubbing'){
        if(key==='rubbing'){
          // Waxed paper held against a tilted copy of the inscription.
          for(const s of sides){
            box(.704*s,1.526,-.429,.087,1.052,.109,oak)
            part(gem,gold,.704*s,2.071,-.429,.068,.121,.062)
          }
          box(0,1.563,-.423,1.349,.932,.087,iron)
          box(0,1.563,-.368,1.248,.818,.027,wax)
          box(0,1.983,-.347,1.514,.058,.063,bronze)
          for(let j=0;j<4;j++)for(let i=-3;i<=3;i++){
            const x=i*.147,y=1.799-j*.145
            box(x,y,-.346,.023,.106,.014,ebony)
            box(x+.029,y+.011,-.346,.019,.081,.014,ebony,(i+j)%2?.871:-.871)
          }
          roll(-.958,1,.169,.072)
          roll(-.787,1,.171,.078)
          rod(-.308,1.062,.346,.137,.099,slate)
          rod(-.308,1.114,.346,.109,.013,iron)
          rod(-.273,1.299,.349,.018,.43,ebony,-.243)
          rod(-.221,1.508,.349,.026,.043,gold,-.243)
        }
        const tip=key==='rubbing'?-.647:-.988
        part(gem,silver,(tip+.485)/2,1.047,.017,(.485-tip)/2,.049,.091)
        rod(.641,1.061,.017,.051,.464,ebony,half)
        box(.436,1.087,.017,.083,.106,.474,gold)
        rod(.749,1.091,.299,.049,.622,oak,1.279)
        box(.474,1.107,.386,.201,.209,.291,iron)
      }else{
        box(0,1.014,0,1.239,.019,.811,wax)
        for(const s of sides)roll(s*.629,1.021,0)
        if(key==='seal'||key==='blackseal'){
          const waxColor=key==='blackseal'?0x211627:red
          // An upright wax impression and its brass matrix hang over the
          // registration desk. The two small seals below tie up the rolls.
          for(const s of sides){
            box(s*.792,1.726,-.417,.109,1.474,.172,ebony)
            box(s*.792,2.319,-.417,.136,.111,.194,bronze)
            part(k.pennon,red,.36*s,1.011,-.281,.106,1.104,.284,.179*s)
            part(gem,waxColor,s*.404,1.071,.219,.077,.051,.084)
          }
          rod(0,2.339,-.356,.937,.183,bronze,0,half)
          rod(0,2.339,-.247,.841,.139,waxColor,0,half)
          for(const r of [.687,.765])rim(0,2.339,-.169,r,key==='blackseal'?0x675263:0xdb5960)
          moon(0,2.339,-.139,.483)
          star(.159,2.439,-.109,.133)
          for(let j=0;j<16;j++){
            const a=j*PI/8
            part(gem,gold,.891*cos(a),2.339+.891*sin(a),-.258,.037)
          }
        }else{
          rim(0,1.034,0,.31,bronze,half)
          part(k.star,red,0,1.039,0,.249,.249,.032,0,-half)
          for(let i=0;i<4;i++)box(-.413,1.033,.126*i-.204,.248,.004,.019,ebony)
          rod(.893,1.073,.222,.123,.158,iron)
          rod(.893,1.148,.222,.093,.055,gold)
          part(k.pinion,silver,.89,1.133,.224,.152,.646,.172,.419)
          for(const i of [-1,1]){
            rod(i*.246,1.089,.138,.009,.139,bronze)
            part(gem,i>0?red:blue,i*.246,1.158,.138,.042)
          }
        }
      }
      break
    case 'armillary':{
      // A miniature staircase wraps the sighting shaft. Gild the nosing
      // separately so the pitch is legible from the western entry.
      const steps=21,sector=tau/14
      const tread=new T.CylinderGeometry(1,1,1,4,1,false,-sector*.518,sector*1.036)
      const rail=[]
      rod(0,2.338,0,.202,4.676,slate)
      for(const y of [.19,.362,3.516,3.747,4.022])rod(0,y,0,.294,.119,bronze)
      for(let i=0;i<steps;i++){
        const a=i*sector-1.11,y=.186*(i+1)
        const x=1.081*sin(a),z=1.081*cos(a)
        part(tread,i%2?slate:0x9593a7,0,y-.091,0,1.144,.177,1.144,0,0,a)
        part(tread,gold,0,y-.011,0,1.16,.022,1.16,0,0,a)
        part(k.rail,bronze,x,y,z,.392,.672,.392)
        rail.push([x,y+.683,z])
        if(i%7===0)part(gem,gold,x,y+.733,z,.067,.177,.067)
      }
      part(tube(rail,.039),gold,0,0,0,1)
      part(k.basin,bronze,0,4.029,0,.719,.431,.719)
      part(sphere,blue,0,5.364,0,.38)
      for(let i=0;i<4;i++)part(hoop,i%2?gold:silver,0,5.364,0,1-i*.088,1-i*.088,1,i*.418,i*.636,i*.721)
      rod(0,5.351,0,.034,2.539,gold,-.39)
      star(.491,6.505,.024,.217)
      light(0,5.362,.337,.088,.162,ice)
      break
    }
    case 'fracture':{
      for(let i=0;i<5;i++){
        const x=-.582-i*.094,w=3.618-i*.204,z=.644-i*.144
        box(x,.093+i*.183,z-.695,w,.187,1.394,slate)
        box(x,.158+i*.183,z,w+.027,.043,.043,gold)
        part(gem,0x898695,x+w*.5,.134+i*.178,z-.188,.204,.128,.298,.39*i)
      }
      part(k.plinth,iron,1.622,0,-.24,.551,.272,.547)
      part(k.clusteredPier,slate,1.622,.262,-.24,.409,2.119,.395,-.11)
      for(let i=0;i<9;i++){
        const a=i*tau/9
        part(gem,0x858298,1.842+.25*sin(a),2.314+.178*sin(a),-.24+.26*cos(a),.164,.221,.166,a)
        chip(1.864+.477*cos(a),.217+.342*sin(a),.251,.131,.184,1.211*i,i%2?slate:iron)
      }
      part(k.clusteredPier,0x828294,.443,.614,.449,.219,1.579,.224,-1.769)
      rod(.522,.584,.449,.244,.102,bronze,-1.769)
      break
    }
    case 'shards':
    case 'ruin':
    case 'fallen':{
      const h=key==='fallen'?1.234:2.84
      const stump=key==='fallen'?-.741:0
      foot(1.09,.367,slate,stump)
      part(k.clusteredPier,slate,stump,.367,-.062,.397,h-.367,.407)
      for(const y of [.391,h-.172]){
        rod(stump,y,-.063,.461,.128,slate)
        rod(stump,y+.067,-.063,.455,.043,bronze)
      }
      for(let j=0;j<8;j++){
        const a=j*PI/4
        const x=.291*cos(a),z=.291*sin(a)-.062
        const length=h-.45+.56*x+.085*cos(a*3)
        rod(stump+x,.467+length/2,z,.116,length,j%2?slate:0x9293a3)
        part(gem,slate,stump+x,.467+length,z,.133,.157,.109,a)
        part(gem,j%2?iron:slate,.842*cos(a),.117,.397*sin(a),.261,.22,.211,2*a)
      }
      if(key==='fallen'){
        // A fallen shaft rests on the stump and one corner of its capital.
        const a=-2.021,length=2.176
        part(k.clusteredPier,0x9692a1,-.868,1.241,0,.318,length,.332,a)
        for(const t of [.126,.248,length-.205,length-.121]){
          rod(-.868-sin(a)*t,1.241+cos(a)*t,0,.356,.064,bronze,a)
        }
        part(k.abacus,slate,1.069,.332,0,.412,.247,.409,a)
      }else{
        part(k.clusteredPier,slate,-.69,.219,.476,.192,1.469,.194,-1.61)
        rod(.602,.212,.477,.215,.078,bronze,half)
      }
      if(key==='shards'){
        // The neck rolled away from the broken heel of the bottle.
        const heel=lathe([[0,0],[0,.19],[.053,.209],[.376,.209],[.376,.185],[.036,.185],[.036,0]])
        part(heel,red,-.546,.209,.824,1,1,1,half)
        rod(.824,.096,.833,.095,.386,red,half)
        part(hoop,gold,.997,.096,.833,.099,.099,.099,0,0,half)
        for(let i=0;i<8;i++)chip((i-3.5)*.139,.84+.081*cos(i*4),.117,.061,.081,i*1.7,i%3?red:silver)
      }
      break
    }
    case 'brazier':{
      const claw=tube([[0,.061,.672],[0,.163,.539],[0,.23,.572],[0,.85,.247],[0,1.315,.418],[0,1.501,.694],[0,1.757,.726],[0,1.887,.629]],.078,6,18)
      for(let j=0;j<3;j++){
        const a=j*tau/3
        part(claw,iron,0,0,0,1,1,1,0,0,a)
        for(const [y,r] of [[.189,.542],[.86,.251],[1.524,.693]]){
          part(gem,bronze,sin(a)*r,y,cos(a)*r,.128,.133,.117)
        }
        part(cap,bronze,sin(a)*.663,.049,cos(a)*.663,.172,.098,.151)
      }
      rim(0,.921,0,.317,bronze,half)
      part(bowl,iron,0,1.079,0,.728,.913,.728)
      for(const y of [1.546,1.615])rim(0,y,0,.719,bronze,half)
      rod(0,1.536,0,.607,.064,red)
      for(let i=0;i<16;i++){
        const a=i*tau/16
        part(gem,i%3?iron:bronze,sin(a)*.441,1.564,cos(a)*.441,.147,.156,.167,a)
        light(sin(a)*.411,1.718+.042*sin(4*a),cos(a)*.411,.051,.091,ruby)
      }
      flames(0,1.591,0)
      break
    }
    case 'sphere':
    case 'vane':
    case 'sunclock':
      foot(1.5,.639)
      rod(0,1.204,0,.104,1.129,bronze)
      if(key==='sphere'){
        part(sphere,blue,0,2,0,.521)
        for(let j=0;j<16;j++){
          const t=j*PI/8
          part(gem,j%4?silver:gold,1.061*cos(t),2+1.061*sin(t),.041,.041,j%4?.062:.111,.059,t+half)
        }
        for(const s of sides){
          rim(0,2+s*.196,0,.489,bronze,half)
          part(k.volute,bronze,0,.621,.178,.844,.513,.148,0,0,s<0?PI:0)
        }
        star(0,2,.532,.191,silver)
        for(let i=0;i<3;i++)part(hoop,i===1?silver:gold,0,2,0,1.063-i*.083,1.063-i*.083,.884,.54*i,.31*i,.52*i)
        rod(0,2,0,.043,2.367,gold,-.413)
        light(.389,2.939,.16,.112,.151,ice)
      }else if(key==='vane'){
        rod(0,2.23,0,.061,2.695,iron)
        rod(0,2.475,0,.041,2.014,gold,half)
        rod(0,2.475,0,.046,1.021,gold,0,half)
        part(gem,bronze,-.827,2.475,0,.409,.237,.111)
        for(const s of sides){
          part(k.pinion,s>0?silver:bronze,.566,2.478,0,.438,.511,.175,-s*1.062,0,s<0?PI:0)
          part(k.rachis,gold,.566,2.478,.007,.438,.511,.175,-s*1.062,0,s<0?PI:0)
          part(gem,gold,0,2.471,s*.483,.072,.078,.263)
          part(k.volute,bronze,0,.682,.046,.749,.854,.134,0,0,s<0?PI:0)
        }
        for(const y of [1.28,1.702,2.449,2.797])rod(0,y,0,.141,.112,gold)
        part(k.sun,gold,0,3.326,0,.409,.413,.37)
        rim(0,3.303,0,.486,bronze)
        part(gem,red,0,3.321,.131,.111,.154,.087)
      }else{
        const tilt=.673
        rod(0,1.73,0,1.094,.167,slate,0,tilt)
        for(const r of [.432,.856,1.067])rim(0,1.791,.046,r,gold,half+tilt)
        // The triangular gnomon rises along the polar axis of the dial.
        part(k.brokenBlade,bronze,0,1.788,.069,.73,.962,.126,.06,tilt,half)
        rod(0,2.154,.343,.046,.918,gold,0,tilt)
        for(let i=0;i<24;i++){
          const t=i*PI/12,u=sin(t)*.925
          const x=.925*cos(t),y=1.813-u*sin(tilt),z=.071+u*cos(tilt)
          part(gem,i%3?silver:gold,x,y,z,i%3?.03:.068,.049,i%3?.077:.139,0,tilt,t+half)
        }
        for(const s of sides)part(k.volute,bronze,0,.739,0,1.01,.703,.101,0,0,s<0?PI:0)
      }
      break
    case 'lantern':
    case 'torch':
      foot(1.196,.278)
      pole(0,3.432,-.245,.112,iron)
      for(let j=-1;j<=1;j++){
        const y=2.579-.688*Math.abs(j),x=j*.822
        box(x*.5,y+.432,-.15,Math.abs(x)+.22,.088,.213,bronze)
        if(key==='torch'){
          rod(x,y+.059,0,.084,.992,oak,.216*j)
          part(bowl,iron,x,y+.411,0,.226,.35,.222)
          light(x,y+.821,.036,.137,.374)
        }else{
          for(const s of sides){
            rod(x+s*.154,y,0,.033,.585,iron)
            rod(x,y+s*.289,0,.243,.075,bronze)
          }
          part(cap,gold,x,y+.371,0,.247,.17,.244)
          light(x,y,0,.162,.291)
        }
      }
      break
    case 'volute':{
      foot(1.678,.474)
      part(k.clusteredPier,slate,0,.432,0,.388,1.469,.413)
      for(const y of [.503,.691,1.632,1.818]){
        rod(0,y,0,.446,.091,bronze)
        rod(0,y+.056,0,.439,.021,gold)
      }
      part(k.abacus,slate,0,1.853,0,.574,.153,.553)
      const coil=[]
      for(let i=0;i<=41;i++){
        const a=-half+i*.272,r=.982-i*.02
        coil.push([r*cos(a),2.969+r*sin(a),0])
      }
      part(tube(coil,.153,8,62),bronze,0,0,0,1)
      for(const s of sides)part(tube(coil,.046,5,60),gold,0,0,s*.134,1)
      part(gem,red,0,2.965,0,.181,.191,.224)
      for(const s of sides)part(k.volute,bronze,s*.083,1.914,0,.719,.482,.183,0,0,s<0?PI:0)
      break
    }
    case 'scroll':
    case 'crescent':
    case 'phase':
      foot(2.161,.787)
      if(key==='phase'){
        for(const s of sides)pole(s*1.22,1.889)
        box(0,1.357,0,2.431,.674,.172,blue)
        for(const s of sides){
          box(0,1.357+s*.341,.065,2.469,.057,.084,bronze)
          for(let j=-4;j<=4;j++)part(gem,gold,j*.273,1.357+s*.273,.103,.027,.047,.022)
        }
        for(let i=-2;i<=2;i++){
          const x=.477*i
          rod(x,1.357,.098,.207,.03,iron,0,half)
          rim(x,1.357,.112,.209,bronze)
          // Slice the lit side of each disc between the limb and terminator.
          const phase=grid(1,20,(u,v)=>{
            const y=-cos(PI*v),r=sin(PI*v)
            const edge=i===0?-1:Math.abs(i)===1?0:.657
            return [(i<0?-r:r)*(edge+u*(1-edge)),y,0]
          },false,i<0)
          part(phase,i?silver:gold,x,1.357,.118,.187)
        }
      }else if(key==='crescent'){
        moon(0,1.819,.034,1.052)
        rim(0,1.906,-.104,1.11,bronze)
        part(gem,red,0,1.957,0,.277,.578,.181)
        light(0,1.898,.165,.052,.184,ruby)
      }else{
        part(k.clusteredPier,slate,0,.744,0,.374,1.067,.356)
        for(const y of [.811,1.551,1.734])part(k.abacus,bronze,0,y,0,.439,.087,.439)
        part(k.volute,bronze,-.764,1.763,.244,1.643,1.468,.488)
        rod(.242,2.144,0,.128,.589,bronze,0,half)
        for(const s of sides){
          part(k.scrollFillet,gold,-.764,1.763,.251*s+.017,1.643,1.468,.034)
          for(let j=-2;j<=2;j++)part(gem,gold,.341*sin(j*.497),1.641,s*.341*cos(j*.497),.04)
          part(gem,blue,.242,2.144,s*.278,.112,.123,.069)
        }
        star(.242,2.144,.33,.078)
      }
      break
    case 'pipe':
    case 'organ':{
      frame(2.388,2.384)
      const wind=key==='pipe'
      const lip=wind&&lathe([[0,.132],[.189,.139],[.292,.19],[.337,.19],[.337,.157],[.289,.157],[.174,.113],[0,.107]])
      for(let i=-3;i<=3;i++){
        const x=i*.317,h=wind?2.947+i*.331:3.983-.472*Math.abs(i)
        rod(x,h*.5+.238,0,.134,h,i%2?bronze:slate)
        for(const y of [.429,1.428,h+.2])rod(x,y,0,.154,.087,gold)
        if(wind){
          part(lip,bronze,x,h+.192,0,1)
          rim(x,h+.504,0,.186,gold,half)
          for(const y of [1.327,h-.388])rod(x,y,0,.147,.057,bronze)
          part(gem,gold,x,1.035,.367,.058,.146,.038)
        }
        rod(x,h+.245,0,.114,.022,iron)
        box(x,h-.167,.134,.137,.284,.018,iron)
      }
      if(wind){
        // Stagger the open mouths above a common, braced wind chest.
        box(0,.686,0,2.282,1.138,.684,slate)
        for(const y of [.166,.374,1.226])box(0,y,0,2.341,.081,.723,bronze)
        for(let j=-3;j<=3;j++)part(k.giltRib,gold,j*.317,.362,.375,.134,.771,.066)
        box(0,2.651,.184,2.991,.097,.064,bronze,.807)
        for(const s of sides){
          part(k.clusteredPier,bronze,s*1.119,.179,.125,.111,2.472+s*1.129,.149)
          part(k.pinnacle,gold,s*1.119,2.596+s*1.129,.143,.122,.621,.173)
        }
      }else{
        box(0,.656,.212,2.26,1.12,.481,ebony)
        for(const s of sides){
          const x=1.237*s
          box(x,1.551,0,.174,3.102,.318,ebony)
          part(k.pinnacle,bronze,x,3.031,.053,.144,.791,.153)
          for(const y of [.197,1.31,2.969])box(x,y,0,.249,.129,.432,gold)
          part(k.volute,gold,.159*s,2.688,.191,1.19,.789,.1,0,0,s<0?PI:0)
        }
        for(let j=0;j<2;j++){
          const y=1.228+.137*j,z=.427-.143*j
          box(0,y-.076,z,2.284,.103,.399,oak)
          for(let i=-11;i<=11;i++){
            box(i*.093,y,z,.086,.068,.341,wax)
            if(![2,6].includes((i+14)%7)&&i<11)box(i*.093+.043,y+.061,z-.051,.042,.067,.21,iron)
          }
        }
        for(const y of [.741,1.016])for(const s of sides){
          box(.527*s,y,.466,.919,.043,.056,bronze)
          for(let j=0;j<4;j++)rod((.221+j*.181)*s,y,.511,.047,.127,gold,0,half)
        }
        for(let j=-6;j<=6;j++)box(j*.145,.123,.558,.129,.087,.423,j%2?oak:ebony)
        part(arc,bronze,0,2.732,.213,1.362,.953,.987)
        star(0,4.361,.226,.216)
      }
      break
    }
    case 'feather':
      foot(1.595,.421)
      for(const s of [-1,0,1]){
        const x=s*.207,h=3.171-Math.abs(s)*.549,a=-s*.227
        part(k.pinion,s?slate:silver,x,.413,0,.339,h,.343,a)
        part(k.rachis,gold,x,.411,.027,.34,h,.354,a)
      }
      for(const y of [.616,.787])box(.131,y,.124,.891,.087,.257,gold)
      break
    case 'coffer':
    case 'rime':
    case 'lock':
      for(const [x,y,w] of (key!=='coffer'?[[0,0,1.932]]:[[-.466,0,1.427],[.788,0,.915],[-.274,.787,1.217]])){
        box(x,y+.389,0,w,.779,.854,key==='rime'?iron:ebony)
        for(const s of sides){
          box(x+w*s*.36,y+.391,0,.097,.799,.881,bronze)
          box(x,y+.397+s*.271,0,w+.049,.067,.878,bronze)
        }
        for(const s of sides){
          box(x+w*s*.36,y+.789,0,.099,.042,.857,bronze)
          for(const h of [.133,.668])part(gem,gold,x+w*s*.361,y+h,.448,.039)
        }
        box(x,y+.441,.463,.249,.243,.079,gold)
        rod(x,y+.449,.507,.043,.027,iron,0,half)
        box(x,y+.403,.512,.033,.086,.016,iron)
        for(const j of [-1,0,1])part(gem,iron,x+j*.281,y+.13,.442,.031)
      }
      if(key!=='coffer'){
        if(key==='rime'){
          for(const s of sides){
            box(s*.724,.796,0,.547,.061,.914,silver)
            for(let j=0;j<4;j++){
              const x=s*(.492+j*.139),h=.271+.161*sin(j*4)
              part(gem,j%2?frost:silver,x,.776-h*.64,.471,.092,h,.063,.074*s)
            }
            for(let j=0;j<5;j++){
              const x=s*(.521-.076*j),y=.844+.168*j
              part(link,j%2?bronze:iron,x,y,.312,.071,.132,.082,s*-.482,0,j%2*.96)
            }
          }
          part(gem,frost,0,1.415,.182,.291,.421,.132)
          light(0,1.416,.298,.097,.195,ice)
        }
        part(arc,key==='rime'?silver:gold,0,.774,0,.668,.529,1.837)
        for(const s of sides){
          for(let i=0;i<4;i++){
            part(link,i%2?bronze:gold,s*(.289+i*.156),.504+.042*i*i*.667,.482,.119,.061,.062,s*.419,i%2*1.084)
          }
          part(gem,gold,s*.791,.763,.441,.088,.124,.068)
        }
        rim(0,.46,.508,.232)
        rod(0,.53,.512,.082,.066,iron,0,half)
        part(cap,iron,0,.397,.513,.068,.181,.052)
      }else for(const s of sides)roll(.802+s*.124,.786,.015,.111)
      break
    case 'rigging':
      table(1.061,2.321)
      for(const s of sides){
        rod(s*.914,1.31,-.427,.079,2.53,ebony)
        rim(s*.914,2.619,-.427,.191,bronze)
        for(let i=0;i<9;i++)rim(.56*s,1.094+i*.064,.044,.41-i*.011,i%3?0xb88a52:0x9d6b3e,half)
        part(k.ratchet,bronze,.909*s,2.632,-.398,.613,.613,.613)
      }
      rod(0,2.317,-.419,.091,2.213,oak,half)
      part(tube([[-.59,1.49,.152],[-.883,2.432,-.276],[-.94,2.81,-.366],[0,2.017,-.287],[.923,2.817,-.379],[.581,1.511,-.317]],.033,6,34),0xb88a52,0,0,0,1)
      part(k.garnet,bronze,0,1.696,-.287,.125,.35,.123)
      break
    case 'winch':
    case 'rope':
      for(const s of sides){
        const x=s*.818
        box(x,.714,0,.193,1.428,.228,ebony)
        box(x,.136,0,.304,.272,1.046,oak)
        rod(x,1.189,0,.191,.286,gold,half)
      }
      box(0,.359,0,1.604,.169,.243,oak)
      spool(0,1.189,0,.369,1.44,half)
      if(key==='winch'){
        part(k.ratchet,bronze,1.028,1.189,0,1.391,1.391,1.133,0,0,half)
        rod(1.181,1.594,0,.052,.344,gold,half)
      }else for(let i=0;i<5;i++)rim(-.251,.054+i*.051,.241,.338,0xc08b56,half)
      break
    case 'chalice':
      foot(1.528,.598)
      part(taper,gold,0,1.224,0,.177,1.321,.174)
      for(const [y,r] of [[.668,.449],[1.231,.27],[1.728,.333]])rod(0,y,0,r,.113,bronze)
      part(bowl,bronze,0,1.811,0,.906,1.447,.627)
      rod(0,2.662,0,.573,.071,red)
      for(const s of sides){
        rim(s*.809,2.306,0,.306)
        part(k.thorn,gold,0,1.09,0,.466,.852,.129,0,0,s<0?PI:0)
      }
      for(let i=-2;i<=2;i++)part(gem,red,i*.293,2.479,.601-.048*i*i,.101,.176,.084)
      break
    case 'stools':
      for(const i of [-1,0,1])stool(i*.978,0)
      break
    case 'pew':
    case 'stool':
      if(key==='pew'){
        frame(2.22,1.492,-.36)
        box(0,.54,0,2.201,.159,.786,oak)
        box(0,.657,.048,1.94,.114,.619,red)
        for(let j=-4;j<=4;j++)box(j*.239,1,-.354,.214,.703,.097,j%2?oak:ebony)
        for(const s of sides){
          box(s*1.042,.916,0,.147,.106,.869,bronze)
          rod(s*1.042,.534,.367,.068,.747,ebony)
          part(k.volute,gold,s*.081,1.054,-.287,.629,.426,.078,0,0,s<0?PI:0)
        }
        star(0,1.096,-.241,.188)
      }else for(const s of sides)stool(.55*s,0)
      break
    case 'damp':
      draw('shelf')
      // The damp archive's lowest ledgers have swollen spines. Lichen
      // spills over the shelf front between the two brass corners.
      for(let j=0;j<27;j++){
        const x=(j-13)*.077,y=.237+.032*sin(j*.526),h=.041+.106*(1+cos(j*.821))*.5
        part(sphere,j%2?0x498574:0x254943,x,y,.398,.086,h,.089)
        if(j%4===2)part(k.escutcheon,0x68977c,x,y-.116,.429,.071,.179,.061,sin(j)*.748)
      }
      for(let j=-3;j<=3;j++){
        const x=j*.214,y=.387+.027*cos(1.693*j)
        part(sphere,0x597977,x,y,.303,.082,.164,.042)
        part(gem,0x95b19c,x+.042,y+.081,.34,.041,.064,.023)
      }
      break
    case 'shelf':
    case 'bottles':
      frame(2.249,2.663,-.349)
      box(0,2.633,0,2.457,.103,.913,ebony)
      part(arc,bronze,0,2.645,-.29,1.23,.403,1.247)
      box(0,2.666,.444,2.464,.025,.034,gold)
      for(const s of sides)box(s*1.091,1.388,.378,.093,2.473,.081,oak)
      part(key==='shelf'?k.star:k.garnet,key==='shelf'?gold:red,0,key==='shelf'?2.953:2.673,-.284,.208,.483,.118)
      for(let j=0;j<3;j++){
        const y=.246+j*.768
        box(0,y,0,2.297,.099,.824,oak)
        if(key==='bottles'){
          flasks(y+.049,6-j)
          box(0,y,.41,2.319,.034,.068,bronze)
          for(const s of sides){
            part(gem,gold,s*.952,y,.45,.053,.054,.059)
            if(j===2)candle(s*.884,y+.049,.061,.318)
          }
        }else for(let i=-4;i<=4;i++){
          const h=.454+.118*cos(7*i+j),x=i*.216
          box(x,y+.048+h*.5,.046,.198,h,.501,[blue,ebony,red,oak][(i+4+j)%4])
          box(x,y+.12,.301,.19,.031,.016,gold)
          box(x,y+h,.301,.19,.027,.016,gold)
        }
      }
      break
    case 'davit':{
      // Outriggers over the bridge parapet. A high lantern hangs from
      // each end of the slung chain, above the narrow stair return.
      for(const s of sides){
        const x=s*1.412
        box(x,2.226,0,.178,4.452,.237,ebony)
        box(x-.338*s,3.742,0,.129,1.231,.149,oak,-s*.776)
        box(x,.164,0,.374,.329,.718,slate)
        for(const y of [.361,2.081,3.456,4.417]){
          box(x,y,0,.25,.083,.296,bronze)
          part(gem,gold,x,y,.151,.049)
        }
        part(k.pinnacle,gold,x,4.454,0,.129,.616,.131)
        part(k.pennon,red,x-.29*s,4.521,-.048,.289,.81,.342)
        moon(x-.29*s,4.984,-.014,.122)
        const u=s*.921
        chain(u,2.697,.166,1.656)
        part(k.lampBell,gold,u,2.652,.163,.62,.634,.62)
        for(const t of sides)rod(u,2.394+t*.271,.166,.226,.078,bronze)
        for(const t of sides)rod(u+t*.179,2.413,.169,.024,.583,gold)
        light(u,2.396,.166,.176,.312)
      }
      box(0,4.324,0,3.352,.219,.238,oak)
      for(let i=-10;i<=10;i++){
        const u=i*.131
        part(link,i%2?bronze:gold,u,3.207+.581*u*u,.168,.122,.057,.093,Math.atan(1.162*u),i%2*1.182)
      }
      break
    }
    case 'chain':
    case 'snapped':
    case 'hook':
      frame(2.289,3.421)
      if(key!=='hook'){
        for(const s of sides)for(let j=-8;j<=8;j++){
          if(s<0&&key==='snapped')continue
          const x=j*.139,y=2.147+s*.372+.662*x*x
          part(link,j%3?bronze:gold,x,y,.125,.112,.062,.077,Math.atan(1.324*x),j%2*1.075)
        }
        if(key==='snapped')for(const s of sides){
          // The broken lower run hangs from its original end pins.
          const n=s<0?10:6
          for(let j=0;j<n;j++){
            part(link,j%2?bronze:gold,s*1.113,2.543-j*.178,.177,.077,.129,.089,0,0,j%2*1.179)
          }
          const gap=new T.TorusGeometry(1,.169,5,11,PI*1.614)
          part(gap,bronze,s*1.113,2.528-n*.178,.177,.099,.121,.088,-.788)
          for(let j=0;j<4;j++)part(link,bronze,s*(.417+.159*j),.012,.178+.057*sin(j),.117,.084,.076,0,half,j*.331)
        }
        for(const side of sides)for(const row of sides){
          const x=1.131*side,y=2.965+row*.372
          box(x,y,-.196,.203,.26,.239,bronze)
          rod(x,y,-.021,.044,.426,iron,0,half)
          part(gem,gold,x,y,.192,.086)
        }
        part(k.moon,gold,0,3.316,.139,.251,.251,.193,.887)
        for(const s of sides){
          box(.973*s,.161,0,.257,.311,.797,slate)
          box(.877*s,3.037,0,.093,.874,.14,oak,-s*.785)
          part(gem,gold,1.137*s,1.649,.096,.081,.141,.074)
        }
      }else{
        const hook=tube([[0,0,0],[0,-.408,0],[.168,-.554,0],[.355,-.435,0],[.377,-.302,0]],.069)
        for(const s of sides){
          box(.938*s,3.019,-.205,.122,.827,.149,ebony,-s*.763)
          for(const y of [.656,2.767,3.269])box(1.138*s,y,-.17,.181,.091,.212,bronze)
        }
        for(let a=-1;a<=1;a++){
          const x=.717*a-.079,y=1.102+.376*a
          rod(x,3.224,-.051,.172,.207,iron,0,half)
          rim(x,3.224,.058,.156)
          star(x,3.224,.072,.093)
          chain(x,y+.113,-.106,2.986-y)
          rim(x,y+.079,-.106,.103,bronze)
          rod(x,y,-.106,.083,.146,iron)
          rod(x,y-.035,-.106,.089,.046,gold)
          part(hook,bronze,x,y,-.106,1)
          part(cap,gold,x+.346,y-.223,-.106,.071,.196,.071,.319)
        }
      }
      break
    case 'candelabrum':
      foot(1.114,.317)
      pole(0,2.52,0,.083,bronze)
      for(let i=-2;i<=2;i++){
        const x=i*.497,y=2.791-.193*Math.abs(i)
        rod(x,(y+1.628)*.5,0,.039,y-1.628,gold)
        rod(x,y,0,.151,.067,gold)
        candle(x,y+.037,0,.393)
        if(i)part(k.volute,bronze,0,1.391,0,Math.abs(x)*1.12,.78,.093,0,0,i<0?PI:0)
      }
      box(0,1.647,0,2.066,.066,.084,gold)
      break
    case 'portcullis':
      frame(2.43,3.003)
      for(let j=-3;j<=3;j++){
        const x=j*.313
        box(x,1.813,0,.092,2.15,.108,iron)
        part(k.grilleSpike,bronze,x,.749,0,.773,.97,.684,PI)
      }
      for(const y of [1.204,2.061,2.794]){
        box(0,y,.016,2.434,.104,.123,iron)
        for(const s of sides)part(gem,gold,s*.946,y,.084,.064)
      }
      break
    case 'kiln':{
      // Splayed brick cheeks, an iron grate and a tapering smoke hood.
      box(0,.138,0,2.911,.276,1.243,slate)
      box(0,.298,0,2.94,.068,1.267,iron)
      box(0,.891,-.472,2.633,1.273,.153,iron)
      for(const s of sides){
        for(let i=0;i<6;i++){
          const x=s*(1.142-i*.024)
          box(x,.427+i*.189,0,.458+.044*i,.184,1.114,i%2?0x835950:0x684c50)
          box(x,.513+i*.189,.552,.464+.043*i,.017,.034,iron)
        }
        rod(.947*s,.914,.568,.041,1.103,bronze)
        rod(.947*s,1.377,.568,.082,.124,gold)
        rim(.947*s,1.526,.568,.101,bronze)
        rod(.313*s,.437,.073,.131,1.047,ebony,half-.23*s)
        flames(.378*s,.537,.086)
      }
      for(let j=-4;j<=4;j++){
        const x=j*.193
        rod(x,.635,.579,.032,.647,iron)
        part(gem,bronze,x,.973,.579,.059,.107,.055)
        light(x,.539,.341,.097,.227+.098*cos(3*j))
      }
      box(0,.763,.589,1.841,.063,.07,iron)
      const hood=new T.CylinderGeometry(.579,1,1,4,1,false,Math.PI/4)
      part(hood,slate,0,2.088,0,1.992,1.244,.907)
      box(0,1.504,0,2.848,.153,1.292,bronze)
      box(0,2.739,0,1.768,.142,.842,iron)
      box(0,2.833,0,1.793,.059,.865,gold)
      box(0,3.081,0,1.419,.471,.681,slate)
      for(let j=-5;j<=5;j++)part(gem,gold,j*.237,1.506,.659,.047)
      for(const s of sides)part(k.moon,gold,.559*s,2.089,.524,.242,.251,.253,s*half,-.211)
      part(k.ratchet,bronze,0,2.072,.569,.544,.544,.349,0,-.211)
      break
    }
    case 'hearth':
    case 'forge':
    case 'waxpot':
      firebox(3.42)
      if(key==='waxpot'){
        // A wide copper melting pan with a suspended ladle. Black
        // sealing wax has hardened over the lip of the hot plate.
        part(bowl,bronze,0,1.454,.211,.492,.672,.328)
        rod(0,1.832,.214,.285,.067,0x21172c)
        for(const s of sides)rim(s*.489,1.788,.231,.134)
        rod(.147,2.262,.219,.043,.962,ebony,-.453)
        rim(.357,2.744,.218,.087)
        for(let j=-2;j<=2;j++){
          const h=.217+.137*cos(j*5)
          part(sphere,0x28162c,j*.103,1.889-h,.524-j*j*.008,.042,h,.043)
        }
      }else if(key==='hearth')moon(0,2.08,-.08,.366)
      else{
        for(const s of sides)box(s*.35,2.456,.046,.081,1.982,.112,iron,-s*.36)
        part(k.ratchet,bronze,0,2.263,.152,.77,.77,.684)
      }
      for(const s of sides)candle(s*.888,1.457,.097)
      break
    case 'screen':{
      // Continuous hinges, alternating leaves. The star map is inlaid on
      // the lacquer, with a pierced crest above each folding panel.
      const step=.733,tilt=.314,w=step/cos(tilt)
      for(let j=-3;j<=3;j++){
        const h=3.627-.113*j*j,a=j%2?tilt:-tilt,x=j*step
        function leaf(g,c,u,y,z,s,b,d,angle=0){
          part(g,c,x+u*cos(a)+z*sin(a),y,z*cos(a)-u*sin(a),s,b,d,angle,0,a)
        }
        leaf(cube,ebony,0,h*.5,0,w,h,.111)
        leaf(cube,j%2?0x6e1526:red,0,h*.5,.059,w-.083,h-.187,.03)
        leaf(k.ogive,bronze,0,h-.053,0,w*.486,.439,.144)
        leaf(k.giltRib,gold,0,h-.051,.024,w*.49,.448,.061)
        for(const s of sides){
          leaf(cube,bronze,s*(w/2-.071),h*.503,.086,.029,h-.271,.022)
          leaf(k.moonLeaf,gold,s*.223,.43,.115,.151,1.063,.029,s*.566)
          leaf(k.volute,bronze,-.302,h*.437+s*.437,.089,.614,.354,.052,s*.238)
        }
        for(const y of [.159,.413,h-.174])leaf(cube,gold,0,y,.092,w-.048,.044,.033)
        for(let i=0;i<5;i++){
          const b=i*2.391+j,u=.204*cos(b)
          leaf(k.star,i%2?gold:silver,u,h*.571+.63*sin(b),.109,.044,.061,.038)
        }
        if(j===0)leaf(k.moon,gold,0,2.773,.176,.288,.288,.242,.913)
        const hinge=x-step*.5,depth=w*.5*sin(a)
        rod(hinge,h*.5,depth,.047,h+.086,iron)
        for(const y of [.168,.729,h-.424,h])rod(hinge,y,depth,.066,.164,bronze)
        part(gem,gold,hinge,h+.18,depth,.075,.156,.061)
        if(j===3)rod(x+step*.5,h*.5,-depth,.046,h,bronze)
      }
      break
    }
    case 'fan':
      foot(1.464,.613)
      for(let j=-6;j<=6;j++){
        const a=j*.191
        part(k.escutcheon,j%2?red:ebony,0,.578,-.011*Math.abs(j),.153,1.324,.076,a)
        box(-.623*sin(a),.579+.623*cos(a),.048,.034,1.318,.045,gold,a)
        star(-1.156*sin(a),.579+1.156*cos(a),.089,.064)
      }
      rod(0,.663,.067,.166,.143,bronze,0,half)
      break
    case 'mirror':
      foot(1.951,.493)
      for(const s of sides){
        pole(s*.966,2.502)
        rod(s*.833,1.841,0,.102,.326,gold,half)
      }
      part(disc,0x658aa6,0,1.879,0,.808,1.359,1)
      for(const w of [.808,.884])part(hoop,gold,0,1.879,.013,w,w*1.682,1)
      for(const s of sides)box(.292*s,1.88,.026,.031,1.414,.012,silver,-.366)
      star(0,3.321,.06,.204)
      for(const s of sides){
        for(const y of [.543,2.411]){
          part(k.volute,bronze,.184*s,y,.109,.727,.652,.129,0,0,s>0?PI:0)
          part(gem,silver,s*.934,y,.084,.058,.113,.089)
        }
        part(k.moonLeaf,gold,s*.213,3.111,.067,.427,.543,.043,0,0,s<0?PI:0)
      }
      part(gem,red,0,3.329,.143,.082,.163,.09)
      break
    case 'needlework':
      table(1.047)
      stool(.626,.929)
      for(let j=0;j<5;j++){
        const x=.181*j-.564,z=.061+.033*j
        rod(x,1.19,z,.092,.299,[red,blue,wax,bronze,0x623d75][j])
        for(const y of [1.063,1.337])rod(x,y,z,.111,.037,ebony)
        rod(x,1.365,z,.026,.119,gold)
      }
      for(const s of sides){
        rod(.814*s,1.403,-.286,.046,.793,bronze)
        part(gem,silver,.814*s,1.897,-.286,.062,.138,.062)
        part(hoop,gold,-.766+s*.072,1.081,.318,.071,.092,.352,0,half)
        part(cube,silver,-.742+s*.036,1.085,.088,.027,.024,.312,0,0,.449*s)
      }
      part(cloth,red,0,1.121,-.274,1.41,.621,.469)
      for(let j=-4;j<=4;j++)star(j*.141,1.512,-.248,j?.051:.107)
      rod(0,1.753,-.286,.051,1.806,oak,half)
      candle(.906,1.047,.241,.42)
      break
    case 'dryer':
      for(const s of sides){
        for(const a of sides)rod(s*1.141,1.502,0,.064,3.069,ebony,0,.214*a)
        box(1.141*s,.054,0,.222,.108,1.551,oak)
        part(gem,gold,1.141*s,3.078,0,.097,.231,.089)
        rod(0,2.473+.456*s,.071*s,.079,2.573,bronze,half)
        const length=s>0?1.846:1.23
        part(cloth,s>0?0x763142:0x203c64,.503*s,2.914-length,.159,1.012,length,1.177)
        for(const y of [3.034-length,2.716])box(s*.503,y,.178,.992,.035,.036,gold)
        for(const a of sides)box(s*.503+.432*a,2.932-length/2,.167,.023,length,.033,bronze)
        part(s<0?k.pinion:k.leftPinion,silver,.569*s,3.197-length,.236,.224,length*.619,.153,.192*s)
        for(let j=0;j<11;j++)rod(s*.503+(j-5)*.083,2.912-length,.147,.018,.164,gold,.128*sin(j))
      }
      break
    case 'torn':
      // A cut web spills off the beam in irregular, gold-edged strips.
      draw('loom')
      for(let i=-4;i<=4;i++){
        const h=.437+.281*(1+cos(i*4.196))*.5
        const cloth=grid(3,11,(u,v)=>[(u-.5)*.216+.064*cos(i+4*v)*(1-v),
          h*v+.116*Math.abs(2*u-1)*(1-v),.318+.327*(1-v)+.083*sin(5*v+i)])
        part(cloth,i%3?red:bronze,i*.205,.828-h,0,1)
      }
      break
    case 'loom':
    case 'hide':
      frame(2.227,2.834)
      for(let i=-5;i<=5;i++){
        const x=i*.181
        rod(x,1.437,-.144,.015,2.371,wax)
        if(key==='loom'){
          box(x,1.182,-.067,.163,1.633,.067,i%3?red:bronze)
          box(x,1.78,.016,.163,.059,.077,gold)
        }
      }
      if(key==='loom'){
        spool(0,.527,.043,.139,1.967,half)
        box(0,1.424,.073,2.303,.083,.09,ebony,-.084)
        moon(0,1.194,.009,.349)
        for(const s of sides){
          for(let j=0;j<8;j++)part(gem,gold,s*.809,.668+j*.183,-.017,.064,.088,.046)
          rod(s*1.122,.534,.066,.096,.497,bronze,0,half)
          rim(1.132*s,.548,.334,.132)
          box(.79*s,.292,0,.488,.142,.912,ebony)
          part(k.pinion,wax,.471*s,.811,.031,.142,.474,.115,.554*s)
        }
        box(.581,1.463,.123,.629,.087,.074,bronze,-.113)
        rod(.579,1.454,.153,.043,.385,wax,half-.113)
      }else{
        // Rawhide pinched between stretched corners, with scalloped edges.
        const edge=v=>.803+.124*cos(tau*v)+.092*sin(PI*5*v)
        const hide=grid(16,22,(u,v)=>[(2*u-1)*edge(v),.461+v*2.092+(.088*cos(PI*5*u)-.065)*(1-2*v),.021*sin(PI*5*u+v)+.033*sin(PI*3*v)])
        part(hide,0x9e6b44,0,0,-.032,1)
        for(const s of sides){
          for(let j=0;j<=6;j++){
            const v=j/6,y=.517+v*1.957,x=.973*edge(v)*s
            part(tube([[x,y,-.047],[s*1.134,y-.083,-.173],[x,y-.14,-.024]],.014,4,4),wax,0,0,0,1)
            part(gem,bronze,x,y,.018,.041)
          }
          part(tube([[.021*s,.467,0],[.07*s,1.13,.029],[.064*s,1.657,.003],[.126*s,2.292,.032]],.017),0xb88855,0,0,0,1)
        }
      }
      break
    case 'telescope':
      for(const s of sides){
        rod(.432*s,.861,0,.056,1.896,bronze,s*.46)
        rod(.809*s,.099,0,.092,.164,ebony,s*.46)
        rod(.501*s,.739,0,.081,.169,gold,s*.46)
        box(.285*s,.807,0,.461,.049,.061,ebony,-s*.649)
      }
      rod(0,.821,-.236,.057,1.72,bronze,0,.29)
      rim(0,1.041,0,.368,iron,half)
      rod(0,1.568,0,.172,.448,gold,0,half)
      rim(0,1.563,.246,.207,bronze)
      star(0,1.562,.239,.151)
      const a=1.127
      for(const [u,r,h,c] of [[-.631,.247,.796,blue],[.12,.183,.721,bronze],[.677,.118,.413,ebony],[-1.039,.292,.111,gold],[-1.102,.238,.022,frost],[.91,.159,.124,gold]]){
        rod(u*sin(a),1.846-u*cos(a),0,r,h,c,a)
      }
      for(const u of [-.967,-.821,-.352,-.266,-.179,.271,.344,.487,.681]){
        rod(u*sin(a),1.846-u*cos(a),0,u<-.2?.26:u<.48?.191:.139,.038,gold,a)
      }
      rod(-.169,2.286,0,.074,.843,ebony,a)
      for(const s of sides){
        rod(-.169+.367*s,2.286-.174*s,0,.099,.087,gold,a)
        rod(-.286+.171*s,2.041-.081*s,0,.037,.333,bronze,-.436)
      }
      for(let j=0;j<5;j++)part(gem,gold,-.732+j*.082,2.201-j*.039,.241,.027)
      break
    case 'flagstone':
    case 'tablet':
      foot(1.924,.323)
      part(k.ogive,slate,0,.298,.098,.716,2.286,.331)
      part(k.archivolt,bronze,0,.29,.124,.722,2.276,.264)
      if(key==='tablet'){
        part(k.giltRib,gold,0,.342,.151,.661,2.096,.103)
        for(const s of sides){
          part(k.pinnacle,bronze,s*.831,.286,0,.159,1.264,.167)
          rod(.832*s,.577,.208,.107,.622,iron)
          candle(.832*s,.897,.208,.286)
        }
        for(let j=0;j<7;j++){
          const y=.716+j*.143,n=[3,4,3,4,3,2,3][j]
          for(let i=-n;i<=n;i++){
            const x=.126*i
            box(x,y,.112,.025,.091,.044,gold)
            box(x+.029,y+.012,.112,.021,.085,.042,gold,(i+j)%2?.871:-.871)
          }
        }
        for(const y of [.548,1.671])box(0,y,.126,1.143,.026,.034,bronze)
        rim(0,2.01,.139,.247,bronze)
        star(0,2.01,.152,.188)
      }else{
        moon(0,1.566,.205,.433)
        rim(0,1.566,.212,.59)
        for(let j=0;j<12;j++){
          const a=j*PI/6
          part(gem,gold,.537*cos(a),1.566+.537*sin(a),.191,.031,.056,.051,a)
        }
        for(const y of [.459,.639,.758])box(0,y,.166,1.348,.043,.111,bronze)
        for(const s of sides)part(k.pinnacle,silver,s*.844,.278,0,.201,1.49,.209)
      }
      break
    case 'dummy':
      foot(1.598,.256,oak)
      pole(0,2.897,0,.122)
      box(0,1.996,.089,2.226,.197,.185,oak)
      rod(0,1.949,.138,.694,.273,0xb27d41,0,half)
      for(const r of [.214,.434,.656])rim(0,1.949,.284,r,red)
      part(gem,gold,0,1.949,.304,.092)
      break
    case 'harp':{
      foot(2.014,.281,ebony)
      // One neck curve supplies both the wood and the tuning-pin heights.
      const neck=x=>2.467-.429*sin(3.611*x+.373)
      const shoulder=Array.from({length:19},(_,j)=>{
        const x=-.917+j*.101
        return [x,neck(x),0]
      })
      part(tube(shoulder,.125,8,32),oak,0,0,0,1)
      part(tube(shoulder,.026,6,32),gold,0,.055,.113,1)
      part(taper,ebony,-.892,1.393,0,.129,2.248,.124)
      part(k.pinnacle,bronze,-.899,2.39,0,.128,.447,.132)
      for(const y of [.35,.524,1.934,2.254])rod(-.894,y,0,.146,.094,gold)
      box(-.528,.385,0,.817,.227,.379,oak)
      part(taper,oak,.328,1.301,0,.184,2.267,.18,-.511)
      part(taper,bronze,.339,1.295,.159,.078,2.273,.068,-.511)
      part(tube([[.752,2.068,0],[.891,2.294,0],[.942,2.448,0],[.893,neck(.893),0]],.11,7,12),oak,0,0,0,1)
      for(let i=0;i<16;i++){
        const x=-.773+i*.097,lo=Math.max(.459,.707+x*1.777),hi=neck(x)
        rod(x,(lo+hi)*.5,0,.012,hi-lo,i%7===0?red:i%7===3?blue:gold)
        rod(x,hi,0,.031,.309,bronze,0,half)
        part(gem,wax,x,hi,.17,.043)
      }
      for(const s of sides)part(k.volute,gold,.008,.339,.181,.724,.418,.081,0,0,s<0?PI:0)
      part(k.moon,gold,-.535,2.917,0,.218,.23,.084,.674)
      rim(.893,neck(.893),0,.176)
      part(gem,red,.893,neck(.893),0,.09,.182,.069)
      break
    }
    case 'portrait':
    case 'frame':
      for(let j=0;j<(key==='portrait'?1:2);j++){
        const x=j*.456-.218,h=2.643-j*.68,z=j*.22-.104
        for(const s of sides){
          box(x+s*.829,h*.5,z,.162,h,.166,bronze)
          box(x+s*.746,h*.5,z+.079,.041,h,.061,gold)
          box(x,h*.5+s*(h*.5-.067),z,1.757,.143,.171,gold)
          star(x+s*.826,h-.11,z+.096,.116)
        }
        if(key==='portrait'){
          // The surviving stone cameo is mounted over the cracked sky panel.
          part(plane,0xb5afa7,x,h*.5,z,1.516,h-.23,1,0,0,0,m.artworks[2])
          part(hoop,gold,x,1.47,z+.034,.632,.957,.189)
          part(sphere,0x392434,x,1.576,z+.051,.55,.769,.049)
          part(sphere,bronze,x,1.684,z+.086,.292,.418,.143)
          part(k.crownMark,gold,x,1.916,z+.149,.326,.322,.063)
          part(k.helm,0xd9c8ac,x,1.568,z+.179,.158,.286,.077)
          part(k.gorget,bronze,x,1.359,z+.132,.122,.112,.035)
          part(k.cuirass,0x82715f,x,.665,z+.118,.113,.127,.035)
          for(const s of sides){
            part(k.pauldron,gold,x+s*.342,1.187,z+.118,.091,.121,.037,s*.221)
            part(k.moonLeaf,bronze,x+.169*s,.253,z+.012,.447,.733,.059,0,0,s<0?PI:0)
          }
          part(gem,red,x,1.134,z+.209,.057,.121,.032)
        }
        for(const s of sides){
          part(k.volute,bronze,x+s*.797,h-.273,z+.082,.346,.303,.06,0,0,s>0?PI:0)
          for(let j=0;j<7;j++)part(gem,bronze,x+s*.826,(j+1)*h/9,z+.092,.042)
        }
        part(k.crownMark,gold,x,h-.082,z+.056,.398,.326,.086)
      }
      break
    case 'cistern':
      for(const s of sides){
        box(s*.806,.549,0,.247,1.105,1.264,slate)
        for(const h of [.154,.683,.975])box(.805*s,h,0,.382,.114,1.394,bronze)
        for(const k of sides)part(gem,gold,s*.816,.672,k*.712,.087)
        box(0,1.263,s*.578,2.917,.607,.152,0x3a646b)
        box(0,1.574,s*.578,3.036,.086,.218,bronze)
        box(s*1.417,1.274,0,.148,.588,1.118,0x3a646b)
        box(s*1.417,1.574,0,.221,.086,1.387,gold)
        rod(s*1.012,1.738,-.483,.127,1.063,bronze)
        rod(s*1.012,2.211,-.204,.131,.691,bronze,0,half)
        rod(s*1.012,1.824,.092,.041,.674,frost)
        for(const r of [.148,.23,.31])rim(1.012*s,1.481,.1,r,silver,half)
      }
      box(0,1.455,0,2.788,.038,1.106,0x5296ae)
      for(let i=-4;i<=4;i++)part(gem,gold,.294*i,1.274,.667,.07,.168,.048)
      break
    case 'corbel':
    case 'gargoyle':{
      const water=key==='gargoyle'
      // The spouts and wind-eaters share one cast, with a different base.
      if(water){
        foot(2.043,.416)
        part(bowl,slate,0,.393,.199,1.059,.837,.893)
        part(drum,frost,0,.879,.201,.987,.052,.819)
        part(hoop,gold,0,.914,.199,1.066,.887,1,0,half)
      }else{
        part(k.plinth,slate,0,0,-.649,.737,.358,.614)
        part(k.plinth,iron,0,1.748,-.339,.637,.177,.682)
        for(const s of sides){
          part(k.volute,bronze,s*.12,1.831,-.064,.824,1.107,.153,0,0,s<0?PI:0)
          part(k.pinnacle,iron,.312*s,3.103,-.668,.166,1.05,.217)
        }
        part(k.pennon,red,0,.316,-.085,.392,1.344,.271)
        moon(0,1.139,.032,.211)
      }
      part(k.clusteredPier,slate,0,.187,-.662,.427,3.404,.415)
      for(const h of [.541,1.21,2.193,3.166])rod(0,h,-.651,.469,.077,bronze)
      part(k.abacus,iron,0,3.188,-.662,.501,.309,.489)
      part(sphere,bronze,0,2.418,-.313,.458,.477,.642)
      part(k.ravenBill,bronze,0,2.396,.125,.449,.498,.461)
      part(k.ravenBill,iron,0,2.097,.074,.35,.218,.379,PI)
      for(const s of sides){
        part(s<0?k.leftBatWing:k.batWing,0x526268,s*.246,2.557,-.523,.774,1.229,.478)
        part(s<0?k.leftBatHem:k.batHem,gold,s*.246,2.557,-.489,.775,1.229,.478)
        part(k.thorn,bronze,.237*s,2.705,-.262,.356,.984,.491,-s*.461,0,s<0?PI:0)
        part(k.escutcheon,iron,s*.226,2.463,.162,.139,.238,.079,s*-.737)
        light(.226*s,2.541,.214,.063,.061,ruby)
        for(let i=0;i<3;i++)part(cap,wax,.244*s,2.233,.039+i*.103,.048,.236-.033*i,.052,PI)
      }
      if(!water)break
      rod(0,1.535,.307,.059,1.223,0x64a6bc)
      for(let i=0;i<5;i++)light(.042*sin(i),1.105+.221*i,.334,.053,.081,ice)
      for(const r of [.218,.381])rim(0,.935,.292,r,silver,half)
      break
    }
    case 'well':
    case 'basin':
    case 'font':{
      foot(1.842,.358)
      part(k.basin,slate,0,.296,0,.913,.727,.496)
      const stream=key==='font'?red:frost,spark=key==='font'?ruby:ice
      part(drum,stream,0,.886,0,.939,.051,.469)
      if(key==='well'){
        // Eight stones around a hollow rim, rope drum, bail and pail.
        for(let j=0;j<8;j++){
          const a=j*PI/4,x=sin(a)*.944,z=cos(a)*.416
          const w=.82*Math.hypot(.944*cos(a),.416*sin(a)),angle=Math.atan2(.416*sin(a),.944*cos(a))
          part(cube,slate,x,.708,z,w,.623,.176,0,0,angle)
          part(cube,bronze,x,1.024,z,w,.069,.19,0,0,angle)
        }
        frame(2.089,2.807,-.151)
        spool(0,2.403,0,.211,1.901,half)
        chain(0,1.759,.084,.669)
        part(arc,bronze,0,1.483,.082,.248,.166,.887)
        part(taper,oak,0,1.319,.082,.248,.409,.249,PI)
        for(const y of [1.147,1.485])rim(0,y,.084,y>1.4?.251:.203,bronze,half)
      }else{
        part(taper,slate,0,.564,0,.461,.693,.349)
        part(hoop,bronze,0,.485,0,.489,.372,.541,0,half)
        part(hoop,bronze,0,.892,0,1.083,.584,.627,0,half)
        for(let j=0;j<12;j++){
          const a=j*PI/6,x=1.093*sin(a),z=.594*cos(a)
          part(gem,gold,x,.911,z,.072,.109,.072)
          if(j%3)continue
          part(k.escutcheon,bronze,.932*x,.686,.957*z,.161,.209,.076,0,0,a)
          part(gem,key==='font'?red:blue,x*.985,.844,z*.989,.052,.096,.054)
        }
        rod(0,1.478,-.416,.114,1.583,bronze)
        for(const s of sides){
          part(k.volute,gold,0,1.08,-.221,.585,.709,.166,0,0,s<0?PI:0)
          part(k.thorn,bronze,.158*s,1.453,-.312,.311,.786,.159,0,0,s<0?PI:0)
        }
        rod(0,2.196,-.203,.102,.538,gold,0,half)
        part(k.ravenBill,bronze,0,2.173,.011,.182,.258,.149)
        for(const s of sides)part(gem,spark,.128*s,2.221,-.084,.033,.055,.044,0,0,0,m.glow)
        rod(0,1.523,.047,.033,1.257,stream)
        for(let j=0;j<4;j++)light(0,1.077+j*.243,.037,.063,.119,spark)
      }
      break
    }
    case 'crown':
      foot(1.747,1.656)
      for(const s of sides){
        part(k.clusteredPier,bronze,s*.662,.134,.409,.076,1.427,.084)
        part(k.pennon,red,s*.521,.382,.473,.103,.978,.163)
      }
      moon(0,.947,.571,.247)
      rod(0,1.766,0,.663,.159,ebony)
      part(bowl,0x771423,0,1.838,0,.544,.774,.523)
      rod(0,2.071,0,.623,.452,bronze)
      for(let j=0;j<12;j++){
        const a=j*PI/6,x=.589*cos(a),z=.589*sin(a),h=j%3?.354:.709
        part(cap,gold,x,2.224+h*.5,z,.181,h,.181)
        part(gem,j%3?red:0xda3048,x,2.256+h,z,.081,.133,.081)
        part(gem,j%2?red:blue,x*1.068,2.076,z*1.068,.083,.113,.085)
      }
      for(const y of [1.934,2.217])rim(0,y,0,.626,gold,half)
      break
    case 'bower':
      for(const s of sides){
        part(arc,0x3e6352,0,.408,s*.263,1.145,1.739,1.34)
        for(let j=0;j<14;j++){
          const a=PI*j/13,x=1.041*cos(a),y=.649+2.817*sin(a),z=.311*s
          part(k.moonLeaf,j%2?0x40714a:0x477e58,x,y,z,.234,.463,.091,PI-j*.48,0,s>0?0:PI)
          if(j%2===0)continue
          for(let t=0;t<6;t++){
            const p=t*PI/3
            part(gem,t%2?red:0xd5384d,x+.107*cos(p),y+.088*sin(p),z+s*.047,.132,.085,.113,p)
          }
          part(gem,gold,x,y,z+s*.132,.053)
        }
        for(const h of [1.117,1.916,2.499])box(0,h,s*.23,1.813,.044,.059,bronze)
      }
      // The flower bed forms the bottom of the garden trellis.
    case 'rose':
      foot(2.186,.528)
      box(0,.567,0,2.19,.093,.992,ebony)
      for(const s of sides){
        box(0,.572,s*.492,2.212,.137,.047,bronze)
        for(let j=-6;j<=6;j++){
          const x=j*.165
          part(k.moonLeaf,j%2?0x396456:0x578452,x,.578,s*.312,.197,.281+.093*cos(j),.067,j*.367,-s*.291,j%2?0:PI)
        }
      }
      for(let i=-3;i<=3;i++){
        const x=i*.307,y=1.31+.32*cos(i*4),z=.25*sin(i*3)
        rod(x,(y+.485)*.5,z,.024,y-.484,0x487260)
        for(const s of sides)part(gem,0x416052,x+s*.093,.477+(y-.477)*.55,z,.067,.189,.072,-s*.833)
        for(let j=0;j<6;j++){
          const a=j*PI/3
          part(gem,j%2?red:0xe34a51,x+.095*cos(a),y+.086*sin(a),z,.084,.152,.114,a)
        }
        part(gem,gold,x,y,z+.109,.061)
        part(gem,0x731935,x,y,z+.147,.042,.059,.046)
        for(const s of sides)part(k.moonLeaf,0x43704f,x,(y+.423)*.5,z,.256,.363,.09,-s*.432,0,s<0?PI:0)
      }
      break
    case 'silverurn':
    case 'urn':
      for(const s of sides){
        const x=.527*s,r=1.45+.267*s
        part(k.urn,key==='silverurn'?silver:s===1?blue:slate,x,0,0,r,r*1.542,r)
        if(key==='silverurn'){
          for(const y of [.589,.756])rod(x,r*y,0,r*.155,.067,iron)
          box(x,r*.701,r*.157,.094,r*.294,.037,red)
          part(drum,red,x,r*.612,r*.166,.107,.059,.107,0,half)
          star(x,r*.612,r*.166+.036,.072)
        }
        rod(x,r*.919,0,r*.209,.101,gold)
        part(gem,bronze,x,r*.953+.103,0,.087,.186,.087)
        for(const t of sides)rim(x+t*r*.209,r*.592,0,.143,bronze)
      }
      break
    case 'throne':{
      recess(1.079,4.811)
      part(k.pennon,0x5c1022,0,.56,-.067,.798,3.637,.461)
      const cushion=grid(20,14,(u,v)=>[(u-.5)*1.414,.96+v*(2.588-.254*Math.abs(2*u-1)),
        .039+.051*sin(PI*u)+.021*cos(PI*8*u)*cos(PI*14*v)])
      part(cushion,red,0,0,0,1,1,1)
      for(let j=0;j<7;j++){
        for(let i=-2;i<=2;i++){
          const x=(i+j%2*.5)*.281
          if(Math.abs(x)>.64)continue
          part(gem,gold,x,1.28+j*.299,.087-.06*x*x,.027,.035,.036)
        }
      }
      part(k.crownMark,gold,0,3.627,.031,.644,.528,.104)
      part(gem,red,0,4.176,.037,.117,.241,.087)
      for(let j=0;j<3;j++){
        const w=1.332-.071*j,d=.767-.11*j
        part(k.plinth,iron,0,j*.159,.114,w,.144,d)
        part(k.plinth,bronze,0,j*.159+.133,.114,w+.013,.025,d+.013)
        box(0,j*.159+.071,.114+d,.862,.124,.032,red)
      }
      part(k.plinth,ebony,0,.467,0,1.053,.412,.57)
      part(k.plinth,bronze,0,.875,0,1.076,.057,.594)
      box(0,1.014,.071,1.662,.168,1.029,0x741730)
      for(const s of sides){
        const shaft=s*.86
        for(let i=0;i<4;i++){
          const a=-s*(.273+i*.183)
          part(s<0?k.leftPinion:k.pinion,i%2?gold:bronze,shaft,1.624+.153*i,-.128,.241,2.639-.543*i,.229,a)
        }
        pole(shaft,3.453,-.081,.093,bronze)
        part(k.pinnacle,gold,shaft,3.376,-.081,.121,.842,.125)
        box(shaft,1.583,.245,.192,.167,.843,bronze)
        box(shaft,1.647,.254,.213,.042,.854,gold)
        rod(shaft,1.046,.512,.089,.972,iron)
        for(const y of [.757,1.453])rod(shaft,y,.512,.124,.075,gold)
        part(k.ravenBill,gold,shaft,1.531,.633,.237,.249,.168)
        part(k.garnet,red,shaft,1.643,.521,.138,.277,.119)
        part(k.volute,gold,shaft,1.042,.514,.418,.443,.127,0,0,s>0?PI:0)
      }
      break
    }
    case 'hourglass':
      foot(1.541,.494)
      for(const s of sides){
        for(const t of sides){
          const x=s*.611,z=.312*t
          rod(x,1.778,z,.059,2.513,bronze)
          part(k.clusteredPier,gold,x,.627,z,.072,2.296,.071)
          for(const y of [.657,2.916])rod(x,y,z,.113,.119,gold)
        }
        const y=1.777+s*1.166
        rod(0,y,0,.777,.147,ebony)
        for(const t of sides)rim(0,y+t*.077,0,.741,gold,half)
        const bulb=lathe([[0,.058],[.137,.089],[.642,.455],[.832,.554],[1.037,.496],[1.103,.412],[1.109,0]])
        part(bulb,s<0?0xa36e3c:0x416882,0,1.777,0,1,1,.827,s<0?PI:0)
        for(const t of sides){
          const edge=tube([[.061*t,0,0],[.111*t,.191,0],[.461*t,.631,0],[.554*t,.872,0],[.44*t,1.105,0]],.022,5,13)
          part(edge,silver,0,1.777,.052,1,1,.826,s<0?PI:0)
        }
        part(cap,gold,0,1.777+s*.679,.231,.357,.812,.243,s>0?PI:0)
      }
      rod(0,1.777,.097,.034,.742,wax)
      part(k.lampBell,bronze,0,3.007,0,1,.921,1)
      part(gem,gold,0,3.418,0,.112,.178,.112)
      break
    case 'arrow':
      // The existing post and plaques remain solid fixtures, without directional arrowheads.
      part(k.plinth,slate,0,0,0,.386,.195,.276)
      part(k.abacus,bronze,0,.187,0,.268,.089,.209)
      rod(0,.376,0,.124,.211,iron)
      pole(0,2.659)
      for(const s of sides){
        box(0,1.786+s*.34,.102,1.826,.48,.195,ebony)
        box(0,1.786+s*.34,.205,1.732,.391,.022,s>0?0x7d2032:blue)
        for(const t of sides){
          box(0,1.786+s*.34+t*.224,.217,1.862,.046,.046,gold)
          part(gem,bronze,-s*.799,1.786+s*.34+t*.112,.226,.047)
        }
        star(0,1.786+s*.336,.223,.13)
      }
      break
    case 'barricade':
      for(let j=-4;j<=4;j++){
        const x=j*.266,h=1.109+.074*sin(4*j)
        box(x,.109+h/2,-.129,.252,h,.159,j%2?oak:ebony)
        for(const y of [.247,1.086])part(gem,bronze,x,y,-.027,.054)
      }
      for(const s of sides){
        box(.931*s,.091,0,.407,.182,.951,iron)
        box(0,.19+(s+1)*.479,-.035,2.414,.133,.142,bronze)
      }
      for(const x of [-.952,-.476,0,.476,.952]){
        const length=1.934-.217*Math.abs(x)
        part(cube,oak,x,length*.5,.057,.169,length,.162,0,.224)
        part(cap,iron,x,length+.101,.057+length*.114,.131,.318,.131,0,.224)
        for(const d of [.73,.913])part(cube,bronze,x,d*length,.057+(d-.5)*length*.227,.188,.076,.181,0,.224)
        part(gem,gold,x,length*.734,length*.052+.141,.042)
      }
      for(const s of sides){
        box(0,.809,.176+s*.082,2.565,.193,.113,ebony,s*.387)
        for(const t of sides)part(gem,gold,s*.917,.807+t*.379,.319,.061)
      }
      break
    case 'tent':
      for(const s of sides){
        pole(s*1.159,2.509)
        // Joined fly sheets over the ridge, brass ferrules and guy lines.
        part(cube,0xd4ad7b,0,2.209,s*.308,2.524,.038,.894,0,s*.803)
        box(0,1.884,s*.624,2.544,.109,.082,ebony)
        for(let j=-4;j<=4;j++){
          part(k.pennon,j%2?red:wax,j*.279,1.702,s*.642,.122,.206,.114)
          part(gem,gold,j*.279,1.879,s*.667,.036)
        }
        part(tube([[s*1.12,2.524,0],[s*1.195,1.897,.603],[s*1.224,.148,.496]],.023),bronze,0,0,0,1)
        for(const x of [-.78,0,.78])part(cube,bronze,x,2.226,s*.312,.034,.032,.913,0,s*.803)
        box(0,.367,s*.356,2.134,.123,.13,ebony)
        for(const t of sides)box(s*.936,.231,t*.298,.096,.463,.091,oak)
      }
      box(0,.493,0,2.136,.174,.846,red)
      part(k.slab,wax,-.722,.641,0,.488,.177,.708)
      for(let j=0;j<4;j++)box(.321+.131*j,.543,.076,.137,.111,.864,j%2?0x722937:0xa44736)
      part(cloth,0xb69670,0,.483,-.449,2.287,1.512,.72)
      rod(.831,.748,0,.122,.712,0xb98961,0,half)
      for(const s of sides)rim(.831,.748,.271*s,.127,ebony)
      rod(0,2.524,0,.066,2.613,bronze,half)
      break
    case 'pinnacle':
      foot(1.516,.367)
      part(k.clusteredPier,slate,0,.365,0,.417,2.097,.416)
      part(k.pinnacle,slate,0,2.348,0,.478,2.914,.497)
      for(const s of sides){
        const x=.621*s
        part(k.pinnacle,silver,x,.178,0,.196,2.536,.192)
        part(gem,gold,x,2.692,0,.057,.164,.059)
        box(.37*s,1.164,.289,.089,1.894,.083,bronze)
      }
      for(const y of [.381,.696,2.169,2.445])rod(0,y,0,.507,.097,bronze)
      for(let j=0;j<4;j++){
        const a=j*half,x=sin(a),z=cos(a)
        part(k.ogive,iron,x*.442,.914,z*.442,.229,1.163,.062,0,0,a)
        part(k.giltRib,gold,x*.457,.911,z*.457,.23,1.171,.045,0,0,a)
        light(x*.475,1.442,z*.475,.075,.374)
        part(k.thorn,bronze,x*.351,2.234,z*.351,.15,.802,.217,0,0,a)
      }
      part(gem,gold,0,5.261,0,.089,.249,.1)
      break
    case 'funnel':
    case 'spillway':
    case 'gutter':
      for(const s of sides){
        const x=.811*s
        box(x,.473,0,.248,.946,.672,slate)
        for(const y of [.076,.782]){
          box(x,y,0,.396,.143,.753,iron)
          box(x,y+.067,0,.412,.027,.765,gold)
        }
        for(const k of sides)box(x+k*.184,.605,0,.076,.582,.348,bronze,k*-.721)
        box(0,1.038,s*.312,2.63,.385,.077,bronze)
        box(0,1.256,s*.312,2.657,.081,.12,gold)
      }
      box(0,.913,0,2.63,.081,.61,iron)
      box(0,1.079,0,2.61,.019,.552,key==='spillway'?red:0x4c94ac)
      for(let j=-3;j<=3;j++){
        for(const s of sides)part(gem,gold,j*.383,1.101,s*.349,.048,.082,.044)
        box(j*.386,1.092,.099*sin(j),.281,.016,.041,key==='spillway'?0xe96562:frost,.015)
      }
      for(const s of sides){
        part(k.grilleSpike,bronze,s*.809,.096,.356,.819,1.698,.364)
        box(s*1.303,1.045,0,.057,.386,.657,0x407276)
        box(s*1.303,1.249,0,.077,.079,.721,gold)
        part(k.lancetHood,bronze,s*.811,.534,.413,.291,.487,.067)
        part(k.garnet,blue,s*.811,.552,.413,.093,.247,.081)
        // The inlet drops into the open trough from its high end.
        if(s>0)continue
        rod(-1.207,1.354,-.201,.087,.561,bronze)
        rod(-1.031,1.645,-.201,.077,.469,bronze,half)
        rod(-.849,1.558,-.201,.074,.176,bronze)
        for(const y of [1.267,1.547])rod(-1.207,y,-.201,.099,.063,gold)
        for(const y of [1.166,1.29,1.405])light(-.849,y,-.201,.038,.057,key==='spillway'?ruby:ice)
      }
      if(key==='spillway'){
        // Wine weeps through the seam under the lip, between the trestles.
        for(let j=-2;j<=2;j++){
          const x=-.379+.074*j,h=.323+.191*sin(j*2.614)
          box(x,1.232-h/2,.384,.072,h,.025,0x871333)
          part(sphere,red,x,1.232-h,.388,.037,.071,.028)
        }
      }
      if(key==='funnel'){
        // A rolled copper rim, a hollow throat and a goose-neck outlet.
        const cone=lathe([[0,.137],[.237,.151],[.779,.579],[.862,.602],[.923,.602],
          [.923,.532],[.829,.526],[.268,.092],[0,.09]])
        part(cone,bronze,.58,1.534,0,1)
        rim(.58,2.457,0,.59,gold,half)
        for(const x of [.102,1.058]){
          rod(x,1.72,-.189,.049,1.154,iron)
          rod(x,1.766,-.189,.077,.09,gold)
        }
        part(tube([[.58,1.653,0],[.582,1.491,0],[.366,1.476,0],[.366,1.366,0]],.095),bronze,0,0,0,1)
        for(const y of [1.14,1.277])light(.366,y,0,.049,.089,ice)
      }
      break
    case 'mortar':{
      // Deep stone cup, crushed berries and a brass-capped pestle.
      const stone=lathe([[0,.583],[.112,.619],[.26,.479],[.692,.779],[.749,.84],[.87,.85],
        [.898,.721],[.721,.689],[.336,.289],[.304,0]])
      part(k.plinth,iron,0,0,0,.971,.173,.934)
      part(k.plinth,slate,0,.173,0,.862,.633,.862)
      part(k.plinth,bronze,0,.804,0,.946,.094,.946)
      part(stone,slate,0,.898,0,1)
      for(const [y,r] of [[1.013,.614],[1.623,.81]])rim(0,y,0,r,bronze,half)
      for(let j=0;j<13;j++){
        const a=j*2.4
        part(sphere,j%3?0x671334:red,-.095+.271*sin(a),1.433+.053*cos(7*a),.318*cos(a),.122,.117,.108)
      }
      for(const s of sides){
        rim(s*.872,1.463,0,.226)
        box(s*.772,1.574,0,.291,.111,.109,bronze)
        part(k.escutcheon,red,0,.29,s*.867,.317,.432,.082,0,0,s<0?PI:0)
        part(gem,gold,0,.54,s*.924,.091,.176,.074)
      }
      part(sphere,iron,.198,1.489,-.162,.192,.253,.173,-.563)
      rod(.524,2.014,-.162,.092,1.286,ebony,-.563)
      for(const t of [-.426,.451,.529])rod(.524+t*.534,2.014+t*.846,-.162,.142,.066,bronze,-.563)
      break
    }
    case 'anvil':
      foot(1.326,.651,oak)
      part(k.plinth,iron,0,.647,0,.536,.141,.269)
      box(0,.951,0,.543,.366,.381,iron)
      part(k.slab,slate,0,1.209,0,1.188,.233,.534)
      part(cap,slate,-.877,1.213,0,.198,.711,.229,half)
      box(.491,1.446,0,.373,.249,.26,iron)
      rod(.019,1.431,0,.057,.703,oak,half)
      for(const s of sides){
        rod(-.196+s*.027,.942,.452,.031,.889,iron,.342*s)
        box(-.168+s*.116,.583,.459,.056,.194,.072,bronze,.562*s)
      }
      box(0,.418,0,1.369,.052,1.041,bronze)
      part(gem,gold,-.208,1.031,.494,.065)
      box(-.214,1.272,.363,.499,.046,.243,iron)
      break
    case 'perch':{
      for(const s of sides){
        box(s*.82,.115,0,.269,.233,1.391,iron)
        pole(s*.82,2.087,0,.096,oak)
        box(s*.821,.831,0,.283,.101,.263,bronze)
        box(s*.432,1.237,0,.093,1.11,.093,oak,s*.775)
      }
      rod(0,1.746,0,.104,2.352,ebony,half)
      const bird=rings([[0,.059,.077,-.135],[.132,.201,.24,-.069],[.373,.241,.331,.009],
        [.52,.191,.259,.103],[.627,.151,.169,.155],[.736,.19,.209,.182],[.859,.127,.159,.157],[.926,.008,.008,.145]],14,17)
      for(const s of sides){
        // The pair scans opposite ends of the walk. Rotate the whole cast
        // around its feet so the bill and tail stay on the same axis.
        const yaw=s<0?-.973:2.245,x=s*.443
        function cast(g,c,u,h,z,w,d=w,l=w,rz=0,rx=0,ry=0){
          part(g,c,x+u*cos(yaw)+z*sin(yaw),1.852+h,z*cos(yaw)-u*sin(yaw),w,d,l,rz,rx,yaw+ry)
        }
        cast(bird,0x253149,0,.135,0,1)
        cast(k.ravenBill,0x916437,0,.847,.313,.187,.131,.186)
        cast(k.ravenBill,0x4b3334,0,.883,.317,.168,.052,.14,PI)
        for(let j=-1;j<=1;j++)cast(k.pinion,0x222e47,.055*j,.434,-.148,.041,.62,.111,-j*.139,-2.179)
        for(const a of sides){
          cast(drum,bronze,a*.097,.108,0,.033,.273,.033,0,-.236)
          for(let j=-1;j<=1;j++)cast(k.ravenBill,bronze,a*.097+j*.036,-.041,.063,.036,.068,.072,0,0,j*.263)
          cast(sphere,gold,a*.135,.913,.298,.042)
          cast(gem,iron,a*.145,.917,.321,.03)
          cast(gem,silver,a*.149,.923,.339,.01)
          for(let j=0;j<5;j++){
            const u=a*(.206+.016*sin(j*.811))
            cast(k.escutcheon,j%2?0x303952:0x38466a,u,.134+.059*j,-.462+.067*j,.083,.491,.077,.043*a,.93,a*half)
            cast(k.pinion,j%2?0x435473:0x253652,u,.182-.045*j,-.471+.051*j,.055,.494,.094,-a*.068,1.078)
          }
        }
      }
      break
    }
    case 'cage':
      foot(1.437,.518)
      for(const y of [.569,2.025])rim(0,y,0,.642,bronze,half)
      for(let i=0;i<12;i++){
        const a=i*PI/6
        rod(.632*sin(a),1.282,.632*cos(a),.028,1.475,gold)
        if(i<6)part(arc,bronze,0,2.02,0,.687,.343,.613,0,0,a)
      }
      rod(0,1.089,0,.044,1.296,oak,half)
      rod(0,.543,0,.642,.096,ebony)
      for(const y of [.686,1.9])rim(0,y,0,.641,bronze,half)
      box(0,1.283,.634,.447,.117,.095,bronze)
      part(k.escutcheon,blue,0,1.049,.684,.146,.372,.051)
      star(0,1.247,.677,.082)
      for(const s of sides)rod(s*.176,1.285,.618,.046,1.442,bronze)
      rim(0,2.766,0,.121)
      break
    case 'nest':
      foot(1.702,.669)
      part(bowl,ebony,0,.561,0,.823,.646,.533)
      for(let i=0;i<7;i++){
        const points=[]
        for(let j=0;j<=18;j++){
          const a=j*tau/17+i*.899,r=.497+.052*i+.054*sin(3*a+i)
          points.push([r*cos(a),.688+i*.055+.042*cos(4*a+i),r*.711*sin(a)])
        }
        part(tube(points,.039,5,28),[oak,ebony,0xa1673f][i%3],0,0,0,1)
      }
      for(let j=0;j<21;j++){
        const a=j*tau/21,x=.714*cos(a),z=.496*sin(a)
        part(k.moonLeaf,j%3?0x926133:0xc49860,x,.762,z,.114,.533,.071,.625,0,-a)
      }
      for(const s of [-1,0,1]){
        const x=s*.327,z=s?.157:-.18
        part(sphere,s?0xe2cfaa:0x97bfc5,x,1.021,z,.213,.298,.191,s*-.21)
        for(let j=0;j<6;j++)part(gem,0x9a8367,x+.133*sin(4*j),1.089+.072*cos(j),z+.169*Math.abs(cos(4*j)),.021)
      }
      break
    case 'bucket':
      for(const s of sides){
        const x=s*.564
        part(taper,oak,x,.391,0,.391,.763,.391,PI)
        rim(x,.696,0,.397,bronze,half)
        rim(x,.126,0,.331,iron,half)
        part(arc,iron,x,.759,0,.419,.263,.612)
        box(x,1.215,0,.282,.072,.076,oak)
        for(const t of sides){
          rod(x+t*.377,.746,0,.051,.108,gold,half)
          rim(x+t*.376,.742,0,.063,bronze)
        }
        rod(x,.778,0,.353,.038,s===1?frost:ebony)
        for(let i=-2;i<=2;i++){
          const angle=i*.56
          part(cube,ebony,x+.35*sin(angle),.397,.35*cos(angle),.018,.716,.022,0,.127,angle)
        }
      }
      spool(0,.172,.439,.157,.262)
      break
    case 'buttress':{
      // Four rib ends rise from pinned sockets and bend into the bay.
      const rib=rings([[0,.237,.259,-.442],[.338,.303,.286,-.442],[1.274,.261,.25,-.403],
        [2.314,.181,.208,-.215],[3.064,.111,.149,.042],[3.53,.061,.083,.437],[3.794,.007,.012,.841]],10,18)
      box(0,.141,-.387,3.623,.282,.856,slate)
      box(0,.256,-.387,3.689,.053,.894,bronze)
      for(let i=0;i<4;i++){
        const x=-1.332+.888*i,h=1.128-.094*i
        part(rib,i%2?0xbab1aa:0xddd0b3,x,.312,0,1,h,1)
        rod(x,.497,-.437,.394,.443,iron)
        for(const y of [.334,.592,.729])rod(x,y,-.437,.404,.071,bronze)
        for(let j=-2;j<=2;j++)part(gem,gold,x+.391*sin(.591*j),.472,-.437+.391*cos(.591*j),.041,.074,.041)
        part(k.escutcheon,bronze,x,.723,-.127,.161,.418,.084)
        star(x,.941,-.093,.091)
        for(const y of [1.26,1.363])rod(x,.302+y*h,-.397,.273,.058,gold)
      }
      break
    }
    case 'antler':{
      // The fossil sweeps east. Separate antler tines branch from its
      // outer curve instead of repeating the pointed ribs of the aviary.
      const horn=rings([[0,.283,.27,0,0],[.49,.366,.313,0,.061],[1.33,.306,.241,0,.22],
        [2.109,.218,.162,0,.536],[2.726,.145,.096,0,1.037],[3.147,.053,.04,0,1.552],[3.282,.001,.001,0,1.851]],12,24)
      const tine=rings([[0,.111,.132,0,0],[.277,.103,.121,0,-.083],[.703,.051,.065,0,-.057],[1,.001,.001,0,.097]],9,12)
      foot(1.581,.61,slate,-.631)
      rod(-.631,.774,0,.46,.359,iron)
      part(horn,wax,-.631,.849,0,1,1.14,1)
      for(const h of [.641,.856,1.069,1.263])rod(-.638+.033*h,h,0,.442,.067,gold,-.083)
      for(let j=0;j<3;j++){
        const x=[-.593,-.306,.123][j],y=2.357+j*.652
        part(tine,wax,x,y,-.047,1,1.243-j*.179,1,.376-j*.101)
        for(const s of sides)part(gem,bronze,x+.187,y,s*(.225-.046*j),.047,.091,.042)
      }
      for(const s of sides){
        part(tube([[-.613,1.36,.338*s],[-.413,2.266,.258*s],[-.089,3.219,.19*s],[.392,3.932,.094*s],[.947,4.406,.031*s]],.024),bronze,0,0,0,1)
        star(-.619,.784,s*.429,.13)
      }
      break
    }
    case 'ribwall':{
      // Four separate ribs curve out over the black masonry of the landing.
      const rib=rings([[0,.212,.198,0],[.252,.263,.234,0],[1.82,.197,.181,-.097],
        [2.576,.157,.155,.056],[3.222,.121,.142,.437],[3.658,.062,.098,.893],
        [3.824,.003,.006,1.236]],9,22)
      for(let j=0;j<4;j++){
        const x=(j-1.5)*1.129,h=1.153-j*.097
        box(x,.161,0,.882,.322,.902,iron)
        box(x,.334,0,.942,.089,.956,bronze)
        rod(x,.532,0,.37,.317,slate)
        part(rib,wax,x,.595,0,1,h,1)
        for(const y of [.647,.881,.96])rod(x,y,0,.301,.061,gold)
        part(k.escutcheon,iron,x,.131,.479,.138,.204,.047)
        star(x,.214,.517,.088)
      }
      break
    }
    case 'talon':
    case 'fang':
    case 'rib':
      for(const s of key==='talon'?[-1]:sides){
        const x=s*.879
        part(k.plinth,iron,x,0,0,.411,.381,.488)
        for(const y of [.081,.323])part(k.plinth,bronze,x,y,0,.421,.049,.503)
        part(k.escutcheon,slate,x,.071,.51,.162,.308,.061)
        star(x,.188,.534,.085)
        for(let j=0;j<(key==='rib'?3:1);j++){
          const y=key==='rib'?2.582-j*.618:2.691
          const tusk=rings([[0,.194,.193,0,0],[.301,.231,.221,0,0],[.81,.162,.153,0,-s*.111],[1.36,.083,.069,0,-s*.442],[1.58,.004,.006,0,-s*.752]],8,10)
          part(tusk,wax,x,.361,j*.279-.202,1,y/1.58,.631)
        }
        rod(x,.431,-.071,.31,.168,gold)
        for(let j=0;j<3;j++)rod(x-s*.018*j,.54+j*.101,-.202,.233,.04,j===1?iron:bronze)
        for(let j=0;j<6;j++){
          const a=j*tau/6
          part(gem,gold,x+.23*sin(a),.799,-.202+.211*cos(a),.037,.152,.036)
        }
      }
      break
    case 'cask':
      for(const s of sides){
        box(s*.547,.078,0,.976,.156,1.194,ebony)
        cask(s*.557,.697,.542)
      }
      cask(0,1.656,.531)
      break
    case 'arch':
      // An open lancet sits on a solid sill. The little cusps trace the
      // springing of the arch without masking the moon or the skyline.
      box(0,.071,0,2.533,.142,.823,slate)
      box(0,.157,0,2.518,.062,.849,bronze)
      for(let j=-4;j<=4;j++){
        const x=j*.209
        part(k.clusteredPier,slate,x,.173,0,.057,.581,.067)
        rod(x,.693,0,.074,.092,bronze)
      }
      box(0,.789,0,2.413,.127,.414,slate)
      box(0,.876,0,2.428,.047,.421,gold)
      part(k.archivolt,slate,0,.184,.153,1.057,3.92,.306)
      part(k.giltRib,gold,0,.177,.167,1.06,3.934,.026)
      part(k.giltRib,bronze,0,.199,.08,.988,3.731,.174)
      for(const s of sides){
        const x=1.067*s
        part(k.clusteredPier,slate,x,.179,0,.148,2.637,.148)
        part(k.pinnacle,slate,x,2.816,0,.163,1.001,.169)
        for(const h of [.325,.927,2.544,2.757])part(k.abacus,bronze,x,h,0,.176,.066,.18)
        part(gem,gold,x,3.858,0,.069,.163,.073)
        part(k.volute,bronze,x-s*.21,2.536,.087,.555,.621,.121,0,0,s>0?PI:0)
        part(k.garnet,bronze,x-s*.21,2.781,0,.047,.477,.068)
      }
      rim(0,3.469,0,.279,bronze)
      star(0,3.462,.057,.244)
      break
    case 'window':
    case 'stained':
    case 'shutter':
      recess(1.061,3.991)
      if(key==='window'){
        part(k.slit,0xc7d7fd,0,.197,-.202,.932,3.66,.026,0,0,0,m.glass)
        part(k.tracery,0x59637f,0,0,-.117,1.053,3.941,.113)
        part(k.giltRib,gold,0,.355,-.057,.963,3.436,.063)
        for(let j=-1;j<=1;j++){
          const x=j*.569,h=j?1.636:2.117
          part(k.giltRib,bronze,x,.341,-.059,.269,h,.058)
          part(gem,silver,x,.44+h,-.036,.054,.123,.042)
        }
        box(0,.179,0,2.484,.358,.812,slate)
        box(0,.351,0,2.544,.076,.874,bronze)
        for(const s of sides){
          part(k.clusteredPier,slate,s*1.091,.331,.115,.174,2.816,.173)
          part(k.pinnacle,bronze,s*1.091,3.106,.115,.226,1.229,.206)
          for(const h of [.414,.59,2.887,3.097])rod(1.091*s,h,.115,.224,.087,gold)
          part(k.pennon,red,.844*s,.392,.105,.137,1.723,.231)
        }
        // Open six-lobed tracery leaves the blue glass visible.
        rim(0,2.966,-.028,.482,bronze)
        for(let j=0;j<6;j++){
          const a=j*PI/3
          rim(.295*cos(a),2.966+.295*sin(a),-.024,.156)
          part(gem,blue,.29*cos(a),2.966+.29*sin(a),-.036,.067,.116,.051,a-half)
        }
        star(0,2.966,.017,.151)
        for(const s of sides){
          for(let i=0;i<3;i++)part(gem,gold,s*.846,.608+i*.237,.132,.044,.082,.039)
        }
      }else if(key==='shutter'||key==='stained'){
        // Hinged shutters. Stagger the angle at the centre seam and put
        // the hinge pins on the two outer stiles, clear of the louvres.
        box(0,.086,0,2.422,.172,.679,slate)
        box(0,.182,0,2.452,.044,.691,bronze)
        for(const s of sides){
          for(let j=0;j<10;j++){
            const y=.327+.241*j
            part(cube,j%3?oak:ebony,s*.511,y,-.018,.803,.219,.128,0,.48+.171*s)
            box(s*.511,y+.105,.058,.803,.022,.027,bronze)
          }
          for(const x of [.062,.958]){
            box(x*s,1.393,.031,.117,2.431,.172,ebony)
            box(x*s,1.393,.123,.021,2.41,.019,bronze)
          }
          for(const y of [.39,2.379]){
            rod(1.004*s,y,.157,.069,.336,bronze)
            box(.774*s,y,.156,.513,.097,.059,iron)
            for(let j=0;j<3;j++)part(gem,gold,(.541+j*.161)*s,y,.191,.031)
          }
          part(k.escutcheon,bronze,.18*s,1.286,.131,.107,.367,.072)
          rim(.182*s,1.384,.225,.096)
          part(gem,gold,.18*s,1.49,.198,.053)
          part(k.volute,bronze,0,2.821,.034,.435,.433,.107,0,0,s<0?PI:0)
        }
        box(0,2.609,.012,2.109,.147,.268,oak)
        box(0,2.682,.126,2.119,.022,.061,gold)
        moon(0,3.123,.052,.314)
        star(.118,3.215,.149,.141,silver)
        if(key==='stained'){
          for(let j=-2;j<=2;j++){
            const x=.511+.139*j,h=.608+.194*sin(j*5.91)
            box(x,.267+h*.5,.137,.079,h,.024,0x64172b)
            part(gem,red,x,.273,.149,.061,.11,.023)
            part(sphere,red,x,.215,.212,.084,.016,.095)
          }
          part(k.escutcheon,bronze,0,1.468,.274,.188,.493,.062)
          part(k.garnet,red,0,1.565,.346,.117,.296,.067)
        }
      }
      break
    case 'kindling':{
      // Split wood sits in a pegged cradle. Rotate the knots between logs.
      for(const s of sides){
        box(0,.162,.383*s,2.472,.142,.16,ebony)
        box(s*.914,.095,0,.308,.176,1.071,oak)
        for(const j of sides){
          box(j*1.058,.663,s*.391,.114,1.175,.106,oak,-j*.091)
          box(j*1.107,1.177,s*.391,.122,.116,.124,bronze,-j*.091)
          part(gem,gold,j*1.12,1.331,s*.391,.073,.137,.071)
        }
      }
      for(let j=0;j<4;j++)for(let i=0;i<6-j;i++){
        const x=(i-(5-j)/2)*.321,y=.387+j*.277,z=.067*sin(17*i+11*j)
        const radius=.153+.013*cos(i*4+j)
        rod(x,y,z,radius,1.012,(j+i)%2?ebony:oak,0,half)
        for(const s of sides)rod(x,y,z+s*.506,radius*.863,.013,0xd3a775,0,half)
        rod(x+.039*cos(i*11),y+.033*sin(i*3),z+.523,radius*.331,.017,bronze,0,half)
      }
      for(const s of sides){
        part(tube([[s*.439,.072,.134],[s*1.05,.321,.134],[s*.439,1.331,.134],[0,1.383,.134]],.036,6,14),0xc89960,0,0,0,1)
      }
      break
    }
    case 'chimney':
      foot(1.653,.598)
      for(let j=0;j<9;j++){
        const w=1.33-.066*j
        const y=.74+j*.29
        box(0,y,0,w,.296,.691,iron)
        for(const s of sides){
          const offset=j%2?.104:-.104
          const width=w*.5+s*offset
          box(s*(w-width)*.5,y,0,width-.016,.269,.709,(j+s)%3?0x784541:0x955944)
        }
      }
      for(const y of [1.024,2.477,3.253])box(0,y,0,1.535-.189*y,.122,.825,bronze)
      rod(0,3.47,0,.296,.426,iron)
      // The cowl sits above the pot on four wrought brackets.
      rod(0,3.685,0,.246,.044,ebony)
      for(const s of sides)for(const t of sides)rod(.184*s,3.841,.184*t,.027,.342,bronze)
      part(cap,bronze,0,4.082,0,.593,.412,.559)
      rim(0,3.887,0,.548,gold,half)
      part(k.garnet,gold,0,4.225,0,.092,.321,.096)
      box(0,1.542,.382,.683,.792,.071,ebony)
      for(let j=-2;j<=2;j++)box(j*.139,1.544,.429,.029,.787,.041,bronze)
      for(let j=-1;j<=1;j++)light(j*.139+.067,1.432,.411,.031,.162+.073*cos(j*3),ruby)
      for(const s of sides)box(0,1.54+s*.407,.41,.824,.077,.082,bronze)
      break
    case 'pump':
      foot(1.589,.326)
      rod(-.323,1.324,0,.238,2.03,bronze)
      rod(-.323,2.386,0,.126,.914,iron)
      for(const y of [.511,1.729,2.289])rod(-.323,y,0,.285,.149,gold)
      rod(.189,1.218,0,.116,1.018,bronze,half)
      rod(.702,1.046,0,.122,.593,bronze)
      rod(.122,2.669,0,.092,1.919,oak,1.325)
      part(k.ratchet,iron,-.327,2.779,.046,.718,.718,1.327)
      rod(-.327,2.766,.115,.093,.281,gold,0,half)
      for(const y of [.746,.857,1.896,2.025])rim(-.321,y,0,.244,iron,half)
      part(bowl,0x406f76,.716,.121,0,.454,.783,.458)
      rod(.716,.59,0,.392,.047,frost)
      for(const y of [.641,.747,.893])light(.702,y,0,.032,.066,ice)
      for(const s of sides){
        box(-.321,1.447,.241+s*.044,.419,.396,.067,s>0?blue:bronze)
        part(gem,gold,s*.141-.321,1.443,.325,.043)
      }
      star(-.321,1.417,.336,.103)
      break
    case 'bell':
      frame(2.269,3.813)
      box(0,3.684,-.112,.437,.223,.426,iron)
      rod(0,3.642,.069,.053,.233,gold,0,half)
      rod(0,1.946,0,.057,1.112,iron)
      chain(0,2.52,0,1.184)
      part(k.lampBell,bronze,0,1.496,0,2.349,3.453,1.789)
      part(hoop,gold,0,1.559,0,.814,.618,1,0,half)
      part(hoop,gold,0,1.649,0,.683,.506,1,0,half)
      for(let j=0;j<12;j++){
        const a=j*tau/12
        part(gem,j%3?gold:red,.659*cos(a),1.693,.504*sin(a),.068,j%3?.073:.174,.057)
      }
      part(k.pennon,red,0,.539,-.39,.917,3.015,.341)
      box(0,3.554,-.341,2.307,.067,.154,bronze)
      for(const s of sides){
        part(k.volute,gold,.528*s,2.677,-.027,.647,.943,.174,0,0,s<0?PI:0)
        rod(s*1.119,2.579,0,.114,.114,gold)
      }
      part(k.garnet,red,0,1.047,0,.147,.681,.188)
      light(0,1.155,.142,.047,.109,ruby)
      break
    case 'crystal':{
      // A bed of dark shale, with smaller needles breaking away from
      // the lower facets of each large six-sided crystal.
      const quartz=rings([[0,.742,.751,0,0],[.65,1,1,0,0],[.791,.843,.923,0,-.028],
        [1,.004,.004,.17,.32]],6,9)
      part(k.plinth,iron,0,0,0,1.061,.153,.518)
      for(let j=-3;j<=3;j++){
        const h=2.738-.458*Math.abs(j)+.137*sin(3.7*j),x=j*.245,z=.24*cos(j*3),a=-j*.139
        part(quartz,j%2?frost:silver,x,.104,z,.244,h,.201,a)
        part(quartz,ice,x,.172,z+.156,.071,h*.692,.067,a,0,0,m.glow)
        part(quartz,0x77acca,x+.059,.116,z+.145,.154,h*.42,.141,a-.268)
        for(const s of sides){
          const u=x*1.183+.073*s
          chip(u,s*.393,.252,.211+.087*cos(j),.203,j*.844+s*.172,j%2?slate:0x475474)
          part(quartz,j%2?0xacc6d7:0x6c889c,u,.178,s*.368,.117,.421+.169*cos(j*3),.119,-j*.217)
        }
      }
      break
    }
    case 'bellows':{
      table(.722,2.16)
      // Each leather fold opens further from the hinge. The valve and
      // the nozzle stay in the fixed jaw, below the hinged lever.
      const pleats=grid(20,12,(u,v)=>{
        const a=tau*u,r=.843-.066*cos(tau*6*v)
        const x=r*sin(a)
        return [x,.873+v*(.482+.452*x),r*.562*cos(a)*(1+x*.184)]
      },true)
      part(pleats,0x772535,0,0,0,1)
      box(0,.799,0,1.898,.162,.959,ebony)
      box(.042,1.426,0,2.049,.154,.968,oak,.426)
      box(1.049,1.88,0,.616,.117,.153,ebony,.426)
      rod(1.299,1.995,0,.079,.686,oak,0,half)
      rod(-.867,.973,0,.109,1.01,bronze,0,half)
      for(const s of sides){
        rod(-.867,.973,s*.502,.058,.066,gold,0,half)
        rod(1.299,1.995,s*.321,.095,.062,bronze,0,half)
        for(let j=-3;j<=3;j++){
          const x=j*.214
          part(gem,gold,x,.801,.481*s,.035)
          part(gem,gold,x,1.412+x*.454,.485*s,.035)
        }
        box(s*.603,1.51+s*.274,0,.112,.024,.981,bronze,.426)
      }
      part(taper,bronze,-1.088,.943,0,.116,.744,.116,half)
      for(const x of [-1.444,-1.273,-1.029])rod(x,.943,0,.121,.052,gold,half)
      rod(-1.477,.943,0,.067,.02,iron,half)
      part(drum,bronze,-.016,1.499,0,.228,.061,.228,.426)
      part(drum,iron,-.032,1.533,0,.157,.035,.157,.426)
      for(let i=-1;i<=1;i++)box(-.042,1.555,i*.087,.291,.02,.028,gold,.426)
      break
    }
    case 'windsock':{
      foot(1.342,.53,slate,-.735)
      pole(-.735,3.742,0,.079,bronze)
      for(const s of sides){
        box(-.735+ s*.142,1.081,0,.059,.977,.071,gold,s*.309)
        rod(-.482,3.067+s*.238,0,.026,.673,gold,-s*.771)
      }
      for(let j=0;j<5;j++){
        const strip=grid(14,4,(u,v)=>{
          const t=(j+v)/5,a=u*tau,r=.492-.302*t+.02*sin(t*31)
          return [-.246+t*1.714,3.067+r*cos(a)+.091*sin(t*5)-.262*t,r*sin(a)+.263*t*t]
        },true)
        part(strip,j%2?0xd2c495:red,0,0,0,1)
      }
      part(hoop,gold,-.246,3.067,0,.491,.491,.491,0,0,half)
      part(hoop,bronze,1.468,2.718,.263,.19,.19,.19,0,0,half)
      break
    }
    case 'horn':{
      foot(2.102,.476)
      const slope=-1.228
      const horn=lathe([[0,.049],[.253,.083],[.736,.108],[1.299,.168],[1.671,.237],[1.887,.407],[1.997,.543],[2,.469],[1.87,.332],[1.629,.143]])
      part(horn,bronze,-.846,1.006,0,1,1,1,slope)
      // Face the mouth of the horn along its bore, including the rolled lip.
      for(const [d,r] of [[.04,.082],[.321,.093],[.793,.129],[1.381,.212],[1.697,.274],[1.99,.524]]){
        const x=-.846-d*sin(slope),y=1.006+d*cos(slope)
        part(hoop,gold,x,y,0,r,r,.718,slope,-half-slope,half)
        if(d===.321||d===1.381){
          rod(x,(y+.431)*.5,0,.049,y-.431,ebony)
          rod(x,.527,0,.126,.128,bronze)
          rod(x,y-r,0,.086,.083,gold)
        }
      }
      part(drum,iron,.684,1.554,0,.159,.071,.159,slope)
      part(tube([[-.553,1.097,.033],[-.316,.799,.084],[.18,.741,.099],[.457,1.447,.117]],.029,5,18),red,0,0,0,1)
      part(k.pennon,red,.046,.518,.087,.168,.234,.171)
      star(.046,.662,.127,.054)
      break
    }
    case 'bat':
      foot(1.268,.431)
      pole(0,2.394,-.149)
      part(k.cellarBat,slate,0,.983,0,.227,1.527,.293)
      for(const s of sides){
        part(s<0?k.leftBatWing:k.batWing,red,0,1.972,0,1.344,1.653,.89)
        part(s<0?k.leftBatHem:k.batHem,gold,0,1.972,.037,1.344,1.653,.89)
        part(k.cellarEar,iron,s*.155,2.389,0,.176,.316,.144,-s*.267)
        light(s*.088,2.364,.229,.041,.04,ruby)
      }
      break
    case 'hatch':
      // Two iron straps pin the square lock over the seam of the hatch.
      foot(2.282,.284)
      for(let i=-3;i<=3;i++)box(i*.301,1.131,-.114,.29,1.75,.46,i%2?oak:ebony)
      for(const s of sides){
        box(0,1.153+s*.687,-.027,2.287,.141,.541,iron)
        box(s*1.092,1.17,-.119,.142,1.894,.587,bronze)
        for(const j of sides){
          part(gem,gold,s*.871,1.153+j*.687,.266,.071)
          rod(1.14*s,1.17+j*.701,-.016,.128,.337,iron)
        }
      }
      part(arc,gold,0,1.369,.293,.352,.356,2.359)
      box(0,1.011,.299,1.059,.845,.309,bronze)
      box(0,1.011,.466,.899,.679,.057,gold)
      rod(0,1.088,.507,.107,.064,iron,0,half)
      part(taper,iron,0,.943,.516,.085,.268,.036)
      break
    case 'regulator':
      // The drain lever, lock and wheel share a single west-wall bay.
      frame(2.938,3.015,-.275)
      for(const s of sides){
        rod(1.334*s,1.382,-.021,.139,2.668,bronze)
        for(const y of [.269,1.808,2.637])rod(s*1.334,y,-.021,.18,.107,gold)
        part(k.volute,bronze,s*.998,1.804,-.246,.732,.883,.235,0,0,s>0?PI:0)
        chain(.851*s,1.196,.256,.887)
      }
      part(k.ratchet,bronze,0,1.927,-.056,2.435,2.435,1.561)
      rim(0,1.927,.059,1.098)
      for(let j=0;j<6;j++)box(0,1.927,.101,.078,2.132,.114,iron,PI*j/6)
      rod(0,1.927,.097,.197,.632,gold,0,half)
      box(.301,2.13,.371,.122,.839,.156,bronze,-.984)
      rod(.616,2.334,.517,.115,.431,oak,0,half)
      box(0,.413,.076,1.784,.817,.823,ebony)
      for(const s of sides){
        box(s*.691,.423,.076,.119,.854,.861,bronze)
        box(0,.433+s*.323,.489,1.833,.071,.099,bronze)
        part(gem,gold,s*.691,.429,.533,.069)
      }
      part(arc,gold,0,.713,.404,.275,.257,.892)
      part(k.escutcheon,bronze,0,.421,.539,.363,.446,.062)
      rod(0,.518,.601,.078,.056,iron,0,half)
      box(0,.417,.621,.091,.189,.027,iron)
      break
    case 'flywheel':{
      // Open spokes leave the valve and rear axle visible between the teeth.
      for(const s of sides){
        box(s*.883,.141,0,.498,.282,.843,slate)
        box(s*.783,.854,-.22,.249,1.411,.246,ebony,s*.179)
        box(0,.261,s*.27,2.163,.137,.131,bronze)
        box(.416*s,.929,-.221,.15,1.57,.138,bronze,s*.585)
      }
      box(0,1.489,-.216,1.982,.208,.228,iron)
      for(const z of [.071,.236])rim(0,1.524,z,1.167,bronze)
      rim(0,1.524,.248,1.036,gold)
      for(let j=0;j<32;j++){
        const a=j*PI/16
        box(-1.278*sin(a),1.524+1.278*cos(a),.154,.134,.212,.245,j%4?bronze:gold,a)
        if(j%2===0)part(gem,gold,-1.118*sin(a),1.524+1.118*cos(a),.281,.039)
      }
      for(let j=0;j<6;j++)box(0,1.524,.152,.081,2.359,.137,j%2?bronze:gold,j*PI/6)
      rod(0,1.524,0,.163,.942,iron,0,half)
      rod(0,1.524,.212,.32,.203,bronze,0,half)
      rim(0,1.524,.321,.297)
      part(gem,gold,0,1.524,.474,.137,.14,.065)
      break
    }
    case 'wheel':
      frame(2.336,2.421)
      part(k.ratchet,bronze,0,1.37,.036,2.602,2.602,1.88)
      rim(0,1.37,.165,.856)
      for(let i=0;i<4;i++)box(0,1.37,.211,.069,1.737,.143,iron,i*PI/4)
      rod(0,1.37,.033,.181,.913,gold,0,half)
      break
    case 'press':
      frame(2.302,3.396,0)
      box(0,.365,0,2.525,.121,1.11,ebony)
      rod(0,.954,0,.573,1.072,oak)
      for(let i=0;i<18;i++){
        const a=i*tau/18
        part(cube,i%2?oak:ebony,.591*sin(a),.967,.591*cos(a),.167,1.058,.056,0,0,a)
      }
      for(const y of [.581,1.328])rim(0,y,0,.621,iron,half)
      rod(0,1.549,0,.65,.147,bronze)
      rod(0,2.526,0,.127,1.966,iron)
      for(let j=0;j<13;j++)rod(0,1.718+j*.109,0,.157,.04,bronze,.14)
      rod(0,3.555,0,.061,1.618,oak,half)
      for(const s of sides){
        rod(.752*s,3.555,0,.087,.13,bronze,half)
        box(s*1.15,2.765,0,.192,.076,.229,bronze)
        box(s*.835,2.947,0,.093,.766,.118,oak,s*.813)
        for(const y of [.581,1.328])part(gem,gold,.364*s,y,.514,.041)
      }
      // A little draining tap feeds a removable tasting bowl.
      rod(0,.767,.677,.065,.273,bronze,0,half)
      rod(0,.711,.794,.059,.197,gold)
      box(0,.312,.703,.51,.093,.697,ebony)
      for(const s of sides)box(s*.169,.226,.581,.063,.345,.059,bronze,0)
      part(bowl,bronze,0,.358,.786,.221,.329,.21)
      rod(0,.548,.787,.179,.027,red)
      light(0,.597,.791,.021,.046,ruby)
      break
    // Wall shoulders straddle the window or cliff view. The iron and timber
    // work sits on the existing wall sill, clear of its adjacent door jambs.
    case 'winevault':
    case 'saltvault':{
      // Stone ribs and caged lights stand in the depth of the rock face.
      // Keep the lower opening free for crystals, pumps and shelving.
      const cellar=key==='winevault',stone=cellar?0xab795d:0x838399
      for(const s of sides){
        const x=2.629*s
        part(k.clusteredPier,stone,x,0,0,.339,4.884,.279)
        for(const j of sides)rod(x+j*.173,2.419,.237,.062,4.428,slate)
        box(x,.873,0,.528,.962,.427,slate)
        for(const y of [.993,1.294,3.992])box(x,y,.121,.616,.129,.451,bronze)
        for(const y of [.03,.436,4.41,4.673]){
          part(k.abacus,y===.436||y===4.41?bronze:slate,x,y,0,.381,.221,.374)
          box(x,y+.192,.363,.751,.047,.041,gold)
        }
        part(k.volute,slate,x-s*.423,3.982,.074,.778,.963,.263,0,0,s<0?PI:0)
        box(x,2.487,.366,.574,.177,.549,bronze)
        part(k.lampBell,bronze,x,3.226,.479,1.081,1.244,.926)
        light(x,2.885,.498,.179,.346)
        for(const d of sides)rod(x+d*.189,2.927,.599,.026,.767,iron)
        part(k.garnet,cellar?gold:silver,x,1.683,.301,.09,.572,.066)
        if(cellar){
          for(let i=0;i<8;i++)box(x,.439+.48*i,.116,.717,.052,.394,i%3===0?bronze:0x664044)
          part(k.escutcheon,red,x,3.478,.289,.296,.763,.108)
          star(x,3.717,.414,.131)
        }
      }
      part(k.archivolt,slate,0,4.746,-.024,2.773,3.773,.423)
      part(k.archivolt,stone,0,4.746,.048,2.633,3.453,.333)
      part(k.archivolt,slate,0,4.743,.039,2.439,3.192,.335)
      for(let j=-4;j<=4;j++){
        const a=j*.299
        part(gem,bronze,2.579*sin(a),4.745+3.28*cos(a),.11,.123,.168,.083,-a)
      }
      part(k.giltRib,bronze,0,4.746,.116,2.608,3.398,.084)
      part(k.giltRib,gold,0,4.735,.076,2.429,3.136,.071)
      part(k.escutcheon,bronze,0,7.602,.093,.39,.756,.138)
      if(cellar){
        for(const s of sides){
          part(k.volute,bronze,s*.826,6.518,.094,.885,.774,.179,0,0,s>0?PI:0)
          part(k.garnet,gold,s*1.855,5.527,.108,.131,.49,.074)
        }
        part(k.garnet,gold,0,7.167,.264,.33,.91,.114)
        part(k.garnet,red,0,7.228,.343,.261,.807,.083)
        light(0,7.612,.417,.104,.152,ruby)
      }else star(0,7.824,.229,.229)
      break
    }
    case 'loggia':
    case 'watch':
    case 'vespers':
    case 'rookery':
    case 'vineyard':
    case 'meridian':
    case 'spring':
    case 'trellis':
    case 'gallery':
    case 'rig':
    case 'ossuary':{
      const timber=key==='rig'||key==='gallery'
      const airy=key==='rookery'||key==='spring'||key==='ossuary'
      const h=timber?4.84:airy?5.22:5.76
      const body=timber?ebony:airy?0x8591a9:slate
      for(const s of sides){
        const x=s*2.591
        part(k.clusteredPier,body,x,0,0,.164,h,.131)
        for(const y of [0,.43,h-.36]){
          box(x,y+.126,0,.618,.252,.34,body)
          box(x,y+.223,0,.626,.043,.351,bronze)
        }
        part(k.pinnacle,body,x,h-.117,0,.235,.98,.163)
        if(key==='loggia'){
          for(const j of sides){
            rod(x+j*.173,h*.481,0,.048,h-.418,bronze)
            part(k.volute,gold,x-j*.325,h-.41,.046,.414,.833,.079,0,0,j<0?PI:0)
          }
          box(x,2.328,.106,.389,.201,.364,iron)
          part(k.lampBell,bronze,x,3.213,.119,.896,.824,.76)
          light(x,2.686,.221,.153,.385)
          part(k.escutcheon,red,x,.821,.233,.184,1.087,.111)
          star(x,1.464,.248,.135)
        }else if(key==='watch'||key==='vespers'){
          const c=key==='watch'?blue:red
          box(x,h-.42,.167,1.206,.081,.09,gold)
          part(k.pennon,gold,x,1.185,.142,.532,h-1.637,.4)
          part(k.pennon,c,x,1.357,.166,.481,h-1.812,.413)
          if(key==='watch'){
            for(const d of sides){
              box(x,3.314,.255,.044,1.619,.039,silver,d*.425)
              box(x+d*.231,2.814,.291,.253,.073,.044,gold,d*.425)
            }
            part(k.escutcheon,bronze,x,2.825,.292,.34,.781,.067)
            part(k.escutcheon,red,x,2.923,.321,.278,.622,.048)
            moon(x,3.308,.334,.179)
          }else{
            part(k.ogive,blue,x,2.159,.221,.378,1.73,.061)
            part(k.giltRib,gold,x,2.159,.237,.369,1.741,.06)
            star(x,3.221,.251,.271)
            for(let j=-1;j<=1;j++)candle(x+j*.167,2.114,.271,.437-.129*Math.abs(j))
            box(x,2.063,.194,.751,.107,.325,bronze)
          }
        }else if(key==='rookery'||key==='ossuary'){
          for(let j=0;j<4;j++){
            const plume=key==='rookery'
            const shape=plume?(s>0?k.pinion:k.leftPinion):k.thorn
            part(shape,j%2?body:silver,x,1.37+.129*j,.142+j*.028,plume?.372:.627,3.937-.331*j,.102,s*(.138*j-.067),0,!plume&&s<0?PI:0)
          }
          for(const y of [1.516,1.764])box(x,y,.179,.552,.074,.359,gold)
          part(gem,key==='rookery'?blue:red,x,1.651,.359,.116,.321,.071)
        }else if(key==='meridian'){
          for(const r of [.531,.761])rim(x,3.655,.147,r,gold)
          star(x,3.655,.227,.451)
          for(let j=0;j<8;j++){
            const a=j*PI/4
            part(gem,silver,x+.657*cos(a),3.655+.657*sin(a),.137,.062,.097,.051,a)
          }
          for(const t of sides)box(x+t*.106,2.231,.168,.034,2.251,.05,bronze)
          moon(x,1.16,.203,.332)
        }else if(key==='spring'){
          part(k.volute,gold,x-1.021*s,3.929,.109,1.71,1.281,.129,0,0,s<0?PI:0)
          for(let j=-2;j<=2;j++){
            const o=x+j*.198,drop=1.411-.322*Math.abs(j)
            box(o,4.512,.112,.028,1.207,.034,bronze)
            part(k.garnet,j%2?frost:silver,o,3.931-drop,.12,.132,drop,.143)
          }
          box(x,1.334,.05,1.32,.127,.36,bronze)
          box(x,2.519,-.067,.273,4.96,.23,slate)
          part(k.basin,slate,x,.829,.058,.571,.506,.208)
        }else if(key==='vineyard'||key==='trellis'){
          for(const t of sides)box(x+t*.357,2.665,.165,.067,4.771,.066,oak)
          for(let j=0;j<10;j++){
            const y=.774+j*.441,u=x+.214*sin(1.36*j)
            box(x,y,.171,.867,.063,.061,bronze,j%2?.474:-.474)
            part(k.escutcheon,0x377263,u,y,.227,.167,.442,.041,j%2?.895:-.895)
            if(j%2===0)for(let a=0;a<5;a++){
              const t=a*PI*.4
              part(gem,key==='vineyard'?0x772641:0xd23d50,u+.096*cos(t),y+.091*sin(t),.286,.093,.143,.074,t)
            }
          }
        }else{
          box(x,2.46,0,.274,h,.253,oak)
          box(x,2.46,.133,.082,h,.022,bronze)
          box(x-s*.481,h-.828,0,.146,1.683,.137,oak,-s*.777)
          for(const y of [.698,3.024,h-.52]){
            box(x,y,.074,.394,.233,.221,iron)
            part(gem,gold,x,y,.197,.078)
          }
          if(key==='rig'){
            part(k.ratchet,bronze,x,2.446,.112,1.517,1.517,1.08)
            rod(x,2.446,.122,.127,.287,gold,0,half)
            for(const t of sides)box(x+.451*t,3.487,.125,.045,2.437,.056,iron)
          }else{
            for(let j=0;j<3;j++){
              const y=1.11+j*1.182
              box(x,y,.053,1.231,.122,.332,oak)
              for(let i=-2;i<=2;i++){
                const height=.653+.124*sin(2*j+i)
                box(x+i*.174,y+.063+height/2,.155,.168,height,.169,[blue,red,ebony][(j+i+3)%3])
                box(x+i*.174,y+.162,.244,.151,.042,.016,gold)
              }
            }
          }
        }
      }
      if(timber){
        box(0,h-.176,0,5.67,.296,.292,oak)
        box(0,h-.191,.161,5.731,.037,.048,bronze)
        for(let j=-4;j<=4;j++)part(gem,gold,j*.542,h-.187,.197,.053)
      }else{
        for(const s of sides){
          part(k.volute,bronze,s*1.66,h-.715,.074,1.414,1.303,.091,0,0,s<0?PI:0)
        }
      }
      break
    }
    default: throw Error('Unknown outer wall fitting: '+key)
    }
  }
  return key=>{
    if(!cache.has(key)){
      groups=new Map()
      draw(key)
      const meshes=[],bounds=new T.Box3()
      for(const {mat,tint,bits} of groups.values()){
        const g=packJoinery?joinParts(bits):join(bits)
        g.computeBoundingBox()
        bounds.union(g.boundingBox)
        meshes.push({g,mat,tint})
      }
      const size=bounds.getSize(V()),center=bounds.getCenter(V())
      for(const {g} of meshes)g.translate(-center.x,-bounds.min.y,-center.z)
      // Reuse the same carving and anchor beyond 17 m. Only tessellation
      // changes. The lights and collision footprint belong to the full model.
      const solid=meshes.find(o=>o.mat===m.enamel)?.g
      const enamel=groups.get(m.enamel)
      if(proxies&&solid?.index?.count>4200&&enamel.farIndexed&&enamel.farCount<solid.index.count*.89){
        groups=new Map()
        farSource=enamel
        draw(key)
        farSource=null
        const bits=groups.get(m.enamel).bits,low=packJoinery?joinParts(bits):join(bits)
        if(low.index?.count<solid.index.count*.89)proxies.set(solid,low.translate(-center.x,-bounds.min.y,-center.z))
      }
      // A glint in a painted eye or a cold crystal should not cast firelight.
      const burner=meshes.find(group=>group.mat===m.glow&&group.tint===amber)
      const light=burner?.g.boundingBox.getCenter(V())
      cache.set(key,{meshes,size,light})
      groups=null // Do not retain the last fitting's intermediate pieces.
    }
    return cache.get(key)
  }
}
