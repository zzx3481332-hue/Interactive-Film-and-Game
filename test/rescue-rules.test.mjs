import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {prepareRescue,visible} from '../jobs.mjs'
import {inspectHandles} from '../rescue-seam.mjs'
import {precedingRescue,rescueSequence,rescueFrom,hold} from '../dist/hold-story.mjs'

const row=(i,before)=>({id:String(i).repeat(32),at:i,run:String(i),status:'ready',film:'hold',kind:'video',
 asset:'art/'+String(i).repeat(32)+'.mp4',duration:4,frame:{src:hold.src,time:hold.fall},joinTime:hold.join,before})
test('follow validated links only; a rejected seam never becomes a target, a jump or a second landing',()=>{
 const tail=row(1),bad={...row(2,tail.id),status:'review'},top=row(3,tail.id)
 assert.equal(precedingRescue([tail,bad]).id,tail.id)
 assert.deepEqual(rescueFrom(top,[bad,tail,top]),[top,tail])
 assert.deepEqual(rescueSequence([top,bad,tail]),[top,tail])
 assert.deepEqual(rescueSequence([top,row(2)]),[top])
 assert.equal(visible(bad).status,'review')
})
test('an identical endpoint cannot conceal a reversed action or frozen lead-in',()=>{
 const make=y=>{
  const bytes=Buffer.alloc(192*108*3,44)
  for(let n=44+y;n<62+y;n++)bytes.fill(200,(n*192+89)*3,(n*192+103)*3)
  return bytes
 }
 const left=[-4,-3,-2,-1,0].map(make),right=[0,1,2,3,4].map(make)
 assert.equal(inspectHandles(left,right).state,'matched')
 assert.equal(inspectHandles(left,left.slice().reverse()).reverse,true)
 assert.equal(inspectHandles(Array(5).fill(left.at(-1)),right).state,'review')
})
const run=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-y',...args])
test('measure decoded motion before pinning the shared keyframe; retain audio, never stretch a bad take',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rescue-qc-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const file=name=>path.join(dir,name+'.mp4')
 function make(name,x,color='white'){
  run('-f','lavfi','-i','color=c=#254263:s=320x180:r=24:d=1','-f','lavfi','-i','sine=duration=1',
   '-vf',"drawbox=x=140:y=40:w=35:h=70:c="+color+":t=fill,scroll=horizontal="+x,
   '-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-crf','17','-c:a','aac',file(name))
 }
 make('a',0)
 make('next',0,'#fefefe')
 make('bad',0,'red')
 const bytes=fs.readFileSync(file('a'))
 const matched=await prepareRescue(bytes,file('linked'),file('next'))
 assert.equal(matched.state,'matched')
 const frame=(name,n)=>run('-i',file(name),'-vf','select=eq(n\\,'+n+')','-frames:v','1','-an','-f','hash','-')
 assert.deepEqual(frame('linked',23),frame('next',0))
 assert.deepEqual(fs.readFileSync(file('linked')+'.source'),bytes)
 const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file('linked')]))
 assert.equal(+streams[0].nb_frames,24)
 assert.equal(streams[1].codec_name,'aac')
 const failed=await prepareRescue(fs.readFileSync(file('bad')),file('review'),file('next'))
 assert.equal(failed.state,'review')
 assert.ok(fs.existsSync(file('review')+'.source'))
 assert.ok(!fs.existsSync(file('review')))
})
