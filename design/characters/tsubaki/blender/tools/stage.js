import * as T from '../../../../../dist/vendor/three.js'
import {GLTFLoader} from '../../../../../dist/vendor/GLTFLoader.js'
import {regalia} from '../../../../../dist/magic.js'
const $=s=>document.getElementById(s),V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion()
const {min,max,cos,sin,PI}=Math,rad=PI/180,clamp=T.MathUtils.clamp
const data=window.payload
const decode=s=>typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),x=>x.charCodeAt(0))
const unpack=s=>new Response(new Blob([decode(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
const display=(el,on)=>{el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))}
const nameOf=o=>o.userData.name||o.name
async function start(){
 const {role,clips,stats,linked,hair,relaxed,cards}=JSON.parse(new TextDecoder().decode(await unpack(data.meta)))
 const {cn,core,limbs}=role
 for(const a of clips)if(a.src)a.src=new Float32Array(decode(a.src).buffer)
 const loader=new GLTFLoader(),canvas=$('canvas'),viewport=$('viewport')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8))
 renderer.setClearColor(0,0)
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,32)
 const greyMat=new T.MeshStandardMaterial({color:0xbfc0c9,roughness:.8,side:T.DoubleSide})
 const actors={}
 const old=!!data.assets.legacy,compact=innerWidth<700
 const enabled=new Set(compact?['near','field']:old?['art','legacy','near','field']:['art','near','field','reference'])
 const labels={art:'批准原画',legacy:'原版',near:'近景',field:'战斗',reference:'银绫'}
 const buttons={}
 let a=clips[0],time=0,playing=false,yaw=0,tilt=0,zoom=1,mode='fit',grey=false,bare=false,path=false,pan=[0,0],last=performance.now()
 const info=id=>id==='art'?(old?'原画 · 正面':'JRPG 稿 · 无旧模型'):id==='reference'?(a.src?'主线 kata · '+(a.family===role.family?role.type:'借势 '+({katana:'刀',spear:'枪',daggers:'双刃',bow:'弓',hammer:'锤',whip:'鞭'}[a.family]||a.family)):['Walk','Run'].includes(a.name)?'Blender · '+a.name:'银绫待机 · 无同名招牌'):id==='legacy'?(a===clips[0]||a===clips[1]?'原片段':'原网格 · 同骨姿驱动'):((stats[id==='field'?'field':'portrait'].triangles).toLocaleString('en-US')+' 三角面')
 function arrangement(){
   const html=[]
   for(const key in buttons){
     const on=enabled.has(key)
     display(buttons[key],on)
     if(on)html.push('<div class="panel"><span>'+labels[key]+'</span><small>'+info(key)+'</small></div>')
   }
   $('labels').innerHTML=html.join('')
   $('art').hidden=!enabled.has('art')
   $('art').style.width=100/enabled.size+'%'
 }
 function stage(){
   const scene=new T.Scene()
   scene.add(new T.HemisphereLight(0xfff8fa,0xded6ee,1.61))
   for(const [color,p,lux] of [[0xfff3e8,[-3,4,5],2.03],[0xe6efff,[2.2,.7,3],.81],[0xcddfff,[1.2,2,-3.7],2.34]]){
     const light=new T.DirectionalLight(color,lux)
     light.position.set(...p);scene.add(light)
   }
   const ground=new T.GridHelper(9,45,0x787a8f,0x999cae)
   ground.material.opacity=.146;ground.material.transparent=true;ground.material.depthWrite=false
   ground.position.y=-.005;scene.add(ground)
   const disc=document.createElement('canvas')
   disc.width=disc.height=128
   const ctx=disc.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,'rgba(22,16,44,.34)');g.addColorStop(1,'rgba(24,24,52,0)')
   ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
   const shade=new T.Mesh(new T.PlaneGeometry(.86,.61),new T.MeshBasicMaterial({map:new T.CanvasTexture(disc),transparent:true,depthWrite:false}))
   shade.rotation.x=-PI/2;scene.add(shade)
   return {scene,shade,ground}
 }
 async function actor(id){
   const asset=await loader.parseAsync(await unpack(data.assets[id]),'')
   const model=asset.scene,{scene,shade,ground}=stage(),mixer=new T.AnimationMixer(model),actions={},bones={},meshes=[],rest=[]
   const ref=id==='reference',legacy=id==='legacy'
   model.traverse(o=>{
     const n=nameOf(o)
     if(o.isMesh){
       if(ref&&(n==='Hilt'||n==='Steel')){o.visible=false;return}
       o.frustumCulled=false
       const locks=o.userData.group?.startsWith('02')||hair.includes(n)||ref&&['Silver','Enamel'].includes(n)
       meshes.push([o,o.material,locks])
     }
     if(o.isBone||legacy&&!o.isMesh&&n){
       bones[n]=o
       rest.push([o,o.position.clone(),o.quaternion.clone()])
     }
   })
   for(const c of asset.animations){
     const action=mixer.clipAction(c);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true
     actions[c.name]=action
   }
   scene.add(model)
   let current,weapon,rig
   if(ref){
     const mount=k=>{
       const p=new T.Group();p.scale.setScalar(.01);bones[k+' hand'].add(p);return p
     }
     rig=new T.Group();scene.add(rig)
     weapon=regalia(mount('right'),mount('left'),rig)
   }
   function sample(n,t){
     const action=actions[n]||Object.values(actions)[0]
     if(current!==action){mixer.stopAllAction();current=action;action.reset().play()}
     action.paused=true;action.time=clamp(t,0,action.getClip().duration)
     mixer.update(0)
   }
   const v=V(),q=Q()
   const morphRest=meshes.filter(([o])=>o.morphTargetInfluences).map(([o])=>[o,o.morphTargetInfluences.slice()])
   let overlaid=false
   function pose(){
     const isOriginal=a===clips[0]||a===clips[1]
     // Manual posing bypasses the mixer's cache. Restore all channels even if
     // the next clip is at the very same time in Idle, including twist helpers.
     const manual=(ref&&a.src)||(legacy&&!isOriginal)||(!ref&&bare)
     if(overlaid&&!manual){
       mixer.stopAllAction();current=null
       for(const [o,p,q] of rest){o.position.copy(p);o.quaternion.copy(q)}
       for(const [o,w] of morphRest)o.morphTargetInfluences.splice(0,w.length,...w)
     }
     overlaid=!!manual
     if(ref){
       model.position.set(0,0,0);model.quaternion.identity()
       rig.visible=!!a.src&&!grey
       if(rig.visible)weapon.equip(a.family,0x6199df)
       else weapon.hide()
       if(!a.src){
         sample(actions[a.name]&&a!==clips[1]?a.name:'Idle',isOriginal?time%3:time)
         for(const [o,p] of rest)if(/ thigh$/.test(nameOf(o)))o.position.copy(p)
       }else{
         sample('Idle',time%3)
         let k=a.times.findIndex(t=>t>=time)
         if(k<0)k=a.times.length-1
         const i=max(k-1,0),f=k===i?0:clamp((time-a.times[i])/(a.times[k]-a.times[i]),0,1)
         const stride=18+4*linked.length,base=i*stride,next=k*stride
         const setP=(p,u)=>p.fromArray(a.src,base+u).lerp(v.fromArray(a.src,next+u),f)
         const setQ=(p,u)=>p.fromArray(a.src,base+u).slerp(q.fromArray(a.src,next+u),f)
         setP(model.position,0);setQ(model.quaternion,3);setP(bones.pelvis.position,7)
         for(const [idx,n] of linked.entries())if(bones[n])setQ(bones[n].quaternion,10+4*idx)
         const up=V(0,.003,0).applyQuaternion(bones.pelvis.quaternion.clone().invert())
         for(const [o,p] of rest)if(/ thigh$/.test(nameOf(o)))o.position.copy(p).add(up)
         for(const side of ['right','left'])for(const [arc,key] of [['elbow','elbow'],['knee','shin']]){
           bones[side+' '+arc+' arc']?.quaternion.identity().slerp(bones[side+' '+key].quaternion,.5)
         }
         for(const [o] of meshes)if(o.morphTargetDictionary?.Grip!=null)o.morphTargetInfluences[o.morphTargetDictionary.Grip]=nameOf(o)==='Grip_L'&&['katana','whip','special'].includes(a.family)?0:1
         const [weight,x,reach,pull,flight,raised,ultimate,drive]=a.src.slice(base+stride-8,base+stride).map((v,j)=>v+(a.src[next+stride-8+j]-v)*f)
         if(!grey)weapon.pose(2+time,drive,0,0,0,{weight,x,reach,pull,flight,raised,ultimate,move:a.move},V(...role.mark))
       }
     }else if(legacy&&!isOriginal){
       sample('Idle',0)
       model.position.copy(actors.near.bones.Origin.position);model.quaternion.copy(actors.near.bones.Origin.quaternion)
       for(const [n,o] of Object.entries(bones)){
         const fresh=actors.near.bones[n]
         if(fresh&&/^Lash[012]$/.test(n)){
           const base=actors.near.bones.KaeritogeCurve
           o.position.copy(base.worldToLocal(fresh.getWorldPosition(V())))
           o.quaternion.copy(base.getWorldQuaternion(Q()).invert().multiply(fresh.getWorldQuaternion(Q())))
         }else if(fresh){o.quaternion.copy(fresh.quaternion);o.position.copy(fresh.position)}
       }
       for(const [o] of meshes){
         const fresh=actors.near.byName[nameOf(o)]
         if(o.morphTargetInfluences&&fresh?.morphTargetInfluences)o.morphTargetInfluences.splice(0,o.morphTargetInfluences.length,...fresh.morphTargetInfluences)
       }
     }else{
       model.position.set(0,0,0);model.quaternion.identity()
       sample(a.name,time)
     }
     if(!ref&&isOriginal){
       for(const [o] of meshes)if(o.morphTargetDictionary?.Relax!=null&&(a===clips[0]||nameOf(o).startsWith('RightGrip')))o.morphTargetInfluences[0]=+bare
       if(bare)for(const [n,q] of Object.entries(relaxed))bones[n].quaternion.fromArray(q)
     }
     model.updateMatrixWorld(true)
     const anchor=(ref?bones.pelvis:bones[core[0]]).getWorldPosition(V())
     shade.position.set(anchor.x,0,anchor.z)
     shade.material.opacity=clamp((1.52-anchor.y)/.42,.1,1)
     for(const [o,m,h] of meshes){
       o.material=grey?greyMat:m;o.visible=!(bare&&(o.userData.group?.startsWith('08')||nameOf(o).startsWith('Kaeritoge_')))&&!(grey&&h)&&!(mode==='head'&&o.userData.group?.startsWith('08'))
     }
   }
   const trace=new T.Group();scene.add(trace)
   const tip=()=>{
     const last=bones.Lash160
     if(role.family==='whip'&&last)return last.getWorldPosition(V())
     if(!ref&&bones.StarCore)return bones.StarCore.getWorldPosition(V())
     if(ref)return a.src?weapon.end.clone():null
     const obj=bones[role.grip[0]]
     return obj?.localToWorld(V(...role.tip))
   }
   return {scene,model,bones,pose,trace,tip,byName:Object.fromEntries(meshes.map(([o])=>[nameOf(o),o]))}
 }
 const ids=['near','field','reference',...(old?['legacy']:[])]
 for(const key of ['art',...(old?['legacy']:[]),'near','field','reference']){
   const btn=document.createElement('button');btn.textContent=labels[key]
   btn.onclick=()=>{
     if(enabled.has(key)){
       if(Array.from(enabled).filter(k=>k!=='art').length===1&&key!=='art')return
       enabled.delete(key)
     }else enabled.add(key)
     arrangement();draw()
   }
   $('panes').append(btn);buttons[key]=btn
 }
 await Promise.all(ids.map(async id=>{actors[id]=await actor(id)}))
 window.payload=null
 const initial={Walk:'步行',Run:'跑步',[clips[0].name]:'待机',[clips[1].name]:role.signature}
 let lastClip,points={}
 function draw(){
   const W=viewport.clientWidth,H=viewport.clientHeight
   if(W<1||H<1)return
   if(renderer.domElement.width!==Math.floor(W*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(H*renderer.getPixelRatio()))renderer.setSize(W,H,false)
   const visible=Object.keys(buttons).filter(k=>enabled.has(k)&&k!=='art')
   const w=W/visible.length,aspect=w/H
   const near=actors.near,nb=near.bones
   const pose=()=>{near.pose();for(const k of visible)if(k!=='near')actors[k].pose()}
   if(path&&lastClip!==a){
     const orig=time
     points={}
     for(const k of ids)points[k]=[]
     for(const t of a.times){
       time=t;for(const k of ids)actors[k].pose()
       for(const k of ids){const p=actors[k].tip();if(p)points[k].push(p)}
     }
     for(const k of ids){
       const g=actors[k].trace
       for(const l of g.children){l.material.dispose();l.geometry.dispose()}
       g.clear()
       if(points[k].length>1){
         const line=new T.Line(new T.BufferGeometry().setFromPoints(points[k]),new T.LineBasicMaterial({color:0x9b5231,transparent:true,opacity:.57}))
         g.add(line)
       }
     }
     time=orig;lastClip=a
   }
   pose()
   const origin=nb.Origin.position
   let center=V(origin.x,role.gaze+origin.y*.82,origin.z),scale=role.frame,span=1.226
   if(enabled.has('art')&&role.artFrame)[scale,span]=role.artFrame
   if(a.src||a===clips[1]){scale=max(scale,a.src?(role.attackHeight||2.43):role.frame);span=role.clipWidth||1.78}
   if(mode==='fit'&&(a.name==='Run'||a.name==='Walk'))span=a.name==='Run'?1.584:1.451
   if(mode==='fit'&&a===clips[1]){span=2.715;center.x=-.452}
   if(mode==='fit'&&a.src){center.z+=.862;center.y+=.31;span=3.67;scale=3.08}
   if(mode==='wide'){
     const {lo,hi,edges}=a.bounds,[l,r]=edges[(Math.round(yaw/5)%72+72)%72]
     center.set(cos(yaw*rad)*(r+l)*.5,(lo+hi)*.5,-sin(yaw*rad)*(r+l)*.5)
     scale=hi-lo+.295;span=r-l+.369
   }
   if(mode==='head'){center=nb[core[4]].getWorldPosition(V());center.y+=role.headLift??.032;scale=role.headFrame||.49;span=scale*.923}
   if(mode==='hand'||mode==='left'){center=nb[limbs[+(mode==='left')][5]].getWorldPosition(V());center.y-=mode==='left'?.034:.093;scale=role.handFrame||.49;span=scale*.89}
   if(mode==='foot'){center.y=origin.y+.195;scale=.62;span=1.04}
   if(mode==='blade'){center=near.tip()||center;scale=.88;span=.75}
   const size=max(scale,span/aspect)/zoom,cs=cos(tilt*rad),angle=yaw*rad
   camera.top=size*.5;camera.bottom=-size*.5;camera.left=-aspect*size*.5;camera.right=-camera.left
   camera.updateProjectionMatrix()
   center.addScaledVector(V(cos(angle),0,-sin(angle)),pan[0]).add(V(0,pan[1],0))
   camera.position.set(sin(angle)*cs,sin(tilt*rad),cos(angle)*cs).multiplyScalar(8).add(center)
   camera.lookAt(center)
   renderer.setScissorTest(true)
   visible.forEach((id,i)=>{
     const obj=actors[id]
     obj.trace.visible=path&&!(id==='reference'&&!a.src)
     renderer.setViewport(i*w,0,w,H);renderer.setScissor(i*w,0,w+.6,H)
     renderer.render(obj.scene,camera)
   })
   $('scrub').value=time
   const at=a.beats.findIndex(n=>Math.abs(n-time)<.0085)
   $('frame').value=(at>=0?(time*60).toFixed(2):String(Math.round(time*60))).padStart(2,'0')+' / '+Math.round(60*a.seconds)+' 帧'
   $('clock').value=time.toFixed(3)+' s'
   $('cue').textContent=a.src?(at>=0?'第 '+(at+1)+' 拍 · '+a.title:a.label+' · '+a.beats.length+' 拍'):(a===clips[1]?role.signature:['Run','Walk'].includes(a.name)?'银绫源曲线 · 60 fps':cn+' · '+role.weapon)
   $('focus').value=mode
   display($('grey'),grey);display($('path'),path);display($('bare'),bare)
   document.querySelectorAll('[data-y]').forEach(e=>display(e,Math.abs((yaw-e.dataset.y)%360)<.1))
 }
 function play(on){playing=on;last=performance.now();$('play').textContent=on?'暂停':'播放'}
 function set(t){play(false);time=clamp(t,0,a.seconds);draw()}
 function choose(n,at=0){
   a=clips.find(c=>c.name===n)||clips[0]
   if(a!==clips[0])bare=false
   $('clip').value=a.name;$('scrub').max=a.seconds
   $('beats').innerHTML=a.beats.map(t=>'<i style="left:'+100*t/a.seconds+'%"></i>').join('')
   $('impact').disabled=!a.beats.length
   $('info').textContent='60 fps · '+((a.card||a.name).replaceAll('_',' / '))
   arrangement();set(at)
 }
 function step(d){const f=time*60;set((d>0?Math.floor(f+.0001)+1:Math.ceil(f-.0001)-1)/60)}
 function reset(){yaw=0;zoom=1;tilt=0;pan=[0,0];mode='fit';grey=false;bare=false;path=false}
 for(const c of clips)$('clip').add(new Option(initial[c.name]||c.label+' · '+c.title,c.name))
 const effects=document.createElement('optgroup')
 effects.label='法术或辅助 · 无独立武器轨道'
 for(const c of cards)if(!c.moves.length){
   const option=new Option(c.label+' · '+c.name,c.id);option.disabled=true;effects.append(option)
 }
 $('clip').append(effects)
 $('weapon').textContent=role.weapon+' · '+role.type;$('tag').textContent=role.tagline
 $('art').src=data.art
 const image=src=>{$('image').querySelector('img').src=src;$('image').showModal()}
 $('showArt').onclick=$('art').onclick=()=>image(data.art)
 $('sheet').hidden=!data.sheet;$('sheet').onclick=()=>image(data.sheet)
 $('image').onclick=()=>$('image').close()
 $('clip').onchange=e=>choose(e.target.value)
 $('focus').onchange=e=>{mode=e.target.value;zoom=1;pan=[0,0];draw()}
 $('scrub').oninput=e=>set(+e.target.value)
 $('play').onclick=()=>play(!playing);$('next').onclick=()=>step(1);$('prev').onclick=()=>step(-1)
 $('impact').onclick=()=>set(a.beats.find(t=>t>time+.0001)??a.beats[0])
 $('reset').onclick=()=>{reset();draw()}
 $('bare').onclick=()=>{bare=!bare;path=false;choose(clips[0].name,a===clips[0]?time:0)}
 $('grey').onclick=()=>{grey=!grey;draw()};$('path').onclick=()=>{path=!path;draw()}
 document.querySelectorAll('[data-y]').forEach(e=>e.onclick=()=>{yaw=+e.dataset.y;tilt=0;draw()})
 const fingers=new Map()
 function span(){const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)}
 canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
 canvas.onpointermove=e=>{
   if(!fingers.has(e.pointerId))return
   const prev=fingers.get(e.pointerId),d=fingers.size>1&&span();fingers.set(e.pointerId,e)
   if(d)zoom=clamp(zoom*span()/d,.33,9)
   else if(e.shiftKey||e.buttons===2){pan[0]-=(e.x-prev.x)*.003/zoom;pan[1]+=(e.y-prev.y)*.003/zoom}
   else{yaw-=(e.x-prev.x)*.46;tilt=clamp(tilt+(e.y-prev.y)*.29,-77,77)}
   draw()
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-.001*e.deltaY),.33,9);draw()}
 addEventListener('keydown',e=>{
   if(e.target.matches('input,select')||$('image').open)return
   if(!['ArrowLeft','ArrowRight','Space'].includes(e.code))return
   e.preventDefault()
   if(e.code==='Space')play(!playing);else step(e.code==='ArrowLeft'?-1:1)
 })
 new ResizeObserver(draw).observe(viewport)
 function tick(now){
   if(playing){time=(time+max(0,now-last)*.001*(+$('speed').value))%a.seconds;draw()}
   last=now;requestAnimationFrame(tick)
 }
 choose(a.name);$('busy').hidden=true
 window.studio={clips:clips.map(({name,seconds,beats,title,times})=>({name,seconds,beats,title,times})),take(o){
   reset();enabled.clear();for(const k of o.show)enabled.add(k)
   yaw=o.angle||0;tilt=o.tilt||0;zoom=o.zoom||1;pan=o.pan||[0,0];mode=o.focus||'fit';grey=!!o.grey;bare=!!o.bare;path=!!o.path
   choose(o.name,o.t||0)
 },at:set,state:()=>({name:a.name,time,playing,mode,grey,bare,path,yaw,enabled:[...enabled],draws:renderer.info.render.calls})}
 requestAnimationFrame(tick)
}
start().catch(e=>{$('busy').textContent='载入失败 · '+e.message;console.error(e)})
