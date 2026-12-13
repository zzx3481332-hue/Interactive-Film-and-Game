import {freeze,release} from './depth.mjs'
const $=id=>document.getElementById(id),game=$('game'),stage=$('stage')
let movie=$('movie'),next,queue=[],paused=false,epoch=0,again=false
const path=n=>n.includes('/')?n:'media/'+n+'.mp4'
function prepare(src){
 const v=document.createElement('video')
 v.muted=true;v.playsInline=true;v.preload='auto';v.src=src
 return v
}
function loadNext(){
 if(next){next.removeAttribute('src');next.load()}
 next=queue.length?prepare(path(queue[0])):null
}
function ready(v){
 return v.readyState>=2?Promise.resolve():new Promise((ok,fail)=>{
  v.onloadeddata=ok;v.onerror=fail
  if(v.error)fail()
 })
}
async function roll(){
 const turn=++epoch,src=path(queue.shift())
 const prev=movie,v=next?.getAttribute('src')===src?next:prepare(src)
 next=null
 game.dataset.transition='loading'
 try{await ready(v)}catch{
  if(turn===epoch){game.dataset.transition='';game.dispatchEvent(new Event('filmerror'))}
  return
 }
 if(turn!==epoch)return
 if(paused){queue.unshift(src);next=v;game.dataset.transition='held';return}
 const seam=[['forge','leap'],['leap','glide'],['glide','soar']].some(([a,b])=>prev.currentSrc.endsWith(a+'.mp4')&&src.endsWith(b+'.mp4'))
 prev.pause();prev.removeAttribute('id')
 v.id='movie';movie=v;stage.prepend(v)
 $('photo').hidden=true
 game.dataset.transition='';game.dataset.shot=src.split('/').pop().split('.')[0]
 prev.className='out'
 const fade=prev.animate([{opacity:1,transform:'scale(1.02)'},{opacity:0,transform:seam?'scale(1.025)':'scale(1.13)'}],{duration:prev.readyState<2?1:seam?115:570,fill:'forwards'})
 fade.finished.then(()=>prev.remove())
 release()
 v.onended=()=>{
  if(turn!==epoch)return
  if(queue.length)roll()
  else{freeze(v);game.dispatchEvent(new Event('settled'))}
 }
 v.play().catch(()=>{if(!paused&&turn===epoch)game.dispatchEvent(new Event('filmerror'))})
 loadNext()
 game.dispatchEvent(new Event('cut'))
}
export function playCuts(names,still=false){
 paused=false;again=false;release()
 queue=names.slice()
 if(still){epoch++;queue=[];game.dataset.transition='';movie.pause();movie.hidden=true;$('photo').src=names[0];$('photo').hidden=false;return}
 roll()
}
export function hold(){
 if(paused)return
 paused=true
 again=!movie.paused&&!movie.ended
 movie.pause();freeze(movie)
}
export function resume(){
 if(!paused)return
 paused=false
 if(game.dataset.transition==='held'){release();roll()}
 else if(again&&!movie.ended){release();movie.play().catch(()=>{})}
}
export const resumable=()=>again&&!movie.ended||crossing()
export const here=()=>movie.getAttribute('src')
export const crossing=()=>!!queue.length||!!game.dataset.transition
