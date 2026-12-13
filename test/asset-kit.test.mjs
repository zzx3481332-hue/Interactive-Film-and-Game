import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {catalog,revision,sha} from '../lotus-assets.mjs'

test('production kit has independently verifiable files, no silent stand-ins for missing concept sheets',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'lotus-kit-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 const kit=path.join(root,'take')
 const run=verb=>spawnSync(process.execPath,['asset-kit.mjs',verb,kit],{encoding:'utf8',timeout:60000})
 const result=run('export')
 assert.equal(result.status,0,result.stderr.slice(0,300))
 const read=file=>fs.readFileSync(path.join(kit,file))
 const m=JSON.parse(read('manifest.json'))
 assert.equal(m.revision,revision)
 assert.equal(m.missingOriginals.length,5)
 for(const id of Object.keys(catalog.assets)){
  const file=m.assets[id].file
  assert.ok(read(file).length>5000)
  assert.equal(m.hashes[file],sha(read(file)))
 }
 assert.equal(m.shots.length,6)
 for(const shot of m.shots){
  assert.ok(shot.ids.every(id=>m.assets[id]))
  assert.ok(read(shot.file).toString().includes('浅胡茬'))
 }
 assert.equal(run('verify').status,0)
 assert.notEqual(run('export').status,0)
 fs.appendFileSync(path.join(kit,m.assets.hero.file),'changed')
 assert.notEqual(run('verify').status,0)
})
