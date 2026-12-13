// Run from the repository root. Inputs are local, not fetched or executed.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
const [, ,movie,template]=process.argv
if(!movie||!template)throw Error('node render/prepare-hold.mjs <movie.mov> <reference.html>')
const panorama=readFileSync(template,'utf8').match(/pan\.src=['"]data:image\/jpeg;base64,([\w+/=]+)['"]/)
if(!panorama)throw Error('Missing cloud panorama')
const {streams:[v]}=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-select_streams','v:0','-show_streams',movie]))
if(v.nb_frames!=='1113'||v.r_frame_rate!=='24/1'||v.codec_name!=='h264'||v.width!==1920||v.height!==1080)throw Error('Wrong master: verify timing first')
execFileSync('ffmpeg',['-v','error','-y','-i',movie,'-map','0:v:0','-map','0:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-map_metadata','-1','-movflags','+faststart','dist/media/cloudhold.mp4'])
writeFileSync('dist/media/cloudview.jpg',Buffer.from(panorama[1],'base64'))
