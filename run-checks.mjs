// 并行运行 package.json 里 test 列出的检查：node run-checks.mjs [--only|--skip 名称...]
import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {availableParallelism} from 'node:os'

const [mode,...names]=process.argv.slice(2)
if(mode&&(!['--only','--skip'].includes(mode)||mode==='--only'&&!names.length))throw Error('用法：node run-checks.mjs [--only|--skip 名称...]')
const all=JSON.parse(readFileSync('package.json','utf8')).scripts.test.split(' && ').map(step=>{
  const match=step.match(/^node (?:(--expose-gc) )?((?:design\/[\w/-]+\/)?check[\w-]*\.mjs)$/)
  if(!match)throw Error('test 里有无法识别的步骤：'+step)
  const [,flag,check]=match
  return {check,args:flag?[flag,check]:[check]}
})
for(const name of names)if(!all.some(({check})=>check===name))throw Error('test 里没有 '+name)
const queue=all.filter(({check})=>!mode||names.includes(check)===(mode==='--only'))
const failed=[],total=queue.length

const run=({check,args})=>new Promise(done=>{
  const start=Date.now(),child=spawn(process.execPath,args,{stdio:['ignore','pipe','pipe']})
  let output=''
  child.stdout.setEncoding('utf8').on('data',text=>output+=text)
  child.stderr.setEncoding('utf8').on('data',text=>output+=text)
  child.on('error',error=>output+=error.stack)
  child.on('close',(code,signal)=>{
    if(code!==0)failed.push(check)
    console.log((code===0?'通过':'失败')+' '+check+' '+((Date.now()-start)/1000).toFixed(1)+' 秒'+(signal?' '+signal:''))
    if(code!==0)console.log(output)
    done()
  })
})
await Promise.all(Array.from({length:availableParallelism()},async()=>{
  while(queue.length)await run(queue.shift())
}))
console.log(total-failed.length+' / '+total+' 项通过'+(failed.length?'，失败：'+failed.join('、'):''))
process.exitCode=failed.length?1:0
