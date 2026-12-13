import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {start} from '../dist/world.mjs'
import {routeFor,joinStory} from '../dist/threads.mjs'
import {videoDirection} from '../engine.mjs'

test('a branch follows the actual frame, not the scheduled destination',()=>{
 const s={...start(),place:'city'}
 for(const [shot,from,to,theme] of [['forge','forge','forest','铜哨'],['leap','forge','forest','森林'],['glide','forest','city','白塔'],['city','city','city','钟']]){
  const route=routeFor(s,'media/'+shot+'.mp4')
  assert.deepEqual([route.from,route.to],[from,to])
  const prompt=videoDirection('让一只银色飞蛾引路',route)
  assert.ok(prompt.includes('银色飞蛾')&&prompt.includes('陆川')&&prompt.includes(theme))
 }
})
test('joining the main story retains the branch but never grants quest items or an ending',()=>{
 const before=start()
 const next=joinStory(before,{label:'银色飞蛾',to:'forest'})
 assert.equal(next.place,'forest');assert.equal(next.shot,'forest')
 assert.equal(next.via,'');assert.equal(next.ending,'')
 assert.match(next.memories.at(-1),/银色飞蛾/)
 assert.deepEqual(next.items,[])
 assert.equal(before.place,'forge')
})
test('branch archive is per browser, persistent, deduplicated and independent of the recent job limit',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'boundary-archive-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 process.env.FILM_DATA=dir
 const {archive,branches}=await import('../jobs.mjs')
 const reel='9'.repeat(32)
 for(let i=0;i<28;i++)archive(reel,{id:i.toString(16).padStart(32,'0'),kind:'video',status:'ready',asset:'art/'+i.toString(16).padStart(32,'0')+'.mp4',label:'支线'+i,from:'forge',to:'forest'})
 archive(reel,branches(reel)[0])
 assert.equal(branches(reel).length,28)
 assert.equal(branches('0'.repeat(32)).length,0)
 assert.throws(()=>branches('../x'))
})
test('Cloud City rehearsal is isolated from the classical story',async()=>{
 const {cloudPrompt,cloudDirector}=await import('../engine.mjs')
 const {cueAt,holdAt}=await import('../dist/cloud-story.mjs')
 const route=cueAt(holdAt)
 assert.equal(route.from,'bridge')
 const prompt=cloudPrompt('请飞象接住青年',route)
 for(const term of ['飞象','莲花','断桥','迦楼罗'])assert.ok(prompt.includes(term))
 const reply=await cloudDirector({target:'莲花灯'},'让灯照出一条路',async(path,body)=>{
  assert.match(body.messages[0].content,/预演/);assert.doesNotMatch(body.messages[0].content,/陆川/)
  assert.match(body.messages[1].content,/莲花灯/)
  return {choices:[{message:{content:JSON.stringify({line:'灯火托住了你',visual:'Lamp',effect:'light'})}}]}
 })
 assert.equal(reply.effect,'light')
 assert.equal(reply.line,'灯火托住了你')
})
test('cloud titles describe the act and action, never the provider or raw prompt',async()=>{
 const {titleFor}=await import('../dist/cloud-story.mjs')
 assert.match(titleFor('bridge','请飞象接住他'),/断桥.*白翼/)
 assert.notEqual(titleFor('theft','让灯托着我'),titleFor('bridge','让灯托着我'))
})
