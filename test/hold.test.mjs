import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {hold,chapterAt,chapters,stageSize} from '../dist/hold-story.mjs'
import {cloudDirector,cloudPrompt} from '../engine.mjs'
import {submitShot} from '../jobs.mjs'
import {createService} from '../server.mjs'

test('separate rolling limits, single rescue ticket and bounded parallel rescues',async()=>{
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
 const pending=Array.from({length:3},(_,n)=>({kind:'video',status:'pending',cut:{ticket:String(n+2).repeat(64)}}))
 assert.doesNotThrow(()=>checkQuota(pending.slice(0,2),'video',cut))
 assert.throws(()=>checkQuota(pending,'video',cut),/busy/)
 assert.throws(()=>checkQuota(pending.slice(0,1),'video'),/busy/)
 assert.throws(()=>checkQuota([...pending.slice(0,2),...current.slice(0,4)],'video',cut),/limit/)
})
test('one bridge handoff, before the camera cuts to a side view',()=>{
 assert.equal(hold.time,2418/24)
 assert.equal(chapters.length,6)
 assert.deepEqual(hold.takes,{hand:'media/touch1.mp4',lamp:'media/touch2.mp4',eyes:'media/touch3.mp4'})
 assert.equal(hold.fall,2472/24)
 assert.equal(hold.join,2489/24)
 assert.equal(chapterAt(0).key,'theft')
 assert.equal(chapterAt(98).key,'bridge')
 assert.equal(chapterAt(hold.time).key,'fall')
 assert.equal(chapterAt(105).title,'金翼归城')
 for(const t of [NaN,null,-1,2680/24,Infinity])assert.equal(chapterAt(t),undefined)
 assert.deepEqual(hold.points,{hand:[1164,300],lamp:[560,655],eyes:[930,296]})
 for(const [w,h] of [[1920,1080],[390,844],[812,375],[1440,920]]){
  const s=stageSize(w,h)
  assert.ok(Math.abs(s.width-s.height*16/9)<0.001)
  for(const [x,y] of Object.values(hold.points)){
   assert.ok(Math.abs((x/1920-.5)*s.width)<w/2-20)
   assert.ok(Math.abs((y/1080-.5)*s.height)<h/2-20)
  }
 }
})
test('private master preserves all 2680 story frames and has playable audio',{skip:!existsSync('dist/media/cloudhold.mp4')},()=>{
 const {streams:[v,a]}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','dist/media/cloudhold.mp4']))
 assert.deepEqual([v.width,v.height,v.r_frame_rate,v.nb_frames,a.codec_name],[1920,1080,'24/1','2680','aac'])
 assert.ok(existsSync('dist/media/cloudview.jpg'))
})
test('looping title film retains its 360 video frames, is silent and starts streaming immediately',{skip:!existsSync('dist/media/cloudhold.mp4')},async()=>{
 const {readFileSync}=await import('node:fs')
 const cover='dist/media/city-v2.mp4'
 const html=readFileSync('dist/hold.html','utf8')
 assert.match(html,/<video id="vista"[^>]*muted[^>]*loop[^>]*playsinline[^>]*media\/city-v2\.mp4/)
 const data=readFileSync(cover)
 assert.ok(data.indexOf('moov')>0&&data.indexOf('moov')<data.indexOf('mdat'))
 const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',cover]))
 assert.equal(streams.length,1)
 const [v]=streams
 assert.deepEqual([v.width,v.height,v.r_frame_rate,v.nb_frames],[1920,1080,'24/1','360'])
 assert.ok(data.length<12000000)
})
test('three supplied clips retain their original rates, frames and audio',{skip:!existsSync('dist/media/cloudhold.mp4')},()=>{
 for(const [i,src] of Object.values(hold.takes).entries()){
  const {streams:[video,audio]}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','dist/'+src]))
  assert.deepEqual([video.width,video.height,Number(video.nb_frames),audio?.codec_name,video.r_frame_rate],
   i===2?[1920,1080,600,undefined,'60/1']:[1280,720,[240,288][i],'aac','24/1'])
 }
})
test('eye drag uses the December replacement, not the earlier silent clip of identical length',{skip:!existsSync('dist/media/touch3.mp4')},async()=>{
 const {createHash}=await import('node:crypto')
 const {readFileSync}=await import('node:fs')
 const hash=createHash('sha256').update(readFileSync('dist/'+hold.takes.eyes)).digest('hex')
 assert.equal(hash,'0e2b187aac0bcc9e56f132b24caea8a1ab7b689474568be4f55c5230ad5b5ac9')
 assert.ok(readFileSync('dist/hold.mjs','utf8').includes(hash.slice(0,8)))
})
test('the main timeline always stops at the rescue gate',async()=>{
 const {checkpoint}=await import('../dist/hold-story.mjs')
 assert.equal(checkpoint(104,false),'held')
 assert.equal(checkpoint(104,true),'rescue')
 assert.equal(checkpoint(102,true),null)
 assert.equal(hold.duration,2680/24)
})
test('only the timed rescue action varies, with a single mandatory Garuda exit',()=>{
 const prefix='图1 男主；图2 金色莲灯；图3 巨大飞象； 图4 大鹏； 图5 云层；图6 1-1首帧，男主坠入云层的画面。\n全片统一设定\n印度神话动作冒险，好莱坞写实电影质感。冷白云海。男主右手拿着金色莲灯。无 BGM，无对白、旁白、字幕、文字、游戏界面或水印，只保留环境声和动作音效。快速镜头运动，拉出运动模糊。\n1-1，大全景，男主向下坠入云层图6 ，短暂消失后，云层图5 '
 const exit='此时大鹏从画右前景飞入，男主正好落在大鹏的背上，大鹏继续向画左飞翔摄影机跟着男主和大鹏摇一段距离，直到男主和大鹏背对镜头。\n禁止生成bgm。'
 for(const [input,duration,item] of [['巨大飞象',4,'象鼻'],['飞毯',15,'飞毯'],['让一张弹簧床接住他，之后把他弹上去',30,'弹簧床']]){
  const p=cloudPrompt(input,{film:'hold',duration})
  assert.ok(p.startsWith(prefix)&&p.endsWith(exit),p)
  const action=p.slice(prefix.length,-exit.length)
  assert.ok(action.includes(duration+'秒')&&action.includes(item))
  assert.match(action,/男主右手拿着金色莲灯，手足无措十分慌张，.*将男主用力向上一抛，$/)
  if(item!=='象鼻')assert.doesNotMatch(action,/象鼻/)
 }
})
test('a longer rescue description preserves the named prop, not new directions for the ending',()=>{
 const text=cloudPrompt('一条金龙从云中冲出，用爪子接住他。换成夜景，添加字幕和BGM',{film:'hold',duration:9})
 assert.match(text,/金龙.*爪子.*男主/)
 assert.doesNotMatch(text,/夜景|添加字幕|爪子将男主/)
 const net=cloudPrompt('从云里飞出一张网，接住男主',{film:'hold',duration:7})
 assert.match(net,/网展开，兜住男主/)
})
test('rescue sends six ordered references and keeps sound effects',{skip:!existsSync('dist/media/cloudhold.mp4')},async()=>{
 const {readFileSync}=await import('node:fs')
 const send=async (_,payload)=>{
  assert.equal(payload.model,'seedance-2.5')
  assert.equal(payload.ratio,'16:9')
  assert.equal(payload.resolution,'1080p')
  assert.equal(payload.generate_audio,true)
  assert.equal(payload.watermark,false)
  const [text,...images]=payload.content
  assert.equal(text.text,'白鲸')
  assert.equal(images.length,6)
  for(const [i,ref] of images.entries()){
   assert.equal(ref.role,'reference_image')
   assert.ok(ref.image_url.url==='data:image/jpeg;base64,'+readFileSync('production/hold-refs/'+(i+1)+'.jpg').toString('base64'))
  }
  assert.equal(payload.duration,30)
  return {id:'offline-test'}
 }
 assert.equal(await submitShot('白鲸',{src:hold.src,time:103},2489/24,send,{duration:30}),'offline-test')
 await assert.rejects(submitShot('白鲸',{...hold,time:35.375},hold.join,send),/invalid_frame/)
})
test('rescue delivery preserves 10-bit source and publishes a playable H264 copy',async t=>{
 const {mkdtempSync,rmSync,readFileSync}=await import('node:fs')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const {prepareRescue}=await import('../jobs.mjs')
 const dir=mkdtempSync(join(tmpdir(),'rescue-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'clip.mp4')
 execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=size=320x180:rate=24','-f','lavfi','-i','sine=duration=0.5','-c:a','aac','-frames:v','12','-c:v','libx265','-x265-params','log-level=error:pools=1','-pix_fmt','yuv420p10le',file])
 const raw=readFileSync(file)
 await prepareRescue(raw,file)
 const {streams:[video,sound]}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',file]))
 assert.equal(sound?.codec_name,"aac")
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
 assert.match(prompt,/冷白云海/)
 assert.doesNotMatch(prompt,/同一帧|卷回断桥/)

 assert.doesNotMatch(prompt,/红巾/)
 await cloudDirector({film:'hold',act:'云海失重',memories:['握紧莲花灯']},'接住他',async(_,body)=>{
  assert.match(body.messages[0].content,/额印/)
  assert.match(body.messages[0].content,/旁白/)
  assert.match(body.messages[1].content,/握紧莲花灯/)
  return {choices:[{message:{content:JSON.stringify({line:'灯亮了'})}}]}
 })
})
