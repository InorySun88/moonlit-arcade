// Bundle local models and approved paintings. Nothing is requested when the file opens.
import fs from 'node:fs'
import path from 'node:path'
import {gzipSync} from 'node:zlib'
import {buildSync} from 'esbuild'
import sharp from 'sharp'
if(!process.argv[2])throw Error('Pass a fresh build directory or use npm run build')
const main=path.resolve(import.meta.dirname,'..'),out=path.resolve(process.argv[2])
const budget=JSON.parse(fs.readFileSync(path.join(out,'budget.json')))
if(!budget.web)throw Error('Expected a three-tier build')
const shell=fs.readFileSync(path.join(main,'tools/viewer.html'),'utf8')
const app=buildSync({entryPoints:[path.join(main,'tools/stage.js')],bundle:true,minify:true,write:false,
 target:'es2022',legalComments:'inline'}).outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
const license=fs.readFileSync(path.join(main,'node_modules/three/LICENSE'),'utf8')
const data={}
for(const [key,file] of Object.entries({portrait:path.join(out,'Fujino.glb'),field:path.join(out,'Fujino-Field.glb'),web:path.join(out,'Fujino-Web.glb'),original:path.join(main,'../model/Fujino.glb')})){
 const bytes=fs.readFileSync(file)
 if(key==='original'){
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  budget.original={triangles:gltf.meshes.flatMap(m=>m.primitives).reduce((t,p)=>t+gltf.accessors[p.indices].count/3,0),bones:gltf.skins[0].joints.length}
 }
 data[key]=gzipSync(bytes,{level:4}).toString('base64')
}
for(const [key,file] of Object.entries({art:'fujino-front',calm:'studies/e01-calm',front:'studies/v01-front',side:'studies/v02-profile',back:'studies/v03-back'})){
 const buf=await sharp(path.resolve(main,'..',file+'.png')).resize({height:1650,withoutEnlargement:true}).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toBuffer()
 data['ref-'+key]=buf.toString('base64')
}
for(const page of ['viewer','field','web']){
 const keys=Object.keys(data).filter(k=>page==='viewer'||k===page||k.startsWith('ref-'))
 const assets=keys.map(id=>'<script type="application/octet-stream" id="'+id+'">'+data[id]+'</script>').join('\n')
 const html=shell.replace('<!--assets-->',()=>assets).replace('__BUDGET__',()=>JSON.stringify(budget))
  .replace('__APP__',()=>app).replace('</html>',()=>'<!--\n'+license+'-->\n</html>')
 fs.writeFileSync(path.join(out,page+'.html'),html)
 console.log(page,Buffer.byteLength(html),'bytes')
}
