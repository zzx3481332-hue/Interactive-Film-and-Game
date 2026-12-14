import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'

const root=mkdtempSync(join(tmpdir(),'public-hold-'))
process.env.FILM_DATA=root
delete process.env.STORY_KEY
delete process.env.VIDEO_KEY
const {createService}=await import('../server.mjs')
const {archive}=await import('../jobs.mjs')
const reel='a'.repeat(32),run='b'.repeat(32)
const state={film:'hold',time:103}

test('public hold entry and installer do not require a shared login',async t=>{
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const server=createService({access:'private',secure:false,publicHold:true})
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port+'/'
 const get=(path,headers)=>fetch(url+path,{headers})
 const post=(path,body,headers)=>fetch(url+'api/'+path,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)})
 writeFileSync(join(root,'CloudSanctuary-Setup.exe'),'installer')
 writeFileSync(join(root,'CloudSanctuary-Mac.zip'),'mac-archive')

 await t.test('fresh game, static assets and download',async()=>{
  for(const path of ['','?film=hold']){
   const page=await get(path)
   assert.equal(page.headers.has('set-cookie'),false)
   assert.match(await page.text(),/id="startGame"/)
  }
  for(const path of ['hold.mjs','hold.css','hold-effects.mjs','hold-story.mjs','rail.mjs','fx.mjs','world.mjs','lucide.min.js','media/reel.svg']){
   assert.equal((await get(path)).status,200,path)
  }
  const pkg=await get('download')
  assert.match(pkg.headers.get('content-disposition')||'',/attachment.*CloudSanctuary-Setup.exe/)
  assert.equal(await pkg.text(),'installer')
  assert.equal((await get('download',{range:'bytes=1-3'})).status,206)
  const mac=await get('download/mac',{range:'bytes=0-2'})
  assert.equal(mac.status,206)
  assert.equal(mac.headers.get('content-type'),'application/zip')
  assert.match(mac.headers.get('content-disposition'),/CloudSanctuary-Mac\.zip/)
  assert.equal(await mac.text(),'mac')
  assert.equal((await get('download/access.key')).status,401)
  assert.equal((await get('media/forge.mp4')).status,401)
  assert.equal((await get('api/info')).status,401)
 })
 await t.test('title defers movie bytes; only public media may use the internal delivery route',async()=>{
  const html=await (await get('')).text()
  assert.match(html,/<video id="master"[^>]*preload="metadata"/)
  const via={'x-lotus-accel':'1'}
  const media=await get('media/reel.svg',via)
  assert.equal(media.headers.get('x-accel-redirect'),'/boundary/six/_media/reel.svg')
  assert.equal(await media.text(),'')
  for(const path of ['download','hold.mjs','media/forge.mp4','art/'+'a'.repeat(32)+'.mp4','_media/reel.svg']){
   assert.equal((await get(path,via)).headers.has('x-accel-redirect'),false,path)
  }
  const local=await get('media/reel.svg',{range:'bytes=0-15'})
  assert.equal(local.status,206)
  assert.equal((await local.arrayBuffer()).byteLength,16)
 })
 await t.test('web interaction keeps confirmation, film scope and pass accounting',async()=>{
  assert.deepEqual(await (await post('branches',{reel})).json(),{branches:[]})
  const talk={reel,run,state,text:'听得到吗'}
  assert.equal((await post('story',talk)).status,503)
  assert.equal((await post('story',talk,{origin:'https://elsewhere.invalid'})).status,403)
  assert.equal((await post('story',{...talk,state:{film:'lotus',time:30}})).status,403)
  const video={reel,run,state,kind:'video',frame:{src:'media/cloudhold.mp4',time:103},prompt:'莲花'}
  assert.equal((await post('render',video)).status,400)
  assert.equal((await post('render',{...video,confirm:true})).status,503)
  const key='e'.repeat(64),auth={authorization:'Bearer '+key}
  assert.equal((await post('branches',{reel},auth)).status,401)
  mkdirSync(join(root,'passes'))
  const pass=join(root,'passes',createHash('sha256').update(key).digest('hex')+'.json')
  writeFileSync(pass,JSON.stringify({story:0,video:2,assets:[]}))
  assert.deepEqual((await (await post('branches',{reel},auth)).json()).balance,{story:0,video:2})
 })
 await t.test('only the matching player gets a playable private branch',async()=>{
  const id='c'.repeat(32),asset='art/'+id+'.mp4'
  archive(reel,{id,film:'hold',run,asset,status:'ready'})
  archive(reel,{id:'d'.repeat(32),film:'lotus',status:'pending'})
  writeFileSync(join(root,id+'.mp4'),'movie')
  assert.equal((await get(asset)).status,401)
  const response=await post('branches',{reel})
  assert.equal(response.status,200)
  const shelf=(await response.json()).branches
  assert.equal(shelf.length,1)
  assert.equal(shelf[0].id,id)
  const previous=await post('render',{reel,run,state,kind:'video',frame:{src:'media/cloudhold.mp4',time:103},prompt:'莲花',confirm:true})
  assert.equal(previous.status,202)
  assert.equal((await previous.json()).asset,shelf[0].asset)
  assert.equal(await (await get(shelf[0].asset)).text(),'movie')
  assert.equal((await get(shelf[0].asset.replace(id,'f'.repeat(32)))).status,401)
  assert.deepEqual((await (await post('branches',{reel:run})).json()).branches,[])
 })
})
