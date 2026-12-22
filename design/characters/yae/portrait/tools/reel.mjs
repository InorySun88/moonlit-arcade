import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
// Each entry is a shot in master-frame units with its camera and playback rate.
const shots=[
 ['Idle','倚锤',150,-9,2,0,1.552,.426,.051],
 ['TwoKnocks','两叩一顿',300,0,1,0,.864,1.92,.135],
 ['TwoKnocks','指尖回看',64,-15,11,-.318,1.206,.314,.297,.5],
 ['Lift','双手提锤',120,-27,6,-.075,.865,1.998,.165],
 ['Walk','持锤走',112,-62,2,-.063,.859,1.922,.033],
 ['Run','持锤跑',120,-69,2,-.083,.863,1.922,.034],
 ['Carry','持锤待机',105,-12,4,-.105,.869,1.957,.117],
 ['Crush','重砸',90,49,7,-.104,1.241,2.79,.308],
 ['Sweep','横扫',90,-49,17,.047,.881,2.421,.646],
 ['Rise','挑锤',90,-60,5,.117,1.219,2.767,.59],
 ['Recover','收势',132,-32,5,-.068,.866,2.032,.171],
 ['Walk Free','徒手走',112,-65,3,0,.866,1.956,0],
 ['Run Free','徒手跑',120,61,2,.018,.859,1.939,-.056],
 ['Quiet','静立 · 环绕',300,0,1,0,.868,1.916,0],
]

export async function record(page,tier,budget,out){
 const file=budget[tier].file.replace('.glb','.mp4'),tag=tier.toUpperCase()
 const tmp=fs.mkdtempDisposableSync(path.join(out,'stills-'))
 let frame=0
 try{
  for(const [id,caption,length,y,t,x,c,s,z,speed=1] of shots){
   const [,a,b]=budget.master.takes.find(([name])=>name===id)
   const n=Math.round(length/2/speed)
   console.log(tag,id,frame)
   for(let k=0;k<n;k++){
    const p=k/n,fr=Math.round(length*p)%(b-a),absolute=fr+a
    const yaw=y+(id==='Quiet'?360:id==='Idle'?15:0)*(3-2*p)*p*p
    const src=await page.evaluate(args=>window.studio(...args),[tier,id,fr,960,960,yaw,c,s,t,x,z])
    assert(src.startsWith('data:image/png;base64,'))
    const bytes=Buffer.from(src.slice(22),'base64')
    const bar=Buffer.from(`<svg width="960" height="96" xmlns="http://www.w3.org/2000/svg">
      <path fill="#fbf7f3" d="M0 0H960V96H0Z"/>
      <path stroke="#dcc9b1" stroke-width="4" d="M0 2H960"/><path stroke="#a16e32" stroke-width="4" d="M0 2H${960*p}"/>
      <text x="37" y="62" fill="#3f2636" font-size="37" font-family="Songti SC,STSong,STHeiti" letter-spacing="7">八重</text>
      <path stroke="#be9261" d="M149 32V71"/>
      <text x="185" y="61" fill="#763339" font-family="Songti SC, STSong, STHeiti" font-size="30" letter-spacing="3">${caption}</text>
      <text x="793" y="58" text-anchor="end" fill="#734f5c" font-family="Georgia" font-size="17" letter-spacing="2">${tag}  /  ${id.toUpperCase()}</text>
      <path stroke="#be9261" d="M820 37V62"/>
      <text x="921" y="59" text-anchor="end" fill="#95433d" font-family="Menlo" font-size="21">F${String(absolute).padStart(4,'0')}</text>
      </svg>`)
    const dest=path.join(tmp.path,String(frame++).padStart(4,'0')+'.png')
    await sharp(bytes).extend({bottom:96,background:'#fbf7f3'}).composite([{input:bar,gravity:'south'}]).png({compressionLevel:1}).toFile(dest)
   }
  }
  assert.equal(frame,985)
  const movie=path.join(out,file)
  execFileSync('ffmpeg',['-hide_banner','-v','error','-nostdin','-n','-framerate','30','-i',path.join(tmp.path,'%04d.png'),
   '-c:v','libx264','-threads','5','-crf','16','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
   '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-an',movie],{stdio:'inherit'})
  const frames=execFileSync('ffprobe',['-v','error','-select_streams','v','-count_frames','-show_entries','stream=nb_read_frames','-of','csv=p=0',movie])
  assert.equal(Number(frames),frame)
 }finally{tmp.remove()}
}
