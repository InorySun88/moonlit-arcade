// Metadata-only PR gate. Never read/download a model, image, music or design blob.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'

const MiB=1024**2,shaPattern=/^[0-9a-f]{40}$/
const modelSource=/\.(?:blend(?:\d+|~)?(?:\.gz)?|blend[.]bak|fbx|obj|gltf|usd[acz]?|abc|dae|ma|mb|max|c4d|ztl|zpr|sculta|psd|psb|kra|xcf|spp)$/i
const backup=/(?:\.(?:bak|backup|orig|old|tmp|zip|7z|rar|tar|tgz)|\.tar\.gz|~)$/i
const raster=/\.(?:png|jpe?g|webp|gif|bmp|tiff?|exr|hdr|tga|avif)$/i
const video=/\.(?:mp4|mov|avi|mkv|webm|m4v|wmv)$/i
const audio=/\.(?:mp3|m4a|wav|ogg|flac|aac|aiff|mid|midi|opus)$/i
const reviewPath=/(?:^|\/)(?:review|reviews|review-media|renders?|screenshots?|boards?|plates?|previews?)(?:\/|$)/i
const workingPath=/(?:^|\/)(?:backup|backups|cache|\.qa|intermediate|intermediates)(?:\/|$)/i
const canonical=/^design\/characters\/(?:[a-z0-9_]+\/blender|yae\/portrait)\/([A-Za-z][A-Za-z0-9_-]*\.glb)$/
const yinlingCanonical=/^design\/characters\/yinling\/model\/(Yinling(?:-Field)?\.glb)$/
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

// A source export is only allowed when it is the *one* approved reduced
// packaging input needed by an actual shipped model. Raw GLBs must be the
// same Git blob; split gzip assets are checked by the normal packaging
// command (this gate does not download the binary) and must be updated
// with their corresponding changed export.
function checkApprovedExport(path,entry,next,prior){
  const cast=canonical.exec(path),yin=yinlingCanonical.exec(path)
  if(!cast&&!yin)return 'noncanonical model export; keep working/intermediate models local'
  const size=entry.size
  if(!Number.isSafeInteger(size)||size<0)throw Error('Missing exact blob size for '+JSON.stringify(path))
  if(size>48*MiB)return 'approved reduced export exceeds the 48 MiB design-source budget'
  const target=(yin?'dist/art/yinling/':'dist/art/cast/')+(cast||yin)[1]
  const raw=next.get(target)
  if(raw)return same(raw,entry)?null:'approved export must exactly match its shipped raw GLB'
  const one=next.get(target+'.gz.1'),two=next.get(target+'.gz.2')
  if(!one||!two||one.type!=='blob'||two.type!=='blob')return 'approved export must accompany the shipped raw GLB or both gzip parts'
  if(prior.some(old=>same(old.get(target+'.gz.1'),one)&&same(old.get(target+'.gz.2'),two)))return 'changed export has no corresponding updated shipped gzip payload'
  return null
}
function policyReason(path,entry,next,prior){
  const design=/^design\//i.test(path),runtime=/^dist\//i.test(path),characterDesign=/^design\/characters\//i.test(path)
  if(modelSource.test(path))return 'editable modeling/sculpting/painting source belongs only in the local design workspace'
  if(backup.test(path)||workingPath.test(path)&&!runtime)return 'backup, cache, archive or intermediate artifact belongs only in the local workspace'
  if((design||runtime)&&(!['100644','100755'].includes(entry.mode)||entry.type!=='blob'))return 'asset/validation trees require regular files, not links or submodules'
  if(runtime)return null // GLB/gzip, actual portraits, textures, music and application code: existing runtime checks apply.
  if(video.test(path)||design&&audio.test(path))return 'non-runtime review video/audio is local-only'
  if(raster.test(path)&&(characterDesign||reviewPath.test(path)))return 'non-runtime character source/review image or board is local-only'
  if(/\.glb(?:\.gz(?:\.[12])?)?$/i.test(path))return checkApprovedExport(path,entry,next,prior)
  if(design){
    const size=entry.size
    if(!Number.isSafeInteger(size)||size<0)throw Error('Missing exact blob size for '+JSON.stringify(path))
    if(/\.html?$/i.test(path)&&(size>512*1024||/(?:^|\/)(?:offline|embedded)[^/]*\.html?$/i.test(path)))return 'offline/embedded-asset design HTML is local-only (non-runtime HTML limit: 512 KiB)'
    if(size>2*MiB)return 'non-runtime design file exceeds the 2 MiB lightweight-validation/documentation budget'
  }
  return null
}
function diffPolicy(prior,next,{base=null,label='',sizeOf=null}={}){
  const failures=[]
  for(const [path,value] of next){
    // On a merge commit, anything inherited unchanged from any parent is
    // not newly introduced. A previously approved base entry is likewise
    // grandfathered. Deletions never appear in the new tree.
    if(prior.some(old=>same(old.get(path),value))||base&&same(base.get(path),value))continue
    const entry={...value}
    if(/^design\//i.test(path)&&entry.size==null&&entry.type==='blob'&&sizeOf)entry.size=sizeOf(entry.sha)
    const why=policyReason(path,entry,next,prior)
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
  return async route=>{
    const url=new URL(route,prefix)
    if(url.origin!=='https://api.github.com'||!url.href.startsWith(prefix))throw Error('Unexpected metadata endpoint')
    const response=await request(url,{headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(45000)})
    if(!response.ok)throw Error('GitHub metadata request failed ('+response.status+') for '+route)
    return response.json()
  }
}
async function githubComparison(pins,api,localTree){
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
  const issues=diffPolicy([base],head,{label:'merged result'})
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
      issues.push(...diffPolicy(parents,current,{base,label:'commit '+item.sha.slice(0,8)}))
    }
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
  bad(fake('design/characters/new/blender/New-Field.glb',16,3*MiB),'must accompany')
  const reduced=fake('design/characters/new/blender/New-Field.glb',17,3*MiB)
  const raw={...reduced,path:'dist/art/cast/New-Field.glb'}
  ok(base,map(oldMother,oldMovie,oldOffline,reduced,raw,fake('dist/art/portrait.webp',18,20*MiB),fake('dist/music/game.mp3',19,25*MiB),fake('dist/engine.js',20),fake('design/qa/small.json',21),fake('design/12-skybridge/routes.svg',22,1*MiB),fake('design/characters/new/verify.mjs',23)))
  bad(reduced,'exactly match',base,[{...raw,sha:fake('',24).sha}])
  const full=fake('design/characters/yae/portrait/Yae.glb',25,22*MiB)
  const one=fake('dist/art/cast/Yae.glb.gz.1',26,4*MiB),two=fake('dist/art/cast/Yae.glb.gz.2',27,4*MiB)
  ok(base,map(full,one,two))
  bad(full,'no corresponding updated',map(one,two))
  bad(fake('design/characters/yae/portrait/Yae.glb',28,49*MiB),'48 MiB',base,[one,two])
  bad(fake('design/qa/new.json',29,1,'blob','120000'),'regular')
  const moved={...oldMother,path:'design/characters/yae/new-name.blend'}
  bad(moved,'editable',map(oldMother))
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
    put('dist/art/cast/Test-Field.glb','identical reduced fixture')
    put('design/characters/test/blender/Test-Field.glb','identical reduced fixture')
    git('add','-f','-A')
    git('commit','-qm','runtime and approved packaging input')
    const live=git('rev-parse','HEAD').trim()
    assert.deepEqual(diffPolicy([localManifest(prev)],localManifest(live),{sizeOf:localSize}),[])
    git('mv',oldMother.path,'design/characters/yae/Renamed.blend1')
    put('design/qa/big.html',Buffer.alloc(512*1024+1))
    put('design/characters/test/review/board.png','inert fixture only')
    git('add','-f','-A')
    git('commit','-qm','prohibited fixture')
    const realErrors=diffPolicy([localManifest(live)],localManifest('HEAD'),{sizeOf:localSize})
    assert.deepEqual(realErrors.map(e=>e.path).sort(),['design/characters/test/review/board.png','design/characters/yae/Renamed.blend1','design/qa/big.html'])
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
    console.log('Runtime asset policy comparison (metadata only): '+pins.base+' -> '+pins.head)
    logResult(await githubComparison(pins,apiClient(env),localTree))
    return
  }
  if(args.length===4&&args[0]==='--base'&&args[2]==='--head'){
    const [base,head]=[args[1],args[3]].map(ref=>validSha(git('rev-parse','--verify',ref+'^{commit}').trim(),'local commit'))
    logResult(diffPolicy([localManifest(base)],localManifest(head),{label:'local result',sizeOf:localSize}))
    return
  }
  throw Error('Usage: node check-runtime-assets.mjs --self-test | --github | --base <commit> --head <commit>')
}
export {comparisonPins,githubComparison,diffPolicy,makeManifest,policyReason}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
