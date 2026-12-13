import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from '../dist/three.min.js'
import {actor, act} from '../render/actor.mjs'
import {holdAt} from '../dist/cloud-story.mjs'

const rig=actor()
function point(part){return part.getWorldPosition(new Vector3())}
function pose(time,side=false){
 act(rig,time,side)
 rig.root.updateMatrixWorld(true)
 return [rig.head,rig.lamp,...rig.knees,...rig.feet,...rig.hands].map(point)
}
test('character has physical volume and poses change without a camera',()=>{
 const a=pose(3.7), b=pose(3.97)
 assert.ok(a[2].distanceTo(a[3])>.23)
 assert.ok(Math.abs((a[4].z-a[5].z)-(b[4].z-b[5].z))>1)
 assert.ok(Math.abs((a[7].z-a[0].z)-(b[7].z-b[0].z))>.22)
 assert.ok(rig.head.children.some(o=>o.isMesh))
})
test('lamp stays on altar until pickup and follows right hand afterwards',()=>{
 assert.ok(pose(0)[1].distanceTo(pose(.6)[1])<.001)
 for(const t of [2.5,5,7,11.25,12,16,19]) {
  const p=pose(t)
  assert.ok(p[1].distanceTo(p[6])<.12)
 }
})
test('same actor pose at both sides of the detour, continuous around hold',()=>{
 const base=pose(holdAt)
 for(const ends of [pose(0,true),pose(4,true)]) ends.forEach((p,i)=>assert.ok(p.distanceTo(base[i])<1e-5))
 pose(holdAt+1/24).forEach((p,i)=>assert.ok(p.distanceTo(base[i])<.13))
 assert.ok(pose(12.7)[0].y<base[0].y-1)
})
test('studio clip covers a full running cycle and clears the ground before hold',()=>{
 const heights=Array.from({length:24},(_,i)=>Math.min(...pose(5.5+i/24).slice(4,6).map(p=>p.y)))
 assert.ok(Math.min(...heights)>.07 && Math.min(...heights)<.09)
 assert.ok(Math.max(...heights)<.16)
 assert.ok(Math.min(...pose(holdAt).slice(4,6).map(p=>p.y))>1)
})
test('rotating the studio turntable keeps the same grip and stride',()=>{
 const model=actor()
 act(model,6.5)
 const height=model.hips.position.y
 model.root.rotation.y=1.4
 model.root.position.set(0,-.3,-15)
 act(model,6.5)
 assert.ok(point(model.lamp).distanceTo(point(model.hands[0]))<.001)
 assert.ok(Math.abs(height-model.hips.position.y)<.001)
})
