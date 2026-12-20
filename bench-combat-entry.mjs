// Optional Playwright + Chromium. CPU_RATE=4 node bench-combat-entry.mjs BASE_REF [pairs=15]
// Isolate synchronous G.startBattle in the shipping browser rules. Not GPU/paint, save I/O or download time.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const [ref,n='15']=process.argv.slice(2),pairs=Number(n),rate=Number(process.env.CPU_RATE||1)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(pairs)&&pairs>0&&Number.isFinite(rate)&&rate>=1,'Pass BASE_REF [positive pair count], CPU_RATE >= 1')
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist')
const modules=['rules/soul-engine.js','rules/complete-combat.js']
// Only the two modified scripts vary. Use the PR parent as BASE_REF.
const before=Object.fromEntries(modules.map(file=>[file,execFileSync('git',['show',ref+':dist/'+file],{cwd:root,encoding:'utf8'})]))
const html=await readFile(resolve(dist,'index.html'),'utf8'),scripts=[...html.matchAll(/<script src="\.\/(rules\/[^"]+)"><\/script>/g)].map(m=>m[0]).join('')
assert(scripts.length>0)
const server=http.createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname,m=/^\/(base|head)\/(.*)$/.exec(path)
    if(!m)return res.writeHead(404).end()
    if(!m[2])return res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(scripts)
    const abs=resolve(dist,m[2]);if(!abs.startsWith(dist+sep))return res.writeHead(404).end()
    const data=m[1]==='base'&&Object.hasOwn(before,m[2])?before[m[2]]:await readFile(abs)
    res.writeHead(200,{'content-type':m[2].endsWith('.js')?'text/javascript; charset=utf-8':'application/json'}).end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
const seeds=[913721,1400009,1609467]
const fights=[{name:'Challenge: ember',mode:'challenge',node:1,type:'战斗',monsters:['court_ember']},
  {name:'All Cards: elite pair',mode:'all-cards',node:4,type:'精英',monsters:['court_thread','court_tide']},
  {name:'All Cards: lord',mode:'all-cards',node:43,type:'主Boss'}]
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage']})
  const pages={},sessions={},samples={base:[],head:[]},threadMs={base:[],head:[]}
  for(const side of ['base','head']){
    const page=pages[side]=await browser.newPage()
    await page.goto(`http://127.0.0.1:${server.address().port}/${side}/`)
    await page.evaluate(async groups=>{
      Date.now=()=>1800000000000 // Only the engine's boss-respawn clock, never a timing source.
      const [{G,createJourney},{buildMap}]=await Promise.all([import('./rpg.js'),import('./area.js')])
      const data=await Promise.all(['rules/world-map.json','area.json'].map(async p=>(await fetch(p)).json()))
      const templates={}
      for(const {mode} of groups)if(!templates[mode]){
        const j=createJourney(data[0],buildMap(data[1]),null,913721,mode);j.begin(); templates[mode]=j.state
      }
      window.prepare=(at,seed)=>{
        const {name,mode,...ctx}=groups[at],s=structuredClone(templates[mode]);s.rng=seed
        return {name,s,ctx:{zone:0,...ctx}}
      }
      window.start=({name,s,ctx})=>{
        const t=performance.now(),result=G.startBattle(s,ctx),ms=performance.now()-t
        if(!result.ok||!s.battle)throw Error(name+': '+result.reason)
        return {s,b:s.battle,ms}
      }
      window.encounter=(at,seed)=>window.start(window.prepare(at,seed))
    },fights)
    const cdp=sessions[side]=await page.context().newCDPSession(page)
    await cdp.send('Performance.enable',{timeDomain:'threadTicks'})
    if(rate!==1)await cdp.send('Emulation.setCPUThrottlingRate',{rate})
  }
  // All serialized fields, not just damage totals: includes card snapshots, RNG, effects, triggers, rewards and logs.
  const traces=[]
  for(const [i,{name}] of fights.entries())for(const seed of seeds){
    let expected
    for(const side of ['base','head']){
      const {json,summary}=await pages[side].evaluate(([i,seed])=>{
        const {s,b}=window.encounter(i,seed),opening=JSON.stringify(s),actions=[]
        const G=window.SoulGame
        for(let step=0;s.battle&&step<300;step++){
          const old=s.rng,id=s.battle.hand.findIndex((v,k)=>!G.cardReason(s,k)&&!!G.definition(s,v)?.move?.power)
          const action=step%3===0&&id>=0?{type:'play',index:id}:{type:'auto'}
          const res=action.type==='auto'?G.autoTurn(s):G.dispatch(s,action)
          if(!res.ok)throw Error(res.reason)
          actions.push([action,old,s.rng,b.turn,b.events.length])
        }
        if(s.battle||!s.lastBattle)throw Error('fight did not finish')
        return {json:JSON.stringify([opening,actions,b.events,s]),summary:[s.lastBattle.outcome,b.turn,b.events.length]}
      },[i,seed])
      if(side==='base')expected=json
      else {assert(json===expected,name+' trace differs, seed '+seed);traces.push([i,seed,...summary])}
    }
  }
  // An authored override wins over a colliding red card; legacy red-only cards survive. No sharing across fights/catalogs.
  for(const page of Object.values(pages))await page.evaluate(()=>{
    const G=window.SoulGame,book=G.getContent().cards,over='__bench_override',legacy='__bench_red_only'
    const {s,ctx}=window.prepare(0,1)
    if(!G._base.startBattle(s,ctx).ok||JSON.stringify(s.battle.cardData)!==JSON.stringify(G.RED))throw Error('standalone red snapshot')
    const card=(id,name)=>({...book.katana_basic,id,name,probe:{nested:[name]}})
    G.RED[over]=card(over,'base');book[over]=card(over,'authored');G.RED[legacy]=card(legacy,'legacy')
    try{
      const a=window.encounter(1,1).b.cardData,b=window.encounter(1,2).b.cardData
      a[over].probe.nested[0]='changed';a[legacy].probe.nested[0]='changed'
      if(a[over].name!=='authored'||b[over].probe.nested[0]!=='authored'||book[over].probe.nested[0]!=='authored'||
        b[legacy].probe.nested[0]!=='legacy'||G.RED[legacy].probe.nested[0]!=='legacy')throw Error('card snapshot isolation')
    }finally{delete book[over];delete G.RED[over];delete G.RED[legacy];delete G.SOULS[over]}
  })
  // Main-thread CPU excludes scheduler preemption. Its CDP bracket includes the small evaluation call, but not fixture setup.
  const catalog=await pages.base.evaluate(()=>{
    const G=window.SoulGame,book=G.getContent().cards,overrides=Object.entries(G.RED).filter(([k])=>Object.hasOwn(book,k))
    return {overrides:overrides.length,redundantUtf8:new TextEncoder().encode(JSON.stringify(Object.fromEntries(overrides))).length}
  })
  const ticks=async cdp=>{
    const m=(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='ThreadTime')
    assert(m&&Number.isFinite(m.value),'Chromium renderer ThreadTime unavailable');return m.value
  }
  for(let i=-3;i<pairs;i++)for(const side of i%2===0?['base','head']:['head','base']){
    const row=[],cpu=[],cdp=sessions[side]
    for(let at=0;at<fights.length;at++){
      await pages[side].evaluate(([at,seed])=>{window.fixture=window.prepare(at,seed)},[at,seeds[(i+3)%seeds.length]])
      const t=await ticks(cdp),result=await cdp.send('Runtime.evaluate',{expression:'window.start(window.fixture).ms'})
      assert(!result.exceptionDetails&&typeof result.result.value==='number')
      cpu.push(1000*((await ticks(cdp))-t));row.push(result.result.value)
    }
    if(i>=0){samples[side].push(row);threadMs[side].push(cpu)}
  }
  const med=a=>{a=[...a].sort((l,r)=>l-r);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
  const medianBySide=(data,i)=>['base','head'].map(side=>med(data[side].map(r=>r[i])))
  const results=fights.map(({name},i)=>({name,wallMs:medianBySide(samples,i),cpuMs:medianBySide(threadMs,i)}))
  console.log(JSON.stringify({chromium:browser.version(),ref,rate,pairs,catalog,results,traces,samples,threadMs},null,2))
}finally{await browser?.close();server.closeAllConnections();server.close()}
