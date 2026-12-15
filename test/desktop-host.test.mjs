import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createPlayer} from '../desktop/host.mjs'

test('macOS opens the same loopback player with the installed browser',async()=>{
 const {macBrowser}=await import('../desktop/host.mjs')
 const url='http://127.0.0.1:19586/'
 assert.deepEqual(macBrowser(url,()=>false),['/usr/bin/open',[url]])
 assert.deepEqual(macBrowser(url,()=>true),['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--app='+url]])
})

test('desktop serves local movie ranges, never exposes pass and does not forward cross-site calls',async t=>{
 const server=createPlayer({root:'dist',key:'9'.repeat(64)})
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port
 const page=await (await fetch(url)).text()
 assert.ok(page.includes('data-desktop')&&!page.includes('9'.repeat(64)))
 const version=fs.readFileSync('desktop/setup.nsi','utf8').match(/"DisplayVersion" "([0-9.]+)"/)[1]
 assert.equal(page.match(/data-desktop="([^"]+)"/)?.[1],version)
 assert.match(page,/<h1 id="gameName"><img src="media\/city-logo\.png" alt="City Above the Clouds/)
 assert.match(page,/<link rel="icon" [^>]*href="media\/city-icon\.png"/)
 for(const path of ['media/city-logo.png','media/city-icon.png']){
  if(!fs.existsSync('dist/'+path))continue // Private release artwork
  const image=await fetch(url+'/'+path)
  assert.equal(image.status,200)
  assert.equal(image.headers.get('content-type'),'image/png')
  assert.deepEqual(Buffer.from(await image.arrayBuffer()),fs.readFileSync('dist/'+path))
 }
 assert.notEqual((await fetch(url+'/media/shiva.png')).status,200)
 assert.ok(page.includes('id="titleMusic"')&&page.includes('media/title-theme.mp3'),'missing title music')
 if(fs.existsSync('dist/media/title-theme.mp3')){
  const music=await fetch(url+'/media/title-theme.mp3',{headers:{range:'bytes=0-31'}})
  assert.equal(music.status,206)
  assert.equal(music.headers.get('content-type'),'audio/mpeg')
  assert.equal((await music.arrayBuffer()).byteLength,32)
 }
 if(fs.existsSync('dist/media/cloudhold.mp4')){
  const r=await fetch(url+'/media/cloudhold.mp4',{headers:{range:'bytes=48-64'}})
  assert.equal(r.status,206)
  assert.equal((await r.arrayBuffer()).byteLength,17)
 }
 for(const path of ['access.key','host.mjs','api/info','api/login','node.exe','foo.mp4']){
  assert.notEqual((await fetch(url+'/'+path)).status,200)
 }
 const r=await fetch(url+'/api/render',{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:'{}'})
 assert.equal(r.status,403)
})
