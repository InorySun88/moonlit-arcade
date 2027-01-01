import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {partnerFilm} from './dist/partner-films.js'

function header(file){
  const bytes=gunzipSync(readFileSync('dist/art/'+file))
  return JSON.parse(bytes.toString('utf8',4,4+bytes.readUInt32LE()))
}
const thorn=header('thorns/Flurry.bin'),lion=header('fujino-oath.bin')
// Match the two cuts made by lionOath before its first draw.
const rows=lion.frames,at=f=>rows.findIndex(row=>row[3]>=f)
const apex=at(lion.impacts[4]+11)
rows.splice(apex,rows.findIndex((row,i)=>i>apex&&!row[7])-apex)
const final=at(lion.final)
rows.splice(final+1,rows.findIndex(row=>row[3]>lion.final)-final-1)
const source={
  fujino:[at(lion.blasts.at(-1))+230,lion.impacts.map(at)],
  tsubaki:[thorn.frames.length,thorn.hits.filter(i=>i<277||i>=347&&i<=533)]
}
for(const [id,[length,hits]] of Object.entries(source)){
  const full=partnerFilm(id,3)
  assert.deepEqual(full.cues.map(c=>c.frame),hits)
  assert.equal(full.duration,length/full.fps)
  let prior=0
  for(const level of [1,2,3]){
    const {frameAt,duration,cues,segments,fps}=partnerFilm(id,level)
    assert(duration>prior)
    prior=duration
    assert(Math.abs(duration/full.duration-level/3)<.05)
    assert.equal(frameAt(-.01),null)
    assert.equal(frameAt(duration),null)
    assert.equal(frameAt(duration-1e-6),length-1)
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
for(const level of [0,4,1.5,'1'])assert.throws(()=>partnerFilm('tsubaki',level),RangeError)
assert.throws(()=>partnerFilm('other',1),RangeError)
