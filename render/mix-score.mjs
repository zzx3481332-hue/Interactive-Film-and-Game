// node render/mix-score.mjs <unmixed-2680f.mp4> <Compound Clip 1.R.wav> <output.mp4>
// Run separately on the installer and streaming masters from prepare-hold.mjs.
import {execFileSync} from 'node:child_process'
import {renameSync} from 'node:fs'
import {resolve} from 'node:path'

const [film,score,out]=process.argv.slice(2)
if(!out||resolve(film)===resolve(out))throw Error('Keep the original. Specify film, score and a distinct output.')
const probe=f=>JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',f])).streams
const [v,a]=probe(film),[r]=probe(score)
if(v.nb_frames!=='2680'||v.r_frame_rate!=='24/1'||a.sample_rate!=='48000'||
   r.sample_rate!=='48000'||r.channels!==1||r.duration_ts!==2699*2000)
 throw Error('Check master edit and score length before mixing')

// Cross-correlation with the original action cues gives lag 0 then +36,000
// samples at the return cut. Crossfade across 10 ms without moving either side.
const seam=2489*2000,lag=18*2000,end=2680*2000
const filters=[
 '[1:a]asplit=2[pre][post]',
 '[pre]atrim=end_sample='+(seam+240)+',asetpts=PTS-STARTPTS[fall]',
 '[post]atrim=start_sample='+(seam+lag-240)+':end_sample='+(end+lag)+',asetpts=PTS-STARTPTS[flight]',
 '[fall][flight]acrossfade=ns=480,afade=t=out:ss='+(end-960)+':ns=960,pan=stereo|c0=c0|c1=c0[score]',
 '[0:a]atrim=end_sample='+end+',asetpts=PTS-STARTPTS[original]',
 "[original][score]amix=inputs=2:weights='0.18 0.86':normalize=0:duration=first,alimiter=limit=0.94:level=0:latency=1[mix]"
].join(';')
const temp=out+'.mix.mp4'
execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',film,'-i',score,'-filter_complex',filters,
 '-map','0:v:0','-map','[mix]','-c:v','copy','-c:a','aac','-ar','48000','-b:a','224k','-map_metadata','-1','-movflags','+faststart',temp],{windowsHide:true})
const [video,audio]=probe(temp)
if(video.nb_frames!==v.nb_frames||Math.abs(Number(audio.duration)-end/48000)>.002)throw Error('Mixed timeline mismatch')
renameSync(temp,out)
console.log(out,video.nb_frames,audio.duration)
