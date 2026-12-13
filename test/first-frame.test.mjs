import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sourceFrame,renderID} from '../jobs.mjs'
test('extend exactly the held movie frame, not a supplied external URL',async()=>{
 const ref={src:'media/forge.mp4',time:1.6}
 const image=await sourceFrame(ref)
 assert.ok(image.startsWith('data:image/jpeg;base64,/9j/'))
 assert.ok(image.length>10000)
 assert.notEqual(await sourceFrame({...ref,time:8.042}),image)
 for(const src of ['https://example.org/media/forge.mp4','media/../server.mjs','art/../video.mp4','media/missing.mp4'])await assert.rejects(sourceFrame({src,time:0}))
 assert.equal(renderID('video','a',ref),renderID('video','a',{...ref}))
 assert.notEqual(renderID('video','a',ref),renderID('video','a',{...ref,time:2}))
})
test('the cloud-city checkpoint is a usable frame for a branch',async()=>{
 const frame=await sourceFrame({src:'media/sanctuary.mp4',time:11.25})
 assert.ok(frame.startsWith('data:image/jpeg;base64,/9j/')&&frame.length>10000)
})
