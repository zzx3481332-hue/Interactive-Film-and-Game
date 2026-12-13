import test from 'node:test'
import assert from 'node:assert/strict'
import {acts,route,branchTitle} from '../dist/six-story.mjs'
import {cloudPrompt} from '../engine.mjs'
import {submitShot,sourceFrame} from '../jobs.mjs'

test('only the authored fall can bridge the four seconds before the finale',()=>{
 assert.equal(acts[4].stop,36)
 assert.equal(route(36,true).joinTime,40)
 assert.equal(route(36,true).to,'rescue')
 assert.equal(route(36).joinTime,undefined)
 for(const t of [0,27,35.98,38,46])assert.throws(()=>route(t,true),/invalid_rescue/)
})
test('short names and full descriptions enter the same landing with distinct titles',()=>{
 const r={film:'lotus',...route(36,true)}
 const name=cloudPrompt('阿岚',r)
 assert.match(name,/救援者.*阿岚/)
 assert.match(name,/迦楼罗.*背/)
 assert.doesNotMatch(name,/不额外添加人物/)
 assert.match(branchTitle('fall','阿岚'),/阿岚/)
 assert.ok(cloudPrompt('让飞象用鼻子把他送上金翼',r).includes('让飞象用鼻子把他送上金翼'))
})
test('send two different local master frames in order, ordinary video stays single-frame',async()=>{
 const first={src:'media/lotus.mp4',time:36}
 const calls=[]
 const send=async(url,p)=>{calls.push(p);return {id:'mock-shot'}}
 await submitShot('rescue',first,40,send)
 await submitShot('normal',first,undefined,send)
 const images=calls.map(p=>p.content.filter(c=>c.type==='image_url'))
 assert.deepEqual(images[0].map(c=>c.role),['first_frame','last_frame'])
 assert.deepEqual(images[1],[images[0][0]])
 const [a,b]=images[0].map(x=>x.image_url.url)
 assert.ok(a!==b && a===await sourceFrame(first) && b===await sourceFrame({...first,time:40}))
 assert.equal(calls[0].duration,4)
})
