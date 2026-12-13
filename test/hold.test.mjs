import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {hold,chapterAt,chapters,stageSize} from '../dist/hold-story.mjs'
import {cloudDirector,cloudPrompt} from '../engine.mjs'
import {submitShot} from '../jobs.mjs'
import {createService} from '../server.mjs'

test('one bridge handoff, before the camera cuts to a side view',()=>{
 assert.equal(hold.time,849/24)
 assert.equal(chapters.length,6)
 assert.equal(chapterAt(0).key,'theft')
 assert.equal(chapterAt(28).key,'bridge')
 assert.equal(chapterAt(hold.time).key,'fall')
 assert.equal(chapterAt(44).title,'金翼归城')
 for(const t of [NaN,null,-1,46.375,Infinity])assert.equal(chapterAt(t),undefined)
 assert.deepEqual(hold.points,{hand:[1453,703],lamp:[668,459],eyes:[1091,298]})
 for(const [w,h] of [[1920,1080],[390,844],[812,375],[1440,920]]){
  const s=stageSize(w,h)
  assert.ok(Math.abs(s.width-s.height*16/9)<0.001)
  for(const [x,y] of Object.values(hold.points)){
   assert.ok(Math.abs((x/1920-.5)*s.width)<w/2-20)
   assert.ok(Math.abs((y/1080-.5)*s.height)<h/2-20)
  }
 }
})
test('private master preserves every frame and has playable audio',{skip:!existsSync('dist/media/cloudhold.mp4')},()=>{
 const {streams:[v,a]}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','dist/media/cloudhold.mp4']))
 assert.deepEqual([v.width,v.height,v.r_frame_rate,v.nb_frames,a.codec_name],[1920,1080,'24/1','1113','aac'])
 assert.ok(existsSync('dist/media/cloudview.jpg'))
})
test('branch request carries identical first and last JPEG without paying',{skip:!existsSync('dist/media/cloudhold.mp4')},async()=>{
 const send=async (_,payload)=>{
  const [,first,last]=payload.content
  assert.equal(first.role,'first_frame')
  assert.equal(last.role,'last_frame')
  assert.ok(first.image_url.url.startsWith('data:image/jpeg;base64,'))
  assert.ok(first.image_url.url===last.image_url.url)
  assert.equal(payload.duration,4)
  return {id:'offline-test'}
 }
 assert.equal(await submitShot('白鲸',hold,hold.time,send),'offline-test')
 await assert.rejects(submitShot('白鲸',{...hold,time:31},hold.time,send),/invalid_frame/)
})
test('new private cut has a separate entry, no requests from other frames',async t=>{
 const service=createService({access:'',secure:false})
 await new Promise(r=>service.listen(0,'127.0.0.1',r))
 t.after(()=>service.close())
 const url='http://127.0.0.1:'+service.address().port+'/'
 assert.match(await (await fetch(url+'?film=hold')).text(),/id="master"/)
 assert.doesNotMatch(await (await fetch(url+'?film=six')).text(),/id="master"/)
 for(const [film,time,src] of [['hold',32,hold.src],['lotus',hold.time,hold.src],['hold',hold.time,'media/lotus.mp4']]){
  const res=await fetch(url+'api/render',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({state:{film,time},reel:'9'.repeat(32),kind:'video',prompt:'白鲸',frame:{src,time},confirm:true})})
  assert.equal(res.status,400)
 }
})
test('dialogue and branch use the new costume and return to the held frame',async()=>{
 const prompt=cloudPrompt('白鲸',{film:'hold',from:'fall'})
 assert.match(prompt,/白鲸/)
 assert.match(prompt,/同一帧/)
 assert.doesNotMatch(prompt,/红巾/)
 await cloudDirector({film:'hold',act:'云海失重',memories:['握紧莲花灯']},'接住他',async(_,body)=>{
  assert.match(body.messages[0].content,/额印/)
  assert.match(body.messages[1].content,/握紧莲花灯/)
  return {choices:[{message:{content:JSON.stringify({line:'灯亮了'})}}]}
 })
})
