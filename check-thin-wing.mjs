// Real paid stance -> enemy attacks from the second slot -> forced answer.
// The duel may retime a receipt, never charge twice or change the victim.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {damageNumberMode} from './dist/head-numbers.js'

export async function verifyThinWing({G,createJourney,world,map,scene,duel,file}){
  const fetch=globalThis.fetch,load=T.TextureLoader.prototype.loadAsync,shoulder=duel.shoulder
  const pack=new URL('./dist/art/yinling/ThinWing.bin',import.meta.url)
  let loads=0,assetFails=false
  globalThis.fetch=async(url,o)=>{
    if(String(url)!==pack.href)return fetch(url,o)
    loads++
    return assetFails?new Response(null,{status:503}):new Response(readFileSync(pack))
  }
  T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
  try{
    for(const mode of ['normal','lethal','skip','503-second','503-wave']){
      assetFails=mode.startsWith('503-')
      const wave=mode==='503-wave',lethal=assetFails||mode==='lethal'
      let writes=0
      const storage={getItem:()=>null,setItem(){writes++},removeItem(){}}
      const j=createJourney(world,map,storage,221,'all-cards')
      j.begin()
      const s=j.state
      G.awardXP(s,1e7)
      assert(G.dispatch(s,{type:'armWeapon',family:'daggers'}).ok)
      assert(G.dispatch(s,{type:'katanaPreset',key:'swarm',family:'daggers'}).ok)
      assert(G.startBattle(s,wave?{zone:0,node:637,type:'战斗',roaming:true,fieldPostAmbush:true,monsters:[{id:'mob_0_0'}],waves:[['mob_0_2','mob_0_1']]}:{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']}).ok)
      const b=s.battle
      Object.assign(b,{heat:100,heatCap:300,heatUsed:100,sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn})
      for(const [i,e] of b.enemies.entries()){
        e.hp=e.maxhp=1e5
        if((i||wave)&&lethal)e.hp=1
        const m=b.monsterData[e.monsterId]
        ;(m.demoStats||m).randomSkills=[{id:'attack',name:'试招',power:1,hits:1}]
        e.atb=i||wave?1000:0
        delete e.plannedIntent
      }
      G.loadEnemy(s,0)
      b.draw.push(...b.hand.splice(0))
      const index=b.draw.findIndex(uid=>G.katana.origin(s,uid)==='arts_swarm_3')
      assert(index>=0)
      b.hand.push(b.draw.splice(index,1)[0])
      if(duel.shoulder!==(mode==='normal'))duel.switchView()
      const target=b.enemies.at(-1).instanceId,other=b.enemies[0].instanceId
      const numbers=[],waveAt=[],shown=[],beats=[],sig=h=>[h.target,h.hit,h.hp,h.shield,h.critical,h.overkill]
      const hud=new Proxy({beat:c=>beats.push(c),wave:n=>waveAt.push([n,shown.length]),hit(h,p,pov,centered,where){
        if(h.type!=='damage')return
        if(!assetFails)assert(!pov)
        const display=damageNumberMode(h,centered)
        if(lethal&&shown.length)assert.equal(display,'none','overkill contact must not emit a zero')
        else{
          assert.equal(display,'center','positive counter damage is body-anchored, even without the film')
          const crown=new T.Vector3(),body=where(h.target,new T.Vector3(),crown)
          assert(body&&Number.isFinite(body.y)&&crown.y>body.y,'resolved the real struck body')
          if(assetFails&&!wave){
            const selected=where(other,new T.Vector3(),new T.Vector3())
            assert(selected&&body.distanceTo(selected)>.1,'not the first, selected enemy')
          }
          numbers.push([h.target,h.hp,h.at])
        }
        shown.push(sig(h))
      }},{get:(o,k)=>o[k]??(()=>{})})
      duel.begin(hud,j);duel.skip()
      const manual=mode==='normal'?{battle:b,turn:b.turn,wave:b.wave}:null
      const savesBefore=writes,action={type:'play',index:0},result=j.dispatch(action)
      assert(result.ok,result.reason)
      const expected=result.events.filter(e=>e.type==='damage').map(sig)
      assert.equal(expected.length,6)
      assert(expected.every(([id])=>id===target))
      if(lethal){
        assert.deepEqual(expected.map(h=>h[2]),[1,0,0,0,0,0])
        assert(expected.slice(1).every(h=>h[5]))
        const last=result.events.findLastIndex(e=>e.type==='damage'),death=result.events.findIndex(e=>e.type==='enemy-death'&&e.target===target)
        assert(death>last)
        if(wave){assert(result.events.findIndex(e=>e.type==='breach-wave')>death);assert(b.enemies.every(e=>e.hp===e.maxhp))}
        else assert.equal(b.enemies[0].hp,1e5)
      }
      const state=JSON.stringify(s),before=loads
      duel.run(result.events,action,manual)
      const tick=()=>duel.update(0,1/60,mode==='lethal'||mode==='503-second'?2:1)
      for(let i=0;duel.locked&&!beats.at(-1)?.counter&&i<500;i++)tick()
      const [guard,answer]=beats.filter(c=>c.id==='arts_swarm_3'&&c.kind==='strike')
      assert(guard.magic&&!guard.film&&!guard.stage?.routine.film)
      assert(answer.counter&&answer.stage.routine.film==='ThinWing')
      assert.equal(answer.span,7)
      assert.deepEqual(answer.hits.map(h=>Math.round(h.at*60)),[66,79,132,183,309,384])
      await answer.loadingFilm
      assert.equal(loads,before+1)
      if(assetFails){
        assert(!answer.film&&!scene.getObjectByName('银绫 · 薄翼反击'),'503 must exercise the field fallback')
        for(let i=0;duel.locked&&i<1200;i++)tick()
        assert(!duel.locked)
        assert.deepEqual(shown,expected,'all six paid contacts still reach the HUD')
        assert.deepEqual(numbers,[[target,1,66/60]],'only the real, correctly timed damage gets a number')
        assert.deepEqual(waveAt.filter(([n])=>n===2),wave?[[2,6]]:[])
        assert.equal(writes,savesBefore,'the fallback must not save during a battle')
        assert.equal(JSON.stringify(s),state,'presentation must not resolve combat a second time')
        duel.close()
        console.log('PASS 薄翼',file,mode,'6 contacts / 1 centered number')
        continue
      }
      const {mark}=answer.film,[foe,shade]=mark.children,film=scene.getObjectByName('银绫 · 薄翼反击')
      assert(film&&foe&&shade)
      let orientation,frames=0
      for(let i=0;duel.locked&&i<900;i++){
        tick()
        if(!film.parent)continue
        frames++
        const q=foe.getWorldQuaternion(new T.Quaternion())
        orientation??=q
        assert(q.angleTo(orientation)<1e-6,'foe tracked the vault')
        if(mode==='skip'&&shown.length===3)duel.skip()
      }
      assert(!duel.locked&&!film.parent&&!mark.parent&&!mark.children.length)
      assert(foe.parent===scene&&shade.parent===scene)
      assert.deepEqual(shown,mode==='skip'?expected.slice(0,3):expected)
      if(mode!=='skip')assert.equal(frames,mode==='normal'?419:209)
      assert.equal(JSON.stringify(s),state)
      duel.close()
      console.log('PASS 薄翼',file,mode,shown.length,'contacts')
    }
  }finally{
    globalThis.fetch=fetch
    T.TextureLoader.prototype.loadAsync=load
    if(duel.shoulder!==shoulder)duel.switchView()
  }
}
