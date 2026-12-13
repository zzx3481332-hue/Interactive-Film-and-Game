import test from 'node:test'
import assert from 'node:assert/strict'
import {createService} from '../server.mjs'
import {sourceFrame} from '../jobs.mjs'
import {acts} from '../dist/six-story.mjs'

test('all six interaction times yield a real reference frame, including the last 18 seconds',async()=>{
 for(const a of acts){
  const image=await sourceFrame({src:'media/lotus.mp4',time:a.stop})
  assert.match(image,/^data:image\/jpeg;base64,/)
  assert.ok(image.length>20000)
 }
 await assert.rejects(sourceFrame({src:'media/lotus.mp4',time:48}),/invalid_frame/)
 await assert.rejects(sourceFrame({src:'media/forge.mp4',time:35}),/invalid_frame/)
})
test('invalid time and cross-film submissions never reach a provider',async t=>{
 const service=createService({access:''})
 await new Promise(r=>service.listen(0,'127.0.0.1',r))
 t.after(()=>service.close())
 const url='http://127.0.0.1:'+service.address().port+'/'
 const relief=await fetch(url+'media/shiva.png',{method:'HEAD'})
 assert.equal(relief.status,200)
 assert.equal(relief.headers.get('content-type'),'image/png')
 const request=body=>fetch(url+'api/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const state={film:'lotus',time:45}
 const frame={src:'media/lotus.mp4',time:45}
 const spec={state,frame,kind:'video',confirm:true,prompt:'test',reel:'1'.repeat(32)}
 const save=process.env.VIDEO_KEY
 process.env.VIDEO_KEY='invalid-test'
 const previous=globalThis.fetch
 globalThis.fetch=(target,...args)=>{
  assert.ok(target.startsWith(url))
  return previous(target,...args)
 }
 try{
  for(const change of [{continueFrom:'a'.repeat(32)},{continueFrom:'../../x'},{rescue:true},{rescue:true,kind:'image'},{frame:null},{frame:{...frame,time:2}},{state:{film:'sanctuary'}},{state:{...state,time:48}},{reel:null},{frame:{...frame,src:'media/sanctuary.mp4'}}]){
   assert.equal((await request({...spec,...change})).status,400)
  }
 }finally{
  globalThis.fetch=previous
  if(save===undefined)delete process.env.VIDEO_KEY
  else process.env.VIDEO_KEY=save
 }
})
