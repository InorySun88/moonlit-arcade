import * as T from './vendor/three.js'
import {PI,tau,sin,cos,grid,join,tube,fade} from './geometry.js'
import {front} from './outer-gate.js'

const X=-22.8,Z=-486.4,ivory=0xe5d6c4,ash=0xaca6aa,iron=0x332735
const gold=0xffca78,brass=0xc38543,bronze=0x874b33
const scarlet=new T.Color(2.44,.037,.048),amber=new T.Color(1.73,.54,.091)
const wine=new T.Color(1.57,.023,.092)
const scale=.64,spout=-3.87,level=90-spout-(28.6-spout)*scale

// A dark meniscus, suspended lees and long moving highlights on the curved panes.
// Reuse world-space positions and the mirror plane from the castle surface pass.
export function ruby({uniforms,vertexShader},line=level){
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
    uniform float time,limit;
    varying vec3 P,N;
    void main(){
      if(P.y<limit)discard;
      vec3 v=normalize(cameraPosition-P),n=normalize(N);
      vec3 r=reflect(-v,n);
      float fres=pow(1.-abs(dot(n,v)),2.7);
      float line=P.y+${line.toFixed(4)}+.079*sin(time*1.4+P.x*.84+P.z*.41);
      float arc=atan(r.z,r.x);
      float flash=pow(.5+.5*cos(arc*14.+.12*sin(7.*r.y)),28.);
      float filigree=.5+.5*sin(P.y*1.65+4.*sin(arc*6.)+.67*sin(line*4.+time));
      float swirl=sin(1.74*P.x+P.y+.16*time+2.4*sin(P.z*2.02-time*.17));
      float glow=.44+.28*swirl+.18*sin(P.y*.46+.08*time);
      vec3 claret=mix(vec3(.065,.002,.019),vec3(.93,.012,.039),glow*glow);
      vec3 col=mix(claret,vec3(.056,.019,.041),smoothstep(-.25,.06,line));
      col+=vec3(.65,.028,.045)*(1.-smoothstep(.04,.19,abs(line)));
      col+=vec3(.82,.24,.16)*flash*(.04+.37*filigree);
      col+=vec3(.73,.86,1.)*pow(max(0.,dot(r,normalize(vec3(-.39,.55,.74)))),96.);
      col+=vec3(.38,.13,.17)*fres;
      col+=vec3(.025,.04,.083)*smoothstep(33.,160.,distance(P,cameraPosition));
      gl_FragColor=vec4(col,1.);
    }`})
}

// v is time of flight, not height. Streaks and surface ripples accelerate
// down the parabolic sheets while the upper and lower rims stay fixed.
export function overflow({uniforms,vertexShader,fragmentShader,side}){
  const vertex=vertexShader.replace('UV=uv;',`
    UV=uv;
    float t=uv.y-time*.54;
    world.xyz+=N*(.127*sin(t*18.+uv.x*10.)+.068*sin(t*31.-position.x*3.))*sin(uv.y*3.14159);
  `)
  const fragment=fragmentShader.replace(/#ifdef TIDE[^]*?#endif/,`
    vec2 st=vec2(UV.x*20.+P.x*.23-P.z*.28,UV.y-time*.54);
    float current=noise2(st*vec2(.45,7.));
    st.x+=current*.63;
    float strand=noise2(st*vec2(1.2,11.));
    float froth=noise2(st*vec2(4.,41.));
    float thickness=.42*strand+.34*current+.24*froth;
    float line=pow(strand,6.)*(.39+current);
    float refl=pow(1.-abs(dot(n,v)),2.);
    vec3 deep=vec3(.079,.001,.009),body=vec3(.913,.017,.052);
    vec3 liquor=mix(deep,body,smoothstep(.19,.82,thickness));
    float splash=smoothstep(.86,.99,UV.y)+.44*(1.-smoothstep(.0,.18,UV.y));
    liquor+=vec3(.941,.203,.117)*(line+refl*.272+froth*froth*splash);
    liquor+=vec3(1.,.813,.58)*pow(max(0.,strand),16.)*(.71+refl);
    color=.084*color+liquor;
  `)
  return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side})
}

export function decanter({scene,layout,kit,m,put,disc,stage}){
  const metal=m.bronze,glass=ruby(m.tide)
  // The walk now passes six bays from the axis. Size the flask around the
  // outlet so the spill lips, roof bearings and lower maintenance deck stay put.
  const world=a=>front(put,X,-90,Z,a)
  const face=a=>{
    const place=world(a)
    return (g,m,x,y,z,w,h,d,...rest)=>place(g,m,x*scale,spout+(y-spout)*scale,z*scale,
      w*scale,h*scale,d*scale,...rest)
  }
  const p=world(0),flask=face(0),band=new T.CylinderGeometry(1,1,1,48)
  const bead=new T.OctahedronGeometry()
  function collar(y,r,h,tint){
    p(band,metal,0,y,0,r,h,r,tint,0,0,0,186)
  }
  flask(kit.carafe,glass,0,0,0,1,1,1,0xffffff,0,0,0,188)
  for(const [y,r,h,c] of [[-3.87,1.39,.48,gold],[-3.41,1.6,.51,bronze],[-2.14,1.41,2.21,brass],
    [-1.11,2.08,.46,gold],[-.22,2.72,1.37,bronze],[.62,2.89,.32,gold],[1.29,2.64,1.08,brass],
    [1.96,2.91,.29,gold],[17.74,14.88,.31,gold],[18.45,15.14,1.31,bronze],[19.18,15.43,.27,gold],
    [25.15,15.31,.31,gold],[25.79,15.03,1.12,bronze],[26.42,14.87,.29,gold],
    [37.97,5.09,.44,gold],[39.94,4.89,.61,brass],[41.37,5.41,1.7,bronze],
    [42.38,5.96,.56,gold]])
    flask(band,metal,0,y,0,r,h,r,c,0,0,0,172)
  const neck=spout+(42-spout)*scale
  collar((56+neck)/2,2.43,56-neck,iron)
  for(let y=neck+.9;y<54;y+=5.35){
    collar(y,2.71,.56,brass)
    collar(y+.36,2.59,.15,gold)
  }
  collar(54.45,5.91,1.77,brass)
  collar(55.81,8.91,1.33,gold)
  p(kit.wineDrop,glass,0,-9.22,0,2.21,5.32,2.21,0xffffff,0,0,0,177)
  const strap=tube([[0,26,14],[0,30.28,12.39],[0,34.51,7.02],[0,38.6,5.08]],.18,5,11)
  for(let i=0;i<24;i++){
    const a=i*tau/24,f=face(a),q=face(a+PI/24)
    f(kit.carafeRib,metal,0,0,0,1,1,1,i%2?gold:brass,0,0,0,180)
    q(kit.vineCrest,metal,0,26.41,14.92,1.83,2.81,.44,brass,0,-.44,0,138)
    q(kit.vineCrest,metal,0,17.81,14.83,1.83,2.98,.41,gold,0,PI+.36,0,138)
    for(const [y,r] of [[18.45,15.24],[25.78,15.19]]){
      f(bead,metal,0,y,r,.59,.9,.39,gold,0,0,0,113)
      q(kit.sun,metal,0,y,r,.83,.49,2.4,brass,0,0,0,112)
      q(bead,m.glow,0,y,r+.14,.197,.293,.14,i%3?amber:scarlet,0,0,0,141)
    }
    if(i%2)continue
    f(strap,metal,0,0,0,1,1,1,gold,0,0,0,148)
    f(kit.pinnacle,metal,0,2.07,2.78,.56,5.49,.39,gold,0,.771,0,137)
    f(kit.vineCrest,metal,0,38.64,4.79,1.23,2.91,.38,brass,0,0,0,118)
    f(bead,m.glow,0,1.34,2.69,.29,.49,.19,scarlet,0,0,0,144)
  }

  // Four winged brackets carry the chains to the ring in the vault.
  const link=new T.TorusGeometry(1,.158,5,10)
  const returnLink=link.clone().rotateY(PI/2)
  const wingSpar=tube([[0,0,0],[3.47,2.64,.28],[8.83,2.2,.12],[10.26,-2.59,.16]],.24,5,10)
  for(let i=0;i<4;i++){
    const f=face(i*PI/2+PI/9)
    f(kit.volute,metal,-2.62,8.52,16.91,6.24,18.51,3.97,bronze,0,0,0,170)
    f(kit.scrollFillet,metal,-2.62,8.52,17.04,6.24,18.51,.19,gold,0,0,0,124)
    f(kit.cuirass,m.edge,0,16.1,15.51,1.14,1.71,1.18,ash,0,0,0,177)
    f(kit.gorget,metal,0,24.73,15.61,1.33,1.48,1.29,gold,0,0,0,155)
    f(kit.cellarBat,m.edge,0,25.8,16.22,2.54,4.07,2.71,ivory,0,-.14,0,185)
    for(const s of [-1,1]){
      f(kit.cellarEar,m.edge,1.26*s,28.48,15.48,1.42,4.23,2.63,ivory,0,-.16,-s*.37,182)
      f(bead,m.glow,.97*s,28.53,17.91,.57,.172,.28,scarlet,0,0,s*.35,145)
      f(kit.pinnacle,m.edge,.76*s,27.15,18.79,.26,1.41,.27,ivory,0,PI,0,131)
      f(kit.pauldron,m.edge,2.12*s,22,15.52,1.31,1.72,1.63,ivory,0,0,-s*.273,177)
      f(kit.garnet,metal,1.38*s,17,17.12,.77,6.87,.69,gold,0,0,-s*.198,122)
      const base=2.45*s,fold=s*.57
      f(s<0?kit.leftBatWing:kit.batWing,m.edge,base,24.5,15.28,10.31,10.7,13.16,ivory,fold,0,s*.18,189)
      f(s<0?kit.leftBatHem:kit.batHem,metal,base,24.5,15.28,10.31,10.7,13.16,gold,fold,0,s*.18,168)
      f(wingSpar,m.edge,base,24.5,15.28,1,1,1,ash,s<0?PI+fold:fold,0,.18,156)
    }
    f(kit.escutcheon,metal,0,17.4,17.77,1.61,4.55,.41,gold,0,0,0,141)
    f(kit.garnet,m.glow,0,18.12,17.84,.67,3.15,.52,scarlet,0,0,0,145)
    f(link,metal,0,29.77,12.41,1.53,1.87,1.91,gold,0,0,0,169)
    for(let k=0;k<26;k++)f(k%2?link:returnLink,metal,0,31.53+k*2.16,12.41+k*.715,.88,1.43,.88,brass,
      0,.32,0,170)
    world(i*PI/2+PI/9)(kit.abacus,metal,0,53.38,19.37,2.44,2.91,2.44,bronze,0,0,0,163)
  }

  // Cantilevered stone lips. Each overflow sheet follows a ballistic arc from
  // its own lip to the next bowl, leaving sight lines to the pierced aprons.
  const cascades=[],stream=overflow(m.tide)
  const fall=(geometry,start,duration)=>{
    const mesh=new T.InstancedMesh(geometry,stream,1)
    mesh.name='Scarlet Cellar · overflow'
    mesh.layers.enable(2)
    mesh.setColorAt(0,wine)
    scene.add(mesh)
    cascades.push({mesh,start,duration})
  }
  const jet=grid(18,15,(u,v)=>{
    const a=u*tau,r=.59+.38/(1+v*12)+.09*sin(4*a+v*13)
    return [r*sin(a),-8.69-v*19.57,r*cos(a),u,Math.sqrt(v)]
  },true)
  fall(jet,0,1.6)
  for(let j=0;j<3;j++){
    const r=12+j*10.5,y=-28-j*16,h=j===2?9:14.28
    p(kit.winePan,m.edge,0,y,0,r,h,r,ash,0,0,0,181)
    p(disc,m.tide,0,y-.17,0,r*.953,r*.953,1,wine,0,-PI/2,0,188)
    collar(y-.44,r*1.004,.46,brass)
    collar(y-h*.183,r*.974,.366,gold)
    collar(y-h*.312,r*.949,.51,bronze)
    if(j!==2)collar(y-14,r*.413,5,iron)
    const n=12+8*j,spills=[]
    for(let i=0;i<n;i++){
      const a=(i+.21*j)*tau/n,f=world(a+PI/n)
      f(kit.vineCrest,metal,0,y-h*.284,r*.955,r*PI/n*.81,3.21,.73,brass,0,PI+.51,0,118)
      f(bead,m.glow,0,y-1.58,r*1.008,.28,.49,.13,amber,0,0,0,126)
      if(j===2)continue
      spills.push(grid(10,13,(u,v)=>{
        const edge=.83+.11*cos(9*v+i)+.046*sin(i*3.5+v*17)
        const t=a+(u-.5)*(1.32-.525*v)*edge*PI/n+.018*sin(i+5*v)
        const d=r-.9+v*(4.52+.356*cos(i*3.24)+.176*sin(u*21+i))+.164*sin(11*u+v*3)
          -.34*(2*u-1)**4
        return [d*sin(t),y+.17-16.53*v*v-.11*sin(u*16+i),d*cos(t)]
      }))
    }
    if(spills.length)fall(join(spills),1.8+j*1.97,1.85)
  }
  const valve=layout.vintage.pressure,matrix=new T.Matrix4()
  const bypass=layout.vintage.devices.find(g=>g.trigger.id===87)
  let elapsed=valve.open?6:0,diverted=bypass.open?2:0
  function update(dt,pos){
    const near=!stage.value&&(!pos||Math.hypot(pos.x-X,pos.z-Z)<174)
    elapsed=valve.open?(dt&&near?Math.min(6,elapsed+dt):6):0
    // The tongue at the bottom diverts only the lowest curtain.
    diverted=bypass.open?(near?Math.min(2,diverted+dt):2):0
    for(const {mesh,start,duration} of cascades){
      const t=fade(Math.max(elapsed-start,mesh===cascades.at(-1).mesh?diverted:0),0,duration)
      mesh.visible=near&&t<1
      if(!mesh.visible||mesh.userData.phase===t)continue
      mesh.userData.phase=t
      // Keep the lower end fixed at impact as the last of the stream falls.
      if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
      const low=mesh.geometry.boundingBox.min.y
      mesh.setMatrixAt(0,matrix.makeScale(1,1-t*t,1).setPosition(X,-90+low*t*t,Z))
      mesh.instanceMatrix.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  update(0)
  return update
}
