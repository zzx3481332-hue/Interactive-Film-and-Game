import {eyeOpen,chapterAt,turnLimit} from './hold-story.mjs'

export function eyelid(lids,open){
 lids.hidden=open>=1
 lids.style.background=open<=.001?'black':
  'radial-gradient(ellipse 150% '+(open*142)+'% at 50% 48%,transparent 52%,#000 80%)'
}

// Keep looking through the same moving cloud texture as the branch tail.
export function blink({movie,take,game,lids},done){
 lids.hidden=false
 take.classList.remove('playing')
 function update(){
  const t=movie.currentTime,open=eyeOpen(t)
  eyelid(lids,open)
  if(open<=.001)game.dataset.blacked='true'
  if(t<41.79)requestAnimationFrame(update)
  else{
   lids.hidden=true
   done()
  }
 }
 update()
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
 let remaining=last?.round===round?last.remaining:turnLimit
 function budget(value){
  remaining=Math.max(0,Math.min(remaining,value))
  save('turns',{round,remaining})
  $('remaining').textContent='余 '+remaining+' 次'
  act.disabled=$('mic').disabled=!remaining
  if(!remaining)act.placeholder='本轮对话已用完'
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
    if(turn===token){close();notify('本轮对话已用完')}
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
