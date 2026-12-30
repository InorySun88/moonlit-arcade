import * as T from './vendor/three.js'
import {capPolygon} from './rubble-hops.js'
// Strata local X runs up the flight; local Z is transverse. Each chipped top is
// a real rendered support; between them lies rock fall, not walkable flooring.
function rockMesh(name,triangles){const xyz=[],uv=[],colors=[]
  for(const [n,tr] of triangles.entries()){const light=(.88+.32*Math.sin(n*5.31)**2)*(name.includes('talus')?1.12:1.48)
    for(const [x,y,z] of tr){xyz.push(x,y,z);uv.push(.31+((x*.11+z*.08)%1)*.14,.44+((y*.09-z*.03)%1)*.13);colors.push(light,light*.99,light*.96)}}
  const g=new T.BufferGeometry();g.name=name;g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g
}
const cores=new Map()
function coping(p){const key=p.w+'/'+p.l;if(cores.has(key))return cores.get(key)
  const ring=capPolygon(p),tr=[],v=(i,h)=>[ring[i][0],h,ring[i][1]]
  for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length
    if(i>0&&i+1<ring.length)tr.push([v(0,0),v(j,0),v(i,0)])
    tr.push([v(i,0),v(j,0),v(j,-.63)],[v(i,0),v(j,-.63),v(i,-.63)])}
  const g=rockMesh('Broken masonry · load-bearing chipped stone',tr);cores.set(key,g);return g
}
export function drawRubbleCourse({put,m},{course,spall,scree},r){
  const rot=Math.atan2(-r.dz,r.dx),warm=r.forge,
    palette=warm?[0xe3c7a2,0xc1a58e,0xe6cfaf,0xbaa39a,0xd8b89b]:[0xb2bac5,0xe1dfd5,0xa8a7b2,0xc2cbd4,0xb8b4aa],
    at=(s,h,c,g,w,e,d,color,roll=0,pitch=0,az=0)=>put(g,m.fracture,r.x+s*r.dx-c*r.dz,r.base+h,r.z+s*r.dz+c*r.dx,w,e,d,color,rot+az,pitch,roll,109)
  const base=rockMesh('Broken masonry · continuous subsided talus',r.faces.map(f=>[f.a,f.b,f.c]));at(0,0,0,base,1,1,1,palette[3]);
  for(const p of r.pads){const h=p.h-r.base,j=p.j;at(p.s,h,p.c,coping(p),1,1,1,palette[j%5]);if(!j)continue
    // Copings cap displaced blocks, rather than seven tidy posts or a graded ramp.
    // Keep their exposed stone trim beneath the landing plane and out of the gap.
    at(p.s-.03,h-.29,p.c+(j%2?.13:-.14),course,p.l*1.01,.46,p.w*(.75+.13*(j%2)),palette[(j+1)%5],.14*Math.sin(j*2.4),.11*Math.cos(j*1.6));
    for(const side of [-1,1]){
      // Entire facade is a compacted fall of masonry. Big course fragments are
      // skewed through the slope; progressively smaller chips spill toward its foot.
      const count=2+Math.floor(h/.8),span=Math.max(.08,h-.43)
      for(let i=0;i<count;i++){
        const u=(i+.58)/count,rnd=Math.sin(3.4*j+7.72*i+2*side),
          s=p.s-.15+rnd*.14,level=.02+span*u,c=side*(.84-.25*u+.04*rnd),q=(j+i+(side<0?2:0));
        at(s,level,c,q%3===0?course:spall,.70+.37*Math.abs(rnd),.32+.17*Math.abs(Math.cos(q*3.1)),.39+.11*u,palette[q%5],.16+rnd*.29,rnd*.20,rnd*.21);
      }
      for(let k=0;k<3;k++){const v=Math.sin(3.37*j+5.21*k+side*1.4),s=p.s-.47+.24*k;
        at(s,.08+Math.abs(v)*.045,side*(.80+.025*v),scree,.34+.25*Math.abs(v),.14+.10*Math.abs(v),.24,palette[(j+k)%5],v*.27,v*.11,v*.51)}
    }
  }
}
