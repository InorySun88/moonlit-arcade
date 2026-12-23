import * as T from '../../../../../dist/vendor/three.js'
import {GLTFLoader} from '../../../../../dist/vendor/GLTFLoader.js'
import {loadOriginal} from './model.js'
import {regalia} from '../../../../../dist/magic.js'
const $=s=>document.getElementById(s),V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion()
const {min,max,cos,sin,PI}=Math,rad=PI/180,clamp=T.MathUtils.clamp
const data=window.payload
const decode=s=>typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),x=>x.charCodeAt(0))
const unpack=s=>new Response(new Blob([decode(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
const display=(el,on)=>{el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))}
const nameOf=o=>o.userData.name||o.name
async function start(){
 const {role,clips,stats,linked,joints}=JSON.parse(new TextDecoder().decode(await unpack(data.meta)))
 const {cn,core,limbs}=role
 for(const c of clips){
   const d=c.form==='kata'?clips.find(t=>t.name===c.card):c
   for(const k of ['src','old'])if(d[k])c[k]=typeof d[k]==='string'?new Float32Array(decode(d[k]).buffer):d[k]
 }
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
 let a=clips.find(t=>t.name===role.representation)||clips[0],time=0,playing=false,yaw=0,tilt=0,zoom=1,mode='fit',grey=false,path=false,pan=[0,0],last=performance.now()
 function info(id){
   if(id==='art')return '设定 · 固定正面'
   if(id==='legacy')return a.form==='gait'?'原版待机 · 无走跑':a.form==='study'?'原版站姿':a.form==='kata'?'主线化身外观':'主线实装'
   if(id==='reference')return a.src?'主线 kata · '+a.family:a.form==='gait'?'Blender · '+a.name:'银绫待机 · 无对应段'
   return stats[id==='field'?'field':'portrait'].triangles.toLocaleString('en-US')+' 三角面'
 }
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
 async function original(){
   const obj=await loadOriginal(data.assets.legacy),{scene,shade}=stage(),trace=new T.Group()
   const {root,meshes,uniforms}=obj,group=Object.fromEntries(joints.map((k,i)=>[k,obj.joints[i]]))
   const paint=meshes.map(o=>o.material)
   const hide=meshes.map(o=>o.geometry.attributes.fibre||o.material.transparent&&o.parent===obj.face||
     ['Fringe','Mane'].includes(joints[obj.joints.indexOf(o.parent)]))
   const rings=meshes.flatMap(o=>{
     const p=o.geometry.attributes.position
     if(p.count!==731)return []
     const k=joints[obj.joints.indexOf(o.parent)]
     if(!k?.endsWith('Patella'))return []
     return [{p,n:o.geometry.attributes.normal,rest:p.array.slice(),nr:o.geometry.attributes.normal.array.slice(),k:k.replace('Patella','Knee')}]
   })
   scene.add(root,trace)
   function pose(){
     let k=a.times.findIndex(t=>t>=time)
     if(k<0)k=a.times.length-1
     const i=max(k-1,0),f=k===i?0:clamp((time-a.times[i])/(a.times[k]-a.times[i]),0,1)
     const stride=11*joints.length+6,base=i*stride,next=k*stride
     const p=(dst,j)=>dst.fromArray(a.old,base+j).lerp(V().fromArray(a.old,next+j),f)
     for(const [i,o] of obj.joints.entries()){
       p(o.position,i*11)
       o.quaternion.fromArray(a.old,base+11*i+3).slerp(Q().fromArray(a.old,next+11*i+3),f).normalize()
       p(o.scale,i*11+7)
       o.visible=a.old[(f<.5?base:next)+11*i+10]>.5
     }
     for(const {p,n,rest,nr,k} of rings){
       for(let j=0;j<=16;j++){
         const t=clamp((15-j)/14,0,1),theta=group[k].rotation.x*t*t*(3-2*t)
         const c=cos(theta),s=sin(theta)
         for(const [a,v] of [[p.array,rest],[n.array,nr]])for(let r=j*129;r<j*129+129;r+=3){
           a[r+1]=v[r+1]*c-v[r+2]*s;a[r+2]=v[r+1]*s+v[r+2]*c
         }
       }
       p.needsUpdate=n.needsUpdate=true
     }
     p(uniforms.gaze.value,stride-6);p(uniforms.expression.value,stride-3)
     for(const [i,o] of meshes.entries()){
       o.material=grey?greyMat:paint[i];o.visible=!(grey&&hide[i])
     }
     shade.position.set(root.position.x,0,root.position.z);root.updateMatrixWorld(true)
   }
   const tip=()=>group[role.grip[0]]?.localToWorld(V(...role.tip))
   return {pose,root,scene,trace,tip}
 }
 async function actor(id){
   if(id==='legacy')return original()
   const asset=await loader.parseAsync(await unpack(data.assets[id]),'')
   const model=asset.scene,{scene,shade,ground}=stage(),mixer=new T.AnimationMixer(model),actions={},bones={},meshes=[],rest=[]
   const ref=id==='reference'
   model.traverse(o=>{
     const n=nameOf(o)
     if(o.isMesh){
       if(ref&&(n==='Hilt'||n==='Steel')){o.visible=false;return}
       o.frustumCulled=false
       const locks=o.userData.group?.startsWith('02')||ref&&['Silver','Enamel'].includes(n)
       meshes.push([o,o.material,locks])
     }
     if(o.isBone){
       bones[n]=o
       rest.push([o,o.position.clone(),o.quaternion.clone()])
     }
   })
   for(const c of asset.animations){
     const action=mixer.clipAction(c);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true
     actions[c.name]=action
   }
   scene.add(model)
   let current,weapon,rig,arrows
   if(ref){
     const mount=k=>{
       const p=new T.Group();p.scale.setScalar(.01);bones[k+' hand'].add(p);return p
     }
     rig=new T.Group();scene.add(rig)
     weapon=regalia(mount('right'),mount('left'),rig)
     weapon.equip('bow',0x6199df)
     arrows=rig.children.filter(o=>o.isGroup&&o.children.length===3&&o.children[0].geometry?.attributes.position.count===76)
     if(arrows.length!==5)throw Error('bow assembly')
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
     const manual=ref&&a.src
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
         const stride=65+7*linked.length,base=i*stride,next=k*stride
         const setP=(p,u)=>p.fromArray(a.src,base+u).lerp(v.fromArray(a.src,next+u),f)
         const setQ=(p,u)=>p.fromArray(a.src,base+u).slerp(q.fromArray(a.src,next+u),f)
         setP(model.position,0);setQ(model.quaternion,3)
         for(const [idx,n] of linked.entries())if(bones[n]){
           setP(bones[n].position,7+7*idx);setQ(bones[n].quaternion,10+7*idx)
         }
         for(const side of ['right','left'])for(const [arc,key] of [['elbow','elbow'],['knee','shin']]){
           bones[side+' '+arc+' arc']?.quaternion.identity().slerp(bones[side+' '+key].quaternion,.5)
         }
         for(const [o] of meshes)if(o.morphTargetDictionary?.Grip!=null)o.morphTargetInfluences[o.morphTargetDictionary.Grip]=nameOf(o)==='Grip_L'&&['katana','whip','special'].includes(a.family)?0:1
         const [weight,x,reach,pull,flight,raised,ultimate,drive]=a.src.slice(base+stride-58,base+stride-50)
         if(!grey){
           weapon.pose(2+time,drive,0,0,0,{weight,x,reach,pull,flight,raised,ultimate,move:a.move},V(0,1.17,2.1))
           for(const [j,o] of arrows.entries()){
             const u=stride-40+j*8
             const a0=a.src[base+u+7]>.5,a1=a.src[next+u+7]>.5
             o.visible=f<.5?a0:a1
             if(a0&&a1){setP(o.position,u);setQ(o.quaternion,u+3)}
             else if(o.visible){const r=(a0?base:next)+u;o.position.fromArray(a.src,r);o.quaternion.fromArray(a.src,r+3)}
           }
           for(const o of rig.children)if(o.material?.uniforms?.travel)o.visible=false
         }
       }
     }else{
       model.position.set(0,0,0);model.quaternion.identity()
       sample(a.name,time)
     }
     model.updateMatrixWorld(true)
     const anchor=(ref?bones.pelvis:bones[core[0]]).getWorldPosition(V())
     shade.position.set(anchor.x,0,anchor.z)
     shade.material.opacity=clamp((1.52-anchor.y)/.42,.1,1)
     for(const [o,m,h] of meshes){
       o.material=grey?greyMat:m;o.visible=!(grey&&h)&&!(mode==='head'&&o.userData.group?.startsWith('08'))
     }
   }
   const trace=new T.Group();scene.add(trace)
   const tip=()=>{
     if(ref)return a.src&&arrows[0].visible?arrows[0].position.clone():null
     if(a.form==='kata')return bones.Bolt0.scale.x>.5?bones.Bolt0.getWorldPosition(V()):null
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
 const initial={Walk:'步行',Run:'跑步',Idle:'待机',Display:'设定图姿势',Invitation:role.signature,Recover:'伏地 · 起身'}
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
         const line=new T.Line(new T.BufferGeometry().setFromPoints(points[k]),new T.LineBasicMaterial({color:0x9b5231,transparent:true,opacity:.82}))
         g.add(line)
       }
     }
     time=orig;lastClip=a
   }
   pose()
   const origin=nb.Origin.position
   let center=V(origin.x,role.gaze+origin.y*.87,origin.z),scale=role.frame,span=role.width||2.183
   if(enabled.has('art')&&role.artFrame)[scale,span]=role.artFrame
   if(a.src&&enabled.has('reference')){center.y+=.11;scale=max(scale,2.629);span=max(span,2.394)}
   if(mode==='fit'&&enabled.has('legacy')){
     center.y+=.173
     scale=max(scale,2.62)
     span=max(span,3.12)
   }
   if(mode==='wide'){center.y=1.22+origin.y*.6;scale=2.914;span=3.456}
   if(path&&a.form==='kata'&&['fit','wide'].includes(mode)){
      const bounds=new T.Box3().setFromPoints([...points.near,...points.reference])
      bounds.expandByPoint(center.clone().add(V(.99,1.14,.52)));bounds.expandByPoint(center.clone().sub(V(.99,1.1,1.16)))
      bounds.getCenter(center)
      const s=bounds.getSize(V())
      span=max(span,Math.hypot(s.x*cos(yaw*rad),s.z*sin(yaw*rad))*1.24)
      scale=max(scale,s.y*1.094)
   }
   if(mode==='head'){center=nb[core[4]].getWorldPosition(V());center.y+=role.headLift??.032;scale=role.headFrame||.49;span=scale*.923}
   if(mode==='hand'||mode==='left'){center=nb[limbs[+(mode==='left')][5]].getWorldPosition(V());center.y+=mode==='left'?.037:-.014;scale=role.handFrame||.49;span=scale*.89}
   if(mode==='foot'){center.y=origin.y+.148;scale=.575;span=.752}
   if(mode==='blade'){center=near.tip()||center;scale=.88;span=.75}
   const size=max(scale,span/aspect)/zoom,cs=cos(tilt*rad),angle=yaw*rad
   if(enabled.has('art')){
     const [,,width,height]=role.crop
     const [high,baseline]=role.registration||[role.height,height]
     const ratio=H/size,artHeight=high*ratio
     $('flat').style.width=artHeight*width/height+'px'
     $('flat').style.top=(H*.5+ratio*(center.y-origin.y*.87)-artHeight*(baseline/height-.5))+'px'
   }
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
   $('cue').textContent=at>=0?'第 '+(at+1)+' 拍 · '+a.title:a.form==='gait'?'银绫源曲线 · 60 fps':a.label+' · '+a.title+(a.beats.length?' · '+a.beats.length+' 拍':'')
   $('focus').value=mode
   display($('grey'),grey);display($('path'),path)
   document.querySelectorAll('[data-y]').forEach(e=>display(e,Math.abs((yaw-e.dataset.y)%360)<.1))
 }
 function play(on){playing=on;last=performance.now();$('play').textContent=on?'暂停':'播放'}
 function set(t){play(false);time=clamp(t,0,a.seconds);draw()}
 function choose(n,at=0){
   a=clips.find(c=>c.name===n)||clips[0]
   $('clip').value=a.name;$('scrub').max=a.seconds
   $('beats').innerHTML=a.beats.map(t=>'<i style="left:'+100*t/a.seconds+'%"></i>').join('')
   $('impact').disabled=!a.beats.length
   $('info').textContent='60 fps · '+((a.card||a.name).replaceAll('_',' / '))
   arrangement();set(at)
 }
 function step(d){const f=time*60;set((d>0?Math.floor(f+.0001)+1:Math.ceil(f-.0001)-1)/60)}
 function reset(){yaw=0;zoom=1;tilt=0;pan=[0,0];mode='fit';grey=false;path=false}
 for(const c of clips)$('clip').add(new Option(initial[c.name]||c.label+' · '+c.title,c.name))
 $('weapon').textContent=role.weapon+' · '+role.type;$('tag').textContent=role.tagline
 $('flat').src=data.art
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
 window.studio={clips:clips.map(({name,seconds,beats,title,times,form,linked})=>({name,seconds,beats,title,times,form,linked})),take(o){
   reset();enabled.clear();for(const k of o.show)enabled.add(k)
   yaw=o.angle||0;tilt=o.tilt||0;zoom=o.zoom||1;pan=o.pan||[0,0];mode=o.focus||'fit';grey=!!o.grey;path=!!o.path
   choose(o.name,o.t||0)
 },at:set,state:()=>({name:a.name,time,playing,mode,grey,path,yaw,enabled:[...enabled],draws:renderer.info.render.calls})}
 requestAnimationFrame(tick)
}
start().catch(e=>{$('busy').textContent='载入失败 · '+e.message;console.error(e)})
