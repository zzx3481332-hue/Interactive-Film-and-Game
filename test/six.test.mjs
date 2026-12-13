import test from 'node:test'
import assert from 'node:assert/strict'
import {acts,at,route,decide,options,ending,branchTitle,memory,catchSpark} from '../dist/six-story.mjs'
import {cloudDirector,cloudPrompt} from '../engine.mjs'

test('six ordered stops and branch exits covering the full film',()=>{
 assert.equal(acts.length,6)
 for(const [i,a] of acts.entries()){
  assert.equal(at(i*8),a)
  assert.equal(at(i*8+7.999),a)
  assert.equal(at(a.stop),a)
  assert.equal(route(a.stop).to,acts[i+1]?.key||'ending')
  assert.ok(options(a,[]).length>=2)
  assert.ok(branchTitle(a.key,'让红巾引路').startsWith(a.title))
  assert.ok(cloudPrompt('让红巾引路',route(a.stop)).includes(route(a.stop).cue))
 }
 for(const t of [-1,NaN,48,Infinity,'3',null])assert.equal(at(t),undefined)
})

test('past decisions unlock new actions, revising one invalidates its future only',()=>{
 const start=decide([],acts[0],0)
 const second=decide(start,acts[1],0)
 assert.notDeepEqual(options(acts[2],second),options(acts[2],[]))
 const third=decide(second,acts[2],0)
 const changed=decide(third,acts[1],1)
 assert.equal(changed[0],start[0]);assert.equal(changed.length,2)
 assert.equal(third.length,3)
 assert.deepEqual(memory(third,acts[1]),third.slice(0,2).map(p=>p.label))
 const play=n=>acts.reduce((s,a)=>decide(s,a,n),[])
 assert.notEqual(ending(play(0)),ending(play(1)))
})

test('six-film director receives current context and previous actions',async()=>{
 const state={film:'lotus',target:'青年',act:acts[2].title,memories:['贴近白翼'],cue:acts[2].cue}
 await cloudDirector(state,'借灯光引路',async(_,b)=>{
  const input=b.messages[1].content
  for(const term of [state.act,state.cue,'贴近白翼','借灯光引路'])assert.ok(input.includes(term))
  return {choices:[{message:{content:'{"line":"他看见了金光","effect":"light"}'}}]}
 })
})

test('three different motes unlock a rescue, repeated touches count once',()=>{
 const seen=[0,2,2,99,1].reduce((mask,i)=>catchSpark(mask,i),0)
 assert.equal(seen,7)
 assert.equal(catchSpark(seen,0),seen)
 const hint={label:'合拢三点星火',effect:'light',line:'灯火结成风帆。'}
 const lift=decide([],acts[3],-1,{...hint,reward:'sail'})
 assert.doesNotMatch(options(acts[4],decide([],acts[3],-1,hint))[0][0],/风帆/)
 assert.match(options(acts[4],lift)[0][0],/风帆/)
 assert.doesNotMatch(options(acts[4],decide(lift,acts[3],0))[0][0],/风帆/)
})

test('a title uses the beat instead of echoing the raw prompt',()=>{
 const name=branchTitle('bridge','丢下第一片白羽')
 assert.match(name,/断桥凝时 · 白羽/)
 assert.ok(!name.includes('丢下'))
})
