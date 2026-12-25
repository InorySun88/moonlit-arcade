// Re-export accepts edits in the .blend. Regenerating the procedural draft is a separate operation.
import {execFileSync} from 'node:child_process'
import {mkdtempDisposableSync,copyFileSync,existsSync,mkdirSync,constants} from 'node:fs'
import {dirname,resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {role} from './shape.mjs'
const here=dirname(fileURLToPath(import.meta.url)),cwd=dirname(here)
const blend=resolve(process.argv[2]||join(cwd,role.name+'.blend'))
const dest=resolve(process.argv[3]||join(cwd,'.qa','export-'+Date.now()))
assert(blend.endsWith('.blend')&&existsSync(blend)&&!existsSync(dest),'Use an existing role master and a new output directory')
mkdirSync(join(cwd,'.qa'),{recursive:true})
const temp=mkdtempDisposableSync(join(cwd,'.qa','native-'))
const env={stdio:'inherit',cwd}
try{
 const inspect=process.env.BLENDER_INSPECTOR?['--python',process.env.BLENDER_INSPECTOR]:[]
 execFileSync(process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender'),
  ['--background','--factory-startup','--disable-autoexec','--threads','4',blend,'--python-exit-code','1',...inspect,'--python',join(here,'read.py'),'--',temp.path],env)
 execFileSync(process.execPath,[join(here,'pack.mjs'),temp.path,temp.path],env)
 mkdirSync(dest,{recursive:true})
 for(const name of [role.name+'.glb',role.name+'-Field.glb','budget.json'])copyFileSync(join(temp.path,name),join(dest,name),constants.COPYFILE_EXCL)
 console.log('Validated',dest)
}finally{temp.remove()}
