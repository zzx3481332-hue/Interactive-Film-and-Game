import test from 'node:test'
import assert from 'node:assert/strict'
import {locate} from '../dist/cloud-targets.mjs'
test('project animated subjects and leave space for labels',()=>{
 const marks=[['hero','青年',.52,.4],['lamp','莲花灯',.8,.5],['wing','飞象',.7,.2],['stone','断桥',.21,.51]]
 const frame=[[550,290],[410,300],[750,210],null,null]
 const out=locate(marks,frame)
 assert.deepEqual(out.map(m=>m.slice(2)),[[.55,.39],[.41,.3],[.75,.21],[.21,.51]])
 assert.deepEqual(locate(marks,[]),marks)
 assert.deepEqual(locate(marks,[null,null,[2200,-200]]).map(m=>m[0]),['hero','lamp','stone'])
})
