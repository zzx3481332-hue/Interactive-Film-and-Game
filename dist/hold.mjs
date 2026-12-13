import './fx.mjs'
import {hold,checkpoint,stageSize,voices,chapters,chapterAt,eyeOpen} from './hold-story.mjs'
import {playerKey} from './rail.mjs'
import {narrator,blink,eyelid,modelPicker} from './hold-effects.mjs'

const $=id=>document.getElementById(id)
const game=$('game'),movie=$('master'),stage=$('stage')
let take=$('take'),standby=$('standby')
const key='cloudhold.v2.'
const installed=document.documentElement.hasAttribute('data-desktop')
if(installed)setInterval(()=>fetch('alive').catch(()=>{}),30000)
function read(name,fallback){
 try{return JSON.parse(localStorage.getItem(key+name))??fallback}catch{return fallback}
}
function save(name,value){
 try{localStorage.setItem(key+name,JSON.stringify(value))}catch{}
}
// Reuse only the player's private reel, never an old playback offset.
const reel=playerKey((name,fallback)=>{
 try{return read(name,JSON.parse(localStorage.getItem('cloudhold.v1.'+name))??fallback)}
 catch{return read(name,fallback)}
},save)
save('reel',reel)
const resume=read('progress',null)
let mode,touched=false,nextTimer,drag,source
function enter(value){
 mode=game.dataset.mode=value
 $('marks').hidden=$('pauseMenu').hidden=value!=='held'
 $('resume').hidden=value==='held'&&!touched
 $('depth').classList.toggle('on',value==='held')
 $('ending').hidden=value!=='end'
 $('skipBroken').hidden=$('retry').hidden=$('notice').hidden=true
 clearTimeout(nextTimer)
}
function layout(){
 const {width,height}=stageSize(game.clientWidth,game.clientHeight)
 stage.style.width=width+'px'
 stage.style.height=height+'px'
}
layout()
new ResizeObserver(layout).observe(game)
for(const [id,[x,y]] of Object.entries(hold.points)){
 const b=$(id)
 b.style.left=x/19.2+'%'
 b.style.top=y/10.8+'%'
 b.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,moved:false}}
 b.onpointermove=e=>{
  if(drag&&e.buttons&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>6)drag.moved=true
 }
 b.onclick=e=>{
  if(mode!=='held'||(e.detail&&drag?.moved))return
  talk.close()
  enter('touch')
  playTake(hold.takes[id])
 }
}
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
$('sound').onclick=()=>{
 movie.muted=take.muted=!movie.muted
 if(movie.muted)window.speechSynthesis?.cancel()
 icon('sound',movie.muted?'volume-x':'volume-2',movie.muted?'开启声音':'静音')
}
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await game.requestFullscreen()
 }catch{notify('此浏览器暂不支持全屏')}
}
document.onfullscreenchange=()=>icon('full',document.fullscreenElement?'minimize':'maximize',document.fullscreenElement?'退出全屏':'全屏')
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
// A hotspot loops to 849. A story clip, including a legacy loop, exits
// through the next chapter. Keep the outgoing image until its successor plays.
const closedAt=41.12
let queue=[],opening=false,prepareTimer
function closeOnTake(){
 return queue[0]?.joinTime===hold.time&&queue[1]?.frame.time!==hold.time
}
function joinPoint(){
 return queue.at(-1)?.joinTime===hold.time?closedAt:hold.join
}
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
   if(movie.currentTime!==joinPoint())movie.currentTime=joinPoint()
  },220)
 }
 video.onended=()=>{
  if(video!==take||!source)return
  if(mode==='touch'){
   take.classList.remove('playing')
   touched=true
   freeze()
  }else if(mode==='branch'){
   clearTimeout(prepareTimer)
   opening=closeOnTake()
   if(opening)eyelid($('lids'),0)
   if(queue.length===1)return showFinal(joinPoint())
   queue.shift()
   const previous=take
   take=standby
   standby=previous
   standby.id='standby'
   take.id='take'
   playTake(queue[0].asset,take.getAttribute('src')===queue[0].asset)
  }
 }
}
function showFinal(start){
 chapterButtons.get('rescue').disabled=false
 clearTimeout(pollTimer)
 clearTimeout(prepareTimer)
 standby.classList.remove('playing')
 take.pause()
 panel.close()
 enter('blink')
 markClip()
 save('progress',{stage:'final',round,start})
 const play=()=>{
  blink({movie,take,game,lids:$('lids')},()=>enter('final'))
  playMovie()
 }
 if(movie.currentTime!==start)movie.currentTime=start
 if(movie.seeking)movie.addEventListener('seeked',play,{once:true})
 else play()
}
$('finish').onclick=()=>showFinal(hold.fall)
$('skipBroken').onclick=()=>showFinal(hold.join)
$('restart').onclick=()=>location.reload()
$('refresh').onclick=()=>loadShelf(true)
modelPicker({$,selected:read('model',voices[0]),save})
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const round=resume?.round||id()
const talk=narrator({$,movie,post,reel,round,read,save,notify,stop:()=>clearTimeout(nextTimer),resume:schedule,
 scene:()=>mode==='branch'?hold.fall:movie.currentTime})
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
 opening=false
 queue=[]
 $('lids').hidden=true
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
  save('progress',{stage:final?'final':'intro',round})
  enter(final?'final':'film')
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
  if(!touched&&mode==='film')save('progress',{stage:'intro',round})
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
$('resume').onclick=()=>mode==='held'&&touched?continueFilm():togglePlayback()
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
 if(e.code==='Space'&&activeVideo()){
  e.preventDefault()
  if(!e.repeat)togglePlayback()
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
 if(!touched||mode!=='held')return
 nextTimer=setTimeout(()=>{
  if(document.hidden){schedule();return}
  continueFilm()
 },3200)
}
function continueFilm(){
 clearTimeout(nextTimer)
 enter('film')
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
 syncChapter()
 if(mode==='branch'&&take.classList.contains('playing')){
  // Drive both halves with decoded media time so pauses also pause the blink.
  if(opening){
   eyelid($('lids'),eyeOpen(41.32+take.currentTime))
   if(take.currentTime>=.46)opening=false
  }else if(closeOnTake()&&take.duration-take.currentTime<=.41){
   eyelid($('lids'),eyeOpen(41.05-(take.duration-take.currentTime)))
  }
 }
 if(mode==='film'){
  const stop=checkpoint(movie.currentTime,touched)
  if(stop==='held')freeze()
  else if(stop==='rescue')rescue()
 }
 requestAnimationFrame(clock)
}
movie.onended=()=>{
 if(mode==='film')return touched?rescue():freeze()
 if(mode==='final'||mode==='blink'){
  enter('end')
  syncChapter()
  save('progress',null)
  loadShelf()
 }
}

const panel=$('panel'),idea=$('idea'),status=$('status')
let progress,pollTimer,querying=false,confirmed=!!resume?.confirmed
let videoLeft
function budget(balance){
 if(!installed)return
 if(balance){
  videoLeft=balance.video
  talk.budget(balance.story)
  $('cost').textContent='共享余 '+videoLeft+' 段 · 确认后计费'
 }else{
  videoLeft=null
  $('cost').textContent='离线 · 主线可播放'
 }
 if(mode!=='rescue'||idea.readOnly)return
 idea.oninput()
 if(!videoLeft){
  $('finish').hidden=false
  status.textContent=videoLeft===0?'本安装包的视频次数已用完。可回放已有支线或继续主线。':'暂时无法连接，仍可继续主线。'
 }
}
function persist(stage){
 progress={stage,round,run:progress?.run||id(),prompt:idea.value,confirmed,manual:!$('backToHold').hidden}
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
 $('heading').textContent='谁来接住他？'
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
 status.textContent='确认后按实际用量计费，完成后自动放映并接回主线。'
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
function handle(job){
 if(mode!=='waiting')return
 if(!job||job.run!==progress.run||job.film!=='hold'){
  queryOnly('尚未查到回执，请稍后查询，不会再次扣费。')
 }else if(job.status==='ready'&&job.asset&&job.joinTime===hold.join&&job.frame?.time===hold.fall){
  playBranch(job)
 }else if(job.status==='pending'){
  pollTimer=setTimeout(lookup,3500)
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
   run:progress.run,reel,confirm:true,prompt:progress.prompt.trim()})
  handle(job)
  loadShelf()
 }catch(err){
  if(mode!=='waiting')return
  if(err.code==='pass_limit'){
   edit()
   budget({video:0,story:20})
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
  handle(branches.find(j=>j.run===progress.run))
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
 for(const job of jobs){
  if(job.film!=='hold'||job.frame?.src!==hold.src)continue
  const old=job.frame.time===hold.time&&job.joinTime===hold.time
  if(!old&&!(job.run&&job.frame.time===hold.fall&&job.joinTime===hold.join))continue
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
  const state={pending:'支线生成中',failed:'生成失败',uncertain:'待确认'}[job.status]
  item.title=state?name+' · '+state:name
  item.lastChild.textContent=state||name
  item.dataset.asset=job.asset||''
  item.onclick=()=>playBranch(job)
  $('clips').append(item)
  if(item.disabled)continue
  available.push(job)
  if(old)continue
  const b=document.createElement('button')
  b.type='button'
  b.textContent='▷ '+name
  b.onclick=()=>playBranch(job)
  shelf.append(b)
 }
 // Play the matching 849 loops first, then the cloud takes in shooting order.
 available.sort((a,b)=>a.frame.time-b.frame.time||(a.at||0)-(b.at||0))
 $('chain').hidden=available.length<2
 $('chain').onclick=()=>playBranch(available[0],available.slice(1))
 markClip()
 if(mode!=='waiting'&&$('clips').querySelector('[data-status=pending]'))shelfTimer=setTimeout(loadShelf,9000)
 if(report&&mode==='end')notify(pending?'还有支线等待回执':shelf.childElementCount?'可回放已完成的支线':failed?'支线生成失败，未重新提交':'还没有可播放的支线')
}
function init(){
 if(resume?.stage==='final'){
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
if(movie.readyState) init()
else movie.addEventListener('loadedmetadata',init,{once:true})
