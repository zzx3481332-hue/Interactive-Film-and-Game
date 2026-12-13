import './fx.mjs'
import {hold,checkpoint,stageSize,voices} from './hold-story.mjs'
import {playerKey} from './rail.mjs'
import {narrator,blink,modelPicker} from './hold-effects.mjs'

const $=id=>document.getElementById(id)
const game=$('game'),movie=$('master'),take=$('take'),stage=$('stage')
const key='cloudhold.v2.'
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
for(const video of [movie,take]){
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
 movie.play().catch(()=>retry('继续放映',()=>{if(movie.error)movie.load();playMovie()}))
}
function playTake(path){
 source=path
 take.muted=movie.muted
 take.src=path
 take.play().catch(()=>{
  if(source===path&&['touch','branch'].includes(mode))retry('播放此片段',()=>playTake(path))
 })
}
take.onerror=()=>{
 if(mode==='touch'||mode==='branch')retry('重新加载片段',()=>playTake(source))
}
take.onplaying=()=>{
 take.classList.add('playing')
 if(mode==='branch'&&movie.currentTime!==hold.join){
  // Prepare the join underneath the opaque branch.
  setTimeout(()=>{if(mode==='branch')movie.currentTime=hold.join},250)
 }
}
take.onended=()=>{
 if(mode==='touch'){
  take.classList.remove('playing')
  touched=true
  if(legacy){legacy=false;continueFilm()}
  else freeze()
 }else if(mode==='branch')showFinal(hold.join)
}
function showFinal(start){
 clearTimeout(pollTimer)
 take.pause()
 panel.close()
 enter('blink')
 save('progress',{stage:'final',round,start})
 const play=()=>{
  blink({movie,take,game,lids:$('lids')},()=>enter('final'))
  playMovie()
 }
 if(movie.currentTime!==start)movie.currentTime=start
 if(movie.seeking)movie.addEventListener('seeked',play,{once:true})
 else play()
}
$('finish').onclick=$('skipBroken').onclick=()=>showFinal(hold.fall)
$('restart').onclick=()=>location.reload()
$('refresh').onclick=()=>loadShelf(true)
modelPicker({$,selected:read('model',voices[0]),save})
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const round=resume?.round||id()
const talk=narrator({$,movie,post,reel,round,read,save,notify,stop:()=>clearTimeout(nextTimer),resume:schedule,
 scene:()=>mode==='branch'?hold.fall:movie.currentTime})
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
  save('progress',null)
  loadShelf()
 }
}

const panel=$('panel'),idea=$('idea'),status=$('status')
let progress,legacy=false,pollTimer,querying=false,confirmed=!!resume?.confirmed
function persist(stage){
 progress={stage,round,run:progress?.run||id(),prompt:idea.value,confirmed}
 save('progress',progress)
}
panel.oncancel=e=>e.preventDefault()
function rescue(){
 movie.pause()
 movie.currentTime=hold.fall
 progress=resume?.stage==='held'?null:resume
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
 $('finish').hidden=!confirmed
 idea.oninput()
 idea.focus()
}
idea.oninput=()=>{
 $('generate').disabled=!idea.value.trim()
 $('count').textContent=idea.value.length+' / 500'
 if(mode==='rescue'&&!idea.readOnly)persist('rescue')
}
$('edit').onclick=()=>edit()
$('studio').onsubmit=e=>{
 e.preventDefault()
 if(!idea.value.trim()||mode!=='rescue'||idea.readOnly)return
 persist('rescue')
 idea.readOnly=true
 $('finish').hidden=$('generate').hidden=$('cost').hidden=$('saved').hidden=true
 $('edit').hidden=$('confirm').hidden=false
 status.textContent='确认后按实际用量计费，完成后自动放映并接回主线。'
 $('confirm').focus()
}
function waiting(){
 enter('waiting')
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
function playBranch(job){
 clearTimeout(pollTimer)
 progress={run:job.run}
 idea.value=job.label||idea.value
 persist('pending')
 panel.close()
 if(movie.ended)movie.currentTime=hold.fall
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
  handle(await post('render',{kind:'video',state:{film:'hold',time:hold.fall},frame:{src:hold.src,time:hold.fall},
   run:progress.run,reel,confirm:true,prompt:progress.prompt.trim()}))
 }catch(err){
  if(mode!=='waiting')return
  if([400,401,429,503].includes(err.status)){
   edit(err.code==='limit'?'近 24 小时支线额度已用完，可继续主线。':err.code==='busy'?'有支线正在生成，可稍后再试或继续主线。':'暂时无法提交，可稍后再试或继续主线。')
  }else lookup()
 }
}
async function lookup(){
 if(querying||mode!=='waiting')return
 querying=true
 $('check').hidden=true
 try{handle((await post('branches',{reel})).branches.find(j=>j.run===progress.run))}
 catch{queryOnly('网络暂时不可用，恢复后请查询原任务。')}
 finally{querying=false}
}
$('check').onclick=lookup

// Original loop takes end on frame 849. Rescue takes end on 966.
// They have different entry points and must not share a return seek.
let shelfRequest=0
async function loadShelf(report=false){
 const request=++shelfRequest
 let jobs
 try{jobs=(await post('branches',{reel})).branches}catch{
  if(report&&mode==='end')notify('暂时无法查询支线，请稍后再试')
  return
 }
 if(request!==shelfRequest)return
 const shelf=mode==='end'?$('replays'):$('saved')
 shelf.replaceChildren()
 $('legacy').replaceChildren()
 let pending=false,failed=false
 for(const job of jobs){
  if(job.film!=='hold'||job.frame?.src!==hold.src)continue
  const old=job.frame.time===hold.time&&job.joinTime===hold.time
  if(!old&&!(job.run&&job.frame.time===hold.fall&&job.joinTime===hold.join))continue
  if(!old&&job.status==='failed'){
   failed=true
   // Old clients reset the run id on failure, but retained the submitted draft.
   if(mode==='rescue'&&!confirmed&&!idea.readOnly&&resume?.stage==='rescue'&&
      resume.confirmed==null&&resume.prompt&&(!job.label||job.label===resume.prompt.replace(/[<>\u0000-\u001f]/g,'').trim())){
    confirmed=true
    $('finish').hidden=false
    status.textContent='上次支线生成失败，可继续主线。'
    persist('rescue')
   }
  }
  if(!old&&['pending','uncertain'].includes(job.status))pending=true
  if(job.status!=='ready'||!job.asset)continue
  const b=document.createElement('button')
  b.type='button'
  b.textContent='▷ '+(job.title||'救援支线').split(' · ').at(-1)
  b.onclick=()=>{
   if(old&&mode==='held'){
    talk.close()
    legacy=true
    enter('touch')
    playTake(job.asset)
   }else if(!old&&(mode==='rescue'||mode==='end'))playBranch(job)
  }
  const list=old?$('legacy'):shelf
  list.append(b)
 }
 if(report&&mode==='end')notify(pending?'还有支线等待回执':shelf.childElementCount?'可回放已完成的支线':failed?'支线生成失败，未重新提交':'还没有可播放的支线')
}
function init(){
 if(resume?.stage==='final')showFinal(resume.start===hold.join?hold.join:hold.fall)
 else if(resume?.stage==='rescue'||resume?.stage==='pending')rescue()
 else{
  loadShelf()
  if(resume?.stage==='held')freeze()
  else continueFilm()
 }
 clock()
}
if(movie.readyState) init()
else movie.addEventListener('loadedmetadata',init,{once:true})
