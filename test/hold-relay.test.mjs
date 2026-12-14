import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import * as story from '../dist/hold-story.mjs'
import {cloudPrompt} from '../engine.mjs'

const base={film:'hold',kind:'video',status:'ready',duration:4,frame:{src:story.hold.src,time:103},joinTime:story.hold.join}
const clip=(i,more={})=>{
 const id=i.toString().repeat(32)
 return {...base,id,run:id,at:i,asset:'art/'+id+'.mp4',...more}
}
const carpet=clip(1),trunk=clip(2)

test('newest rescue is a prequel: trunk to carpet, one final exit, original clips unchanged',()=>{
 const order=story.rescueSequence([trunk,carpet])
 assert.deepEqual(order.map(x=>x.id),[trunk.id,carpet.id])
 assert.equal(order[0].outFrame,62)
 assert.equal(order[1].inFrame,33)
 assert.equal(order[1].outFrame,undefined)
 assert.deepEqual(story.rescueSequence([trunk]),[trunk])
 assert.equal(carpet.outFrame,undefined)
 assert.equal(trunk.inFrame,undefined)
 const next=clip(3,{before:trunk.id})
 assert.deepEqual(story.rescueSequence([next,trunk]),[next,trunk])
 const three=story.rescueSequence([next,trunk,carpet])
 assert.deepEqual(three.map(x=>x.id),[next.id,trunk.id,carpet.id])
 assert.equal(three[1].inFrame,undefined)
 assert.equal(three[1].outFrame,62)
 assert.equal(three[2].inFrame,33)
 assert.deepEqual(story.rescueFrom(trunk,[carpet,next,trunk]),order)
 assert.deepEqual(story.rescueFrom(carpet,[carpet,next,trunk]),[carpet])
})
test('only a completed shot on the same cut supplies the next cue; unfinished work cannot be leapfrogged',()=>{
 assert.equal(story.precedingRescue([trunk,carpet,clip(3,{status:'failed'})]).id,trunk.id)
 assert.equal(story.precedingRescue([clip(1,{status:'failed'}),clip(2,{film:'lotus'}),clip(3,{joinTime:40.25})]),undefined)
 assert.throws(()=>story.precedingRescue([carpet,clip(2,{status:'pending'})]),/busy/)
 assert.throws(()=>story.precedingRescue([carpet,clip(2,{status:'uncertain'})]),/busy/)
})
test('prequel starts at the fall and ends on the old first frame, no second bird landing',{skip:!fs.existsSync('dist/'+story.hold.src)},async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'hold-after-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 process.env.FILM_DATA=root
 const {submitShot}=await import('../jobs.mjs')
 const {frameJPEG}=await import('../continuity.mjs')
 const file=path.join(root,carpet.id+'.mp4')
 execFileSync('ffmpeg',['-nostdin','-v','error','-f','lavfi','-i','testsrc2=size=640x360:rate=24','-frames:v','33','-c:v','libx264',file])
 const following={asset:carpet.asset}
 const request=cloudPrompt('巨大的象鼻',{film:'hold',duration:7,before:carpet.id})
 assert.match(request,/尾帧.*下一段.*首帧/)
 assert.match(request,/象鼻/)
 assert.match(request,/7秒/)
 assert.match(request,/禁止生成bgm/)
 assert.doesNotMatch(request,/落在大鹏的背上/)
 const send=async(_,payload)=>{
  const [,first,last]=payload.content
  assert.deepEqual(payload.content.slice(1).map(x=>x.role),['first_frame','last_frame'])
  assert.equal(first.image_url.url,'data:image/jpeg;base64,'+fs.readFileSync('production/hold-refs/6.jpg').toString('base64'))
  assert.equal(last.image_url.url,await frameJPEG(file,0))
  assert.equal(payload.duration,7)
  assert.equal(payload.generate_audio,true)
  assert.equal(payload.ratio,'adaptive')
  return {id:'mock-id'}
 }
 assert.equal(await submitShot(request,base.frame,base.joinTime,send,{following,duration:7}),'mock-id')
})
