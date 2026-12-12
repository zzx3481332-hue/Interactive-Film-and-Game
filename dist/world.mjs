export const places={
 forge:{name:'悬空钢厂',no:'01',base:'forge',points:[['chain','检查吊链',19,35],['talk','联络陆川',48,53],['forest','穿入林隙',83,44]]},
 forest:{name:'回声森林',no:'02',base:'forest',points:[['stone','触摸苔石',15,71],['city','穿过树洞',51,46],['bear','靠近黑熊',89,62]]},
 city:{name:'白塔龙城',no:'03',base:'city',points:[['market','打听消息',24,58],['bell','敲响塔钟',54,26],['dragon','呼唤巨龙',77,32]]}
}
export const start=()=>({place:'forge',realm:null,via:'',turn:0,items:[],props:[],memories:[],history:[],weather:'clear',flow:'normal',ending:'',shot:'forge',source:'film',line:'我在半空停了十七年。你看得见那根吊链吗？',speaker:'陆川',bond:0,echo:'',seen:['forge']})
export const clean=(v,n=90)=>typeof v==='string'?v.replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,n):''
export function context(s){
 return JSON.stringify({地点:s.realm?"玩家创造的镜头："+s.realm.label:places[s.place]?.name,天气:s.weather,粒子方向:s.flow,动作中:s.motion||'',回合:s.turn,携带:s.items,自创物品:s.props,长期记忆:s.memories,近期行动:s.history.slice(-5),已到过:s.seen,信任:s.bond,当前:s.line})
}
export const intents=['forge','forest','city','act','talk','chain','stone','bell','dragon','ride','bear','market','leap','rail']
function rules(text){
 const m=[['forge',/回厂|钢厂|工厂/],['forest',/森林|树林|林隙/],['city',/龙城|古城|穿过树洞/],['ride',/骑.*龙|乘龙|龙背/],['dragon',/巨龙|飞龙/],['bell',/敲.*钟|鸣钟|吹.*哨/],['chain',/吊链|锁链|铜哨|铁链/],['stone',/苔|石头/],['bear',/黑熊|棕熊/],['market',/市集|集市/],['rail',/铁轨|俯视|往下看/],['leap',/跳|跃|跑/],['talk',/陆川|你好|你是谁|记得|说话/]]
 return m.find(([,r])=>r.test(text))?.[0]||'act'
}
export function play(prev,{key,text='',ai=null,realm=null}){
 if(prev.ending)return prev
 const s=structuredClone(prev), room=places[s.place]
 s.via=''
 if(realm){
  if(!/^art\/[a-f0-9]{32}\.(mp4|png|jpg|webp)$/.test(realm.asset)||!['video','image'].includes(realm.kind))return prev
  const label=clean(realm.label,120)||'镜中世界'
  s.realm={label,asset:realm.asset,kind:realm.kind}
  s.turn++;s.line='这里的时间只听你的。你想从哪里开始？';s.echo=label;s.source='film'
  s.history=[...s.history,{action:'进入镜中世界 · '+label.slice(0,30),line:s.line,place:s.place,turn:s.turn,source:s.source}].slice(-24)
  return s
 }
 const act=clean(text,260)||room.points.find(p=>p[0]===key)?.[1]||(places[key]?'前往'+places[key].name:key==='flight'?'飞越三界':key==='ride'?'骑上巨龙':'观察四周')
 const aiOn=!key&&ai&&clean(ai.line)
 let intent=key||(aiOn&&intents.includes(ai.intent)?ai.intent:rules(act))
 if(!intents.includes(intent))intent='act'
 let shot=room.base,line='',end='',speaker='陆川'
 const has=item=>s.items.includes(item)
 const add=item=>{if(!has(item))s.items.push(item)}
 const hasDragon=has('龙的信任')
 if(!s.realm&&s.place==='forge'&&(key==='flight'||ai?.stunt==='flight'||/一镜到底|飞越三界|穿越三界|连续飞跃/.test(act))){
  intent='city';s.via='flight'
 }
 if(s.realm&&!places[intent])intent='act'
 if(places[intent]){
  s.realm=null
  if(prev.place==='forge'&&intent==='forest')s.via='leap'
  if(prev.place==='forest'&&intent==='city')s.via='glide'
  const visited=s.seen.includes(intent)
  s.place=intent
  if(!visited)s.seen.push(intent)
  shot=places[intent].base
  line={forge:'你回来了。铁轨下的哨声还在。',forest:'那块长满苔藓的石头，会把声音还给你。',city:'看，钟楼！它只认钢厂的铜哨。你听见另一声了吗？'}[intent]
  if(visited&&s.props.length)line='我还带着你的'+s.props.at(-1)+'。'+line
 }else if(intent==='chain'&&s.place==='forge'){
  line=has('铜哨')?'链上只剩一根空绳。铜哨已经在你手里了。':'吊链下拴着我的铜哨。去森林找回声苔，它能让哨音一分为二。';add('铜哨')
 }else if(intent==='stone'&&s.place==='forest'){
  line=has('回声苔')?'苔石又重复了你的呼吸。树洞通往龙城。':'你指尖的苔藓竟然在学我的声音。带上它，去树洞那头的钟楼。';add('回声苔')
 }else if(intent==='bell'&&s.place==='city'){
  shot='city'
  if(!has('铜哨'))line='钟里没有钟舌。回钢厂，找那根吊链上的铜哨。'
  else if(has('回声苔')){end='双重奏';line='两声哨音一前一后落下。我终于踩到了地面。这一次，桥上有两个人的脚步声。';shot='answer'}
  else{end='孤鸣';line='哨音只响了一次。你回到了钢厂，我却留在钟里。每个整点，你都会听见我。';shot='face'}
 }else if(intent==='dragon'&&s.place==='city'){
  line='它低下了头。你可以骑上它，去钟声够不到的地方。';add('龙的信任')
 }else if(intent==='ride'&&s.place==='city'&&hasDragon){
  end='云上来客';shot='ride';s.via='soar';line='龙托起整座白塔。十七年里，我们第一次看见了明天的日出。'
 }else if(intent==='bear'&&s.place==='forest'){
  line='它没追你。它在替你赶走身后那个，一直模仿你脚步的东西。';add('熊的庇护')
 }else if(intent==='market'&&s.place==='city'){
  shot='city';line='卖花人说，钟响一声带走一个人。要是有两声呢？'
 }else if(intent==='rail'&&s.place==='forge'){
  line='下面那列火车每十七秒经过一次。第三节车厢里坐着另一个我。'
 }else if(intent==='leap'){
  s.via={forge:'leap',forest:'glide',city:'soar'}[s.place];line='你刚刚让时间往前走了一秒。再试试别的办法。'
 }else if(intent==='talk'||intent==='act'){
  if(aiOn&&['glide','leap','soar'].includes(ai.stunt))s.via=ai.stunt
  line=intent==='talk'?'我叫陆川。三座世界共用一口钟，只有铜哨能敲响它。':'时间只松动了一点。试着接近发光的地方，或告诉我你想去哪里。'
  if(aiOn){
   line=clean(ai.line,115)
   if(['clear','rain','night','snow','dawn'].includes(ai.weather))s.weather=ai.weather
   const prop=clean(ai.prop,14)
   if(prop&&!s.props.includes(prop)&&!['无','没有','null','铜哨','回声苔','龙的信任'].includes(prop))s.props=[...s.props,prop].slice(-10)
   if(Number(ai.trust)===1||Number(ai.trust)===-1)s.bond=Math.min(5,Math.max(-3,s.bond+Number(ai.trust)))
   if(ai.camera==='portrait'&&/看.*陆川|看.*你|特写/.test(act))shot='face'
  }
 }else line='这里看不见它。轻触画面后点地名，换个地方找找。'
 if(aiOn&&['reverse','storm','normal'].includes(ai.flow))s.flow=ai.flow
 if(/(火星|气流|粒子|火花|尘埃).*(倒|反|逆)/.test(act))s.flow='reverse'
 if(/(恢复|正常).*(火星|气流|粒子|火花)|顺流/.test(act))s.flow='normal'
 if(aiOn&&clean(ai.memory))s.memories=[...s.memories,clean(ai.memory,44)].slice(-10)
 if(!key&&!aiOn){if(/下雨|大雨/.test(act))s.weather='rain';else if(/下雪/.test(act))s.weather='snow';else if(/夜幕|黑夜/.test(act))s.weather='night';else if(/放晴|天晴/.test(act))s.weather='clear'}
 if(aiOn&&places[intent]&&clean(ai.line))line=clean(ai.line,110)
 if(intent==='talk'&&!aiOn&&s.memories.length)line='我记得，'+s.memories.at(-1)+'。我们下一步怎么办？'
 s.turn++;s.line=line;s.shot=shot;s.ending=end;s.speaker=speaker;s.source=key?'film':aiOn?'ai':'rules'
 s.echo=clean(ai?.visual,390)
 s.history=[...s.history,{action:act,line,place:s.place,source:s.source,turn:s.turn}].slice(-24)
 return s
}
export function sequence(s,opening=false){
 if(s.via==='flight')return ['leap','glide','soar','city']
 if(opening)return ['forge','leap','glide','soar']
 return [s.via,s.shot].filter(Boolean)
}
