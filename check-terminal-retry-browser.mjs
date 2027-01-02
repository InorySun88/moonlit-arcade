// Native campaign entry and unmodified combat/presentation code; the only fault
// injected here is rejection of the single campaign result write. No real saves.
import assert from 'node:assert/strict'
import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'

export function terminalFixture(run,mode,key,kind){
  let raw,pre
  const j=run(mode,221,{getItem:k=>k===key?raw??null:null,setItem(k,v){assert.equal(k,key);raw=v;if(JSON.parse(v).encounterStart)pre=v}})
  try{
    const p={...j.begin({newGame:true,teach:true})};j.enter(p,0)
    if(kind==='win'){
      for(let i=0;i<340&&!j.state.battle;i++){
        j.map.walk(p,0,-.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(p,0);j.fieldContact(p,0,i*.02)
      }
      assert.equal(j.state.battle.worldEventId,'encounter_early_flow_guard')
      assert(j.lessonAdvance('hp',true)&&j.dispatch({type:'endTurn'}).ok);j.introduceAssist()
      while(j.state.openingLesson.step<6){const b=j.assistBeat(j.state.openingLesson.step);assert(b&&j.state.battle);j.finishBeat(b.step)}
      assert.equal(j.state.openingLesson.phase,'assist')
      // A real, earned state immediately BEFORE the final hit, as if saved by
      // a legacy v8 build. The shipped UI must play and settle the final move.
      return legacyBattleFixture(pre,j.state)
    }
    j.state.chapterOneCleared=true
    const feet=t=>({x:t.x,y:t.h??t.y,z:t.z})
    assert(j.enter(feet(j.map.curtain.gate.trigger),0).ok&&j.interact().ok)
    assert(j.travel(1,feet(j.area(1).ports[0].cell),0).ok)
    const tile=j.map.zones.get(69).cells.find(t=>t.cell===j.room(69,1).endCell)
    j.enter(feet(tile),0);const g={...j.guardPose(tile),y:tile.h}
    j.fieldContact(g,0,0);j.state.hp=1;assert(j.fieldContact(g,0,3).ok)
    assert.equal(j.receipt.outcome,'lose');assert.equal(JSON.parse(pre).encounterStart.initiative,'enemy')
    return pre
  }finally{j.suspend()}
}
export async function checkTerminalRetry(browser,url,run,saveSlot,mode,kind,{serverRoutes=true}={}){
  const ctx=await browser.newContext({viewport:{width:740,height:350},hasTouch:true,isMobile:true,deviceScaleFactor:.65,reducedMotion:'reduce'})
  try{
    const key=saveSlot(mode),initial=terminalFixture(run,mode,key,kind),p=await ctx.newPage()
    p.setDefaultTimeout(120000)
    if(!serverRoutes)await p.route('**/quota-fixture',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Temporary test storage</title>'}))
    await p.goto(url+'/quota-fixture')
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,initial])
    await p.addInitScript(key=>{
      const qa=window.qaTerminal={deny:true,attempt:[],ok:0,shown:0}
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k===key&&this===localStorage){
          const d=JSON.parse(v),s=d.state
          if(d.receipt?.outcome&&!s.battle){
            qa.attempt.push(JSON.stringify([d.receipt,s.hp,s.gold,s.xp,s.potions,s.items,s.metrics,s.assistReserve]))
            if(qa.deny)throw new DOMException('Deliberate test-only terminal refusal','QuotaExceededError')
            const out=write.call(this,k,v);qa.ok++;return out
          }
        }
        return write.call(this,k,v)
      }
    },key)
    await p.goto(url+'/?mode='+mode+'&lang=en',{waitUntil:'domcontentloaded'})
    await p.locator('body.ready #play').waitFor()
    await p.evaluate(()=>{
      const el=document.getElementById('allyTurn'),seen=new WeakSet()
      new MutationObserver(()=>{
        const image=el.querySelector('.allyCard')
        if(image&&el.querySelector('b')?.textContent.startsWith('07')&&!seen.has(image)){
          seen.add(image);qaTerminal.shown++
        }
      }).observe(el,{subtree:true,childList:true,characterData:true})
    })
    await p.locator('#play').click()
    if(kind==='lose')await p.locator('#journey [data-act=interact]').click()
    const retry=p.locator('#resolution [data-act=retrySettlement]')
    const values=()=>p.evaluate(()=>({attempt:qaTerminal.attempt,ok:qaTerminal.ok,shown:qaTerminal.shown}))
    if(kind==='win'){
      // Settlement must still be attempted within the original startup budget.
      // The final earned attack continues presenting every hit on the defeated
      // foe; software rendering makes this separate presentation stage longer.
      const started=performance.now()
      await p.waitForFunction(()=>qaTerminal.attempt.length>0)
      const refused=await values(),settled=performance.now()
      assert.equal(refused.attempt.length,1);assert.equal(refused.ok,0)
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),initial)
      // Wait for the same actual Retry control after the full presentation, not
      // an early receipt alone. Keep this stage bounded without timing startup
      // and all post-KO visual choreography against a single deadline.
      p.setDefaultTimeout(180000)
      try{await retry.waitFor()}
      finally{p.setDefaultTimeout(120000)}
      console.log(mode+' '+kind+': first terminal write '+Math.round(settled-started)+'ms; Retry control after presentation '+Math.round(performance.now()-settled)+'ms')
    }else await retry.waitFor()
    const stopped=await values()
    assert.equal(stopped.attempt.length,1);assert.equal(stopped.ok,0)
    assert.equal(stopped.shown,kind==='win'?1:0)
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),initial)
    // Give several frames and callback boundaries a chance to replay the finale.
    await new Promise(done=>setTimeout(done,3500));assert.deepEqual(await values(),stopped)
    await retry.click();await p.waitForFunction(()=>qaTerminal.attempt.length===2)
    assert(await retry.isVisible());assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),initial)
    await p.evaluate(()=>{qaTerminal.deny=false});await retry.click()
    await p.waitForFunction(()=>qaTerminal.ok===1)
    const final=await values();assert.deepEqual(final.attempt,Array(3).fill(stopped.attempt[0]));assert.equal(final.shown,stopped.shown)
    const disk=JSON.parse(await p.evaluate(k=>localStorage.getItem(k),key))
    assert.equal(disk.receipt.outcome,kind);assert(!disk.state.battle&&!disk.encounterStart)
    if(kind==='win')assert.equal(disk.state.openingLesson.phase,'farewell')
    else assert(disk.state.gameOver)
    console.log(mode+' '+kind+': real Play, persistent refusal, paused ending, failed explicit retry, one successful atomic result and unchanged HP/rewards')
  }finally{await ctx.close()}
}
