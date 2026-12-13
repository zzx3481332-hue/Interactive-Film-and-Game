export const holdAt=11.25
export const chapters=[['theft','神殿盗灯'],['chase','飞象追捕'],['storm','南迪降临'],['bridge','断桥凝时'],['fall','坠入云海'],['rescue','金焰迦楼罗']]
export function cueAt(t){
 if(t<3.5)return {from:'theft',to:'chase',cue:'最后让号角声惊动飞象，跟着青年的红巾冲入圣城人群。'}
 if(t<6.25)return {from:'chase',to:'storm',cue:'掠过飞象的白翼，推向云端降临的湿婆与南迪，石桥震动。'}
 if(t<8.5)return {from:'storm',to:'bridge',cue:'白牛南迪踏云而来，石桥裂开，莲花灯与青年一同悬在断桥外。'}
 return {from:'bridge',to:'fall',cue:'救援短暂奏效，随后云雾卷回断桥，定格在青年抱灯将坠未坠的原姿势。不得提前出现迦楼罗。'}
}
export const chapter=t=>t<11.5?cueAt(t).from:t<14?'fall':'rescue'
export function trial(text){
 if(/飞象|翅|风|羽/.test(text))return {effect:'wing',line:'白翼兜住了下坠的风。青年踩住一根羽毛，灯火没有灭。'}
 if(/桥|石|路|藤/.test(text))return {effect:'stone',line:'碎石在脚下排成一道窄阶。青年刚踏出一步，石阶又散入云里。'}
 if(/灯|火|光|莲/.test(text))return {effect:'light',line:'火光沿莲瓣绽开，托起他的手腕。云下有一道更亮的金光回应。'}
 return {effect:'wind',line:'红巾被上升的气流拉直。他借力翻身，将灯紧紧护在胸前。'}
}
export const stamps={theft:1.8,chase:4.65,storm:7.25,bridge:holdAt,fall:12.45,rescue:16}
export function titleFor(from,prompt){
 const start={theft:'盗灯',chase:'追风',storm:'天裂',bridge:'断桥',fall:'云落',rescue:'金焰'}[from]||'云海'
 const name={wing:'白翼回旋',stone:'浮石为阶',light:'莲火托生',wind:'红巾借风'}[trial(prompt).effect]
 return start+' · '+name
}
