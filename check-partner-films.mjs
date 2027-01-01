import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {DataUtils} from './dist/vendor/three.js'
import {partnerFilm} from './dist/partner-films.js'

function header(file){
  const bytes=gunzipSync(readFileSync('dist/art/'+file))
  const start=4+bytes.readUInt32LE()
  return {...JSON.parse(bytes.toString('utf8',4,start)),body:bytes.subarray(start)}
}
const thorn=header('thorns/Flurry.bin'),lion=header('fujino-oath.bin')
// Match the two cuts made by lionOath before its first draw.
const rows=lion.frames,at=f=>rows.findIndex(row=>row[3]>=f)
const apex=at(lion.impacts[4]+11)
rows.splice(apex,rows.findIndex((row,i)=>i>apex&&!row[7])-apex)
const final=at(lion.final)
rows.splice(final+1,rows.findIndex(row=>row[3]>lion.final)-final-1)
// Independent reference from the two six-shot reaction sequences. The
// only remaining source marker is the same finisher reaching the ground.
const waves=[285,292,296,300,303,310,317,322,326,329,332,337]
// Check the packed camera-relative translations against the sentinel's
// torso, including two near misses before the first reaction.
const {body,track:[offset,size]}=thorn
const track=new Float32Array(body.buffer,body.byteOffset+offset,size/4)
for(const frame of [277,281,...waves]){
  const at=14*frame
  let nearest=Infinity,inside=0
  for(const [,count,start] of thorn.frames[frame])for(let k=0;k<count;k++){
    const delta=i=>DataUtils.fromHalfFloat(body.readUInt16LE(2*(start+16*k+12+i)))+track[at+i]-track[at+7+i]
    const d=Math.hypot(delta(0),delta(1)-2.35*.53,delta(2))
    nearest=Math.min(nearest,d)
    if(d<1.3)inside++
  }
  assert(frame<285?nearest>2&&inside===0:nearest<.4&&inside>=14,'sword wave '+frame)
}
const sword=[188,204,...waves,363,373,381,389,403,422,431,443,460,533]
assert.deepEqual(thorn.hits,[...sword,637])
assert.deepEqual(lion.impacts.map(at),[139,195,241,285,366,531,548,572])
assert.deepEqual(lion.blasts.map(at),[582,593,604,615,626])
const counts={tsubaki:[3,12,24],fujino:[6,8,8]}
const source={
  fujino:[at(lion.blasts.at(-1))+230,lion.impacts.map(at)],
  tsubaki:[thorn.frames.length,sword]
}
for(const [id,[length,hits]] of Object.entries(source)){
  const full=partnerFilm(id,3)
  assert.deepEqual(full.cues.map(c=>c.frame),hits)
  assert.equal(full.duration,length/full.fps)
  let prior=0
  for(const level of [1,2,3]){
    const {frameAt,duration,cues,segments,fps}=partnerFilm(id,level)
    assert.equal(cues.length,counts[id][level-1])
    assert.deepEqual(cues.filter(c=>c.move==='swordWave').map(c=>c.at),
      id==='tsubaki'&&level===3?waves.map(f=>f/30):[])
    if(id==='fujino'&&level<3){
      assert.deepEqual(cues.map(c=>c.frame),level===1?[139,195,241,285,366,572]:[139,195,241,285,366,531,548,572])
      assert.deepEqual(segments.map(s=>[s.first,s.last]),level===1?[[0,388],[564,579],[580,588],[609,715]]:[[0,715]])
      const wall=segments.at(-1)
      const landing=wall.start+(626-wall.first)/(fps*wall.speed)
      assert.equal(frameAt(landing),626)
      assert.equal(frameAt(landing-1e-5),625)
      const flight=landing-cues.at(-1).at
      assert(Math.abs(flight-(level===1?8/60+26/99:.9))<1e-6)
    }
    assert(duration>prior)
    prior=duration
    if(level===1)assert(Math.abs(duration/full.duration-1/3)<.05)
    assert.equal(frameAt(-.01),null)
    assert.equal(frameAt(duration),null)
    assert.equal(frameAt(duration-1e-6),id==='fujino'&&level<3?715:length-1)
    const kept=[]
    for(const s of segments){
      assert.equal(frameAt(s.start),s.first)
      for(let i=s.first;i<=s.last;i++){
        assert.equal(frameAt(s.start+(i-s.first+.5)/(fps*s.speed)),i)
        if(hits.includes(i))kept.push(i)
      }
    }
    assert.deepEqual(cues.map(c=>frameAt(c.at)),kept)
    assert.equal(new Set(kept).size,kept.length)
    console.log(id,level,duration.toFixed(3),kept)
  }
}
// New gameplay contact clocks are tied to the existing retargeted landing
// and late particle/camera burst, not a new frame, replay, or altered film.
assert(track[636*14+8]-track[637*14+8]>6)
const blast=637+23,particles=f=>thorn.frames[f].reduce((n,[,count])=>n+count,0)
assert(blast===660&&thorn.shakes.some(([f])=>f===blast)&&thorn.blur.some(([f])=>f===blast))
assert(particles(blast)>particles(blast-1)&&particles(blast+4)>particles(blast))
for(const id of ['tsubaki','fujino'])for(const level of [1,2,3]){
  const show=partnerFilm(id,level),live=partnerFilm(id,level,true)
  assert.deepEqual(live.segments,show.segments)
  assert.equal(live.duration,show.duration)
  const extended=id==='tsubaki'&&level===3
  assert.deepEqual(live.cues,extended?[...show.cues,
    {frame:637,move:'groundImpact',strength:'heavy',at:637/30},
    {frame:blast,move:'finishBlast',strength:'heavy',at:blast/30}]:show.cues)
  for(const c of live.cues)assert.equal(live.frameAt(c.at),c.frame)
}
for(const level of [0,4,1.5,'1'])assert.throws(()=>partnerFilm('tsubaki',level),RangeError)
assert.throws(()=>partnerFilm('other',1),RangeError)
