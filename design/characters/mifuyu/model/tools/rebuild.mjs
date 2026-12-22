// #153's offline Blender pipeline. The default source is the saved project.
// --author instead rebuilds both .blends from Mifuyu's original design patches.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {pack} from './pack.mjs'
import {pages} from './pages.mjs'

const root=path.resolve(import.meta.dirname,'..')
const args=process.argv.slice(2),author=args[0]==='--author'
if(author)args.shift()
assert(args.length<=1&&!args[0]?.startsWith('-'),'Usage: node tools/rebuild.mjs [--author] [new-output-directory]')
const dest=path.resolve(args[0]||path.join(root,'.qa','studio-'+Date.now()))
fs.mkdirSync(path.dirname(dest),{recursive:true})
fs.mkdirSync(dest) // Deliberately refuse to replace an edited project or an earlier export.
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'mifuyu-'))
const env={...process.env,TMPDIR:tmp}
for(const k of ['CONFIG','SCRIPTS','EXTENSIONS']){
  const dir=path.join(tmp,k)
  fs.mkdirSync(dir)
  env['BLENDER_USER_'+k]=dir
}
const run=(file,args)=>execFileSync(file,args,{cwd:root,env,stdio:['ignore','inherit','inherit']})
const blender=(...args)=>run(env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender'),
  ['--background','--factory-startup','--disable-autoexec','-t','4','--python-exit-code','1',...args])
try{
  const source=author?path.join(tmp,'source'):root
  if(author){
    run(process.execPath,['tools/author.mjs',source])
    blender('--python','tools/master.py','--',source)
  }
  const master=path.join(source,'Mifuyu.blend'),study=path.join(source,'Head.blend')
  assert(fs.statSync(master).isFile()&&fs.statSync(study).isFile())
  blender(study,'--python','tools/head.py')
  const stage=path.join(tmp,'stage')
  fs.mkdirSync(stage)
  blender(master,'--python','tools/sample.py','--',stage)
  await pack(stage,dest)
  await pages(dest)
  run(process.execPath,['tools/check.mjs',dest,'--record'])
  if(author)for(const file of [master,study])fs.copyFileSync(file,path.join(dest,path.basename(file)),fs.constants.COPYFILE_EXCL)
  console.log('Validated',dest)
}finally{
  fs.rmSync(tmp,{recursive:true,force:true})
}
