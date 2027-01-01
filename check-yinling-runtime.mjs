import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gunzipSync,gzipSync} from 'node:zlib'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {characterModel,setModelQuality} from './dist/character-model.js'
import {playableYinling,readYinling} from './dist/yinling-model.js'
import {regalia} from './dist/magic.js'
import {reflectionBounds} from './dist/yinling.js'
import {mirrorParty} from './dist/mirror-actors.js'

// Node verifies real geometry, skin, animation, texture data and actor state. GPU
// image decode is deliberately left to the browser, not faked as a render test.
globalThis.self??=globalThis
let textures=0,bladeImages=0
globalThis.createImageBitmap=async blob=>{
  const bytes=new Uint8Array(await blob.arrayBuffer())
  if(blob.type==='image/png'){assert.deepEqual([...bytes.slice(0,8)],[137,80,78,71,13,10,26,10]);bladeImages++}
  else{assert.deepEqual([...bytes.slice(0,2)],[255,216]);textures++}
  return {width:2,height:2,close(){}}
}
const verified=async(file,sha)=>{
  const bytes=await readFile(new URL('./dist/art/yinling/'+file,import.meta.url))
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha)
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
}
const fieldID='bbfd73517f9a8d71659b268dee21eda59f4644fc',nearID='f0aff48d4112740e2799f21bb98cd5e77a1c0f24'
const field=await verified('Yinling-Field.glb',fieldID)
const near=await verified('Yinling.glb',nearID)
assert.equal(textures,16)
assert.equal(bladeImages,1)
const attackNames=['katana_basic','katana_combo','katana_leap','katana_lotus_spark','katana_mirror_split',
  'weapon_daggers','arts_sleight_5','arts_twilight_3','arts_sleight_3','arts_sleight_1','arts_sleight_4','arts_swarm_1','arts_twilight_8',
  'katana_thunder','katana_lotus_rain','katana_lotus_rain#multi','katana_lotus_blaze','katana_swallow',
  'katana_basic#2','katana_basic#3','katana_basic#4','katana_basic#5','katana_combo#air',
  'katana_lotus_graft','katana_lotus_pluck','katana_lotus_crown','katana_mirror_reflect','katana_mirror_thousand','arts_prism_1',
  'arts_sleight_1#single','arts_sleight_3#extra','arts_sleight_4#extra','arts_twilight_4','arts_twilight_6','arts_twilight_9',
  'arts_swarm_2','arts_swarm_4','arts_swarm_5','arts_swarm_6','arts_swarm_8','arts_swarm_10',
  'arts_sleight_2','arts_sleight_6','arts_sleight_8','arts_sleight_8#air','arts_sleight_9','arts_prism_5']
assert.deepEqual(Object.keys(field.scene.userData.attacks),attackNames)
assert(field.scene.getObjectByName('CrimsonKatana').material.map)

for(const {scene,animations} of [field,near]){
  assert.deepEqual(animations.map(a=>a.name),['Idle','Walk','Run','Glimpse',...(scene===field.scene?attackNames:[])])
  for(const [name,frames] of [['Idle',180],['Walk',56],['Run',40]]){
    const clip=animations.find(c=>c.name===name)
    if(name!=='Idle')assert.equal(scene.userData.strides[name].frames,frames,name+' has matching footprints')
    assert(Math.abs(clip.duration*60-frames)<.001,name+' keeps the original cadence')
    for(const mesh of ['Skin','Grip_L','Portrait'])assert(clip.tracks.some(t=>t.name===mesh+'.morphTargetInfluences'),name+' '+mesh)
  }
  const bones=scene.getObjectByName('Silver').skeleton.bones
  assert.equal(bones.length,61)
  assert.equal(bones[26].name,'Add_Skirt_01') // last primary rig joint
  for(const [prefix,count] of [['Hem',19],['Wave',12],['Bow',3]])
    assert.equal(bones.slice(27).filter(b=>b.name.startsWith(prefix)).length,count,prefix)
  for(const side of ['Right','Left']){
    const joint=name=>scene.getObjectByName(side+name).getWorldPosition(new T.Vector3())
    const span=joint('Hand').sub(joint('Arm'))
    assert(Math.abs(span.y)<.001&&Math.abs(span.x)>.44,'T pose')
  }
  for(const [part,targets] of Object.entries({Portrait:['Look.L','Look.R','Up','Down','Blink','Resolve','Smile','Breath'],
    Eyes_Lips:['Blink','Smile','Resolve','Breath'],Catchlight:['Look.L','Look.R','Up','Down']}))
    assert.deepEqual(Object.keys(scene.getObjectByName(part).morphTargetDictionary),targets)
}
let request=0,resolveNear
const hero=playableYinling(field,()=>{request++;return new Promise(r=>{resolveNear=r})})
const scene=new T.Scene();scene.add(hero.root)
const slot=hero.root.getObjectByName('Yinling playable model'),active=()=>slot.children[0]
const find=n=>active().getObjectByName(n)
const parts=()=>{const meshes=[];active().traverse(o=>{if(o.isSkinnedMesh&&o.visible&&o.layers.isEnabled(0))meshes.push(o)});return meshes}
const tris=()=>parts().reduce((n,o)=>n+o.geometry.index.count/3,0)
assert.equal(hero.modelLOD,'field');assert.equal(tris(),36210)
let oldHead=hero.head
const step=(t,s,g=null)=>hero.pose(t,1/60,s,.2,.4,.1,g,s)
const sample=()=>{hero.root.updateMatrixWorld(true);const p=new T.Vector3();return ['Head','RightHand','LeftFoot'].flatMap(b=>find(b).getWorldPosition(p).toArray())}
step(0,0);const idle=sample()
for(let i=1;i<75;i++)step(i/60,1.69);const walk=sample()
for(let i=75;i<150;i++)step(i/60,4.15);const run=sample()
assert(idle.every(Number.isFinite)&&walk.every(Number.isFinite)&&run.every(Number.isFinite));assert.notDeepEqual(idle,walk);assert.notDeepEqual(walk,run)
assert(run[2]>walk[2]+.2,'the shared solver keeps the sprint’s forward lean')
for(const hand of ['Skin','Grip_L'])assert(find(hand).morphTargetInfluences[find(hand).morphTargetDictionary.Loose]>.9,'run closes both hands')
for(let i=0;i<10;i++)step(3+i/60,1,x=>.2*x)
hero.pray(.6);hero.climb(.22,.4)
hero.leap({weight:.7,body:[-20,3,.3,.2,-.1,.4,.6,-.5,-.2,.8,-.6],flow:.5,
  feet:[{x:-9,y:12,z:20,pitch:.3,yaw:0,hold:1},{x:9,y:0,z:-10,pitch:.6,yaw:.1,hold:.5,shift:4}]})
assert(sample().every(Number.isFinite))
hero.detail(true);hero.detail(false);await Promise.resolve();resolveNear(near)
await new Promise(r=>setTimeout(r,0))
assert.equal(hero.modelLOD,'field');hero.detail(true);assert.equal(request,1);assert.equal(tris(),75652);assert.notEqual(hero.head,oldHead)
const before=hero.modelRevision;hero.detail(false);assert.equal(hero.modelRevision,before+1);assert.equal(tris(),36210);assert.equal(slot.children.length,1)
const blades=regalia(hero.grip,hero.offhand,scene),ghosts=mirrorParty(scene,hero,blades)
const katana=blades.root.getObjectByName('CrimsonKatana')
assert(katana?.visible)
for(const name of attackNames){
  const [id,suffix]=name.split('#'),form=Number(suffix)||0
  const {beats}=field.scene.userData.attacks[name],span=field.animations.find(a=>a.name===name).duration
  const family=id.startsWith('katana_')||id==='arts_prism_1'?'katana':'daggers'
  const c={id,family,form,air:suffix==='air',span,track:{beats}}
  assert.equal(hero.strikeSteps(c,beats[0],{}).strikeClip,name)
  assert.equal(hero.strikeSteps({...c,id:'copy',effect:id},beats[0],{}).strikeClip,name)
  for(const variant of [{form:form===2?1:2},{family:'spear'},{span:span+.2},{track:{beats:beats.slice(1)}},{magic:true}])
    assert.deepEqual(hero.strikeSteps({...c,...variant},0,{}),{},name+' variant retains its card motion')
}
const readPos=bone=>bone.getWorldPosition(new T.Vector3())
for(const family of ['katana','daggers','greatsword','hammer','spear','bow','whip','special']){
  for(const pov of [false,true]){
    hero.firstPerson(pov);blades.equip(family,0xaa88ff);hero.combat(4,{family,eyeView:pov,swing:.32,draw:.18})
    assert.equal(blades.root.visible,family==='katana')
    for(const [target,attachment,x] of [['RightWeaponPos',hero.grip,1.67],['LeftWeaponPos',hero.offhand,-1.67]]){
      const hilt=attachment.localToWorld(new T.Vector3(x,-6.52,1.47))
      assert(readPos(find(target)).distanceTo(hilt)<.001,family+' '+target)
    }
    const seen=parts()
    if(pov){
      assert(seen.length>0&&seen.every(o=>o.name.startsWith('View arms ')))
      assert(seen.every(o=>!o.layers.isEnabled(2)))
      assert(find('Portrait').layers.isEnabled(2)&&!find('Portrait').layers.isEnabled(0))
    }else assert.equal(tris(),36210)
  }
}
hero.firstPerson(false)
blades.equip('katana',0xaa88ff)
const edge=new T.Line3(blades.start,blades.end)
for(const counter of [false,true])for(let i=0;i<=60;i++){
  const guard=i/60,pivot=counter?.9:0,sheath=counter?1-pivot:null
  // 一闪 passes through partial guard while her left hand already holds the scabbard.
  hero.combat(1,{family:'katana',guard,ward:counter,cast:+counter,sheath,feet:{pivot},kata:{clip:null,crouch:counter}})
  blades.pose(1,counter?.8:0,0,sheath,pivot,null,new T.Vector3(0,1,1.6))
  const head=readPos(hero.head)
  const tip=katana.localToWorld(new T.Vector3(.14639163,0,.9610759).divideScalar(1.17))
  assert(tip.distanceTo(blades.end)<.001,'blade trail follows the curved tip')
  assert(edge.closestPointToPoint(head,true,new T.Vector3()).distanceTo(head)>.17,'blade through head during guard')
}
ghosts.set(['clone-1']);assert(scene.getObjectByName('clone-1'));ghosts.clear()
hero.firstPerson(true);const clip=reflectionBounds(hero.root);clip(new T.PerspectiveCamera());clip(null);assert(find('Portrait').layers.isEnabled(2));assert(parts().every(o=>!o.layers.isEnabled(2)));hero.firstPerson(false)
assert.equal(hero.modelLOD,'field');assert(!find('Hilt')&&!find('Steel'))
const gates=[]
async function verify(label,fn){
  try{await fn();console.log('PASS: '+label)}
  catch(e){gates.push(label+': '+e.message);console.error('FAIL: '+label+': '+e.message)}
}
await verify('the playable loader keeps the original scene and clips, not the parser',async()=>{
  const load=GLTFLoader.prototype.loadAsync
  try{
    for(const [detail,file,source] of [['field','Yinling-Field.glb',field],['near','Yinling.glb',near]]){
      GLTFLoader.prototype.loadAsync=async url=>{
        assert.equal(url,new URL('./dist/art/yinling/'+file,import.meta.url).href)
        return source
      }
      const active=await readYinling(detail)
      assert.equal(active.scene,source.scene);assert.equal(active.animations,source.animations)
      assert(!('parser' in active),'the loader retains the GLB source')
    }
  }finally{GLTFLoader.prototype.loadAsync=load}
})
await verify('packed first-visit models are lossless, and Yinling falls back to her plain file',async()=>{
  const {packedLite,modelFile,shippedFiles}=await import('./dist/character-assets.js')
  const at=file=>new URL('./dist/art/'+file,import.meta.url),same=async(file,parts)=>
    assert((await readFile(at(file))).equals(gunzipSync(Buffer.concat(await Promise.all(parts.map(p=>readFile(at(p))))))),file)
  await same('yinling/Yinling-Field.glb',['yinling/Yinling-Field.glb.gz.1'])
  for(const id of packedLite){
    const parts=shippedFiles(id,'lite');assert.equal(parts.length,2)
    await same('cast/'+modelFile(id,'lite'),parts.map(p=>'cast/'+p))
  }
  const {fetch}=globalThis,load=GLTFLoader.prototype.loadAsync,asked=[]
  try{
    GLTFLoader.prototype.loadAsync=async url=>{asked.push(url.split('/').at(-1));return field}
    let reply=async url=>new Response(await readFile(url))
    globalThis.fetch=async(url,opt)=>{
      if(String(url.href??url.url??url).startsWith('blob:'))return fetch(url,opt)
      asked.push(url.href.split('/').at(-1));return reply(url)
    }
    const {scene,animations}=await readYinling()
    assert.deepEqual(asked,['Yinling-Field.glb.gz.1'],'one download only')
    assert.deepEqual(animations.map(a=>[a.name,a.tracks.length]),field.animations.map(a=>[a.name,a.tracks.length]));assert(scene.children.length)
    const damaged=await readFile(at('yinling/Yinling-Field.glb.gz.1'));damaged[damaged.length-6]^=255
    for(const [label,bad] of [['404',async()=>new Response('',{status:404})],['offline',async()=>{throw Error('offline')}],
      ['damaged gzip',async()=>new Response(damaged)],['a gzip that holds no model',async()=>new Response(gzipSync('not a model'))]]){
      reply=bad;asked.length=0
      assert.equal((await readYinling()).scene,field.scene,label);assert.deepEqual(asked,['Yinling-Field.glb.gz.1','Yinling-Field.glb'],label)
    }
  }finally{globalThis.fetch=fetch;GLTFLoader.prototype.loadAsync=load}
})
// Exercise the shipped parser itself with structurally invalid copies of real GLBs.
// Byte corruption alone cannot cover a successful parse of an unusable graph or
// a parser failure that arrives after images have been decoded.
await verify('unusable packed models retry once and release every failed parser image',async()=>{
  const native=globalThis.fetch,decode=globalThis.createImageBitmap,parse=GLTFLoader.prototype.parseAsync
  globalThis.ProgressEvent??=class {constructor(type,details){this.type=type;Object.assign(this,details)}}
  // Idle still resolves the portrait texture in the rigless file, before the complete field set on retry.
  const specs=[['fujino','cast','Fujino',10,21,15],['court_ember','cast','Ember',7,35,8],['yinling','yinling','Yinling',9,16,10]]
  const edited=(bytes,kind)=>{
    const len=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+len)),tail=bytes.subarray(20+len)
    assert(json.animations.length)
    if(kind==='bad-texture'){
      // Keep valid GLB/gzip containers, but damage a real embedded image header.
      const view=json.bufferViews[json.images[0].bufferView],out=Buffer.from(bytes)
      assert.equal(view.buffer,0)
      const offset=20+len+8+(view.byteOffset||0)
      out.fill(0,offset,offset+Math.min(64,view.byteLength))
      return out
    }
    if(kind==='no-animation')delete json.animations
    if(kind==='bad-animation')json.animations[0].samplers[0].output=999999
    if(kind==='no-rig')json.scenes[json.scene].nodes=[]
    if(kind==='missing-walk')json.animations=json.animations.filter(a=>a.name!=='Walk')
    const text=Buffer.from(JSON.stringify(json)),data=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)])
    const head=Buffer.from(bytes.subarray(0,20));head.writeUInt32LE(20+data.length+tail.length,8);head.writeUInt32LE(data.length,12)
    return Buffer.concat([head,data,tail])
  }
  const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}}
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const until=async test=>{const end=Date.now()+5000;while(!test()){assert(Date.now()<end,'decoder timeout');await wait(10)}}
  function disposeScene(scene){
    const objects=new Set(),images=new Set()
    scene.traverse(o=>{
      if(o.geometry)objects.add(o.geometry)
      if(o.skeleton)objects.add(o.skeleton)
      for(const mat of [].concat(o.material||[])){
        objects.add(mat)
        for(const tex of Object.values(mat))if(tex?.isTexture){objects.add(tex);if(tex.image?.close)images.add(tex.image)}
      }
    })
    for(const object of objects)object.dispose()
    for(const image of images)image.close()
  }
  try{
    for(const [id,dir,stem,imageCount,meshCount,noRigCount] of specs){
      const raw=stem+'-Field.glb',parts=id==='yinling'?[raw+'.gz.1']:[raw+'.gz.1',raw+'.gz.2']
      const bytes=await readFile(new URL('./dist/art/'+dir+'/'+raw,import.meta.url))
      const checkRetry=async(kind,both,badRaw,bad)=>{
        const mode=!both?kind:kind==='no-animation'?'both-invalid':'both-bad-texture',mid=Math.ceil(bad.length/2)
        const asked=[],decoded=[]
        let badImages=0
        globalThis.createImageBitmap=async blob=>{
          const header=new Uint8Array(await blob.slice(0,12).arrayBuffer())
          if(header.every(n=>n===0)){assert.equal(kind,'bad-texture');badImages++;throw Error('corrupt embedded image header')}
          assert(header[0]===255&&header[1]===216||header[0]===137&&header[1]===80||header[0]===82&&header[1]===73,'actual encoded image')
          const image={width:2,height:2,closed:0,close(){this.closed++;assert.equal(this.closed,1,'duplicate close')}}
          decoded.push(image);return image
        }
        globalThis.fetch=async(input,opt)=>{
          const url=new URL(input.href??input.url??input,import.meta.url)
          if(url.protocol==='blob:')return native(input,opt)
          const file=url.pathname.split('/').at(-1);assert(parts.includes(file)||file===raw);asked.push(file)
          if(file===raw)return new Response(both?badRaw:bytes)
          return new Response(parts.length===1?bad:parts.indexOf(file)===0?bad.subarray(0,mid):bad.subarray(mid))
        }
        let actor,asset,ok
        if(id==='yinling'){
          try{asset=await readYinling();ok=true}catch(error){if(!both)throw error;ok=false}
        }else{
          setModelQuality(1)
          const host=new T.Group(),shown=[]
          actor=characterModel(id,host,on=>shown.push(on))
          ok=await actor.start()
          assert.equal(host.children.length,ok?1:0)
          if(ok){assert(shown.at(-1));assert(actor.has(id==='fujino'?'Lion Oath':'Idle'));assert(actor.has('Walk'));asset={scene:actor.scene}}
          else assert(!shown.includes(true))
        }
        assert.equal(ok,!both,id+' '+mode)
        assert.deepEqual(asked,[...parts,raw],id+' '+mode+' exact request sequence')
        if(ok){
          let skinned=0;asset.scene.traverse(o=>{if(o.isSkinnedMesh)skinned++});assert.equal(skinned,meshCount,id+' raw rig')
          if(id==='yinling')assert.deepEqual(asset.animations.map(a=>a.name),field.animations.map(a=>a.name))
          if(kind==='bad-texture'){
            let mapped=0
            asset.scene.traverse(o=>{if(o.isSkinnedMesh&&o.material?.map)mapped++})
            assert.equal(mapped,{fujino:12,court_ember:12,yinling:8}[id],id+' complete material maps')
          }
        }
        // An exceptional animation may reject before all asynchronous image decodes
        // complete. Wait for the exact known actual images, then inspect ownership.
        const expected=mode==='no-rig'?noRigCount:2*imageCount-(kind==='bad-texture'?(both?2:1):0)
        assert.equal(badImages,kind==='bad-texture'?(both?2:1):0,id+' rejected image decode count')
        assert(expected>=imageCount&&expected<=2*imageCount)
        await until(()=>decoded.length>=expected)
        assert.equal(decoded.length,expected,id+' '+mode+' decoder count')
        assert.equal(decoded.filter(im=>im.closed).length,ok?expected-imageCount:expected,id+' '+mode+' failed parser cleanup')
        if(actor)actor.stop()
        else if(asset)disposeScene(asset.scene)
        assert(decoded.every(im=>im.closed===1),id+' '+mode+' all images released exactly once')
        console.log(id+' '+mode+': '+decoded.length+' decoded / '+decoded.filter(im=>im.closed).length+' closed')
      }
      // Reuse the same broken bytes, never a parsed scene or a bitmap. Responses,
      // decoders and ownership checks are fresh for every retry and cancellation.
      let badTexture
      for(const kind of ['no-animation','bad-animation','no-rig','missing-walk','bad-texture']){
        const raw=edited(bytes,kind),packed=gzipSync(raw)
        await checkRetry(kind,false,raw,packed)
        if(kind==='no-animation'||kind==='bad-texture')await checkRetry(kind,true,raw,packed)
        if(kind==='bad-texture')badTexture=packed
      }
      if(id==='yinling')continue
      // Stop an actor during its real parser, both with an already-completed
      // decode and with a bitmap arriving after the actor's cancellation.
      for(const mode of ['cancel-reject','cancel-resolve','cancel-decoding','cancel-bad-texture','switch-after-root','switch-bad-texture']){
        const gate=deferred(),entered=deferred(),asked=[],decoded=[],shown=[],full=stem+'.glb'
        let parses=0,badImages=0
        const bad=mode.endsWith('bad-texture')?badTexture:null
        GLTFLoader.prototype.parseAsync=function(data,base){
          if(++parses===1&&mode!=='cancel-decoding'&&mode!=='cancel-bad-texture')this.register(()=>({name:'FieldParserFaultProbe',async afterRoot(){
            entered.resolve();await gate.promise
            if(mode==='cancel-reject'||mode==='switch-after-root')throw Error('late parser failure')
          }}))
          return parse.call(this,data,base)
        }
        globalThis.createImageBitmap=async blob=>{
          const header=new Uint8Array(await blob.slice(0,12).arrayBuffer())
          if(bad&&header.every(n=>n===0)){
            badImages++;if(mode==='cancel-bad-texture')entered.resolve();throw Error('corrupt embedded image header')
          }
          assert(header[0]===255&&header[1]===216||header[0]===137&&header[1]===80||header[0]===82&&header[1]===73)
          if(mode==='cancel-decoding'){entered.resolve();await gate.promise}
          if(mode==='cancel-bad-texture')await gate.promise
          const image={width:2,height:2,closed:0,close(){this.closed++;assert.equal(this.closed,1,'duplicate close')}}
          decoded.push(image);return image
        }
        globalThis.fetch=async(input,opt)=>{
          const url=new URL(input.href??input.url??input,import.meta.url)
          if(url.protocol==='blob:')return native(input,opt)
          const file=url.pathname.split('/').at(-1);assert([...parts,raw,full].includes(file));asked.push(file)
          if(bad&&parts.includes(file)){
            const mid=Math.ceil(bad.length/2)
            return new Response(parts.indexOf(file)===0?bad.subarray(0,mid):bad.subarray(mid))
          }
          return new Response(await readFile(url))
        }
        setModelQuality(1);const host=new T.Group(),actor=characterModel(id,host,on=>shown.push(on)),pending=actor.start()
        let timer
        try{await Promise.race([entered.promise,pending.then(()=>{throw Error('expected parser gate')}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('parser gate timeout')),5000)})])}
        finally{clearTimeout(timer)}
        const initial=decoded.slice()
        if(mode.startsWith('switch-'))setModelQuality(2)
        else actor.stop()
        assert(initial.every(im=>im.closed===1),'abort releases the already decoded images immediately')
        gate.resolve()
        if(mode.startsWith('switch-')){
          assert(await pending);assert.equal(actor.tier,'full');assert.equal(host.children.length,1)
          assert.deepEqual(asked,[...parts,full],id+' quality switch must not retry stale lite')
          assert(initial.length===imageCount-(mode==='switch-bad-texture'?1:0)&&initial.every(im=>im.closed===1))
          assert.equal(badImages,mode==='switch-bad-texture'?1:0)
          assert(decoded.length>initial.length&&decoded.slice(initial.length).every(im=>im.closed===0),'new full tier still owns its own textures')
          actor.stop()
        }else{
          assert.equal(await pending,false);assert.equal(host.children.length,0);assert(!shown.includes(true))
          const expected=imageCount-(mode==='cancel-bad-texture'?1:0)
          await until(()=>decoded.length>=expected)
          assert.deepEqual(asked,parts,id+' cancelled parser must not retry')
          assert.equal(decoded.length,expected)
          assert.equal(badImages,mode==='cancel-bad-texture'?1:0)
        }
        assert(host.children.length===0&&decoded.every(im=>im.closed===1))
        GLTFLoader.prototype.parseAsync=parse
        console.log(id+' '+mode+': '+decoded.length+' decoded / '+decoded.filter(im=>im.closed).length+' closed')
      }
    }
  }finally{globalThis.fetch=native;globalThis.createImageBitmap=decode;GLTFLoader.prototype.parseAsync=parse}
})
await verify('portrait button starts the near request even without a draw frame',async()=>{
  // Exercise the real UI callback in isolation, including the actual click binding.
  const source=await readFile(new URL('./dist/game.js',import.meta.url),'utf8')
  const start=source.indexOf('  function closeup('),end=source.indexOf('  let trail,showRoute',start)
  assert(start>=0&&end>start&&source.includes("$('portrait').onclick=()=>closeup()"))
  const invoke=new Function('view','ride','tour','duel','hero','leaveLookout','wake','title',
    'let portrait=false,heading=0,pitch=0,shoulder=0,entrance=null,yaw=0,portraitDistance=0,PI=Math.PI;'+source.slice(start,end)+';return closeup')
  const mock=(view='walk',ride=null,tour=null,active=false)=>{
    const calls=[],click=invoke(view,ride,tour,{active},{detail:on=>calls.push(on)},()=>{},()=>{},()=>{})
    return {click,calls}
  }
  const a=mock();a.click();a.click();a.click();assert.deepEqual(a.calls,[true,true,false])
  for(const box of [mock('title'),mock('free'),mock('walk',{}),mock('walk',null,{actor:{}}),mock('walk',null,null,true)]){
    box.click();assert.deepEqual(box.calls,[])
  }
})
await verify('failed near download retries once on the next visit, never on every frame',async()=>{
  const fresh=await verified('Yinling-Field.glb',fieldID)
  let n=0,resume
  const options=playableYinling(fresh,()=>{n++;if(n===1)return Promise.reject(new Error('expected QA failure'))
    return new Promise(r=>{resume=r})})
  const turn=()=>new Promise(r=>setTimeout(r,0))
  options.detail(true);await turn()
  for(let i=0;i<60;i++)options.detail(true)
  await turn();assert.equal(n,1);assert.equal(options.modelLOD,'field')
  // The draw loop can hide and redisplay the body near a wall: not a new visit.
  options.detail(false,false);options.detail(true,false);await turn();assert.equal(n,1)
  options.detail(false);options.detail(true);await turn();assert.equal(n,2)
  options.detail(false);resume(await verified('Yinling.glb',nearID))
  await turn();assert.equal(options.modelLOD,'field');options.detail(true)
  assert.equal(n,2);assert.equal(options.modelLOD,'near')
})
await verify('close-up sheets leave the GPU after three seconds away or in battle, and only then',async()=>{
  const options=playableYinling(await verified('Yinling-Field.glb',fieldID),()=>
    verified('Yinling.glb',nearID))
  options.detail(true)
  // The loader keeps the field model on failure; don't poll until the CI job expires.
  const deadline=performance.now()+10_000
  while(options.modelLOD!=='near'){
    assert(performance.now()<deadline,'Yinling near LOD did not activate within 10 s; still '+options.modelLOD)
    await new Promise(r=>setTimeout(r,10))
  }
  const freed=new Map(),count=new Set()
  const watch=(model,name)=>model.traverse(o=>{for(const mat of [].concat(o.material||[]))for(const map of Object.values(mat))
    if(map?.isTexture&&!count.has(map)){count.add(map);freed.set(name,0);map.addEventListener('dispose',()=>freed.set(name,freed.get(name)+1))}})
  const slot=options.root.getObjectByName('Yinling playable model')
  watch(slot.children[0],'near');const sheets=count.size;assert(sheets>=8)
  const walk=seconds=>{for(let i=0;i<seconds*60;i++)options.pose(i/60,1/60,0)}
  walk(5);assert.equal(freed.get('near'),0)
  options.detail(false);watch(slot.children[0],'field')
  walk(2);options.detail(true,false);options.detail(false,false);walk(2);assert.equal(freed.get('near'),0,'a wall edge must not drop them')
  walk(2);assert.equal(freed.get('near'),sheets);walk(5);assert.equal(freed.get('near'),sheets,'one release per close-up')
  options.detail(true);assert.equal(options.modelLOD,'near');options.combat(1,{family:'katana'})
  assert.equal(freed.get('near'),2*sheets);assert.equal(freed.get('field'),0)
})
await verify('real mirror-party clones only show the full body in both views',()=>{
  for(const pov of [true,false]){
    hero.firstPerson(pov);const id='runtime-ghost';ghosts.set([id]);ghosts.draw(8,0,{},0,false,pov,{})
    const model=scene.getObjectByName(id).getObjectByName('Yinling playable model')
    let triangles=0,overlays=0
    model.traverseVisible(o=>{if(o.isSkinnedMesh&&o.layers.isEnabled(0)){triangles+=o.geometry.index.count/3;if(o.userData.firstPersonOnly)overlays++}})
    ghosts.clear();assert.deepEqual({triangles,overlays},{triangles:36210,overlays:0})
  }
  hero.firstPerson(false)
})
if(gates.length)throw Error(gates.join('; '))
console.log('PASS: both Yinling rig exports, 17 embedded textures, 36,210/75,652 body triangles, gait and terrain actions, stale LOD request, combat wrists for 8 weapon families and 2 views, mirror, intact reflected body.')
