import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {statSync} from 'node:fs'
import {acts} from '../dist/six-story.mjs'
const film='dist/media/lotus.mp4'

test('continuous 48-second master, no loops, five matched joins and stereo sound',()=>{
 const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',film]))
 const [v,a]=streams
 assert.deepEqual([v.width,v.height,v.avg_frame_rate,+v.nb_frames,+v.duration,v.codec_name],[1920,1080,'24/1',1152,48,'h264'])
 assert.equal(a?.channels,2)
 assert.ok(Math.abs(+a.duration-48)<.025)
 assert.ok(statSync(film).size<95*1024*1024)
 const size=160*90*3
 const pixels=execFileSync('ffmpeg',['-v','error','-xerror','-i',film,'-vf','scale=160:90','-pix_fmt','rgb24','-an','-f','rawvideo','-'],{maxBuffer:55e6})
 assert.equal(pixels.length,size*1152)
 function diff(i,j){
  let sum=0
  for(let k=0;k<size;k++)sum+=Math.abs(pixels[i*size+k]-pixels[j*size+k])
  return +(sum/size).toFixed(2)
 }
 const cuts=acts.slice(1).map((a,i)=>diff(192*(i+1)-1,192*(i+1)))
 console.log('adjacent-frame RGB differences at 8/16/24/32/40 s',cuts)
 assert.ok(cuts.every(d=>d<25))
 for(let i=1;i<acts.length;i++)
  for(let j=0;j<i;j++)assert.ok(diff(i*192+72,j*192+72)>7)
})
