import {submitVideo,lookup,materialize} from './engine.mjs'
import {existsSync,writeFileSync,readFileSync,renameSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const hero='The only person is Lu, a 29-year-old East Asian man with windblown short black hair, a short rust-red scarf, a weathered deep teal pilot jacket, dark trousers and brown leather boots.'
const look='Original photoreal fantasy adventure movie, anamorphic 35 mm film, wide cinematic composition, tactile live action, warm golden practical light against rich teal shadows, delicate atmospheric dust, exquisite depth, crisp focus. One continuous four-second take; calm, graceful movement. No split screen, typography, watermark, subtitles, logos, illustration, CGI look or UI. '
const scenes={
 forge:'An immense abandoned steel foundry at sunset, high iron catwalks, furnace glow below, sunbeams through broken clerestory windows. '+hero+' He is frozen mid-leap over a narrow gap between two platforms at the center of the frame, side profile full body hanging in the air, his rust scarf flutters in the breeze. A thick chain with a brass whistle hangs vertically in the left foreground, a luminous oval doorway with green vines gleams on the right. Slow subtle dolly forward; embers and steam move, the man remains suspended. Hold a majestic sharp wide composition to the last frame.',
 forest:'An ancient forest in the late afternoon. Wide eye-level view across a turquoise creek. A massive round hollow in entwined oak roots at the center reveals a tiny sunlit stone city in the distance. In the left foreground a bright moss-covered rock glitters with golden dew. On the right a gentle living brown bear stands beside the water, turning its head. Warm sun shafts pierce a jade canopy, water ripples, fine luminous dust. Very slow forward drift toward the opening, never pass through. No people.',
 city:'A breathtaking aerial view of a medieval island city with a single tall ivory bell tower and suspended brass bell in the center, red market awnings along a stone bridge on the left, turquoise river below. A graceful winged copper dragon hovers in the sky on the right beside the tower, slowly beating its wings, not attacking. Rolling mountains, amber late afternoon sun, seagulls. Slow cinematic gliding camera, stay wide, keep the entire tower and dragon in frame.',
 face:hero+' Chest-up close portrait at the edge of a vast silent steel foundry, warm soft golden bokeh furnace lights far behind. A thin golden filament winds around his fingers. He touches an earpiece, lifts his eyes straight toward the lens and gently half-smiles with a spark of recognition. Subtle camera push-in, wind through hair and scarf, detailed natural skin, calm, hold the final gaze. Keep his eyes in the upper middle of the frame.',
 answer:'An emotional ending. '+hero+' View from behind as he finally lands lightly with both boots on a sunlit stone bridge. A luminous white paper crane settles on his open palm. He turns slightly towards the viewer, smiles and holds his hand out to invite us along. In the distance an ivory bell tower rings, warm sunlight floods the mist, two parallel lines of gold race along the bridge. Graceful medium-wide tracking shot, no other people.',
 ride:'An epic ending high above a sea of clouds at dawn. '+hero+' Seen from behind riding a huge noble bronze dragon with wide leathery wings. His red scarf flies in the wind as the dragon banks gracefully toward a floating white bell tower breaking through the mist. The camera follows over his shoulder then gently widens to reveal sunrise across golden clouds, real motion, bright atmospheric perspective.'
}
const dir='production/'
mkdirSync(dir,{recursive:true})
const save=(name,data)=>{const f=dir+name+'.json';writeFileSync(f+'.tmp',JSON.stringify(data,null,2));renameSync(f+'.tmp',f)}
async function run(name){
 const file=dir+name+'.json',target=dir+name+'.mp4'
 if(existsSync(target)){console.log(name,'saved');return}
 if(!existsSync(file)&&process.argv.includes('--submit')){
  const prompt=look+scenes[name]
  const rec={name,prompt,status:'submitting',created:new Date().toISOString()}
  writeFileSync(file,JSON.stringify(rec),{flag:'wx'})
  try{rec.id=await submitVideo(prompt);rec.status='pending'}catch(e){rec.status='unconfirmed';rec.failure=e.message}
  save(name,rec)
 }
 if(!existsSync(file))return
 const j=JSON.parse(readFileSync(file))
 if(!j.id||j.status==='failed'){console.log(name,j.status,j.failure);return}
 try{
  const r=await lookup(j.id)
  if(r.url){
   const buf=await materialize(r,'video')
   writeFileSync(target+'.tmp',buf);renameSync(target+'.tmp',target)
   j.status='saved';j.sha256=createHash('sha256').update(buf).digest('hex')
  }else j.status=r.failed?'failed':r.status
  save(name,j);console.log(name,j.status,j.id)
 }catch(e){console.log(name,'query only:',e.message)}
}
const names=Object.keys(scenes)
for(let i=0;i<names.length;i+=2)await Promise.all(names.slice(i,i+2).map(run))
