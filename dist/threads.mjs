import {places,play,clean} from './world.mjs'

// While a crossing plays, state.place already describes the destination.
const origins={forge:'forge',leap:'forge',paper:'forge',forest:'forest',glide:'forest',soar:'city',city:'city',ride:'city',answer:'city'}
export function routeFor(state,src){
 const shot=/^media\/([a-z]+)\.mp4$/.exec(src)?.[1]
 const from=origins[shot]||state.realm?.from||state.place
 const to=from==='forge'?'forest':'city'
 const cue=from==='forge'?'让铜哨的余音穿过钢梁，金线钻进长满青苔的森林。跟拍至回声森林入口。':
  from==='forest'?'苔石把一声哨音分成两声。顺着回声穿出树洞，前方云海中浮出龙城白塔。':
  state.items.includes('铜哨')?'铜哨与白塔的钟轻轻共鸣，运镜停在钟前，等待玩家决定是否敲响。':'从白塔缺失的钟舌移向倒映钢厂吊链的钟面，暗示铜哨仍在钢厂。'
 return {from,to,cue}
}
export function joinStory(state,branch){
 const s=play(state,{key:branch.to})
 s.via=''
 s.memories=[...s.memories,'时间支线：'+clean(branch.label,40)].slice(-10)
 s.line=branch.to==='forest'?'听见了吗？刚才的声音又响了一次。去摸摸那块苔石。':
  s.items.includes('铜哨')?'钟在等你。是让它响一次，还是让回声也跟上？':'钟里少了什么。还记得钢厂的那根吊链吗？'
 const event=s.history.at(-1)
 event.action='支线汇入'+places[s.place].name+' · '+clean(branch.label,26)
 event.line=s.line
 return s
}
