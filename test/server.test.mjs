import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {start} from '../dist/world.mjs'
const available=existsSync('server.mjs')
test('private game service',()=>assert.ok(available))
if(available){
 const {createService}=await import('../server.mjs')
 test('private API, no raw secrets or filesystem escape, range playback, bad requests',async(t)=>{
  const server=createService({access:'test-gate',secure:false})
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port+'/'
  const post=(path,body,extra={})=>fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json',...extra},body:JSON.stringify(body)})
  assert.equal((await fetch(url+'media/forge.mp4')).status,401)
  assert.equal((await fetch(url+'media/title-theme.mp3')).status,401)
  assert.equal((await post('api/login',{code:'wrong'})).status,403)
  const login=await post('api/login',{code:'test-gate'})
  const cookie=login.headers.get('set-cookie').split(';')[0]
  assert.ok(!cookie.includes('test-gate'))
  assert.equal((await post('api/story',{state:start(),text:'test'},{cookie,origin:'https://foreign.invalid'})).status,403)
  assert.equal((await post('api/story',{text:''},{cookie})).status,400)
  assert.equal((await post('api/render',{kind:'video',state:start()},{cookie})).status,400)
  assert.equal((await post('api/branches',{reel:'bad'},{cookie})).status,400)
  assert.equal((await post('api/branches',{reel:'0'.repeat(32)})).status,401)
  assert.deepEqual(await (await post('api/branches',{reel:'0'.repeat(32)},{cookie})).json(),{branches:[]})
  assert.equal((await fetch(url+'server.mjs',{headers:{cookie}})).status,404)
  if(existsSync('dist/media/title-theme.mp3')){
   const music=await fetch(url+'media/title-theme.mp3',{headers:{cookie,range:'bytes=12-43'}})
   assert.equal(music.status,206)
   assert.equal(music.headers.get('content-type'),'audio/mpeg')
   assert.equal((await music.arrayBuffer()).byteLength,32)
  }
  const r=await fetch(url+'media/forge.mp4',{headers:{cookie,range:'bytes=0-31'}})
  assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,32)
 })
}
