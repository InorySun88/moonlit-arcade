import {readFileSync as read,writeFileSync as write} from 'node:fs'
import path from 'node:path'
import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {role} from './shape.mjs'
import {file,glb,yinling,performer,deck,bind,pos,V} from './source.mjs'
import assert from 'node:assert/strict'
const dir=path.resolve(process.argv[2]||'.')
const asset=n=>read(path.join(dir,n))
const embed=bytes=>gzipSync(bytes,{level:8}).toString('base64')
const img=n=>'data:image/'+(n.endsWith('.png')?'png':n.endsWith('.webp')?'webp':'jpeg')+';base64,'+read('../'+n).toString('base64')
const art=img(role.art),sheet=role.sheet&&img(role.sheet)
const near=asset(role.name+'.glb'),field=asset(role.name+'-Field.glb')
const local=glb(near),{g,data}=local,{clips:moves,cards}=deck(role.family)
const bones=Object.keys(yinling().b)
let linked
const clips=g.animations.map(a=>{
 const times=data(a.samplers[0].input)
 const clip={name:a.name,...a.extras,times:Array.from(times)}
 // Keep a common fixed frame for the whole whip path in the wide camera.
 const dirs=Array.from({length:72},(_,i)=>[Math.cos(i*Math.PI/36),-Math.sin(i*Math.PI/36)])
 const box=clip.bounds={lo:0,hi:1.9,edges:dirs.map(()=>[-.5,.5])}
 const expand=(p,r=.045)=>{
   box.lo=Math.min(box.lo,p.y-r);box.hi=Math.max(box.hi,p.y+r)
   for(let j=0;j<dirs.length;j++){
     const [x,z]=dirs[j],u=p.x*x+p.z*z,e=box.edges[j]
     e[0]=Math.min(e[0],u-r);e[1]=Math.max(e[1],u+r)
   }
 }
 const b=bind(g.skins[0].joints.map(i=>({name:g.nodes[i].name,parent:g.nodes[local.parents[i]]?.name,head:local.skeleton[g.nodes[i].name].toArray()})))
 const sample=local.motion(a.name)
 for(const t of times){
   sample(t,b)
   b.Origin.updateMatrixWorld(true)
   for(let i=0;i<=160;i+=4)expand(V().setFromMatrixPosition(b['Lash'+i].matrixWorld))
   expand(pos(b.Head),.247);expand(pos(b.LeftFoot),.233);expand(pos(b.RightFoot),.233)
 }
 if(!clip.card)return clip
 // Bake the actual combat driver for the reference viewport. Leave the shipping GLBs unchanged.
 const {c}=moves.find(m=>m.name===a.name),frame=performer(c.family)
 const rows=[]
 for(const t of times){
   const {b,facing,at,g,arc,feet,curve}=frame(c,t)
   for(const p of curve)expand(p)
   if(!linked)linked=bones.filter(n=>b[n])
   const hip=b.pelvis.position.clone().multiplyScalar(.01)
   rows.push(...at.toArray(),...facing.toArray(),...hip.toArray(),...linked.flatMap(n=>b[n].quaternion.toArray()),
    g.weight||0,arc.x||0,arc.reach||0,g.pull||0,g.flight||0,+!!g.raised,+!!g.ultimate,
    Math.min(1,(c.ranged?0:arc.reach||0)+.87*(feet.wind||0)*(c.ranged?.19:1)))
 }
 clip.src=Buffer.from(Float32Array.from(rows).buffer).toString('base64')
 return clip
})
const old=role.original&&read('../'+role.original)
const relaxed=Object.fromEntries(glb(old).g.nodes.filter(n=>n.extras?.relaxed).map(n=>[n.name,n.extras.relaxed]))
const meta={role,relaxed,cards,clips,linked,stats:JSON.parse(asset('budget.json')),hair:g.meshes.filter(m=>m.extras.group.startsWith('02')).flatMap(m=>m.extras.pieces.map(x=>x[0]))}
const assets={near:embed(near),field:embed(field),reference:embed(file('dist/art/yinling/Yinling-Field.glb')),legacy:old&&embed(old)}
const entry=await build({entryPoints:['tools/stage.js'],bundle:true,platform:'browser',target:'es2022',minify:true,format:'iife',write:false,legalComments:'inline'})
let page=read('tools/stage.html','utf8').replaceAll('@@NAME@@',role.cn).replaceAll('@@INK@@',role.ink).replaceAll('@@ACCENT@@',role.accent)
page=page.replace('@@DATA@@',()=>JSON.stringify({art,sheet,meta:embed(Buffer.from(JSON.stringify(meta))),assets})).replace('@@CODE@@',()=>entry.outputFiles[0].text.replaceAll('</script','<\\/script'))
page+='\n<!-- '+file('dist/vendor/three-LICENSE.txt').toString()+' -->\n'
assert(!page.includes('@@DATA@@'))
write(path.join(dir,'viewer.html'),page)
console.log('Offline',role.name,Buffer.byteLength(page),clips.length,'clips')
