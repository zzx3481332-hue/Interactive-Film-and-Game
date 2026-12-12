import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const available=existsSync('dist/world.mjs')
test('world module is present',()=>assert.ok(available))
if(available){
const {start,play,context,places}=await import('../dist/world.mjs')
const go=(s,...actions)=>actions.reduce((state,key)=>play(state,{key}),s)
test('motion routes and cinematic cold open',async()=>{
 const {sequence}=await import('../dist/world.mjs')
 assert.deepEqual(sequence(start(),true),['forge','leap','glide','soar'])
 assert.deepEqual(sequence(go(start(),'forest')),['leap','forest'])
 assert.deepEqual(sequence(go(start(),'forest','city')),['glide','city'])
 assert.deepEqual(sequence(go(start(),'city','dragon','ride')),['soar','ride'])
 const stunt=play(start(),{text:'来一次高空滑翔',ai:{line:'风忽然托起我的肩。',intent:'act',stunt:'glide'}})
 assert.deepEqual(sequence(stunt),['glide','forge'])
})
test('a continuous flight works by choice or speech, holding a scene retains particle direction',()=>{
 const a=go(start(),'flight')
 assert.equal(a.place,'city')
 const b=play(start(),{text:'让我穿过三座世界',ai:{line:'跟紧我。',intent:'act',stunt:'flight'}})
 assert.equal(b.via,a.via)
 const wind=play(start(),{text:'让火星倒流',ai:{line:'火星反向落下。',intent:'act',flow:'reverse'}})
 assert.equal(wind.flow,'reverse')
 assert.equal(go(wind,'chain').flow,'reverse')
 assert.equal(go(wind,'chain').shot,'forge')
 assert.match(context(wind),/reverse/)
})
test('realm should not accept external videos',()=>{
 const s=start()
 assert.equal(play(s,{realm:{asset:'https://example.com/1.mp4',label:'镜',kind:'video'}}),s)
})
test('all preloaded movie IDs must belong to the original text-to-video production',()=>{
 const allowed=new Set(['forge','forest','city','face','answer','ride','paper'])
 for(const p of Object.keys(places))for(const k of ['forge','city','forest','chain','talk','stone','bear','dragon','market','bell','leap','rail']){
  const s=play({...start(),place:p},{key:k})
  assert.ok(allowed.has(s.shot),s.shot)
 }
})
test('a generated location becomes part of the next prompt and has an exit',()=>{
 const pocket=play(start(),{realm:{asset:'art/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.mp4',kind:'video',label:'倒悬的无声图书馆'}})
 assert.match(context(pocket),/无声图书馆/)
 assert.equal(play(pocket,{text:'寻找旧书',ai:{intent:'act',line:'书在天花板上。'}}).realm.asset,pocket.realm.asset)
 assert.equal(play(pocket,{key:'city'}).realm,null)
})
test('every anchor exists and has a playable local shot',()=>{
 for(const [place,room] of Object.entries(places)) for(const [key] of room.points){
  const s=play({...start(),place},{key})
  assert.equal(s.turn,1)
  assert.ok(existsSync('dist/media/'+s.shot+'.mp4'))
 }
})
test('crossing and returning does not duplicate inventory',()=>{
 const a=start(),b=go(a,'chain','forest','stone','forge','chain')
 assert.deepEqual(b.items,['铜哨','回声苔'])
 assert.equal(a.items.length,0)
 assert.equal(b.place,'forge')
})
test('the tower depends on clues from previous worlds',()=>{
 assert.equal(go(start(),'city','bell').ending,'')
 assert.equal(go(start(),'chain','city','bell').ending,'孤鸣')
 assert.equal(go(start(),'chain','forest','stone','city','bell').ending,'双重奏')
 assert.equal(go(start(),'city','dragon','ride').ending,'云上来客')
})
test('a novel action can leave a new reusable trace and change the light',()=>{
 const s=play(start(),{text:'折一只写着南风的纸鹤，在雨中放飞',ai:{line:'我把纸鹤夹进胸前的口袋。',memory:'约好用南风纸鹤传信',weather:'rain',prop:'南风纸鹤',intent:'act'}})
 assert.ok(context(go(s,'forest')).includes('南风纸鹤'))
 assert.equal(s.weather,'rain')
 assert.equal(s.source,'ai')
 assert.deepEqual(s.props,['南风纸鹤'])
})
test('no free win, no overriding location or arbitrary media URLs',()=>{
 const s=play(start(),{text:'试试看',ai:{intent:'bell',line:'你好',ending:'真结局',shot:'http://example.com',place:'evil',weather:'other'}})
 assert.equal(s.ending,'')
 assert.equal(s.place,'forge')
 assert.ok(!s.shot.includes(':'))
 assert.equal(s.weather,'clear')
})
test('undo snapshot does not inherit future events; rule fallback is explicit',()=>{
 const a=start(), b=play(a,{text:'我想去森林'})
 assert.equal(b.place,'forest')
 assert.equal(a.turn,0)
 assert.equal(b.source,'rules')
 assert.equal(play(b,{text:'回到钢厂'}).place,'forge')
})
}
