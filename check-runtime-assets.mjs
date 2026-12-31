// PR policy via Git tree metadata. Only final, registered game model outputs
// needed by the model check are fetched by Git blob ID; no source/media downloads.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {characterAssets,modelFile,packedLite,shippedFiles} from './dist/character-assets.js'
import {makotoReleaseManifest,makotoRuntimePin,makotoRuntimePins,assertMakotoReleaseLayout,assertMakotoReleaseBytes} from './makoto-runtime-release.mjs'

const MiB=1024**2,shaPattern=/^[0-9a-f]{40}$/
const modelSource=/\.(?:blend(?:\d+|~)?(?:\.gz)?|blend[.]bak|fbx|obj|gltf|usd[acz]?|abc|dae|ma|mb|max|c4d|ztl|zpr|sculta|psd|psb|kra|xcf|spp)$/i
const backup=/(?:\.(?:bak|backup|orig|old|tmp|zip|7z|rar|tar|tgz)|\.tar\.gz|~)$/i
const raster=/\.(?:png|jpe?g|webp|gif|bmp|tiff?|exr|hdr|tga|avif)$/i
const video=/\.(?:mp4|mov|avi|mkv|webm|m4v|wmv)$/i
const audio=/\.(?:mp3|m4a|wav|ogg|flac|aac|aiff|mid|midi|opus)$/i
const reviewPath=/(?:^|\/)(?:review|reviews|review-media|renders?|screenshots?|boards?|plates?|previews?)(?:\/|$)/i
const workingPath=/(?:^|\/)(?:backup|backups|cache|\.qa|intermediate|intermediates)(?:\/|$)/i
const modelPath=/\.glb(?:\.gz(?:\.\d+)?)?$/i
const htmlPath=/\.html?$/i,htmlLimit=512*1024
// Explicit review-only directories stay non-runtime even inside dist/.
const nonRuntimeHtml=path=>htmlPath.test(path)&&(!/^dist\//i.test(path)||reviewPath.test(path))
// A literal embedded image URL (HTML/CSS/JS), not a remote/relative link or a
// mention of the data:image syntax. Never parse/execute the page or fetch a URL.
const embeddedImage=/(?:["'`(,]\s*|\s(?:src(?:set)?|href|poster|data|background|content)\s*=\s*)data:image\/[a-z0-9][\w.+-]*(?:;[\w.%+=-]+)*,(?:[ \t\r\n\f]|\\(?:\r\n?|\n|\f))*(?:[a-z0-9+/%_~-]|<svg\b)/i
const offlinePath=/(?:^|[-_\/])(?:offline|embedded)(?:[-_\.]|$)/i
// Derive the actual packaging contract, rather than allow arbitrary look-alike
// source/output names. Node in CI supports DecompressionStream; otherwise
// shippedFiles would omit compressed lite output, so fail closed.
if(typeof DecompressionStream==='undefined')throw Error('Runtime asset policy requires the current Node packaging environment')
const pairs=[],modelPaths=new Map()
function addPair(pair){
  pairs.push(pair)
  for(const path of [pair.source,...pair.outputs,...(pair.raw?[pair.raw]:[])].filter(Boolean)){
    if(modelPaths.has(path))throw Error('Duplicate registered model path '+path)
    modelPaths.set(path,pair)
  }
}
for(const id of Object.keys(characterAssets))for(const tier of ['lite','full']){
  const file=modelFile(id,tier),dir='dist/art/cast/'
  if(!/^[a-z0-9_]+$/.test(id)||!/^[A-Za-z][A-Za-z0-9_-]*\.glb$/.test(file))throw Error('Invalid registered model name: '+id+'/'+file)
  const names=shippedFiles(id,tier)
  if(!(names.length===1&&names[0]===file||names.length===2&&names[0]===file+'.gz.1'&&names[1]===file+'.gz.2'))throw Error('Unexpected shipped model layout '+id+'/'+tier)
  const packed=names.length===2
  if(tier==='lite'&&packed!==packedLite.includes(id))throw Error('Inconsistent lite packaging '+id)
  const pin=makotoRuntimePin(id,tier)
  if(pin){
    // A serving-only release does NOT register a design alias. The historical
    // path will fail the unchanged noncanonical-model guard if reintroduced.
    assertMakotoReleaseLayout(pin,file,names)
    addPair({source:null,outputs:names.map(n=>dir+n),raw:null,packed:false,pin})
  }else addPair({source:'design/characters/'+id+'/'+(id==='yae'?'portrait':'blender')+'/'+file,outputs:names.map(n=>dir+n),raw:packed&&tier==='lite'?dir+file:null,packed})
}
// Pin both stage exports used by the special move,
// without registering design copies or adding them as playable characters.
for(const [file,sha,size] of [
  ['ThornGallery.glb','34ba929d9155d95bed29ffa577ccb3275be8ece7',818576],
  ['ThornSentinel.glb','f88749878a9f8f0cd329d9d1113868d4cd9fcc38',1053340]
])addPair({outputs:['dist/art/cast/'+file],prop:{type:'blob',mode:'100644',sha,size}})
// Yinling's field packager uses its shipped raw GLB instead of reading the
// optional historic design copy. If that copy remains, it must match.
const yd='dist/art/yinling/',ys='design/characters/yinling/model/'
addPair({source:ys+'Yinling-Field.glb',outputs:[yd+'Yinling-Field.glb.gz.1'],raw:yd+'Yinling-Field.glb',packed:true,optionalSource:true})
addPair({source:ys+'Yinling.glb',outputs:[yd+'Yinling.glb'],raw:null,packed:false,optionalSource:true})
const same=(a,b)=>!!a&&!!b&&a.sha===b.sha&&a.mode===b.mode&&a.type===b.type

function validSha(value,label){
  if(typeof value!=='string'||!shaPattern.test(value))throw Error(label+' has no exact Git SHA')
  return value
}
function normalPath(value){
  if(typeof value!=='string'||!value||value.includes('\0')||value.includes('\ufffd')||value.split('/').some(part=>!part||part==='.'||part==='..'))throw Error('Invalid Git tree path')
  return value
}
function makeManifest(rows){
  const result=new Map()
  for(const row of rows){
    if(row.type==='tree')continue
    const path=normalPath(row.path)
    validSha(row.sha,'tree entry '+JSON.stringify(path))
    if(result.has(path))throw Error('Duplicate Git tree path '+JSON.stringify(path))
    if(!['blob','commit'].includes(row.type)||typeof row.mode!=='string')throw Error('Unexpected Git tree entry '+JSON.stringify(path))
    result.set(path,row)
  }
  return result
}

// In history, pair approved paths using only metadata. For the final tree,
// additionally read registered shipped outputs to verify each Git blob and
// reconstruct the lossless compressed export. Do not fetch source files.
const regular=entry=>entry?.type==='blob'&&['100644','100755'].includes(entry.mode)
const missingSize=(entry,sizeOf)=>entry.size??(sizeOf?sizeOf(entry.sha):null)
const hashBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
function htmlReason(entry,bytes){
  if(!Buffer.isBuffer(bytes)||bytes.length!==entry.size||bytes.length>htmlLimit||hashBlob(bytes)!==entry.sha)throw Error('HTML bytes differ from pinned Git blob: '+entry.path)
  const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8'
  return embeddedImage.test(new TextDecoder(encoding).decode(bytes))?'non-runtime HTML contains embedded image data; keep the offline page local':null
}
// Return a diagnostic or a byte check. History needs only the metadata result;
// the final tree uses the same byte check for local Git and for GitHub.
function modelCheck(pair,next,prior,sizeOf){
  const source=pair.prop??next.get(pair.source),plain=pair.raw||(!pair.packed?pair.outputs[0]:null)
  if(pair.pin){
    if(!regular(next.get(makotoReleaseManifest)))return 'approved runtime release is missing its independent hash manifest'
    if(next.has(pair.pin.sourcePath))return 'approved runtime release must not carry a duplicate design GLB'
  }
  const reference=pair.pin?{sha:pair.pin.gitBlob,mode:'100644',type:'blob',size:pair.pin.bytes}:source||(!source&&pair.optionalSource?next.get(plain):null)
  if(!regular(reference))return 'registered model export is missing its approved source or raw runtime GLB'
  if(source){
    const size=missingSize(source,sizeOf)
    if(!Number.isSafeInteger(size)||size<0)throw Error('Missing exact blob size for '+JSON.stringify(pair.source))
    if(size>48*MiB)return 'approved reduced export exceeds the 48 MiB design-source budget'
  }
  const outputs=[...pair.outputs,...(pair.raw?[pair.raw]:[])]
  for(const path of outputs){
    const value=next.get(path)
    if(!regular(value))return 'registered model export must accompany its required shipped runtime output: '+path
    const size=missingSize(value,sizeOf)
    if(!Number.isSafeInteger(size)||size<=0)throw Error('Missing exact blob size for '+JSON.stringify(path))
    if(size>25*MiB)return 'runtime model output exceeds the 25 MiB host limit: '+path
    if(pair.prop&&size!==pair.prop.size)return 'stage prop differs from its pinned size: '+path
    if(pair.pin&&size!==pair.pin.bytes)return 'runtime release differs from the independently approved GLB size: '+path
    if(path===plain&&!same(value,reference))return 'approved export must exactly match its shipped raw GLB'
  }
  // A changed source/raw payload cannot leave all of its compressed parts
  // unchanged. Historical objects are checked without fetching their bytes.
  if(pair.packed&&prior.some(old=>{
    const oldReference=old.get(pair.source)||(!old.has(pair.source)&&pair.optionalSource?old.get(plain):null)
    return !!oldReference&&!same(oldReference,reference)&&pair.outputs.every(path=>same(old.get(path),next.get(path)))
  }))return 'changed export has no corresponding updated shipped gzip payload'
  return {paths:pair.raw?[pair.raw,...pair.outputs]:pair.outputs,verify(readBlob){
    try{
      const read=path=>{
        const entry=next.get(path),bytes=readBlob(path,entry)
        if(!Buffer.isBuffer(bytes)||bytes.length>25*MiB||hashBlob(bytes)!==entry.sha)throw Error('checked-out bytes differ from pinned Git tree: '+path)
        return bytes
      }
      if(pair.raw)read(pair.raw)
      const parts=pair.outputs.map(read)
      const bytes=pair.packed?gunzipSync(Buffer.concat(parts),{maxOutputLength:48*MiB}):parts[0]
      if(hashBlob(bytes)!==reference.sha)return 'shipped runtime bytes differ from the approved reduced export'
      if(pair.pin)assertMakotoReleaseBytes(pair.pin,bytes)
    }catch(error){return 'cannot verify shipped runtime model: '+error.message}
    return null
  }}
}
function policyReason(path,entry,next,prior){
  const design=/^design\//i.test(path),runtime=/^dist\//i.test(path),characterDesign=/^design\/characters\//i.test(path)
  if(modelSource.test(path))return 'editable modeling/sculpting/painting source belongs only in the local design workspace'
  if(backup.test(path)||workingPath.test(path))return 'backup, cache, archive or intermediate artifact belongs only in the local workspace'
  if((design||runtime)&&!regular(entry))return 'asset/validation trees require regular files, not links or submodules'
  if(reviewPath.test(path)&&(raster.test(path)||video.test(path)||audio.test(path)))return 'non-runtime review image or review video/audio is local-only'
  if(nonRuntimeHtml(path)){
    const size=entry.size
    if(!Number.isSafeInteger(size)||size<0)throw Error('Missing exact blob size for '+JSON.stringify(path))
    if(size>htmlLimit||offlinePath.test(path))return 'offline/embedded-asset HTML is local-only (non-runtime HTML limit: 512 KiB)'
  }
  if(modelPath.test(path)&&!modelPaths.has(path))return 'unregistered/noncanonical model export or runtime copy; keep unused models local'
  if(runtime)return null // Actual portraits, textures, music and application code retain their normal checks.
  if(video.test(path)||design&&audio.test(path))return 'non-runtime review video/audio is local-only'
  if(raster.test(path)&&characterDesign)return 'non-runtime character source/review image or board is local-only'
  if(modelPaths.has(path))return null // Pair-level policy checked once below.
  if(design){
    const size=entry.size
    if(!Number.isSafeInteger(size)||size<0)throw Error('Missing exact blob size for '+JSON.stringify(path))
    if(size>2*MiB)return 'non-runtime design file exceeds the 2 MiB lightweight-validation/documentation budget'
  }
  return null
}
function diffPolicy(prior,next,{base=null,label='',sizeOf=null,readBlob=null,queueHtml=null,queueModels=null}={}){
  const failures=[],touched=new Map()
  for(const [path,value] of next){
    // On a merge commit, anything inherited unchanged from any parent is
    // not newly introduced. Deletions never appear in the new tree.
    if(prior.some(old=>same(old.get(path),value))||base&&same(base.get(path),value))continue
    const entry={...value}
    if((/^design\//i.test(path)||nonRuntimeHtml(path))&&entry.size==null&&entry.type==='blob'&&sizeOf)entry.size=sizeOf(entry.sha)
    let why=policyReason(path,entry,next,prior)
    if(!why&&regular(entry)&&nonRuntimeHtml(path)){
      if(queueHtml)queueHtml.push({label,path,entry}) // sparse Actions checkout: inspect the exact object, including intermediate versions
      else if(readBlob)why=htmlReason(entry,readBlob(path,entry))
      else throw Error('No content reader for changed non-runtime HTML: '+path)
    }
    if(why)failures.push({label,path,why})
    if(!why&&modelPaths.has(path)){
      const pair=modelPaths.get(path)
      // Prefer the changed source path in diagnostic messages.
      if(!touched.has(pair)||path===pair.source)touched.set(pair,path)
    }
  }
  for(const pair of pairs)if(pair.prop&&prior.some(tree=>tree.has(pair.outputs[0]))&&!next.has(pair.outputs[0])){
    touched.set(pair,pair.outputs[0])
  }
  // Check BOTH pinned tiers when the release/manifest changes, when a tier
  // disappears, or whenever the expected pair has a design alias. This is
  // stricter than the changed-output rule; unrelated legacy pairs are unchanged.
  const pinned=pairs.filter(pair=>pair.pin)
  const active=next.has(makotoReleaseManifest)||pinned.some(pair=>next.has(pair.outputs[0]))||
    prior.some(old=>old.has(makotoReleaseManifest)||pinned.some(pair=>old.has(pair.outputs[0])))
  const releaseChanged=active&&(prior.some(old=>!same(old.get(makotoReleaseManifest),next.get(makotoReleaseManifest)))||
    pinned.some(pair=>touched.has(pair)||!next.has(pair.outputs[0])||next.has(pair.pin.sourcePath)))
  if(releaseChanged)for(const pair of pinned){
    if(!touched.has(pair))touched.set(pair,pair.outputs[0])
  }
  for(const [pair,path] of touched){
    const check=modelCheck(pair,next,prior,sizeOf)
    if(queueModels){queueModels.push({label,path,check});continue}
    const why=typeof check==='string'?check:readBlob?check.verify(readBlob):null
    if(why)failures.push({label,path,why})
  }
  return failures
}

function git(...args){
  return execFileSync('git',args,{encoding:'utf8',maxBuffer:32*MiB,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}})
}
function localManifest(ref){
  const rows=git('ls-tree','-r','-z','--full-tree',ref).split('\0').filter(Boolean).map(line=>{
    const pos=line.indexOf('\t'),[mode,type,sha]=line.slice(0,pos).split(' ')
    return {mode,type,sha,path:line.slice(pos+1)}
  })
  return makeManifest(rows)
}
const localSize=sha=>{
  const size=Number(git('cat-file','-s',sha).trim())
  if(!Number.isSafeInteger(size)||size<0)throw Error('Cannot read local object metadata for '+sha)
  return size
}
function checkedParents(gitSha=git){
  // Unlike rev-list, raw commit headers still contain the real parent IDs
  // in the existing shallow/sparse Actions checkout.
  return gitSha('cat-file','-p','HEAD').split('\n\n',1)[0].split('\n').filter(s=>s.startsWith('parent ')).map(s=>validSha(s.slice(7),'commit parent'))
}
const eventRepository=(value,expected)=>typeof value==='string'&&value.toLowerCase()===expected.toLowerCase()
function comparisonPins({env,event,head,parents}){
  const eventHead=validSha(env.GITHUB_SHA,'GITHUB_SHA')
  if(head!==eventHead)throw Error('Checked-out HEAD does not match the Actions event SHA')
  switch(env.GITHUB_EVENT_NAME){
  case 'pull_request':{
    const pr=event.pull_request
    if(!pr||!eventRepository(pr.base?.repo?.full_name,env.GITHUB_REPOSITORY)||!Number.isSafeInteger(event.number)||event.number<1)throw Error('Missing pull-request identity')
    validSha(pr.base.sha,'PR event base')
    if(parents.length!==2||parents[1]!==validSha(pr.head?.sha,'PR event head'))throw Error('Checkout is not the actual GitHub merge preview for this PR head')
    if(!Number.isSafeInteger(pr.commits)||pr.commits<1||pr.commits>250)throw Error('Cannot pin complete PR history (1–250 commits required); split the PR or create a clean branch')
    // The synthetic merge commit is authoritative even if the base branch
    // has moved since the event. We never substitute a live branch tip.
    return {base:parents[0],head,prNumber:event.number,prHead:parents[1],commitCount:pr.commits}
  }
  case 'push':
    if(validSha(event.after,'push after')!==head)throw Error('Push payload does not match checked-out HEAD')
    if(/^0+$/.test(event.before??''))throw Error('Initial push has no comparison base; ask for a pinned baseline')
    return {base:validSha(event.before,'push before'),head}
  case 'workflow_dispatch':
    if(!parents.length)throw Error('Manual check has no first-parent comparison base')
    return {base:parents[0],head}
  default: throw Error('Unsupported event: '+env.GITHUB_EVENT_NAME)
  }
}
function apiClient(env,request=fetch){
  if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPOSITORY??''))throw Error('Invalid GITHUB_REPOSITORY')
  if(env.GITHUB_API_URL&&env.GITHUB_API_URL!=='https://api.github.com')throw Error('Unexpected GitHub API host')
  if(!env.GITHUB_TOKEN)throw Error('Missing read-only GitHub token for exact Git tree metadata')
  const prefix='https://api.github.com/repos/'+env.GITHUB_REPOSITORY+'/'
  return async (route,rawSize=null)=>{
    if(rawSize!==null&&(!/^git\/blobs\/[a-f0-9]{40}$/.test(route)||!Number.isSafeInteger(rawSize)||rawSize<1||rawSize>25*MiB))
      throw Error('Invalid pinned model blob request')
    const url=new URL(route,prefix)
    if(url.origin!=='https://api.github.com'||!url.href.startsWith(prefix))throw Error('Unexpected metadata endpoint')
    const response=await request(url,{headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:rawSize===null?'application/vnd.github+json':'application/vnd.github.raw+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(45000)})
    if(!response.ok)throw Error('GitHub metadata request failed ('+response.status+') for '+route)
    if(rawSize===null)return response.json()
    // The Git tree size is checked before opening a response. Bound even a
    // chunked response and never follow a redirect or write working-tree paths.
    const bytes=Buffer.allocUnsafe(rawSize)
    let offset=0
    for await(const chunk of response.body){
      if(chunk.length>rawSize-offset)throw Error('Model response exceeds pinned Git blob size')
      bytes.set(chunk,offset);offset+=chunk.length
    }
    if(offset!==rawSize)throw Error('Incomplete pinned Git model blob')
    return bytes
  }
}
function githubModelBlob(api,path,entry){
  const pair=modelPaths.get(path)
  if(!pair||!(pair.outputs.includes(path)||pair.raw===path)||entry?.path!==path||!regular(entry)||
    !Number.isSafeInteger(entry.size)||entry.size<1||entry.size>25*MiB)
    throw Error('Unregistered or invalid final model output')
  return api('git/blobs/'+validSha(entry.sha,'model blob'),entry.size)
}
async function githubComparison(pins,api,localTree,readBlob=(path,entry)=>githubModelBlob(api,path,entry)){
  const treeCache=new Map(),commitCache=new Map(),childrenCache=new Map()
  async function treeManifest(sha){
    validSha(sha,'tree')
    if(treeCache.has(sha))return treeCache.get(sha)
    const first=await api('git/trees/'+sha+'?recursive=1')
    if(first.sha!==sha||!Array.isArray(first.tree)||typeof first.truncated!=='boolean')throw Error('Invalid GitHub tree metadata for '+sha)
    let rows=first.tree
    if(first.truncated){
      // If the repo grows beyond GitHub's recursive-response limit, walk
      // Git tree metadata only; do not silently accept a truncated tree.
      async function walk(id,prefix=''){
        let list=childrenCache.get(id)
        if(!list){
          const value=await api('git/trees/'+id)
          if(value.sha!==id||value.truncated!==false||!Array.isArray(value.tree))throw Error('Could not read complete Git tree '+id)
          list=value.tree;childrenCache.set(id,list)
        }
        const out=[]
        for(const row of list){
          const path=prefix+normalPath(row.path)
          if(row.type==='tree')out.push(...await walk(validSha(row.sha,'child tree'),path+'/'))
          else out.push({...row,path})
        }
        return out
      }
      rows=await walk(sha)
    }
    const value=makeManifest(rows)
    treeCache.set(sha,value)
    return value
  }
  async function commitTree(sha){
    validSha(sha,'commit')
    if(commitCache.has(sha))return commitCache.get(sha)
    const value=await api('git/commits/'+sha)
    if(value.sha!==sha)throw Error('GitHub returned an unexpected commit instead of '+sha)
    const tree=validSha(value.tree?.sha,'commit tree')
    commitCache.set(sha,tree)
    return tree
  }
  if(await commitTree(pins.head)!==localTree)throw Error('GitHub preview tree does not match the checked-out HEAD tree')
  const base=await treeManifest(await commitTree(pins.base)),head=await treeManifest(localTree)
  const queueHtml=[],queueModels=[],issues=diffPolicy([base],head,{label:'merged result',queueHtml,queueModels})
  // Validate one pair at a time, in the same order as the local policy. Never
  // turn a PR-provided path/URL into a checkout command or download a design
  // input. Every required raw/gzip part is still hashed and verified together.
  for(const {label,path,check} of queueModels){
    let why=check
    if(typeof check!=='string'){
      try{
        const parts=new Map()
        for(const p of check.paths)parts.set(p,await readBlob(p,head.get(p)))
        why=check.verify(p=>parts.get(p))
      }catch(error){why='cannot verify shipped runtime model: '+error.message}
    }
    if(why)issues.push({label,path,why})
  }
  // Also reject transient prohibited files committed and later deleted on
  // this branch. A normal merge would carry their blobs into main history.
  // Pin the API's current PR commit list to the exact event head and count;
  // fail closed if a newer update replaced the list mid-check.
  if(pins.prNumber){
    const commits=[]
    for(let page=1;commits.length<pins.commitCount;page++){
      const list=await api('pulls/'+pins.prNumber+'/commits?per_page=100&page='+page)
      if(!Array.isArray(list)||!list.length||list.length>100)throw Error('Incomplete PR commit metadata')
      commits.push(...list)
    }
    if(commits.length!==pins.commitCount||commits.at(-1)?.sha!==pins.prHead||new Set(commits.map(c=>c.sha)).size!==commits.length)throw Error('PR commit list moved or is incomplete; wait for the latest pinned workflow')
    // Populate metadata cache to avoid separate lookups for parents already
    // in the list; GitHub provides each commit tree and parents together.
    for(const item of commits){
      const sha=validSha(item.sha,'PR commit')
      const tree=validSha(item.commit?.tree?.sha,'PR commit tree')
      if(!Array.isArray(item.parents)||!item.parents.length)throw Error('PR commit has no pinned parents: '+sha)
      commitCache.set(sha,tree)
    }
    for(const item of commits){
      const current=await treeManifest(await commitTree(item.sha))
      const parents=[]
      for(const parent of item.parents)parents.push(await treeManifest(await commitTree(parent.sha)))
      issues.push(...diffPolicy(parents,current,{base,label:'commit '+item.sha.slice(0,8),queueHtml}))
    }
  }
  // Normal/size/name checks already discarded links, large pages and forbidden
  // paths. Scope reads to these small changed HTML blobs in this repository.
  const verdicts=new Map()
  for(const {label,path,entry} of queueHtml){
    if(!verdicts.has(entry.sha)){
      const file=await api('git/blobs/'+entry.sha)
      if(file.sha!==entry.sha||file.size!==entry.size||file.encoding!=='base64'||typeof file.content!=='string')throw Error('Invalid pinned HTML blob: '+path)
      verdicts.set(entry.sha,{size:entry.size,why:htmlReason(entry,Buffer.from(file.content,'base64'))})
    }
    const {size,why}=verdicts.get(entry.sha)
    if(size!==entry.size)throw Error('Inconsistent pinned HTML blob size: '+path)
    if(why)issues.push({label,path,why})
  }
  return issues
}

function logResult(issues){
  if(issues.length){
    for(const {label,path,why} of issues)console.error('Runtime asset policy: '+label+' '+JSON.stringify(path)+' — '+why)
    throw Error('Runtime asset policy failed; keep source/review files local and submit only runtime assets and lightweight verification.')
  }
  console.log('Runtime asset policy passed (new/modified entries only; historical untouched files and deletions excluded).')
}

async function selfTest(){
  const fake=(path,num,size=100,type='blob',mode='100644')=>({path,sha:num.toString(16).padStart(40,'0'),size,type,mode})
  const map=(...rows)=>makeManifest(rows)
  const oldMother=fake('design/characters/yae/portrait/Yae.blend',1,64*MiB)
  const oldMovie=fake('design/characters/yae/portrait/review/Yae.mp4',2,60*MiB)
  const oldOffline=fake('design/characters/yae/portrait/viewer.html',3,25*MiB)
  const base=map(oldMother,oldMovie,oldOffline)
  const ok=(a,b)=>assert.deepEqual(diffPolicy([a],b),[])
  const bad=(entry,contains,old=base,other=[])=>{
    const next=new Map([...old,[entry.path,entry],...other.map(x=>[x.path,x])])
    const errors=diffPolicy([old],next)
    assert(errors.some(e=>e.path===entry.path&&e.why.includes(contains)),JSON.stringify(errors))
  }
  ok(base,base);ok(base,map()) // grandfather untouched; deletions permitted
  for(const pair of pairs.filter(p=>p.prop)){
    const entry={path:pair.outputs[0],...pair.prop}
    ok(base,map(entry))
    bad({...entry,sha:'0'.repeat(40)},'exactly match')
    bad({...entry,size:entry.size+1},'pinned size')
    assert(diffPolicy([map(entry)],map()).some(e=>e.path===entry.path))
  }
  bad({...oldMother,sha:fake('',4).sha},'editable')
  bad(fake('dist/art/cast/Hidden.BLEND1',5),'editable')
  bad(fake('design/characters/yae/save.blend2.gz',6),'editable')
  bad(fake('design/characters/yae/backup.zip',7),'backup')
  bad(fake('design/characters/new/review/final.PNG',8),'review image')
  bad(fake('design/characters/new/poster.jpg',9),'review image')
  bad(fake('design/01-outer-wall/review/board.webp',10),'review image')
  bad(fake('design/characters/new/review/movie.mp4',11),'review video')
  bad(fake('design/characters/new/portrait/viewer.html',12,25*MiB),'HTML')
  bad(fake('design/characters/new/portrait/web.html',13,24*MiB),'HTML')
  bad(fake('design/qa/scratch.json',14,2*MiB+1),'lightweight')
  bad(fake('design/characters/new/model/unpack.glb',15,3*MiB),'noncanonical')
  const fakeExport=fake('design/characters/madeup/blender/Fake.glb',31,3*MiB)
  bad(fakeExport,'unregistered',base,[{...fakeExport,path:'dist/art/cast/Fake.glb'}])
  bad(fake('dist/art/cast/review/Yae.mp4',32),'review video')
  bad(fake('dist/art/cast/preview/board.png',33),'review image')
  bad(fake('yae-offline.html',34,512*1024+1),'HTML')
  bad(fake('embedded-yae.html',35,100),'HTML')
  bad(fake('design/characters/akari/blender/Akari-Field.glb',16,3*MiB),'must accompany')
  const reduced=fake('design/characters/akari/blender/Akari-Field.glb',17,3*MiB)
  const raw={...reduced,path:'dist/art/cast/Akari-Field.glb'}
  ok(base,map(oldMother,oldMovie,oldOffline,reduced,raw,fake('dist/art/portrait.webp',18,20*MiB),fake('dist/music/game.mp3',19,25*MiB),fake('dist/engine.js',20),fake('design/qa/small.json',21),fake('design/12-skybridge/routes.svg',22,1*MiB),fake('design/characters/new/verify.mjs',23)))
  bad(reduced,'exactly match',base,[{...raw,sha:fake('',24).sha}])
  const full=fake('design/characters/yae/portrait/Yae.glb',25,22*MiB)
  const one=fake('dist/art/cast/Yae.glb.gz.1',26,4*MiB),two=fake('dist/art/cast/Yae.glb.gz.2',27,4*MiB)
  ok(base,map(full,one,two))
  bad(full,'no corresponding updated',map({...full,sha:fake('',49).sha},one,two))
  bad(fake('design/characters/yae/portrait/Yae.glb',28,49*MiB),'48 MiB',base,[one,two])
  bad(fake('design/qa/new.json',29,1,'blob','120000'),'regular')
  const moved={...oldMother,path:'design/characters/yae/new-name.blend'}
  bad(moved,'editable',map(oldMother))
  // Makoto's approved hash-only serving release retains the exact Git blob,
  // size and mode checks for both tiers. The old design aliases are no longer
  // admissible, including a transient historical copy deleted before merge.
  const makotoManifest=fake(makotoReleaseManifest,65,2048)
  const makotoOutputs=Object.values(makotoRuntimePins).map(pin=>({
    ...fake(pin.runtimePath,66,pin.bytes),sha:pin.gitBlob
  }))
  const makotoTree=map(...base.values(),makotoManifest,...makotoOutputs)
  ok(base,makotoTree)
  const releaseErrors=rows=>diffPolicy([makotoTree],rows)
  assert(releaseErrors(map(...base.values(),makotoManifest,makotoOutputs[0])).some(e=>e.why.includes('required shipped runtime output')))
  assert(releaseErrors(map(...base.values(),...makotoOutputs)).some(e=>e.why.includes('hash manifest')))
  const altered={...makotoOutputs[1],sha:fake('',67).sha}
  assert(releaseErrors(map(...base.values(),makotoManifest,makotoOutputs[0],altered)).some(e=>e.why.includes('exactly match')))
  const resized={...makotoOutputs[1],size:makotoOutputs[1].size-1}
  assert(diffPolicy([base],map(...base.values(),makotoManifest,makotoOutputs[0],resized)).some(e=>e.why.includes('approved GLB size')))
  const alias={...makotoOutputs[1],path:makotoRuntimePins.full.sourcePath}
  assert(releaseErrors(map(...makotoTree.values(),alias)).some(e=>e.why.includes('noncanonical')))
  assert(diffPolicy([base],map(...makotoTree.values(),alias),{base,label:'intermediate'}).some(e=>e.why.includes('noncanonical')))
  // A changed manifest cannot skip actual runtime-byte reads in the final
  // tree. Refuse mismatched checkout bytes even if Git metadata itself matches.
  const readsBoth=[]
  const changedManifest=map(...makotoTree.values())
  changedManifest.set(makotoReleaseManifest,{...makotoManifest,sha:fake('',68).sha})
  const tamper=diffPolicy([makotoTree],changedManifest,{readBlob:path=>{readsBoth.push(path);return Buffer.from('wrong bytes')}})
  assert.deepEqual(readsBoth.sort(),makotoOutputs.map(e=>e.path).sort())
  assert.equal(tamper.filter(e=>e.why.includes('pinned Git tree')).length,2)
  // Inert GLB header fixture exercises the same byte verifier without reading
  // design copies or making a synthetic pin from the actual released asset.
  const header=Buffer.alloc(12)
  header.write('glTF',0,'ascii');header.writeUInt32LE(2,4);header.writeUInt32LE(header.length,8)
  const fixturePin={...makotoRuntimePins.lite,bytes:header.length,gitBlob:hashBlob(header),
    sha256:createHash('sha256').update(header).digest('hex')}
  assert.doesNotThrow(()=>assertMakotoReleaseBytes(fixturePin,header))
  assert.throws(()=>assertMakotoReleaseBytes({...fixturePin,gitBlob:'0'.repeat(40)},header),/Git blob mismatch/)
  assert.throws(()=>assertMakotoReleaseBytes({...fixturePin,sha256:'0'.repeat(64)},header),/SHA-256 mismatch/)
  assert.throws(()=>assertMakotoReleaseBytes(fixturePin,header.subarray(0,11)),/size mismatch/)
  // History: a temporary file deleted again must still be refused; a merge
  // inheriting an already-existing parent blob must not re-flag it.
  const scratch=fake('design/characters/new/working.blend',30,80*MiB)
  assert(diffPolicy([base],map(...base.values(),scratch),{base,label:'intermediate'}).length===1)
  ok(map(...base.values(),scratch),base)
  assert.deepEqual(diffPolicy([base,map(...base.values(),scratch)],map(...base.values(),scratch)),[])
  const A=fake('',31).sha,B=fake('',32).sha,H=fake('',33).sha,T=fake('',34).sha,TB=fake('',35).sha,TH=fake('',36).sha,C=fake('',37).sha
  // Test against actual Git object metadata, not merely synthetic filenames.
  // Contents are inert fixture bytes, never user artwork, models or sound.
  const initialDir=process.cwd(),fixtureDir=mkdtempSync(join(tmpdir(),'runtime-asset-policy-'))
  try{
    process.chdir(fixtureDir)
    git('init','-q')
    git('config','user.name','Runtime Policy Fixture')
    git('config','user.email','fixture@example.invalid')
    git('config','commit.gpgSign','false')
    const put=(name,contents)=>{mkdirSync(dirname(name),{recursive:true});writeFileSync(name,contents)}
    put(oldMother.path,'existing inert fixture')
    put(oldMovie.path,'existing inert fixture')
    git('add','-f','.')
    git('commit','-qm','legacy fixture')
    const prev=git('rev-parse','HEAD').trim()
    rmSync(oldMovie.path)
    put('dist/art/cast/Akari-Field.glb','identical reduced fixture')
    put('design/characters/akari/blender/Akari-Field.glb','identical reduced fixture')
    git('add','-f','-A')
    git('commit','-qm','runtime and approved packaging input')
    const live=git('rev-parse','HEAD').trim()
    const readLocal=(path,entry)=>execFileSync('git',['cat-file','blob',entry.sha],{maxBuffer:26*MiB})
    const result=(a,b)=>diffPolicy([localManifest(a)],localManifest(b),{sizeOf:localSize,readBlob:readLocal})
    assert.deepEqual(result(prev,live),[])
    git('mv',oldMother.path,'design/characters/yae/Renamed.blend1')
    put('design/qa/big.html',Buffer.alloc(512*1024+1))
    put('design/characters/test/review/board.png','inert fixture only')
    git('add','-f','-A')
    git('commit','-qm','prohibited fixture')
    const realErrors=diffPolicy([localManifest(live)],localManifest('HEAD'),{sizeOf:localSize})
    assert.deepEqual(realErrors.map(e=>e.path).sort(),['design/characters/test/review/board.png','design/characters/yae/Renamed.blend1','design/qa/big.html'])
    git('reset','--hard',live)
    // Inert non-media fixture bytes exercise the actual registered raw/gzip
    // layout. A valid compressed payload must reconstruct the same Git blob.
    const source='design/characters/fujino/blender/Fujino-Field.glb',raw='dist/art/cast/Fujino-Field.glb'
    const packed=(path,bytes,split=true)=>{
      const gzip=gzipSync(bytes),mid=Math.ceil(gzip.length/2)
      put(path+'.gz.1',split?gzip.subarray(0,mid):gzip)
      if(split)put(path+'.gz.2',gzip.subarray(mid))
    }
    const commit=message=>{git('add','-f','-A');git('commit','-qm',message);return git('rev-parse','HEAD').trim()}
    const a=Buffer.from('inert approved pack v1'),b=Buffer.from('inert approved pack v2')
    put(source,a);put(raw,a);packed(raw,a)
    const p1=commit('registered fixture');assert.deepEqual(result(live,p1),[])
    put(source,b);put(raw,b)
    const stale=commit('stale packed lite');assert(result(p1,stale).some(x=>x.why.includes('updated shipped gzip')))
    git('reset','--hard',p1)
    put(source,b);put(raw,b);packed(raw,Buffer.from('valid gzip wrong bytes'))
    const wrong=commit('mismatched packed lite');assert(result(p1,wrong).some(x=>x.why.includes('differ from the approved')))
    git('reset','--hard',p1)
    put(source,b);put(raw,b);packed(raw,b)
    const p2=commit('correct packed update');assert.deepEqual(result(p1,p2),[])
    put(raw+'.gz.1','bad gzip header')
    const corrupt=commit('broken encoding');assert(result(p2,corrupt).some(x=>x.why.includes('cannot verify')))
    git('reset','--hard',p2)
    const yf='dist/art/yinling/Yinling-Field.glb'
    put(yf,a);packed(yf,a,false)
    const y1=commit('Yinling single packed part without local design input');assert.deepEqual(result(p2,y1),[])
    put(yf,b)
    const y2=commit('Yinling stale single part');assert(result(y1,y2).some(x=>x.why.includes('updated shipped gzip')))

  }finally{process.chdir(initialDir);rmSync(fixtureDir,{recursive:true,force:true})}
  const env={GITHUB_SHA:H,GITHUB_EVENT_NAME:'pull_request',GITHUB_REPOSITORY:'owner/repo'}
  const event={number:5,pull_request:{base:{repo:{full_name:'owner/repo'},sha:A},head:{sha:C},commits:2}}
  assert.deepEqual(comparisonPins({env,event,head:H,parents:[A,C]}),{base:A,head:H,prNumber:5,prHead:C,commitCount:2})
  assert.throws(()=>comparisonPins({env,event,head:B,parents:[A,C]}),/HEAD/)
  assert.throws(()=>comparisonPins({env,event,head:H,parents:[A,H]}),/merge preview/)
  const tree=(sha,entries)=>({sha,truncated:false,tree:entries})
  const response={
    ['git/commits/'+H]:{sha:H,tree:{sha:T}},
    ['git/commits/'+A]:{sha:A,tree:{sha:TB}},
    ['git/trees/'+T+'?recursive=1']:tree(T,[oldMother]),
    ['git/trees/'+TB+'?recursive=1']:tree(TB,[oldMother]),
    ['git/trees/'+TH+'?recursive=1']:tree(TH,[oldMother,scratch]),
    'pulls/5/commits?per_page=100&page=1':[{sha:B,commit:{tree:{sha:TH}},parents:[{sha:A}]},{sha:C,commit:{tree:{sha:T}},parents:[{sha:B}]}]
  }
  const api=async route=>{assert(Object.hasOwn(response,route),route);return response[route]}
  const issues=await githubComparison(comparisonPins({env,event,head:H,parents:[A,C]}),api,T)
  assert.equal(issues.length,1);assert.equal(issues[0].path,scratch.path)
  response['pulls/5/commits?per_page=100&page=1'][1].sha=H
  await assert.rejects(()=>githubComparison(comparisonPins({env,event,head:H,parents:[A,C]}),api,T),/moved/)
  // Simulate the CI's sparse checkout with only registered shipped bytes
  // available locally. Metadata-only history must not call the reader.
  const data=Buffer.from('inert GitHub final fixture'),compressed=gzipSync(data),mid=Math.ceil(compressed.length/2)
  const fsPath='design/characters/fujino/blender/Fujino-Field.glb',frPath='dist/art/cast/Fujino-Field.glb'
  const files=new Map([[frPath,data],[frPath+'.gz.1',compressed.subarray(0,mid)],[frPath+'.gz.2',compressed.subarray(mid)]])
  const row=(path,bytes)=>({...fake(path,1,bytes.length),sha:hashBlob(bytes)})
  const entries=[oldMother,row(fsPath,data),...[...files].map(([path,bytes])=>row(path,bytes))]
  response['git/trees/'+T+'?recursive=1']=tree(T,entries)
  response['git/trees/'+TH+'?recursive=1']=tree(TH,entries)
  response['pulls/5/commits?per_page=100&page=1']=[{sha:B,commit:{tree:{sha:TH}},parents:[{sha:A}]},{sha:C,commit:{tree:{sha:T}},parents:[{sha:B}]}]
  const reads=[]
  const reader=path=>{reads.push(path);assert(files.has(path));return files.get(path)}
  assert.deepEqual(await githubComparison(comparisonPins({env,event,head:H,parents:[A,C]}),api,T,reader),[])
  assert.deepEqual(reads.sort(),[...files.keys()].sort())
  const badReader=path=>path===frPath+'.gz.1'?Buffer.from('wrong local bytes'):reader(path)
  assert((await githubComparison(comparisonPins({env,event,head:H,parents:[A,C]}),api,T,badReader)).some(i=>i.why.includes('pinned Git tree')))

  // Exercise the real GitHub reader/transport, not a working-tree fallback.
  // Only the three registered final outputs use the raw media type. Neither
  // history nor a no-model PR may download any model, and failures must close.
  const rawBySha=new Map([...files.values()].map(bytes=>[hashBlob(bytes),bytes]))
  const readViaGitHub=[],fixtureToken='inert-read-only-fixture'
  let transport='ok'
  const mockRequest=async (url,options)=>{
    assert.equal(url.origin,'https://api.github.com')
    assert.equal(options.redirect,'error')
    assert.equal(options.headers.Authorization,'Bearer '+fixtureToken)
    const route=url.pathname.slice('/repos/owner/repo/'.length)+url.search
    if(options.headers.Accept!=='application/vnd.github.raw+json')return Response.json(await api(route))
    assert.match(route,/^git\/blobs\/[a-f0-9]{40}$/)
    const blob=rawBySha.get(route.slice('git/blobs/'.length));assert(blob,'unexpected model blob')
    readViaGitHub.push(route)
    if(transport==='denied')return new Response(null,{status:403})
    return new Response(transport==='short'?blob.subarray(1):transport==='large'?Buffer.concat([blob,blob]):
      transport==='wrong'?Buffer.alloc(blob.length):blob)
  }
  const fixtureClient=apiClient({...env,GITHUB_TOKEN:fixtureToken},mockRequest)
  const exact=()=>githubComparison(comparisonPins({env,event,head:H,parents:[A,C]}),fixtureClient,T)
  assert.deepEqual(await exact(),[])
  assert.deepEqual(readViaGitHub.sort(),[...files.values()].map(b=>'git/blobs/'+hashBlob(b)).sort())
  for(const [mode,reason] of [['denied','403'],['short','Incomplete'],['large','exceeds'],['wrong','pinned Git tree']]){
    transport=mode
    assert((await exact()).some(i=>i.why.includes(reason)),mode)
  }
  transport='ok'
  const HRows=response['git/trees/'+T+'?recursive=1']
  response['git/trees/'+T+'?recursive=1']=tree(T,[oldMother])
  readViaGitHub.length=0
  assert.deepEqual(await exact(),[])
  assert.equal(readViaGitHub.length,0)
  response['git/trees/'+T+'?recursive=1']=HRows
  assert.throws(()=>githubModelBlob(fixtureClient,fsPath,row(fsPath,data)),/Unregistered/)
  assert.throws(()=>githubModelBlob(fixtureClient,frPath,{...row(frPath,data),type:'commit'}),/invalid/)
  await assert.rejects(()=>fixtureClient('git/trees/'+T,1),/Invalid pinned/)
  await assert.rejects(()=>fixtureClient('git/blobs/'+T,25*MiB+1),/Invalid pinned/)

  // Tiny inert pages only. One version exists solely in PR history; checkout
  // bytes cannot be used for it. The same final blob is fetched only once.
  const note='design/qa/notes.html',text=Buffer.from('<p>The data:image syntax; no inline media.</p><img src="https://example.invalid/photo.png">'),inline=Buffer.from('<img src="data:image/png;base64,QQ==">'),doc=row(note,text),picture=row(note,inline)
  // Generated 1x1 black PNG (69 bytes), including a wrapped data URL as
  // produced by offline screenshot exporters. No user art in the fixture.
  const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYGAAAAAEAAH2FzhVAAAAAElFTkSuQmCC'
  const wrapped=Buffer.from('<img src="data:image/png;base64,\r\n  '+png.slice(0,48)+'\n'+png.slice(48)+'">')
  const preview=row('dist/preview/capture.html',wrapped),nestedPreview=row('dist/art/nested/REVIEW/capture.HTM',wrapped)
  const runtimePages=['dist/index.html','dist/save/index.html'].map(path=>row(path,wrapped)),huge=fake('large.html',95,htmlLimit+1)
  const hugePreview=fake('dist/art/reviews/large.html',96,htmlLimit+1)
  const smallBlobs=new Map([text,inline,wrapped].map(bytes=>[hashBlob(bytes),bytes]))
  const fixtureReads=[],fixtureApi=async route=>{
    if(route.startsWith('git/blobs/')){
      fixtureReads.push(route);const bytes=smallBlobs.get(route.slice('git/blobs/'.length));assert(bytes,'unexpected HTML read '+route)
      return {sha:hashBlob(bytes),size:bytes.length,encoding:'base64',content:bytes.toString('base64')}
    }
    return api(route)
  }
  response['git/trees/'+TB+'?recursive=1']=tree(TB,[])
  response['git/trees/'+T+'?recursive=1']=tree(T,[doc,...runtimePages,preview,huge,hugePreview])
  response['git/trees/'+TH+'?recursive=1']=tree(TH,[picture,nestedPreview])
  const findings=await githubComparison(comparisonPins({env,event,head:H,parents:[A,C]}),fixtureApi,T,()=>assert.fail('HTML must not use unchecked working-tree paths'))
  const keyed=x=>x.label+' '+x.path
  const transient='commit '+B.slice(0,8),finalCommit='commit '+C.slice(0,8)
  assert.deepEqual(findings.filter(x=>x.why.includes('embedded image data')).map(keyed).sort(),[
    'merged result '+preview.path,transient+' '+note,transient+' '+nestedPreview.path,finalCommit+' '+preview.path
  ].sort())
  assert.deepEqual(findings.filter(x=>x.why.includes('512 KiB')).map(keyed).sort(),[
    'merged result '+huge.path,'merged result '+hugePreview.path,finalCommit+' '+huge.path,finalCommit+' '+hugePreview.path
  ].sort())
  assert.equal(findings.length,8)
  assert.deepEqual(fixtureReads.sort(),[doc,picture,preview].map(e=>'git/blobs/'+e.sha).sort())
  const htmlCheck=(markup,name=note,prior=[])=>{
    const bytes=Buffer.from(markup),entry=row(name,bytes),reads=[]
    const findings=diffPolicy([map(...prior)],map(entry),{readBlob:path=>{reads.push(path);return bytes}})
    return [reads.length,findings.length]
  }
  assert.deepEqual(htmlCheck(inline),[1,1]);assert.deepEqual(htmlCheck(inline,note,[doc]),[1,1])
  assert.deepEqual(htmlCheck(text),[1,0]);assert.deepEqual(htmlCheck(inline,note,[picture]),[0,0])
  for(const {path} of runtimePages)assert.deepEqual(htmlCheck(wrapped,path),[0,0])
  assert.deepEqual(htmlCheck(text,'root.htm'),[1,0]);assert.deepEqual(htmlCheck(text,preview.path),[1,0])
  assert.deepEqual(htmlCheck(wrapped),[1,1]);assert.deepEqual(htmlCheck(wrapped,preview.path),[1,1])
  assert.deepEqual(htmlCheck(wrapped,nestedPreview.path),[1,1]);assert.deepEqual(htmlCheck(wrapped,nestedPreview.path,[nestedPreview]),[0,0])
  assert.deepEqual(htmlCheck('<img src="data:image/png;base64,'+png+'">'),[1,1])
  assert.deepEqual(htmlCheck('<style>.card{background:url(\n "data:image/png;base64,'+png+'"\n)}</style>'),[1,1])
  assert.deepEqual(htmlCheck('<style>.card{background:url("data:image/png;base64,\\\n'+png+'")}</style>'),[1,1])
  const plain='<p>Use data:image URLs locally only.</p><svg viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg><img src="../icon.svg"><a href="https://example.invalid/help">Guide</a>'
  assert.deepEqual(htmlCheck(plain),[1,0]);assert.deepEqual(htmlCheck(plain,nestedPreview.path),[1,0])
  assert.deepEqual(htmlCheck(plain.padEnd(htmlLimit),preview.path),[1,0]);assert.deepEqual(htmlCheck(plain.padEnd(htmlLimit+1),preview.path),[0,1])
  assert.deepEqual(htmlCheck('<style>.card{background:url(data:image/svg+xml,%3Csvg%3E)}</style>'),[1,1])
  assert.deepEqual(htmlCheck('<img SRC=DATA:IMAGE/PNG;BASE64,QQ==>'),[1,1]);assert.deepEqual(htmlCheck(Buffer.from('\ufeff<img src="data:image/png;base64,QQ==">','utf16le')),[1,1])
  assert.throws(()=>htmlReason(picture,text),/pinned Git blob/)

  console.log('Runtime asset policy self-tests: real tree diff, history, ignored legacy, rename, size/asset guards and pinned GitHub fixture passed.')
}
async function main(){
  const args=process.argv.slice(2)
  if(args.length===1&&args[0]==='--self-test'){await selfTest();return}
  if(args.length===1&&args[0]==='--github'){
    await selfTest()
    const env=process.env,event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8'))
    const head=validSha(git('rev-parse','HEAD').trim(),'checkout HEAD'),parents=checkedParents(),localTree=validSha(git('rev-parse','HEAD^{tree}').trim(),'checkout tree')
    const pins=comparisonPins({env,event,head,parents})
    console.log('Runtime asset policy comparison (metadata, changed non-runtime HTML and runtime model checks): '+pins.base+' -> '+pins.head)
    logResult(await githubComparison(pins,apiClient(env),localTree))
    return
  }
  if(args.length===4&&args[0]==='--base'&&args[2]==='--head'){
    const [base,head]=[args[1],args[3]].map(ref=>validSha(git('rev-parse','--verify',ref+'^{commit}').trim(),'local commit'))
    logResult(diffPolicy([localManifest(base)],localManifest(head),{label:'local result',sizeOf:localSize,readBlob:(path,entry)=>execFileSync('git',['cat-file','blob',entry.sha],{maxBuffer:26*MiB,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}})}))
    return
  }
  throw Error('Usage: node check-runtime-assets.mjs --self-test | --github | --base <commit> --head <commit>')
}
export {comparisonPins,githubComparison,diffPolicy,makeManifest,policyReason}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
