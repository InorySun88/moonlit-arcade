import {context} from 'esbuild'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import path from 'node:path'
import assert from 'node:assert/strict'

process.chdir(path.resolve(import.meta.dirname,'..'))
const host='127.0.0.1',server=await context({})
try{
  const {port}=await server.serve({host,port:0,servedir:'../../../..'})
  const env={...process.env,MIFUYU_ORIGIN:'http://'+host+':'+port}
  for(const version of ['studio','legacy'])for(const device of ['desktop','phone']){
    if(process.argv.length>2&&!process.argv.includes(version+'-'+device))continue
    console.log(version,device)
    const player=spawn(process.execPath,['playtest.mjs',version,device,'all'],{stdio:'inherit',env,timeout:600_000})
    const [status]=await once(player,'exit')
    assert.equal(status,0)
  }
}finally{await server.dispose()}
