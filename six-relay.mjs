import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'
import {submitVideo,lookup,materialize} from './engine.mjs'

const identity='Continue exactly from the supplied image with the very same actors, movement direction, costume and daylight. A single unbroken eight second physically convincing live-action fantasy epic tracking shot, spectacular parallax and realistic human performance. Adult Indian man with black curls, dark stubble, worn olive vest, rolled beige linen sleeves, dark rolled trousers, red scarf, barefoot. Keep his ONE small golden lotus oil lamp with a lit flame in his RIGHT hand. Floating Indian temples, high stone causeway over a sea of clouds, waterfalls. Warm sun against blue atmospheric shadows. No titles, UI, lettering, cuts, montage or freeze. '
export const shots={
 chase:'The great white elephant in gold regalia with giant ivory feather wings banks overhead as the man sprints. Camera races forward with him and sweeps sideways round to a close three-quarter front tracking angle on his alarmed face and the glowing lamp. He ducks a sweeping wing, a single white feather spins past his outstretched left hand. Swing wide to reveal an imposing white sacred bull with golden garland standing on a storm cloud ahead above the long stone bridge. End with hero running on the bridge, bull visible ahead.',
 storm:'Nandi, a huge white sacred bull wearing ornate gold bells, descends from the storm cloud ahead onto the bridge. Ground-level wide tracking camera keeps the running hero visible as he looks up and veers. The great hoof lands hard, a shockwave of dust races down the stone and a widening fissure splits the road. Camera sweeps around to the running man in side profile and tracks him sprinting at the broken edge, still on the last stone, about to jump. Show enormous scale. No impact with people.',
 bridge:'Track sideways as the hero plants his bare foot on the last slab and makes a powerful running jump off the collapsing bridge. Ramp to gorgeous bullet time, camera orbits slowly toward his tense face. Keep him entirely airborne, red scarf and curly hair streaming, hand clutching the burning lamp, dust and individual chunks of sandstone turning in midair, broken bridge behind. Pull wide to see the full human figure still suspended in a dynamic reaching pose with only luminous cloud abyss below at end. No landing.',
 fall:'Gravity returns. Camera dives with him, he slowly rolls from his airborne pose, still clutching the lamp, body drops feet first through ragged clouds as the fractured bridge recedes upward. Reveal a gigantic gold-feathered mythical eagle soaring UP from deep beneath him, sunlight catches its feathers. He turns and reaches with his free hand. End in wide side view one metre ABOVE the broad golden back of the rising eagle, not yet seated. Keep sharp, textured cloud layers and open sky.',
 rescue:'The enormous golden eagle lifts the falling young man safely onto its broad back. Camera swoops alongside as he settles behind its neck, hair whipping and his small burning lotus lamp held safely. The giant eagle beats its wings, banks up from shadow into warm sun above a vast golden city in the clouds. Glide in close as the relieved man raises the lamp and a ripple of golden light spreads across the temple domes. Pull back into a breathtaking wide final panorama of the eagle carrying him toward the sunlit city, still gently moving. No credits.'
}
const sha=b=>createHash('sha256').update(b).digest('hex')
export function claim(path,j){fs.writeFileSync(path,JSON.stringify(j),{flag:'wx',mode:0o600,flush:true})}
export function validate(s,delta){
 if(s.width!==1920||s.height!==1080||s.avg_frame_rate!=='24/1'||![192,193].includes(+s.nb_frames)||!(Math.abs(+s.duration-8)<.08)||!(delta>=0&&delta<20))throw Error('hold for manual review')
}
const run=(tool,args)=>execFileSync(tool,['-v','error',...args],{maxBuffer:5000000,timeout:30000})
const frame=(file,end,jpg=false)=>run('ffmpeg',['-threads','2',...end?['-sseof','-0.3']:[],'-i',file,...end?['-vf',jpg?'reverse':'reverse,scale=160:90']:['-vf','scale=160:90'],'-frames:v','1',...jpg?['-q:v','1','-c:v','mjpeg','-f','image2pipe']:['-pix_fmt','rgb24','-f','rawvideo'],'-'])
const save=(f,j)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(j),{mode:0o600,flush:true});fs.renameSync(f+'.tmp',f)}

async function relay(){
 if(!process.env.VIDEO_KEY)throw Error('not configured')
 let source='opening-action.mp4',digest='9f8cec64280864b0128fa5be9950e5ab4a3b4e708c7eb880d4a1e3c732070f17'
 for(const [name,action] of Object.entries(shots)){
  const out='six-'+name+'.mp4',file='six-'+name+'.json'
  if(sha(fs.readFileSync(source))!==digest)throw Error('source changed')
  if(!fs.existsSync(file)){
   const jpg=frame(source,true,true)
   if(jpg.length<10000||jpg[0]!==255)throw Error('reference frame')
   const j={source,digest,first:sha(jpg),prompt:identity+action,status:'submitting',at:Date.now()}
   claim(file,j)
   try{j.id=await submitVideo(j.prompt,undefined,'data:image/jpeg;base64,'+jpg.toString('base64'),8);j.status='pending'}
   catch{j.status='uncertain'}
   save(file,j)
  }
  const j=JSON.parse(fs.readFileSync(file))
  if(!j.id||j.digest!==digest||['failed','review'].includes(j.status))throw Error('stopped '+name)
  for(let i=0;j.status!=='saved'&&i<180;i++){
   let r
   try{r=await lookup(j.id)}catch{await wait(12000);continue}
   if(r.failed){j.status='failed';save(file,j);break}
   if(!r.url){await wait(10000);continue}
   const buf=await materialize(r,'video')
   fs.writeFileSync(out+'.part',buf,{mode:0o600})
   const s=JSON.parse(run('ffprobe',['-select_streams','v:0','-show_entries','stream=width,height,avg_frame_rate,nb_frames,duration','-of','json',out+'.part'])).streams[0]
   const a=frame(source,true),b=frame(out+'.part',false)
   if(a.length!==43200||a.length!==b.length)throw Error('decode')
   j.delta=a.reduce((v,n,k)=>v+Math.abs(n-b[k]),0)/a.length
   j.probe=s;j.sha=sha(buf);j.status='review';save(file,j)
   validate(s,j.delta)
   fs.renameSync(out+'.part',out)
   j.status='saved';save(file,j)
  }
  if(j.status!=='saved'||sha(fs.readFileSync(out))!==j.sha)throw Error('not ready '+name)
  console.log(name,j.status,j.delta)
  source=out;digest=j.sha
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href&&process.argv[2]==='--five-confirmed')await relay()
