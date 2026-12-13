import fs from 'node:fs'
import path from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {pathToFileURL} from 'node:url'
import {catalog,sha,revision} from './lotus-assets.mjs'
import {publishTake,frameJPEG} from './continuity.mjs'

export function hold(bytes){return {state:'waiting',sha256:sha(bytes)}}

// Produce a read-only proof, never a video-generation request. Check the entire
// original at normal speed as well: sparse frames cannot certify every pose.
export async function inspect(file,root){
 const master='dist/media/lotus.mp4'
 if(sha(fs.readFileSync(master))!==catalog.masterSHA256)throw Error('master changed')
 const hash=sha(fs.readFileSync(file))
 fs.mkdirSync(path.dirname(root),{recursive:true})
 fs.mkdirSync(root,{mode:0o700})
 const write=(name,b)=>fs.writeFileSync(path.join(root,name),b,{flag:'wx',mode:0o600})
 const face=await frameJPEG(master,catalog.assets.hero.frame)
 write('hero.jpg',Buffer.from(face.split(',')[1],'base64'))
 const fps=3
 await promisify(execFile)('ffmpeg',['-v','error','-nostdin','-threads','2','-filter_threads','1','-i',file,'-vf','fps='+fps+',scale=512:288,tile=3x4','-q:v','2','-threads','1','-n',path.join(root,'page-%03d.jpg')],{windowsHide:true,timeout:120000})
 const pages=fs.readdirSync(root).filter(n=>/^page-\d+\.jpg$/.test(n)).sort()
 if(!pages.length||hash!==sha(fs.readFileSync(file)))throw Error('missing or changed take')
 const receipt={revision,sha256:hash,fps,pages}
 write('proof.json',JSON.stringify(receipt,null,2))
 write('README.md',['# 造型复核','',catalog.assets.hero.lock,'','![标准](hero.jpg)','',
  '每秒 3 张，从左至右、从上至下。必须另看原片，检查人物转身或从云雾重现时的脸、胡茬、红巾及握灯手。无法判断时不要放行。','',
  ...pages.map((p,i)=>'![从 '+4*i+' 秒开始]('+p+')')].join('\n'))
 return receipt
}
export async function decideTake(data,j,hash,decision,note){
 if(!j||!/^([a-f0-9]{32})$/.test(j.id)||j.status!=='ready'||j.kind!=='video'||j.appearance?.state!=='waiting'||!['approve','reject'].includes(decision)||!note?.trim())throw Error('invalid decision')
 if(j.cut?.assets?.revision!==revision||hash!==j.appearance.sha256||hash!==sha(fs.readFileSync(path.join(data,j.id+'.mp4'))))throw Error('asset or clip changed')
 if(decision==='approve')await publishTake(data,j)
 return {...j,appearance:{...j.appearance,state:decision==='approve'?'approved':'rejected',note:note.trim().slice(0,300),at:Date.now()}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [cmd,id,hash,note]=process.argv.slice(2)
 const root=process.env.FILM_DATA||path.resolve('runtime/jobs')
 const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
 if(cmd==='inspect')console.log(await inspect(id,hash))
 else if(cmd==='list'){
  for(const file of fs.readdirSync(root).filter(n=>/^[a-f0-9]{32}\.json$/.test(n))){
   const j=read(path.join(root,file))
   if(j.appearance?.state==='waiting')console.log(j.id,j.cut.assets.scene,j.appearance.sha256)
  }
 }else if(['approve','reject'].includes(cmd)&&/^[a-f0-9]{32}$/.test(id)){
  const file=path.join(root,id+'.json')
  const lock=file+'.review-lock'
  fs.writeFileSync(lock,String(process.pid),{flag:'wx',mode:0o600})
  try{
   const j=read(file)
   if(j.id!==id)throw Error('job mismatch')
   const updated=await decideTake(root,j,hash,cmd,note)
   fs.writeFileSync(file+'.reviewed',JSON.stringify(updated),{mode:0o600,flush:true})
   fs.renameSync(file+'.reviewed',file)
   console.log(id,updated.appearance.state)
  }finally{fs.rmSync(lock)}
 }else throw Error('inspect <video> <output> | list | approve|reject <id> <sha256> <reason>')
}
