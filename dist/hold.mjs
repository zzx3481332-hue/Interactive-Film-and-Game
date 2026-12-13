import './fx.mjs'
import {hold,checkpoint,stageSize,voices} from './hold-story.mjs'
import {playerKey} from './rail.mjs'
import {narrator,blink} from './hold-effects.mjs'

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
 $('marks').hidden=$('talk').hidden=value!=='held'
 $('depth').classList.toggle('on',value==='held')
 $('retry').hidden=$('notice').hidden=true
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
 b.hidden=false
 b.textContent=label
 b.onclick=()=>{b.hidden=true;fn()}
}
function playMovie(){
 movie.play().catch(()=>retry('继续放映',()=>{if(movie.error)movie.load();playMovie()}))
}
function playTake(path){
 source=path
 take.muted=movie.muted
 take.src=path
 take.play().catch(()=>{
  if(source===path)retry('播放此片段',()=>playTake(path))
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
 }else if(mode==='branch'){
  const finish=()=>{
   enter('blink')
   blink({movie,take,game,lids:$('lids')},()=>enter('final'))
   playMovie()
  }
  if(movie.currentTime!==hold.join)movie.currentTime=hold.join
  if(movie.seeking)movie.addEventListener('seeked',finish,{once:true})
  else finish()
 }
}
const selected=read('model',voices[0])
$('model').value=voices.includes(selected)?selected:voices[0]
$('model').onchange=()=>save('model',$('model').value)
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const round=resume?.round||id()
const talk=narrator({$,movie,post,reel,round,read,save,notify,stop:()=>clearTimeout(nextTimer),resume:schedule})
addEventListener('keydown',e=>{
 if(e.code==='Space'&&!e.target.closest('form,button,dialog')&&['touch','film','branch','final'].includes(mode)){
  e.preventDefault()
  const active=mode==='touch'||mode==='branch'?take:movie
  if(e.repeat||active.ended||active.readyState<2)return
  if(active.paused)active.play().catch(()=>notify('按空格继续播放'))
  else active.pause()
  return
 }
 if(mode!=='held'||e.isComposing)return
 if(e.key==='Escape')talk.close()
 if(e.key==='Enter'&&!e.target.closest('button,form')){
  e.preventDefault()
  talk.open()
 }
})
function schedule(){
 clearTimeout(nextTimer)
 if(!touched||mode!=='held')return
 nextTimer=setTimeout(()=>{
  if(document.hidden){schedule();return}
  continueFilm()
 },3200)
}
function continueFilm(){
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
 }
}

const panel=$('panel'),idea=$('idea'),status=$('status')
let progress,legacy=false,pollTimer,querying=false
function persist(stage){
 progress={stage,round,run:progress?.run||id(),prompt:idea.value}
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
  edit()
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
 $('generate').hidden=$('cost').hidden=$('saved').hidden=true
 $('edit').hidden=$('confirm').hidden=false
 status.textContent='确认后按实际用量计费，完成后自动放映并接回主线。'
 $('confirm').focus()
}
function waiting(){
 enter('waiting')
 persist('pending')
 idea.readOnly=true
 $('heading').textContent='支线生成中'
 status.textContent='完成后自动放映，刷新后也能找回进度。'
 $('check').hidden=$('generate').hidden=$('edit').hidden=$('confirm').hidden=$('saved').hidden=$('cost').hidden=true
 idea.oninput()
}
function queryOnly(text){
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
  edit('这次没有生成成功。请调整后重新确认。')
 }else queryOnly('原任务的结果还未确认，请稍后查询。')
}
$('confirm').onclick=async()=>{
 if(mode!=='rescue'||$('confirm').hidden)return
 waiting()
 try{
  handle(await post('render',{kind:'video',state:{film:'hold',time:hold.fall},frame:{src:hold.src,time:hold.fall},
   run:progress.run,reel,confirm:true,prompt:progress.prompt.trim()}))
 }catch(err){
  if([400,401,429,503].includes(err.status)){
   edit(err.status===429?'暂时无法接单，请稍后再试。':'暂时无法提交，请检查连接后重试。')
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
async function loadShelf(){
 let jobs
 try{jobs=(await post('branches',{reel})).branches}catch{return}
 for(const list of [$('legacy'),$('saved')])list.replaceChildren()
 for(const job of jobs){
  if(job.film!=='hold'||job.status!=='ready'||!job.asset||job.frame?.src!==hold.src)continue
  const old=job.frame.time===hold.time&&job.joinTime===hold.time
  if(!old&&!(job.run&&job.frame.time===hold.fall&&job.joinTime===hold.join))continue
  const b=document.createElement('button')
  b.type='button'
  b.textContent='▷ '+(job.title||'救援支线').split(' · ').at(-1)
  b.onclick=()=>{
   if(old&&mode==='held'){
    talk.close()
    legacy=true
    enter('touch')
    playTake(job.asset)
   }else if(!old&&mode==='rescue')playBranch(job)
  }
  $(old?'legacy':'saved').append(b)
 }
}
function init(){
 if(resume?.stage==='rescue'||resume?.stage==='pending')rescue()
 else{
  loadShelf()
  if(resume?.stage==='held')freeze()
  else continueFilm()
 }
 clock()
}
if(movie.readyState) init()
else movie.addEventListener('loadedmetadata',init,{once:true})
