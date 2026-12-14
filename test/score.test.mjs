import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'

const {FILM_SCORE:score,FILM_WEB_CUT:web,FILM_ORIGINALS:originals}=process.env
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error',...args],{maxBuffer:30000000})
const video=f=>ff('-i',f,'-map','0:v:0','-c:v','copy','-f','hash','-').toString()
function samples(f){
 // Inspect one actual output channel; a floating-point stereo downmix
 // multiplies a dual-mono source by sqrt(2).
 const a=ff('-i',f,'-vn','-af','pan=mono|c0=c0','-ar','48000','-f','f32le','-')
 return new Float32Array(a.buffer,a.byteOffset,a.byteLength/4)
}
// Fit each source separately, including the portion of the WAV that differs
// from the original soundtrack. Plain correlation alone misses this distinction.
function gains(a,b,mixed,first,last,shift){
 let aa=0,ab=0,bb=0,am=0,bm=0
 for(let i=first*2000;i<last*2000;i+=5){
  const x=a[i],y=b[i+shift*2000],m=mixed[i]
  aa+=x*x;bb+=y*y;ab+=x*y;am+=x*m;bm+=y*m
 }
 const det=aa*bb-ab*ab
 return [(am*bb-bm*ab)/det,(bm*aa-am*ab)/det]
}
for(const [name,now] of [['cloudhold.mp4','dist/media/cloudhold.mp4'],['cloudhold-web.mp4',web]]){
 test('preserves video and aligns the new score at both sides of the cloud seam: '+name,{skip:!originals||!score||!now},()=>{
  const old=join(originals,name)
  assert.equal(video(old),video(now))
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',now])).streams
  assert.equal(info.length,2)
  assert.equal(info[0].nb_frames,'2680')
  assert.equal(info[1].channels,2)
  assert.ok(Math.abs(Number(info[1].duration)-2680/24)<.002)
  const a=samples(old),b=samples(score),m=samples(now)
  for(const [from,to,shift] of [[0,800,0],[2190,2418,0],[2420,2488,0],[2491,2678,18]]){
   const [film,wav]=gains(a,b,m,from,to,shift)
   assert.ok(film>.08&&film<.35&&wav>.7&&wav<1.05,JSON.stringify({from,film,wav}))
  }
 })
}
