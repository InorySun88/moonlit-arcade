import * as T from './vendor/three.js'
import {sin,cos,tau,PI,grid} from './geometry.js'

export function textiles({tex,look,material,cloth,velvet,gold,ivory,black}){
  const {cut,key,tile}=look
  const icy=['bishop','oracle','frost','hoarfrost','rime','wolf','knight','rider','prism','escapement','calyx','bone','midnight','moth','lunette','harpy','china','kaolin','silver'].includes(key)
  const metal=icy?material(0xcee5fd,null,.66,.26,0x0b111c):gold
  const ink=metal.color.clone()
  // Deeper linings set off the brocade, bare shoulders and bright gems.
  const tones={
    bishop:[0x573781,0x21142f],oracle:[0x633094,0x260f37],
    dancer:[0x14a897,0x0b4560],coral:[0x135256,0x451833],
    rose:[0x66843a,0x204820],horologe:[0x801d2b,0x281327],
    queen:[0x730c29,0x201329]
  }
  const [outer,inside]=tones[key]||[cloth.color,velvet.color]
  if(['shrine','obi'].includes(cut))ink.copy(velvet.color).lerp(ink,.59)
  if(cut==='china')ink.set(0x265ab5)
  const color=tile===6?0xe5a382:tile===14?0xfacca9:tile===0?0xffc0b5:
    [5,11,12,16].includes(tile)?0xffd8cb:0xffccba
  const skin=material(color,null,.005,.57)
  skin.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 view=normalize(vViewPosition);
      float ndv=clamp(dot(view,normal),0.,1.);
      // A warm half-tone follows turning planes instead of greying out in shade.
      float skinRim=pow(1.-ndv,2.2);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.,.88,.885),.245);
      outgoingLight*=mix(vec3(.855,.753,.822),vec3(1.),smoothstep(-.35,.15,normal.y+.18*normal.z));
      outgoingLight*=mix(vec3(1.),vec3(1.,.68,.64),skinRim*.78);
      outgoingLight+=vec3(.118,.059,.079)*pow(1.-ndv,4.);
      outgoingLight+=vec3(.057,.041,.033)*pow(max(0.,dot(normal,normalize(view+vec3(-.52,.66,.315)))),69.);
      #include <opaque_fragment>
    `)
  }
  // Inlaid silver, floral lace, brocade, and star thread all use the same weave map.
  function fabric(color,quadrant,contrast=.47,steel=false){
    const m=material(color,tex.jacquard,steel?.53:.105,steel?.29:.48)
    m.onBeforeCompile=s=>{
      s.uniforms.panel={value:new T.Vector3(quadrant%2,1-Math.floor(quadrant/2),contrast)}
      s.uniforms.thread={value:ink}
      s.fragmentShader='uniform vec3 panel,thread;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        vec2 p=clamp(fract(vMapUv),.005,.995);
        float stitch=texture2D(map,(p+panel.xy)*.5).r;
        float jacquard=pow(stitch,1.14)*panel.z;
        vec3 nap=diffuseColor.rgb*(.79+.31*stitch);
        diffuseColor.rgb=mix(nap,thread,jacquard*.79);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.26,jacquard);
      `).replace('#include <opaque_fragment>',`
        float glint=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);
        outgoingLight+=glint*(sqrt(diffuseColor.rgb)*.148+vec3(.049,.022,.042));
        vec3 view=normalize(vViewPosition);
        float satin=pow(max(0.,dot(normal,normalize(view+vec3(-.45,.69,.15)))),22.);
        outgoingLight+=thread*jacquard*.124+sqrt(diffuseColor.rgb)*satin*.172;
        #include <opaque_fragment>
      `)
    }
    return m
  }
  // Silver-edged hide follows the tail UVs instead of darkening the base hue.
  function scales(color){
    const m=material(color,tex.hide,.37,.336)
    m.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
        float tile=texture2D(map,vMapUv).r;
        float scale=clamp(4.21*tile,0.,1.);
        diffuseColor.rgb=diffuseColor.rgb*(.62+.89*scale)+vec3(.28,.39,.55)*scale*scale;
      `).replace('#include <opaque_fragment>',`
        float glint=1.-abs(dot(normalize(vViewPosition),normal));
        outgoingLight+=vec3(.21,.22,.35)*glint*glint*scale;
        #include <opaque_fragment>
      `)
    }
    return m
  }
  const plate=['plate','scale','harness','fur'].includes(cut)
  const pattern=plate?1:['china','obi','shrine','leaf','feather'].includes(cut)?2:
    ['silk','star','shell','gala','dancer'].includes(cut)?3:0
  const silk=fabric(outer,pattern,plate?.624:cut==='rose'?.195:.448,plate)
  const lining=fabric(inside,pattern===0?1:pattern,cut==='rose'?.092:.208)
  const lace=fabric(cut==='maid'?ivory.color:cut==='rose'?0x180f21:inside,0,cut==='rose'?.28:.52)
  const guard=fabric(icy?0x404761:cut==='rose'?0x241324:inside,1,.67,true)
  const crimson=material(0xc20a2b,null,.076,.511,0x280008),wine=material(0x4a0319,null,.15,.49)
  const leather=material(look.boots==='snow'?0xd9e1f7:look.boots==='wine'?0x5f1029:0x231828,null,.25,.35)
  const hose=material(look.boots==='wine'?0x652036:look.boots==='silk'?0x655065:0x31232f,null,.05,.52)
  return {skin,metal,silk,lining,guard,lace,crimson,wine,leather,hose,fabric,scales}
}

// Tight spirals at the centre open into overlapping, rolled petals.
export function rosette(parent,at,r,tilt,{joint,add,ball,crimson,wine},outer=crimson,inner=wine){
  const bud=joint(parent,...at)
  bud.rotation.set(...tilt)
  ball(bud,outer,0,0,.124*r,.816*r,.841*r,.33*r)
  ball(bud,inner,0,0,.509*r,.19*r,.18*r,.16*r)
  for(let i=0;i<18;i++){
    const f=i/17,a=i*2.4
    add(bud,i<3||i%5===2?inner:outer,grid(10,6,(u,v)=>{
      const t=u-.5,b=a+t*(3.17-1.53*f)+.52*v
      const cup=(.078+.922*f)*(.68+.16*v+.23*v**4)+.109*t
      const z=(.172+.616*v-.31*f-.67*t*t-.127*v**4+.072*sin(t*8+a)*v)
      return [r*cup*sin(b),r*cup*cos(b),r*z,u,v]
    }))
  }
  return bud
}

// Keep trim and fabric on the same surface, including curved necklines.
export function seam({add,trail},parent,m,edge,fn,rows=32,cols=18,width=.002){
  add(parent,m,grid(cols,rows,fn))
  if(edge)for(const u of [0,1])trail(parent,edge,t=>fn(u,t).slice(0,3),width,rows)
}
