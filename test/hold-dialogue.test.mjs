import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as story from '../dist/hold-story.mjs'

test('the opening prints the Chinese name alongside the English artwork',()=>{
 const html=readFileSync('dist/hold.html','utf8')
 assert.match(html,/id="gameNameZh"><span>云海圣城</)
 assert.match(html,/aria-labelledby="gameName gameNameZh"/)
})
test('spoken lines follow the source 24fps frames, including pauses and backwards seeks',()=>{
 const cues={hand:[[72,89,'你在挠痒痒吗？'],[140,145,'嘿！'],[159,171,'别躲呀！'],[196,217,'原来你也怕痒啊！']],
  lamp:[[18,24,'看！'],[74,134,'这就是我拼了性命要抢夺的这个油灯。'],[162,171,'它……'],[185,215,'永远都不会熄灭。']],eyes:[]}
 for(const [name,lines] of Object.entries(cues)){
  for(let frame=287;frame>=0;frame--){
   const line=lines.find(([a,b])=>frame>=a&&frame<b)?.[2]??''
   assert.equal(story.dialogueAt(name,Math.round(frame/24*1e6)/1e6),line,name+' '+frame)
  }
 }
 assert.equal(story.dialogueAt(null,3.4),'')
})
