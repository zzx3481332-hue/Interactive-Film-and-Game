import {places} from './world.mjs'

const $=id=>document.getElementById(id)
export function timeline({read,save,steps,choose,create,seek,unlocked,compact=false,paint,plan,combine}){
 let open=read('rail',innerWidth>=900&&innerHeight>=600)
 function fold(){
  $('nodes').hidden=!open
  $('railToggle').setAttribute('aria-expanded',String(open))
 }
 $('railToggle').onclick=()=>{open=!open;save('rail',open);fold()}
 fold()
 return (id,jobs,allow=true)=>{
  const nodes=$('nodes')
  const index=steps.findIndex(([key])=>id===key)
  $('progress').textContent=(index+1)+' / '+steps.length
  nodes.replaceChildren()
  for(const [i,[key,name]] of steps.entries()){
   const row=document.createElement('div'),title=document.createElement(seek?'button':'span')
   row.className='stop'
   if(i===index)row.setAttribute('aria-current','step')
   if(i<index)row.classList.add('passed')
   if(seek){
    title.dataset.step=key;title.disabled=!unlocked(key)
    title.onclick=()=>seek(key)
   }
   if(paint)paint(name,title)
   else title.textContent=name
   row.append(title)
   const paths=document.createElement('div')
   const group=plan?.(key,jobs)
   const entries=jobs.filter(j=>j.kind==='video'&&j.from===key)
   if(group){
    const order=new Map(group.clips.map((c,n)=>[c.id,n]))
    entries.sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity))
   }
   for(const job of entries){
    const b=document.createElement('button')
    b.className='branch';b.title=job.label
    b.innerHTML='<i data-lucide="move-right"></i><span></span>'
    const title=job.title||job.label
    b.lastChild.textContent=({pending:'制作中 · ',failed:'失败 · ',uncertain:'待核实 · '}[job.status]||'')+(compact?title.replace(name+' · ',''):title)
    b.setAttribute('aria-label',title)
    if(paint)paint(b.lastChild.textContent,b.lastChild)
    b.onclick=()=>choose(job)
    paths.append(b)
   }
   let tools=paths
   if(group){
    tools=document.createElement('div')
    tools.className='joinTools'
    const join=document.createElement('button')
    join.dataset.join=key
    join.innerHTML='<i data-lucide="git-merge"></i>合入主线'
    join.title=name+' · 播放连续镜头并接回主线'
    join.setAttribute('aria-label',join.title)
    join.onclick=()=>combine(group)
    tools.append(join);paths.append(tools)
   }
   if(i===index&&allow){
    const b=document.createElement('button')
    b.id='fork';b.innerHTML='<i data-lucide="plus"></i>拍支线';b.onclick=create
    if(compact){
     b.lastChild.remove()
     b.title=key==='fall'?'拍摄救援支线':'拍摄支线'
     b.setAttribute('aria-label',b.title)
    }
    tools.append(b)
   }
   row.append(paths);nodes.append(row)
  }
  window.lucide?.createIcons({root:nodes})
 }
}
export const oldSteps=Object.entries(places).map(([k,v])=>[k,v.name])
export function playerKey(read,save){
 let id=read('reel',null)
 if(!/^[a-f0-9]{32}$/.test(id)){
  id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
  save('reel',id)
 }
 return id
}
export function mergeJobs(current,incoming){
 const all=new Map(current.map(j=>[j.id,j]))
 for(const j of incoming){
  const prev=all.get(j.id)
  if(prev&&prev.status!=='pending'&&j.status==='pending')continue
  const entry={...prev,...j}
  if(j.appearance==='approved'&&!j.review)delete entry.review
  if(entry.review)delete entry.edit
  all.set(j.id,entry)
 }
 return [...all.values()].sort((a,b)=>(b.at||0)-(a.at||0))
}
