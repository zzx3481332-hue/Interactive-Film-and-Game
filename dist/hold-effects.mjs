import {chapterAt,turnLimit} from './hold-story.mjs'

// Pointer capture belongs to the light, never to the film. Short taps on the
// two continuous gestures must not also fire the button's synthetic click.
export function bindSpots({marks,points,stop,resume,open}){
 let gesture
 const buttons=Array.from(marks.querySelectorAll('button'))
 function reset(){
  if(!gesture)return
  const {b,timer}=gesture
  gesture=null
  clearTimeout(timer)
  b.classList.remove('engaged')
  b.style.removeProperty('--dx')
  b.style.removeProperty('--dy')
  const fx=b.querySelector('video')
  fx.pause()
  fx.currentTime=0
 }
 function cancel(){
  if(!gesture)return
  reset()
  resume()
 }
 function fire(b){
  reset()
  b.blur()
  open(b.id)
 }
 for(const b of buttons){
  const [x,y]=points[b.id]
  b.style.left=x/19.2+'%'
  b.style.top=y/10.8+'%'
  const fx=b.querySelector('video')
  fx.muted=true
  fx.loop=b.id==='hand'
  b.oncontextmenu=e=>e.preventDefault()
  b.onpointerdown=e=>{
   if(gesture||!e.isPrimary||e.button!==0||marks.hidden)return
   e.preventDefault()
   stop()
   b.setPointerCapture(e.pointerId)
   gesture={b,id:e.pointerId,x:e.clientX,y:e.clientY}
   b.classList.add('engaged')
   fx.currentTime=0
   fx.play().catch(()=>{})
   if(b.id==='lamp')gesture.timer=setTimeout(()=>fire(b),650)
   if(b.id==='eyes')gesture.timer=setTimeout(()=>fx.pause(),280)
  }
  b.onpointermove=e=>{
   if(gesture?.id!==e.pointerId)return
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
   const distance=Math.hypot(dx,dy)
   if(b.id==='eyes'){
    b.style.setProperty('--dx',dx+'px')
    b.style.setProperty('--dy',dy+'px')
    if(distance>=28)fire(b)
   }else if(distance>(b.id==='lamp'?14:7))cancel()
  }
  b.onpointerup=e=>{
   if(gesture?.id!==e.pointerId)return
   if(b.id==='hand'&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<=7)fire(b)
   else cancel()
  }
  b.onlostpointercapture=b.onpointercancel=e=>{if(e.pointerId===gesture?.id)cancel()}
  b.onclick=e=>{if(!e.detail&&!marks.hidden)fire(b)}
 }
 addEventListener('blur',cancel)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
 return active=>{
  reset()
  for(const b of buttons){
   const fx=b.querySelector('video')
   if(active&&b.id==='hand')fx.play().catch(()=>{})
   else fx.pause()
  }
 }
}

// A single-select listbox. The trigger is also the value sent to the narrator.
export function modelPicker({$,selected,save}){
 const trigger=$('model'),list=$('modelList'),root=trigger.parentElement
 const options=Array.from(list.querySelectorAll('[role=option]'))
 function select(option){
  trigger.value=option.value
  $('modelName').textContent=option.textContent
  trigger.setAttribute('aria-label','旁白模型：'+option.textContent)
  for(const row of options)row.setAttribute('aria-selected',String(row===option))
 }
 select(options.find(o=>o.value===selected)||options[0])
 function close(focus=false){
  list.hidden=true
  trigger.setAttribute('aria-expanded','false')
  if(focus)trigger.focus()
 }
 function open(){
  list.hidden=false
  trigger.setAttribute('aria-expanded','true')
  options.find(o=>o.value===trigger.value).focus()
 }
 trigger.onclick=()=>list.hidden?open():close(true)
 for(const row of options)row.onclick=()=>{
  select(row)
  save('model',row.value)
  close(true)
 }
 root.onkeydown=e=>{
  if(e.key==='Escape'&&!list.hidden){
   e.stopPropagation()
   close(true)
   return
  }
  if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return
  e.preventDefault()
  if(list.hidden)open()
  const index=options.indexOf(document.activeElement)
  const next=e.key==='Home'?0:e.key==='End'?options.length-1:index+(e.key==='ArrowUp'?-1:1)
  options[(next+options.length)%options.length].focus()
 }
 root.onfocusout=e=>{if(!root.contains(e.relatedTarget))close()}
 document.addEventListener('pointerdown',e=>{if(!list.hidden&&!root.contains(e.target))close()})
}

function localLine(question){
 if(/我是谁|我的身份|我叫什么/.test(question))return '你是青年从莲花灯里听见的引路人。他正向你伸手。'
 if(/灯|火/.test(question))return '莲花灯里藏着回家的路。看，火苗正朝圣城的方向倾斜。'
 if(/眼|看|神|南迪/.test(question))return '顺着他的目光看去，南迪正踏着云海向断桥走来。'
 if(/哪|这里|桥/.test(question))return '你就在圣城外的断桥边。碎石悬在半空，只有灯火还在动。'
 if(/手|救|抓/.test(question))return '他听见你了。趁碎石还悬在空中，碰一碰他伸来的手指。'
 return '你的声音越过断桥。青年循声抬头，把莲花灯举得更近了。'
}
export function narrator({$,movie,post,reel,round,read,save,notify,stop,resume,scene}){
 const box=$('prompt'),act=$('act'),line=$('line'),send=$('send')
 const memories=[]
 let token=0,busy=false,voice
 const last=read('turns',null)
 const device=document.documentElement.hasAttribute('data-desktop')
 const placeholder=act.placeholder
 const depleted=device?'本机对话已用完':'本轮对话已用完'
 if(device)$('remaining').title='本机剩余对话次数'
 let remaining=!device&&last?.round===round?last.remaining:turnLimit
 function budget(value,fromServer=false){
  if(device&&fromServer&&!busy)remaining=turnLimit
  remaining=Math.max(0,Math.min(remaining,value))
  save('turns',{round,remaining})
  $('remaining').textContent='余 '+remaining+' 次'
  act.disabled=$('mic').disabled=!remaining
  act.placeholder=remaining?placeholder:depleted
 }
 budget(remaining)
 function open(){
  stop()
  $('pauseMenu').hidden=true
  box.hidden=false
  act.oninput()
  act.focus()
 }
 function close(){
  token++
  voice?.abort()
  $('model').disabled=false
  window.speechSynthesis?.cancel()
  box.hidden=$('caption').hidden=true
  $('pauseMenu').hidden=busy=false
  resume()
 }
 $('talk').onclick=open
 $('closeTalk').onclick=close
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 $('mic').hidden=!Speech
 $('mic').onclick=()=>{
  voice?.abort()
  voice=new Speech()
  voice.lang='zh-CN'
  voice.onresult=e=>{act.value=e.results[0][0].transcript.slice(0,200);act.oninput()}
  voice.onerror=e=>{if(e.error!=='aborted')notify('没有听清，请直接输入')}
  voice.start()
 }
 act.oninput=()=>{send.disabled=busy||!remaining||!act.value.trim()}
 act.oninput()
 box.onsubmit=async e=>{
  e.preventDefault()
  const text=act.value.trim()
  if(busy||!text||!remaining)return
  window.speechSynthesis?.cancel()
  const turn=++token
  $('model').disabled=busy=send.disabled=line.hidden=true
  $('caption').hidden=$('thinking').hidden=false
  act.value=''
  budget(remaining-1)
  let answer
  try{
   const time=scene()
   const state={film:'hold',model:$('model').value,time,target:chapterAt(time)?.title,memories}
   const reply=await post('story',{text,state,reel,run:round})
   if(Number.isInteger(reply.remaining))budget(reply.remaining)
   answer=reply.line?.trim()
  }catch(err){
   if(err.code==='dialogue_limit'){
    budget(0)
    if(turn===token){close();notify(depleted)}
    return
   }
  }
  if(turn!==token)return
  line.dataset.source=answer?'story':'local'
  $('caption').querySelector(':scope>span').textContent=answer?'旁白':'旁白 · 本地'
  answer=answer||localLine(text)
  memories.push(text+'：'+answer)
  if(memories.length>6)memories.shift()
  line.replaceChildren()
  for(const [i,part] of answer.split(/(青年|圣城|断桥|南迪|莲花灯|云海|金翼|神殿)/g).entries()){
   const node=document.createElement(i%2?'em':'span')
   node.textContent=part
   line.append(node)
  }
  $('thinking').hidden=true
  $('model').disabled=line.hidden=busy=false
  act.oninput()
  if(!movie.muted&&window.speechSynthesis){
   const speech=new SpeechSynthesisUtterance(answer)
   speech.lang='zh-CN'
   window.speechSynthesis.speak(speech)
  }
 }
 return {open,close,budget}
}
