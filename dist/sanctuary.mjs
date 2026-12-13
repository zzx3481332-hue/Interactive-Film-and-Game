import {anchors} from './anchors.mjs'
import {locate} from './cloud-targets.mjs'
import {artifact} from './artifact.mjs'
import {freeze,release,canPose,focusUV,project,snapshot} from './depth.mjs'
import {toggle,chime} from './fx.mjs'
import {viewfinder} from './viewfinder.mjs'
import * as cloud from './cloud-story.mjs'
import {acts,at,options,decide,memory,ending,route,branchTitle,catchSpark,rescueWindow,joinPlan} from './six-story.mjs'
import {temple} from './temple.mjs'
import {timeline,mergeJobs,playerKey} from './rail.mjs'

const $=id=>document.getElementById(id),game=$('game'),film=$('movie')
const six=new URLSearchParams(location.search).get('film')==='six'||location.pathname.endsWith('/six/')
const {holdAt,trial}=cloud
const chapters=six?acts.map(a=>[a.key,a.title]):cloud.chapters
const stamps=six?Object.fromEntries(acts.map(a=>[a.key,a.stop])):cloud.stamps
const cueAt=six?route:cloud.cueAt,titleFor=six?branchTitle:cloud.titleFor
const prefix=six?'lotus.v1.':'cloud.v1.'
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(prefix+k))??d}catch{return d}}
const save=(k,v)=>{try{localStorage.setItem(prefix+k,JSON.stringify(v))}catch{notice('本机空间不足，记录可能无法保存。')}}
let timer,mode='film',finale=false,held=false,info={},preview,epoch=0,recording
let jobs=read('jobs',[]),history=read('history',[]),more=read('more',false),target='青年'
const reel=playerKey(read,save)
const act=()=>at(Math.min(film.currentTime,47.999))
const current=()=>six?act().key:cloud.chapter(film.currentTime)
const filmId=six?'lotus':'sanctuary'
let path=read('path',[]),nextStop=0,sparks=0
const pick=()=>path[acts.indexOf(act())]
const clipTime=()=>Math.min(47.999,film.currentTime)
let echoes=read('echoes',{})
function payload(){
 if(!six)return {film:filmId,target}
 const past=acts.slice(0,acts.indexOf(act())+1).flatMap(a=>echoes[a.key]?[echoes[a.key]]:[])
 return {film:filmId,time:clipTime(),target,memories:[...past.slice(-2),...memory(path,act())]}
}

const finder=viewfinder({read,save,notice,back:()=>ui('actions'),proceed,captured:photo})
const sets={
 theft:[['lamp','莲花灯',.25,.43],['hero','青年',.57,.36],['gate','神殿',.79,.45]],
 chase:[['wing','飞象',.28,.32],['hero','青年',.54,.42],['stone','石桥',.8,.62]],
 storm:[['bull','南迪',.73,.35],['stone','断桥',.59,.64],['hero','青年',.42,.39]],
 bridge:[['hero','青年',.55,.44],['lamp','莲花灯',.85,.31],['stone','断桥',.31,.61],['wing','飞象',.72,.16]],
 fall:[['mist','云海',.29,.41],['hero','青年',.5,.52]],
 rescue:[['bird','迦楼罗',.55,.52],['lamp','莲花灯',.43,.31]]
}
const kinds={lamp:'item',hero:'role',wing:'role',bull:'role',bird:'role'}
let marks=[],showArtifact,seen=read('seen',0)
const unlocked=k=>!finale&&stamps[k]<=Math.max(film.currentTime,seen)+.02&&(six||stamps[k]<=holdAt)
function collect(){
 const newItem=!read('lamp',false)
 save('lamp',true)
 $('itemTitle').textContent=(newItem?'获得 · ':'随身 · ')+'金色莲花灯'
 $('relic').showModal()
 $('keep').textContent=finale||mode==='ending'?'收好莲花灯':'借灯火预演'
 if(six)$('keep').textContent='收好莲花灯'
 try{showArtifact??=artifact($('artifact'));showArtifact()}catch{$('artifact').hidden=true}
 $('keep').onclick=()=>{$('relic').close();if(!six&&!finale&&mode!=='ending')touch('莲花灯')}
}
$('bag').onclick=()=>{$('log').close();collect()}
function targets(){
 // The six authored markers refer to the selected frames only, never pin them to empty sky on a manual pause.
 marks=six?(held?act().marks:[]):locate(sets[current()],anchors[Math.floor(film.currentTime*24+.0001)])
 $('points').replaceChildren()
 for(const [key,name,u,v] of marks){
  const b=button('',()=>{
   if(key==='lamp')return collect()
   if(six){target=name;return choose(act().marks.findIndex(m=>m[0]===key)%2)}
   if(finale){notice(key==='bird'?'迦楼罗 · 传说中冲破云海的金翼神鸟。':'下方没有地面，只有云海。');return}
   touch(name)
  })
  b.className='point '+(kinds[key]||'place');b.dataset.key=key
  b.style.left=u*100+'%';b.style.top=v*100+'%'
  b.append(document.createElement('em'),document.createElement('span'));b.lastChild.textContent=name
  if(six){
   b.firstChild.innerHTML='<i data-lucide="circle-dot" aria-hidden="true"></i>'
   b.setAttribute('aria-label',name)
  }
  $('points').append(b)
 }
 if(six&&marks.length)window.lucide?.createIcons({root:$('points')})
 if(six&&held&&current()==='bridge'&&sparks!==7){
  for(const [i,[x,y]] of [[.29,.18],[.79,.36],[.62,.57]].entries()){
   if(sparks&(1<<i))continue
   const b=button('',()=>{
    sparks=catchSpark(sparks,i);b.remove();chime('city')
    if(sparks===7)choose(-1,{label:'合拢三点星火',reward:'sail',effect:'light',line:'三点星火穿过碎石，织成了风帆。坠入云海时可以张开它。'})
   })
   b.className='mote'
   b.setAttribute('aria-label','收集星火 '+(i+1))
   b.style.cssText='left:'+x*100+'%;top:'+y*100+'%;animation-delay:-'+i+'s'
   $('points').append(b)
  }
 }
}
function caption(text,line=$('line')){
 line.replaceChildren()
 for(const term of text.split(/(迦楼罗|飞象|湿婆|南迪|青年|神殿|圣城|石桥|云海|断桥|莲花灯|灯芯|灯火|红巾|白羽|金翼|白翼|东廊|西殿|南廊|北廊|星火|风帆)/)){
  if(!term)continue
  const span=document.createElement('span')
  if(/^(迦楼罗|飞象|湿婆|南迪|青年)$/.test(term))span.className='role'
  if(/^(神殿|圣城|石桥|云海|断桥|东廊|西殿|南廊|北廊)$/.test(term))span.className='place'
  if(/^(莲花灯|灯芯|灯火|红巾|白羽|金翼|白翼|星火|风帆)$/.test(term))span.className='item'
  span.textContent=term;line.append(span)
 }
}
const rail=timeline({read,save,steps:chapters,choose:review,create:studio,seek:jump,unlocked,compact:six,paint:six?caption:null,
 plan:six?joinPlan:null,combine})
function choose(index,free){
 const a=act()
 const prior=pick()
 path=decide(path,a,index,free);save('path',path)
 const entry=pick()
 save('idea.'+a.key,free?.visual||entry.label+'。'+entry.line)
 const show=()=>simulate({...entry,source:free?.source||a.title})
 const gift=a.key==='chase'&&index===0?['feather','飞象白羽','只有在断桥外，白羽才会指出暗流的方向。凝时后，试试乘白羽滑翔。']:
  entry.reward==='sail'?['wind','灯火风帆','三点星火在掌心连成一面透明的帆。坠入云海时张开它，金翼便能看见你。']:null
 if(!gift||prior?.label===entry.label)return show()
 $('giftName').innerHTML='<i data-lucide="'+gift[0]+'"></i>获得 · '+gift[1]
 caption(gift[2],$('lore'))
 window.lucide?.createIcons({root:$('gift')})
 $('gift').addEventListener('close',show,{once:true})
 $('gift').showModal()
}
function choices(active){
 const box=$('decisions')
 $('moves').setAttribute('aria-expanded',String(active))
 box.hidden=!active
 if(!active)return
 const a=act()
 box.replaceChildren(...options(a,path).map(([label],i)=>{
  const b=button(label,()=>choose(i))
  const text=document.createElement('span');caption(label,text);b.replaceChildren(text)
  b.setAttribute('aria-pressed',String(pick()?.index===i))
  return b
 }))
}
function notice(s){
 caption(s,$('toast'));$('toast').hidden=false
 clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3300)
}
function button(label,fn){
 const b=document.createElement('button')
 b.textContent=label;b.onclick=fn;return b
}
async function api(path,body){
 const r=await fetch('api/'+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})
 if(r.status===401)location.reload()
 if(!r.ok)throw Error(r.status===429?'额度或并发已达上限':'服务暂不可用')
 return r.json()
}
const whiteWing={id:'demo',kind:'video',from:'bridge',frame:{time:holdAt},title:'白翼回旋',label:'让飞象从断桥下方托住青年。',cue:'预演不会改写结局。',status:'ready',asset:'media/whitewing.mp4?v=rig1'}
function updateRail(){
 const demo=!six&&seen>=holdAt&&!finale?[whiteWing]:[]
 if(mode==='actions'||(six&&mode==='ending'))rail(current(),[...demo,...jobs],!finale&&mode==='actions')
}
function ui(next){
 mode=game.dataset.mode=next
 if(next!=='trial')$('change').textContent=''
 const active=next==='actions'
 $('actions').hidden=!active&&next!=='ending'
 $('rail').hidden=!active&&!(six&&next==='ending')
 $('points').hidden=!active
 if(active){seen=Math.max(seen,film.currentTime);save('seen',seen);targets()}
 if(six){
  choices(false)
  $('moves').hidden=!active
  $('look').hidden=(!active&&next!=='temple')||current()!=='theft'||!canPose()
  $('look').setAttribute('aria-pressed',String(next==='temple'))
  if(next==='temple')$('bottom').append($('look'))
  else if(active)$('continue').after($('look'))
  $('flowOn').hidden=true
  if(active){save('resume',{time:clipTime(),held});game.dataset.shot=current()}
  if(next==='write'){$('act').value=read('text.'+current(),'');draft()}
 }
 $('pose').hidden=!canPose()||next==='ending'
 $('continue').hidden=!active
 $('again').hidden=next!=='ending'
 $('compose').hidden=$('studio').hidden=!active||finale
 $('more').hidden=next==='ending'
 $('extras').hidden=!active||!more
 $('more').setAttribute('aria-expanded',String(more))
 $('prompt').hidden=next!=='write'
 $('returnTrial').hidden=!['trial','waiting'].includes(next)
 $('transcript').hidden=next==='photo'
 $('hint').hidden=!active
 $('hint').textContent=held?'拖动查看 · 点选目标预演':'拖动画面调整视角'
 if(six)$('hint').hidden=true
 $('continue').querySelector('span').textContent=held&&!six?'继续主线':'继续'
 $('continue').title=held?'结束预演，继续主线':'继续'
 finder(next==='photo',held?'继续主线':'继续')
 updateRail()
 if(next==='write')$('act').focus()
 if(next!=='write')recording?.abort()
}
function line(){
 if(six)return caption(mode==='film'?act().voice:pick()?.line||act().question)
 caption(held?'莲花灯还亮着。趁这一刻，试着接住青年。':({
  theft:'他从神殿中，偷走了一盏不会熄灭的灯。',
  chase:'号角响了。飞象掠过神殿石柱，封住了去路。',
  storm:'湿婆乘南迪降临。石桥在他脚下碎裂。',bridge:'青年抓住了莲花灯。可谁能抓住他？',fall:'',rescue:'云海深处，一双金色的羽翼托住了他。'
 })[current()])
}
function pause(){
 if(mode!=='film')return
 film.pause();freeze(film);ui('actions');line()
}
function proceed({plain=false}={}){
 if(!['actions','photo','write'].includes(mode))return
 if(six&&current()==='theft'&&!read('lamp',false)){
  held=nextStop>0;collect();$('relic').addEventListener('close',proceed,{once:true});return
 }
 const group=six&&held&&!plain&&mode==='actions'&&joinPlan(current(),jobs)
 if(group)return combine(group)
 if(held){held=false;if(!six)finale=true}
 const uncover=six&&canPose()?dissolve(film):null
 ui('film');release();line()
 uncover?.()
 film.play().catch(()=>{notice('请点画面继续播放。');pause()})
}
function clock(){
 if(mode!=='film')return
 if(six){
  const a=acts[nextStop]
  if(a&&film.currentTime>=stamps[a.key])return seekSix(stamps[a.key],true,false,a.key==='fall')
 }else if(!finale&&film.currentTime>=holdAt){
  held=true;film.pause()
  film.currentTime=holdAt
  ui('seeking')
  film.addEventListener('seeked',()=>{
   freeze(film);ui('actions');line()
  },{once:true})
  return
 }
 if(game.dataset.shot!==current()){game.dataset.shot=current();line()}
}
function track(){
 clock()
 if(mode==='actions'&&marks.length&&(six||canPose())){
  const projected=canPose()
  const edge=$('rail').getBoundingClientRect()
  const floor=six?$('bottom').offsetTop-26:innerHeight*.72
  for(const [i,[,,u,v]] of marks.entries()){
   let [x,y]=projected?project(u,1-v):[innerWidth*u,innerHeight*v]
   const el=$('points').children[i]
   if(six){
    // Keep the ring on the projected prop. Only turn the leader near the right edge.
    const reach=el.lastChild.offsetWidth+36
    const beside=y<edge.bottom+64
    if(beside&&x<edge.right+24){
     if(edge.right+reach+24<=innerWidth)x=edge.right+24
     else y=edge.bottom+64
    }
    el.classList.toggle('toLeft',x+reach>innerWidth)
   }else if(x<edge.right+52&&y<edge.bottom+18)y=edge.bottom+24
   const margin=six?el.offsetWidth/2+6:43
   el.style.left=Math.min(innerWidth-margin,Math.max(margin,x))+'px'
   el.style.top=Math.min(floor,Math.max(58,y))+'px'
  }
 }
 requestAnimationFrame(track)
}
function restart(){
 held=finale=false;target='青年'
 if(six){path=[];echoes={};nextStop=0;save('echoes',echoes);save('path',path);save('resume',null)}
 ui('film');release();film.currentTime=0;line()
 film.play().catch(()=>pause())
}
film.onended=()=>{if(six)save('resume',null);ui('ending');caption(six?ending(path):'迦楼罗驮着青年飞离圣城。莲花灯的火，仍在他手心。')}
film.onerror=()=>notice('影片加载失败，请刷新页面。')
film.ontimeupdate=clock
function dissolve(source){
 if(!source?.videoWidth)return
 let still
 if(six&&source===film&&canPose()){
  try{still=snapshot()}catch{}
 }
 if(!still){
  still=document.createElement('canvas')
  still.width=source.videoWidth;still.height=source.videoHeight
  still.getContext('2d').drawImage(source,0,0)
 }
 still.className='veil';$('stage').append(still)
 return ()=>{
  const duration=matchMedia('(prefers-reduced-motion:reduce)').matches?1:mode==='film'?260:520
  still.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-out'}).finished.then(()=>still.remove())
 }
}
function seekSix(time,isStop,fade=false,offer=false){
 sparks=0
 const done=fade?dissolve(film):null
 ui('seeking');film.pause();release()
 held=isStop
 const index=acts.indexOf(at(time))
 nextStop=index+Number(isStop||time>=acts[index].stop)
 const arrive=()=>{
  freeze(film);ui('actions');line();done?.()
  if(offer&&!joinPlan('fall',jobs)&&!jobs.some(j=>j.joinTime===rescueWindow.end&&j.status==='pending'))openRescue()
 }
 if(film.readyState>=2&&film.currentTime===time)return arrive()
 film.addEventListener('seeked',arrive,{once:true})
 film.currentTime=time
}
function jump(key){
 if(six){
  if(unlocked(key)&&['actions','ending'].includes(mode))seekSix(stamps[key],true,true)
  return
 }
 if(!unlocked(key)||mode!=='actions')return
 const done=dissolve(film)
 ui('seeking');release()
 held=key==='bridge'
 film.addEventListener('seeked',()=>{
  game.dataset.shot=current()
  freeze(film);ui('actions');line();done?.()
 },{once:true})
 film.currentTime=stamps[key]
}
function resumeMaster(time,index){
 const done=dissolve(preview||film)
 clearTrial();held=false;release();ui('seeking')
 nextStop=index
 const resume=()=>{
  save('resume',{time,held:false})
  ui('film');game.dataset.shot=current();line()
  done?.()
  film.play().catch(()=>pause())
 }
 if(film.currentTime===time&&film.readyState>=2)return resume()
 film.addEventListener('seeked',resume,{once:true})
 film.currentTime=time
}
function combine(group){
 if(!six||!['actions','ending'].includes(mode))return
 ui('trial')
 caption(group.clips.length>1?'灯火接力 · '+group.clips.length+' 段':'')
 playTrial(group.asset,{group})
}
function extension(){
 const group=joinPlan(current(),jobs)
 // A cut can be extended only within its own chapter. References are resolved
 // and checked from this player's archive again on the server.
 if(group)return group.ids.at(-1)
 return jobs.find(j=>j.from===current()&&j.kind==='video'&&j.status==='ready'&&!j.review&&j.asset&&j.frame?.time===clipTime())?.id
}
function atRescue(){
 return current()==='fall'&&(film.currentTime===rescueWindow.start||held&&!!joinPlan('fall',jobs))
}
// Keep the suspended master intact until the player accepts the moving preview.
function playTrial(src,{motion=false,join=false,group=null}={}){
 const v=preview=document.createElement('video')
 v.playsInline=true;v.muted=true;v.id='trialFilm'
 v.src=src
 const start=film.currentTime
 const next=acts[nextStop]?.stop??48
 const end=Math.min(start+1.55,next-.05,47.94)
 const accept=()=>{
  if(preview!==v)return
  if(group){
   if(v.ended){
    echoes[group.key]=acts[group.nextStop-1].title+'的接力：'+group.clips.map(j=>j.title||j.label).join('、').slice(0,80)
    save('echoes',echoes)
   }
   return resumeMaster(group.time,group.nextStop)
  }
  const time=join?rescueWindow.end:Math.max(start,Math.min(v.currentTime,end))
  if(!join&&current()==='theft'&&!read('lamp',false)){
   v.pause();v.onended=null;v.ontimeupdate=null;collect()
   $('relic').addEventListener('close',accept,{once:true});return
  }
  resumeMaster(time,join?acts.findIndex(a=>a.stop>time):nextStop)
 }
 if(motion){
  v.currentTime=start
  v.playbackRate=.52
  const check=()=>{
   if(preview!==v)return
   if(v.currentTime>=end)accept()
   else v.requestVideoFrameCallback?.(check)
  }
  if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(check)
  else v.ontimeupdate=check
  $('flowOn').onclick=accept
 }
 if(group){
  $('flowOn').lastChild.textContent='直达主线'
  $('flowOn').onclick=accept
  v.onwaiting=()=>{clearTimeout(stall);stall=setTimeout(()=>{if(preview===v)restore()},15000)}
  v.onwaiting()
 }
 v.onended=motion||join||group?accept:restore
 v.onerror=()=>{if(preview===v){restore();notice('支线读取失败，已回到原画面。')}}
 v.onplaying=()=>{
  if(preview!==v)return
  v.classList.add('playing')
  clearTimeout(stall)
  if(motion||group)$('flowOn').hidden=false
  else $('line').textContent=''
 }
 $('light').before(v)
 v.play().catch(()=>{if(preview===v){restore();notice('这条支线暂时无法播放。')}})
}
let stall
function clearTrial(){
 epoch++
 clearTimeout(stall)
 if(preview)preview.onwaiting=null
 $('flowOn').lastChild.textContent='接着看';$('flowOn').onclick=null
 preview?.pause();preview?.remove();preview=null
 delete game.dataset.reaction
 $('stage').getAnimations().forEach(a=>a.cancel())
 target='青年';game.dataset.weather='clear';game.dataset.flow='normal'
}
function restore(){
 const done=dissolve(preview)
 clearTrial()
 if(!six){release();freeze(film)}
 if(six&&film.ended){ui('ending');caption(ending(path));done?.();return}
 ui('actions');line();done?.()
}
function remember(entry){
 history.unshift({...entry,at:Date.now(),from:current(),time:film.currentTime})
 save('history',history)
}
function simulate(entry,replay=false){
 const token=++epoch
 if(!replay)remember(entry)
 ui('trial')
 caption(entry.line)
 caption(entry.source||'',$('change'))
 game.dataset.weather=entry.effect==='light'?'dawn':entry.effect==='wing'?'snow':'clear'
 if(!six&&entry.effect==='wing'&&held){playTrial(whiteWing.asset);return}
 game.dataset.flow=entry.effect==='stone'?'reverse':'storm'
 if(six){
  game.dataset.reaction=entry.effect
  chime(entry.effect==='stone'?'forge':entry.effect==='wind'?'forest':'city')
  playTrial(film.currentSrc,{motion:true})
  return
 }
 const drift={wing:'scale(1.17) translateY(5%)',light:'scale(1.21) translate(-7%,4%)',stone:'scale(1.24) translate(8%,-4%)',wind:'scale(1.14) rotate(-3deg)'}[entry.effect]
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 $('stage').animate([{transform:'none'},{transform:still?'none':drift},{transform:'none'}],{duration:4200,easing:'ease-in-out'})
 setTimeout(()=>{if(token===epoch)restore()},4200)
}
function touch(name,photo=false){
 target=name
 const text={青年:'让青年借红巾乘风',断桥:'让断桥碎石托起他',莲花灯:'让莲花灯绽放护住他',飞象:'让飞象接住他',南迪:'南迪踏碎石桥',神殿:'扑灭神殿的火光',石桥:'用桥石托举青年'}[name]
 simulate({label:(photo?'取景 · ':'触碰 · ')+name,source:'本地预演',...trial(text)})
}
function photo(){
 if(mode!=='photo'||finale)return
 if(six){remember({label:'留影 · '+act().title,line:act().voice,effect:'light'});return}
 const [x,y]=focusUV()
 const nearest=[...marks].sort((a,b)=>Math.hypot(x-a[2],y-a[3])-Math.hypot(x-b[2],y-b[3]))[0]
 touch(nearest[1],true)
}
$('returnTrial').onclick=restore
$('act').placeholder='你想怎样接住他？'
$('act').value=read('text','')
function draft(){
 save(six?'text.'+current():'text',$('act').value)
 $('send').disabled=!$('act').value.trim()
}
$('act').oninput=draft;draft()
$('prompt').onsubmit=async e=>{
 e.preventDefault()
 const label=$('act').value.trim()
 if(!label||mode!=='write')return
 const token=++epoch
 ui('waiting');$('line').textContent='灯火正在回应…'
 let data,source
 try{
  data=await api('story',{state:payload(),text:label})
  source=six?'灯中回声':'AI 预演'
 }catch{
  data=trial(label);source='本地预演'
  if(six){
   const moves=options(act(),path)
   const [,effect,line]=moves.find(m=>m[1]===data.effect)||moves[1]
   data={effect,line,visual:label}
  }
 }
 if(token!==epoch)return
 $('act').value='';draft()
 if(six)return choose(-1,{...data,label,source})
 if(data.visual){save('idea.'+current(),data.visual)}
 simulate({label,source,...data})
}
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
if(Speech){
 $('voice').hidden=false
 $('voice').onclick=()=>{
  if(recording){recording.stop();return}
  const mic=recording=new Speech()
  mic.lang='zh-CN'
  mic.onresult=e=>{if(mode==='write'){$('act').value=($('act').value+e.results[0][0].transcript).slice(0,260);draft()}}
  mic.onerror=e=>{if(e.error!=='aborted')notice('未能听清，请键入行动。')}
  mic.onend=()=>{recording=null;$('voice').setAttribute('aria-pressed','false')}
  try{mic.start();$('voice').setAttribute('aria-pressed','true')}catch{mic.onend()}
 }
}
function log(){
 $('bag').hidden=!read('lamp',false)
 $('events').replaceChildren()
 $('goal').textContent='每次预演都回到起点，只有继续主线才会让时间流逝。'
 if(six){
  $('goal').textContent='同一幕以最后的选择为准。回溯改选会重算后续，保留旧记录与支线。'
  const here=acts.indexOf(act())
  caption([here>=1&&path[1]?.index===0?'飞象白羽':'',here>=3&&path[3]?.reward==='sail'?'灯火风帆':''].filter(Boolean).join(' · '),$('memory'))
 }
 $('source').textContent=history.length+' 次预演 · '+jobs.length+' 条视频支线'
 if(six)$('source').prepend($('library').querySelector('img').cloneNode())
 for(const h of history){
  const b=button(h.label,()=>{$('log').close();simulate(h,true)})
  b.disabled=finale||mode!=='actions'||current()!==h.from
  if(six)caption(h.label,b)
  const note=document.createElement('small');caption(h.line,note);b.append(note);$('events').append(b)
 }
 $('log').showModal()
 if(six){
  $('log').scrollTop=0
  $('newestEvent').hidden=true
 }
}
$('clearDrafts').onclick=()=>{
 if(six)save('rescueDraft',null)
 $('act').value='';draft()
 for(const [id] of chapters){save('draft.'+id,null);save('idea.'+id,null);if(six)save('text.'+id,null)}
 $('log').close();notice('已清空草稿，试演记录保留。')
}
$('reset').onclick=()=>{$('log').close();restart()}
$('log').querySelector('h2').textContent='预演记录'
$('log').querySelector('h3').textContent='尝试过的救援'
$('journal').onclick=log
function review(job){
 $('make').close()
 const ready=job.status==='ready'
 const edit=six&&job.edit&&joinPlan(job.from,[job,...jobs.filter(j=>j.id!==job.id)])
 $('follow').hidden=finale||mode==='ending'
 caption(job.title||titleFor(job.from,job.label),$('thread').querySelector('h2'))
 caption((chapters.find(x=>x[0]===job.from)?.[1]||'支线')+' · '+Number(job.frame?.time||0).toFixed(2)+' 秒',$('branchAt'))
 const join=six&&job.from==='fall'&&job.to==='rescue'&&job.joinTime===rescueWindow.end
 caption(job.label,$('branchLabel'))
 caption(ready?'播完回到当前暂停点。'+job.cue:'尚未取得成片，请查看任务状态，勿重复提交。',$('branchCue'))
 $('watch').textContent='回看预演';$('watch').disabled=!ready
 if(edit){
  $('follow').hidden=true
  $('watch').textContent='观看并接入主线'
  caption('连贯镜头结束后，接回主线。',$('branchCue'))
 }else if(join&&!job.review){
  $('follow').hidden=true
  $('watch').textContent='观看并接入终幕'
  if(ready)caption('救援结束后，跟随迦楼罗飞回圣城。',$('branchCue'))
 }
 $('follow').textContent='带回分镜'
 $('follow').onclick=()=>{
  $('thread').close();studio(true);$('scene').value=job.label;$('scene').oninput()
 }
 $('watch').onclick=()=>{
  $('thread').close();ui('trial')
  $('line').textContent=''
  playTrial(edit?edit.asset:job.asset,{join:join&&!job.review,group:edit})
 }
 if(job.review){
  const reason={waiting:'造型待复核',rejected:'造型未通过复核'}[job.appearance]||'首尾帧未匹配'
  caption(reason+'，已保留单段回看。',$('branchCue'))
 }
 if(edit&&edit.clips.length>1){
  $('watch').textContent='只看这一段'
  $('watch').onclick=()=>{
   $('thread').close();ui('trial');$('line').textContent=''
   playTrial(job.asset)
  }
  $('follow').hidden=false
  $('follow').textContent='合入主线'
  $('follow').onclick=()=>{$('thread').close();combine(edit)}
  caption('单段播完回到原处，合入主线则接着同行。',$('branchCue'))
 }
 $('thread').showModal()
}
let submitting=false,original
function sync(){
 const value=$('scene').value
 $('count').textContent=value.length+' / 500'
 $('restoreScene').disabled=value===original
 $('createVid').disabled=submitting||!info.video||!value.trim()
}
function syncRescue(){
 $('rescueSubmit').disabled=submitting||!info.video||!$('rescueText').value.trim()
 $('skipRescue').disabled=submitting
 $('rescueText').readOnly=submitting
 $('rescueCost').textContent=submitting?'正在提交…':info.video?(extension()?'接上段动作 · ':'')+'1080P · 4 秒 · 生成消耗额度':'未连接视频服务，可跳过继续主线。'
}
function openRescue(){
 $('rescueText').value=read('rescueDraft','')
 syncRescue()
 $('rescue').showModal()
}
$('rescueText').oninput=()=>{
 save('rescueDraft',$('rescueText').value);syncRescue()
}
$('skipRescue').onclick=()=>{$('rescue').close();proceed({plain:true})}
$('rescueForm').onsubmit=async e=>{
 e.preventDefault()
 if(submitting||$('rescueSubmit').disabled||mode!=='actions'||!atRescue())return
 const prompt=$('rescueText').value.trim()
 if(!prompt)return
 submitting=true;syncRescue()
 const frame={src:'media/lotus.mp4',time:rescueWindow.start}
 const request=api('render',{kind:'video',rescue:true,confirm:true,state:{...payload(),time:rescueWindow.start},frame,prompt,reel,continueFrom:extension()})
 $('rescue').close()
 pending('支线提交中')
 proceed({plain:true})
 try{
  const job=await request
  if(read('rescueDraft','').trim()===prompt)save('rescueDraft',null)
  merge([job])
  if(job.status==='ready')notice('支线已就绪，可从云海失重回看。')
  if(job.status==='failed'||job.status==='uncertain')notice('已有相同记录，请在左侧查看状态。')
 }catch(e){
  notice(e.message+'，草稿已保存，请先核实支线状态。')
  refresh()
 }finally{
  submitting=false;syncRescue();sync();showPending()
 }
}
function pending(text){
 if(!six)return
 const el=$('branchStatus')
 if(el.textContent!==text)el.textContent=text
 el.hidden=!text
}
function showPending(){
 if(!submitting)pending(jobs.some(j=>j.status==='pending')?'支线生成中':'')
}
function studio(ordinary=false){
 if(six&&ordinary!==true&&atRescue())return openRescue()
 original=read('idea.'+current(),six?act().voice:held?'让白羽飞象翻身接住青年，灯芯迎风摇晃。':$('line').textContent)
 $('scene').value=read('draft.'+current(),original)
 caption((six&&extension()?'接上段动作 · ':'支线收尾 · ')+cueAt(six?clipTime():film.currentTime).cue,$('guide'))
 $('cost').textContent=info.video?'视频按使用额度计费，确认后提交。':'当前未连接视频生成服务。'
 sync();$('make').showModal()
}
$('scene').oninput=()=>{save('draft.'+current(),$('scene').value);sync()}
$('restoreScene').onclick=()=>{$('scene').value=original;$('scene').oninput()}
$('make').querySelector('h2').textContent='拍摄支线'
$('createImg').hidden=$('library').hidden=true
$('createVid').onclick=()=>{
 $('question').textContent='生成 4 秒 1080P 支线？'
 $('detail').textContent='以当前影片帧为起点，提交分镜并计费。分镜和镜头会留在本浏览器对应的支线档案中。'
 $('confirm').showModal()
}
$('cancel').onclick=()=>$('confirm').close()
$('yes').onclick=async()=>{
 if(submitting)return
 $('confirm').close();submitting=true;sync()
 try{
  const frame={src:'media/'+filmId+'.mp4',time:six?clipTime():+film.currentTime.toFixed(3)}
  const job=await api('render',{kind:'video',confirm:true,state:payload(),frame,prompt:$('scene').value.trim(),reel,continueFrom:six?extension():undefined})
  merge([job]);$('make').close();notice('支线已记录，点左侧箭头查看。')
 }catch(e){$('cost').textContent=e.message+'，请核实状态，勿重复提交。'}
 finally{submitting=false;sync();showPending()}
}
function merge(rows){
 const finished=six&&rows.find(j=>j.status!=='pending'&&jobs.some(i=>i.id===j.id&&i.status==='pending'))
 jobs=mergeJobs(jobs,rows);for(const j of jobs)j.title??=titleFor(j.from,j.label);save('jobs',jobs)
 if(six)for(const a of acts){
  const group=joinPlan(a.key,jobs)
  stamps[a.key]=group?Math.min(a.stop,group.start):a.stop
 }
 updateRail()
 showPending()
 if(finished)notice(({ready:'支线已就绪',failed:'支线生成失败',uncertain:'支线状态待核实'}[finished.status]||'支线已更新')+' · '+finished.title)
 $('jobs').replaceChildren()
 for(const j of jobs){
  const label={ready:'回看',failed:'失败',pending:'制作中',uncertain:'结果待核实'}[j.status]
  $('jobs').append(button(label+' · '+(j.title||titleFor(j.from,j.label)),()=>review(j)))
 }
 $('studio').querySelector('b').hidden=!jobs.some(j=>j.status==='pending')
}
async function refresh(){
 try{
  const {branches}=await api('branches',{reel})
  merge(branches.filter(j=>j.film===filmId))
 }catch{notice('支线暂时未同步，已保留本机记录。')}
}
merge([])
refresh();setInterval(()=>{if(jobs.some(j=>j.status==='pending'))refresh()},6500)
api('info').then(x=>{info=x;sync();if(six)syncRescue()}).catch(()=>notice('连接中断，可先体验本地预演。'))
for(const dialog of document.querySelectorAll('dialog')){
 const b=button('',()=>dialog.close())
 b.innerHTML='<i data-lucide="x"></i>';b.className='close';b.setAttribute('aria-label','关闭');dialog.append(b)
}
$('map').hidden=$('back').hidden=true
$('again').textContent='重新放映'
$('again').onclick=$('replay').onclick=restart
$('compose').onclick=()=>ui('write')
$('foldPrompt').onclick=()=>ui('actions')
$('studio').onclick=studio
$('pose').onclick=()=>ui('photo')
$('continue').onclick=proceed
$('more').onclick=()=>{more=!more;save('more',more);ui('actions')}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>notice('此浏览器不支持全屏。'))
$('sound').onclick=()=>{
 const enabled=toggle('city')
 if(six)film.muted=!enabled
 $('sound').innerHTML='<i data-lucide="'+(enabled?'volume-2':'volume-x')+'"></i>'
 $('sound').title=enabled?'关闭音效':'开启音效';$('sound').setAttribute('aria-label',$('sound').title)
 window.lucide?.createIcons()
}
let down
game.onpointerdown=e=>{down=[e.clientX,e.clientY]}
game.onclick=e=>{
 if(e.target.closest('button,form,#bottom,#rail,a')||down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>=6)return
 if(mode==='film')pause()
 else if(mode==='actions'&&!held)proceed()
 else if(mode==='write')ui('actions')
}
addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
 if(e.key==='Escape'){
  if(['trial','waiting'].includes(mode))restore()
  else if(mode==='temple')exitTemple()
  else if(mode==='actions'&&!$('decisions').hidden)choices(false)
  else if(mode==='write'||mode==='photo')ui('actions')
  else if(mode==='actions'&&!held)proceed()
  return
 }
 if(e.target.closest('button,input,textarea,a'))return
 if(e.key==='Enter'&&mode==='actions'&&!finale)ui('write')
 if(e.code==='Space'){
  e.preventDefault()
  if(mode==='film')pause()
  else if(mode==='actions')proceed()
 }
})
game.dataset.film='cloud'
$('line').setAttribute('aria-live','polite')
$('compose').querySelector('span').textContent='干预'
$('studio').title='拍摄支线'
$('studio').setAttribute('aria-label','拍摄支线')
window.lucide?.createIcons()
let room
function exitTemple(){
 room?.close()
 ui('actions');line()
}
function enterTemple(e){
 if(mode!=='actions'||!six||current()!=='theft'||!canPose())return
 try{
  room??=temple($('stage'),text=>caption(text))
  room.open(e)
  ui('temple')
  caption('湿婆神殿 · 拖动环顾')
 }catch{notice('当前设备无法显示三维神殿。')}
}
if(six){
 game.dataset.edition='six'
 // This player owns the Ctrl+wheel gesture, including native modal dialogs.
 window.addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false,capture:true})
 $('moves').onclick=()=>choices($('decisions').hidden)
 $('look').onclick=()=>mode==='temple'?exitTemple():enterTemple()
 $('stage').addEventListener('pointermove',e=>{
  if(e.isPrimary&&e.buttons===1&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>9)enterTemple(e)
 },true)
 $('act').placeholder='告诉莲花灯，你想做什么…'
 $('compose').querySelector('span').textContent='说话'
 $('studio').firstElementChild.replaceWith($('library').querySelector('img').cloneNode())
 $('log').querySelector('h3').textContent='走过的路'
 const newest=button('回到最新',()=>$('log').scrollTo({top:0,behavior:'auto'}))
 newest.id='newestEvent'
 newest.hidden=true
 $('log').querySelector('h3').append(newest)
 $('log').addEventListener('scroll',()=>{newest.hidden=$('log').scrollTop<120})
 $('journal').title='预演记录'
 $('journal').setAttribute('aria-label','预演记录')
 $('log').setAttribute('aria-label','预演记录')
}
film.src=six?'media/lotus.mp4?v=six1':'media/sanctuary.mp4?v=rig1'
ui('film');line();track()
const resume=six&&read('resume',null)
if(resume&&at(resume.time)){
 ui('seeking')
 film.addEventListener('loadedmetadata',()=>seekSix(resume.held?Math.min(resume.time,stamps[at(resume.time).key]):resume.time,!!resume.held),{once:true})
}else film.play().catch(()=>{if(mode==='film')notice('点画面开始放映。')})
