// Optional WebGL test. Use the same Playwright installation as the other browser checks.
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
  for(const tier of ['lite','full'])for(const id of ['fujino','tsubaki']){
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const root=resolve('dist')
    await page.route('**/*',r=>{
      const url=new URL(r.request().url()),path=resolve(root,'.'+url.pathname)
      if(url.origin!=='http://localhost'||/\.(mp3|m4a)$/.test(path))throw Error('Unexpected request '+url)
      if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<canvas></canvas>'})
      if(!path.startsWith(root+sep))throw Error(path)
      return r.fulfill({path})
    })
    await page.goto('http://localhost/')
    const result=await page.evaluate(async({id,tier})=>{
      const T=await import('/vendor/three.js')
      const {characterModel,setModelQuality}=await import('/character-model.js')
      const {createFoe}=await import('/foes.js')
      const {loadPartnerFilm}=await import('/partner-films.js')
      const check=(ok,why)=>{if(!ok)throw Error(id+' '+tier+' '+why)}
      const r=new T.WebGLRenderer({canvas:document.querySelector('canvas'),preserveDrawingBuffer:true})
      r.setSize(320,180)
      setModelQuality(tier==='full'?2:1,r)
      const world=new T.Scene(),mount=new T.Group(),lion=id==='fujino'
      const skin=characterModel(id,mount),textures={}
      for(const key of ['hide','wing','brocade','pearl','carving','wall'])textures[key]=new T.Texture()
      const foe=createFoe('court_ember',textures)
      world.add(mount,foe.root,new T.HemisphereLight(0xffffff,0x666666,2))
      await Promise.all([skin.start(),foe.skin.start()])
      check(skin.tier===tier&&foe.skin.tier===tier,'wrong quality')
      skin.sample(lion?'Guard':'Idle',.2)
      foe.skin.sample('Idle',.32)
      foe.skin.reel(.1,.06,.08)
      foe.root.position.x=.85;mount.position.x=-.85
      const gear=skin.scene.children.find(o=>o.name.startsWith('Kaeritoge_'))
      if(!lion){check(gear,'weapon');gear.visible=false}
      mount.add(new T.Group())
      const actor=skin.scene,enemy=foe.skin.scene
      function state(){
        const rows=[]
        world.traverse(o=>rows.push([o.id,o.parent?.id,o.visible,o.frustumCulled,o.material?.id,
          ...o.position,...o.quaternion,...o.scale,...(o.morphTargetInfluences||[]),
          ...(o.material?.emissive?.toArray()||[]),o.material?.emissiveIntensity]))
        return JSON.stringify(rows)
      }
      const rt=new T.WebGLRenderTarget(320,180),viewport=new T.Vector4(4,6,306,163)
      const render=r.render.bind(r)
      function views(){
        r.setRenderTarget(null);r.setViewport(0,0,320,180)
        const camera=new T.PerspectiveCamera(42,16/9,.02,100)
        const shots=[]
        for(const x of [-.85,2.1]){
          camera.position.set(x,1.55,x<0?1.8:4.2);camera.lookAt(x<0?.85:0,1,0)
          render(world,camera);shots.push(r.domElement.toDataURL())
        }
        r.setRenderTarget(rt);r.setViewport(viewport)
        return shots
      }
      const before=views(),original=state()
      function restored(label){
        check(state()===original,label+' local pose, order, materials or visibility')
        check(r.getRenderTarget()===rt&&r.getViewport(new T.Vector4()).equals(viewport),label+' output')
      }
      let fault,seen,rush,kick,spirit,mark,wall,wallZ,foeZ,packed,flash,wide,tip
      const waves=[285,292,296,300,303,310,317,322,326,329,332,337]
      function reaction(){
        const bones=[],lights=[]
        enemy.traverse(o=>{
          if(o.isBone)bones.push(...o.position,...o.quaternion)
          if(o.isMesh&&o.material.emissive)lights.push(o.material)
        })
        check(bones.length&&lights.length,'missing target feedback')
        const pulse=lights[0].emissiveIntensity
        check(lights.every(m=>m.emissive.getHex()===0xff302e&&m.emissiveIntensity===pulse),'target flash')
        return {bones,pulse}
      }
      let response
      const error=Error('injected render failure')
      r.render=(object,camera)=>{
        if(object.isScene&&object.getObjectById(actor.id)){
          seen=!!object.getObjectById(enemy.id)&&enemy.visible
          if(lion){
            spirit=object.getObjectByName('GoldenLion').visible
            const panel=object.getObjectByName('Airwall').parent
            wall=panel.visible;wallZ=panel.position.z
            foeZ=enemy.parent.position.z
            packed=object.children.some(o=>o.visible&&o.geometry?.attributes.rowX)
            flash=object.children.some(o=>o.isPointLight&&o.intensity>0)
            wide=camera.position.z<25
            tip=new T.Vector3(0,-1.3498,0).applyMatrix4(actor.getObjectByName('Lionheart').matrixWorld).project(camera)
            mark=wall&&object.getObjectByName('Roar').visible
          }else response=reaction()
          kick=camera.quaternion.toArray().join(',')
          if(fault==='abort')controller.abort()
          if(fault==='throw')throw error
        }
        if(object.material?.uniforms?.rush)rush=object.material.uniforms.rush.value
        return render(object,camera)
      }
      let controller=new AbortController(),draws=0
      const load=(level,target)=>loadPartnerFilm(id,level,r,skin,controller.signal,target)
      for(const bad of [{root:enemy,height:1.91},{scene:enemy},skin,{skin:foe.skin,height:0}]){
        await load(1,bad).then(()=>check(false,'accepted invalid target'),e=>check(e instanceof TypeError,'invalid error'))
        restored('invalid')
      }
      controller.abort()
      await load(1,foe).then(()=>check(false,'aborted load'),e=>check(e.name==='AbortError','abort'))
      restored('pre-abort')
      const originalFetch=window.fetch
      for(const abort of [true,false]){
        controller=new AbortController()
        window.fetch=async()=>{
          if(abort){controller.abort();controller.signal.throwIfAborted()}
          return new Response(null,{status:503})
        }
        try{
          await load(1,foe).then(()=>check(false,'failed load succeeded'),
            e=>check(abort?e.name==='AbortError':e.message.includes(lion?'503':'Missing'),'load error'))
        }finally{window.fetch=originalFetch}
        restored('failed load')
      }
      for(const level of [1,2,3]){
        controller=new AbortController()
        const film=await load(level,level===2?foe:foe.skin)
        for(const motion of [true,false]){
          const samples=new Map()
          const times=[0,...film.cues.map(c=>c.at),...film.segments.flatMap(s=>[s.start,s.end-.00001])]
          if(lion){
            for(const f of [480,572,582,588,593,598,604,609,615,618,626,645,662,699,715,840]){
              const s=film.segments.find(s=>s.first<=f&&f<=s.last)
              if(s)times.push(s.start+(f-s.first)/(60*s.speed))
            }
          }
          if(!lion&&level===3){
            for(const f of [277,281,288,535,637,...waves.flatMap(f=>[f-1,f+1])])times.push(f/30)
          }
          for(const time of times){
            seen=false;response=null
            check(film.draw(time,motion),'draw')
            draws++
            if(film.cues.some(c=>c.at===time))check(seen,'missing real opponent at '+time)
            if(lion){
              const f=film.frameAt(time)
              if(level<3)check(!spirit&&!mark&&f<716,'exclusive lion / portrait at '+f)
              if(f===480||f===572)check(spirit===(level===3),'lion at '+f)
              if([582,593,604,615,626].includes(f)){
                check(packed===(level===3)&&flash===(level===3),'blast at '+f)
              }
              if(level<3&&f>=598){
                check(wide&&!packed,'chase or burst at '+f)
                check(Math.max(Math.abs(tip.x),Math.abs(tip.y))<1,'cropped blade at '+f)
              }
              if(f===588||f===609){
                // F588 includes the live launch offset above the recorded 32.677538.
                const expected=f===588?32.729417:level===1?32.920919:37.788546
                check(Math.abs(foeZ-expected)<.02,'flight at '+f+' got '+foeZ+' expected '+expected)
              }
              if(f===626||f===645||f===715){
                check(seen&&wall,'missing wall impact at '+f)
                check(Math.abs(wallZ-(level===1?38.735873:43.6035))<.001,'wrong wall distance')
                check(Math.abs(wallZ-foeZ-.43)<.001,'target off wall')
              }
              if(f===840)check(mark,'missing engraving')
            }else samples.set(film.frameAt(time),response)
            if(!motion)check(rush===0,'rush')
            restored('draw '+time)
          }
          if(!lion&&level===3){
            const kick=(a,b)=>samples.get(a).bones.some((v,i)=>Math.abs(v-samples.get(b).bones[i])>.05)
            for(const f of waves){
              const peak=samples.get(f).pulse
              check(peak>.13&&peak>samples.get(f-1).pulse&&peak>samples.get(f+1).pulse,'sword pulse '+f)
              check(kick(f,f+1),'missing local recoil '+f)
            }
            check(samples.get(281).pulse<.02&&samples.get(288).pulse<.03,'missing recovery')
            check(kick(533,535)&&samples.has(637)&&!film.cues.some(c=>c.frame===637),'finisher')
          }
          check(!film.draw(film.duration,motion)&&!film.draw(-1,motion),'bounds')
          restored('end')
        }
        if(lion&&level===3){
          film.draw(579/60);check(rush>.11,'normal blur')
          film.draw(579/60,false);check(rush===0,'reduced blur')
          film.draw(699/60);const normal=kick
          film.draw(699/60,false);check(normal!==kick,'plant shake')
          film.draw(531/60);restored('Guard')
        }
        fault='throw'
        try{film.draw(!lion&&level===3?286/30:film.cues[0].at);check(false,'missing exception')}catch(e){if(e!==error)throw e}
        restored('exception')
        const abort=level===2||(!lion&&level===3)
        fault=abort?'abort':null
        film.draw(!lion&&level===3?338/30:film.cues.at(-1).at)
        fault=null
        if(abort)check(!film.draw(0),'abort during render')
        film.dispose();film.dispose()
        check(!film.draw(0),'disposed')
        restored('skip')
        check(views().every((v,i)=>v===before[i]),'first/third person return')
      }
      rt.dispose();skin.stop();foe.release()
      check(!r.info.memory.geometries&&!r.info.memory.textures,'GPU resources retained')
      r.dispose()
      return draws
    },{id,tier})
    if(errors.length)throw Error(errors.join('\n').slice(0,800))
    console.log(id,tier,result,'normal/reduced samples, real opponent, two return views')
    await page.close()
  }
}finally{await browser.close()}
