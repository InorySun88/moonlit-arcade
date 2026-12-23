import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const tools=import.meta.dirname,dir=path.resolve(process.argv[2])
const read=f=>fs.readFileSync(path.join(dir,f))
const license=fs.readFileSync(path.join(tools,'../node_modules/three/LICENSE'),'utf8')
const template=fs.readFileSync(path.join(tools,'review.html'),'utf8').replace('<script>','<!-- '+license+' -->\n<script>')
const {outputFiles}=await build({entryPoints:[path.join(tools,'viewer.mjs')],bundle:true,minify:true,
    target:'es2022',legalComments:'inline',write:false})
const budget=JSON.parse(read('budget.json'))
const image=await sharp(path.join(tools,'../../front.png')).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toBuffer()
for(const field of [false,true]){
 const data={budget,field,models:{}}
 if(!field)data.reference=image.toString('base64')
 for(const tier of field?['field']:['portrait','field']){
  data.models[tier]=read(budget[tier].file).toString('base64')
 }
 const html=template.replaceAll('{{title}}',field?'步态预览':'造型对照')
    .replace('{{mode}}',field?'field':'design').replace('{{edition}}',field?'MOTION':'DESIGN')
    .replace('{{data}}',()=>JSON.stringify(data)).replace('{{script}}',()=>outputFiles[0].text)
 fs.writeFileSync(path.join(dir,field?'field.html':'viewer.html'),html)
}
console.log('PACKED offline design and gait pages')
