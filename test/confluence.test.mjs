import test from 'node:test'
import assert from 'node:assert/strict'
import {joinPlan} from '../dist/six-story.mjs'
function shot(id){
 return {id,from:'fall',film:'lotus',kind:'video',frame:{time:36},at:Number(id),
  asset:'art/'+id+'.mp4',status:'ready'}
}
const edit={start:34.458333333333336,time:40,ids:['1','2','3'],frames:324,asset:'art/'+'a'.repeat(32)+'.mp4'}
test('never concatenate independent rescue takes, even when all are ready',()=>{
 assert.equal(joinPlan('fall',[shot('3'),shot('2'),shot('1')]),null)
})
test('only a complete, verified cut can return to the master',()=>{
 const last={...shot('3'),edit}
 const rows=[shot('4'),last,shot('1'),shot('2')]
 const plan=joinPlan('fall',rows)
 assert.deepEqual(plan.clips.map(c=>c.id),edit.ids)
 assert.equal(plan.asset,edit.asset)
 assert.equal(plan.time,40)
 assert.equal(plan.start,edit.start)
 assert.equal(plan.nextStop,5)
 for(const extra of [{kind:'image'},{film:'boundary'},{status:'pending'},{status:'uncertain'},{status:'failed'},{from:'storm'}]){
  assert.equal(joinPlan('fall',[shot('1'),{...shot('2'),...extra},last]),null)
 }
 for(const extra of [{asset:'https://example.org/v.mp4'},{ids:['2','2','3']},{time:42},{start:16}]){
  assert.equal(joinPlan('fall',[shot('1'),shot('2'),{...last,edit:{...edit,...extra}}]),null)
 }
})
test('a fourth take can replace the previous landing, without losing former edits',()=>{
 const rows=[{...shot('4'),edit:{...edit,ids:[...edit.ids,'4']}},shot('1'),shot('2'),{...shot('3'),edit}]
 assert.equal(joinPlan('fall',rows).clips.length,4)
 rows[0].status='pending'
 assert.equal(joinPlan('fall',rows).clips.length,3)
})
