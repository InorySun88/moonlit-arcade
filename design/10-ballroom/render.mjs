// Optional local capture using an installed Playwright. No server or user save.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {views} from '../../dist/ballroom-plan.js'

const here=fileURLToPath(new URL('.',import.meta.url))
const dist=resolve(here,'../../dist')
const {chromium}=createRequire(import.meta.url)('playwright')
const [,,mode,...selected]=process.argv
assert(['before','after','tour','mobile','models','walk','direct'].includes(mode),'Pick before, after, tour, mobile, models, walk or direct')
const direct=mode==='direct'
const ids=mode==='walk'?[]:selected.length?selected.map(Number):Array.from({length:110},(_,i)=>i)
assert(ids.every(i=>Number.isInteger(i)&&i>=0&&i<110))
const comparison=mode==='before'||mode==='after'
const bench=comparison&&process.env.BENCH
const mobile=mode==='mobile'||bench==='mobile'
const framing={...views,1:[-.21,.153],3:[.09,.226],4:[.47,.181],7:[-.05,.287],18:[-.442,.053],28:[.0,.032],51:[-.334,.059],56:[-2.88,.022],67:[3.267,.082],68:[-2.857,.089],73:[-.37,.148],83:[.038,.172],99:[1.559,.088],103:[.28,.138],104:[-.465,.153],106:[1.803,.216]}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-webgl']})
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1080,height:648},
  deviceScaleFactor:1,locale:'zh-CN',hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const click=s=>page.locator(s).first().evaluate(e=>e.click())
page.setDefaultTimeout(90000)

// Freeze only the game loop. The map picker, collisions and follow camera remain live.
if(!direct&&mode!=='walk')await page.addInitScript(()=>{
 const raf=window.requestAnimationFrame
 window.requestAnimationFrame=cb=>cb.name==='animate'?(window.frame=cb,0):raf(cb)
})
const step=async n=>page.evaluate(async n=>{
 for(let i=0;i<n;i++){
   await new Promise(requestAnimationFrame)
   if(!window.frame)continue
   window.stamp=Math.max(performance.now(),(window.stamp||0)+70)
   window.frame(window.stamp)
 }
},n)

await page.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.origin!=='http://localhost')return route.abort()
  const path=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)
  const file=resolve(dist,'.'+path)
  if(!file.startsWith(dist+sep))return route.abort()
  if(direct)return route.fulfill({path:file})
  const js=body=>route.fulfill({body,contentType:'text/javascript'})
  if(mode==='before'&&['/ballroom-plan.js','/ballroom-furnish.js','/ballroom-hall.js','/ballroom.js'].includes(path))
    return js(execFileSync('git',['show','53dc4a1:dist'+path],{cwd:here}))
  const source=()=>fs.readFileSync(file,'utf8')
  // Orthographic plans include geometry beyond the gameplay frustum. Reuse
  // the castle's staging code to allocate exactly as the live renderer does.
  if(mode==='models'&&path==='/castle.js')
    return js(source().replace('return {update,flames,beamSites,stages}', 'return {update,flames,beamSites,stages,sectors,grow}'))
  if(mode==='models'&&path==='/ballroom.js')
    return js(source().replace('heights.set(z,h)','heights.set(z,h);z.cutHeight=h'))
  if(path==='/game.js')return js(source()
    .replace('Object.assign(world,buildCastle(layer,map,kit,lights))',
      'const started=performance.now();Object.assign(world,buildCastle(layer,map,kit,lights));window.mountTime=performance.now()-started')
    .replace('  requestAnimationFrame(animate)\n}',`  window.qa={T,renderer,camera,layer,world,player,U,lights,get map(){return map},fly:(t,dir,alt,fov,tilt)=>{
    free();yaw=dir;pitch=tilt;freeFov=fov
    camera.position.set(t.x,t.h+alt,t.z)
    draw(0)
    free()
  },aim:(a,b)=>{yaw=a;pitch=b;heading=Math.PI-yaw;entrance=null;draw(0)}}
  requestAnimationFrame(animate)
}`))
  return route.fulfill({path:file})
})

// A fresh title tour through the public URL, with unmodified scripts and clocks.
async function directTours(){
  fs.mkdirSync(here+'direct',{recursive:true})
  const rooms=JSON.parse(fs.readFileSync(here+'atlas.js','utf8').slice('const rooms='.length))
  for(const id of ids){
    const {name,level}=rooms[id]
    await page.setViewportSize(id%2?{width:1080,height:648}:{width:390,height:844})
    await page.goto('http://localhost/?map=10&room='+id)
    await page.waitForSelector('body.ready[data-view=tour] #leaveTour:visible')
    await page.waitForSelector('#loading',{state:'hidden'})
    const label=await page.locator('#modeLabel').textContent()
    assert(label.includes('舞踏馆')&&label.includes('10')&&label.includes(level+'F'),label)
    assert((await page.locator('#room').textContent()).startsWith(name),name)
    assert(await page.evaluate(()=>{
      const gl=document.querySelector('#game').getContext('webgl2')
      return gl&&!gl.isContextLost()&&gl.getError()===gl.NO_ERROR
    }),name+' WebGL')
    assert.deepEqual(errors,[])
    if([39,40,43,54,74,75,84,109].includes(id))await page.screenshot({path:here+'direct/'+id+'.jpg',quality:88})
    console.log(id,name,label)
  }
  await click('#leaveTour')
  await page.waitForSelector('body[data-view=title]')
  await page.goto('http://localhost/?map=10&room=110')
  await page.waitForSelector('#survey svg')
  assert.equal(await page.locator('#roomPicker option:not([value=""])').count(),rooms.length)
}

async function capture(){
  await page.goto('http://localhost/?map=10')
  await page.waitForSelector('#survey svg')
  await page.waitForFunction(()=>window.qa!==undefined)
  const jump=id=>page.evaluate(id=>{
    const picker=document.querySelector('#roomPicker')
    picker.value=String(id)
    if(!picker.value)throw Error('No room '+id)
    picker.dispatchEvent(new Event('change'))
  },id)
  await jump(39)
  await page.waitForSelector('body[data-view=tour]')
  await step(2)
  assert.equal(await page.evaluate(()=>qa.map.area.id),4)
  const folder=comparison?'comparison':mode
  fs.mkdirSync(here+folder,{recursive:true})
  const save=(id,data)=>{
    const path=here+folder+'/'+id+(comparison?'-'+mode:'')+'.webp'
    fs.writeFileSync(path,Buffer.from(data.split(',')[1],'base64'))
  }
  if(mode==='models')await page.evaluate(setupDrawing)
  if(mode==='walk'){
    // No artificial movement, yaw changes or room jumps between the two
    // ends of the run. Keep the browser's own animation clock for this pass.
    const stops=[[-20,39],[-16,0],[-12,1],[-7,4],[0,3],[7,7],[13,'stairs'],[20,19],[26,'stairs'],[31,29]]
    await page.evaluate(()=>{
      const intervals=[]
      let last=0,next
      function sample(t){
        if(last)intervals.push(t-last)
        last=t
        next=requestAnimationFrame(sample)
      }
      next=requestAnimationFrame(sample)
      window.stopSample=()=>{
        cancelAnimationFrame(next)
        intervals.sort((a,b)=>a-b)
        const percentile=p=>+intervals[Math.floor(intervals.length*p)].toFixed(2)
        return {frames:intervals.length,medianMs:percentile(.5),p95Ms:percentile(.95),
          p99Ms:percentile(.99),maximumMs:+intervals.at(-1).toFixed(2),over33ms:intervals.filter(dt=>dt>33.34).length}
      }
    })
    const samples=[]
    for(const back of [false,true]){
      await page.keyboard.down('Shift')
      await page.keyboard.down(back?'s':'w')
      for(const [i,room] of back?[...stops].reverse():stops){
        await page.waitForFunction(i=>{
          const p=qa.player
          return qa.map.at(p.x,p.z,p.y)?.i===i
        },i,{timeout:45000})
        const status=await page.evaluate(()=>{
          const p=qa.player,t=qa.map.at(p.x,p.z,p.y)
          return {room:t.step?'stairs':t.id,i:t.i,j:t.j,altitude:+p.y.toFixed(3)}
        })
        assert.equal(status.room,room)
        assert.equal(status.j,8)
        samples.push({back,...status})
        console.log(back?'return':'out',status)
        if(!back)await page.screenshot({path:here+'walk/'+i+'.jpg',quality:88})
      }
      await page.keyboard.up(back?'s':'w')
      await page.keyboard.up('Shift')
    }
    const stats=await page.evaluate(()=>window.stopSample())
    console.log(stats)
    for(const [region,id] of [[3,1],[4,39],[7,5],[4,18]]){
      await click('#atlas')
      await click('#regions [data-region="'+region+'"]')
      await jump(id)
      await step(3)
      assert.equal(await page.evaluate(()=>qa.map.area.id),region)
      if(region===4)assert.equal(await page.evaluate(()=>qa.map.blocks.length),2161)
    }
    fs.writeFileSync(here+'walk/results.json',JSON.stringify({stats,samples},null,2)+'\n')
  }
  const timings=[]
  for(const i of ids){
    if(mode==='models'){
      const {data,name}=await page.evaluate(i=>window.drawing(i),i)
      save(i,data)
      console.log(i,name)
      continue
    }
    await click('#atlas')
    await jump(i)
    await step(2)
    if(bench){
      // One sync readback per full turn. Warm up each room, then measure
      // throughput over 16 camera updates and the normal postprocessing passes.
      timings.push(await page.evaluate(id=>{
        const gl=qa.renderer.getContext(),pixel=new Uint8Array(4)
        const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        if(qa.map.at(qa.player.x,qa.player.z,qa.player.y).id!==id)throw Error('Room '+id)
        for(let k=0;k<4;k++)qa.aim(k*Math.PI/2,.055)
        sync()
        const start=performance.now()
        for(let k=0;k<16;k++)qa.aim(k*Math.PI/8,.055)
        sync()
        const ms=performance.now()-start
        if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('WebGL '+id)
        return ms/16
      },i))
      continue
    }
    const {name,data,pose}=await page.evaluate(({id,angle,four})=>{
      const {map,player}=qa
      const here=map.at(player.x,player.z,player.y)
      if(here.id!==id)throw Error('Unexpected room '+here.id+' for '+id)
      const meta={name:here.zone.name}
      const canvas=document.querySelector('#game')
      if(!four){
        if(angle)qa.aim(...angle)
        return {...meta,data:canvas.toDataURL('image/webp',.856),pose:[id,...qa.camera.position.toArray(),...qa.camera.rotation.toArray().slice(0,2),qa.camera.fov]}
      }
      const plate=document.createElement('canvas'),g=plate.getContext('2d')
      const w=834,h=500
      plate.width=w*2+4;plate.height=h*2+4
      g.fillStyle='#161521';g.fillRect(0,0,plate.width,plate.height)
      const z=here.zone
      const poses=[]
      for(let k=0;k<4;k++){
        const [di,dj]=[[0,1],[1,0],[0,-1],[-1,0]][k]
        const p={i:z.i,j:z.j}
        const sites=z.cells.filter(t=>!t.step)
        const off=(t,v)=>sites.find(o=>o.i===t.i+v*di&&o.j===t.j+v*dj)
        let anchor=p
        while(off(anchor,-1))anchor=off(anchor,-1)
        // The last bay before the wall is too close for a 67-degree camera.
        const distance=(p.i-anchor.i)*di+(p.j-anchor.j)*dj
        let target=off(p,-Math.min(z.kind==='rig'||z.kind==='sky'?2:3,distance))||here
        if(off(target,1)&&z.furniture.some(o=>o.top>5.5&&Math.hypot(target.x-o.x,target.z-o.z)<6))target=off(target,1)
        let level=[3,4,7,1,74,75].includes(id)?9.14:z.kind==='rig'?7.97:7.68
        const move=(i,j)=>{target=sites.find(t=>t.i===z.i+i&&t.j===z.j+j)||target}
        if(k===2&&[2,21,29,33,34,40,46].includes(id)){move(-1,3);level=6.42}
        if(id===19&&k===3){move(2,1);level=5.57}
        if(id===25&&k===1)move(-2,-1)
        if(id===28&&k===0)move(-1,-3)
        if(id===45&&k===3)move(1,-1)
        if(id===97&&k===2){move(0,3);level=9.7}
        if(id===81)level=6.88
        if(id===107&&k===2)move(1,1)
        if([51,53,55,56].includes(id)&&k%2)move(target.i-z.i,id<=53?1:-1)
        if(id===74&&k===0||id===75&&k===2)move(1,target.j-z.j)
        if([74,75].includes(id)&&k%2){
          const offset=id===74?-.33:.33
          target={...target,j:target.j+offset,z:target.z-7.6*offset}
        }
        if(id===105){
         move(...[[-2,-1],[-4,-1],[-3,0],[3,0]][k])
         level=6.8
        }
        if(id===102&&k===0)move(2,-3)
        const tilt=id===105&&!(k%2)?-.4:distance<2?-.356:-.237
        qa.fly(target,k*Math.PI/2,level,67,tilt)
        poses.push([target.i,target.j,level])
        const L=k%2*(w+4),A=Math.floor(k/2)*(h+4)
        g.drawImage(canvas,L,A,w,h)
        g.fillStyle='#101421d9';g.fillRect(L+16,A+15,89,36)
        g.fillStyle='#f9d9aa';g.font='20px "PingFang SC",sans-serif';g.fillText('北东南西'[k]+'  /  '+'NESW'[k],L+28,A+41)
      }
      return {...meta,data:plate.toDataURL('image/webp',.815),pose:poses}
    },{id:i,angle:comparison?(framing[i]||[0,.025]):null,four:mode==='tour'})
    save(i,data)
    console.log(i,name,JSON.stringify(pose))
  }
  if(bench){
    const worst=ids[timings.indexOf(Math.max(...timings))]
    timings.sort((a,b)=>a-b)
    const stats=await page.evaluate(()=>{
      const gl=qa.renderer.getContext()
      return {gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,mountMs:window.mountTime}
    })
    console.log(JSON.stringify({mode,...stats,rooms:ids.length,worst,
      median:timings[Math.floor(ids.length*.5)],p95:timings[Math.floor(ids.length*.95)],max:timings.at(-1)}))
  }
  assert(await page.evaluate(()=>{
    const gl=qa.renderer.getContext()
    return !gl.isContextLost()&&gl.getError()===gl.NO_ERROR
  }),'WebGL errors while drawing '+mode)
  await click('#leaveTour')
}

try{
  if(direct)await directTours()
  else await capture()
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('eclipse.moonlit.rpg.v3'))),[])
  assert.deepEqual(errors,[])
}finally{await browser.close()}

// The model plate is a section through the real instance buffers. Remove
// atmospheric effects and cut at the midpoint of each bay of an irregular room.
function setupDrawing(){
  const {world,T,renderer,layer,map,lights,U}=qa
  const parts=world.sectors.filter(c=>!c.arena&&!c.city).flatMap(c=>c.parts)
  const context=new T.Scene()
  const frame=Array.from({length:4},()=>new T.Vector4())
  const normal=new T.Vector4(),cut=new T.Vector2()
  const surfaces=Object.values(lights.surfaces).flat()
  for(const mat of surfaces){
    Object.assign(mat.uniforms,{frame:{value:frame},section:{value:normal},cut:{value:cut}})
    mat.fragmentShader="uniform vec4 frame[4], section;\nuniform vec2 cut;\n"+mat.fragmentShader
      .replace("if(P.y<limit) discard;",[
       "if (P.y<cut.x || P.y>cut.y) discard;",
       "bool inside = false;",
       "for (int a=0;a<4;a++) if (P.x>=frame[a].x && P.x<=frame[a].y && P.z>=frame[a].z && P.z<=frame[a].w) inside=true;",
       "if(!inside) discard;",
       "if(dot(section.xy,section.xy)>.5){",
       " float lo=1e6,hi=-1e6;",
       " for(int a=0;a<4;a++){",
       "  vec4 b=frame[a];",
       "  if(section.x!=0.&&P.z>=b.z&&P.z<=b.w){lo=min(lo,b.x);hi=max(hi,b.y);}",
       "  if(section.y!=0.&&P.x>=b.x&&P.x<=b.y){lo=min(lo,b.z);hi=max(hi,b.w);}",
       " }",
       " if(dot(P.xz,section.xy)<(section.x+section.y)*(.5*(lo+hi))-min(2.96,(hi-lo)*.14))discard;",
       "}"].join("\n"))
      .replace("vec3 color=lit*albedo*ao+extra;","vec3 color=(lit*.68+vec3(.56,.471,.39)*(.65+.35*abs(n.y)))*albedo*ao+extra*.76;")
      .replace("color=mix(color,mist*haze,min(.96,fog));","")
      .replace("gl_FragColor=vec4(color,1.);","gl_FragColor=vec4(pow(1.-exp(-max(color,vec3(0.))*1.41),vec3(.4545)),1.);")
    mat.needsUpdate=true
  }
  const active=layer.children.filter(o=>o.isInstancedMesh&&surfaces.includes(o.material))
  const staticObjects=active.filter(o=>o.name==="Castle masonry")
  context.add(...active)
  U.cutaway.value.set(0,0,0);U.wet.value=0
  U.hero.value.set(0,-100,0);U.shadowSize.value=0
  renderer.setRenderTarget(null);renderer.setPixelRatio(1);renderer.autoClear=true
  renderer.setScissorTest(false)
  renderer.setClearColor(0x101826)
  const paper=document.createElement('canvas')
  paper.width=2140;paper.height=1152
  const ctx=paper.getContext('2d',{alpha:false})
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high"
  function label(s,u,v,n,c='#f1d9a7',a='left'){
    ctx.fillStyle=c;ctx.font="500 "+n+"px 'PingFang SC', sans-serif";ctx.textAlign=a;ctx.fillText(s,u,v)
  }
  function line(x,y,X,Y,c="#947a59",w=1){
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
  }
  function render(id){
    const room=map.zones.get(id)
    const {x,h,z,footprint,name,furniture}=room
    const H=[3,4,7].includes(id)?51.6:room.cutHeight||([67,73,102,103].includes(id)?21.6:17.3)
    const X=i=>x+(i-room.i)*7.6,Z=j=>z-(j-room.j)*7.6
    const spaces=footprint.map(([i,j,I,J])=>[X(i-.5)-.33,X(I+.5)+.33,Z(J+.5)-.33,Z(j-.5)+.33])
    if(spaces.length>4)throw Error("shape "+id)
    frame.forEach((b,i)=>b.set(...(spaces[i]||spaces[0])))
    const left=Math.min(...spaces.map(p=>p[0])),right=Math.max(...spaces.map(p=>p[1])),top=Math.min(...spaces.map(p=>p[2])),bottom=Math.max(...spaces.map(p=>p[3]))
    const W=right-left,D=bottom-top,C=(right+left)/2,B=(top+bottom)/2
    world.update(new T.Vector3(x,h+1.6,z),.03,null,h)
    U.plane.value=h
    const selected=parts.filter(p=>p.y>=h-.7&&p.y<h+H+.48&&spaces.some(([u,U,v,V])=>p.x>=u-.43&&p.x<=U+.43&&p.z>=v-.43&&p.z<=V+.43))
    for(const mesh of staticObjects)mesh.count=0
    for(const p of selected){
      const obj=p.full.obj
      const at=obj.count
      if(at===obj.instanceMatrix.count)world.grow(p.full)
      obj.instanceMatrix.array.set(p.matrixPage.subarray(p.matrixOffset,p.matrixOffset+16),at*16)
      obj.setColorAt(at,p.tint)
      obj.count++
    }
    for(const obj of staticObjects){
      obj.visible=!!obj.count
      if(!obj.count)continue
      for(const attr of [obj.instanceMatrix,obj.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,obj.count*attr.itemSize);attr.needsUpdate=true
      }
    }
    ctx.fillStyle='#101826';ctx.fillRect(0,0,paper.width,paper.height)
    label('X     舞  踏  馆     /     '+String(id).padStart(3,'0'),54,54,25)
    label(name,382,56,33,'#fff0d8')
    label('游戏模型剖视     ·     '+furniture.length+' 组陈设     /     地坪  +'+h.toFixed(2)+' m',2086,53,23,'#acbbd5','right')
    line(54,83,2085,83);line(964,102,964,1097,'#494b54')
    function view(k,L,A,w,d){
      const plan=k<0
      const [dx,dz]=plan?[0,0]:[[0,-1],[1,0],[0,1],[-1,0]][k]
      const width=(plan||!dx)?W:D
      const height=plan?D:H
      const scale=Math.min((w-16)/width,(d-16)/height)
      const cam=new T.OrthographicCamera(-w/(2*scale),w/(2*scale),d/(2*scale),-d/(2*scale),1,520)
      cam.position.set(C-220*dx,h+(plan?220:H/2),B-220*dz)
      cam.up.set(0,plan?0:1,plan?-1:0)
      cam.lookAt(C,h+(plan?0:H/2),B)
      normal.set(dx,dz,0,0)
      cut.set(h-.09,h+(plan?Math.min(8.77,H-2.8):H-.29))
      renderer.setSize(w*2,d*2,false)
      renderer.render(context,cam)
      ctx.drawImage(renderer.domElement,L,A,w,d)
      if(!plan){
        const base=A+d/2+height*scale/2
        line(L,base+1,L+w,base+1,'#846f57',1.9)
        for(let a=0;a<width-.6;a+=7.6){
          const t=L+w/2+(a+.33-width/2)*scale
          line(t,base+1,t,base+7,'#a48b67',1.4)
        }
      }else{
        const u=(x)=>L+w/2+(x-C)*scale,v=(z)=>A+d/2+(z-B)*scale
        function tick(t,i,j,c){
          const a=t.x+i*3.8,b=t.z+j*3.8
          const width=Math.min(3.5,1.9*scale/6)
          line(u(a-j*2.1),v(b-i*2.1),u(a+j*2.1),v(b+i*2.1),c,Math.max(3,width))
        }
        for(const t of room.cells)if(!t.step)for(const {to,gate} of t.links)if(to.step||to.id!==id)tick(t,to.i-t.i,t.j-to.j,to.step?'#9df5ed':gate?'#ff6e96':'#ffce74')
        for(const p of map.ports)if(p.cell.zone===room)tick(p.cell,p.nx,p.nz,'#fff')
      }
      return scale
    }
    const scale=view(-1,52,162,866,847)
    label('平面    /    北 ↑',54,134,24)
    label(Math.round((W-.66)*10)/10+' × '+Math.round((D-.66)*10)/10+' m',918,134,21,'#acbbd5','right')
    line(54,1053,54+7.6*scale,1053,'#e0c181',4)
    for(const i of [0,1])line(54+7.6*i*scale,1044,54+7.6*i*scale,1062,'#e0c181',2)
    label('7.6 m',54,1093,20,'#b8c2d9')
    for(const [i,c,n] of [[0,'#ffce74','相邻房间'],[1,'#9df5ed','阶梯'],[2,'#ff6e96','闸门'],[3,'#fff','跨区']]){
      const u=305+166*i
      line(u,1064,u+27,1064,c,5)
      label(n,u+38,1072,20,'#c8d2e3')
    }
    let y0=116
    const weights=[W,D,W,D].map(a=>Math.min(350,Math.max(122,H/a*1058)))
    const sum=weights.reduce((a,b)=>a+b)
    for(let i=0;i<4;i++){
      let hh=Math.round(802*weights[i]/sum)
      label('北东南西'[i]+'   /   '+'NESW'[i],1002,y0+13,19)
      view(i,1000,y0+19,1088,hh)
      y0+=hh+48
    }
    return {id,name,parts:selected.length,data:paper.toDataURL('image/webp',.84)}
  }
  window.drawing=render
  return [parts.length,active.length,staticObjects.length]
}
