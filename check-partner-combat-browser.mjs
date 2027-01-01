import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,createReadStream,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {saveSlot} from './dist/save-slots.js'
const {chromium}=createRequire(import.meta.url)('playwright')
const mode=process.argv.includes('all-cards')?'all-cards':'challenge',slot=saveSlot(mode)
const full=process.argv.includes('--full'),id=process.argv.includes('--fujino')?'partner_fujino':'partner_tsubaki',end=process.argv.includes('--finish'),fault=process.argv.includes('--fail'),target=process.argv.find(x=>x.startsWith('--target='))?.slice(9),out=process.env.PARTNER_EVIDENCE
const exitEarly=process.argv.includes('--exit'),quick=process.argv.includes('--quick'),buff=process.argv.includes('--buff')
const tmp=mkdtempSync(join(tmpdir(),'moonlit-assist-test-')),file=join(tmp,'continue.json')
const dir=fileURLToPath(new URL('.',import.meta.url)),root=join(dir,'dist')
const run=spawnSync(process.execPath,[join(dir,'check-party-assists.mjs'),mode,'--fixture',file],{cwd:dir,stdio:'inherit',env:process.env})
assert.equal(run.status,0)
let saved=readFileSync(file,'utf8')
if(target){
  // Staged QA only: use the earned meter and actual registered actor in a
  // temporary test encounter. No user slot or production data is modified.
  const {loadTestRules}=await import('./load-test-rules.mjs')
  loadTestRules(f=>readFileSync(join(root,f),'utf8'))
  const {G}=await import('./dist/rpg.js'),snap=JSON.parse(saved)
  if(target.startsWith('raid_'))await import('./dist/rules/'+(target==='raid_vesperlich'?'vesperlich':'practice-raids')+'.js')
  const s=snap.state,base=G.newGame(12345,mode)
  // Synthetic chapter-two encounter setup, not evidence of a world traversal.
  if(target==='secret_1_0'||target==='mob_1_6')base.chapterOneCleared=true
  const opts={zone:target==='secret_1_0'||target==='mob_1_6'?1:0,node:target==='secret_1_0'?45:target==='mob_1_6'?158:17,type:'战斗',monsters:[{id:target,level:3},...(process.argv.includes('--kill')?[]:[{id:'mob_0_0',level:1}])],
    fieldPostAmbush:true,waves:process.argv.includes('--kill')?[[{id:'mob_0_0',kind:'normal',level:1}]]:[]}
  const begun=G.startBattle(base,opts);assert(begun.ok,begun.reason);s.battle=JSON.parse(JSON.stringify(base.battle))
  s.battle.assistCharge=100;s.battle.hp=s.battle.enemies[0].hp=s.battle.maxhp=s.battle.enemies[0].maxhp=process.argv.includes('--kill')?3:800
  // Stage training-only actors for visual coverage without changing their
  // production eligibility, actual motion or model. Keep the full rule snapshot.
  if(target.startsWith('raid_')&&!s.battle.monsterData[target])
    s.battle.monsterData[target]=JSON.parse(JSON.stringify(base.battle.monsterData[target]||G.MONSTERS[target]||G.getContent().monsters[target]))
  saved=JSON.stringify(snap)
  const {createJourney}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
  const fixture=new Map([[slot,saved]]),store={getItem:k=>fixture.get(k)??null,setItem:(k,v)=>fixture.set(k,v)}
  const j=createJourney(JSON.parse(readFileSync(join(root,'rules/world-map.json'))),
    buildMap(JSON.parse(readFileSync(join(root,'area.json')))),store,221,mode)
  j.begin();assert.equal(j.state.battle?.enemies[0]?.monsterId,target,'stage did not Continue')
  assert.equal(j.state.battle.assistCharge,100);j.suspend()
}
// The genuine journey fixture earns its meter. This optional, staged stress
// variant supplies an existing legal active 蓄阳 state (not a claim that this
// early route unlocks 双刀) to exercise actual Continue + buffed damage.
if(buff){
  const snap=JSON.parse(saved),b=snap.state.battle
  b.sunAttack={percent:100,until:b.turn}
  saved=JSON.stringify(snap)
}
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'}
const banned=/(^|\/)(music|audio|bgm|soundtracks?)(\/|$)|\.(mp[234]|m4[av]|wav|aac|flac|ogg|opus|webm|midi?)$/i
const server=createServer((req,res)=>{
  const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'))
  if(!path.startsWith(root+sep)||banned.test(path))return res.writeHead(404).end()
  if(path.endsWith('/music-box.css'))return res.writeHead(200,{'content-type':'text/css'}).end()
  const stream=createReadStream(path);stream.on('error',()=>res.writeHead(404).end());stream.once('ready',()=>{res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');stream.pipe(res)})
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-zygote','--single-process','--renderer-process-limit=1','--num-raster-threads=1','--disable-background-networking','--disable-extensions','--disable-accelerated-2d-canvas','--mute-audio','--disable-audio-output','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  const mobile=mode==='challenge',ctx=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1040,height:600},
    hasTouch:mobile,isMobile:mobile,deviceScaleFactor:.5,reducedMotion:full?'no-preference':'reduce',serviceWorkers:'block'})
  const url='http://127.0.0.1:'+server.address().port+'/?mode='+mode
  await ctx.route('**/*',r=>{const u=new URL(r.request().url())
    // No audio catalogue or music file is needed for this combat-only test.
    // Keep the music menu disconnected; do not read it or request any media.
    if(u.origin===new URL(url).origin&&u.pathname==='/music-box.js')return r.fulfill({contentType:'text/javascript',body:'export function bindMusicBox(){return {sync(){},refresh(){},hidden(){}}}'})
    if((u.protocol==='blob:'||u.protocol==='data:')&&r.request().resourceType()==='image')return r.continue()
    return u.origin===new URL(url).origin&&!['media'].includes(r.request().resourceType())&&!banned.test(u.pathname)?r.continue():r.abort()})
  const errors=[]
  // Probe live rules only in the disposable browser; the campaign slot never tracks a running turn.
  await ctx.route('**/game.js',async r=>{const res=await r.fetch(),src=await res.text(),point='  function animate(now){';assert(src.includes(point));await r.fulfill({response:res,body:src.replace(point,'  window.readPartnerState=()=>trip.state;\n'+point)})})
  let failed=0
  if(fault)await ctx.route(id==='partner_tsubaki'?'**/art/thorns/Flurry.bin':'**/art/fujino-oath.bin',r=>{
    if(!failed++){return r.fulfill({status:503,body:'intentional isolated asset failure'})}
    return r.continue()
  })
  await ctx.route('**/duel.js',async r=>{const res=await r.fetch(),src=await res.text(),m='const k=clip.kind,span=clip.span,q=clamp(age/span)';assert(src.includes(m));await r.fulfill({response:res,body:src.replace(m,m+';window.combatInput=active&&!locked')})})
  await ctx.route('**/partner-combat-film.js',async r=>{const res=await r.fetch();let src=await res.text()
    const probe=(a,b)=>{assert(src.includes(a),a);src=src.replace(a,b)}
    probe('j.foe=opponent(foe,mark.e,mark.p.film)','j.foe=opponent(foe,mark.e,mark.p.film);window.movieProof={source:foe.id,key:foe.key,unit:mark.e.instanceId,actor:mark.p.film,tier:j.tier,attached:j.foe.source===foe.root||!!foe.root.getObjectById(j.foe.source.id),size:j.foe.dimensions.toArray(),frames:[],finishers:[]}')
    probe('j.next++;hit(next)',`const terminal=j.mark.p.film==='tsubaki'&&[637,660].find(f=>Math.abs(next.partnerAt-f/30)<1e-9),meter=terminal&&[...document.querySelectorAll('[data-hp]')].find(n=>n.dataset.hp===next.target)?.querySelector('b'),oldHp=meter?Number(meter.textContent):null;
    j.next++;hit(next);window.movieProof.frames.push([next.partnerAt,next.target,next.hp||0]);
    if(terminal){const label=document.querySelector('#numbers')?.lastElementChild;window.movieProof.finishers.push({frame:terminal,raw:next.raw,damage:next.hp||0,oldHp,newHp:meter?Number(meter.textContent):null,number:label?.lastChild?.textContent,visible:!!label&&label.getBoundingClientRect().width>0});if(window.captureRealContact)(window.finisherPNG??={})[terminal]=renderer.domElement.toDataURL()}
    if(window.captureRealContact&&!window.contactPNG)window.contactPNG=renderer.domElement.toDataURL()`)
    await r.fulfill({response:res,body:src})
  })
  await ctx.addInitScript(([k,v])=>{if(location.protocol==='http:'&&!localStorage.getItem(k))localStorage.setItem(k,v)},[slot,saved])
  const p=await ctx.newPage();p.on('pageerror',e=>{errors.push(e.message);console.error('page error',e.message)})
  p.on('console',m=>{if(['error','warning'].includes(m.type())&&/伙伴|three.*error|uncaught|failed to load/i.test(m.text()))console.error(m.type(),m.text().slice(0,450))})
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('.ico'))console.error('missing',r.status(),new URL(r.url()).pathname)})
  p.setDefaultTimeout(90000);const alive=()=>p.waitForFunction(()=>window.combatInput,undefined,{timeout:90000})
  const enter=async()=>{await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('body.ready #play').waitFor()
    await p.locator('#configBtn').click();await p.selectOption('#quality',full?'2':'0');await p.locator('#resume').click();await p.locator('#play').click()
    await p.locator('#battle:not([hidden]) .assistDock').waitFor();console.log('real battle HUD visible');await alive()}
  const state=()=>p.evaluate(k=>{const s=window.readPartnerState(),b=s.battle
    return {rng:s.rng,kills:s.metrics.kills,hp:s.hp,atk:s.atk,buff:b?.sunAttack?.until>=b?.turn?b.sunAttack.percent:0,obsidian:b?.obsidian||0,lotus:b?.lotusAttack||0,choice:s.assistChoice,wave:b?.wave,g:b?.assistCharge,bank:s.assistReserve,sel:b?.enemies[b.enemyIndex].instanceId,target:b?.enemies[b.enemyIndex].monsterId,
      units:b?.enemies.map(e=>[e.instanceId,e.hp,e.violet||0,e.maxhp,e.monsterId]),pack:JSON.stringify([b?.turn,b?.energy,b?.heat,b?.heatUsed,b?.hand,b?.draw,b?.discard])}},slot)
  const btn=p.locator('[data-act=partyAssist]');await enter();const before=await state();console.log('entered',mode,id,full?'full':'lite',before.target,before.g)
  assert.equal(before.g,100);assert.equal(before.bank,0);assert.equal(await p.locator('.assistDock .assistMeter').getAttribute('aria-valuenow'),'100');if(buff)assert.equal(before.buff,100);await p.locator('.assistKit summary').click()
  await p.locator('[data-assist-owner]').selectOption(id)
  if(await p.locator('.assistKit').getAttribute('open')!==null)await p.locator('.assistKit summary').click()
  await p.waitForFunction(id=>document.querySelector('.assistDock')?.dataset.owner===id,id)
  if(process.argv.includes('--pov')){
    const angle=p.locator('#arenaTools [data-act=view]')
    await angle.click();console.log('alternate combat camera:',await angle.innerText())
  }
  if(out)await p.evaluate(()=>window.captureRealContact=true)
  const prepared=await state();assert.equal(prepared.choice,id);assert.equal(prepared.g,100)
  if(fault){
    await btn.click()
    await p.waitForFunction(()=>/载入失败|Load failed/.test(document.querySelector('[data-act=partyAssist]')?.textContent||''))
    assert.equal(failed,1);assert.deepEqual(await state(),prepared)
    assert(!await p.locator('#battle.partnerFilm').count())
    console.log('actual asset 503 before commit: HP/gauge/RNG/selection/deck unchanged')
  }
  await btn.click()
  await p.locator('#battle.partnerFilm').waitFor({timeout:150000})
  const committed=await state(),proof=await p.evaluate(()=>window.movieProof)
  assert.equal(committed.g,0);assert.equal(committed.bank,0);assert.equal(committed.pack,before.pack);assert.equal(proof.key,before.sel);assert.equal(proof.unit,before.sel);assert.equal(proof.attached,true);assert.equal(proof.tier,full?'full':'lite');assert.equal(proof.source,before.target)
  if(process.argv.includes('--kill')){
    assert.equal(committed.wave,before.wave+1);assert.notEqual(committed.sel,before.sel)
    assert.equal(committed.units.length,1);assert(committed.units[0][3]>0);assert.equal(committed.units[0][1],committed.units[0][3],'fresh wave must keep full HP')
  }
  console.log('committed',JSON.stringify({proof,units:committed.units,rng:committed.rng}))
  await p.waitForFunction(()=>window.movieProof.frames.length>0,undefined,{timeout:100000})
  if(out){const png=await p.evaluate(()=>window.contactPNG);assert(png?.startsWith('data:image/png;base64,'))
    writeFileSync(out+'/'+mode+'-'+proof.actor+'-'+proof.tier+'-'+proof.source+'.png',Buffer.from(png.split(',')[1],'base64'))}
  if(!exitEarly){
    if(!end)await p.locator('#skip').click({timeout:30000})
    await p.waitForFunction(()=>!document.querySelector('#battle')?.classList.contains('partnerFilm'),undefined,{timeout:180000})
  }
  const rows=await p.evaluate(()=>window.movieProof.frames);assert(rows.every(q=>q[1]===before.sel))
  if(process.argv.includes('--kill'))assert.equal(rows.length,1)
  if(end&&!process.argv.includes('--kill')){
    assert.equal(rows.length,id==='partner_tsubaki'?26:8)
    const finishers=await p.evaluate(()=>window.movieProof.finishers)
    if(id==='partner_tsubaki'){
      assert.deepEqual(finishers.map(e=>e.frame),[637,660])
      const initial=before.units.find(u=>u[0]===before.sel)[1]
      const settled=committed.units.find(u=>u[0]===before.sel)[1]
      assert.equal(settled,initial-rows.reduce((sum,q)=>sum+q[2],0))
      for(const e of finishers){
        // The genuinely earned fixture is a surviving ordinary boss:
        // both tail hits must be positive. Explicit stress targets may
        // legally absorb hits or have a phase HP floor.
        if(!target)assert(e.damage>0)
        assert(e.visible)
        if(e.damage>0)assert.equal(Number(e.number),e.damage,'real damage float matches the rule settlement')
        if(e.raw!=null){
          const attack=Math.round(before.atk*(1+(before.buff+before.obsidian+before.lotus)/100))
          assert(Math.abs(e.raw-attack*(e.frame===637?3:4.8))<1e-8,'terminal hit takes effective ATK once')
        }
        assert.equal(e.oldHp-e.newHp,e.damage,'real HP HUD settles this hit')
        assert.equal(e.newHp,initial-rows.filter(q=>q[0]<=e.frame/30).reduce((sum,q)=>sum+q[2],0))
      }
      if(out)for(const [frame,png] of Object.entries(await p.evaluate(()=>window.finisherPNG))){
        assert(png?.startsWith('data:image/png;base64,'))
        writeFileSync(out+'/'+mode+'-'+proof.actor+'-'+proof.tier+'-'+proof.source+'-F'+frame+'.png',Buffer.from(png.split(',')[1],'base64'))
      }
      console.log('Actual final contact HUD',JSON.stringify(finishers))
    }else assert.deepEqual(finishers,[])
  }
  if(!quick||exitEarly){
    // Reload while the film is still on screen, or Continue after a full/skip.
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),slot),saved,'the original legacy snapshot stays byte-identical through combat')
    await enter();assert.deepEqual(await state(),before);assert.equal(await p.locator('.assistDock .assistMeter').getAttribute('aria-valuenow'),'100')
  }
  if(fault)assert.equal(failed,2)
  assert.deepEqual(errors,[]);console.log('PASS actual combat button and selected target',JSON.stringify({rows,enemy:proof.source,chosen:id,mode,full,finish:end,exitEarly,continued:!quick||exitEarly}))
}finally{await browser?.close();await new Promise(done=>server.close(done));rmSync(tmp,{recursive:true,force:true})}
