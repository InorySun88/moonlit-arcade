import {readFileSync as read,writeFileSync as write} from 'node:fs'
import path from 'node:path'
import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {role} from './shape.mjs'
import {file,glb,yinling,performer,deck} from './source.mjs'
import assert from 'node:assert/strict'
const dir=path.resolve(process.argv[2]||'.')
const asset=n=>read(path.join(dir,n))
const embed=bytes=>gzipSync(bytes,{level:8}).toString('base64')
const img=n=>'data:image/'+(n.endsWith('.png')?'png':n.endsWith('.webp')?'webp':'jpeg')+';base64,'+read('../'+n).toString('base64')
const art=img(role.art),sheet=role.sheet&&img(role.sheet)
const near=asset(role.name+'.glb'),field=asset(role.name+'-Field.glb')
const {g,data}=glb(near),moves=deck(role.family).clips
const bones=Object.keys(yinling().b)
let linked
const clips=g.animations.map(a=>{
 const times=data(a.samplers[0].input)
 const clip={name:a.name,...a.extras,times:Array.from(times)}
 if(!clip.card)return clip
 // Bake the actual combat driver for the reference viewport. Leave the shipping GLBs unchanged.
 const {c}=moves.find(m=>m.name===a.name),frame=performer(c.family)
 const rows=[]
 for(const t of times){
   const {b,facing,at,g,arc,feet}=frame(c,t)
   if(!linked)linked=bones.filter(n=>b[n])
   const hip=b.pelvis.position.clone().multiplyScalar(.01)
   rows.push(...at.toArray(),...facing.toArray(),...hip.toArray(),...linked.flatMap(n=>b[n].quaternion.toArray()),
    g.weight||0,arc.x||0,arc.reach||0,g.pull||0,g.flight||0,+!!g.raised,+!!g.ultimate,
    Math.min(1,(c.ranged?0:arc.reach||0)+.87*(feet.wind||0)*(c.ranged?.19:1)))
 }
 clip.src=Buffer.from(Float32Array.from(rows).buffer).toString('base64')
 return clip
})
clips[0].support=deck(role.family).cards.filter(r=>!r.moves.length)
const old=role.original&&read('../'+role.original)
const meta={role,clips,linked,stats:JSON.parse(asset('budget.json')),hair:g.meshes.filter(m=>m.extras.group.startsWith('02')).flatMap(m=>m.extras.pieces.map(x=>x[0]))}
const assets={near:embed(near),field:embed(field),reference:embed(file('dist/art/yinling/Yinling-Field.glb')),legacy:old&&embed(old)}
const entry=await build({entryPoints:['tools/stage.js'],bundle:true,platform:'browser',target:'es2022',minify:true,format:'iife',write:false,legalComments:'inline'})
let page=read('tools/stage.html','utf8').replaceAll('@@NAME@@',role.cn).replaceAll('@@INK@@',role.ink).replaceAll('@@ACCENT@@',role.accent)
page=page.replace('@@DATA@@',()=>JSON.stringify({art,sheet,meta:embed(Buffer.from(JSON.stringify(meta))),assets})).replace('@@CODE@@',()=>entry.outputFiles[0].text.replaceAll('</script','<\\/script'))
page+='\n<!-- '+file('dist/vendor/three-LICENSE.txt').toString()+' -->\n'
assert(!page.includes('@@DATA@@'))
write(path.join(dir,'viewer.html'),page)
console.log('Offline',role.name,Buffer.byteLength(page),clips.length,'clips')
