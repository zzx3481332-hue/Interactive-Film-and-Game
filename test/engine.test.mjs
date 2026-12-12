import assert from 'node:assert/strict'
import {test} from 'node:test'
import {existsSync} from 'node:fs'
import {start} from '../dist/world.mjs'
const available=existsSync('engine.mjs')
test('model adapter exists',()=>assert.ok(available))
if(available){
 const {director,makeImage,submitVideo,lookup,mediaURL}=await import('../engine.mjs')
 test('relay passes exactly one first frame and 8s, normal scenes stay 4s',async()=>{
  const calls=[]
  const send=async(_,p)=>{calls.push(p);return {id:'ok'}}
  const frame='data:image/jpeg;base64,ABCD'
  await submitVideo('fly',send,frame,8)
  await submitVideo('ordinary',send)
  assert.deepEqual(calls.map(p=>p.duration),[8,4])
  assert.deepEqual(calls[0].content[1],{type:'image_url',image_url:{url:frame},role:'first_frame'})
  assert.equal(calls[1].content.length,1)
  assert.equal(calls[0].resolution,'1080p')
  assert.equal(calls[0].model,'seedance-2.0')
  assert.equal(calls[1].resolution,'1080p')
 })
 test('real AnyFast nested video success and image keepalive payloads',async()=>{
  const result=await lookup('task',async()=>({data:{status:'SUCCESS',data:{content:{video_url:'https://cdn.test/out.mp4'}}}}))
  assert.equal(result.url,'https://cdn.test/out.mp4')
  const {decodeProvider}=await import('../engine.mjs')
  assert.equal(decodeProvider(': waiting\n\ndata: {"data":[{"b64_json":"value"}]}\n\ndata: [DONE]').data[0].b64_json,'value')
  assert.throws(()=>decodeProvider('<html>Bad gateway</html>'))
 })
 test('director supplies prior choices and restricts result',async()=>{
  const s=start();s.memories=['纸船名叫小满']
  const result=await director(s,'我们给纸船取了什么名字？',async (url,p,type)=>{
    assert.equal(type,'story');assert.ok(JSON.stringify(p).includes('小满'))
    return {choices:[{message:{content:'{"intent":"act","line":"小满。","ending":"win","weather":"night","visual":"moon"}'}}]}
  })
  assert.equal(result.line,'小满。');assert.equal(result.ending,undefined)
 })
 test('image and video use separate credentials and return stable IDs',async()=>{
   const still=await makeImage('悬停',async(url,p,type)=>{
    assert.equal(type,'story')
    assert.equal(p.generationConfig.imageConfig.imageSize,'4K')
    assert.equal(p.generationConfig.imageConfig.aspectRatio,'16:9')
    return {candidates:[{content:{parts:[{inlineData:{data:'abc'}}]}}]}
   })
   assert.equal(still.b64,'abc')
   const image=await makeImage('湖畔',async(url,p,type)=>{assert.equal(type,'story');return {data:[{url:'https://cdn.test/film.png'}]}})
   assert.ok(image.url.endsWith('film.png'))
   const id=await submitVideo('湖畔',async(url,p,type)=>{assert.equal(type,'video');return {id:'abc-123'}})
   assert.equal(id,'abc-123')
   const result=await lookup(id,async(url,p,type)=>{assert.ok(url.endsWith('/abc-123'));assert.equal(type,'video');return {status:'succeeded',content:{video_url:'https://cdn.test/a.mp4'}}})
   assert.equal(result.url,'https://cdn.test/a.mp4')
 })
 test('no local URL target, credential forwarding or re-submit on malformed task',async()=>{
   for(const url of ['http://example.org','https://127.0.0.1/x','https://[::1]/','https://192.168.1.1','https://user:pass@host.com']) assert.throws(()=>mediaURL(url))
   let calls=0
   await assert.rejects(()=>submitVideo('night',async()=>{calls++;return {}}))
   assert.equal(calls,1)
 })
}
