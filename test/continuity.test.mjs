import test from 'node:test'
import assert from 'node:assert/strict'
import {bridgeCuts,sendBridge} from '../lotus-splice.mjs'
test('the two bridge shots use the exact frames from both sides of each edit',async()=>{
 const clips=['dist/media/lotus.mp4','dist/media/whitewing.mp4','dist/media/ride.mp4']
 assert.deepEqual(bridgeCuts,[[59,25],[52,51]])
 const requests=[]
 for(const i of [0,1]){
  await sendBridge(clips,i,async(url,data)=>{requests.push(data);return {task_id:'verified'}})
 }
 assert.equal(requests.length,2)
 const frames=[]
 for(const req of requests){
  assert.equal(req.duration,4)
  assert.equal(req.resolution,'1080p')
  assert.deepEqual(req.content.slice(1).map(x=>x.role),['first_frame','last_frame'])
  for(const ref of req.content.slice(1))frames.push(ref.image_url.url)
 }
 assert.equal(new Set(frames).size,4)
 await assert.rejects(sendBridge(clips,2),/invalid_cut/)
})
