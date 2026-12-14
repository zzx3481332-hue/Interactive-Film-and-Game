// Node edition. Each interval is half-open, in frames of the supplied 24 fps master.
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,renameSync} from 'node:fs'
import {join} from 'node:path'
const [movie,takes,art,cloud,fall]=process.argv.slice(2)
const stream=takes==='--web'
if(!fall&&!stream)throw Error('node render/prepare-hold.mjs <movie> <unpacked clips and webms> <art dir> <clouds> <fall> | <movie> --web [output.mp4]')
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',file])).streams
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error','-y',...args],{windowsHide:true})
const [v,a]=probe(movie)
if(v.nb_frames!=='2759'||v.r_frame_rate!=='24/1'||v.width!==1920||v.height!==1080||a.sample_rate!=='48000')throw Error('Check the master edit')
const segments=[[0,2419],[2450,2503],[2532,2549],[2568,2759]]
// 2000 samples per frame. Split audio separately to avoid padding the joins.
const trim=segments.map(([s,e],i)=>'[a'+i+']atrim=start_sample='+s*2000+':end_sample='+e*2000+',asetpts=PTS-STARTPTS[b'+i+']')
const keep=segments.map(([s,e])=>'between(n,'+s+','+(e-1)+')').join('+')
const graph=["[0:v:0]select='"+keep+"',setpts=N/(24*TB)[v]",'[0:a:0]asplit=4[a0][a1][a2][a3]',...trim,'[b0][b1][b2][b3]concat=n=4:v=0:a=1[a]'].join(';')
const media='dist/media/'
// Build the web copy directly from the same edit, not from the compressed installer.
const output=stream?(art||media+'cloudhold-web.mp4'):media+'cloudhold.mp4'
const temp=stream?output+'.tmp.mp4':join(takes,'master-clean.mp4')
const quality=stream?['-preset','fast','-crf','20','-maxrate','5200k','-bufsize','9000k','-x264-params','zones=2418,2418,q=14/2472,2472,q=15/2489,2489,q=15']:['-preset','veryfast','-crf','15']
ff('-i',movie,'-filter_complex',graph,'-map','[v]','-map','[a]','-c:v','libx264','-threads','6',...quality,
 '-pix_fmt','yuv420p','-g','48','-force_key_frames','100.75,103,103.708333','-c:a','aac','-b:a',stream?'160k':'256k','-map_metadata','-1','-movflags','+faststart',temp)
if(probe(temp)[0].nb_frames!=='2680')throw Error('Unexpected frame count')
if(stream){
 renameSync(temp,output)
 console.log('1080p streaming cut:',output)
 process.exit(0)
}
for(const [i,name] of ['02-指尖回应','01-莲花灯觉醒','触摸眼睛'].entries()){
 copyFileSync(join(takes,name+'.mp4'),media+'touch'+(i+1)+'.mp4')
}
for(const [name,type] of [['01-按压','press'],['02-点击','tap'],['03-拖动','drag']]){
 ff('-c:v','libvpx-vp9','-i',join(takes,name+'.webm'),'-an','-vf','fps=30,scale=640:360:flags=lanczos,format=yuva420p',
  '-c:v','libvpx-vp9','-auto-alt-ref','0','-threads','4','-crf','17','-b:v','0',media+type+'.webm')
}
const root='production/hold-refs/'
mkdirSync(root,{recursive:true})
const refs=['男主','长柄提灯','巨大飞象','大鹏'].map(n=>join(art,n+'.png')).concat(cloud,fall)
for(const [i,input] of refs.entries()){
 ff('-i',input,'-frames:v','1','-vf','scale=1920:1920:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos','-q:v','2',root+(i+1)+'.jpg')
}
renameSync(temp,output)
console.log('2680 frames, 3 interactions, 3 gestures, 6 private references')
