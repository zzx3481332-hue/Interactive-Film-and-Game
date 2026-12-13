// Editorial repair for the original three independent rescue takes. No auto-submit.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {submitVideo,lookup,materialize} from './engine.mjs'
import {readJob,data} from './jobs.mjs'

export const bridgeCuts=[[59,25],[52,51]]
const style='One continuous 4-second photoreal cinematic moving shot, seamless between the exact two reference frames. Same adult Indian young man, black curls, stubble, beige rolled sleeves, dark olive vest, red scarf, barefoot, holding ONE glowing gold lotus lamp in the same hand, stormy blue cloud sea in warm sunlight. Preserve face, anatomy, grip, wind, altitude and forward momentum. No resets to falling upside down, no cuts, no dissolve, no text, no extra riders. '
const prompts=[
 'Track backward in front of the gliding man as his luminous wings arc upwards. The wings scatter into glowing motes in a gust and he dips forward still facing us. As the camera cranes up and retreats, a gigantic white winged elephant emerges from the mist directly behind him. Its trunk sweeps underneath, cradles him and starts lifting him forward in the final frame. His red scarf streams back.',
 'The white winged elephant completes its sweeping upward toss, the young man reaches toward the head of the enormous golden eagle passing below. Camera matches his movement and arcs smoothly above the feathers. The elephant banks into the mist behind. The same man glides belly down onto the golden eagle, cushions his landing with his free palm and looks up, still protecting his lamp. End in overhead tracking closeup as he begins to raise his chest.'
]
function frame(file,n){
 const b=execFileSync('ffmpeg',['-v','error','-threads','2','-i',file,'-vf','select=eq(n\\,'+n+')','-frames:v','1','-c:v','mjpeg','-q:v','1','-f','image2pipe','-'],{maxBuffer:4000000,timeout:25000,windowsHide:true})
 if(b.length<10000||b[0]!==255)throw Error('empty_frame')
 return 'data:image/jpeg;base64,'+b.toString('base64')
}
export async function sendBridge(files,i,send){
 if(i!==0&&i!==1)throw Error('invalid_cut')
 const [a,b]=bridgeCuts[i]
 return submitVideo(style+prompts[i],send,frame(files[i],a),4,frame(files[i+1],b))
}
const digest=v=>createHash('sha256').update(v).digest('hex').slice(0,32)
export function findOriginals(){
 const groups=[]
 for(const shelf of fs.readdirSync(path.join(data,'threads'))){
  const dir=path.join(data,'threads',shelf)
  const rows=fs.readdirSync(dir).filter(n=>/^[a-f0-9]{32}\.json$/.test(n)).map(n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8')))
  const originals=['云中回声','大象赴援','飞船赴援'].map(title=>rows.find(x=>x.from==='fall'&&x.film==='lotus'&&x.title==='云海失重 · '+title&&readJob(x.id)?.status==='ready'))
  if(originals.every(Boolean))groups.push(originals)
 }
 if(groups.length!==1)throw Error('ambiguous_shelf')
 const rows=groups[0]
 if(![34.464184,36,36].every((t,i)=>rows[i].frame.time===t))throw Error('source_changed')
 const files=rows.map(x=>path.join(data,x.id+'.mp4'))
 const source=digest(JSON.stringify(files.map(f=>digest(fs.readFileSync(f)))))
 const ids=[0,1].map(i=>digest('lotus-bridge-v1/'+source+'/'+i))
 return {rows,source,ids,files}
}
const save=(p,obj)=>{fs.writeFileSync(p+'.new',JSON.stringify(obj),{mode:0o600});fs.renameSync(p+'.new',p)}
async function run(mode,expected){
 const {source,ids,files}=findOriginals()
 const recent=fs.readdirSync(data).filter(n=>/^[a-f0-9]{32}\.json$/.test(n)).map(n=>readJob(n.slice(0,32))).filter(j=>j.kind==='video'&&j.at>Date.now()-86400000)
 console.log('sources',source,'recent',recent.length,'pending',recent.filter(x=>x.status==='pending').length)
 if(mode==='inspect')return
 if(mode==='assemble'){
  if(expected!==source||!ids.every(id=>readJob(id)?.status==='ready'))throw Error('not_ready')
  const {publish}=await import('./continuity.mjs')
  const {rows}=findOriginals()
  const parts=[files[0],path.join(data,ids[0]+'.mp4'),files[1],path.join(data,ids[1]+'.mp4'),files[2]].map((file,i)=>{
   const first=[0,0,bridgeCuts[0][1],0,bridgeCuts[1][1]][i]
   const count=+execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',file])
   if(count!==97)throw Error('unexpected_count '+count)
   const last=[bridgeCuts[0][0],96,bridgeCuts[1][0],96,96][i]
   return {file,first,last}
  })
  const result=await publish(data,rows.map(r=>r.id),parts,rows[0].frame.time,40)
  console.log('assembled',result.frames,result.start,result.time,result.deltas)
  return
 }
 if(expected!==source||!process.env.VIDEO_KEY)throw Error('preflight')
 if(mode==='approve-two'){
  if(recent.length>4||recent.some(x=>x.status==='pending')||ids.some(readJob))throw Error('not_new_or_busy')
  fs.writeFileSync(path.join(data,'bridge-approved-'+source),String(Date.now()),{flag:'wx',mode:0o600})
 }
 for(const [i,id] of ids.entries()){
  const file=path.join(data,id+'.json')
  let j=readJob(id)
  if(mode==='approve-two'){
   j={id,kind:'video',status:'submitting',at:Date.now(),source,cut:bridgeCuts[i]}
   fs.writeFileSync(file,JSON.stringify(j),{flag:'wx',mode:0o600})
   try{j.upstream=await sendBridge(files,i);j.status='pending'}
   catch(e){j.status='uncertain';console.log('submission',i,e.name)}
   save(file,j)
  }
  if(mode==='check'&&j?.upstream&&j.status==='pending'){
   const r=await lookup(j.upstream)
   if(r.failed)j.status='failed'
   else if(r.url){
    const b=await materialize(r,'video')
    fs.writeFileSync(path.join(data,id+'.mp4'),b,{mode:0o600})
    j.status='ready';j.asset='art/'+id+'.mp4';j.digest=digest(b)
   }
   save(file,j)
  }
  console.log('bridge',i+1,j?.status||'absent',!!j?.upstream)
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run(process.argv[2],process.argv[3])
