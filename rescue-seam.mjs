// Acceptance gate for the 24 fps cloud rescue. Compare the *decoded* join,
// not the order of the jobs or the two JPEGs sent in the request.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs'
import path from 'node:path'
const run=promisify(execFile)
const options={timeout:120000,windowsHide:true,encoding:'buffer',maxBuffer:8000000}
const ff=async args=>(await run('ffmpeg',['-nostdin','-v','error','-xerror','-y','-filter_threads','1','-threads','2',...args],options)).stdout
async function probe(p){
 const {stdout}=await run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_frames','-of','json',p],options)
 return JSON.parse(stdout).streams[0]
}
const width=192,height=108,size=width*height*3
async function samples(file,start){
 const bytes=await ff(['-ss',String(start/24),'-i',file,'-an','-frames:v','5','-vf','scale=192:108','-pix_fmt','rgb24','-f','rawvideo','pipe:1'])
 if(bytes.length!==5*size)throw Error('short_handle')
 return Array.from({length:5},(_,i)=>bytes.subarray(i*size,(i+1)*size))
}
function diff(a,b){
 let sum=0,center=0
 for(let i=0;i<size;i++){
  const d=Math.abs(a[i]-b[i])
  sum+=d
  const x=Math.floor(i/3)%width,y=Math.floor(i/(width*3))
  if(x>=72&&x<120&&y>=30&&y<78)center+=d
 }
 return {full:sum/size,hero:center/(48*48*3)}
}
// Measure foreground drift against the common frame. Ignore estimates that
// cannot improve on zero motion (e.g. flat mist or the apex of the throw).
function drift(anchor,other){
 let best=Infinity,still,x=0,y=0
 for(let dy=-8;dy<=8;dy++)for(let dx=-6;dx<=6;dx++){
  let error=0
  for(let j=38;j<70;j++)for(let i=78;i<114;i++){
   const k=(j*width+i)*3,n=k+(dy*width+dx)*3
   error+=Math.abs(anchor[k]-other[n])+Math.abs(anchor[k+1]-other[n+1])
  }
  if(!dx&&!dy)still=error
  if(error<best){best=error;x=dx;y=dy}
 }
 return best<still*.8?[x,y]:[0,0]
}
export function inspectHandles(left,right){
 const target=right[0]
 const gap=diff(left[4],target),step=diff(left[3],target)
 const bad=gap.full>10||gap.hero>15||step.full>17||step.hero>26
 const approach=diff(left[1],left[3]),exit=diff(right[1],right[3])
 const abrupt=[...left,...right.slice(1)].some((f,i,all)=>{
  if(!i)return false
  const d=diff(all[i-1],f)
  return d.full>25||d.hero>40
 })
 const [px,py]=drift(target,left[2]),[nx,ny]=drift(target,right[2])
 const reverse=px*nx+py*ny>=3&&px*nx+py*ny>.55*Math.hypot(px,py)*Math.hypot(nx,ny)
 const stalled=approach.hero<.35&&(exit.hero>5||Math.hypot(nx,ny)>=2)
 return {state:bad||abrupt||reverse||stalled?'review':'matched',gap,step,abrupt,reverse,stalled}
}

const frameHash=(video,n)=>ff(['-ss',String(n/24),'-i',video,'-an','-frames:v','1','-pix_fmt','yuv420p','-f','hash','pipe:1'])
// An H.264 IDR carries its own picture. Copy it without re-encoding; a
// frame inserted into an existing B-frame group would corrupt its neighbours.
export async function pinSeam(video,next){
 const a=await probe(video),b=await probe(next),count=+a.nb_frames
 if(!Number.isInteger(count)||count<6||count>745||+b.nb_frames<5||
    [a,b].some(s=>s.codec_name!=='h264'||s.avg_frame_rate!=='24/1')||
    a.width!==b.width||a.height!==b.height)return {state:'review',reason:'format'}
 const verdict=inspectHandles(await samples(video,count-5),await samples(next,0))
 if(verdict.state!=='matched')return verdict
 const prefix=video+'.prefix.mp4',list=video+'.ffconcat',joined=video+'.joined.mp4',final=video+'.pinned.mp4'
 try{
  await ff(['-i',video,'-an','-frames:v',String(count-1),'-c:v','libx264','-preset','veryfast','-threads','2','-pix_fmt','yuv420p','-crf','15',
   '-x264-params','rc-lookahead=6:sync-lookahead=0','-video_track_timescale','12288',prefix])
  const local=p=>path.resolve(p).replaceAll('\\','/').replaceAll("'","'\\''")
  fs.writeFileSync(list,"ffconcat version 1.0\nfile '"+local(prefix)+"'\nduration "+(count-1)/24+"\nfile '"+local(next)+"'\n",{mode:0o600})
  await ff(['-protocol_whitelist','file','-f','concat','-safe','0','-i',list,'-an','-c:v','copy','-frames:v',String(count),joined])
  await ff(['-i',joined,'-i',video,'-map','0:v:0','-map','1:a:0?','-c','copy','-t',String(count/24),'-movflags','+faststart',final])
  const result=await probe(final)
  if(+result.nb_frames!==count||result.avg_frame_rate!=='24/1'||!(await frameHash(final,count-1)).equals(await frameHash(next,0))){
   return {state:'review',reason:'anchor'}
  }
  fs.renameSync(final,video)
  return {...verdict,frames:count}
 }finally{for(const p of [list,prefix,joined,final])fs.rmSync(p,{force:true})}
}
