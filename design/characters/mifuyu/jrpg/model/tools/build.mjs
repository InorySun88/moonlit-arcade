// #153's headless workflow. New output directory and private Blender preferences per build.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const here=path.resolve(import.meta.dirname,'..')
const [mode='--export',folder,views='']=process.argv.slice(2)
const dir=path.resolve(folder||path.join(here,'.qa','export-'+Date.now()))
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'archer-'))
const env={...process.env,TMPDIR:temp,PYTHONDONTWRITEBYTECODE:'1'}
for(const part of ['CONFIG','SCRIPTS','EXTENSIONS']){
  const loc=path.join(temp,part)
  fs.mkdirSync(loc)
  env['BLENDER_USER_'+part]=loc
}
const run=(app,args)=>execFileSync(app,args,{env,cwd:here,stdio:'inherit'})
const blender=(...args)=>run(env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender'),
  ['--background','--factory-startup','--disable-autoexec','-t','4','--python-exit-code','1',...args])
try{
  assert(['--draft','--look','--author','--export','--plates','--sample','--inspect','--motion','--head'].includes(mode))
  if(['--look','--sample','--inspect','--motion','--head'].includes(mode))assert(fs.statSync(path.join(dir,'Archer.blend')).isFile())
  else{
    fs.mkdirSync(path.dirname(dir),{recursive:true})
    fs.mkdirSync(dir)
  }
  if(['--draft','--author'].includes(mode)){
    const {yinling}=await import('./gait.mjs')
    env.ARCHER_GAIT=path.join(temp,'yinling.json')
    fs.writeFileSync(env.ARCHER_GAIT,JSON.stringify(await yinling()))
    blender('--python','tools/master.py','--',dir,mode==='--draft'?views:'')
  }
  const main=path.join(['--export','--plates'].includes(mode)?here:dir,'Archer.blend')
  if(mode==='--plates'){
    // Shot fields: name, yaw, x, y, depth, vertical span, resolution, frame, samples.
    blender(main,'--python','tools/check.py','--',dir)
    blender(path.join(here,'Head.blend'),'--python','tools/look.py','--',dir,[
      'bald,0,490,193,12,370,651,696,1,5',
      'ear,90,490,191,0,370,651,696,1,5',
      'neck,-90,490,191,0,370,651,696,1,5',
      'neckback,180,490,191,0,370,651,696,1,5'
    ].join(' '))
    blender(main,'--python','tools/look.py','--',dir,[
      'front,0,490,765,0,1600,1200,1800,1,10',
      'three,-32,490,765,0,1600,1072,1600,1,8',
      'rside,-90,490,765,0,1600,752,1272,1,7',
      'lside,90,490,765,0,1600,752,1272,1,7',
      'back,180,490,765,0,1600,848,1272,1,7',
      'face,0,458,175,18,371,1012,944,1,10',
      'smile,20,462,175,18,371,902,856,86,8',
      'torso,32,503,350,38,705,832,940,1,9',
      'grip,0,811,593,126,252,680,666,1,8',
      'pick,-16,440,435,60,815,788,991,345,5',
      'nocking,0,481,357,63,766,763,933,392,5',
      'draw,0,571,596,14,1892,1024,1416,431,7',
      'ready,33,587,280,20,712,977,793,431,7',
      'return,-33,450,380,0,796,792,901,527,5',
      'stride,-52,490,753,0,1778,950,1080,150,6',
      'sprint,-58,482,747,-35,1788,1296,1096,183,6',
      'sfront,0,211.5,738,42,908,576,1236,1,9',
      'sthree,-32,222,719,43,910,618,1158,1,8',
      'sside,-83,249,697,0,900,644,1150,1,7',
      'pickup,-16,177,711,123,1030,830,982,345,7',
      'drawn,0,220,397,135,905,860,960,431,7',
      'greet,0,490,717,0,1721,805,1165,256,5'
    ].join(' '))
    run(process.execPath,['tools/plates.mjs',dir])
  }
  if(mode==='--motion')blender(main,'--python','tools/contacts.py','--',dir)
  if(mode==='--head')blender(path.join(dir,'Head.blend'),'--python','tools/look.py','--',dir,views)
  if(mode==='--look')blender(main,'--python','tools/look.py','--',dir,views)
  if(mode==='--inspect')blender(main,'--python','tools/check.py','--',dir)
  if(['--export','--author','--sample'].includes(mode)){
    blender(main,'--python','tools/contacts.py','--',dir)
    blender(main,'--python','tools/sample.py','--',temp)
    const {pack}=await import('./pack.mjs')
    await pack(temp,dir)
    run(process.execPath,['tools/pages.mjs',dir])
    run(process.execPath,['tools/verify.mjs',dir,temp])
    blender('--python','tools/sleeve.py','--',dir,temp)
  }
  console.log('OUTPUT',dir)
}finally{fs.rmSync(temp,{recursive:true,force:true})}
