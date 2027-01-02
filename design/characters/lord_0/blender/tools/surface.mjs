// Sample the real game shaders once in an offline WebGL context. The viewer uses the same original.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync,writeFileSync as write,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {original} from './model.js'
const d=resolve(process.argv[2]||'.qa/surfaces')
mkdirSync(d,{recursive:true})
const live=original(),files={}
for(const k of live.maps)files[k]='data:image/webp;base64,'+readFileSync('../../../../dist/textures/'+k+'.webp','base64')
const js=(await build({entryPoints:['tools/bake.js'],bundle:true,write:false,minify:true,format:'iife'})).outputFiles[0].text
const args=process.platform==='darwin'&&!process.env.SOFTWARE_GL?['--use-angle=metal','--enable-gpu']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
const browser=await chromium.launch({headless:true,args})
try{
 const p=await browser.newPage({offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,1280));errors.push(m.text())}})
 await p.exposeFunction('storeBake',(name,data)=>{assert(/^[a-zA-Z0-9_-]+\.png$/.test(name));write(join(d,name),Buffer.from(data.split(',')[1],'base64'))})
 await p.addScriptTag({content:js})
 const result=await p.evaluate(f=>window.bake(f),files)
 assert.deepEqual(errors,[])
 write(join(d,'maps.json'),JSON.stringify(result))
 console.log('Original',live.joints.length,'groups',live.meshes.length,'parts',live.materials.length,'materials',live.maps,'baked',Object.values(result))
}finally{await browser.close()}
