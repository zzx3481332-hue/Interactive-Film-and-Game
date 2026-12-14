import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomBytes,createHash} from 'node:crypto'
import * as host from '../desktop/host.mjs'

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cloud-device-'))
process.env.FILM_DATA=dir
const {desktopPass,checkQuota}=await import('../jobs.mjs')
const {createService}=await import('../server.mjs')
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
fs.mkdirSync(path.join(dir,'passes'))
const digest=s=>createHash('sha256').update(s).digest('hex')
const fresh={story:20,video:6}
const issuer=()=>{
 const key=randomBytes(32).toString('hex')
 const file=path.join(dir,'passes',digest(key)+'.json')
 fs.writeFileSync(file,JSON.stringify({story:14,video:1,assets:[],devices:true}))
 return {key,file}
}
const {key}=issuer()
const uuid='fa8f1190-275e-4624-9ab7-acb73e11b70b'
const device=(id=uuid,secret=key)=>host.deviceAuthorization(secret,'win32','MachineGuid    REG_SZ    '+id)
const mac=()=>host.deviceAuthorization(key,'darwin','    "IOPlatformUUID" = "'+uuid+'"')

test('signed desktop identity survives reinstallation and never sends the OS identifier or package key',()=>{
 const auth=device()
 assert.equal(device(uuid.toUpperCase()),auth)
 assert.notEqual(auth,mac())
 assert.ok(![uuid,key,digest(key)].some(s=>auth.includes(s)))
 for(const invalid of ['','0'.repeat(32),uuid.replace(/[a-z0-9]/g,'0'),'unknown']){
  assert.throws(()=>device(invalid))
 }
 assert.throws(()=>host.deviceAuthorization(key,'darwin','"Other" = "'+uuid+'"'))
 assert.throws(()=>host.deviceAuthorization(key,'linux',uuid))
 assert.equal(desktopPass(auth+'f'),undefined)
 assert.equal(desktopPass(device(uuid,'0'.repeat(64))),undefined)
})

test('desktop lifetime budget is not the shared rolling film cap; concurrency still applies',()=>{
 const web={ticket:'w'},desktop={ticket:'d',device:true}
 const used=cut=>Array.from({length:6},()=>({kind:'video',cut,status:'done'}))
 assert.doesNotThrow(()=>checkQuota(used(web),'video',desktop))
 assert.doesNotThrow(()=>checkQuota(used(desktop),'video',web))
 assert.throws(()=>checkQuota(used(web),'video',web),/limit/)
 assert.throws(()=>checkQuota(used(web).map(j=>({...j,status:'pending'})),'video',desktop),/busy/)
})

test('server ledger is isolated by device, not build, browser or run; stale debits cannot restore credit',async t=>{
 const s=createService({access:'private',secure:false,publicHold:true})
 await new Promise(r=>s.listen(0,'127.0.0.1',r))
 t.after(()=>s.close())
 const reel='d'.repeat(32)
 const read=(auth,id=reel)=>fetch('http://127.0.0.1:'+s.address().port+'/api/branches',{
  method:'POST',headers:{'Content-Type':'application/json',Authorization:auth},body:JSON.stringify({reel:id})})
 const balance=async(...args)=>(await (await read(...args)).json()).balance
 assert.deepEqual(await balance(device()),fresh)
 const a=desktopPass(device()),stale=desktopPass(device()),b=desktopPass(mac())
 assert.notEqual(a.scope(reel),b.scope(reel))
 assert.equal(a.debit('story'),19)
 assert.equal(stale.debit('video',reel),5)
 assert.ok(desktopPass(device()).canPlay(reel))
 assert.equal(b.canPlay(reel),false)
 assert.deepEqual(await balance(device(),'b'.repeat(32)),{story:19,video:5})
 const next=issuer()
 assert.deepEqual(await balance(device(uuid,next.key)),{story:19,video:5})
 fs.unlinkSync(next.file)
 assert.equal((await read(device(uuid,next.key))).status,401)
 for(let n=19;n>0;n--)assert.equal(a.debit('story'),n-1)
 for(let n=5;n>0;n--)assert.equal(a.debit('video',String(n).repeat(32)),n-1)
 assert.throws(()=>stale.debit('story'),/dialogue_limit/)
 assert.throws(()=>stale.debit('video',reel),/pass_limit/)
 assert.deepEqual(await balance(device()),{story:0,video:0})
 assert.deepEqual(await balance(mac()),fresh)
 assert.deepEqual(await balance('Bearer '+key),{story:14,video:1})
})

test('real HTTP routes enforce device balances before generation, deduplicate, and keep legacy replays',async t=>{
 const native=global.fetch
 const s=createService({access:'private',secure:false,publicHold:true})
 await new Promise(r=>s.listen(0,'127.0.0.1',r))
 const base='http://127.0.0.1:'+s.address().port
 const reel='9'.repeat(32),run='8'.repeat(32),state={film:'hold',time:103}
 const {archive}=await import('../jobs.mjs')
 const old='7'.repeat(32)
 archive(desktopPass('Bearer '+key).scope(reel),{id:old,film:'hold',status:'failed',at:1})
 const auth=device('34514aca-1d7f-4e7b-a247-2d695a9abe54')
 const post=(route,body={},as=auth)=>native(base+'/api/'+route,{method:'POST',
  headers:{'Content-Type':'application/json',Authorization:as},body:JSON.stringify({reel,...body})})
 const info=async()=> (await post('branches')).json()
 assert.equal((await info()).branches[0].id,old)
 process.env.STORY_KEY=process.env.VIDEO_KEY='test-only'
 const sent=[]
 t.after(()=>{s.close();global.fetch=native})
 global.fetch=async url=>{
  sent.push(new URL(url).pathname)
  if(url.includes('chat/completions'))return Response.json({choices:[{message:{content:JSON.stringify({line:'风在耳畔。'})}}]})
  return Response.json({error:{code:'test'}},{status:400})
 }
 const story={state,text:'风声',run}
 for(let i=19;i>=0;i--)assert.equal((await (await post('story',story)).json()).remaining,i)
 assert.equal((await post('story',{...story,run:old})).status,429)
 assert.equal(sent.length,20)
 if(!fs.existsSync('dist/media/cloudhold.mp4'))return
 const request={kind:'video',frame:{src:'media/cloudhold.mp4',time:103},state,prompt:'飞毯',run,duration:4}
 assert.equal((await post('render',request)).status,400)
 assert.deepEqual((await info()).balance,{story:0,video:6})
 const send=async()=>post('render',{...request,confirm:true})
 const [r1,r2]=await Promise.all([send(),send()])
 assert.equal(r1.status,202)
 assert.equal((await r1.json()).id,(await r2.json()).id)
 assert.deepEqual((await info()).balance,{story:0,video:5})
 const other=await (await post('branches',{},mac())).json()
 assert.deepEqual(other.balance,fresh)
 assert.deepEqual(other.branches.map(j=>j.id),[old])
 for(let i=0;i<150&&(await info()).branches[0].status==='pending';i++)await new Promise(r=>setTimeout(r,100))
 assert.equal(sent.length,21)
})
