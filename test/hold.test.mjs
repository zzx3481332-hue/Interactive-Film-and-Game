import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {hold,chapterAt,chapters,stageSize} from '../dist/hold-story.mjs'
import {cloudDirector,cloudPrompt} from '../engine.mjs'
import {submitShot} from '../jobs.mjs'
import {createService} from '../server.mjs'

test('separate rolling limits, single rescue ticket and global pending guard',async()=>{
 const {checkQuota,renderID}=await import('../jobs.mjs')
 const cut={ticket:'1'.repeat(64)}
 const frame={src:hold.src,time:hold.fall}
 assert.equal(renderID('video','a',frame,cut),renderID('video','b',frame,cut))
 assert.notEqual(renderID('video','a',frame,cut),renderID('video','a',frame,{ticket:'f'.repeat(64)}))
 const old=Array(6).fill({kind:'video',status:'ready'})
 const current=old.map(j=>({...j,cut}))
 assert.doesNotThrow(()=>checkQuota(old,'video',cut))
 assert.doesNotThrow(()=>checkQuota(current,'video'))
 assert.throws(()=>checkQuota(current,'video',cut),/limit/)
 assert.throws(()=>checkQuota(old,'video'),/limit/)
 assert.throws(()=>checkQuota([{kind:'video',status:'pending'}],'video',cut),/busy/)
})
test('one bridge handoff, before the camera cuts to a side view',()=>{
 assert.equal(hold.time,849/24)
 assert.equal(chapters.length,6)
 assert.deepEqual(hold.takes,{hand:'media/touch1.mp4',lamp:'media/touch2.mp4',eyes:'media/touch3.mp4'})
 assert.equal(hold.fall,954/24)
 assert.equal(hold.join,966/24)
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
test('three supplied clips retain their original rates, frames and audio',{skip:!existsSync('dist/media/cloudhold.mp4')},()=>{
 for(const [i,src] of Object.values(hold.takes).entries()){
  const {streams:[video,audio]}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','dist/'+src]))
  assert.deepEqual([video.width,video.height,Number(video.nb_frames),audio?.codec_name,video.r_frame_rate],
   i===2?[1920,1080,900,undefined,'60/1']:[1280,720,[240,288][i],'aac','24/1'])
 }
})
test('the main timeline always stops at the rescue gate',async()=>{
 const {checkpoint,eyeOpen}=await import('../dist/hold-story.mjs')
 assert.equal(checkpoint(43,false),'held')
 assert.equal(checkpoint(43,true),'rescue')
 assert.equal(checkpoint(39,true),null)
 assert.equal(eyeOpen(40.25),1)
 assert.equal(eyeOpen(41.12),0)
 assert.equal(eyeOpen(41.81),1)
})
test('paid request anchors on fall and moving clouds, not the old freeze',{skip:!existsSync('dist/media/cloudhold.mp4')},async()=>{
 const send=async (_,payload)=>{
  assert.equal(payload.model,'seedance-2.5')
  assert.equal(payload.ratio,'adaptive')
  assert.equal(payload.resolution,'1080p')
  const [,first,last]=payload.content
  assert.equal(first.role,'first_frame')
  assert.equal(last.role,'last_frame')
  assert.ok(first.image_url.url.startsWith('data:image/jpeg;base64,'))
  assert.ok(first.image_url.url!==last.image_url.url)
  const {frameJPEG}=await import('../continuity.mjs')
  assert.ok(first.image_url.url===await frameJPEG('dist/'+hold.src,954))
  assert.ok(last.image_url.url===await frameJPEG('dist/'+hold.src,966))
  assert.equal(payload.duration,4)
  return {id:'offline-test'}
 }
 assert.equal(await submitShot('白鲸',{src:hold.src,time:39.75},40.25,send),'offline-test')
 await assert.rejects(submitShot('白鲸',{...hold,time:35.375},40.25,send),/invalid_frame/)
})
test('rescue delivery preserves 10-bit source and publishes a playable H264 copy',async t=>{
 const {mkdtempSync,rmSync,readFileSync}=await import('node:fs')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const {prepareRescue}=await import('../jobs.mjs')
 const dir=mkdtempSync(join(tmpdir(),'rescue-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'clip.mp4')
 execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=size=320x180:rate=24','-frames:v','12','-c:v','libx265','-x265-params','log-level=error:pools=1','-pix_fmt','yuv420p10le',file])
 const raw=readFileSync(file)
 await prepareRescue(raw,file)
 const {streams:[video]}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',file]))
 assert.deepEqual([video.codec_name,video.pix_fmt,video.width,video.height,video.nb_frames],['h264','yuv420p',320,180,'12'])
 assert.deepEqual(readFileSync(file+'.source'),raw)
})
test('long rescue streams beyond the old 40 MB limit and does not publish a partial file',async t=>{
 const {storeRescue}=await import('../jobs.mjs')
 const fs=await import('node:fs')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const dir=fs.mkdtempSync(join(tmpdir(),'rescue-stream-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'saved.source')
 const chunk=Buffer.alloc(1000000)
 chunk.write('ftyp',4)
 await storeRescue([chunk.subarray(0,6),chunk.subarray(6),...Array(40).fill(chunk)],file)
 assert.equal(fs.statSync(file).size,41000000)
 await assert.rejects(storeRescue([Buffer.alloc(2000)],file),/invalid_media/)
 assert.equal(fs.statSync(file).size,41000000)
 assert.deepEqual(fs.readdirSync(dir),['saved.source'])
})
test('new private cut has a separate entry, no requests from other frames',async t=>{
 const service=createService({access:'',secure:false})
 await new Promise(r=>service.listen(0,'127.0.0.1',r))
 t.after(()=>service.close())
 const url='http://127.0.0.1:'+service.address().port+'/'
 assert.match(await (await fetch(url+'?film=hold')).text(),/id="master"/)
 assert.doesNotMatch(await (await fetch(url+'?film=six')).text(),/id="master"/)
 for(const [film,time,src] of [['hold',32,hold.src],['hold',35.375,hold.src],['lotus',hold.time,hold.src],['hold',hold.time,'media/lotus.mp4']]){
  const res=await fetch(url+'api/render',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({state:{film,time},reel:'9'.repeat(32),kind:'video',prompt:'白鲸',frame:{src,time},confirm:true})})
  assert.equal(res.status,400)
 }
})
test('the narrator defaults to Mini and counts 20 turns per playthrough across refreshes',async t=>{
 const {mkdtempSync,rmSync}=await import('node:fs')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const {claimTurn}=await import('../jobs.mjs')
 const root=mkdtempSync(join(tmpdir(),'hold-budget-'))
 t.after(()=>rmSync(root,{force:true,recursive:true}))
 const reel='a'.repeat(32),run='b'.repeat(32)
 for(let i=1;i<=20;i++)assert.equal(claimTurn(reel,run,root),20-i)
 assert.equal(claimTurn(reel,run,root),-1)
 assert.equal(claimTurn(reel,'c'.repeat(32),root),19)
 assert.equal(claimTurn('d'.repeat(32),run,root),19)
 await cloudDirector({film:'hold',memories:[]},'你好',async(_,body)=>{
  assert.equal(body.model,'gpt-5.4-mini')
  return {choices:[{message:{content:JSON.stringify({line:'你好。'})}}]}
 })
})
test('hold narrator honors only the offered language models',async()=>{
 for(const model of ['gpt-6.2-sol','gpt-5.4-mini','gpt-6-luna','gpt-6.1-terra']){
  await cloudDirector({film:'hold',model,memories:[]},'我是谁',async(_,body)=>{
   assert.equal(body.model,model)
   return {choices:[{message:{content:JSON.stringify({line:'你是引路人。'})}}]}
  })
 }
 await assert.rejects(()=>cloudDirector({film:'hold',model:'unknown',memories:[]},'我是谁',()=>assert.fail()),/invalid_model/)
})
test('dialogue and branch use the new costume and continue through the fall',async()=>{
 const prompt=cloudPrompt('白鲸',{film:'hold',from:'fall'})
 assert.match(prompt,/白鲸/)
 assert.match(prompt,/云雾/)
 assert.doesNotMatch(prompt,/同一帧|卷回断桥/)

 assert.doesNotMatch(prompt,/红巾/)
 await cloudDirector({film:'hold',act:'云海失重',memories:['握紧莲花灯']},'接住他',async(_,body)=>{
  assert.match(body.messages[0].content,/额印/)
  assert.match(body.messages[0].content,/旁白/)
  assert.match(body.messages[1].content,/握紧莲花灯/)
  return {choices:[{message:{content:JSON.stringify({line:'灯亮了'})}}]}
 })
})
