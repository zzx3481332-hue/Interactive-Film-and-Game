import test from 'node:test'
import assert from 'node:assert/strict'
import {joinPlan,acts} from '../dist/six-story.mjs'

function shot(id,act=acts[4],props={}){
 return {id,from:act.key,film:'lotus',kind:'video',frame:{time:act.stop},at:Number(id),
  asset:'art/'+id+'.mp4',status:'ready',...props}
}
test('group only distinct, playable shots in one chapter; all rescues join once at 40',()=>{
 const rows=[shot('3'),shot('2'),shot('1'),shot('1'),shot('4',acts[1])]
 for(const extra of [{kind:'image'},{film:'boundary'},{status:'pending'},{status:'uncertain'},
  {status:'failed'},{asset:''},{frame:{time:28}},{asset:'https://example.org/v.mp4'}]){
  rows.push(shot(String(rows.length),undefined,extra))
 }
 const plan=joinPlan('fall',rows)
 assert.deepEqual(plan.clips.map(c=>c.id),['1','2','3'])
 assert.equal(plan.time,40)
 assert.equal(plan.nextStop,5)
 assert.equal(rows[0].id,'3')
 assert.equal(joinPlan('chase',rows),null)
 assert.equal(joinPlan('unknown',rows),null)
})
test('ordinary groups follow the master time, without losing the next interactive stop',()=>{
 for(const [i,a] of acts.entries()){
  const plan=joinPlan(a.key,[shot('2',a),shot('1',a,{frame:{time:a.stop+.25}})])
  assert.deepEqual(plan.clips.map(c=>c.id),['2','1'])
  assert.equal(plan.nextStop,i+1)
  assert.ok(plan.time>=a.stop+.25 && plan.time<(acts[i+1]?.stop??48))
 }
})
test('a single ready video never forces a montage',()=>{
 assert.equal(joinPlan('fall',[shot('1'),shot('1'),shot('2',undefined,{status:'pending'})]),null)
})
