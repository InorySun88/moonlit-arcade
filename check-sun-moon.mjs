import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {damageNumberMode} from './dist/head-numbers.js'

// Paid 日影 / 月影 attacks, with the real duel driving the visible receipt.
export async function verifySunMoon({G,createJourney,world,map,scene,duel,file,camera,hero,motion}){
  const fetch=globalThis.fetch,load=T.TextureLoader.prototype.loadAsync,shoulder=duel.shoulder
  const originalAspect=camera.aspect,originalMotion=motion.checked
  const signature=h=>[h.target,h.hit,h.hp,h.shield,h.critical,h.overkill,h.shadow]
  try{
    T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
    const cases=['full','partial','echo','lethal','skip','fallback','fixedPortrait','fixedLandscape','five','fallbackChain','fallbackPov','lateCancel'].map(mode=>({mode}))
    cases.push({mode:'empty',charge:0})
    const lunar=[[1,1],[10,2],[25,2],[75,2],[25,1,true],[99,2,true]]
      .map(([charge,speed,uneven])=>({mode:'fixedPortrait',charge,speed,uneven}))
    // A partial sun slot can legally retain 日炎 this turn after swapping.
    // Its receipt doubles segments even when the two-slot bars never move.
    const solar=[[1,false,2],[15,false,3],[25,false,2],[25,true,2],[35,true,3],[55,true,2],[75,true,1],[99,false,2]]
      .map(([charge,retained,speed])=>({mode:'fixedLandscape',charge,retained,speed,uneven:speed===3}))
    solar.push({mode:'five',charge:25,retained:true,speed:2})
    let throwPose
    for(const day of [true,false])for(const {mode,charge,speed,uneven,retained} of cases.concat(day?solar:lunar)){
      const name=day?'Chilian':'Yidi',key=day?'twilight':'sleight',id='arts_'+key+'_9'
      const partial=mode==='partial',failed=mode==='fallback'||mode==='fallbackChain'||mode==='fallbackPov',pack=new URL('./dist/art/yinling/'+name+'.bin',import.meta.url)
      if(duel.shoulder!==partial)duel.switchView()
      const chain=mode==='fallbackChain'||mode==='fallbackPov'||mode==='lateCancel'
      if(chain&&duel.shoulder!==(mode!=='fallbackPov'))duel.switchView()
      camera.aspect=mode==='fixedPortrait'?.75:originalAspect
      const fixed=mode==='fixedPortrait'||mode==='fixedLandscape'
      const copies=mode==='five'?5:fixed||mode==='echo'?2:0
      motion.checked=fixed?false:originalMotion
      let loads=0,complete,hold
      if(chain)hold=new Promise(r=>complete=r)
      globalThis.fetch=async(url,options)=>{
        if(!String(url).endsWith('.bin'))return fetch(url,options)
        assert.equal(String(url),pack.href)
        loads++
        if(hold)await hold
        return failed?new Response(null,{status:503}):new Response(readFileSync(pack))
      }
      const j=createJourney(world,map,null,221,'all-cards')
      j.begin()
      const s=j.state
      G.awardXP(s,1e7)
      assert(G.dispatch(s,{type:'armWeapon',family:'daggers'}).ok)
      assert(G.dispatch(s,{type:'katanaPreset',key,family:'daggers'}).ok)
      s.node=637
      assert(G.startBattle(s,{zone:0,node:637,type:'战斗',roaming:true,monsters:[{id:'mob_0_0'},{id:'mob_0_1'}]}).ok)
      const b=s.battle,value=charge??(partial?25:100)
      Object.assign(b,{heat:60,heatUsed:10,sun:day?value:50,moon:day?50:value,sunTurn:day&&(value===100||retained)?b.turn:null,moonTurn:!day&&value===100?b.turn:null})
      b.draw.push(...b.hand.splice(0))
      const at=b.draw.findIndex(k=>G.katana.origin(s,k)===id)
      assert(at>=0)
      b.hand.push(b.draw.splice(at,1)[0])
      const enemy=b.enemies[1]
      enemy.hp=enemy.maxhp=1e5
      const lethal=mode==='fallback'||mode==='lethal'
      if(lethal)enemy.hp=1
      G.loadEnemy(s,1)
      for(let i=0;i<copies;i++)G.mirror.summon(s)
      if(chain)for(let i=0;i<2;i++){
        const basic=b.draw.findIndex(uid=>G.katana.origin(s,uid)==='weapon_daggers')
        assert(basic>=0);b.hand.push(b.draw.splice(basic,1)[0])
      }
      // Separate equipped card instances surround the shot, not a synthetic pose.
      const following=chain&&b.hand[2];let watching=false,paidEchoes=0
      const joints=['RightShoulder','RightArm','RightForeArm','RightHand','LeftShoulder','LeftArm','LeftForeArm','LeftHand'].map(n=>hero.root.getObjectByName(n))
      const sample=()=>joints.map(n=>n.getWorldQuaternion(new T.Quaternion()))
      const degrees=(from,to)=>Math.max(...to.map((v,i)=>v.angleTo(from[i])))*180/Math.PI
      const shown=[],gauges=[],numbers=[]
      let cut
      const hud=new Proxy({beat(c){if(c.kind==='strike'&&c.id===id)cut=c},
        channel(channel,n){gauges.push(channel.frames[n])},
        hit(h,p,pov,centered,where){
          if(!watching||h.type!=='damage')return
          if(!day&&mode==='full'&&!shown.length)throwPose=scene.getObjectByName('银绫 · 月影一滴').getObjectByName('RightForeArm').quaternion.clone()
          if(h.shadow&&cut?.film){
            const a=scene.getObjectByName(h.shadow),rig=a?.getObjectByName('YinlingRig'),skin=rig?.parent?.children.find(o=>o.isSkinnedMesh&&o.visible)
            assert(a?.visible&&skin&&skin.parent.parent===a,'own visible posed skin on the paid shadow contact')
            assert.equal(hero.root.visible,false,'no duplicate native lead')
            const head=rig.getObjectByName('Head').getWorldPosition(new T.Vector3()).project(camera)
            assert(head.toArray().every(x=>Math.abs(x)<=1),name+' '+mode+' '+h.shadow+' outside shot at '+h.at+' '+head.toArray())
            const peer=scene.getObjectByName(h.shadow==='mirror_1'?'mirror_2':'mirror_1')
            if(peer?.visible)assert(a.position.distanceTo(peer.position)>.1,'distinct earned shadow lanes')
            if(!day&&charge&&h.hit===1)assert(rig.getObjectByName('RightForeArm').quaternion.angleTo(throwPose)<1e-5,'real throw on the paid tick')
            paidEchoes++
          }
          shown.push(signature(h))
          assert(centered)
          if(!failed){
            assert(!pov)
            const point=where(h.target,new T.Vector3(),new T.Vector3()).project(camera)
            assert(point.toArray().every(x=>Math.abs(x)<=1),'damage center in shot at '+h.at+' '+point.toArray())
          }
          if(damageNumberMode(h,centered)!=='none')numbers.push(h.hp)
        }},{get:(o,k)=>o[k]??(()=>{})})
      duel.begin(hud,j);duel.skip()
      let frame=0
      const manual={battle:b,turn:b.turn,wave:b.wave}
      const tick=()=>duel.update(0,uneven?[.012,.046,.009,.025,.017][frame++%5]:1/60,speed??(partial||fixed?2:1))
      if(chain){
        const a={type:'play',index:1},r=j.dispatch(a);assert(r.ok);duel.run(r.events,a,manual)
        for(let i=0;duel.locked&&i<1200;i++)tick()
        assert(!duel.locked)
      }
      watching=true;const entryPose=sample()
      const beforeSlot=day?b.sun:b.moon,opposite=day?b.moon:b.sun,lit=day&&b.sunTurn===b.turn
      const action={type:'play',index:0},result=j.dispatch(action)
      if(mode==='empty'){
        assert(!result.ok,'an empty own slot cannot buy a cinematic')
        assert.equal(loads,0);assert(!cut);duel.close()
        continue
      }
      assert(result.ok,result.reason)
      const after=JSON.stringify(s),expected=result.events.filter(e=>e.type==='damage').map(signature)
      assert(expected.every(([id])=>id===enemy.instanceId))
      duel.run(result.events,action,{battle:b,turn:b.turn,wave:b.wave})
      for(let i=0;!cut&&duel.locked&&i<300;i++)tick()
      assert(cut)
      if(chain){
        const pending=cut.loadingFilm;assert(pending)
        for(let i=0;i<5;i++)tick()
        assert(degrees(entryPose,sample())<.01,'pending asset holds last displayed pose')
        if(mode==='lateCancel'){duel.skip();duel.close();complete();await pending;assert(!cut.film);continue}
        complete()
      }
      await cut.loadingFilm
      assert.equal(loads,1)
      assert.equal(!!cut.film,!failed)
      const mark=cut.film?.mark,actors=mark?.children.slice()
      const snapshot=Math.min(100,beforeSlot+10),copiesPerSegment=day&&(lit||snapshot===100)?2:1
      assert.equal(cut.channel.copies,copiesPerSegment,'settled receipt identifies copies, not identical meter frames')
      assert.equal(cut.hits.length,Math.ceil(snapshot/10)*copiesPerSegment,'charge first, then count the snapshot')
      assert.equal(day?b.sun:b.moon,snapshot,'own slot is not consumed')
      assert.equal(day?b.moon:b.sun,opposite,'other slot is not credited')
      assert(cut.channel.frames.every(f=>f.sun===b.sun&&f.moon===b.moon),'no fake per-contact gauge transfers')
      if(!failed){
        const times=day?partial?[114,156,181,294]:[114,117,121,124,147,150,156,159,171,174,181,184,194,197,254,257,260,263,291,294]
          :partial?[61,157,294,314]:[61,101,115,129,157,282,285,294,305,314]
        const actualTimes=cut.hits.map(h=>Math.round(30*h.at))
        if(!day&&charge)assert.equal(actualTimes[0],61)
        if(!charge||!day&&charge===25)assert.deepEqual(actualTimes,charge?[61,157,294,314]:times)
        if(day&&charge===25)assert.deepEqual(actualTimes,retained?[114,117,156,159,181,184,291,294]:[114,156,181,294])
        if(day&&charge===1)assert.deepEqual(actualTimes,[114,294])
        assert(actualTimes.every((n,i)=>!i||n>actualTimes[i-1]),'strict chronological paid contacts')
        assert.equal(actualTimes.at(-1),day?294:314,'retain the authored closing contact')
        assert.equal(Math.round(cut.span*30),day?311:345)
      }
      for(let i=0;duel.locked&&i<1500;i++){
        const resume=!day&&charge===25&&!uneven&&paidEchoes===1
        const {x}=tick()
        if(resume)assert(!scene.getObjectByName(cut.sync[0]).visible,'resume the authored vanish after the contact')
        // A projected caption is still on screen if a foreground pillar blocks both bodies.
        if(mark?.parent)assert(Math.abs(camera.position.x-x)<3.45,'keep both gallery sides clear on every frame')
        if(!i&&chain){const angle=degrees(entryPose,sample());assert(angle<(mode==='fallbackPov'?.01:8),'503 incoming seam '+angle+' degrees')}
        if(mode==='skip'&&shown.length===2)duel.skip()
      }
      assert(!duel.locked)
      assert.deepEqual(shown,mode==='skip'?expected.slice(0,2):expected)
      if(copies){
        assert.equal(paidEchoes,cut.hits.length*copies)
        for(const clone of b.clones){
          const actor=scene.getObjectByName(clone.id)
          assert(actor?.getObjectByName('Yinling playable model')?.getObjectByName('YinlingRig'),'borrowed rig returned to its original parent')
        }
        assert.equal(shown.length,cut.hits.length*(copies+1))
        assert(cut.impacts.every((h,i,list)=>!i||h.at>list[i-1].at),'separate shadow contacts')
      }
      assert.deepEqual(gauges,shown.filter(h=>!h[6]).map(h=>cut.channel.frames[h[1]]))
      assert.equal(numbers.length,lethal?1:shown.length)
      if(mark)assert(!mark.parent&&!mark.children.length&&actors.every(a=>a.parent===scene))
      assert.equal(JSON.stringify(s),after)
      if(chain){
        const ix=b.hand.indexOf(following);assert(ix>=0,'same physical follow-up, not a replacement')
        const before=sample(),a={type:'play',index:ix},r=j.dispatch(a);assert(r.ok)
        watching=false;duel.run(r.events,a,manual);tick()
        const angle=degrees(before,sample());assert(angle<(mode==='fallbackPov'?.01:8),'503 outgoing seam '+angle+' degrees')
        duel.skip()
      }
      duel.close()
      console.log('PASS',file,name,mode,charge??value,speed??(partial||fixed?2:1),uneven?'varied':'60Hz',shown.length,'contacts')
    }
  }finally{
    camera.aspect=originalAspect;motion.checked=originalMotion
    globalThis.fetch=fetch
    T.TextureLoader.prototype.loadAsync=load
    if(duel.shoulder!==shoulder)duel.switchView()
  }
}
