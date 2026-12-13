import {execFileSync as run} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='dist/media/',main=['forge','leap','glide','soar']
const others=['face','city','forest','answer','paper','ride']
const sky={sanctuary:19.5,whitewing:4}
const all=[...main,...others,...Object.keys(sky)]
const planned=all.map(k=>k+'.mp4').sort()
assert.deepEqual(readdirSync(dir).filter(n=>n.endsWith('.mp4')).sort(),planned)
function frame(f,last=false){
 const rgb=run('ffmpeg',['-loglevel','error',...(last?['-sseof','-0.4']:[]),'-i',f,'-vf','scale=160:90','-pix_fmt','rgb24','-f','rawvideo',...(last?[]:['-frames:v','1']),'-'],{maxBuffer:4e6})
 return rgb.subarray(-160*90*3)
}
let last
for(const name of all){
 const f=dir+name+'.mp4',hd=main.includes(name)||name in sky
 const j=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=width,height,duration,codec_name','-of','json',f]))
 const [{width,height,duration,codec_name}]=j.streams
 assert.equal(j.streams.length,1)
 assert.equal(codec_name,'h264')
 assert.equal(width,hd?1920:864,name)
 assert.equal(height,hd?1080:496,name)
 assert.ok(Math.abs(+duration-(sky[name]??(hd?8:4)))<.1)
 const sha=createHash('sha256').update(readFileSync(f)).digest('hex')
 let gap=''
 if(main.includes(name)){
  if(last){
   const first=frame(f)
   const delta=first.reduce((a,p,i)=>a+Math.abs(p-last[i]),0)/first.length
   gap='ΔRGB '+delta.toFixed(2)+'/255'
   assert.ok(delta<24,'check seam: '+name+' '+gap)
  }
  last=frame(f,true)
 }
 console.log(name,width+'x'+height,duration,sha,gap)
}
