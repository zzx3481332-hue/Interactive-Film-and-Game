import {playCuts,hold,resume,crossing,here} from './camera.mjs'
import {start,places,play,sequence} from './world.mjs'
import {toggle,chime} from './fx.mjs'
const $=s=>document.getElementById(s), read=(k,d)=>{try{return JSON.parse(localStorage.getItem('bound.v4.'+k))??d}catch{return d}}
const save=(k,v)=>{try{localStorage.setItem('bound.v4.'+k,JSON.stringify(v))}catch{notice('当前浏览器无法保存进度。')}}
let stack=read('story',[start()]),jobs=read('jobs',[]),state=stack.at(-1),busy=false,info={},toastTime,custom=null,confirmAction
if(!state||!Object.hasOwn(places,state.place)){stack=[start()];state=stack[0]}
const icons=()=>window.lucide?.createIcons()
function button(text,action){const b=document.createElement('button');b.textContent=text;b.onclick=action;return b}
function notice(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(toastTime);toastTime=setTimeout(()=>$('toast').hidden=true,4200)}
const setIcon=(id,name,label)=>{let el=$(id);el.innerHTML='<i data-lucide="'+name+'"></i>';el.title=label;el.setAttribute('aria-label',label);icons()}
async function api(path,body){
 const r=await fetch('api/'+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})
 if(r.status===401){location.reload();throw Error('登录已过期')}
 const j=await r.json()
 if(!r.ok)throw Error(j.error==='busy'?'已有同类镜头在制作，请等它完成。':r.status===429?'调用次数已达限制，请稍后再试。':'模型未返回可用结果')
 return j
}
function changeText(prev){
 const add=[...state.items,...state.props].filter(x=>!prev?.items.includes(x)&&!prev?.props.includes(x))
 return [add.length?'获得 · '+add.join('、'):'',state.bond>prev?.bond?'陆川更信任你了':'',state.bond<prev?.bond?'陆川有些迟疑':''].filter(Boolean).join('　')
}
let mode='film',hintTimer,fadeTimer
function modeTo(next,keep=false){
 if(busy)return
 mode=next
 const flying=crossing()&&!custom
 $('continue').hidden=!flying;$('map').hidden=flying
 $('actions').hidden=next!=='actions'
 $('prompt').hidden=next!=='write'
 $('points').hidden=next!=='actions'||!!state.realm||!!state.ending||!!custom||flying
 $('hint').hidden=true
 if(next==='film'){if(!keep){resume();if(!custom)showLine()}}
 else{hold();showLine()}
 if(next==='write')$('act').focus()
}
function showLine(){
 clearTimeout(fadeTimer);$('transcript').hidden=false
 fadeTimer=setTimeout(()=>{if(mode==='film'&&!state.ending)$('transcript').hidden=true},Math.max(6800,state.line.length*240))
}
$('game').addEventListener('settled',()=>{
 if(mode!=='film')return
 $('hint').textContent=state.ending?'轻触画面回溯':matchMedia('(pointer:coarse)').matches?'轻触画面互动':'轻触画面互动 · 回车对话'
 $('hint').hidden=false
 clearTimeout(hintTimer);hintTimer=setTimeout(()=>$('hint').hidden=true,4900)
})
$('game').addEventListener('filmerror',()=>notice('此镜头无法播放，轻触画面后选择重播。'))
$('photo').onerror=()=>notice('剧照加载失败，轻触画面后可以回溯。')
let down
$('game').onpointerdown=e=>{down=[e.clientX,e.clientY]}
$('game').onclick=e=>{
 if(e.target.closest('button,form')||busy)return
 if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>10)return
 modeTo(mode==='film'?'actions':'film')
}
$('continue').onclick=()=>modeTo('film')
$('compose').onclick=()=>modeTo('write')
function motionLine(){
 return {leap:'钢厂起跳，穿过林隙。',glide:'压低身子，我们要从水面掠过去。',soar:'抓紧，龙要带我们冲过钟楼了。',paper:'跟着纸鹤，别松开那根金线。'}[$('game').dataset.shot]||'准备穿过裂隙。'
}
$('game').addEventListener('cut',()=>{
 if(!custom){
  $('line').textContent=crossing()?motionLine():state.line
  showLine()
 }
})
function display(prev){
 const wasPreview=!!custom
 custom=null
 const room=places[state.place]
 $('game').dataset.weather=state.weather;$('game').dataset.flow=state.flow
 $('place').textContent=state.realm?'镜中世界':room.name
 $('goal').textContent=state.ending?'这条时间线已经结束':state.items.includes('铜哨')?(state.items.includes('回声苔')?'去龙城，让两声哨音一起响起':'找到让哨音一分为二的办法'):'找出困住陆川的那一秒'
 $('ending').textContent=state.ending?'结局 · '+state.ending:''
 $('line').textContent=state.line
 $('source').textContent={ai:'GPT 续写',rules:'本地剧情',film:'预设剧情'}[state.source]+' · AI 生成画面'
 $('change').textContent=prev?changeText(prev):''
 $('compose').hidden=!!state.ending;$('again').hidden=!state.ending
 $('back').disabled=stack.length<2||busy
 $('transcript').animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:320})
 $('points').replaceChildren()
 let points=room.points
 if(state.place==='city'&&state.items.includes('龙的信任'))points=[...points.slice(0,2),['ride','骑上巨龙',77,33]]
 if(state.place==='forge')points=[...points,['flight','飞越三界',49,64]]
 if(!state.ending&&!state.realm)for(const [key,name,x,y] of points){
  const b=button('',()=>move({key}));b.className='point';b.dataset.key=key
  if(key==='flight')b.id=key
  b.style.left='clamp(42px,'+x+'%,100% - 42px)';b.style.top=y+'%'
  b.append(document.createElement('em'),document.createElement('span'));b.lastChild.textContent=name
  $('points').append(b)
 }
 const same=prev&&!wasPreview&&!state.ending&&!state.via&&prev.place===state.place&&prev.shot===state.shot&&prev.realm?.asset===state.realm?.asset
 modeTo('film',true);showLine()
 if(!same){
  if(state.realm)playCuts([state.realm.asset],state.realm.kind==='image')
  else playCuts(sequence(state))
 }
 if(prev)chime(state.place)
}
function rewind(i){
 if(busy)return
 stack=stack.slice(0,i+1);state=stack.at(-1);save('story',stack);display()
}
function reset(){if(busy)return;state=start();stack=[state];save('story',stack);display()}
function lock(v){
 busy=v;$('act').disabled=v;$('send').disabled=v;$('map').disabled=v;$('back').disabled=v||stack.length<2
 $('studio').disabled=v;$('points').hidden=true;$('hint').hidden=!v
 $('hint').classList.toggle('waiting',v)
 if(v){$('hint').textContent='陆川正在回应';$('prompt').hidden=true;hold()}
}
async function move({key,text}){
 if(busy||state.ending)return
 const prev=state
 let ai=null
 if(text){
  lock(true)
  try {ai=await api('story',{state:{...state,motion:crossing()?motionLine():''},text})}
  catch(e){notice(e.message+'，本轮使用本地剧情。')}
  finally {lock(false)}
 }
 state=play(prev,{key,text,ai})
 if(!prev.realm&&prev.place==='forge'&&((text&&/纸鹤|纸鸟/.test(text)&&/飞往|飞向|跟随|跟着|跟上|引路|带路|带我|穿过/.test(text))||key==='paper')){
  state.place='forest';state.shot='forest';state.via='paper';state.history.at(-1).place='forest'
  if(!state.seen.includes('forest'))state.seen.push('forest')
  if(!state.props.some(x=>x.includes('纸鹤')))state.props.push('纸鹤')
  if(key==='paper'){state.line='纸鹤把钢梁和树根缝到了一起。沿着这缕金线走，我在林子另一边等你。';state.history.at(-1).action='跟着纸鹤穿过裂隙';state.history.at(-1).line=state.line}
 }
 stack=[...stack,state].slice(-32);save('story',stack);$('act').value='';display(prev)
}
$('prompt').onsubmit=e=>{e.preventDefault();const text=$('act').value.trim();if(text)move({text});else $('act').focus()}
$('act').onkeydown=e=>{if(e.key==='Enter'&&e.isComposing)e.preventDefault()}
$('back').onclick=()=>rewind(stack.length-2)
$('again').onclick=reset
$('sound').onclick=()=>{const on=toggle(state.place);setIcon('sound',on?'volume-2':'volume-x',on?'关闭音效':'开启音效');notice(on?'场景音效已开启':'场景音效已关闭')}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>notice('当前浏览器不支持全屏。'))
document.onfullscreenchange=()=>setIcon('full',document.fullscreenElement?'minimize':'maximize',document.fullscreenElement?'退出全屏':'全屏')

$('replay').onclick=()=>display()
function journal(){
 $('memory').textContent='随身物品：'+([...state.items,...state.props].join('、')||'暂无')+'　·　信任 '+state.bond
 if(state.memories.length){const p=document.createElement('p');p.textContent='陆川记得：'+state.memories.slice(-4).join('；');$('memory').append(p)}
 $('events').replaceChildren()
 stack.map((s,i)=>{
  const b=button(s.turn?'第 '+s.turn+' 步 · '+s.history.at(-1).action:'起点 · 悬空钢厂',()=>{$('log').close();rewind(i)})
  const small=document.createElement('small');small.textContent=s.line;b.append(small);b.title='回到这里'
  b.disabled=s===state||busy;$('events').prepend(b)
 })
}
function worlds(){
 $('routes').replaceChildren()
 for(const [k,r] of Object.entries(places)){
  const b=button(r.name,()=>{$('worlds').close();move({key:k})})
  const label=document.createElement('small');label.textContent=!state.realm&&k===state.place?'所在世界':state.seen.includes(k)?'再次前往':'前往探索'
  b.append(label);b.disabled=(!state.realm&&state.place===k)||!!state.ending;$('routes').append(b)
 }
 if(state.place==='forge'&&!state.realm&&!state.ending)$('routes').append(button('跟随纸鹤 · AI 隐藏路线',()=>{$('worlds').close();move({key:'paper'})}))
}
function ask(title,detail,fn){
 $('question').textContent=title;$('detail').textContent=detail;confirmAction=fn;$('confirm').showModal()
}
$('yes').onclick=()=>{$('confirm').close();confirmAction?.()}
$('cancel').onclick=()=>$('confirm').close()
$('reset').onclick=()=>ask('从头开始？','当前旅程会被清空，已生成的镜头会保留。',()=>{$('log').close();reset()})
for(const dialog of document.querySelectorAll('dialog')){
 const close=button('',()=>dialog.close());close.innerHTML='<i data-lucide="x"></i>';close.className='close';close.setAttribute('aria-label','关闭');dialog.append(close)
 dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
}
for(const el of document.querySelectorAll('[data-dialog]'))el.onclick=()=>{
 const id=el.dataset.dialog
 ;({log:journal,worlds,make:studio})[id]();$(id).showModal()
}
function preview(asset,kind){
 $('make').close();custom=asset;modeTo('film',true);playCuts([asset],kind==='image')
 $('transcript').hidden=true
}
function listJobs(){
 $('jobs').replaceChildren()
 $('studio').querySelector('b').hidden=!jobs.some(j=>j.status==='pending'||j.unread)
 for(const j of jobs){
  const b=button((j.kind==='image'?'剧照':'视频')+' · '+({ready:state.ending?'查看镜头':'进入此镜头',failed:'生成失败',pending:'制作中',uncertain:'结果未确认，请勿重复提交'}[j.status]),()=>{
   j.unread=false;save('jobs',jobs);listJobs()
   if(state.ending){preview(j.asset,j.kind);return}
   $('make').close()
   const prev=state
   state=play(prev,{realm:j});stack=[...stack,state].slice(-32);save('story',stack);display(prev)
  })
  b.disabled=j.status!=='ready';b.className='job';$('jobs').append(b)
 }
}
function studio(){
 $('scene').value=state.echo||places[state.place].name+'，'+(state.history.at(-1)?.action||'钢厂天窗透下金色阳光，红围巾青年在熔炉上方腾跃，火星从脚下飞起').replace(/[。！？]+$/,'')+'。'+state.line
 $('sampleVideo').hidden=false;$('sampleImage').hidden=!info.sampleImage
 $('createVid').disabled=!info.video;$('createImg').disabled=!info.story
 $('modelTip').textContent=info.story?'对白 · '+info.models.story+'　图片 · '+info.models.image+'　视频 · '+info.models.video:'本机预览，当前未连接生成服务。'
 listJobs()
}
$('sampleVideo').onclick=()=>preview('media/paper.mp4','video')
$('portrait').onclick=()=>preview('media/face.mp4','video')
$('sampleImage').onclick=()=>preview('art/sample.png','image')
async function refresh(){
 for(const j of jobs.filter(j=>j.status==='pending')){
  try{
   const result=await api('job/'+j.id);Object.assign(j,result)
   if(j.status==='ready'){j.unread=true;notice('新镜头已就绪，轻触画面后点胶片查看。')}
   if(j.status==='uncertain'||j.status==='failed')notice('请在生成镜头中查看任务状态。')
   save('jobs',jobs);listJobs()
  }catch{}
 }
}
let submitting=false
function create(kind){
 const prompt=$('scene').value.trim();if(!prompt||submitting)return
 const frame=kind==='video'&&here()&&!$('movie').hidden?{src:here(),time:Number($('movie').currentTime.toFixed(3))}:null
 const name=kind==='image'?'一张 4K 图片':'一段 1080P 视频（4 秒）'
 ask('确认生成'+name+'？',(frame?'从当前停住的画面接拍。':'')+'将把上方分镜发送至 AnyFast，按供应商实际用量计费。无需停在此处等待。',async()=>{
  if(submitting)return
  submitting=true;$('createVid').disabled=$('createImg').disabled=true
  try{
   const job=await api('render',{state,kind,prompt,frame,confirm:true})
   job.label=prompt.slice(0,120);jobs=[job,...jobs.filter(j=>j.id!==job.id)].slice(0,24);save('jobs',jobs);listJobs();$('make').close()
   notice(job.status==='ready'?'已有相同镜头，直接查看即可。':'任务已记录，可继续探索。')
  }catch(e){$('cost').textContent=e.message+' 请先核实任务状态，不要重复提交。'}
  finally{submitting=false;$('createVid').disabled=!info.video;$('createImg').disabled=!info.story}
 })
}
$('createVid').onclick=()=>create('video');$('createImg').onclick=()=>create('image')
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||busy)return
 if(e.key==='Escape'){modeTo('film');return}
 if(e.target.closest('input,textarea,button'))return
 if(e.key==='Enter'&&!state.ending){e.preventDefault();modeTo('write')}
 if(e.code==='Space'){e.preventDefault();modeTo(mode==='film'?'actions':'film')}
})
icons();display();listJobs();api('info').then(x=>info=x).catch(()=>notice('模型状态暂时不可用。'))
refresh();setInterval(refresh,6500)
