import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {pipeline} from 'node:stream/promises'
import {once} from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'

const master='dist/media/lotus.mp4'
const run=promisify(execFile)
const input=(file,n)=>{
 if(!Number.isInteger(n)||n<0)throw Error('invalid_frame')
 return ['-v','error','-nostdin','-threads','2','-filter_threads','1','-ss',String(Math.max(0,(n-.1)/24)),'-i',file]
}
async function decode(file,n,format){
 const {stdout}=await run('ffmpeg',[...input(file,n),'-frames:v','1',...format,'pipe:1'],{encoding:'buffer',maxBuffer:4000000,timeout:25000,windowsHide:true})
 if(stdout.length<1000)throw Error('empty_frame')
 return stdout
}
export async function frameJPEG(file,n){
 const b=await decode(file,n,['-q:v','1','-c:v','mjpeg','-f','image2pipe'])
 return 'data:image/jpeg;base64,'+b.toString('base64')
}
async function probe(file){
 const {stdout}=await run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,avg_frame_rate,nb_frames','-of','json',file],{timeout:15000,windowsHide:true})
 const s=JSON.parse(stdout).streams[0]
 if(s?.width!==1920||s.height!==1080||s.avg_frame_rate!=='24/1'||!(+s.nb_frames>1))throw Error('unexpected_format')
 return +s.nb_frames
}
const pixels=(file,n)=>decode(file,n,['-vf','scale=160:90','-pix_fmt','rgb24','-f','rawvideo'])
const delta=(a,b)=>+(a.reduce((v,x,i)=>v+Math.abs(x-b[i]),0)/a.length).toFixed(2)
export function continuation(rows,id,key){
 const j=rows.find(x=>x.id===id&&x.film==='lotus'&&x.kind==='video'&&x.from===key&&x.status==='ready')
 const edit=j?.edit
 const asset=edit?.asset||j?.asset
 if(!j||j.review||!/^art\/[a-f0-9]{32}\.mp4$/.test(asset))throw Error('invalid_parent')
 // Retain the uncut original for single playback. Replace its return-to-master
 // handle, so the new shot never starts after the hero has already landed.
 return {asset,index:edit?edit.frames-31:60,start:edit?.start??j.frame.time,ids:edit?.ids||[id],title:j.title}
}

// Decode one source at a time to bound server RAM. Keep each matched frame
// once (the outgoing side); use original master pixels for the two end caps.
async function encode(parts,out){
 const spawnFF=args=>spawn('ffmpeg',args,{stdio:['pipe','pipe','inherit'],windowsHide:true,timeout:180000})
 const enc=spawnFF(['-v','error','-nostdin','-f','rawvideo','-pix_fmt','yuv420p','-s','1920x1080','-r','24','-i','pipe:0',
  '-an','-c:v','libx264','-threads','2','-preset','veryfast','-tune','zerolatency','-crf','16','-movflags','+faststart','-n',out])
 const exit=once(enc,'close')
 async function* segments(){
  for(const {file,first,last} of parts){
   const dec=spawnFF([...input(file,first),'-an','-frames:v',String(last-first+1),'-pix_fmt','yuv420p','-threads','1','-f','rawvideo','pipe:1'])
   const closed=once(dec,'close')
   try{
    yield* dec.stdout
    if((await closed)[0]!==0)throw Error('decode_failed')
   }finally{if(dec.exitCode===null)dec.kill()}
  }
 }
 try{
  const [[code]]=await Promise.all([exit,pipeline(segments(),enc.stdin)])
  if(code!==0)throw Error('encode_failed')
 }catch(e){enc.kill();throw e}
}
export async function assemble(parts,start,end,out){
 let prev=await pixels(master,start),frames=1
 const deltas=[],segments=[{file:master,first:start,last:start}]
 for(const {file,first,last} of parts){
  if(last>=await probe(file)||last<=first+1)throw Error('invalid_range')
  deltas.push(delta(prev,await pixels(file,first)))
  prev=await pixels(file,last)
  segments.push({file,first:first+1,last})
  frames+=last-first
 }
 deltas.push(delta(prev,await pixels(master,end)))
 if(deltas.some(d=>!Number.isFinite(d)||d>18))throw Error('discontinuity '+JSON.stringify(deltas))
 segments.at(-1).last--
 segments.push({file:master,first:end,last:end})
 await encode(segments,out)
 if(await probe(out)!==frames)throw Error('frame_count')
 return {frames,deltas}
}

export async function publish(data,ids,parts,start,time){
 const src=path.join(data,'edits')
 fs.mkdirSync(src,{recursive:true,mode:0o700})
 const name=createHash('sha256').update(JSON.stringify([ids,parts,start,time])).digest('hex').slice(0,32)+'.mp4'
 const out=path.join(data,name),tmp=path.join(src,name+'.'+process.pid+'.mp4')
 const dest=path.join(src,ids.at(-1)+'.json')
 const begin=Math.floor(start*24)
 try{
  const result=await assemble(parts,begin,Math.floor(time*24),tmp)
  const edit={ids,start:begin/24,time,asset:'art/'+name,...result}
  fs.renameSync(tmp,out)
  fs.writeFileSync(dest+'.new',JSON.stringify(edit),{mode:0o600})
  fs.renameSync(dest+'.new',dest)
  return edit
 }finally{fs.rmSync(tmp,{force:true})}
}
export async function publishTake(data,j){
 const {parent,start,time}=j.cut
 const file=path.join(data,j.id+'.mp4')
 const parts=[{file,first:0,last:await probe(file)-1}]
 if(parent)parts.unshift({file:path.join(data,parent.asset.slice(4)),first:0,last:parent.index})
 return publish(data,[...(parent?.ids||[]),j.id],parts,parent?.start??start,time)
}
