import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs'
import path from 'node:path'
import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {submitVideo,lookup,makeImage,materialize,mediaStream} from './engine.mjs'
import {pipeline} from 'node:stream/promises'
import {pinSeam} from './rescue-seam.mjs'
import {frameJPEG,publishTake} from './continuity.mjs'
import {hold} from './asset-review.mjs'
import {hold as master,turnLimit,rescueLength} from './dist/hold-story.mjs'
export const data=process.env.FILM_DATA||path.resolve('runtime/jobs')
const busy=new Set()
export function initJobs(){
 fs.mkdirSync(data,{recursive:true})
 for(const f of fs.readdirSync(data).filter(n=>/^[a-f0-9]{32}\.json$/.test(n))){
  const j=readJob(f.split('.')[0])
  if(j.status==='pending'&&j.upstream)poll(j)
  else if(j.status==='pending')save({...j,status:'uncertain'})
 }
}
const file=id=>path.join(data,id+'.json')
function save(j){
 fs.writeFileSync(file(j.id)+'.tmp',JSON.stringify(j),{mode:0o600})
 fs.renameSync(file(j.id)+'.tmp',file(j.id))
 return j
}
export function readJob(id){
 if(!/^[a-f0-9]{32}$/.test(id)||!fs.existsSync(file(id)))return null
 return JSON.parse(fs.readFileSync(file(id),'utf8'))
}
export function visible({id,kind,status,asset,review,appearance}){
 const record={id,kind,status,asset}
 if(appearance)record.appearance=appearance.state
 if(review||appearance&&appearance.state!=='approved')return {...record,review:true}
 if(kind==='video'&&status==='ready'&&/^[a-f0-9]{32}$/.test(id)){
  const file=path.join(data,'edits',id+'.json')
  if(fs.existsSync(file))record.edit=JSON.parse(fs.readFileSync(file,'utf8'))
 }
 return record
}
// A 30s rescue may exceed the short-clip buffer. Backpressure keeps the
// compressed file off the JS heap while the rest of the player is active.
export async function storeRescue(stream,source){
 const temp=source+'.part'
 let size=0
 const header=Buffer.alloc(8)
 try{
  await pipeline(stream,async function*(chunks){
   for await(const chunk of chunks){
    if(size<8)header.set(chunk.subarray(0,8-size),size)
    size+=chunk.length
    if(size>180000000)throw Error('size')
    yield chunk
   }
  },fs.createWriteStream(temp,{mode:0o600}))
  if(size<1000||header.toString('ascii',4)!=='ftyp')throw Error('invalid_media')
  await fs.promises.rename(temp,source)
 }finally{fs.rmSync(temp,{force:true})}
}
// Provider work and downloads can overlap. Only one decoder/encoder pair fits
// in the film cgroup. Wait after staging the input, never holding a network socket.
let encoder=Promise.resolve()
function withEncoder(work){
 const result=encoder.then(work)
 encoder=result.catch(()=>{}) // A broken clip must not poison the next slot.
 return result
}
// The 1080p provider file can be 10-bit HEVC. Keep the original private and
// atomically publish a browser-compatible copy without trimming either anchor.
export async function prepareRescue(bytes,file,following){
 const source=file+'.source',temp=file+'.tmp.mp4'
 await storeRescue(Buffer.isBuffer(bytes)?[bytes]:bytes,source)
 try{
  await withEncoder(()=>promisify(execFile)('ffmpeg',['-nostdin','-v','error','-xerror','-y','-filter_threads','1','-protocol_whitelist','file',
   '-f','mov','-threads','2','-i',source,'-map','0:v:0','-map','0:a:0?','-c:a','aac','-b:a','192k','-c:v','libx264','-preset','veryfast',
   '-threads','2','-pix_fmt','yuv420p','-crf','16','-x264-params','rc-lookahead=6:sync-lookahead=0','-movflags','+faststart',temp],
   {timeout:300000,windowsHide:true}))
  if(following){
   const seam=await withEncoder(()=>pinSeam(temp,following)).catch(()=>({state:'review',reason:'decode'}))
   if(seam.state==='matched')fs.renameSync(temp,file)
   return seam
  }
  fs.renameSync(temp,file)
 }finally{fs.rmSync(temp,{force:true})}
}
async function finish(j,payload){
 const rescue=j.kind==='video'&&j.cut?.ticket
 const bytes=rescue?await mediaStream(payload.url,180000):await materialize(payload,j.kind)
 const ext=j.kind==='video'?'mp4':bytes[0]===255?'jpg':bytes[0]===82?'webp':'png'
 const name=j.id+'.'+ext
 if(rescue){
  const next=j.cut.following&&sourceFile({src:j.cut.following.asset,time:0})
  j.seam=await prepareRescue(bytes,path.join(data,name),next)
  if(j.seam?.state==='review')return save({...j,status:'review'})
 }
 else fs.writeFileSync(path.join(data,name),bytes)
 if(j.cut?.manual)j.appearance=hold(bytes)
 else if(j.cut?.time){
  try{await publishTake(data,j)}
  catch(e){console.warn('edit review',j.id,e.name);j.review=true}
 }
 save({...j,asset:'art/'+name,status:'ready'})
}
async function poll(j){
 if(busy.has(j.id))return
 busy.add(j.id)
 try{
  const info=await lookup(j.upstream)
  if(info.failed){save({...j,status:'failed'});return}
  if(info.url){await finish(j,info);return}
 }catch(e){console.warn('poll',j.id,e.name)}
 finally{busy.delete(j.id)}
 if(Date.now()-j.at>3600000)save({...j,status:'uncertain'})
 else setTimeout(()=>poll(j),9000).unref()
}
function sourceFile({src,time}){
 if(src===master.src&&time===master.fall&&fs.existsSync('dist/'+src))return 'dist/'+src
 if(!Number.isFinite(time)||time<0||(src==='media/lotus.mp4'?time>=48:time>30))throw Error('invalid_frame')
 let file
 if(/^media\/(lotus|sanctuary|forge|leap|glide|soar|forest|city|ride|answer|face|paper)\.mp4$/.test(src))file='dist/'+src
 else if(/^art\/[0-9a-f]{32}\.mp4$/.test(src))file=path.join(data,src.slice(4))
 if(!file||!fs.existsSync(file))throw Error('invalid_frame')
 return file
}
export async function sourceFrame(frame){
 const file=sourceFile(frame)
 const time=frame.src==='media/lotus.mp4'?Math.floor(frame.time*24)/24:frame.time-1/24-.002
 const {stdout}=await promisify(execFile)('ffmpeg',['-v','error','-threads','2','-ss',String(Math.max(0,time)),'-i',file,'-frames:v','1','-q:v','2','-c:v','mjpeg','-f','image2pipe','pipe:1'],{encoding:'buffer',maxBuffer:3000000,timeout:12000,windowsHide:true})
 if(stdout.length<1000)throw Error('empty_frame')
 return 'data:image/jpeg;base64,'+stdout.toString('base64')
}
export function renderID(kind,prompt,frame,cut){
 if(cut?.ticket&&frame?.src===master.src)return createHash('sha256').update('rescue:'+cut.ticket).digest('hex').slice(0,32)
 const key=[kind,prompt,frame?.src,frame?.time]
 if(cut)key.push(cut.time,cut.parent?.asset,cut.parent?.index)
 if(cut?.assets)key.push(cut.assets.revision)
 return createHash('sha256').update(JSON.stringify(key)).digest('hex').slice(0,32)
}
// Order is part of the film contract. No reference comes from a player URL.
function rescueReference(index){
 const bytes=fs.readFileSync('production/hold-refs/'+index+'.jpg')
 if(bytes.length<1024||bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(bytes.length-2)!==0xffd9)throw Error('invalid_reference')
 return 'data:image/jpeg;base64,'+bytes.toString('base64')
}
function rescueReferences(){
 return [1,2,3,4,5,6].map(rescueReference)
}
export async function submitShot(prompt,frame,joinTime,send,cut,references){
 if(frame?.src===master.src){
  if(joinTime!==master.join)throw Error('invalid_frame')
  sourceFile(frame)
  if(cut?.following){
   // Prepend to the reel: only its oldest (final) rescue lands on Garuda.
   const file=sourceFile({src:cut.following.asset,time:0})
   const first=rescueReference(6)
   const last=await withEncoder(()=>frameJPEG(file,0))
   return submitVideo(prompt,send,first,cut.duration,last,master.videoModel,[],true)
  }
  return submitVideo(prompt,send,'',cut?.duration??rescueLength.min,'',master.videoModel,references??rescueReferences())
 }
 if(cut){
  const file=sourceFile(frame)
  const p=cut.parent
  const first=p?await frameJPEG(sourceFile({src:p.asset,time:0}),p.index):await frameJPEG(file,Math.floor(frame.time*24))
  const last=await frameJPEG(file,Math.floor(joinTime*24))
  return submitVideo(prompt,send,first,4,last)
 }
 const first=frame?await sourceFrame(frame):''
 const last=joinTime?await sourceFrame({src:frame.src,time:joinTime}):''
 return submitVideo(prompt,send,first,4,last)
}
// Claim synchronously before any upstream await. Only persist a count, not the dialogue.
export function claimTurn(reel,run,root=data){
 if(![reel,run].every(v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v)))throw Error('invalid_run')
 const dir=path.join(root,'dialogue')
 const file=path.join(dir,createHash('sha256').update(reel+':'+run).digest('hex'))
 const used=fs.existsSync(file)?Number(fs.readFileSync(file,'utf8')):0
 if(!Number.isInteger(used)||used<0||used>=turnLimit)return -1
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 fs.writeFileSync(file+'.tmp',String(used+1),{mode:0o600})
 fs.renameSync(file+'.tmp',file)
 return turnLimit-used-1
}
export function checkQuota(recent,kind,cut){
 const pending=recent.filter(j=>j.kind===kind&&j.status==='pending')
 const parallel=kind==='video'&&cut?.ticket&&pending.every(j=>j.cut?.ticket)
 if(pending.length>=(parallel?3:1))throw Error('busy')
 // Lifetime debits already bound desktop submissions. Keep the global
 // concurrent worker guard above, but never charge them to the web pool.
 if(cut?.device)return
 const count=recent.filter(j=>!j.cut?.device&&j.kind===kind&&Boolean(j.cut?.ticket)===Boolean(cut?.ticket)).length
 if(count>=(kind==='video'?6:12))throw Error('limit')
}
// Server-owned lifetime allowance. Only explicitly enabled release passes may
// issue it. Authenticate before creating a file and keep identifiers off jobs.
const sha=s=>createHash('sha256').update(s).digest('hex')
function readBalance(file){
 const entry=JSON.parse(fs.readFileSync(file,'utf8'))
 if(!entry.disabled&&Array.isArray(entry.assets)&&
    ['story','video'].every(k=>Number.isSafeInteger(entry[k])&&entry[k]>=0))return entry
}
function issuer(device,proof){
 const dir=path.join(data,'passes')
 if(!fs.existsSync(dir))return
 for(const name of fs.readdirSync(dir)){
  if(!/^[a-f0-9]{64}\.json$/.test(name))continue
  const digest=name.slice(0,64)
  const mac=createHmac('sha256',Buffer.from(digest,'hex')).update('device:v1:'+device).digest()
  if(timingSafeEqual(mac,Buffer.from(proof,'hex')))return digest
 }
}
export function desktopPass(header){
 const legacy=/^Bearer ([a-f0-9]{64})$/.exec(header||'')
 const [,device,proof]=/^CloudDevice ([a-f0-9]{64})\.([a-f0-9]{64})$/.exec(header||'')||[]
 const digest=legacy?sha(legacy[1]):device&&issuer(device,proof)
 if(!digest)return
 let file=path.join(data,'passes',digest+'.json')
 if(!fs.existsSync(file))return
 const build=readBalance(file)
 if(!build||device&&build.devices!==true)return
 const oldScope=reel=>sha(digest+':'+reel).slice(0,32)
 const owner=device&&sha('device:v1:'+device)
 if(device){
  const dir=path.join(data,'devices')
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  file=path.join(dir,owner+'.json')
  if(!fs.existsSync(file)){
   try{fs.writeFileSync(file,JSON.stringify({story:turnLimit,video:6,assets:[]}),{flag:'wx',mode:0o600})}
   catch(e){if(e.code!=='EEXIST')throw e}
  }
 }
 const record=device?readBalance(file):build
 if(!record)return
 return {
  device:!!device,
  scope:device?reel=>sha(owner+':'+reel).slice(0,32):oldScope,
  legacyScope:device?oldScope:undefined,
  canPlay:id=>record.assets.includes(id)||build.assets.includes(id),
  balance:{story:record.story,video:record.video},
  debit(kind,id){
   // Serialize read-modify-rename in the single service process, even for
   // handles acquired before a competing request finished.
   const current=readBalance(file)
   if(!current?.[kind])throw Error(kind==='story'?'dialogue_limit':'pass_limit')
   current[kind]--
   if(kind==='video')current.assets.push(id)
   fs.writeFileSync(file+'.tmp',JSON.stringify(current),{mode:0o600})
   fs.renameSync(file+'.tmp',file)
   return current[kind]
  }
 }
}
export function begin(kind,prompt,frame,joinTime,cut,pass){
 if(frame)sourceFile(frame)
 const id=renderID(kind,prompt,frame,cut)
 const prior=readJob(id)
 if(prior)return visible(prior)
 const recent=fs.readdirSync(data).filter(n=>/^[a-f0-9]{32}\.json$/.test(n)).map(n=>readJob(n.slice(0,32))).filter(j=>j.at>Date.now()-86400000)
 checkQuota(recent,kind,cut)
 if(cut?.ticket&&cut.following)sourceFile({src:cut.following.asset,time:0})
 const references=frame?.src===master.src&&!cut?.following?rescueReferences():undefined
 pass?.debit('video',id)
 const j=save({id,kind,at:Date.now(),status:'pending',cut})
 ;(async()=>{
  try{
   if(kind==='image')await finish(j,await makeImage(prompt))
   else {j.upstream=await submitShot(prompt,frame,joinTime,undefined,cut,references);save(j);await poll(j)}
  }catch(e){console.warn('create',j.id,e.name);save({...j,status:/^provider_4/.test(e.message)?'failed':'uncertain'})}
 })()
 return visible(j)
}

// A shared gate is not a player identifier. A separate random browser key
// addresses the private branch index; job receipts are never returned here.
function shelf(reel){
 if(typeof reel!=='string'||!(/^[a-f0-9]{32}$/).test(reel))throw Error('invalid_reel')
 return path.join(data,'threads',createHash('sha256').update(reel).digest('hex'))
}
export function archive(reel,entry){
 const dir=shelf(reel)
 if(!/^[a-f0-9]{32}$/.test(entry.id))throw Error('invalid_job')
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const dest=path.join(dir,entry.id+'.json')
 if(fs.existsSync(dest))return
 fs.writeFileSync(dest+'.tmp',JSON.stringify(entry),{mode:0o600})
 fs.renameSync(dest+'.tmp',dest)
}
export function branches(reel){
 const dir=shelf(reel)
 if(!fs.existsSync(dir))return []
 return fs.readdirSync(dir).filter(n=>/^[a-f0-9]{32}\.json$/.test(n)).map(n=>{
  const entry=JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'))
  const job=readJob(entry.id)
  return job?{...entry,...visible(job)}:entry
 }).sort((a,b)=>b.at-a.at)
}
