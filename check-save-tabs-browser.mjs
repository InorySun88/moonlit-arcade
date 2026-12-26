// Optional real-browser check: two real tabs save one slot at the same moment.
// CHROMIUM_PATH=... node check-save-tabs-browser.mjs [rounds] (TABS_COUNT=1 only counts, for older versions)
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {resolve,extname,sep} from 'node:path'

const {chromium}=createRequire(import.meta.url)('playwright'),rounds=+process.argv[2]||60
const root=resolve('dist'),mime={'.js':'text/javascript','.json':'application/json','.html':'text/html'}
// The game's own rules and journey, without its scene.
const rules=fs.readFileSync('dist/index.html','utf8').match(/<script src="\.\/rules\/[^"]+"[^>]*><\/script>/g).join('')
const server=createServer((q,r)=>{
  const path=new URL(q.url,'http://localhost').pathname,file=resolve(root,'.'+path)
  if(path==='/tabs.html')return r.setHeader('Content-Type','text/html').end('<!doctype html><meta charset="utf-8">'+rules)
  if(!file.startsWith(root+sep)||!fs.existsSync(file))return r.writeHead(404).end()
  r.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream')
  fs.createReadStream(file).pipe(r)
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
try{
  const ctx=await browser.newContext(),url='http://127.0.0.1:'+server.address().port+'/tabs.html'
  const tab=async()=>{
    const p=await ctx.newPage()
    await p.goto(url)
    await p.evaluate(async()=>{
      const read=f=>fetch(f).then(r=>r.json()),wait=ms=>new Promise(ok=>setTimeout(ok,ms))
      const [{createJourney,saveSlot},{buildMap},world,area]=await Promise.all([import('./rpg.js'),import('./area.js'),read('rules/world-map.json'),read('area.json')])
      const until=async at=>{await wait(Math.max(0,at-Date.now()-1));while(Date.now()<at);}
      let trip,key,text,saved
      Object.assign(window,{
        open(mode){
          key=saveSlot(mode);saved=0
          trip=createJourney(structuredClone(world),buildMap(structuredClone(area)),localStorage,7,mode)
          text=localStorage.getItem(key)
        },
        write(yaw){
          const ok=trip.save(trip.place,yaw)===true
          if(ok)saved++
          return ok
        },
        async start(at){await until(at);trip.begin({newGame:!text})},
        // Save once at each of these moments, always with another view direction.
        async play(times,sign){for(const [i,at] of times.entries()){await until(at);write(sign*(i+1)/100)}},
        result:()=>({saved,blocked:trip.blocked,active:trip.active,error:trip.error,yaw:trip.place.yaw}),
        stall(ms){const end=Date.now()+ms;while(Date.now()<end);},
        disk:()=>JSON.parse(localStorage.getItem(key))?.place.yaw,
        put(k,v){localStorage.setItem(k,v)},
      })
    })
    return p
  }
  let a=await tab(),b=await tab()
  const both=f=>Promise.all([f(a,1),f(b,-1)]),pause=ms=>new Promise(ok=>setTimeout(ok,ms))
  const seeds={}
  for(const mode of ['all-cards','challenge']){
    const key=await a.evaluate(async mode=>{open(mode);await start(0);return (await import('./rpg.js')).saveSlot(mode)},mode)
    await pause(700)
    seeds[mode]=[key,await a.evaluate(key=>localStorage.getItem(key),key)]
    assert(seeds[mode][1],'a single tab saves its new game')
  }
  if(!process.env.TABS_COUNT){
    const [key,seed]=seeds['all-cards'],see=p=>p.evaluate(()=>({...result(),disk:disk()}))
    const go=async p=>{await p.evaluate(()=>{open('all-cards');return start(0)});await pause(400)}
    const save=(p,yaw)=>p.evaluate(yaw=>write(yaw),yaw)
    // The two slots are independent.
    await go(a);await b.evaluate(()=>{open('challenge');return start(0)});await pause(400)
    assert(await save(a,.1)&&await save(b,.1)&&await save(a,.2),'both modes play side by side')
    // Merely opening the save elsewhere leaves the player alone; continuing it there takes over.
    await pause(100);await b.evaluate(()=>open('all-cards'));assert(await save(a,.3))
    await pause(100);await go(b)
    let [x,y]=await both(see)
    assert(!x.active&&/另一个页面更新了存档/.test(x.error)&&y.active&&!y.error,'the tab opened last goes on')
    assert(!await save(a,.4)&&await save(b,.5));await pause(100)
    await go(a);assert.equal((await see(a)).yaw,.5,'after a refresh the first tab has the newest save');assert(await save(a,.6))
    // A tab stuck in one long task still finishes its save. The other waits, says so, and writes nothing.
    await pause(100);await b.evaluate(()=>open('all-cards'))
    const stuck=a.evaluate(()=>{stall(2000);return write(.7)});await pause(200)
    await b.evaluate(()=>start(0));await pause(1000)
    assert(!await save(b,.8));assert.match((await see(b)).error,/请关闭它后继续/)
    assert(await stuck);await pause(400);[x,y]=await both(see)
    assert(x.active&&y.blocked&&y.disk===.7,'the stuck tab kept its save')
    // Leaving releases the slot, and its last write still counts against an older tab.
    await b.evaluate(()=>open('all-cards'))
    await a.evaluate(()=>{addEventListener('pagehide',()=>write(.9),{capture:true})})
    const gone=a.goto('about:blank');await b.evaluate(()=>start(0));await gone;await pause(500)
    y=await see(b);assert(y.disk===.9&&y.blocked||y.active&&y.disk!==.9,JSON.stringify(y))
    if(!y.active)await go(b);assert(await save(b,1.1),'the slot is free again')
    await a.close();a=await tab()
    // Without locks the comparison still works on its own.
    await a.evaluate(()=>Object.defineProperty(navigator,'locks',{value:undefined}))
    await a.evaluate(()=>{open('challenge');return start(0)});assert(await save(a,.1))
    await a.close();a=await tab();await b.close();b=await tab()
    await a.evaluate(([k,v])=>put(k,v),[key,seed])
  }
  const report={}
  // together: both tabs start and save at once. handover: B starts while A, already playing, saves again.
  for(const plan of ['together','handover'])for(let i=0;i<rounds;i++){
    const mode=i%2?'challenge':'all-cards',[key,seed]=seeds[mode],early=plan==='handover'
    if(i%3===2)[a,b]=[b,a] // either tab may still hold the slot from the last round
    await a.evaluate(([k,v])=>put(k,v),[key,seed]);await pause(40)
    await a.evaluate(mode=>open(mode),mode)
    if(early){await a.evaluate(()=>start(0));await pause(160)}
    await b.evaluate(mode=>open(mode),mode)
    const t=Date.now()+50,first=t+[2,20,110,220,330][i%5]
    if(!early)await a.evaluate(mode=>open(mode),mode)
    await both((p,sign)=>p.evaluate(([at,times,sign])=>(at?start(at):Promise.resolve()).then(()=>play(times,sign)),
      early?sign>0?[0,[t+i%12],1]:[t,[t+300],-1]:[t,[first,first+45],sign]))
    await pause(120)
    let x,y
    // A tab still waiting for the slot counts as undecided.
    for(let n=0;n<20;n++){
      [x,y]=await both(p=>p.evaluate(()=>result()))
      if(x.active!==y.active||process.env.TABS_COUNT)break
      await pause(50)
    }
    const disk=await a.evaluate(()=>disk())
    const r=report[plan]??={rounds:0,bothSaved:0,noneLeft:0,handedOver:0}
    r.rounds++;r.bothSaved+=!!(x.saved&&y.saved);r.noneLeft+=!x.active&&!y.active;r.handedOver+=early&&y.active
    if(process.env.TABS_COUNT)continue
    assert(!(x.saved&&y.saved),'both tabs reported success over the same save')
    assert(x.active!==y.active,'one tab stays in play, one stops')
    const [on,off]=x.active?[x,y]:[y,x]
    assert(off.blocked);assert.match(off.error,/刷新后继续/);assert.equal(on.error,'');assert.equal(disk,on.yaw)
  }
  console.log('Two tabs:',JSON.stringify(report))
}finally{await browser.close();server.close()}
