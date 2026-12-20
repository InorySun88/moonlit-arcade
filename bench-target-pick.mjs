// Optional: CHROMIUM_PATH=/path/to/chromium node bench-target-pick.mjs BASE_REF [pairs=9]
// Production duel.pick and battle HUD, real posed Three meshes, no WebGL. Measures synchronous
// selection work only; ignores artwork, layout/paint, GPU and time between user taps.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const [ref,count='9']=process.argv.slice(2),pairs=Number(count)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(pairs)&&pairs>0,'Expected BASE_REF [positive pair count]')
const root=new URL('./',import.meta.url),dist=new URL('dist/',root)
const old=execFileSync('git',['show',ref+':dist/duel.js'],{cwd:fileURLToPath(root)})
const html=(await readFile(new URL('index.html',dist),'utf8')).replace('<script type="module" src="./game.js"></script>','')
const sides=['base','head'],median=a=>a.toSorted((x,y)=>x-y)[Math.floor(a.length/2)]
const fixtures=[
  {name:'one',mode:'all-cards',width:1024,height:768,seed:913721},
  {name:'two',mode:'challenge',width:1024,height:768,seed:514469,pair:true},
  {name:'reflection',mode:'all-cards',width:852,height:393,seed:913721,pair:true,mirror:true}
]
async function setup({mode,pair,mirror,seed}){
  const [T,{createDuel},{createPlay},{createJourney,G},{buildMap},{createYinling},{solidKit}]=await Promise.all(
    ['./vendor/three.js','./duel.js','./play.js','./rpg.js','./area.js','./yinling.js','./geometry.js'].map(p=>import(p)))
  const [world,area,parts]=await Promise.all(['rules/world-map.json','area.json','sculta.json'].map(async p=>(await fetch(p)).json()))
  const ok=(test,msg)=>{if(!test)throw Error(msg)},noop=()=>{},mem=new Map()
  Date.now=()=>1800000000000
  const trip=createJourney(world,buildMap(area),{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},seed,mode)
  trip.begin();const s=trip.state
  if(mode==='all-cards')ok(G.dispatch(s,{type:'armWeapon',family:'katana'}).ok,'arm')
  if(mirror)ok(G.dispatch(s,{type:'katanaPreset',family:'katana',key:'mirror'}).ok,'preset')
  ok(G.startBattle(s,{zone:0,node:4,type:pair?'精英':'战斗',encounterIndex:pair?1:0,fieldCell:1,waves:[]}).ok,'battle')
  const b=s.battle,scene=new T.Scene(),cam=new T.PerspectiveCamera(46,innerWidth/innerHeight,.035,180)
  const tex=new Proxy({},{get:(o,k)=>o[k]??(o[k]=new T.Texture())}),hero=createYinling(tex,solidKit(parts));scene.add(hero.root)
  const roots=[],add=scene.add // placeEnemies inserts each foe (including reflections) together with its contact shadow.
  scene.add=function(...xs){if(xs.length===2&&xs[0].isGroup&&xs[1].isMesh)roots.push(xs[0]);return add.apply(this,xs)}
  const duel=createDuel({scene,camera:cam,hero,world:{stages:[172,268]},lights:{sky:{material:{uniforms:{stage:{value:0}}}}},
    tex,audio:{effect:noop},motion:{checked:false},distance:{valueAsNumber:1.62},trip})
  const pick=duel.pick,hud=document.querySelector('#battle'),hand=document.querySelector('#hand'),selected=[]
  let picks=0,frame=0
  duel.pick=(x,y)=>{picks++;return pick(x,y)}
  const dispatch=trip.dispatch;trip.dispatch=a=>{const r=dispatch(a);if(a.type==='selectEnemy')selected.push([a.index,r.ok,r.events.length,b.enemyIndex,b.focusId]);return r}
  const play=createPlay({trip,duel,camera:cam,release:noop,hint:noop})
  const click=(el,x=.5,y=.5)=>el.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,clientX:x*hud.clientWidth,clientY:y*hud.clientHeight}))
  const advance=n=>{for(let i=0;i<n;i++){duel.update(frame++/60,1/60,1);scene.updateMatrixWorld();cam.updateMatrixWorld()}}
  const point=(r,y,x=0)=>{const p=r.position.clone();p.y+=y*r.scale.y;p.x+=x*r.scale.x;p.project(cam);return [(p.x+1)/2,(1-p.y)/2]}
  const spheres=()=>{const set=new Set();for(const r of roots)r.traverse(n=>{
    if(!n.isMesh){ok(n.raycast===T.Object3D.prototype.raycast,'custom raycast');return}
    ok(n.constructor===T.Mesh&&n.raycast===T.Mesh.prototype.raycast&&!n.morphTargetInfluences,'unrecognized target mesh')
    set.add(n.geometry)
  });return [...set].map(g=>g.boundingSphere?[...g.boundingSphere.center.toArray(),g.boundingSphere.radius]:null)}
  ok(pick(.5,.5)===-1,'inactive');document.body.classList.add('ready');document.querySelector('#motion').checked=false
  play.begin();click(hud);ok(duel.locked&&!picks,'locked tap must not pick');advance(150)
  ok(roots.length===(pair?2:1)&&!duel.locked,'opening')
  const cold=[spheres().filter(v=>!v).length],xy=point(roots[0],1.05),t0=performance.now(),coldIds=[pick(...xy)],coldMs=performance.now()-t0
  cold.push(spheres().filter(v=>!v).length);advance(23);coldIds.push(pick(...point(roots[0],.83)),pick(-1,-1))
  const lateBounds=spheres();ok(lateBounds.every(Boolean),'subsequent non-ellipse ray should initialize bounds')
  if(mirror){
    const i=b.hand.findIndex((id,i)=>G.definition(s,id).move?.reflect&&!G.cardReason(s,i));ok(i>=0,'mirror opening hand')
    const action={type:'play',index:i},r=trip.dispatch(action);ok(r.ok&&r.events.some(e=>e.type==='reflection-born'),'reflection creation')
    duel.run(r.events,action);advance(180);ok(roots.length===3&&b.enemies[2].reflectionOf,'real reflection')
  }
  ok(roots.length===b.enemies.length,'actor mapping')
  const proto=T.Raycaster.prototype,ray=proto.intersectObject
  const using=(fn,body)=>{proto.intersectObject=fn;try{return body()}finally{proto.intersectObject=ray}}
  const aimed=()=>roots.flatMap(r=>[[.65,0],[1.22,0],[1.55,0],[1,.2],[1,-.21],[.84,.47],[1.42,-.45],[1.93,0]].map(([h,x])=>point(r,h,x)))
  const sky=[[.035,.24],[.95,.13],[.53,.51],[.5,.83],[.16,.54],[.84,.46]],grid=Array.from({length:703},(_,i)=>[(i%37+.38)/37,(Math.floor(i/37)+.46)/19])
  let points,sweep,groups,touched
  window.pose=phase=>{
    if(phase==='wide'){duel.switchView();advance(53)}
    if(phase==='occluded'){roots[1].position.copy(roots[0].position);scene.updateMatrixWorld()}
    points=[...aimed(),...sky]
    sweep=[...points,...grid];const hits=[],count=[],calls=[]
    const before=JSON.stringify(s)
    const ids=using(function(obj,...args){const i=roots.indexOf(obj);ok(i>=0,'non-actor cast')
      const all=ray.call(this,obj,...args);calls.push(i);if(all.length)touched.add(i);return all
    },()=>sweep.map(p=>{touched=new Set();const n=calls.length,id=pick(...p);hits.push(touched.size);count.push(calls.length-n);return id}))
    const ellipses=using(()=>[],()=>sweep.map(p=>pick(...p)))
    ok(JSON.stringify(s)===before,'pick mutated game state')
    return {ids,ellipses,hits,count}
  }
  window.groups=indices=>{groups={mix:points};for(const [k,idx] of Object.entries(indices))groups[k]=idx.map(i=>sweep[i])}
  window.batch=group=>{
    const ps=groups[group],loops=Math.max(2,Math.ceil(36/ps.length)),begin=performance.now()
    let sum=0;for(let n=0;n<loops;n++)for(const p of ps)sum+=pick(...p)
    return [(performance.now()-begin)/(loops*ps.length),sum]
  }
  // Sensitivity check only: reset existing bounds on a frozen pose, time one original-order
  // cold pick per side, then restore the original sphere objects (reflections share them).
  window.coldPick=()=>{
    const saved=new Map(),xy=point(roots[0],1.05)
    for(const r of roots)r.traverse(n=>{if(n.isMesh&&!saved.has(n.geometry))saved.set(n.geometry,n.geometry.boundingSphere)})
    try{for(const g of saved.keys())g.boundingSphere=null
      const t=performance.now(),id=pick(...xy),ms=performance.now()-t
      return [id,[...saved.keys()].filter(g=>g.boundingSphere!==null).length,ms]
    }finally{for(const [g,v] of saved)g.boundingSphere=v}
  }
  window.edges=()=>{
    const out=[],samples=[...aimed(),[-1,-1]],before=JSON.stringify(s)
    for(const status of ['alive','hidden','dead','missing']){
      const foe=b.enemies[0],id=foe.instanceId,hp=foe.hp,visible=roots[0].visible
      if(status==='hidden')roots[0].visible=false
      if(status==='dead')foe.hp=0
      if(status==='missing')foe.instanceId='missing-for-test'
      try{for(let v=0;v<3**roots.length;v++)using(function(obj){
        const i=roots.indexOf(obj);ok(i>=0&&(i!==0||status==='alive'),'ineligible actor cast')
        const d=Math.floor(v/3**i)%3;return d?[{distance:d}]:[]  // misses, exact equal distances and both strict orders
      },()=>{for(const p of samples)out.push(pick(...p))})}
      finally{roots[0].visible=visible;foe.hp=hp;foe.instanceId=id}
    }
    s.battle=null;try{ok(pick(.5,.5)===-1,'null battle')}finally{s.battle=b}
    ok(JSON.stringify(s)===before,'edge cases mutated rules');return out
  }
  window.tapCase=()=>{
    for(const [nx,ny] of [...aimed(),...grid]){
      const x=Math.round(nx*hud.clientWidth),y=Math.round(ny*hud.clientHeight),el=document.elementFromPoint(x,y)
      if(!el||!hud.contains(el)||el.closest('button,[data-i],#hand'))continue
      const i=pick(x/hud.clientWidth,y/hud.clientHeight)
      if(i>=0&&(roots.length===1||i!==b.enemyIndex))return {x,y,i,n:picks}
    }
    throw Error('no unobstructed physical tap fixture')
  }
  window.didTap=p=>ok(picks===p.n+1&&b.enemyIndex===p.i&&b.focusId===b.enemies[p.i].instanceId,'native HUD tap')
  window.dragPoint=()=>{
    for(const c of hand.children){
      const r=c.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
      if(document.elementFromPoint(x,y)?.closest('[data-i]'))return {x,y}
    }
    throw Error('no visible card')
  }
  window.blockDuringDrag=()=>{ok(hud.classList.contains('aiming'),'native drag');const n=picks;click(hud);ok(picks===n,'drag leaked a pick')}
  window.input=()=>{
    const prior=JSON.stringify([s.rng,b.turn,b.cardsPlayed,b.events]),n=picks
    click(hand);click(hand.querySelector('[data-i]'));ok(picks===n,'hand/card fell through')
    if(roots.length>1){
      click(hud.querySelector('[data-act="target 1"]'));ok(b.enemyIndex===1&&picks===n,'target chip')
      const tab=shiftKey=>play.key({code:'Tab',shiftKey,repeat:false,target:hud})
      ok(!tab(true)&&tab(false)&&picks===n&&b.enemyIndex===2%roots.length,'keyboard retarget')
    }
    for(const p of aimed())click(hud,...p)
    ok(picks===n+aimed().length&&selected.length&&JSON.stringify([s.rng,b.turn,b.cardsPlayed,b.events])===prior,'target updates')
    return {selected,state:JSON.stringify([...mem])}
  }
  // Adversarial two-click sequence: the real lord's joint deforms between taps.
  // Keep the normal duel picker/actor slots; replace their contents and camera with a
  // precisely aligned knee and a small rival face so a later, larger sphere changes the winner.
  window.coldKnee=async warmFirst=>{
    const {createFoe}=await import('./foes.js'),f=createFoe('lord_0',tex),[a,other]=roots
    a.clear();a.position.set(0,0,0);a.scale.setScalar(1);a.quaternion.identity();a.add(f.root)
    other.clear();other.position.set(20,0,0);other.scale.setScalar(1);other.quaternion.identity()
    const plane=new T.Mesh(new T.PlaneGeometry(.014,.014),new T.MeshBasicMaterial({side:T.DoubleSide}))
    other.add(plane);other.visible=false
    const folds=[];f.root.traverse(n=>{if(n.isMesh&&n.geometry.attributes.position.count===43*17)folds.push(n)})
    const mesh=folds[0],g=mesh.geometry,pose=low=>{f.pose(.8,0,0,0,0,low,0,'',0,null,3,low);scene.updateMatrixWorld(true)}
    const warm=()=>f.root.traverseVisible(n=>{if(n.isMesh&&n.geometry.boundingSphere===null)n.geometry.computeBoundingSphere()})
    cam.fov=49;cam.aspect=.8;cam.updateProjectionMatrix();cam.position.set(0,1,4);cam.lookAt(0,.95,0);cam.updateMatrixWorld()
    pose(1);if(warmFirst)warm();const first=pick(.5,.5),r1=g.boundingSphere?.radius
    pose(0);const vertex=i=>new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i))
    const at=vertex(0).add(vertex(1)).add(vertex(2)).multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld)
    const dir=new T.Vector3(-1,0,0).transformDirection(mesh.matrixWorld)
    cam.position.copy(at).addScaledVector(dir,-2);cam.lookAt(at);cam.updateMatrixWorld()
    other.visible=true;plane.position.copy(at).addScaledVector(dir,.035).sub(other.position);plane.quaternion.copy(cam.quaternion)
    scene.updateMatrixWorld(true);warm();const second=pick(.5,.5),r2=g.boundingSphere.radius
    f.release();plane.geometry.dispose();plane.material.dispose()
    return [first,r1,second,r2]
  }
  window.hookOrder=()=>{
    const [a,other]=roots,hook=new T.Group(),seen=[];hook.visible=false;a.add(hook)
    // Three visits invisible children, including children of a layer-mismatched group.
    hook.layers.disableAll();const child=new T.Group();hook.add(child)
    child.raycast=()=>{seen.push('hook');other.visible=false}
    const at=point(a,1),state=other.visible
    try{const id=using(function(obj,...args){seen.push(roots.indexOf(obj));return ray.call(this,obj,...args)},()=>pick(...at))
      ok(id===0&&seen[0]===0&&seen[1]==='hook'&&!seen.includes(1),'custom callback order')
      return [id,seen]
    }finally{hook.removeFromParent();other.visible=state}
  }
  window.finish=()=>{play.end();ok(pick(.5,.5)===-1,'closed')}
  return {cold,coldIds,coldMs,lateBounds,foes:b.enemies.map(e=>e.monsterId)}
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-webgl','--disable-gpu','--disable-dev-shm-usage']})
try{
  console.log('Chromium '+browser.version()+'; warm mixed / genuine miss / actual overlapping hits; median synchronous ms per pick, no renderer')
  for(const f of fixtures){
    const pages={},cold={}
    for(const side of sides){
      const page=pages[side]=await browser.newPage({viewport:{width:f.width,height:f.height},hasTouch:!!f.mirror})
      await page.route('**/*',async route=>{
        const url=new URL(route.request().url()),p=url.pathname.slice(1),file=new URL(p,dist)
        if(url.origin!=='http://localhost'||!file.href.startsWith(dist.href))return route.abort()
        const ext=p.split('.').at(-1),type={js:'text/javascript',json:'application/json',css:'text/css'}[ext]
        if(!p||type)return route.fulfill({headers:{'Content-Type':type||'text/html; charset=utf-8','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'},
          body:!p?html:p==='duel.js'&&side==='base'?old:await readFile(file)})
        return route.fulfill({status:204,body:''})
      })
      await page.goto('http://localhost/');cold[side]=await page.evaluate(setup,f)
    }
    assert.deepEqual(cold.head.cold,cold.base.cold);assert.deepEqual(cold.head.coldIds,cold.base.coldIds);assert.deepEqual(cold.head.lateBounds,cold.base.lateBounds)
    assert.deepEqual(cold.head.foes,cold.base.foes);console.log(f.name,cold.base.foes,'initial/after-first-tap missing spheres:',cold.base.cold,cold.head.cold,'first tap ms (one untuned sample per side):',sides.map(k=>+cold[k].coldMs.toFixed(3)))
    const coldTimes={base:[],head:[]}
    for(let i=-2;i<pairs;i++){
      const checks={}
      for(const k of i%2?[...sides].reverse():sides){
        const [id,bounds,ms]=await pages[k].evaluate(()=>window.coldPick());checks[k]=[id,bounds]
        if(i>=0)coldTimes[k].push(ms)
      }
      assert.deepEqual(checks.base,checks.head)
    }
    console.log('controlled cold first pick (median ms):',sides.map(k=>+median(coldTimes[k]).toFixed(3)))
    for(const phase of ['shoulder','wide',...(f.mirror?['occluded']:[])]){
      const [a,b]=await Promise.all(sides.map(k=>pages[k].evaluate(p=>window.pose(p),phase)))
      assert.deepEqual(a.ids,b.ids);assert.deepEqual(a.ellipses,b.ellipses)
      assert(b.count.every((v,i)=>v<=a.count[i]),'increased ray traversals');assert(b.count.some((v,i)=>v<a.count[i]))
      const n=(xs,test)=>xs.filter(test).length
      const evidence={points:a.ids.length,ellipseOnly:n(a.ids,(v,i)=>v>=0&&!a.hits[i]),outside:n(a.ids,(v,i)=>v>=0&&a.ellipses[i]<0),
        competing:n(a.ids,(v,i)=>v>=0&&v!==a.ellipses[i]),overlap:n(a.hits,v=>v>1),rayTraversals:[a,b].map(x=>x.count.reduce((s,v)=>s+v,0))}
      if(phase==='occluded')assert(evidence.overlap>0&&evidence.competing>0)
      const idx=test=>{const v=a.ids.map((_,i)=>i).filter(test),n=Math.min(v.length,12);return Array.from({length:n},(_,j)=>v[Math.floor(j*v.length/n)])}
      const indices={miss:idx(i=>a.ids[i]<0),overlap:idx(i=>a.hits[i]>1)}
      await Promise.all(sides.map(k=>pages[k].evaluate(x=>window.groups(x),indices)))
      const times={}
      for(const group of ['mix',...Object.keys(indices).filter(k=>indices[k].length)]){
        const samples={base:[],head:[]}
        for(let i=-2;i<pairs;i++){const sums={}
          for(const side of i%2?[...sides].reverse():sides){const [ms,sum]=await pages[side].evaluate(g=>window.batch(g),group)
            sums[side]=sum;if(i>=0)samples[side].push(ms)}
          assert.equal(sums.base,sums.head)
        }
        times[group]=sides.map(k=>+median(samples[k]).toFixed(4))
      }
      console.log(f.name,phase,JSON.stringify({...evidence,medianMs:times}))
      if(phase==='wide'){
        const [x,y]=await Promise.all(sides.map(k=>pages[k].evaluate(()=>window.edges())))
        assert.deepEqual(x,y);console.log('synthetic miss/distance/filter checks:',x.length)
      }
    }
    for(const k of sides){
      const page=pages[k],p=await page.evaluate(()=>window.tapCase())
      if(f.mirror)await page.touchscreen.tap(p.x,p.y)
      else await page.mouse.click(p.x,p.y)
      await page.evaluate(at=>window.didTap(at),p)
      if(f.name==='two'){
        const q=await page.evaluate(()=>window.dragPoint())
        await page.mouse.move(q.x,q.y);await page.mouse.down();await page.mouse.move(q.x+16,q.y)
        await page.evaluate(()=>window.blockDuringDrag());await page.mouse.up()
      }
    }
    const [x,y]=await Promise.all(sides.map(k=>pages[k].evaluate(()=>window.input())))
    assert.deepEqual(x,y);console.log('HUD selections and final memory-only save match:',x.selected.length)
    if(f.name==='two'){
      const orders=await Promise.all(sides.map(k=>pages[k].evaluate(()=>window.hookOrder())));assert.deepEqual(...orders)
      for(const warm of [false,true]){
        const bounds=await Promise.all(sides.map(k=>pages[k].evaluate(w=>window.coldKnee(w),warm)))
        assert.deepEqual(...bounds);const [first,r1,second,r2]=bounds[0]
        assert(first===0&&second===1&&r1>0&&r1===r2,'first pose must freeze the joint sphere')
        console.log('lord knee / occluding plane, '+(warm?'prewarmed':'cold'),bounds[0])
      }
    }
    for(const k of sides){await pages[k].evaluate(()=>window.finish());await pages[k].close()}
  }
}finally{await browser.close()}
