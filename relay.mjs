import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {lookup,submitVideo,materialize} from './engine.mjs'
const cuts=[
 ['forge',null,'Wide heroic profile tracking shot. Vast suspended industrial steel foundry above a sea of molten metal, golden volumetric sunlight cutting through the vaulted roof. A heavy hanging chain with a brass whistle left of frame, luminous oval portal of green forest to the right. The hero sprints along a high catwalk and launches across a spectacular gap. Within 2 seconds he is suspended mid-stride in the CENTER of the frame, full body floating in midair. Dramatic bullet time hold for the last six seconds. The camera smoothly orbits 25 degrees around his body then settles on side profile. His vivid red scarf billows continuously, hair moves, thousands of bright golden embers and streaking sparks spiral slowly around him, steam billows below. End on the hero STILL SUSPENDED IN MID-LEAP high between two walkways facing right, chain and green portal both in frame.'],

 ['leap','forge','Time violently resumes. He clears the gap with a long twisting parkour leap, lands in a shoulder roll, sprints along the collapsing iron walkway with sparks shooting past, vaults the handrail and dives through the luminous green portal on the right. The camera arcs into tight pursuit behind his back. Emerge into a colossal sunlit redwood canyon above a turquoise river. End following close behind him in mid-air, his red scarf and both arms streaming back, treetops below.'],
 ['glide','leap','Dive behind the hero through a sunlit canyon of gigantic forest trees and waterfalls. His outstretched arms trail glistening amber energy ribbons. He banks hard between trunks inches above a rushing turquoise river, skims the water with his hand throwing up a spectacular silver wake, then shoots through a giant round tree opening into brilliant sunset high above an immense fantasy city of bridges and canals. A huge bronze dragon sweeps beneath him. End looking over his shoulder as he falls toward its back, both still visible.'],
 ['soar','glide','The hero dives and plants his boots on the back of a colossal flying bronze dragon above an epic city of red roofs and bridges. He crouches and holds on. The dragon flares its vast wings and banks steeply around an ivory bell tower, dropping through a stone viaduct. Chasing inches behind the rider, rocket vertically into the golden clouds. Finish with an immense wide rear view of the same rider on the dragon soaring toward a solitary white tower above the sea of clouds at sunrise.']
]
const look='Continue seamlessly from the exact supplied first frame. One continuous spectacular eight-second photoreal 3D live-action fantasy movie stunt, strong parallax, visceral speed, sweeping stabilized FPV tracking camera. Keep the SAME adult East Asian male hero, short windblown black hair, rust red scarf, dark teal cropped jacket, black pants and boots, human proportions. Keep his body in frame. Realistic physics and momentum, sharp warm light, huge scale, cinematic motion blur. No cuts, no freeze, no UI, no letters, no title. '
const sha=b=>createHash('sha256').update(b).digest('hex')
const dir='hd/'
async function run([name,prev,desc]){
 const target=dir+name+'.mp4',source=dir+prev+'.mp4',file=dir+name+'.json'
 if(existsSync(target))return true
 if(prev&&!existsSync(source))return false
 const save=j=>{writeFileSync(file+'.tmp',JSON.stringify(j));renameSync(file+'.tmp',file)}
 if(!existsSync(file)&&process.argv[2]==='--hd-relay'){
  const frame=dir+name+'.first.jpg'
  if(prev)execFileSync('ffmpeg',['-loglevel','error','-y','-sseof','-0.45','-i',source,'-update','1','-q:v','2',frame])
  const buf=prev?readFileSync(frame):Buffer.alloc(0)
  if(prev&&buf.length<1000)throw Error('bad frame')
  const j={name,prev,first:sha(buf),source:prev?sha(readFileSync(source)):null,prompt:(prev?look:look.slice(look.indexOf('One continuous')))+desc,status:'submitting',at:Date.now()}
  writeFileSync(file,JSON.stringify(j),{flag:'wx'})
  try{j.id=await submitVideo(j.prompt,undefined,prev?'data:image/jpeg;base64,'+buf.toString('base64'):'',8);j.status='pending'}
  catch(e){j.status='unconfirmed';j.failure=e.message}
  save(j);console.log(name,j.status,j.failure||'')
 }
 if(!existsSync(file))return false
 const j=JSON.parse(readFileSync(file))
 if(!j.id||j.status==='failed'){console.log(name,j.status,j.failure||'');return false}
 for(let n=0;n<165;n++){
  try{
   const r=await lookup(j.id)
   if(r.url){
    const buf=await materialize(r,'video')
    writeFileSync(target+'.part',buf)
    const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name,duration','-of','json',target+'.part'])).streams[0]
    j.probe=probe
    if(probe.width!==1920||probe.height!==1080||!(Math.abs(Number(probe.duration)-8)<0.3)){j.status='wrong_size';save(j);return false}
    renameSync(target+'.part',target)
    j.sha256=sha(buf);j.status='saved';save(j)
    console.log(name,j.status,j.sha256);return true
   }
   j.status=r.failed?'failed':r.status;save(j)
   if(r.failed){console.log(name,'failed');return false}
  }catch(e){console.log(name,'lookup error',e.name)}
  await new Promise(resolve=>setTimeout(resolve,10000))
 }
 return false
}
for(const cut of cuts)if(!await run(cut))break
