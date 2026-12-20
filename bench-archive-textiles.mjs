// Node 24+. Run from the repository root:
// node bench-archive-textiles.mjs BASE_REF [paired runs per door, default 2] [--wall]
// Fresh processes cross the actual chapel/archive and ballroom/archive doors
// from seeded, valid saves. CPU time spans only textile construction, not map
// loading or GPU frame time. --wall times the wall bindings (including mesh
// assembly) instead of the rugs, and compares their geometry as well as RGBA.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'

const file=fileURLToPath(import.meta.url),args=process.argv.slice(2),wall=args.includes('--wall')
const [ref,mode='2',from]=args.filter(a=>a!=='--wall')
assert(ref&&!ref.startsWith('-'),'Provide the baseline revision')
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'})
const base=git('rev-parse','--verify','--end-of-options',ref+'^{commit}').trim()
const read=n=>readFileSync('dist/'+n,'utf8'),json=n=>JSON.parse(read(n))
const digest=value=>createHash('sha256').update(value).digest('hex')
if(from)await visit(mode,Number(from))
else{
  const n=Number(mode),samples={base:[[],[]],head:[[],[]]},expected=new Map()
  assert(Number.isInteger(n)&&n>0&&n<=12)
  for(const start of [2,4])for(let i=0;i<n;i++)for(const variant of (i+(start===4?1:0))%2?['head','base']:['base','head']){
    const rows=JSON.parse(execFileSync(process.execPath,['--expose-gc',file,base,variant,String(start),...(wall?['--wall']:[])],{encoding:'utf8'}))
    for(const [j,{ms,proof}] of rows.entries()){
      const key=start+'/'+j
      if(expected.has(key))assert.deepEqual(proof,expected.get(key),key+' texture, save, RNG or lifetime changed')
      else expected.set(key,proof)
      samples[variant][j].push(ms)
      console.log(variant,'from',start,'visit',j+1,ms.toFixed(2)+' ms',proof.appearance.slice(0,14))
    }
  }
  const median=a=>{const s=[...a].sort((x,y)=>x-y);return +((s[(s.length-1)>>1]+s[s.length>>1])/2).toFixed(2)}
  console.log(wall?'wall bindings only, first / return median ms:':'archive textile preparation only, first / return median ms:',Object.fromEntries(Object.entries(samples).map(([k,a])=>[k,a.map(median)])))
  console.log('both doors matched for first/return saves, RNG and all nine material/texture lifetimes; baseline first-entry detail:',JSON.stringify(expected.get('2/0')))
}

async function visit(variant,start){
  assert(['head','base'].includes(variant)&&[2,4].includes(start))
  const stamp=(s,needle,replacement)=>{assert.equal(s.split(needle).length,2,'missing/ambiguous hook: '+needle);return s.replace(needle,()=>replacement)}
  let timing,palettes,stencil,wallGeometry
  globalThis.observeWeave=(start,bytes)=>{if(!wall)timing+=performance.now()-start;stencil=digest(bytes)}
  globalThis.observeDye=(start,cloth,texture)=>{if(!wall)timing+=performance.now()-start;palettes.set(texture,cloth)}
  globalThis.observeWall=(start,books)=>{
    timing=performance.now()-start
    assert.equal(wallGeometry,null,'wall rebuilt twice on the same mount')
    const h=createHash('sha256')
    for(const [key,attr] of Object.entries({...books.attributes,index:books.index})){
      const a=attr.array
      h.update(JSON.stringify([key,attr.itemSize,attr.normalized,a.constructor.name,a.length]))
      h.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))
    }
    wallGeometry=h.digest('hex')
  }
  registerHooks({load(url,ctx,next){
    const result=next(url,ctx)
    if(wall&&url.endsWith('/dist/archive-panels.js')){
      const s=variant==='base'?git('show',base+':dist/archive-panels.js'):String(result.source)
      const hook='  const {leather,books}=bindings(m.plain)'
      return {...result,source:stamp(s,hook,'  const wallMark=performance.now()\n'+hook+'\n  globalThis.observeWall(wallMark,books)')}
    }
    if(!url.endsWith('/dist/archive-displays.js'))return result
    let s=!wall&&variant==='base'?git('show',base+':dist/archive-displays.js'):String(result.source)
    s=stamp(s,'  const w=256,h=384,stitches=','  const weaveMark=performance.now()\n  const w=256,h=384,stitches=')
    s=stamp(s,'  function rug(cloth){','  globalThis.observeWeave(weaveMark,stitches)\n  function rug(cloth){')
    const hit='    if(rugs.has(cloth))return rugs.get(cloth)'
    s=stamp(s,hit,hit+'\n    const dyeMark=performance.now()')
    s=stamp(s,'    rugs.set(cloth,material)','    globalThis.observeDye(dyeMark,cloth,texture)\n    rugs.set(cloth,material)')
    return {...result,source:s}
  }})
  let rng=221,draws=0
  Date.now=()=>1900000000000
  Math.random=()=>{draws++;return (rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296}
  const T=await import('./dist/vendor/three.js'),{buildMap}=await import('./dist/area.js')
  const {solidKit}=await import('./dist/geometry.js'),{lighting,atmosphere}=await import('./dist/light.js')
  const {liftCar}=await import('./dist/lift.js'),{readPainter}=await import('./dist/district-painters.js'),{buildCastle}=await import('./dist/castle.js')
  const ctx=vm.createContext({console,structuredClone,Date,Math})
  for(const [,name] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(name),ctx,{filename:name})
  globalThis.SoulGame=ctx.SoulGame
  const {createJourney,saveSlot}=await import('./dist/rpg.js'),db=new Map(),key=saveSlot('all-cards')
  const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,String(v))}
  const journey=()=>createJourney(json('rules/world-map.json'),buildMap(json('area.json')),storage,221)
  // No unlocked-map teleport in the measurement: leave the starter fixture at
  // the real return door, restore, then use the ordinary two-way passage API.
  {
    const trip=journey();trip.begin()
    const port=trip.area(start).ports.find(p=>p.to===3),c=port.cell,save=JSON.parse(storage.getItem(key))
    save.state.zone=start;save.state.node=c.id;save.place={x:c.x,y:c.h,z:c.z,yaw:port.yaw}
    storage.setItem(key,JSON.stringify(save))
  }
  const trip=journey();trip.begin();trip.enter(trip.place,trip.place.yaw)
  assert.equal(trip.map.area.id,start);assert.equal(trip.passage()?.to,3)
  const layer=new T.Group(),scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.12,180),kit=solidKit(json('sculta.json'))
  const lights=lighting(scene,{}),{U}=lights,world={},shared=new Set([...Object.values(kit),...Object.values(lights.surfaces).flat()]);scene.add(layer)
  const game=read('game.js'),a=game.indexOf('  function mount(area){'),b=game.indexOf('\n  const hero=',a);assert(a>=0&&b>a)
  const mount=new Function('buildCastle','atmosphere','liftCar','camera','body','layer','kit','lights','U','shared','world',
    'let map,lift,customDistance=true;\n'+game.slice(a,b)+'\nreturn mount')(buildCastle,atmosphere,liftCar,camera,{dataset:{}},layer,kit,lights,U,shared,world)
  const seen=new WeakSet(),rows=[]
  let lifetimes=[]
  await readPainter(start);mount(trip.map)
  for(let i=0;i<4;i++){
    await new Promise(r=>setImmediate(r));global.gc?.()
    const old=trip.map,p=trip.passage(),next=trip.area(p.to)
    await readPainter(p.to)
    const back=next.ports.find(q=>q.room===p.dest&&q.dest===p.room&&q.to===old.area.id),c=back.cell
    const pos={x:c.x,y:c.h,z:c.z},face=back.yaw+Math.PI,yaw=Math.atan2(Math.sin(face),Math.cos(face))
    assert.equal(trip.travelReason(p.to,pos),'');assert(trip.travel(p.to,pos,yaw).ok)
    timing=0;palettes=new Map();stencil=null;wallGeometry=null
    mount(next)
    assert.equal(trip.passage()?.to,old.area.id);assert(!trip.state.battle&&!trip.receipt)
    if(p.to!==3){
      assert.equal(lifetimes.length,9);assert(lifetimes.every(e=>e.material===1&&e.texture===1))
      lifetimes=[];continue
    }
    const mats=new Set(),h=createHash('sha256'),alpha=[],colors=[]
    let wallRGBA
    layer.traverse(o=>{if(o.material?.uniforms?.pattern?.value?.isDataTexture)mats.add(o.material)})
    assert.equal(mats.size,9);assert.equal(palettes.size,8)
    for(const mat of mats){
      const texture=mat.uniforms.pattern.value,{width,height,data}=texture.image,cloth=palettes.get(texture)
      const label=cloth===undefined?'wall-bindings':'rug-'+cloth.toString(16)
      if(cloth===undefined){
        assert.deepEqual([width,height],[480,640]);if(wall)wallRGBA=digest(data)
      }else {assert.deepEqual([width,height],[256,384]);colors.push(cloth)}
      assert(!seen.has(mat)&&!seen.has(texture));seen.add(mat);seen.add(texture)
      const e={material:0,texture:0};lifetimes.push(e)
      mat.addEventListener('dispose',()=>e.material++);texture.addEventListener('dispose',()=>e.texture++)
      assert.equal(texture.colorSpace,T.SRGBColorSpace);assert(texture.generateMipmaps)
      assert.equal(texture.minFilter,T.LinearMipmapLinearFilter);assert.equal(texture.magFilter,T.LinearFilter)
      assert.equal(texture.format,T.RGBAFormat);assert.equal(texture.type,T.UnsignedByteType)
      let clear=0,opaque=0;for(let i=3;i<data.length;i+=4){clear+=data[i]===0;opaque+=data[i]===255}
      assert.equal(data.length,width*height*4);assert.equal(clear+opaque,width*height)
      if(cloth!==undefined)assert.equal(clear,0)
      alpha.push([label,clear,opaque]);h.update(JSON.stringify([label,width,height,texture.format,texture.type,texture.colorSpace,
        texture.wrapS,texture.wrapT,texture.minFilter,texture.magFilter,texture.generateMipmaps,texture.flipY,texture.premultiplyAlpha,
        texture.unpackAlignment,texture.anisotropy,mat.side,mat.transparent,mat.alphaTest,mat.defines,mat.vertexShader,mat.fragmentShader]));h.update(data)
    }
    assert.equal(new Set(colors).size,8)
    if(wall)assert(wallGeometry,'wall was not built')
    rows.push({ms:timing,proof:{door:[old.area.id,p.room,p.to,back.room],...(wall?{wallGeometry,wallRGBA}:{}),stencil,appearance:h.digest('hex'),
      alpha,save:digest(storage.getItem(key)),draws,rng}})
  }
  assert.equal(lifetimes.length,0)
  console.log(JSON.stringify(rows))
}
