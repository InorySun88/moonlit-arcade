import * as T from './vendor/three.js'
import {sluice} from './tidemaw-sluice.js'
import {characterModel} from './character-model.js'
import {ellipsoid,tube,join,fade,clamp,tau} from './geometry.js'

// Source frames at 30 fps. The last value is reach in rig space, measured from
// the root to the cup at contact. The vortex lands on the advancing wave.
const lashR=['LashR',40,13,3.14],lashL=['LashL',40,13,3.06]
const pair=['Undertow',52,13,3.1],wave=['Maelstrom',72,50,0]
const moves={tidemaw_pair:pair,tidemaw_guard:['Guard',30,7,0],
  phase_1:['Keelhaul',50,25,2.95],phase_2:pair,phase_3:wave,burst_ultimate:wave}
const size=1.29

// A polar grid rises into a moving crest. Its distance at frame 50 is the
// actual distance to the target, even when the player finishes a combo close.
export function undertow(root){
  const radius={value:0},force={value:0},time={value:0},pull={value:0},opacity={value:1}
  const surf=new T.Mesh(new T.PlaneGeometry(1,1,144,74),new T.ShaderMaterial({
    uniforms:{radius,force,time,pull,opacity},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float radius,force,time,pull;
      varying vec4 sheet;
      varying vec2 coord;
      void main(){
        float a=uv.x*6.2831853, r=uv.y*7.4;
        vec2 p=vec2(sin(a),cos(a))*r;
        float swell=sin(a*11.+time*1.9)*.54+sin(a*17.-time*3.)*.27+sin(a*37.+r*3.)*.19;
        float d=r-radius+.067*swell;
        float ridge=force*exp(-d*d*7.)*(.88+.27*swell);
        float lines=sin(12.*r+time*(2.+5.*pull)+4.*a+1.2*swell);
        float y=.024+.016*lines+ridge+.25*pull*(.4+.3*lines+.3*swell)*smoothstep(.3,1.4,r)*(1.-smoothstep(2.2,5.,r));
        sheet=vec4(r,d,ridge,swell);
        coord=p;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,y,p.y,1.);
      }`,
    fragmentShader:`
      uniform float force,time,pull,opacity;
      varying vec4 sheet;
      varying vec2 coord;
      void main(){
        float r=sheet.x,d=sheet.y,crest=sheet.z;
        float swirl=atan(coord.y,coord.x)*5.+1.6*sheet.w;
        float threads=sin(r*17.+swirl+time*(1.7+7.*pull)+sin(r*6.-time)*1.7);
        float lace=sin(coord.x*25.+time*4.)*sin(coord.y*21.-time*3.)+sin(39.*r+swirl)*.6;
        float mantle=1.-smoothstep(1.76,3.05+2.35*pull,r+.13*sheet.w);
        float spiral=smoothstep(.74,1.,threads+.24*lace)*(.34+.56*pull);
        float wash=force*(1.-smoothstep(.04,.93,abs(d)));
        float froth=smoothstep(.48,.95,crest+.17*lace+.17*threads);
        vec3 ink=mix(vec3(.008,.066,.12),vec3(.02,.87,.76),clamp(spiral+crest+.28*pull,0.,1.));
        ink+=vec3(.41,1.,.96)*(wash*.33+2.1*froth);
        float alpha=clamp(mantle*(.46+spiral)+.72*wash+.31*froth,0.,.96)*opacity;
        if(alpha<.01)discard;
        gl_FragColor=vec4(ink,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  const spray=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    color:0xb5fff4,transparent:true,opacity:.82,depthWrite:false}),108)
  const drop=new T.Object3D()
  for(const o of [surf,spray]){
    o.frustumCulled=false;o.raycast=()=>{};o.renderOrder=o===surf?1:2
    root.add(o)
  }
  surf.name='Tide pool';spray.name='Spindrift'
  function sample(t,move,q,distance,dead=0){
    const f=q*72,cast=move==='Maelstrom',slam=move==='Keelhaul'
    const contact=cast?(f-47)/30:slam?(q*50-25)/30:-1
    time.value=t
    opacity.value=1-fade(dead,.36,.84)
    pull.value=cast?fade(f,0,30)*(1-fade(f,44,50)):move==='Gather'?.69*Math.sin(Math.PI*q):0
    radius.value=cast?(f<50?1.65+(distance-1.65)*clamp((f-47)/3):distance+(f-50)*.165):2.93+contact*2
    force.value=(cast?1.22:slam?.39:0)*fade(contact,-.03,.083)*(1-fade(contact,.146,.62))
    surf.position.y=spray.position.y=-root.position.y/root.scale.y
    spray.visible=contact>=0&&contact<.68
    if(!spray.visible)return
    for(let i=0;i<spray.count;i++){
      const seed=(i*.618034)%1,a=cast?i*tau/spray.count:(seed-.5)*.87
      const u=clamp(contact/(.33+seed*.35)),v=u*(1-u),w=(.07+.12*seed)*v
      const r=(cast?distance-.42:2.85)+u*(.55+seed*1.36)
      drop.position.set(r*Math.sin(a),.035+v*(cast?3.6+4.23*seed:1.85+2.1*seed),r*Math.cos(a))
      drop.rotation.set(0,a,0);drop.rotateX(.39+2.32*u)
      drop.scale.set(w,3.6*w,w)
      drop.updateMatrix();spray.setMatrixAt(i,drop.matrix)
    }
    spray.instanceMatrix.needsUpdate=true
  }
  return {sample,release(){
    spray.dispose()
    for(const o of [surf,spray]){o.geometry.dispose();o.material.dispose();o.removeFromParent()}
  }}
}

function silhouette(){
  const shapes=[ellipsoid(0,1.72,.32,1.13,.92,1.04),ellipsoid(0,2.91,-.45,1.52,1.68,.71)]
  for(const s of [-1,1]){
    shapes.push(tube([[s*.6,1.37,.2],[s*1.6,1.62,.44],[s*1.84,2.81,.71],[s*1.24,2.64,.92]],.32))
    for(const k of [-1,0,1])shapes.push(tube([[0,1.46,0],[s*1.18,.63,k],[s*1.72,.28,k*1.45],[s*2,.2,k*1.23]],.24))
  }
  const mesh=new T.Mesh(join(shapes),new T.MeshStandardMaterial({color:0x18304a,emissive:0x092838}))
  mesh.layers.enable(2)
  return mesh
}

export function tidemaw(root,read,coat,pulse,ash,temper,room){
  const clearGate=room?.surfaces&&room.home!=null?sluice(room):null
  const water=undertow(root),proxy=silhouette()
  let left=false,gills,hurt=-10,prior=0,wasLow=0,rise=-10,handSpace=0
  root.add(proxy)
  const skin=characterModel('raid_tidemaw',root,on=>{proxy.visible=!on},mat=>{
    coat(mat)
    if(mat.name==='Tide')gills=mat
  },read)
  skin.start()
  function score(clip){
    let attack=moves[clip.id]
    if(!attack){attack=left?lashL:lashR;left=!left}
    const [move,n,first,reach]=attack,impact=first/30,cadence=attack===pair?14/30:.206
    for(const h of clip.hits)h.at=impact+Math.round((h.at-clip.impact)/.206)*cadence
    Object.assign(clip,{move,impact,cadence,last:clip.hits.at(-1)?.at??impact,span:n/30,
      stationary:!reach,reach:reach*size,surge:attack===wave})
  }
  function pose(t,prep=0,lunge=0,hit=0,dead=0,stun=0,dissolve=0,move='',beat,aim,stage=0,low=0,shatter,frame,q=null){
    if(hit>prior)hurt=t
    prior=hit
    pulse.value=hit*hit;ash.value=Math.max(dissolve,fade(dead,.66,1))
    if(wasLow>0&&!low)rise=t
    wasLow=low
    if(dead){move='Fall';q=dead}
    else if(!move&&low>0){move='Recover';q=18*low/69}
    else if(!move&&t-rise<31/30&&rise>hurt){move='Recover';q=(38+30*(t-rise))/69}
    else if(!move&&t-hurt<14/30){move='Hurt';q=(t-hurt)*30/14}
    const drive=move==='Maelstrom'?fade(q,.01,.61)*(1-fade(q,.69,.95)):move==='Gather'?Math.sin(Math.PI*q):0
    if(proxy.visible)proxy.rotation.x=.06*prep-.2*lunge+.46*dead
    temper.value=stun?-.8:stage>=2?.18:0
    if(gills)gills.emissiveIntensity=(1.07+.22*Math.cos(t*3.14)+4.9*drive)*(1-dead)
    skin.sample(move||'Idle',t,q==null?null:Math.min(.99999,q))
    water.sample(t,move,q,aim?Math.hypot(aim.x-root.position.x,aim.z-root.position.z)/size:4.2,dead)
  }
  return {root,pose,score,raid:true,warning:'Gather',height:3.3,lift:0,shade:1.48,lordScale:size,surface:1.83,energy:0x51f9d3,
    // Leave the entire party above the hand on a short landscape screen.
    // As the HUD fades, return to a low, centred view of the contact.
    frameArena(pos,target,rear,locked,dt){
      const room=locked?0:1-fade(globalThis.innerHeight||810,340,810)
      handSpace+=(room-handSpace)*(dt?1-Math.exp(-12*dt):1)
      pos.x+=1.85*handSpace;pos.z+=.46*handSpace
      pos.y+=1.37+1.06*rear-1.39*handSpace
      target.x+=3.06*handSpace;target.y-=.12+.94*rear+1.35*handSpace
    },
    eyes(point){
      const head=skin.scene?.getObjectByName('Head')
      return head?head.localToWorld(point.set(0,.18,.73)):root.localToWorld(point.set(0,2.07,1.04))
    },
    style:{key:'tidemaw',heavy:true,ranged:false},get filmSkin(){return skin},refreshSkin:skin.refresh,
    release(){
      skin.stop();gills=null;water.release();clearGate?.()
      proxy.geometry.dispose();proxy.material.dispose()
      root.removeFromParent()
    }}
}
