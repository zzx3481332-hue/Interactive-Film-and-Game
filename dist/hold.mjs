import './fx.mjs'
import {hold,dialogueAt,checkpoint,stageSize,voices,chapters,chapterAt,rescueClip,rescueSequence,rescueFrom,rescueLength,validLength} from './hold-story.mjs'
import {playerKey} from './rail.mjs'
import {narrator,bindSpots,modelPicker} from './hold-effects.mjs'

const $=id=>document.getElementById(id)
const game=$('game'),movie=$('master'),stage=$('stage')
let take=$('take'),standby=$('standby')
const key='cloudhold.v2.'
const packageVersion=document.documentElement.dataset.desktop
const installed=packageVersion!==undefined
if(installed)setInterval(()=>fetch('alive').catch(()=>{}),30000)
function read(name,fallback){
 try{return JSON.parse(localStorage.getItem(key+name))??fallback}catch{return fallback}
}
function save(name,value){
 if(name==='progress'&&value){
  value.edition='nodes'
  if(installed)value.packageVersion=packageVersion
 }
 try{localStorage.setItem(key+name,JSON.stringify(value))}catch{}
}
// Reuse only the player's private reel, never an old playback offset.
const reel=playerKey((name,fallback)=>{
 try{return read(name,JSON.parse(localStorage.getItem('cloudhold.v1.'+name))??fallback)}
 catch{return read(name,fallback)}
},save)
save('reel',reel)
let resume=read('progress',null)
// A previous release's checkpoint is opt-in until the player saves in this one.
const freshByDefault=installed&&resume?.packageVersion!==packageVersion
// Keep prior reels and budgets. Map old playback offsets by story beat.
if(resume&&!resume.edition){
 if(resume.stage==='intro'&&resume.time){
  const old=[0,14,19,27.5,35.375,39.75]
  const i=old.findLastIndex(t=>t<=resume.time)
  if(i>=0&&i<old.length-1){
   const start=chapters[i].start,end=i===4?hold.fall:chapters[i+1].start
   resume.time=start+(end-start)*(resume.time-old[i])/(old[i+1]-old[i])
  }
 }
 if(resume.stage==='final')resume.start=hold.join
}
let mode,touched=false,nextTimer,source
const spoken=$('spoken')
let speechFrame,speaking
function syncDialogue(time){
 const line=dialogueAt(speaking,time)
 if(spoken.textContent!==line){
  spoken.textContent=line
  spoken.hidden=!line
 }
}
function watchDialogue(id){
 if(speechFrame!=null)take.cancelVideoFrameCallback(speechFrame)
 speaking=id
 speechFrame=null
 syncDialogue(0)
 if(!id||!take.requestVideoFrameCallback)return
 const tick=(_,frame)=>{
  syncDialogue(frame.mediaTime)
  speechFrame=take.requestVideoFrameCallback(tick)
 }
 speechFrame=take.requestVideoFrameCallback(tick)
}
function enter(value){
 if(mode==='touch')watchDialogue(null)
 mode=game.dataset.mode=value
 setSpots(value==='held')
 if(value==='held')fitRail()
 $('marks').hidden=$('pauseMenu').hidden=value!=='held'
 $('resume').hidden=value==='held'&&!touched
 $('skipHold').hidden=value!=='held'||touched
 $('depth').classList.toggle('on',value==='held')
 $('ending').hidden=value!=='end'
 $('skipBroken').hidden=$('retry').hidden=$('notice').hidden=true
 clearTimeout(nextTimer)
}
// Never let the invisible scroll area of an expanded rail cover the lamp.
function fitRail(){
 const compact=game.clientWidth<1100||game.clientHeight<510
 fold(!compact&&read('rail',true))
}
function layout(){
 const {width,height}=stageSize(game.clientWidth,game.clientHeight)
 stage.style.width=width+'px'
 stage.style.height=height+'px'
 if(mode==='held')fitRail()
}
layout()
new ResizeObserver(layout).observe(game)
const setSpots=bindSpots({marks:$('marks'),points:hold.points,stop:()=>clearTimeout(nextTimer),resume:schedule,
 open:id=>{
  if(mode!=='held')return
  talk.close()
  enter('touch')
  playTake(hold.takes[id]+(id==='eyes'?'?v=0e2b187a':'?v=1215'))
  if(id!=='eyes')watchDialogue(id)
 }
})
stage.ondragstart=e=>e.preventDefault()
for(const video of [movie,take,standby]){
 video.addEventListener('pause',()=>video.classList.toggle('still',!video.ended))
 video.addEventListener('play',()=>video.classList.remove('still'))
}
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false})
function icon(id,name,title){
 const b=$(id)
 b.setAttribute('aria-label',title)
 b.title=title
 b.innerHTML='<i data-lucide="'+name+'"></i>'
 window.lucide?.createIcons()
}
const music=$('titleMusic')
let fadeFrame,blocked=false
movie.muted=take.muted=read('muted',false)===true
function soundIcon(){
 const quiet=movie.muted||blocked
 icon('sound',quiet?'volume-x':'volume-2',quiet?'开启声音':'静音')
}
function pauseMusic(){
 cancelAnimationFrame(fadeFrame)
 music.pause()
 music.volume=0
 if(mode!=='title'&&music.currentTime)music.currentTime=0
}
function fadeMusic(target,ms){
 cancelAnimationFrame(fadeFrame)
 const from=music.volume,start=performance.now()
 function tick(){
  const t=Math.min(1,(performance.now()-start)/ms)
  music.volume=t===1?target:from+(target-from)*t
  if(t<1)fadeFrame=requestAnimationFrame(tick)
  else if(!target)pauseMusic()
 }
 fadeFrame=requestAnimationFrame(tick)
}
function playMusic(){
 if(mode!=='title'||movie.muted||document.hidden||!music.paused)return
 blocked=false
 soundIcon()
 music.volume=.01
 music.play().then(()=>{
  if(mode==='title'&&!movie.muted&&!document.hidden&&!music.paused)fadeMusic(.45,750)
 }).catch(error=>{
  // An autoplay denial isn't a player preference. Leave the movie enabled.
  if(error.name==='NotAllowedError'&&mode==='title'&&!movie.muted&&music.paused){
   blocked=true
   soundIcon()
  }
 })
}
$('sound').onclick=()=>{
 if(blocked)return playMusic()
 movie.muted=take.muted=!movie.muted
 save('muted',movie.muted)
 if(movie.muted){
  pauseMusic()
  window.speechSynthesis?.cancel()
 }else playMusic()
 soundIcon()
}
const cover=$('vista')
function syncCover(){
 if(document.hidden||mode!=='title')cover.pause()
 else if(cover.paused)cover.play().catch(()=>{}) // keep the supplied poster on autoplay denial
}
game.addEventListener('click',e=>{
 if(blocked&&!e.target.closest('button'))playMusic()
 if(mode==='title'&&cover.paused)syncCover()
})
document.addEventListener('visibilitychange',()=>{
 syncCover()
 if(document.hidden)pauseMusic()
 else playMusic()
})
addEventListener('pagehide',()=>{cover.pause();pauseMusic()})
addEventListener('pageshow',e=>{if(e.persisted){syncCover();playMusic()}})
// In the installed player the host owns the window. The web edition uses
// the browser fullscreen API and preserves its own exit affordance.
const nativeWindow=installed&&window.chrome?.webview
let expanded=false
function fullIcon(active){
 expanded=active
 icon('full',active?'minimize':'maximize',active?'退出全屏':'全屏')
}
if(nativeWindow){
 nativeWindow.addEventListener('message',({data})=>fullIcon(data==='fullscreen'))
 window.addEventListener('keydown',e=>{
  if(expanded&&e.key==='Escape'&&!e.isComposing){
   e.preventDefault()
   e.stopImmediatePropagation()
   nativeWindow.postMessage('windowed')
  }
 },true)
}
$('full').onclick=async()=>{
 if(nativeWindow)return nativeWindow.postMessage(expanded?'windowed':'fullscreen')
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await game.requestFullscreen()
 }catch{notify('此浏览器暂不支持全屏')}
}
document.onfullscreenchange=()=>fullIcon(!!document.fullscreenElement)
window.lucide?.createIcons()
let noticeTimer
function notify(text){
 clearTimeout(noticeTimer)
 $('notice').textContent=text
 $('notice').hidden=false
 noticeTimer=setTimeout(()=>$('notice').hidden=true,3200)
}
async function post(path,body){
 const res=await fetch('api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(path==='story'?32000:18000)})
 if(!res.ok)throw Object.assign(Error(path),{status:res.status,code:(await res.json().catch(()=>({}))).error})
 return res.json()
}
function retry(label,fn){
 const b=$('retry')
 $('skipBroken').hidden=mode!=='branch'
 b.hidden=false
 b.textContent=label
 b.onclick=()=>{b.hidden=$('skipBroken').hidden=true;fn()}
}
function playMovie(){
 movie.play().catch(e=>{
  if(e.name!=='AbortError')retry('继续放映',()=>{if(movie.error)movie.load();playMovie()})
 })
}
// The only eyelid transition is already in the new master at hold.join.
let queue=[],prepareTimer
function markClip(){
 for(const item of $('clips').children){
  if(mode==='branch'&&item.dataset.asset===source)item.setAttribute('aria-current','true')
  else item.removeAttribute('aria-current')
 }
}
function playTake(path,prepared=false){
 source=path
 const active=take
 active.muted=movie.muted
 if(!prepared||active.error)active.src=path
 markClip()
 active.play().catch(e=>{
  if(e.name!=='AbortError'&&active===take&&source===path&&['touch','branch'].includes(mode))retry('播放此片段',()=>playTake(path))
 })
}
for(const video of [take,standby]){
 video.onerror=()=>{
  if(video===take&&source&&['touch','branch'].includes(mode))retry('重新加载片段',()=>playTake(source))
 }
 video.onplaying=()=>{
  if(video!==take||!source||video.classList.contains('playing'))return
  video.classList.add('playing')
  if(mode!=='branch')return
  clearTimeout(prepareTimer)
  prepareTimer=setTimeout(()=>{
   standby.classList.remove('playing')
   if(queue[1])standby.src=queue[1].asset
   if(movie.currentTime!==hold.join)movie.currentTime=hold.join
  },220)
 }
 video.onended=()=>{
  if(video!==take||!source)return
  if(mode==='touch'){
   take.classList.remove('playing')
   touched=true
   freeze()
  }else if(mode==='branch'){
   advanceBranch()
  }
 }
}
function advanceBranch(){
 clearTimeout(prepareTimer)
 if(queue.length<=1)return showFinal(hold.join)
 take.pause()
 queue.shift()
 const previous=take
 take=standby
 standby=previous
 standby.id='standby'
 take.id='take'
 const next=queue[0]
 playTake(next.asset,take.getAttribute('src')===next.asset)
}
function showFinal(start){
 chapterButtons.get('rescue').disabled=false
 clearTimeout(pollTimer)
 clearTimeout(prepareTimer)
 standby.classList.remove('playing')
 take.pause()
 panel.close()
 enter('final')
 markClip()
 save('progress',{stage:'final',round,start})
 // Keep the last decoded frame on top until the master can actually play.
 if(take.classList.contains('playing')){
  const outgoing=take
  movie.onplaying=()=>{
   movie.onplaying=null
   outgoing.classList.remove('playing')
  }
 }
 if(Math.abs(movie.currentTime-start)>.001)movie.currentTime=start
 playMovie()
}
$('finish').onclick=()=>showFinal(hold.fall)
$('skipBroken').onclick=()=>showFinal(hold.join)
$('restart').onclick=()=>{
 try{sessionStorage.setItem(key+'replay','1')}catch{}
 location.reload()
}
$('refresh').onclick=()=>loadShelf(true)
modelPicker({$,selected:read('model',voices[0]),save})
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
let round,talk
const chapterButtons=new Map()
let currentChapter
for(const chapter of chapters){
 const row=document.createElement('div'),b=document.createElement('button')
 b.dataset.chapter=chapter.key
 b.textContent=chapter.title
 b.disabled=chapter.key==='rescue'
 b.onclick=()=>jump(chapter)
 chapterButtons.set(chapter.key,b)
 row.append(b)
 if(chapter.key==='fall')row.append($('branches'))
 $('nodes').append(row)
}
function syncChapter(){
 const chapter=mode==='end'?chapters.at(-1):chapterAt(mode==='branch'?hold.fall:movie.currentTime)
 if(!chapter||currentChapter===chapter)return
 currentChapter=chapter
 $('progress').textContent=(chapters.indexOf(chapter)+1)+' / '+chapters.length
 for(const [key,b] of chapterButtons){
  if(key===chapter.key)b.setAttribute('aria-current','step')
  else b.removeAttribute('aria-current')
 }
}
function fold(open){
 $('nodes').hidden=!open
 $('fold').setAttribute('aria-expanded',String(open))
}
fold(read('rail',innerWidth>=900&&innerHeight>=600))
$('fold').onclick=()=>{
 const open=$('nodes').hidden
 fold(open)
 save('rail',open)
}
$('rail').addEventListener('click',e=>{
 if(e.detail)e.target.closest('button')?.blur()
})
function stopPlayback(){
 if(!$('prompt').hidden)talk.close()
 clearTimeout(nextTimer)
 movie.pause()
 take.pause()
 clearTimeout(prepareTimer)
 standby.classList.remove('playing')
 queue=[]
 movie.onplaying=null
 source=null
 markClip()
 take.classList.remove('playing')
 if(innerWidth<900)fold(false)
}
function jump(chapter){
 stopPlayback()
 touched=false
 if(chapter.key==='fall')freeze()
 else{
  movie.currentTime=chapter.start
  const final=chapter.key==='rescue'
  enter(final?'final':'film')
  rememberPosition()
  playMovie()
 }
 syncChapter()
}
function activeVideo(){
 if(mode==='touch'||mode==='branch')return take
 if(mode==='film'||mode==='final')return movie
}
function togglePlayback(){
 const active=activeVideo()
 if(!active||active.ended||active.readyState<2||!$('prompt').hidden)return
 if(active.paused){
  $('pauseMenu').hidden=true
  active.play().catch(()=>{
   if(activeVideo()===active){$('pauseMenu').hidden=false;notify('请点击继续播放')}
  })
 }else{
  active.pause()
  $('pauseMenu').hidden=false
  rememberPosition()
 }
}
// The video layers ignore pointer events. Only a tap on the bare player
// counts: a gesture starting on a control or crossing a cut is not a tap.
let tap
game.onpointerdown=e=>{
 tap=e.target===game&&e.isPrimary&&e.button===0&&activeVideo()
  ?{id:e.pointerId,x:e.clientX,y:e.clientY,mode}:null
}
game.onpointermove=e=>{
 if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)tap=null
}
game.onpointercancel=()=>{tap=null}
game.onpointerup=e=>{
 const start=tap
 tap=null
 if(start&&start.id===e.pointerId&&start.mode===mode&&e.target===game&&
    Math.hypot(e.clientX-start.x,e.clientY-start.y)<=6)togglePlayback()
}
function resumeOrToggle(){
 if(!$('prompt').hidden)return
 if(mode==='held')continueFilm()
 else togglePlayback()
}
$('skipHold').onclick=$('resume').onclick=resumeOrToggle
$('snap').onclick=()=>{
 const frame=mode==='held'?movie:activeVideo()
 if(!frame?.paused||frame.readyState<2)return
 const canvas=document.createElement('canvas')
 canvas.width=frame.videoWidth
 canvas.height=frame.videoHeight
 canvas.getContext('2d').drawImage(frame,0,0)
 const name='云海圣城-'+frame.currentTime.toFixed(3)+'s.png'
 canvas.toBlob(blob=>{
  if(!blob){notify('截图失败，请重试');return}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  notify('已导出原帧 · '+canvas.width+' × '+canvas.height)
 },'image/png')
}
addEventListener('keydown',e=>{
 if(e.isComposing||e.target.closest('form,button,dialog'))return
 if(e.code==='Space'&&(mode==='held'||activeVideo())){
  e.preventDefault()
  if(!e.repeat)resumeOrToggle()
  return
 }
 if(e.key==='Enter'&&!$('pauseMenu').hidden){
  e.preventDefault()
  talk.open()
 }
})
$('prompt').onkeydown=e=>{
 if(e.key==='Escape'&&!e.isComposing)talk.close()
}
function schedule(){
 clearTimeout(nextTimer)
 if(!touched||mode!=='held'||!$('prompt').hidden)return
 nextTimer=setTimeout(()=>{
  if(document.hidden){schedule();return}
  continueFilm()
 },3200)
}
function continueFilm(){
 // Both a skip and a completed memory release this hold, not the rescue cue.
 if(mode==='held')touched=true
 enter('film')
 rememberPosition()
 playMovie()
}
function freeze(){
 movie.pause()
 if(movie.currentTime!==hold.time)movie.currentTime=hold.time
 enter('held')
 save('progress',{stage:'held',round})
 schedule()
}
function clock(){
 if(speaking&&!take.requestVideoFrameCallback)syncDialogue(take.currentTime)
 syncChapter()
 if(mode==='film'){
  const stop=checkpoint(movie.currentTime,touched)
  if(stop==='held')freeze()
  else if(stop==='rescue')rescue()
 }
 requestAnimationFrame(clock)
}
movie.onended=()=>{
 if(mode==='film')return touched?rescue():freeze()
 if(mode==='final'){
  enter('end')
  syncChapter()
  save('progress',null)
  loadShelf()
 }
}

const panel=$('panel'),idea=$('idea'),status=$('status')
const seconds=$('seconds')
seconds.min=rescueLength.min
seconds.max=rescueLength.max
$('shortest').textContent=seconds.min+' 秒'
$('longest').textContent=seconds.max+' 秒'
function syncDuration(){
 const value=seconds.valueAsNumber
 $('secondsLabel').value=value+' 秒'
 seconds.setAttribute('aria-valuetext',value+' 秒')
 seconds.style.setProperty('--level',(100*(value-rescueLength.min)/(rescueLength.max-rescueLength.min))+'%')
}
seconds.oninput=()=>{
 syncDuration()
 if(mode==='rescue'&&!idea.readOnly)persist('rescue')
}
// Dialog backdrop clicks target the dialog too. Require a tap outside on
// both ends, so releasing a slider or selecting text never skips a scene.
function outside(e){
 const r=panel.getBoundingClientRect()
 return e.target===panel&&(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom)
}
let backdrop
panel.onpointerdown=e=>{backdrop=e.isPrimary&&e.button===0&&outside(e)?e:null}
panel.onpointercancel=()=>{backdrop=null}
panel.onclick=e=>{
 const down=backdrop
 backdrop=null
 if(down&&outside(e)&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<8)showFinal(hold.fall)
}
$('skipHint').onclick=()=>showFinal(hold.fall)
let progress,pollTimer,querying=false,confirmed=!!resume?.confirmed
let videoLeft
function budget(balance){
 if(!installed)return
 if(balance){
  videoLeft=balance.video
  if(Number.isInteger(balance.story))talk.budget(balance.story,true)
  $('cost').textContent='本机剩余 '+videoLeft+' 段 · 确认后计费'
 }else{
  videoLeft=null
  $('cost').textContent='离线 · 主线可播放'
 }
 if(mode!=='rescue'||idea.readOnly)return
 idea.oninput()
 if(!videoLeft){
  $('finish').hidden=false
  status.textContent=videoLeft===0?'本机的视频次数已用完。可回放已有支线或继续主线。':'暂时无法连接，仍可继续主线。'
 }
}
function persist(stage){
 progress={stage,round,run:progress?.run||id(),prompt:idea.value,duration:seconds.valueAsNumber,confirmed,manual:!$('backToHold').hidden}
 save('progress',progress)
}
panel.oncancel=e=>{
 e.preventDefault()
 if(!$('backToHold').hidden)$('backToHold').click()
}
$('backToHold').onclick=()=>{
 panel.close()
 jump(chapters.find(a=>a.key==='fall'))
}
$('fork').onclick=()=>{
 stopPlayback()
 rescue(null,true)
}
function rescue(restored=null,manual=restored?.manual){
 movie.pause()
 movie.currentTime=hold.fall
 $('backToHold').hidden=!manual
 progress=restored
 idea.value=progress?.prompt||''
 seconds.value=validLength(progress?.duration)?progress.duration:rescueLength.min
 syncDuration()
 if(progress?.stage==='pending'){
  waiting()
  lookup()
 }else{
  edit(confirmed?'可直接看完主线，重新生成需再次确认。':'')
  loadShelf()
 }
 panel.showModal()
}
function edit(message=''){
 enter('rescue')
 persist('rescue')
 status.textContent=message
 idea.readOnly=false
 seconds.disabled=false
 $('skipHint').textContent='点击表单外任意位置即可跳过，继续主线'
 $('heading').textContent='用什么接住他？'
 $('generate').hidden=$('cost').hidden=false
 $('check').hidden=$('edit').hidden=$('confirm').hidden=true
 $('saved').hidden=false
 $('finish').hidden=!confirmed&&!(installed&&videoLeft===0)
 idea.oninput()
 idea.focus()
}
idea.oninput=()=>{
 $('generate').disabled=!idea.value.trim()||(installed&&!videoLeft)
 $('count').textContent=idea.value.length+' / 500'
 if(mode==='rescue'&&!idea.readOnly)persist('rescue')
}
$('edit').onclick=()=>edit()
$('studio').onsubmit=e=>{
 e.preventDefault()
 if($('generate').disabled||!idea.value.trim()||mode!=='rescue'||idea.readOnly)return
 persist('rescue')
 idea.readOnly=true
 $('finish').hidden=$('generate').hidden=$('cost').hidden=$('saved').hidden=true
 $('edit').hidden=$('confirm').hidden=false
 seconds.disabled=true
 status.textContent='生成 '+progress.duration+' 秒视频，确认后按实际用量计费。完成后自动放映并接回主线。'
 $('confirm').focus()
}
function waiting(){
 enter('waiting')
 $('backToHold').hidden=true
 confirmed=true
 persist('pending')
 $('finish').hidden=false
 idea.readOnly=true
 $('heading').textContent='支线生成中'
 seconds.disabled=true
 $('skipHint').textContent='点击表单外任意位置即可跳过，已提交的任务将在后台继续'
 status.textContent='完成后自动放映。也可先看结局，片尾再查询支线。'
 $('check').hidden=$('generate').hidden=$('edit').hidden=$('confirm').hidden=$('saved').hidden=$('cost').hidden=true
 idea.oninput()
}
function queryOnly(text){
 if(mode!=='waiting')return
 status.textContent=text
 $('heading').textContent='等待确认'
 $('check').hidden=false
}
function playBranch(job,rest=[]){
 clearTimeout(pollTimer)
 stopPlayback()
 queue=[job,...rest]
 // A replay already has its receipt; never reopen the creation gate on reload.
 save('progress',{stage:'final',round,start:hold.join})
 panel.close()
 enter('branch')
 playTake(job.asset)
}
function playRescue(job,rows){
 const [first,...rest]=rescueFrom(job,rows)
 playBranch(first,rest)
}
function handle(job,rows){
 if(mode!=='waiting')return
 if(!job||job.run!==progress.run||job.film!=='hold'){
  queryOnly('尚未查到回执，请稍后查询，不会再次扣费。')
 }else if(job.status==='ready'&&job.asset&&rescueClip(job)){
  if(rows)playRescue(job,rows)
  else lookup()
 }else if(job.status==='pending'){
  pollTimer=setTimeout(lookup,3500)
 }else if(job.status==='review'){
  progress=null
  edit('这条支线的动作未接上，原片已保留待检查。可继续主线，不会自动重拍。')
 }else if(job.status==='failed'){
  progress=null
  edit('这次支线生成失败。可直接看完主线，重新生成需再次确认。')
 }else queryOnly('原任务的结果还未确认，请稍后查询。')
}
$('confirm').onclick=async()=>{
 if(mode!=='rescue'||$('confirm').hidden)return
 waiting()
 try{
  const job=await post('render',{kind:'video',state:{film:'hold',time:hold.fall},frame:{src:hold.src,time:hold.fall},
   run:progress.run,reel,confirm:true,prompt:progress.prompt.trim(),duration:progress.duration})
  handle(job)
  loadShelf()
 }catch(err){
  if(mode!=='waiting')return
  if(err.code==='pass_limit'){
   edit()
   budget({video:0})
   loadShelf()
  }else if([400,401,429,503].includes(err.status)){
   edit(err.code==='limit'?'近 24 小时支线额度已用完，可继续主线。':err.code==='busy'?'有支线正在生成，可稍后再试或继续主线。':'暂时无法提交，可稍后再试或继续主线。')
  }else lookup()
 }
}
async function lookup(){
 if(querying||mode!=='waiting')return
 querying=true
 $('check').hidden=true
 try{
  const {branches,balance}=await post('branches',{reel})
  if(mode!=='waiting')return
  budget(balance)
  ++shelfRequest
  handle(branches.find(j=>j.run===progress.run),branches)
  renderShelf(branches)
 }
 catch{queryOnly('网络暂时不可用，恢复后请查询原任务。')}
 finally{querying=false}
}
$('check').onclick=lookup

let shelfRequest=0,shelfTimer
async function loadShelf(report=false){
 clearTimeout(shelfTimer)
 const request=++shelfRequest
 let jobs
 try{
  const response=await post('branches',{reel})
  if(request!==shelfRequest)return
  budget(response.balance)
  jobs=response.branches
 }catch{
  if(request!==shelfRequest)return
  budget(null)
  if(report&&mode==='end')notify('暂时无法查询支线，请稍后再试')
  return
 }
 renderShelf(jobs,report)
}
function renderShelf(jobs,report=false){
 clearTimeout(shelfTimer)
 const shelf=mode==='end'?$('replays'):$('saved')
 shelf.replaceChildren()
 $('clips').replaceChildren()
 const available=[]
 let pending=false,failed=false
 for(const job of jobs.slice().sort((a,b)=>(b.at||0)-(a.at||0))){
  if(job.film!=='hold'||job.frame?.src!==hold.src)continue
  const old=job.frame.time===35.375&&job.joinTime===35.375
  if(!old&&!rescueClip(job))continue
  if(!old&&job.status==='failed'){
   failed=true
   // Old clients reset the run id on failure, but retained the submitted draft.
   if(mode==='rescue'&&!confirmed&&!idea.readOnly&&resume?.stage==='rescue'&&
      resume.confirmed==null&&resume.prompt&&progress?.run===resume.run&&(!job.label||job.label===resume.prompt.replace(/[<>\u0000-\u001f]/g,'').trim())){
    confirmed=true
    $('finish').hidden=false
    status.textContent='上次支线生成失败，可继续主线。'
    persist('rescue')
   }
  }
  if(!old&&['pending','uncertain'].includes(job.status))pending=true
  const name=(job.title||job.label||'救援支线').split(' · ').at(-1)
  const item=document.createElement('button')
  item.dataset.status=job.status
  item.innerHTML='<img src="media/reel.svg" alt=""><span></span>'
  item.disabled=job.status!=='ready'||!job.asset
  const state={pending:'支线生成中',failed:'生成失败',uncertain:'待确认',review:'衔接待检查'}[job.status]
  item.title=state?name+' · '+state:name
  item.lastChild.textContent=state||name
  item.dataset.asset=job.asset||''
  item.onclick=()=>playRescue(job,jobs)
  $('clips').append(item)
  if(item.disabled)continue
  available.push(job)
  if(old)continue
  const b=document.createElement('button')
  b.type='button'
  b.textContent='▷ '+name
  b.onclick=()=>playRescue(job,jobs)
  shelf.append(b)
 }
 const sequence=rescueSequence(available)
 $('chain').hidden=sequence.length<2
 $('chain').onclick=()=>playBranch(sequence[0],sequence.slice(1))
 markClip()
 if(mode!=='waiting'&&$('clips').querySelector('[data-status=pending]'))shelfTimer=setTimeout(loadShelf,9000)
 if(report&&mode==='end')notify(pending?'还有支线等待回执':shelf.childElementCount?'可回放已完成的支线':failed?'支线生成失败，未重新提交':'还没有可播放的支线')
}
// Only the master owns the playback cursor. Drafts, receipts and frozen
// hotspots have their own checkpoints and must survive a visit to the menu.
function rememberPosition(){
 if(!['film','final'].includes(mode)||movie.ended)return
 const time=movie.currentTime
 if(time>0&&time<hold.duration)save('progress',{stage:mode==='film'?'intro':'final',time,touched,round})
}
window.addEventListener('pagehide',rememberPosition)
document.addEventListener('visibilitychange',()=>{if(document.hidden)rememberPosition()})
let savedSecond=-1
movie.addEventListener('timeupdate',()=>{
 const second=Math.floor(movie.currentTime)
 if(second!==savedSecond&&second>=1){
  savedSecond=second
  rememberPosition()
 }
})
function init(){
 if(Number.isFinite(resume?.time)&&resume.time>0&&resume.time<hold.duration&&
    ((resume.stage==='intro'&&resume.time<hold.fall)||(resume.stage==='final'&&resume.time>=hold.fall))){
  loadShelf()
  touched=!!resume.touched
  movie.currentTime=resume.time
  enter(resume.stage==='final'?'final':'film')
  playMovie()
 }
 else if(resume?.stage==='final'){
  loadShelf()
  showFinal(resume.start===hold.join?hold.join:hold.fall)
 }
 else if(resume?.stage==='rescue'||resume?.stage==='pending')rescue(resume)
 else{
  loadShelf()
  if(resume?.stage==='held')freeze()
  else continueFilm()
 }
 clock()
}
function startGame(fresh=freshByDefault){
 if(mode!=='title')return
 mode='loading'
 cover.pause()
 cover.removeAttribute('src')
 cover.load()
 blocked=false
 soundIcon()
 if(music.paused||!music.currentTime)pauseMusic()
 else fadeMusic(0,500)
 $('startGame').disabled=$('fromStart').disabled=true
 if(fresh){
  resume=null
  confirmed=false
  save('progress',null)
 }
 round=resume?.round||id()
 talk=narrator({$,movie,post,reel,round,read,save,notify,stop:()=>clearTimeout(nextTimer),resume:schedule,
  scene:()=>mode==='branch'?hold.fall:movie.currentTime})
 const ready=()=>{
  $('titleScreen').hidden=true
  $('depth').classList.remove('on')
  init()
 }
 if(movie.readyState)ready()
 else movie.addEventListener('loadedmetadata',ready,{once:true})
}
mode='title'
soundIcon()
$('depth').classList.add('on')
if(resume){
 if(freshByDefault)$('fromStart').textContent='继续游戏'
 else $('startGame').querySelector('span').textContent='继续游戏'
 const current=resume.stage==='final'?chapters.at(-1):chapterAt(resume.stage==='intro'?resume.time||0:hold.time)
 $('checkpoint').querySelector('span').textContent=current?.title||'云海失重'
 $('checkpoint').hidden=false
}
$('startGame').onclick=()=>startGame()
$('fromStart').onclick=()=>startGame(!freshByDefault)
$('startGame').disabled=false
addEventListener('keydown',e=>{
 if(mode==='title'&&!e.repeat&&e.key==='Enter'&&e.target===document.body)startGame()
})
try{
 if(sessionStorage.getItem(key+'replay')){
  sessionStorage.removeItem(key+'replay')
  startGame(true)
 }
}catch{}
playMusic()
