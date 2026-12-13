// Times refer to the continuous 24 fps master. Each cue belongs to its outgoing cut.
export const rescueWindow={start:36,end:40}
export const acts=[
 {key:'theft',title:'神殿盗灯',stop:.625,voice:'他来偷的不是黄金，是圣城最后一盏长明灯。',
  question:'莲花灯里传来两短一长的钟声。',
  cue:'青年携灯跑出神殿，红巾飘起，白翼飞象从石桥上空掠过。',
  marks:[['lamp','莲花灯',.24,.55],['hero','青年',.585,.425]],
  moves:[['听灯中钟声','light','你记下两短一长的钟声。石桥那头有铃铛在应和。'],['以红巾护火','wind','红巾沾上一圈金粉。风越急，灯芯反而越亮。']]},
 {key:'chase',title:'飞象追风',stop:12,voice:'飞象收起一侧白翼。它在追他，还是在替他挡风？',
  question:'一片白羽擦过他的肩头。',
  cue:'白翼从镜头上方划过，青年继续向前，白牛南迪在桥头显形。',
  marks:[['hero','青年',.49,.41],['lamp','莲花灯',.34,.738]],
  moves:[['接住白羽','wing','你把白羽别在红巾上。羽尖朝下，指向桥底的暗流。'],['伏身穿过翼下','wind','你贴着石桥冲过侧风。远处的牛铃突然近了。']]},
 {key:'storm',title:'南迪踏云',stop:19,voice:'南迪拦在石桥上。一声沉响，桥面开始下陷。',
  question:'南迪蹄下，石桥裂开了。',
  cue:'南迪踏落，裂痕追上赤足奔跑的青年，最后一块石板翻起。',
  marks:[['bull','南迪',.62,.33],['stone','石桥',.48,.76]],
  moves:[['循着裂缝跑','stone','你踩上翻起的石板，借它向上弹的力道起跳。'],['举灯示意','light','南迪偏了一下头。灯光照出断桥外的一小片金色。']]},
 {key:'bridge',title:'断桥凝时',stop:27,voice:'他纵身跃出断桥。碎石和时间一起慢了下来。',
  question:'云海之上，三点星火还在流动。',
  cue:'托举只持续一瞬间，碎石散去，青年握灯翻身，向云层下坠。',
  marks:[['hero','青年',.45,.48],['lamp','莲花灯',.18,.55]],
  moves:[['召回碎石','stone','石块逆行，给了你最后一次蹬地的机会。'],['旋身展开红巾','wind','红巾绷直，你顺势翻身，第一次看清云海下的光。']]},
 {key:'fall',title:'云海失重',stop:rescueWindow.start,voice:'风声盖过心跳。云海深处，一点金光正逆风而来。',
  question:'青年正在坠入云海。',
  cue:'迦楼罗穿出云雾，展开金翼，向下坠的青年靠近，准备托住他。',
  marks:[['hero','青年',.47,.44],['mist','云海',.64,.68]],
  moves:[['以灯火引路','light','灯芯向下弯去。迦楼罗抬起一侧金翼，对准了你的影子。'],['顺风伸出手','wing','你伸手碰到温热的羽尖。下坠的风忽然静了。']]},
 {key:'rescue',title:'金翼归城',stop:46,voice:'迦楼罗接住了他。圣城就在云海尽头。',
  question:'圣城的万家灯盏仍暗着。',
  cue:'青年留在迦楼罗背上，举灯飞向圣城，镜头拉远，金光落在塔顶。',
  marks:[['bird','迦楼罗',.36,.66],['gate','圣城',.73,.31]],
  moves:[['把火分给万家','light','一星灯火分作千万点，顺着金翼飘向圣城。'],['为迷途者留灯','wing','你在迦楼罗的金羽上留下火种。往后，每一个坠落的人都能看见它。']]}
]
export const at=t=>Number.isFinite(t)&&t>=0&&t<48?acts[Math.floor(t/8)]:undefined
// The browser must never guess how to splice two independent takes. Only
// play a single, server-validated edit with all of its source shots present.
export function joinPlan(key,jobs){
 const index=acts.findIndex(a=>a.key===key)
 if(index<0)return null
 const available=new Map(jobs.filter(j=>j.film==='lotus'&&j.kind==='video'&&j.status==='ready'&&!j.review&&j.from===key&&j.asset&&at(j.frame?.time)?.key===key).map(j=>[j.id,j]))
 for(const j of available.values()){
  const e=j.edit
  if(!e||!Array.isArray(e.ids)||!e.ids.length||e.ids.at(-1)!==j.id||new Set(e.ids).size!==e.ids.length)continue
  if(!/^art\/[a-f0-9]{32}\.mp4$/.test(e.asset)||at(e.start)?.key!==key||!Number.isInteger(e.frames)||e.frames<2)continue
  if(e.time!==(key==='rescue'?47.875:(index+1)*8)||e.time<=e.start)continue
  const clips=e.ids.map(id=>available.get(id))
  if(clips.every(Boolean))return {...e,key,clips,nextStop:index+1}
 }
 return null
}
export const catchSpark=(mask,i)=>[0,1,2].includes(i)?mask|(1<<i):mask
export function route(t,rescue=false){
 if(rescue){
  if(t!==rescueWindow.start)throw Error('invalid_rescue')
  return {from:'fall',to:'rescue',joinTime:rescueWindow.end,cue:'青年握紧莲花灯，落在迦楼罗背上，金翼展开，向圣城飞去。'}
 }
 const a=at(t)
 return {from:a.key,to:acts[acts.indexOf(a)+1]?.key||'ending',cue:a.cue}
}
export function options(a,path){
 const choices=a.moves.slice()
 if(a.key==='storm'&&path[0]?.index===0)choices[0]=['回响灯中钟声','light','两短一长。南迪认出了神殿的钟声，收蹄让出半步。']
 if(a.key==='bridge'&&path[1]?.index===0)choices[1]=['乘白羽滑翔','wing','白羽掠过手背，飞象在远处扇动双翼。你乘风滑入云海。']
 if(a.key==='fall'&&path[3]?.effect==='stone')choices[1]=['让石子敲响灯盏','stone','最后一块碎石敲响莲花灯。金翼循声而来。']
 if(a.key==='fall'&&path[3]?.reward==='sail')choices[0]=['张开灯火风帆','light','三点星火绷开一面风帆。迦楼罗循着暖流赶到你身下。']
 return choices
}
export function decide(path,a,index,free){
 const next=path.slice(0,acts.indexOf(a))
 const [label,effect,line]=free?[free.label,free.effect,free.line]:options(a,path)[index]
 next[acts.indexOf(a)]={label,effect,line,index}
 if(a.key==='bridge'&&free?.reward==='sail')next[3].reward='sail'
 return next
}
export const memory=(path,a)=>path.slice(0,acts.indexOf(a)+1).filter(Boolean).map(p=>p.label)
export function ending(path){
 if(path[5]?.effect==='light')return '万家灯火 · 今夜，圣城不必再向神殿借光。'
 if(path[5])return '云海守灯人 · 从此，坠落的人会先看见一盏灯。'
 return path[1]?.index===0?'白羽之约 · 飞象沿着灯火追上了迦楼罗。':'归途 · 青年带着莲花灯，飞回了圣城。'
}
export const isName=text=>/^[\p{L}·]{1,12}(?: [\p{L}]{1,12})?$/u.test(text)&&!/[让用把从将救托乘出接抱拉抓召来冲带向]/.test(text)
export function branchTitle(key,text){
 const a=acts.find(x=>x.key===key)
 if(key==='fall'&&isName(text))return a.title+' · '+text+'赴援'
 const motifs=[[/白羽|白翼|飞象/,'白羽引风'],[/石|桥|阶/,'碎石为阶'],[/迦楼罗|金翼|鹰/,'金羽托生'],[/南迪|铃|钟/,'钟声过隙'],[/灯|火|光/,'莲火重燃'],[/风|巾/,'红巾乘风']]
 return (a?.title||'云海')+' · '+(motifs.find(([re])=>re.test(text))?.[1]||'云中回声')
}
