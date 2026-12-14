import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomBytes,createHash} from 'node:crypto'

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cloud-pass-'))
process.env.FILM_DATA=tmp
process.env.STORY_KEY=process.env.VIDEO_KEY='local-test'
const {createService}=await import('../server.mjs')
const key=randomBytes(32).toString('hex')
const hash=createHash('sha256').update(key).digest('hex')
const file=path.join(tmp,'passes',hash+'.json')
fs.mkdirSync(path.dirname(file))
fs.writeFileSync(file,JSON.stringify({story:1,video:1,assets:[]}))
const nativeFetch=global.fetch
const upstream=[]
let requestVideo
global.fetch=async(url,init)=>{
 upstream.push(new URL(url).hostname)
 if(url.includes('video/generations'))requestVideo=JSON.parse(init.body)
 if(url.includes('chat/completions'))return Response.json({choices:[{message:{content:JSON.stringify({line:'风吹过云海。'})}}]})
 return Response.json({error:{code:'test'}},{status:400})
}
test('desktop pass scopes, persistent shared quota, confirmation and duplicate tickets',async t=>{
 const server=createService({access:'not-the-package',secure:false})
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 t.after(()=>{server.close();global.fetch=nativeFetch;fs.rmSync(tmp,{recursive:true,force:true})})
 const request=(route,body,pass=key)=>nativeFetch('http://127.0.0.1:'+server.address().port+'/'+route,{
  method:body?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+pass},body:JSON.stringify(body)
 })
 const reel='a'.repeat(32),run='b'.repeat(32)
 const info=async()=>(await request('api/branches',{reel})).json()
 const story={state:{film:'hold',time:30},text:'听得到吗？',run,reel}
 fs.writeFileSync(path.join(tmp,'CloudSanctuary-Setup.exe'),'fixture')
 const download=await request('download')
 assert.match(download.headers.get('content-type'),/text\/html/)
 const login=await request('api/login',{code:'not-the-package'})
 const installer=await nativeFetch('http://127.0.0.1:'+server.address().port+'/download',{headers:{cookie:login.headers.get('set-cookie').split(';')[0]}})
 assert.match(installer.headers.get('content-disposition'),/attachment/)
 assert.equal(await installer.text(),'fixture')
 assert.equal((await request('api/branches',{reel},'x')).status,401)
 assert.deepEqual((await info()).balance,{story:1,video:1})
 for(const route of ['server.mjs','api/info','art/'+'e'.repeat(32)+'.mp4'])assert.notEqual((await request(route)).status,200)
 assert.equal((await request('api/story',{...story,state:{film:'lotus',time:20}})).status,403)
 const statuses=await Promise.all([story,{...story,reel:'d'.repeat(32)}].map(async body=>(await request('api/story',body)).status))
 assert.deepEqual(statuses.sort(),[200,429])
 assert.deepEqual(upstream,['www.anyfast.ai'])
 const video={kind:'video',frame:{src:'media/cloudhold.mp4',time:103},state:{film:'hold',time:103},prompt:'云',run,reel}
 assert.equal((await request('api/render',video)).status,400)
 assert.deepEqual((await info()).balance,{story:0,video:1})
 if(fs.existsSync('dist/media/cloudhold.mp4')){
  const confirmed={...video,confirm:true,duration:30}
  for(const duration of [0,3,31,6.5,null,'7']){
   assert.equal((await request('api/render',{...confirmed,duration})).status,400)
  }
  assert.equal((await info()).balance.video,1)
  const first=await request('api/render',confirmed)
  assert.equal(first.status,202)
  const id=(await first.json()).id
  assert.equal((await (await request('api/render',confirmed)).json()).id,id)
  assert.equal((await request('api/render',{...confirmed,run:'f'.repeat(32)})).status,429)
  // 1.1.2–3 installers speak the original timeline but share the same gate.
  const previous={...confirmed,run:'d'.repeat(32),frame:{...video.frame,time:39.75},state:{...video.state,time:39.75}}
  assert.equal((await request('api/render',previous)).status,429)
  assert.equal((await request('api/render',{...previous,state:video.state})).status,400)
  assert.deepEqual((await info()).balance,{story:0,video:0})
  for(let i=0;i<200&&(await info()).branches[0].status==='pending';i++)await new Promise(r=>setTimeout(r,100))
  assert.deepEqual(upstream,['www.anyfast.ai','www.anyfast.com.cn'])
  assert.equal(requestVideo.duration,30)
  assert.match(requestVideo.content[0].text,/30秒/)
  assert.deepEqual(requestVideo.content.slice(1).map(c=>c.role),Array(6).fill('reference_image'))
  assert.equal((await request('api/branches',{reel:'c'.repeat(32)})).status,200)
  assert.equal((await (await request('api/branches',{reel:'c'.repeat(32)})).json()).branches.length,0)
 }
 fs.unlinkSync(file)
 assert.equal((await request('api/branches',{reel})).status,401)
})
