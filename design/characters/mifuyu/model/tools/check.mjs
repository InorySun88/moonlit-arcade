import {decode,profile,vertex,cm,V,rounded} from './measure.mjs'
import {Quaternion,Ray,Triangle,Line3} from 'three'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import {gunzipSync} from 'node:zlib'
import {grip,hook,seated,tip,nock,span,rest,arrowLength,shafts} from '../archery.mjs'
import {triangles,crossing,separate} from './crossings.mjs'
import {clips,fps,substeps} from './takes.mjs'

const home=path.resolve(import.meta.dirname,'..'),dir=path.resolve(process.argv[2]||home)
const dense=process.argv.includes('--dense')
const budget=JSON.parse(fs.readFileSync(path.join(dir,'budget.json')))
const report={original:profile(await decode(path.join(home,'Mifuyu.glb')))}
const read=f=>fs.readFileSync(path.join(dir,f))
assert.equal(budget.master.fps,fps)
assert.deepEqual(budget.master.substeps,substeps)
assert.deepEqual(budget.master.clips.map(([name,a,b])=>[name,b-a]),Object.entries(clips))
assert(budget.master.quads/budget.master.faces>.8)

// Check the *delivered* buffers and the copies in the two file:// viewers.
for(const [page,keys] of [['compare',['original','portrait','field']],['field',['field']]]){
  const html=read(page+'.html').toString()
  const marker='<script id="payload" type="application/json">'
  assert(html.includes(marker))
  const json=html.slice(html.indexOf(marker)+marker.length)
  const data=JSON.parse(json.slice(0,json.indexOf('</script>')))
  assert.deepEqual(data.budget,budget)
  for(const k of keys){
    const file=budget[k].file
    const bytes=k==='original'?fs.readFileSync(path.join(home,file)):read(file)
    assert(bytes.equals(gunzipSync(Buffer.from(data[k],'base64'))),page+' embeds a different '+file)
  }
  if(page==='compare'){
    assert.deepEqual(Object.keys(data.legacy.frames),['Walk','Run','Aim'])
    assert(data.drawings.length===4&&data.drawings.every(d=>d.src.startsWith('data:image/jpeg;base64,')))
  }
  else assert(!data.original&&!data.portrait)
}

async function verifyFile(record,actor,far){
  const bytes=read(record.file)
  assert.equal(bytes.length,record.bytes)
  const {issues}=await validator.validateBytes(new Uint8Array(bytes),{maxIssues:50})
  assert.equal(issues.numErrors+issues.numWarnings,0,record.file+' Validator')
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  assert.equal(doc.skins.length,1)
  assert.equal(doc.skins[0].joints.length,46)
  assert(doc.buffers.length===1&&!doc.buffers[0].uri)
  assert.equal(doc.images.length,12)
  assert(doc.images.some(i=>i.name==='c04-boots.png'))
  assert(doc.images.some(i=>i.name==='c02-bracers.png'))
  assert(doc.images.every(t=>!t.uri&&t.bufferView!==undefined))
  assert.equal(doc.images.length,record.maps)
  assert.equal(doc.skins[0].joints.length,record.bones)
  assert.equal(record.errors+record.warnings,0)
  assert.deepEqual(record.actions,Object.keys(clips))
  assert.equal(actor.b.Qixue.parent,actor.b.left_hand)
  assert.equal(actor.b.Quiver.parent,actor.b.pelvis)
  assert.equal(actor.b.GreyArrow.parent,actor.b.Origin)
  for(const k of shafts.slice(0,2))assert.equal(actor.b[k].parent,actor.b.Quiver)
  const meshes=Object.values(actor.b).filter(o=>o.isSkinnedMesh)
  let total=0,weapon=0,vertices=0
  for(const m of meshes){
    const {position,skinIndex,skinWeight,uv}=m.geometry.attributes
    const count=m.geometry.index.count/3
    total+=count
    if(m.userData.gear)weapon+=count
    vertices+=position.count
    assert.equal(skinWeight.itemSize,4)
    for(let i=0;i<position.count;i++){
      let sum=0
      for(let j=0;j<4;j++){
        const w=skinWeight.getComponent(i,j)
        assert(w>=0&&skinIndex.getComponent(i,j)<46)
        sum+=w
      }
      assert(Math.abs(sum-1)<1e-5,m.name+' weights')
    }
    if(m.material.map){
      assert(uv&&uv.count===position.count,m.name+' UV')
      for(const read of [i=>uv.getX(i),i=>uv.getY(i)]){
        const a=Array.from({length:uv.count},(_,i)=>read(i))
        assert(Math.max(...a)-Math.min(...a)>.01,m.name+' collapsed UV')
      }
    }
    assert.equal(actor.parts.filter(p=>p.m===m).reduce((n,p)=>n+p.len,0),count*3)
  }
  assert.equal(record.triangles,total)
  assert.equal(record.weapon,weapon)
  assert.equal(record.body,total-weapon)
  assert.equal(record.vertices,vertices)
  assert.equal(record.primitives,meshes.length)
  assert.equal(record.bodyPrimitives,meshes.filter(m=>!m.userData.gear).length)
  assert(total<=(far?50000:100000)&&record.body<=(far?41000:82000)&&meshes.length<=25)
  assert(bytes.length<=(far?4800000:8000000))
  assert.deepEqual(actor.animations.map(a=>a.name),Object.keys(clips))
  for(const clip of actor.animations){
    assert(Math.abs(clip.duration-clips[clip.name]/fps)<.00001)
    const q=clip.tracks.filter(t=>t.name.endsWith('.quaternion'))
    assert.equal(q.length,record.bones)
    for(const {values:v} of q)for(let i=0;i<v.length;i+=4){
      const a=new Quaternion().fromArray(v,i)
      assert(Math.abs(a.length()-1)<1e-5)
      if(i)assert(a.dot(new Quaternion().fromArray(v,i-4))>0)
    }
  }
}

function sameRig(first,second){
  const a=first.b.Skin.skeleton,b=second.b.Skin.skeleton
  const names=s=>s.bones.map(o=>[o.name,o.parent.name])
  assert.deepEqual(names(a),names(b))
  assert.deepEqual(a.boneInverses,b.boneInverses)
  for(const [i,clip] of first.animations.entries()){
    const tracks=second.animations[i].tracks
    assert.equal(clip.tracks.length,tracks.length)
    for(const [j,t] of clip.tracks.entries()){
      assert.equal(t.name,tracks[j].name)
      assert.deepEqual(t.times,tracks[j].times)
      assert.deepEqual(t.values,tracks[j].values)
    }
  }
}

const shape=(m,key)=>m.morphTargetInfluences[m.morphTargetDictionary[key]]
const at=(part,i)=>vertex(part.m,part.start+i)
const digits=(parts,hand)=>Array.from({length:5},(_,i)=>parts.find(p=>p.name===hand+'Digits '+(i+1)))
function fingerDistances(pads,target,distance){
  const inv=target.matrixWorld.clone().invert()
  return pads.map(p=>{
    let min=Infinity
    for(let i=0;i<p.n;i++){
      const point=at(p,i).multiplyScalar(.01).applyMatrix4(inv).multiplyScalar(100)
      min=Math.min(min,distance(point))
    }
    return min
  })
}

function touch(parts,i){
  const digit=digits(parts,'Release')[0]
  const vane=parts.find(p=>p.label===shafts[i]+' | '+(i===2?'Weathered':'Fresh')+' vanes')
  const feather=Array.from({length:vane.n},(_,i)=>at(vane,i))
  const pad=Array.from({length:digit.n},(_,i)=>at(digit,i))
  let min=Infinity
  const g=vane.m.geometry.index.array,t=new Triangle(),q=V()
  for(let k=vane.first;k<vane.first+vane.len;k+=3){
    t.set(...[0,1,2].map(j=>feather[g[k+j]-vane.start]))
    for(const p of pad)min=Math.min(min,t.closestPointToPoint(p,q).distanceToSquared(p))
  }
  return Math.sqrt(min)
}

function inspect(actor,clip){
  const {b,parts,play,sample}=actor
  const {Qixue,GreyArrow,Quiver,left_hand,right_hand}=b
  const name=clip.name,feather=name==='Feather',aim=name==='Aim',gait=name==='Walk'||name==='Run'
  const hz=120*(budget.master.substeps[name]||1)
  const cycles=Math.round(clip.duration*hz),indices=digits(parts,'Release')
  const boots=b.Outsole,sole=[[],[]],pos=boots.geometry.attributes.position
  for(let j=0;j<pos.count;j++)if(pos.getY(j)<.051)sole[+(pos.getX(j)>0)].push(j)
  const prior=[],p=V(),values={},when={},marks=[0,0],landed=[]
  const stride=name==='Walk'?158.5:274
  let time=0,lastPull=0,flight=0,meshes=0
  function record(key,value,min=false,label=''){
    assert(Number.isFinite(value),key)
    if(!(key in values)||(min?value<values[key]:value>values[key])){
      values[key]=value
      when[key]=[+time.toFixed(4),label]
    }
  }
  play(clip)
  const gripGaps=fingerDistances(digits(parts,'Bowhand'),Qixue,p=>Math.hypot(p.x,p.z)-1.44)
  const taps=feather?[116,167,217].map((tick,i)=>{sample(tick/96);return touch(parts,i)}):
    name==='Lineup'?[touch(parts,2)]:undefined
  const strings=parts.filter(p=>p.name.endsWith(' Hemp'))
  const shelf=parts.find(p=>p.name==='Shelf')
  assert.equal(strings.length,2)
  assert(shelf?.n>2)
  for(const track of clip.tracks){
    const a=track.values,n=track.getValueSize()
    assert.equal(track.times.length,1+cycles/2)
    for(let j=0;j<n;j++)assert(Math.abs(a[j]-a[a.length-n+j])<.0001,name+' loop '+track.name)
  }
  for(let i=0;i<=cycles;i++){
    time=i/hz
    sample(i===cycles?0:time)
    const arrow=cm(GreyArrow),point=cm(GreyArrow,V(0,0,arrowLength))
    const notch=cm(b.UpperString,V(0,100)),pull=shape(b.Bow,'Flex')
    record('grip',cm(left_hand,grip).distanceTo(cm(Qixue)))
    record('join',notch.distanceTo(cm(b.LowerString,V(0,100))))
    record('notch',notch.distanceTo(cm(Qixue,nock(pull))))
    for(const part of strings){
      const start=cm(b[part.name.split(' ')[0]+'Tip'])
      // Inspect the actual skinned cylinder ends, including the two centres.
      let a=Infinity,z=Infinity
      for(let k=0;k<part.n;k++){
        const v=at(part,k),r=v.distanceTo(start),s=v.distanceTo(notch)
        a=Math.min(a,r);z=Math.min(z,s)
        assert(Math.min(r,s)<.09)
      }
      record('stringEnds',Math.max(a,z))
    }
    for(const [s,id] of [[-1,'Lower'],[1,'Upper']]){
      const end=cm(b[id+'Tip'])
      record('length',Math.abs(end.distanceTo(notch)-(span-s*rest)))
      record('tip',end.distanceTo(cm(b[id+'String'])))
      record('limb',end.distanceTo(cm(Qixue,tip(s,pull))))
    }
    if(feather){
      if(time>1.01&&time<3.91)assert(shape(b.Portrait,'Blink')>.996)
      if(time>7.5&&time<8.2)assert(pull>.999)
      if(time<5.99||time>10.12)assert(pull<1e-5)
      if(time>8.22&&time<10)assert(pull<=lastPull+.0001)
    }else if(!aim)assert(pull<1e-5)
    record('draw',pull)
    record('unload',lastPull-pull)
    lastPull=pull
    if(aim||feather&&time>=6.04&&time<=9.98){
      record('nock',arrow.distanceTo(notch))
      const axis=new Line3(arrow,point)
      let gap=Infinity
      for(let j=0;j<shelf.n;j++){
        const q=at(shelf,j)
        gap=Math.min(gap,q.distanceTo(axis.closestPointToPoint(q,true,p)))
      }
      record('shelfAxisMin',gap,true)
      record('shelfAxisMax',gap)
    }else assert(pull<.0001)
    if(aim||feather&&time>=2.97&&time<=12.01){
      record('pinch',cm(right_hand,hook).distanceTo(arrow))
      if(i%5===0){
        const g=fingerDistances(indices,GreyArrow,p=>Math.hypot(p.x,p.y,Math.min(0,p.z))-.28)
        record('free',Math.min(g[2],g[3]),true)
        record('compression',-Math.min(...g))
        record('index',g[0])
      }
    }
    if(!aim&&(!feather||time<2.94||time>12.07))record('quiver',cm(Quiver,seated(2).base).distanceTo(arrow))
    const heights=sole.map((list,j)=>{
      let low=Infinity
      for(const k of list)low=Math.min(low,vertex(boots,k,p).y)
      if(i<cycles&&low<.18)marks[j]++
      if(gait){
        // At flat plant (heel and toe both touching), compare ankle travel
        // against the distance the castle moves over this part of the stride.
        const ankle=cm(b[j?'left_foot':'right_foot'])
        if(Math.abs(ankle.y-9.3)<.12&&Math.abs(low)<.08){
          ankle.z+=i/cycles*stride
          if(landed[j])record('plantDrift',Math.hypot(ankle.x-landed[j].x,ankle.z-landed[j].z))
          else landed[j]=ankle
        }else landed[j]=null
      }
      return low
    })
    const floor=Math.min(...heights)
    if(i<cycles&&floor>.18)flight++
    record('lowest',floor,true)
    record('air',floor)
    if(!gait)record('stance',Math.max(...heights))
    for(const [k,joint] of b.Skin.skeleton.bones.entries()){
      const q=joint.getWorldQuaternion(new Quaternion()).normalize()
      if(prior[k])record('degrees',q.angleTo(prior[k])*180/Math.PI,false,joint.name)
      prior[k]=q
    }
    for(const hand of [left_hand,right_hand]){
      const d=cm(hand).sub(cm(hand.parent))
      record(hand.name,d.angleTo(V(0,-1,0).applyQuaternion(hand.getWorldQuaternion(new Quaternion())))*180/Math.PI)
    }
    if(i<cycles&&i%(hz/24)===0)clearance(parts,b,notch,arrow,point,record)
    if(i<cycles){
      const standard=i%(hz/(gait?120:12))===0
      if(standard||dense)separate(parts,name,time)
      if(standard)meshes++
      // The optional denser sweep must not change the stored reference values.
      if(dense&&i%(hz/24))clearance(parts,b,notch,arrow,point,key=>{
        assert.notEqual(key,'pierced',name+' '+time+'s shaft or cord')
      })
    }
  }
  if(feather)for(const t of [412/96,1070/96]){
    sample(t)
    const p=GreyArrow.localToWorld(V(0,0,arrowLength*.01))
    assert(Quiver.worldToLocal(p).y>.02)
  }
  if(process.env.TRACE)console.log(name,rounded(values),when)
  for(const [k,limit] of Object.entries({grip:.001,join:.005,notch:.005,stringEnds:.005,
    length:.006,tip:.001,limb:.003,unload:.015,degrees:3.6,left_hand:52,right_hand:53})){
    assert(values[k]<=limit,name+' '+k+' '+values[k]+' at '+when[k])
  }
  assert(!('pierced' in values)&&values.cord_clear>1&&values.shaft_clear>.6,name+' line clearance '+when.pierced)
  assert(gripGaps.every(d=>Math.abs(d)<.075),name+' five fingers')
  if(taps)assert(taps.every(d=>d<.08),name+' feather contact '+taps)
  if(!aim)assert(values.quiver<.005,name+' seat')
  if(aim||feather){
    assert(values.shelfAxisMin>.25&&values.shelfAxisMax<.33,name+' arrow rest')
    assert(values.draw>=(feather?.999:.94)&&values.nock<.02&&values.pinch<.02,name+' nock and pinch')
    assert(values.index<.2&&values.compression<.1&&values.free>.25,name+' fingers')
  }
  assert(values.lowest>-.08,name+' sole '+values.lowest)
  if(gait){
    assert(marks[0]===marks[1]&&marks[0]>cycles*.29&&marks[0]<cycles*.65)
    assert(values.plantDrift<.35,name+' planted foot '+values.plantDrift)
    if(name==='Run')assert(flight>cycles*.21&&flight<cycles*.42&&values.air>4&&values.air<7)
    else assert.equal(flight,0)
  }else assert(values.stance<.02)
  return {...values,gripGaps,taps,marks,flight,hz,samples:cycles,meshes}
}
// Test actual posed triangles, not just the arrows' bone origins. The index
// and thumb touching the nock and the padded shelf are intentional contacts.
function line(a,b){
  const dir=b.clone().sub(a),length=dir.lengthSq(),ray=new Ray(a,dir.normalize()),hit=V()
  return {ray,hit,length}
}
const vertices=[],hitVector=V()
function clearance(parts,b,notch,arrow,point,record){
  const paths=[line(notch,cm(b.UpperTip)),line(notch,cm(b.LowerTip)),line(arrow,point)]
  for(const {name,m,start,n,first,len} of parts){
    if(!/^(Face|Mantle|Crown|Gather|Temple|Fringe|Flyaways|Plait|Tail|Helix|Do|Strap|Underfold|Kosode|Belt|Skirt|YugakeGuard|Pleats\.|Bowhand|Boots)/.test(name))continue
    let cord=Infinity,shaft=Infinity
    for(let i=start;i<start+n;i++){
      const p=vertex(m,i,vertices[i]??=V())
      for(let j=0;j<paths.length;j++){
        const {ray,length}=paths[j]
        const q=hitVector.copy(p).sub(ray.origin),d=q.dot(ray.direction)
        const gap=d<0?q.lengthSq():d*d>length?q.addScaledVector(ray.direction,-Math.sqrt(length)).lengthSq():Math.max(0,q.lengthSq()-d*d)
        if(j===2)shaft=Math.min(shaft,gap)
        else cord=Math.min(cord,gap)
      }
    }
    record('cord_clear',Math.sqrt(cord),true,name)
    record('shaft_clear',Math.sqrt(shaft),true,name)
    const ids=m.geometry.index.array
    for(let i=first;i<first+len;i+=3){
      const a=vertices[ids[i]],v=vertices[ids[i+1]],c=vertices[ids[i+2]]
      for(const {ray,hit,length} of paths){
        if(ray.intersectTriangle(a,v,c,false,hit)&&ray.origin.distanceToSquared(hit)<length){
          record('pierced',0,true,name)
        }
      }
    }
  }
}

let first
for(const key of ['portrait','field']){
  const record=budget[key]
  const file=path.join(dir,record.file)
  const actor=await decode(file)
  await verifyFile(record,actor,key==='field')
  if(first)sameRig(first,actor)
  else first=actor
  const pose=profile(actor),takes={}
  assert(Math.abs(pose.heads-7.63)<.025&&Math.abs(pose.height-report.original.height)<.1)
  assert(Math.abs(pose.percent-12.9)<.12&&pose.back<6.6&&Math.abs(pose.upper)<.25)
  assert(Math.abs(pose.gap-report.original.gap)<.16)
  for(const [i,p] of pose.ears.entries())assert(V(...p).distanceTo(V(...report.original.ears[i]))<.65)
  for(const [i,p] of pose.shoulders.entries())assert(V(...p).distanceTo(V(...report.original.shoulders[i]))<.25)
  const bare=pattern=>triangles(actor.parts,pattern)
  assert.equal(crossing(bare(/Pleats.L/),bare(/Pleats.R/)).length,0)
  assert.equal(crossing(bare(/Pleats/),bare(/Boots|Gaiters|Skirt/)).length,0)
  for(const clip of actor.animations){
    const d=takes[clip.name]=inspect(actor,clip)
    console.log(key,clip.name,d.samples+' samples, '+(dense?d.samples:d.meshes)+' mesh poses, lowest '+(d.lowest*10).toFixed(3)+' mm')
  }
  report[key]={pose,takes}
  console.log(key,rounded(takes.Feather.gripGaps),rounded(takes.Feather.taps))
}
if(process.argv.includes('--record'))fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(rounded(report),null,2)+'\n')
else assert.deepEqual(rounded(report),JSON.parse(read('checks.json')))
console.log('Both tiers, bindings, motion tracks, contacts, motion clearances and offline payloads passed.')
