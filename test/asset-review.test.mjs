import test from 'node:test'
import assert from 'node:assert/strict'
import {bindAssets} from '../lotus-assets.mjs'
import {joinPlan} from '../dist/six-story.mjs'
import {mergeJobs} from '../dist/rail.mjs'
import {continuation} from '../continuity.mjs'
import {renderID,visible} from '../jobs.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
const id='1'.repeat(32),asset='art/'+id+'.mp4'
const assets=bindAssets('fall')
const cut={start:36,time:40,assets}
const job={id,asset,kind:'video',status:'ready',film:'lotus',from:'fall',frame:{time:36},cut}
test('a released version replaces the cached waiting flag after sync',()=>{
 const waiting={...job,appearance:'waiting',review:true}
 const fresh={...job,appearance:'approved',edit:{ids:[id],asset,frames:97,time:40,start:36}}
 const rows=mergeJobs([waiting],[fresh])
 assert.ok(joinPlan('fall',rows))
 assert.equal(mergeJobs([waiting],[{...fresh,review:true}])[0].review,true)
})
test('waiting for appearance review prevents continuation and automatic assembly',()=>{
 const waiting={...job,appearance:{state:'waiting'}}
 assert.equal(visible(waiting).review,true)
 assert.throws(()=>continuation([{...job,review:true}],id,'fall'),/invalid_parent/)
 const edit={asset,ids:[id],frames:97,time:40,start:36}
 assert.equal(joinPlan('fall',[{...job,review:true,edit}]),null)
 assert.notEqual(renderID('video','x',job.frame,cut),renderID('video','x',job.frame,{...cut,assets:{...assets,revision:'older'}}))
})
test('release binds clip bytes, review decision and catalog; only approved clips enter the edit',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'cast-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 const file=path.join(root,id+'.mp4')
 execFileSync('ffmpeg',['-v','error','-threads','2','-ss','36','-i','dist/media/lotus.mp4','-frames:v','97','-c:v','libx264','-threads','2','-preset','veryfast','-an',file])
 const {hold,decideTake,inspect}=await import('../asset-review.mjs')
 const receipt=hold(fs.readFileSync(file))
 const row={...job,appearance:receipt}
 const sheet=await inspect(file,path.join(root,'proof'))
 assert.equal(sheet.sha256,receipt.sha256)
 assert.ok(fs.existsSync(path.join(root,'proof','page-001.jpg')))
 const review=(j,decision)=>decideTake(root,j,receipt.sha256,decision,'检查胡茬和灯')
 await assert.rejects(review(row,'typo'))
 await assert.rejects(review({...row,cut:{...cut,assets:{...assets,revision:'stale'}}},'approve'))
 const reject=await review(row,'reject')
 assert.equal(visible(reject).review,true)
 assert.equal(fs.existsSync(path.join(root,'edits',id+'.json')),false)
 await assert.rejects(review(reject,'approve'))
 const pass=await review(row,'approve')
 assert.equal(pass.appearance.state,'approved')
 assert.equal(visible(pass).review,undefined)
 assert.ok(fs.existsSync(path.join(root,'edits',id+'.json')))
 fs.appendFileSync(file,'changed')
 await assert.rejects(review(row,'approve'),/changed/)
})
