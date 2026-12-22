// Offline means file://, including the legacy pose samples and Three licence.
import fs from 'node:fs'
import path from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import * as T from '../../../../../dist/vendor/three.js'
import {animate,fps} from './takes.mjs'

const here=import.meta.dirname,model=path.resolve(here,'..')
const encoded=b=>gzipSync(b,{level:6}).toString('base64')
function oldTakes(){
  // #128 exported only Idle and Feather. Sample its own playable rig for
  // the other three takes, without replacing the original GLB or its skin.
  const json=JSON.parse(gunzipSync(fs.readFileSync(path.join(model,'field.bin'))))
  json.textures=[];json.images=[]
  for(const m of json.materials)delete m.map
  const scene=new T.ObjectLoader().parse(json)
  const joints=[]
  scene.traverse(o=>{
    if(o.isBone||/^(Qixue|GreyArrow|(Upper|Lower)(Tip|String))$/.test(o.name))joints.push({name:o.name})
  })
  const {motion,channels}=animate(scene,joints,true)
  const frames=Object.fromEntries(Object.entries(motion).map(([key,rows])=>{
    const values=new Float32Array(rows.flatMap(r=>[...r.pose.flat(),...r.shapes]))
    return [key,encoded(Buffer.from(values.buffer))]
  }))
  return {frames,joints:joints.map(j=>j.name),channels,fps}
}

// Native 1024 × 1536 drawings. The two marks are crown and sole in pixels.
// Both the viewer and the proof sheets use the same untouched aspect ratio.
export const drawings=[
  ['mifuyu-front','持弓确认稿',35,1500,488],
  ['studies/v01-front','V01 正面',18,1494,512],
  ['studies/v02-profile','V02 本人右侧',22,1495,500],
  ['studies/v03-back','V03 背面',16,1488,512]
]
export async function pages(dir){
  // The shared leg solver normally imports the castle's Three. Use the
  // viewer's own Three for its vectors, with just one runtime per page.
  const bundle=(await build({entryPoints:[path.join(here,'review.js')],bundle:true,write:false,minify:true,
    plugins:[{name:'shared-three',setup(b){
      b.onResolve({filter:/vendor\/three[.]js$/},()=>({path:fileURLToPath(import.meta.resolve('three'))}))
    }}],supported:{'template-literal':false},legalComments:'none'})).outputFiles[0].text
  const license=fs.readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')
  const html=fs.readFileSync(path.join(here,'review.html'),'utf8')
    .replace('/* LICENSE */',()=>'/*'+license+'*/')
    .replace('/* PLAYER */',()=>bundle.replaceAll('</script','<\\/script'))
  const budget=JSON.parse(fs.readFileSync(path.join(dir,'budget.json')))
  const field=encoded(fs.readFileSync(path.join(dir,budget.field.file)))
  for(const solo of [true,false]){
    const data={budget,field}
    if(!solo){
      data.drawings=[]
      for(const [file,name,head,sole,center] of drawings){
        const src=await sharp(path.join(model,'..',file+'.png')).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()
        data.drawings.push({name,head,sole,center,src:'data:image/jpeg;base64,'+src.toString('base64')})
      }
      data.portrait=encoded(fs.readFileSync(path.join(dir,budget.portrait.file)))
      data.original=encoded(fs.readFileSync(path.join(model,budget.original.file)))
      data.legacy=oldTakes()
    }
    fs.writeFileSync(path.join(dir,solo?'field.html':'compare.html'),
      html.replace('PAGE_TITLE',solo?'战斗版走跑':'新旧动作对照')
        .replace('PAGE_MODE',solo?'solo':'pair')
        .replace('PAYLOAD',()=>JSON.stringify(data)))
  }
}
