import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {damageNumberMode} from './dist/head-numbers.js'

// Paid 日影 / 月影 attacks, with the real duel driving the visible receipt.
export async function verifySunMoon({G,createJourney,world,map,scene,duel,file,camera}){
  const fetch=globalThis.fetch,load=T.TextureLoader.prototype.loadAsync,shoulder=duel.shoulder
  const signature=h=>[h.target,h.hit,h.hp,h.shield,h.critical,h.overkill,h.shadow]
  try{
    T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
    for(const day of [true,false])for(const mode of ['full','partial','echo','lethal','skip','fallback']){
      const name=day?'Chilian':'Yidi',key=day?'twilight':'sleight',id='arts_'+key+'_9'
      const partial=mode==='partial',failed=mode==='fallback',pack=new URL('./dist/art/yinling/'+name+'.bin',import.meta.url)
      if(duel.shoulder!==partial)duel.switchView()
      let loads=0
      globalThis.fetch=async(url,options)=>{
        if(!String(url).endsWith('.bin'))return fetch(url,options)
        assert.equal(String(url),pack.href)
        loads++
        return failed?new Response(null,{status:503}):new Response(readFileSync(pack))
      }
      const j=createJourney(world,map,null,221,'all-cards')
      j.begin()
      const s=j.state
      assert(G.dispatch(s,{type:'armWeapon',family:'daggers'}).ok)
      assert(G.dispatch(s,{type:'katanaPreset',key,family:'daggers'}).ok)
      assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['mob_0_0','mob_0_1']}).ok)
      const b=s.battle,value=partial?25:100
      Object.assign(b,{heat:60,heatUsed:10,sun:day?value:50,moon:day?50:value,sunTurn:day&&!partial?b.turn:null,moonTurn:!day&&!partial?b.turn:null})
      b.draw.push(...b.hand.splice(0))
      const at=b.draw.findIndex(k=>G.katana.origin(s,k)===id)
      assert(at>=0)
      b.hand.push(b.draw.splice(at,1)[0])
      const enemy=b.enemies[1]
      enemy.hp=enemy.maxhp=1e5
      const lethal=failed||mode==='lethal'
      if(lethal)enemy.hp=1
      G.loadEnemy(s,1)
      if(mode==='echo'){G.mirror.summon(s);G.mirror.summon(s)}
      const shown=[],gauges=[],numbers=[]
      let cut
      const hud=new Proxy({beat(c){if(c.kind==='strike'&&c.id===id)cut=c},
        channel(channel,n){gauges.push(channel.frames[n])},
        hit(h,p,pov,centered,where){
          if(h.type!=='damage')return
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
      const action={type:'play',index:0},result=j.dispatch(action)
      assert(result.ok,result.reason)
      const after=JSON.stringify(s),expected=result.events.filter(e=>e.type==='damage').map(signature)
      assert(expected.every(([id])=>id===enemy.instanceId))
      duel.run(result.events,action,{battle:b,turn:b.turn,wave:b.wave})
      const tick=()=>duel.update(0,1/60,partial?2:1)
      for(let i=0;!cut&&duel.locked&&i<300;i++)tick()
      assert(cut)
      await cut.loadingFilm
      assert.equal(loads,1)
      assert.equal(!!cut.film,!failed)
      const mark=cut.film?.mark,actors=mark?.children.slice()
      if(!failed){
        const times=day?partial?[114,156,181,294]:[114,117,121,124,147,150,156,159,171,174,181,184,194,197,254,257,260,263,291,294]
          :partial?[61,157,294,314]:[61,101,115,129,157,282,285,294,305,314]
        assert.deepEqual(cut.hits.map(h=>Math.round(30*h.at)),times)
        assert.equal(Math.round(cut.span*30),day?311:345)
      }
      for(let i=0;duel.locked&&i<1500;i++){
        tick()
        if(mode==='skip'&&shown.length===2)duel.skip()
      }
      assert(!duel.locked)
      assert.deepEqual(shown,mode==='skip'?expected.slice(0,2):expected)
      if(mode==='echo'){
        assert.equal(shown.length,cut.hits.length*3)
        assert(cut.impacts.every((h,i,list)=>!i||h.at>list[i-1].at),'separate shadow contacts')
      }
      assert.deepEqual(gauges,shown.filter(h=>!h[6]).map(h=>cut.channel.frames[h[1]]))
      assert.equal(numbers.length,lethal?1:shown.length)
      if(mark)assert(!mark.parent&&!mark.children.length&&actors.every(a=>a.parent===scene))
      assert.equal(JSON.stringify(s),after)
      duel.close()
      console.log('PASS',file,name,mode,shown.length,'contacts')
    }
  }finally{
    globalThis.fetch=fetch
    T.TextureLoader.prototype.loadAsync=load
    if(duel.shoulder!==shoulder)duel.switchView()
  }
}
