import test from 'node:test'
import assert from 'node:assert/strict'
import {shots,validate,claim} from '../six-relay.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('five unique paid shots, never request the approved opening again',()=>{
 assert.deepEqual(Object.keys(shots),['chase','storm','bridge','fall','rescue'])
 const path=join(mkdtempSync(join(tmpdir(),'six-')),'chase.json')
 claim(path,{})
 assert.throws(()=>claim(path,{}),{code:'EEXIST'})
})
test('reject drift before relay',()=>{
 const stream={width:1920,height:1080,duration:'8.041667',avg_frame_rate:'24/1',nb_frames:'193'}
 validate(stream,8)
 assert.throws(()=>validate(stream,44))
 assert.throws(()=>validate({...stream,width:640},2))
 assert.throws(()=>validate({...stream,nb_frames:'100'},2))
})
