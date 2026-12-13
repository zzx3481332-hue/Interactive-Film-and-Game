import test from 'node:test'
import assert from 'node:assert/strict'
import {acts,route} from '../dist/six-story.mjs'
import {cloudPrompt,cloudDirector} from '../engine.mjs'
import * as relay from '../six-relay.mjs'
import {sendBridge} from '../lotus-splice.mjs'

function locked(text){
 for(const s of ['浅胡茬','不留络腮胡','不剃净','褪红','赤足','莲花灯','右手'])assert.ok(text.includes(s),s)
}
test('six acts, named rescue and continuations inherit the same look',()=>{
 for(const a of acts){
  const r={film:'lotus',...route(a.stop)}
  const p=cloudPrompt('让红巾引路',r)
  locked(p)
  assert.ok(p.includes(a.cue))
  locked(cloudPrompt('伸手',{...r,parent:{title:'白羽'}}))
 }
 const rescue=cloudPrompt('飞象',{film:'lotus',...route(36,true)})
 locked(rescue)
 assert.match(rescue,/象牙白羽/)
 assert.doesNotMatch(cloudPrompt('风',{film:'lotus',...route(36)}),/象牙白羽/)
})
test('dialogue, relay and commissioned bridge all carry the approved look',async()=>{
 await cloudDirector({film:'lotus',act:acts[0].title},'看灯',async(_,p)=>{
  locked(p.messages[0].content)
  return {choices:[{message:{content:'{"line":"灯亮了"}'}}]}
 })
 for(const key of Object.keys(relay.shots))locked(relay.mainPrompt(key))
 const file='dist/media/lotus.mp4'
 for(const i of [0,1])await sendBridge([file,file,file],i,async(_,p)=>{
  locked(p.content[0].text)
  assert.deepEqual(p.content.slice(1).map(x=>x.role),['first_frame','last_frame'])
  return {id:'bridge'}
 })
})
