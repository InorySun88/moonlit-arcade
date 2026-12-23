import {readFileSync as read,writeFileSync as write} from 'node:fs'
import path from 'node:path'
import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {role} from './role.mjs'
import {library} from './takes.mjs'
import {skeleton} from './rig.mjs'
import sharp from 'sharp'
import {file,glb,digest} from './source.mjs'
import assert from 'node:assert/strict'
const dir=path.resolve(process.argv[2]||'.')
const asset=n=>read(path.join(dir,n))
const embed=bytes=>gzipSync(bytes,{level:8}).toString('base64')
const img=n=>'data:image/'+(n.endsWith('.png')?'png':n.endsWith('.webp')?'webp':'jpeg')+';base64,'+read('../'+n).toString('base64')
const [left,top,width,height]=role.crop
const art='data:image/jpeg;base64,'+(await sharp('../'+role.art).extract({left,top,width,height}).jpeg({quality:97}).toBuffer()).toString('base64')
const sheet=img(role.sheet||role.art)
const near=asset(role.name+'.glb'),field=asset(role.name+'-Field.glb'),stats=JSON.parse(asset('budget.json'))
assert(stats.portrait.sha256===digest(near)&&stats.field.sha256===digest(field))
const {g,data}=glb(near),raw=library(),{dictionary,actor}=skeleton()
const packed=rows=>Buffer.concat(rows.map(r=>Buffer.from(r.buffer,r.byteOffset,r.byteLength))).toString('base64')
const linked=raw.find(d=>d.linked)?.links||[]
const clips=g.animations.map(a=>{
 const d=raw.find(c=>c.name===a.name),times=data(a.samplers[0].input)
 assert(d&&times.length===d.clock.length+a.extras.supportKeys&&d.clock.every(t=>times.some(v=>Math.abs(t-v)<1e-5)))
 const label=({soul:'化身',enemy:'本尊',contract:'契约',summon:'召唤',kata:'移植',native:'原生',study:'展示',gait:'银绫'})[d.form]
 const c={name:d.name,...a.extras,times:d.clock,label}
 if(d.form!=='kata'){
   c.old=packed(d.frames)
   if(d.linked){assert.deepEqual(d.links,linked);c.src=packed(d.silver)}
 }
 return c
})
const meta={role,clips,stats,linked,joints:actor.joints.map(o=>dictionary.get(o))}
const old=Object.fromEntries(actor.maps.map(k=>[k,'data:image/webp;base64,'+file('dist/textures/'+k+'.webp').toString('base64')]))
const assets={near:embed(near),field:embed(field),reference:embed(file('dist/art/yinling/Yinling-Field.glb')),legacy:old}
const entry=await build({entryPoints:['tools/stage.js'],bundle:true,platform:'browser',target:'es2022',minify:true,format:'iife',write:false,legalComments:'inline'})
let page=read('tools/stage.html','utf8').replaceAll('@@NAME@@',role.cn).replaceAll('@@INK@@',role.ink).replaceAll('@@ACCENT@@',role.accent)
page=page.replace('@@DATA@@',()=>JSON.stringify({art,sheet,meta:embed(Buffer.from(JSON.stringify(meta))),assets})).replace('@@CODE@@',()=>entry.outputFiles[0].text.replaceAll('</script','<\\/script'))
page+='\n<!-- '+file('dist/vendor/three-LICENSE.txt').toString()+' -->\n'
assert(!page.includes('@@DATA@@'))
write(path.join(dir,'viewer.html'),page)
console.log('Offline',role.name,Buffer.byteLength(page),clips.length,'clips')
