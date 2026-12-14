import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {cueAt,holdAt,titleFor} from './dist/cloud-story.mjs'
import {at,route as lotusRoute,branchTitle,rescueWindow} from './dist/six-story.mjs'
import {routeFor} from './dist/threads.mjs'
import {director,videoDirection,cloudDirector,cloudPrompt} from './engine.mjs'
import {start,places,clean} from './dist/world.mjs'
import {begin,data,initJobs,readJob,visible,archive,branches,claimTurn,desktopPass} from './jobs.mjs'
import {continuation} from './continuity.mjs'
import {bindAssets} from './lotus-assets.mjs'
import {hold,chapterAt,voices,rescueLength,validLength,precedingRescue} from './dist/hold-story.mjs'
const hash=x=>createHash('sha256').update(x).digest()
const types={zip:'application/zip',html:'text/html; charset=utf-8',mjs:'text/javascript; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',webm:'video/webm',mp4:'video/mp4',mp3:'audio/mpeg',png:'image/png',webp:'image/webp',jpg:'image/jpeg',woff2:'font/woff2'}
function sendFile(req,res,f){
 if(!fs.existsSync(f))return res.writeHead(404).end()
 const size=fs.statSync(f).size
 const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 const start=m?Number(m[1]):0,end=m&&m[2]?Math.min(Number(m[2]),size-1):size-1
 if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
 const slice={'Content-Type':types[f.split('.').pop()]||'application/octet-stream','Accept-Ranges':'bytes','Content-Length':end-start+1}
 if(m)slice['Content-Range']='bytes '+start+'-'+end+'/'+size
 if(f.endsWith('mp4'))slice['Cache-Control']='private,max-age=7200'
 res.writeHead(m?206:200,slice)
 if(req.method==='HEAD')return res.end()
 const stream=fs.createReadStream(f,{start,end})
 res.once('close',()=>stream.destroy())
 stream.on('error',()=>res.destroy()).pipe(res)
}
function stateOf(s){
 if(s?.film==='lotus'||s?.film==='hold'){
  if(s.film==='hold'&&s.model!==undefined&&!voices.includes(s.model))return
  const a=s.film==='hold'?chapterAt(s.time):at(s.time)
  if(!a)return
  const memories=Array.isArray(s.memories)?s.memories.slice(-8).map(m=>clean(m,100)):[]
  return {film:s.film,model:s.film==='hold'?s.model:undefined,time:s.time,act:a.title,cue:a.cue,memories,target:clean(s.target,32)}
 }
 if(s?.film==='sanctuary')return {film:s.film,target:clean(s.target,32)}
 if(!s||!Object.hasOwn(places,s.place)||!Array.isArray(s.history)||!Array.isArray(s.memories))return
 const out=start()
 for(const k of ['items','props','memories','seen'])out[k]=Array.isArray(s[k])?s[k].slice(-10).map(x=>clean(x,48)):[]
 if(clean(s.realm?.label,120))out.realm={label:clean(s.realm.label,120),from:Object.hasOwn(places,s.realm.from)?s.realm.from:s.place}
 out.flow=clean(s.flow,12);out.motion=clean(s.motion,44)
 out.place=s.place;out.line=clean(s.line,115);out.weather=clean(s.weather,12);out.turn=Number(s.turn)||0;out.bond=Number(s.bond)||0
 out.history=s.history.slice(-5).map(x=>({action:clean(x?.action,240),line:clean(x?.line,115)}))
 return out
}
// Public release of the current film only. Other projects use the same gate.
const holdFiles=new Set(['hold.mjs','hold-effects.mjs','hold-story.mjs','hold.css','world.mjs','fx.mjs','rail.mjs','lucide.min.js',
 'media/city-logo.png','media/city-icon.png','media/city-v2.jpg','media/city-v2.mp4','media/title-theme.mp3','media/reel.svg',
 'media/press.webm','media/tap.webm','media/drag.webm',hold.src,...Object.values(hold.takes)])
export function createService({access=process.env.ACCESS,secure=!!access,publicHold=process.env.FILM_PUBLIC_HOLD==='1'}={}){
 const token=hash('film:'+access).toString('hex'),counts=new Map()
 // Give a guest playback URLs only for their own reel, not general access to art/.
 // Reopening the shelf after a restart issues fresh URLs.
 const playbackKey=randomBytes(32)
 const signature=asset=>createHmac('sha256',playbackKey).update(asset).digest('hex')
 function playable(job){
  if(job.status!=='ready'||job.asset!=='art/'+job.id+'.mp4')return job
  return {...job,asset:job.asset+'?play='+signature(job.asset)}
 }
 let inFlight=0
 function allow(kind,n,ms){
  let c=counts.get(kind)
  if(!c||c.until<Date.now())counts.set(kind,c={count:0,until:Date.now()+ms})
  return ++c.count<=n
 }
 return http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','private,no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; form-action 'self'")
  const json=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))}
  try{
   const url=new URL(req.url,'http://127.0.0.1'),p=url.pathname.slice(1)
   const ok=!access||(req.headers.cookie||'').split(/;\s*/).includes('boundary_session='+token)
   if(req.method==='POST'){
    if((req.headers.origin&&req.headers.origin!==(secure?'https://':'http://')+req.headers.host)||!req.headers['content-type']?.startsWith('application/json'))return json(403,{})
    let raw=''
    req.setEncoding('utf8')
    for await(const c of req){raw+=c;if(raw.length>18000)return json(413,{})}
    let body
    try {body=JSON.parse(raw)}catch{return json(400,{})}
    if(!body||typeof body!=='object')return json(400,{})
    if(p==='api/login'){
     if(!allow('gate',30,60000))return json(429,{})
     if(!access||typeof body.code!=='string'||!timingSafeEqual(hash(access),hash(body.code)))return json(403,{})
     res.setHeader('Set-Cookie','boundary_session='+token+'; HttpOnly; SameSite=Strict; Path='+(secure?'/boundary/; Secure':'/')+'; Max-Age=1209600')
     return json(200,{ok:true})
    }
    const pass=desktopPass(req.headers.authorization)
    const guest=publicHold&&!ok&&req.headers.authorization===undefined
    if(!pass&&(req.headers.authorization!==undefined||!ok&&!guest))return json(401,{})
    let reel=typeof body.reel==='string'&&/^[a-f0-9]{32}$/.test(body.reel)?body.reel:null
    const oldReel=reel&&pass?.legacyScope?.(reel)
    if(pass&&reel)reel=pass.scope(reel)
    const history=()=>oldReel?[...branches(reel),...branches(oldReel)].sort((a,b)=>b.at-a.at):branches(reel)
    if(p==='api/branches'){
     if(!reel)return json(400,{})
     const list=history()
     return json(200,{branches:guest?list.filter(j=>j.film==='hold').map(playable):list,balance:pass?.balance})
    }
    let s=stateOf(body.state)
    if((pass||guest)&&s?.film!=='hold')return json(403,{})
    if(!s)return json(400,{})
    if(p==='api/story'){
     let text=clean(body.text,260)
     if(!text)return json(400,{})
     const narrated=s.film==='hold'
     if(narrated&&(!reel||typeof body.run!=='string'||!/^[a-f0-9]{32}$/.test(body.run)))return json(400,{})
     if(!process.env.STORY_KEY)return json(503,{error:'offline'})
     if(inFlight>2||(!pass?.device&&(!allow('chat',15,60000)||!allow('day',250,86400000))))return json(429,{})
     if(pass?.balance.story===0)return json(429,{error:'dialogue_limit',remaining:0})
     let remaining=narrated&&!pass?.device?claimTurn(reel,body.run):undefined
     if(remaining===-1)return json(429,{error:'dialogue_limit',remaining:0})
     if(pass)remaining=Math.min(remaining??Infinity,pass.debit('story'))
     inFlight++
     try{return json(200,{...await (s.film?cloudDirector:director)(s,text),remaining})}finally{inFlight--}
    }
    if(p==='api/render'){
     const {kind}=body
     // A previous desktop release can submit only its original pair. Translate
     // the media cue for the worker; keep that player's receipt on its clock.
     const legacy=!!pass&&s.film==='hold'&&s.time===39.75
     if(s.film==='hold'){
      if(body.duration!==undefined&&!validLength(body.duration))return json(400,{})
      if(!reel||kind!=='video'||(!legacy&&s.time!==hold.fall)||body.frame?.src!==hold.src||body.frame.time!==s.time||
       body.continueFrom!==undefined||typeof body.run!=='string'||!/^[a-f0-9]{32}$/.test(body.run))return json(400,{})
      const existing=history().find(j=>j.film==='hold'&&j.run===body.run)
      if(existing)return json(202,guest?playable(existing):existing)
     }else if(body.frame?.src===hold.src)return json(400,{})
     if(body.rescue!==undefined&&(body.rescue!==true||kind!=='video'||s.film!=='lotus'||s.time!==rescueWindow.start))return json(400,{})
     if(!['image','video'].includes(kind)||body.confirm!==true||!clean(body.prompt,500))return json(400,{})
     if(!process.env[kind==='image'?'STORY_KEY':'VIDEO_KEY'])return json(503,{})
     if(kind==='video'){
      if(body.reel!==undefined&&!reel)return json(400,{})
      const six=s.film==='lotus'
      if(six?(!reel||body.frame?.src!=='media/lotus.mp4'||body.frame.time!==s.time):body.frame?.src==='media/lotus.mp4')return json(400,{})
      if(s.film==='sanctuary'&&(!body.frame||body.frame.src!=='media/sanctuary.mp4'||!Number.isFinite(body.frame.time)||body.frame.time<0||body.frame.time>holdAt+.05))return json(400,{})
      const route=s.film==='hold'?{film:'hold',from:'fall',to:'rescue',joinTime:legacy?40.25:hold.join,run:body.run,cue:'大鹏由右向左飞行，载着手持金色莲灯的男主背对镜头。'}:
       six?{film:'lotus',...lotusRoute(s.time,body.rescue)}:s.film?cueAt(body.frame.time):routeFor(s,body.frame?.src),label=clean(body.prompt,500)
      let cut
      if(s.film==='hold'){
       route.duration=body.duration??rescueLength.min
       cut={duration:route.duration,model:hold.videoModel,ticket:hash(reel+':'+body.run).toString('hex')}
       if(pass?.device)cut.device=true
       // Never accept an asset path or predecessor ID from the player.
       const previous=!legacy&&precedingRescue(history())
       if(previous){
        route.before=previous.id
        route.cue='向上抛起后落向云层，接下一镜的首帧。'
        cut.following={asset:previous.asset}
       }
      }
      if(six){
       const time=Math.min(47.875,8*(1+Math.floor(s.time/8)))
       if(s.time>=time)return json(400,{})
       let parent
       if(body.continueFrom!==undefined){
        if(!/^[a-f0-9]{32}$/.test(body.continueFrom))return json(400,{})
        try{parent=continuation(branches(reel),body.continueFrom,route.from)}
        catch{return json(400,{})}
       }
       cut={start:s.time,time,parent,assets:bindAssets(route.from,label),manual:process.env.LOTUS_REVIEW==='manual'}
      }
      const prompt=(s.film?cloudPrompt:videoDirection)(label,{...route,parent:cut?.parent})
      const job=legacy?begin(kind,prompt,{src:hold.src,time:hold.fall},hold.join,cut,pass):
       begin(kind,prompt,body.frame,cut?.time??route.joinTime,cut,pass)
      const entry={...job,...route,film:s.film||'boundary',label,turn:s.turn,at:Date.now(),frame:body.frame?{src:body.frame.src,time:body.frame.time}:null}
      if(s.film)entry.title=(six||s.film==='hold'?branchTitle:titleFor)(route.from,label)
      if(reel)archive(reel,entry)
      return json(202,guest?playable(entry):entry)
     }
     const prompt='Widescreen live-action magical realism, cinematic lighting, no UI, lettering or watermark. '+clean(body.prompt,500)
     return json(202,begin(kind,prompt,null))
    }
    return json(404,{})
   }
   if(!['HEAD','GET'].includes(req.method))return json(405,{})
   const mode=url.searchParams.get('film')
   if(publicHold&&!p&&(!mode||mode==='hold'))return sendFile(req,res,'dist/hold.html')
   // Only the current public film's allowlisted media may leave the Node data path.
   // Keep the original URL for old range requests, private renders and offline players.
   if(publicHold&&holdFiles.has(p)&&p.startsWith('media/')&&req.headers['x-lotus-accel']==='1'){
    const web=p===hold.src&&['1215-web1','1215-mix1'].includes(url.searchParams.get('v'))&&fs.existsSync('dist/media/cloudhold-web.mp4')
    const name=web?'cloudhold-web.mp4':p.slice('media/'.length)
    res.removeHeader('Cache-Control')
    res.setHeader('X-Accel-Redirect','/boundary/six/_media/'+name)
    return res.end()
   }
   if((p==='download'||p==='download/mac')&&(access||publicHold)){
    if(!ok&&!publicHold)return sendFile(req,res,'dist/gate.html')
    const packageName=p==='download/mac'?'CloudSanctuary-Mac.zip':'CloudSanctuary-Setup.exe'
    res.setHeader('Content-Disposition','attachment; filename="'+packageName+'"')
    return sendFile(req,res,path.join(data,packageName))
   }
   if(!ok){
    if(publicHold&&holdFiles.has(p))return sendFile(req,res,'dist/'+p)
    const asset=/^art\/([a-f0-9]{32})\.mp4$/.exec(p)
    if(asset){
     const permitted=req.headers.authorization===undefined
      ?publicHold&&timingSafeEqual(hash(url.searchParams.get('play')||''),hash(signature(p)))
      :desktopPass(req.headers.authorization)?.canPlay(asset[1])
     if(permitted)return sendFile(req,res,path.join(data,p.slice(4)))
    }
    if(p===''||p==='login.js'||p==='login.css')return sendFile(req,res,'dist/'+(p||'gate.html'))
    return json(401,{})
   }
   if(!p&&(mode==='hold'||(!mode&&process.env.FILM_PORT==='19572'&&fs.existsSync('dist/'+hold.src))))return sendFile(req,res,'dist/hold.html')
   if(p==='api/info')return json(200,{story:!!process.env.STORY_KEY,video:!!process.env.VIDEO_KEY,sampleImage:fs.existsSync(data+'/sample.png'),sampleVideo:fs.existsSync(data+'/sample.mp4')})
   if(p.startsWith('api/job/')){const j=readJob(p.slice(8));return j?json(200,visible(j)):json(404,{})}
   if(/^art\/(sample|[0-9a-f]{32})\.(mp4|jpg|png|webp)$/.test(p))return sendFile(req,res,path.join(data,p.slice(4)))
   if(p===''||/^media\/(press|tap|drag)\.webm$/.test(p)||p==='media/title-theme.mp3'||p==='media/shiva.png'||p==='media/city-logo.png'||p==='media/city-icon.png'||/^(?:media\/)?[a-zA-Z0-9_-]+(?:\.min)?\.(?:js|css|mjs|mp4|woff2|svg|jpg|webp)$/.test(p))return sendFile(req,res,'dist/'+(p||'index.html'))
   json(404,{})
  }catch(e){
   const limited=['busy','limit','pass_limit','dialogue_limit'].includes(e.message)
   if(!res.headersSent)json(limited?429:502,{error:limited?e.message:'provider'})
  }
 })
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.env.NODE_ENV==='production'&&!process.env.ACCESS)throw Error('Missing private gate')
 initJobs()
 const port=Number(process.env.FILM_PORT||19571)
 createService().listen(port,'127.0.0.1',()=>console.log('Boundary listening 127.0.0.1:'+port))
}
