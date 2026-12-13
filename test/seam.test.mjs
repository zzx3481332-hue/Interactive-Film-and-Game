import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {assemble,frameJPEG,continuation,publishTake} from '../continuity.mjs'
import {execFileSync} from 'node:child_process'
import {submitShot,renderID} from '../jobs.mjs'
import {cloudPrompt} from '../engine.mjs'
const master='dist/media/lotus.mp4'
test('an extension uses the outgoing edit frame then its own master destination',async()=>{
 const parent={asset:'media/lotus.mp4',index:870,title:'云中回声'}
 const start={src:'media/lotus.mp4',time:36}
 assert.notEqual(renderID('video','test',start),renderID('video','test',start,{parent}))
 let req
 await submitShot('extend',start,40,async(url,p)=>{req=p;return {id:'test'}},{parent})
 const refs=req.content.slice(1)
 assert.deepEqual(refs.map(r=>r.role),['first_frame','last_frame'])
 assert.ok(refs[0].image_url.url===await frameJPEG(master,870))
 assert.ok(refs[1].image_url.url===await frameJPEG(master,960))
 assert.match(cloudPrompt('飞象',{film:'lotus',cue:'飞入圣城',parent}),/云中回声/)
})
test('one continuous encode with shared frames trims duplicate hinges, measures the real boundaries',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'splice-'))
 t.after(()=>fs.rmSync(tmp,{force:true,recursive:true}))
 const out=path.join(tmp,'joined.mp4')
 const warnings=[]
 const collect=e=>{if(e.name==='MaxListenersExceededWarning')warnings.push(e.message)}
 process.on('warning',collect)
 t.after(()=>process.off('warning',collect))
 const points=[864,868,872,877,881,886]
 const info=await assemble(points.slice(1).map((last,i)=>({file:master,first:points[i],last})),864,886,out)
 assert.deepEqual(warnings,[])
 assert.equal(info.frames,23)
 assert.ok(info.deltas.every(d=>d<2))
 assert.equal(info.deltas.length,6)
 assert.ok(fs.statSync(out).size>10000)
 assert.ok((await frameJPEG(out,10)).startsWith('data:image/jpeg;base64,'))
 await assert.rejects(assemble([{file:master,first:864,last:874},{file:master,first:12,last:25}],864,886,out+'.bad.mp4'),/discontinuity/)
})
test('continuation resolves only within the matching chapter and uses the previously published cut',()=>{
 const id='a'.repeat(32),asset='art/'+id+'.mp4'
 const j={id,asset,film:'lotus',kind:'video',status:'ready',frame:{time:36},from:'fall',edit:{asset:'art/'+'b'.repeat(32)+'.mp4',ids:[id],start:34.458333,frames:260,time:40}}
 const p=continuation([j],id,'fall')
 assert.equal(p.asset,j.edit.asset)
 assert.equal(p.index,229)
 assert.equal(p.start,j.edit.start)
 for(const rows of [[],[{...j,from:'theft'}],[{...j,status:'pending'}],[{...j,film:'boundary'}]]){
  assert.throws(()=>continuation(rows,id,'fall'),/invalid_parent/)
 }
})
test('published continuation retains the previous prefix and lands on the master without a duplicate',async t=>{
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'edited-'))
 t.after(()=>fs.rmSync(data,{recursive:true,force:true}))
 const ids=['a'.repeat(32),'b'.repeat(32)]
 for(const [i,start] of [36,37.5].entries()){
  execFileSync('ffmpeg',['-v','error','-ss',String(start),'-i',master,'-frames:v',String(i?61:97),'-c:v','libx264','-threads','2','-preset','veryfast','-an',path.join(data,ids[i]+'.mp4')])
 }
 const base=await publishTake(data,{id:ids[0],cut:{start:36,time:40}})
 assert.equal(base.frames,97)
 const parent={ids:base.ids,start:base.start,asset:base.asset,index:36}
 const edit=await publishTake(data,{id:ids[1],cut:{parent,start:36,time:40}})
 assert.deepEqual(edit.ids,ids)
 assert.equal(edit.frames,97)
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(data,'edits',ids[1]+'.json'))),edit)
 assert.ok(fs.existsSync(path.join(data,base.asset.slice(4))))
})
