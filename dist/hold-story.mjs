export const voices=['gpt-5.4-mini','gpt-6-luna','gpt-6.1-terra','gpt-6.2-sol']
export const turnLimit=20
export const rescueLength={min:4,max:30}
export function validLength(seconds){
 return Number.isInteger(seconds)&&seconds>=rescueLength.min&&seconds<=rescueLength.max
}
export const hold={
 videoModel:'seedance-2.5',
 src:'media/cloudhold.mp4',time:849/24,duration:1113/24,
 points:{hand:[1453,703],lamp:[668,459],eyes:[1091,298]},
 takes:{hand:'media/touch1.mp4',lamp:'media/touch2.mp4',eyes:'media/touch3.mp4'},
 fall:954/24,join:966/24
}
export function checkpoint(time,touched){
 if(!touched&&time>=hold.time)return 'held'
 if(time>=hold.fall)return 'rescue'
 return null
}
export function eyeOpen(time){
 const u=Math.min(1,Math.max(0,(40.64-time)/.41+1,(time-41.32)/.46))
 return u*u*(3-2*u)
}
export const chapters=[
 {key:'theft',title:'神殿盗灯',start:0,cue:'青年携莲花灯穿过神殿，冲出人群。'},
 {key:'chase',title:'飞象追风',start:14,cue:'青年沿桥疾奔，白象紧随其后。'},
 {key:'storm',title:'南迪踏云',start:19,cue:'南迪从云中踏出，神明抬手指向长桥。'},
 {key:'bridge',title:'断桥凝时',start:27.5,cue:'桥面崩裂，青年跃出断桥，碎石与他一同悬停。'},
 {key:'fall',title:'云海失重',start:hold.time,cue:'青年一手握莲花灯，一手伸向你，脚下是云海。'},
 {key:'rescue',title:'金翼归城',start:41.75,cue:'金翼接住青年，莲花灯还亮着。'}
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
