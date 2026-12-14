export const voices=['gpt-5.4-mini','gpt-6-luna','gpt-6.1-terra','gpt-6.2-sol']
export const turnLimit=20
export const rescueLength={min:4,max:30}
export function validLength(seconds){
 return Number.isInteger(seconds)&&seconds>=rescueLength.min&&seconds<=rescueLength.max
}
export const hold={
 videoModel:'seedance-2.5',
 src:'media/cloudhold.mp4',time:2418/24,duration:2680/24,
 points:{hand:[1164,300],lamp:[560,655],eyes:[930,296]},
 takes:{hand:'media/touch1.mp4',lamp:'media/touch2.mp4',eyes:'media/touch3.mp4'},
 fall:2472/24,join:2489/24
}
// Source edit: 24 fps, [first voiced frame, first quiet frame). The eye
// take has no dialogue. Never drive captions from elapsed wall time.
const dialogue={
 hand:[[72,89,'你在挠痒痒吗？'],[140,145,'嘿！'],[159,171,'别躲呀！'],[196,217,'原来你也怕痒啊！']],
 lamp:[[18,24,'看！'],[74,134,'这就是我拼了性命要抢夺的这个油灯。'],[162,171,'它……'],[185,215,'永远都不会熄灭。']]
}
export function dialogueAt(name,seconds){
 const frame=Math.floor(seconds*24+.0001)
 return dialogue[name]?.find(([start,end])=>frame>=start&&frame<end)?.[2]??''
}
export function checkpoint(time,touched){
 if(!touched&&time>=hold.time)return 'held'
 if(time>=hold.fall)return 'rescue'
 return null
}
// Existing private reels include both old still-frame loops and cloud exits.
export function rescueClip(job){
 return job?.film==='hold'&&job.frame?.src===hold.src&&!!job.run&&(
  (job.frame.time===hold.fall&&job.joinTime===hold.join)||
  (job.frame.time===39.75&&job.joinTime===40.25))
}
const currentCut=j=>rescueClip(j)&&j.kind==='video'&&j.frame.time===hold.fall
export function precedingRescue(rows){
 const shots=rows.filter(currentCut).sort((a,b)=>b.at-a.at)
 const last=shots.find(j=>j.status!=='failed')
 if(!last)return
 if(last.status!=='ready'||!last.id||last.asset!=='art/'+last.id+'.mp4')throw Error('busy')
 return last
}
// A later take is a prequel. Older stand-alone rescues have a full fall
// and landing each; keep only the action at unmatched inner edges.
export function rescueSequence(rows){
 const ordered=rows.slice().sort((a,b)=>a.frame.time-b.frame.time||
  (currentCut(a)&&currentCut(b)?b.at-a.at:a.at-b.at))
 return ordered.map((job,i)=>{
  const next=ordered[i+1],prev=ordered[i-1]
  const shot={...job}
  if(!currentCut(job)||!validLength(job.duration))return shot
  // Old four-second takes: carpet starts catching at 33; trunk releases at 62.
  if(currentCut(prev)&&prev.before!==job.id)shot.inFrame=Math.round(job.duration*33/4)
  if(currentCut(next)&&job.before!==next.id)shot.outFrame=Math.round(job.duration*62/4)
  return shot
 })
}
export function rescueFrom(job,rows){
 if(!currentCut(job))return [job]
 const rest=rows.filter(j=>currentCut(j)&&j.status==='ready'&&j.asset&&j.id!==job.id&&j.at<=job.at)
 return rescueSequence([job,...rest])
}
export const chapters=[
 {key:'theft',title:'神殿盗灯',start:0,cue:'青年携莲花灯穿过神殿，冲出人群。'},
 {key:'chase',title:'飞象追风',start:20.875,cue:'青年沿桥疾奔，白象紧随其后。'},
 {key:'storm',title:'南迪踏云',start:82,cue:'南迪从云中踏出，神明抬手指向长桥。'},
 {key:'bridge',title:'断桥凝时',start:91,cue:'桥面崩裂，青年跃出断桥，碎石与他一同悬停。'},
 {key:'fall',title:'云海失重',start:hold.time,cue:'青年一手握莲花灯，一手伸向你，脚下是云海。'},
 {key:'rescue',title:'金翼归城',start:hold.join,cue:'青年睁开双眼，骑在大鹏背上，右手的金色莲灯还亮着。'}
]
export function chapterAt(t){
 if(Number.isFinite(t)&&t>=0&&t<hold.duration)return chapters.findLast(a=>a.start<=t)
}
// Conserve the annotated region even on a tall screen. The stage (including
// all callouts) is the same physical rectangle as the video, never the HUD.
export function stageSize(w,h){
 const width=Math.min(Math.max(w,h*16/9),w*1.32,h*2.35)
 return {width,height:width*9/16}
}
