import {execFileSync} from 'node:child_process'
import path from 'node:path'
const [, ,archive,updates]=process.argv
if(!archive||!updates)throw Error('node render/prepare-rescue.mjs <归档> <效果更新>')
for(const [n,title,frames,root] of [[1,'触摸手指',240,updates],[2,'触摸莲花灯',288,updates],[3,'主观视角',900,archive]]){
 const file=path.resolve(root,title+'.mp4')
 const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',file]))
 const v=streams.find(s=>s.codec_type==='video')
 const pov=n===3
 if(v?.codec_name!=='h264'||Number(v.nb_frames)!==frames||v.r_frame_rate!==(pov?'60/1':'24/1')||(!pov&&!streams.some(s=>s.codec_name==='aac')))
  throw Error('Unexpected take: '+file)
 execFileSync('ffmpeg',['-y','-v','error','-i',file,'-map','0:v:0','-map','0:a:0?','-c','copy','-map_metadata','-1','-movflags','+faststart','dist/media/touch'+n+'.mp4'])
}
