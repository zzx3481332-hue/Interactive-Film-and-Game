import './fx.mjs'
import {chapters,hold,chapterAt,stageSize} from './hold-story.mjs'
import {animate,viewfinder} from './hold-effects.mjs'
import {playerKey,mergeJobs} from './rail.mjs'

const $=id=>document.getElementById(id)
const movie=$('master'),game=$('game'),stage=$('stage'),branch=$('branch')
const finder=viewfinder($('pov'))
const key='cloudhold.v1.'
function read(name,fallback){
 try{return JSON.parse(localStorage.getItem(key+name))??fallback}catch{return fallback}
}
function save(name,value){
 try{localStorage.setItem(key+name,JSON.stringify(value))}catch{}
}
const reel=playerKey(read,save)
const journal=read('journal',[])
let score=read('score',80),jobs=read('jobs',[])
let mode='film',act,armed=true,quiet,note,stopFX,returnMode
let x=0,y=0,zoom=1
const question='云海翻涌，莲花灯忽然一亮。你要抓住什么？'
const lines={
 lamp:['握紧莲花灯','莲花灯亮起，远处传来三声钟响。'],
 hand:['抓住他的手','指尖掠过，一股暖流托住了你。'],
 eyes:['借他的眼睛','断桥尽头，圣城仍在云海上方。']
}
const picture=()=>mode==='eyes'||mode==='photo'
const preview=()=>picture()||['hand','lamp','branch'].includes(mode)
function icon(name){return '<i data-lucide="'+name+'"></i>'}
function icons(){window.lucide?.createIcons()}
function words(el,text){
 el.replaceChildren()
 for(const part of text.split(/(莲花灯|断桥|圣城|青年|云海|南迪|迦楼罗|飞象|神殿|金翼)/g)){
  if(!part)continue
  if(/^(莲花灯|断桥|圣城|青年|云海|南迪|迦楼罗|飞象|神殿|金翼)$/.test(part)){
   const em=document.createElement('em');em.textContent=part;el.append(em)
  }else el.append(document.createTextNode(part))
 }
}
function say(text){
 clearTimeout(note)
 $('note').hidden=!text
 $('note').textContent=text
 if(text)note=setTimeout(()=>$('note').hidden=true,2600)
}
function remember(label,line){
 journal.unshift({title:act.title,label,line})
 journal.length=Math.min(journal.length,100)
 save('journal',journal)
}
function points(value){
 score=value
 $('score').textContent=score
 $('meter').style.width=score+'%'
 save('score',score)
}
function wake(){
 game.classList.remove('quiet')
 clearTimeout(quiet)
 if(mode==='film')quiet=setTimeout(()=>{
  if(mode==='film'&&$('extras').hidden&&!$('panel').open)game.classList.add('quiet')
 },3200)
}
function layout(){
 const {width,height}=stageSize(innerWidth,innerHeight)
 const maxX=Math.max(0,(width*zoom-innerWidth)/2),maxY=Math.max(0,(height*zoom-innerHeight)/2)
 x=Math.max(-maxX,Math.min(x,maxX));y=Math.max(-maxY,Math.min(y,maxY))
 Object.assign(stage.style,{width:width+'px',height:height+'px',transform:'translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+zoom+')'})
}
function resetCamera(){x=y=0;zoom=1;layout()}
for(const [id,[u,v]] of Object.entries(hold.points)){
 const b=$(id)
 b.style.left=u/19.2+'%';b.style.top=v/10.8+'%'
 b.onclick=()=>action(id)
}
function chapter(a){
 if(!a||a===act)return
 act=a
 $('progress').textContent=(chapters.indexOf(a)+1)+' / 6'
 for(const button of document.querySelectorAll('[data-chapter]')){
  const current=button.dataset.chapter===a.key
  button.parentElement.classList.toggle('active',current)
  if(current)button.setAttribute('aria-current','step')
  else button.removeAttribute('aria-current')
 }
 $('branches').hidden=a.key!=='fall'&&!jobs.length
}
function setMode(next){
 mode=game.dataset.mode=next
 wake()
 $('scene').hidden=next!=='held'||!$('prompt').hidden
 $('marks').hidden=next!=='held'
 $('depth').classList.toggle('on',next==='held'||next==='lamp'||next==='hand')
 $('finder').hidden=!picture()
 $('exit').hidden=!['hand','lamp','branch'].includes(next)
 $('next').innerHTML=next==='film'?icon('pause')+'暂停':next==='end'?icon('rotate-ccw')+'重新放映':icon('play')+'继续主线'
 $('shoot').hidden=next!=='held'
 $('snap').disabled=movie.readyState<2
 $('reply').hidden=next!=='end'
 if(next==='end')words($('reply'),'金翼穿过云海，青年带着莲花灯回到了圣城。')
 extras(false)
 icons()
}
function anchor(){
 armed=false
 movie.pause()
 if(Math.abs(movie.currentTime-hold.time)>.001)movie.currentTime=hold.time
 chapter(chapterAt(hold.time))
 words($('story'),question)
 setMode('held')
 save('resume',hold.time)
}
function play(){
 armed=movie.currentTime<hold.time-.01
 resetCamera()
 setMode('film')
 movie.play().catch(e=>{
  if(e.name!=='AbortError'){setMode('paused');say('点「继续主线」开始放映')}
 })
}
function jump(time){
 if(preview())return
 closeTalk()
 $('panel').close()
 resetCamera()
 if(time===hold.time){anchor();return}
 movie.currentTime=time
 chapter(chapterAt(time))
 save('resume',time)
 play()
}
function toggle(){
 if(preview()||!$('prompt').hidden)return
 if(mode==='film'){movie.pause();setMode('paused')}
 else if(mode==='end')jump(0)
 else play()
}
function frame(){
 if(mode==='film'&&!movie.seeking){
  if(armed&&movie.currentTime>=hold.time)anchor()
  else chapter(chapterAt(movie.currentTime))
 }
 requestAnimationFrame(frame)
}
movie.onended=()=>{setMode('end');save('resume',0)}
movie.onerror=()=>{setMode('paused');say('未能加载影片，请检查网络或本地素材。')}
movie.ontimeupdate=()=>{
 if(mode==='film'&&!movie.seeking&&movie.currentTime<hold.duration-.1)
  save('resume',Math.floor(movie.currentTime*24)/24)
}
movie.onloadeddata=movie.onseeked=movie.oncanplay=()=>{
 $('snap').disabled=movie.readyState<2
}
let bell
function ring(){
 if(!window.AudioContext)return
 bell??=new AudioContext()
 bell.resume()
 for(const [i,f] of [440,660,550].entries()){
  const at=bell.currentTime+i*.48
  const o=bell.createOscillator(),gain=bell.createGain()
  o.frequency.value=f
  gain.gain.setValueAtTime(.0001,at)
  gain.gain.exponentialRampToValueAtTime(.045,at+.025)
  gain.gain.exponentialRampToValueAtTime(.0001,at+1.22)
  o.connect(gain).connect(bell.destination)
  o.start(at);o.stop(at+1.24)
 }
}
function returnToFilm(){
 if(!preview())return
 stopFX?.();stopFX=null
 if(mode==='lamp'&&bell){bell.close();bell=null}
 if(mode==='branch'){
  branch.pause();branch.hidden=true
  branch.removeAttribute('src');branch.load()
 }
 if(picture())finder.close()
 say('')
 setMode(returnMode)
}
async function action(kind){
 if(mode!=='held'||!$('prompt').hidden)return
 const cost=kind==='eyes'?10:5
 if(score<cost){
  if(confirm('耐心值不足。恢复到 100，继续探索？'))points(100)
  else return
 }
 returnMode='held'
 if(kind==='eyes'){
  setMode('eyes')
  try{
   if(!await finder.open())return
  }catch{
   returnToFilm();say('第一视角加载失败，请稍后再试');return
  }
 }
 points(score-cost)
 remember(...lines[kind])
 if(kind!=='eyes'){
  setMode(kind)
  stopFX=animate($('magic'),kind,returnToFilm)
  if(kind==='lamp'&&!movie.muted)ring()
  say(lines[kind][1])
 }
}
$('one').onclick=()=>action('lamp')
$('two').onclick=()=>action('hand')
$('return').onclick=$('exit').onclick=returnToFilm
$('next').onclick=toggle
$('snap').onclick=async()=>{
 if(preview()||movie.readyState<2)return
 if(mode==='film'){movie.pause();setMode('paused')}
 returnMode=mode
 await finder.open(movie)
 setMode('photo')
}
$('out').onclick=()=>finder.scale(1/1.2)
$('in').onclick=()=>finder.scale(1.2)
$('center').onclick=finder.center
$('shutter').onclick=()=>{finder.photo();say('已拍摄 · 不含界面')}
$('back').onclick=()=>jump(hold.time)
$('reset').onclick=()=>jump(0)
$('sound').onclick=()=>{
 movie.muted=!movie.muted
 $('sound').textContent=movie.muted?'开启声音':'关闭声音'
}
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{say('此浏览器暂不支持全屏')}
}
function extras(open){
 $('extras').hidden=!open
 $('more').setAttribute('aria-expanded',String(open))
}
$('more').onclick=()=>extras($('extras').hidden)
$('fold').onclick=()=>{
 $('nodes').hidden=!$('nodes').hidden
 $('fold').setAttribute('aria-expanded',String(!$('nodes').hidden))
 save('fold',$('nodes').hidden)
}

function closeTalk(){
 $('prompt').hidden=true
 $('tools').hidden=false
 $('scene').hidden=mode!=='held'
 $('act').blur()
}
function talk(){
 if(preview())return
 if(mode==='film'){movie.pause();setMode('paused')}
 extras(false)
 $('scene').hidden=$('tools').hidden=true
 $('prompt').hidden=false
 $('act').value=read('draft.'+act.key,'')
 $('act').focus()
}
$('talk').onclick=talk
$('closeTalk').onclick=closeTalk
$('act').oninput=()=>save('draft.'+act.key,$('act').value)
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
$('mic').hidden=!Speech
$('mic').onclick=()=>{
 const voice=new Speech()
 voice.lang='zh-CN'
 voice.onresult=e=>{
  $('act').value=e.results[0][0].transcript.slice(0,200)
  $('act').oninput()
 }
 voice.onerror=()=>say('没有听清，请直接输入')
 voice.start()
}
async function post(path,body){
 const res=await fetch('api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!res.ok)throw Error(String(res.status))
 return res.json()
}
function state(){
 return {film:'hold',time:mode==='held'?hold.time:Math.min(movie.currentTime,hold.duration-.042),
  target:act.title,memories:journal.slice(0,8).reverse().map(j=>j.label+'：'+j.line)}
}
let reactionTimer,busy=false
$('prompt').onsubmit=async e=>{
 e.preventDefault()
 const text=$('act').value.trim()
 if(!text||busy)return
 busy=true
 const current=act
 $('send').disabled=true
 say('正在倾听…')
 try{
  const answer=await post('story',{state:state(),text})
  if(act!==current||preview())return
  save('draft.'+act.key,'')
  closeTalk();say('')
  remember(text,answer.line)
  if(mode==='held'){
   words($('story'),answer.line)
   if(answer.visual)save('visual',answer.visual)
  }else{
   $('reply').hidden=false
   words($('reply'),answer.line)
  }
  game.dataset.reaction=answer.effect
  clearTimeout(reactionTimer)
  reactionTimer=setTimeout(()=>delete game.dataset.reaction,2100)
 }catch{say('暂时没有收到回应，输入已保留。')}
 finally{busy=false;$('send').disabled=false}
}
function panel(studio){
 if(preview())return
 if(mode==='film'){movie.pause();setMode('paused')}
 closeTalk()
 $('heading').textContent=studio?'拍摄支线 · 云海失重':'预演记录'
 $('studio').hidden=!studio
 $('history').hidden=studio
 if(studio){
  $('idea').value=read('idea',read('visual',defaultIdea))
  updateIdea()
 }else{
  const history=$('history')
  history.textContent=journal.length?'':'还没有预演。试试断桥上的三个标记。'
  for(const j of journal){
   const entry=document.createElement('article'),b=document.createElement('b'),p=document.createElement('p')
   b.textContent=j.title+' · '+j.label;words(p,j.line)
   entry.append(b,p);history.append(entry)
  }
 }
 if(studio)$('charge').textContent='生成视频按实际用量计费，确认后才会提交。'
 $('panel').showModal()
 if(studio)$('idea').focus()
}
$('journal').onclick=()=>panel(false)
$('closePanel').onclick=()=>$('panel').close()
$('panel').onclick=e=>{if(e.target===$('panel')&&!$('panel').matches(':hover'))$('panel').close()}
function make(){
 if(preview())return
 if(mode!=='held')jump(hold.time)
 panel(true)
}
const defaultIdea='让白羽飞象翻身接住青年，灯芯迎风摇晃。'
let submitting=false
function updateIdea(){
 $('count').textContent=$('idea').value.length+' / 500'
 $('generate').disabled=submitting||!$('idea').value.trim()
}
$('shoot').onclick=make
$('idea').oninput=()=>{save('idea',$('idea').value);updateIdea()}
$('restore').onclick=()=>{$('idea').value=defaultIdea;$('idea').oninput()}
$('studio').onsubmit=async e=>{
 e.preventDefault()
 const prompt=$('idea').value.trim()
 if(!prompt||submitting||mode!=='held'||!confirm('按实际用量计费，生成 4 秒支线并继续主线？'))return
 submitting=true;updateIdea()
 try{
  const job=await post('render',{kind:'video',state:state(),prompt,reel,confirm:true,frame:{src:hold.src,time:hold.time}})
  $('panel').close()
  updateJobs([job])
  if(mode==='held'&&job.status==='pending')play()
 }catch(err){
  $('charge').textContent=err.message==='503'?'当前未开放支线拍摄。':err.message==='429'?'当前拍摄繁忙或已达限额。':'未确认提交结果，请先查看左侧记录。'
 }finally{submitting=false;updateIdea()}
}

function replay(job){
 if(preview())return
 jump(hold.time)
 returnMode='held'
 setMode('branch')
 branch.muted=movie.muted
 branch.onplaying=()=>{branch.hidden=false}
 branch.onended=returnToFilm
 branch.src=job.asset
 branch.play().catch(()=>{
  if(mode==='branch'){returnToFilm();say('镜头暂不可用')}
 })
}
let pollTimer
function updateJobs(rows){
 jobs=mergeJobs(jobs,rows.filter(j=>j.film==='hold'))
 save('jobs',jobs)
 const shelf=$('branches')
 shelf.hidden=act?.key!=='fall'&&!jobs.length
 shelf.replaceChildren()
 for(const j of jobs){
  const b=document.createElement('button')
  b.innerHTML='<img src="media/reel.svg" alt="">'
  b.title=j.label
  b.disabled=j.status!=='ready'||!j.asset
  b.append(j.status==='pending'?'支线生成中':b.disabled?'待核实':j.title.split(' · ').at(-1))
  b.onclick=()=>replay(j)
  shelf.append(b)
 }
 const fork=document.createElement('button')
 fork.id='fork';fork.innerHTML=icon('share-2')+'拍支线';fork.onclick=make
 shelf.append(fork);icons()
 clearTimeout(pollTimer)
 if(jobs.some(j=>j.status==='pending'))pollTimer=setTimeout(syncJobs,9000)
}
async function syncJobs(){
 try{updateJobs((await post('branches',{reel})).branches)}
 catch{if(jobs.some(j=>j.status==='pending'))pollTimer=setTimeout(syncJobs,20000)}
}
for(const a of chapters){
 const row=document.createElement('div'),b=document.createElement('button')
 row.className='step'
 b.dataset.chapter=a.key;b.textContent=a.title;b.onclick=()=>jump(a.start)
 row.append(b)
 if(a.key==='fall'){
  const shelf=document.createElement('div')
  shelf.id='branches';row.append(shelf)
 }
 $('nodes').append(row)
}
let drag
game.addEventListener('pointerdown',e=>{
 wake()
 if(!e.target.closest('#extras,#more'))extras(false)
 if(e.target!==stage&&e.target!==$('pov'))return
 if(e.button!==0)return
 drag={x:e.clientX,y:e.clientY,moved:false,id:e.pointerId}
 e.target.setPointerCapture(e.pointerId)
})
game.addEventListener('pointermove',e=>{
 wake()
 if(!drag||e.pointerId!==drag.id)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.moved&&Math.hypot(dx,dy)<4)return
 drag={x:e.clientX,y:e.clientY,moved:true,id:e.pointerId}
 if(picture())finder.move(dx,dy)
 else if(mode==='held'){
  zoom=1.1;x+=dx;y+=dy;layout()
 }
})
game.onpointercancel=()=>{drag=null}
game.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return
 if(!drag.moved&&['film','paused'].includes(mode))toggle()
 drag=null
}
addEventListener('wheel',e=>{
 if(e.ctrlKey){e.preventDefault();return}
 if(picture()){e.preventDefault();finder.scale(Math.exp(-.001*e.deltaY))}
},{passive:false})
addEventListener('keydown',e=>{
 if($('panel').open||e.isComposing)return
 if(e.key==='Escape'){
  if(preview())returnToFilm()
  else if(!$('prompt').hidden)closeTalk()
  else extras($('extras').hidden)
  return
 }
 if(!$('prompt').hidden||e.ctrlKey||e.altKey||e.metaKey)return
 const k=e.key.toLowerCase()
 if(picture()){
  if(k==='p')$('shutter').click()
  if(k==='+'||k==='=')finder.scale(1.2)
  if(k==='-')finder.scale(1/1.2)
  if(k.startsWith('arrow'))finder.move(k==='arrowleft'?35:k==='arrowright'?-35:0,k==='arrowup'?30:k==='arrowdown'?-30:0)
  return
 }
 if(preview()||e.repeat)return
 if(k==='enter'&&e.target.matches('button:focus-visible'))return
 if(k==='enter'){e.preventDefault();talk()}
 if(k===' '){e.preventDefault();toggle()}
 if(k==='1')action('lamp')
 if(k==='2')action('hand')
 if(k==='j')panel(false)
})
addEventListener('resize',layout)
points(score)
chapter(chapters[0])
if(read('fold',false))$('fold').click()
layout()
updateJobs([]);syncJobs()
function start(){
 const time=read('resume',0)
 jump(chapterAt(time)?time:0)
 frame()
}
if(movie.readyState>=1)start()
else movie.addEventListener('loadedmetadata',start,{once:true})
