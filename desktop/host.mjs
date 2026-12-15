import http from 'node:http'
import https from 'node:https'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn,execFileSync} from 'node:child_process'
import {createHash,createHmac} from 'node:crypto'

const service='https://47.109.153.5/boundary/six/'
const files=new Set(['hold.mjs','hold-effects.mjs','hold-story.mjs','hold.css','world.mjs','fx.mjs','rail.mjs','lucide.min.js',
 'media/city-logo.png','media/city-icon.png','media/city-v2.jpg','media/city-v2.mp4','media/title-theme.mp3','media/press.webm','media/tap.webm','media/drag.webm','media/cloudhold.mp4','media/touch1.mp4','media/touch2.mp4','media/touch3.mp4','media/reel.svg'])
const type={html:'text/html;charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webm:'video/webm',mp4:'video/mp4',mp3:'audio/mpeg'}
const host='127.0.0.1',embedded=process.argv.includes('--embedded'),port=embedded?19588:19586
// Versioned, application-specific pseudonym. No raw machine ID in the request,
// browser profile, game files, or logs. Changing package keys does not reset it.
export function deviceAuthorization(key,platform,output){
 const id=(platform==='win32'?/\bMachineGuid\s+REG_SZ\s+(\S+)/i:
  platform==='darwin'?/"IOPlatformUUID"\s*=\s*"([^"]+)"/i:null)?.exec(output)?.[1].toLowerCase()
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)||/^(0|-)+$|^(f|-)+$/.test(id))throw Error('Device unavailable')
 const device=createHash('sha256').update('CloudSanctuary:v1:'+platform+':'+id).digest('hex')
 const secret=createHash('sha256').update(key).digest()
 const proof=createHmac('sha256',secret).update('device:v1:'+device).digest('hex')
 return 'CloudDevice '+device+'.'+proof
}
function localAuthorization(key){
 const options={encoding:'utf8',windowsHide:true,timeout:4000,stdio:['ignore','pipe','ignore']}
 const output=process.platform==='win32'
  ?execFileSync(path.join(process.env.SystemRoot,'System32','reg.exe'),['query','HKLM\\SOFTWARE\\Microsoft\\Cryptography','/v','MachineGuid','/reg:64'],options)
  :process.platform==='darwin'?execFileSync('/usr/sbin/ioreg',['-rd1','-c','IOPlatformExpertDevice'],options):''
 return deviceAuthorization(key,process.platform,output)
}
function relay(req,res,route,authorization){
 if(!authorization)return res.writeHead(503,{'Content-Type':'application/json'}).end('{"error":"offline"}')
 const headers={Authorization:authorization}
 if(req.method==='POST')headers['Content-Type']='application/json'
 if(req.headers.range)headers.Range=req.headers.range
 const upstream=https.request(service+route,{method:req.method,headers,signal:AbortSignal.timeout(route==='api/story'?34000:45000)},r=>{
  for(const name of ['content-type','content-range','content-length','accept-ranges']){
   if(r.headers[name])res.setHeader(name,r.headers[name])
  }
  res.writeHead(r.statusCode)
  r.on('error',()=>res.destroy()).pipe(res)
 })
 upstream.on('error',()=>{
  if(!res.headersSent)res.writeHead(503,{'Content-Type':'application/json'}).end('{"error":"offline"}')
  else res.destroy()
 })
 res.on('close',()=>upstream.destroy())
 req.pipe(upstream)
}
export function createPlayer({root,key,activity=()=>{}}){
 let authorization
 try{authorization=localAuthorization(key)}catch{ /* Offline playback still works. */ }
 const page=fs.readFileSync(path.join(root,'hold.html'),'utf8').replace('<html ','<html data-desktop="1.1.8" ')
 return http.createServer((req,res)=>{
  const address=host+':'+req.socket.localPort
  const origin='http://'+address
  const reject=n=>res.writeHead(n).end()
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:")
  if(req.headers.host!==address||req.headers['sec-fetch-site']==='cross-site')return reject(403)
  const route=req.url.slice(1).split('?')[0]
  if(req.method==='POST'){
   if(req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))return reject(403)
   if(!['api/branches','api/story','api/render'].includes(route))return reject(404)
   if(!(Number(req.headers['content-length'])<=18000))return reject(413)
   return relay(req,res,route,authorization)
  }
  if(!['GET','HEAD'].includes(req.method))return reject(405)
  if(/^art\/[a-f0-9]{32}\.mp4$/.test(route))return relay(req,res,route,authorization)
  if(route==='alive'){activity();return res.writeHead(204,{'X-CloudHold':'1'}).end()}
  if(route===''){activity();return res.writeHead(200,{'Content-Type':type.html}).end(page)}
  if(!files.has(route))return reject(404)
  const file=path.join(root,route)
  const size=fs.statSync(file,{throwIfNoEntry:false})?.size
  if(!size)return reject(404)
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  const start=m?Number(m[1]):0,end=m?.[2]?Math.min(size-1,Number(m[2])):size-1
  if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
  if(m)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
  res.writeHead(m?206:200,{'Content-Type':type[route.split('.').pop()],'Content-Length':end-start+1,'Accept-Ranges':'bytes'})
  if(req.method==='HEAD')return res.end()
  const stream=fs.createReadStream(file,{start,end})
  res.on('close',()=>stream.destroy())
  stream.on('error',()=>res.destroy()).pipe(res)
 })
}

export function macBrowser(url,exists=fs.existsSync){
 const root='Google Chrome.app/Contents/MacOS/Google Chrome'
 const chrome=['/Applications',path.join(process.env.HOME||'/', 'Applications')].map(dir=>path.posix.join(dir,root)).find(p=>exists(p))
 return chrome?[chrome,['--app='+url]]:['/usr/bin/open',[url]]
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const home=path.dirname(process.argv[1])
 const key=fs.readFileSync(path.join(home,'access.key'),'utf8').trim()
 if(!/^[a-f0-9]{64}$/.test(key))throw Error('Invalid game pass')
 const url='http://'+host+':'+port+'/'
 const launch=()=>{
  if(embedded||process.argv.includes('--test'))return
  if(process.platform==='darwin'){
   const [cmd,args]=macBrowser(url)
   spawn(cmd,args,{detached:true,stdio:'ignore'}).unref()
   return
  }
  const roots=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean)
  const browser=['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe']
   .flatMap(f=>roots.map(r=>path.join(r,f))).find(f=>fs.existsSync(f))
  const child=spawn(browser||'explorer.exe',[browser?'--app='+url:url],{detached:true,stdio:'ignore',windowsHide:!browser})
  child.unref()
 }
 let last=Date.now()
 const server=createPlayer({root:home,key,activity:()=>{last=Date.now()}})
 server.on('error',async err=>{
  if(err.code!=='EADDRINUSE')throw err
  const r=await fetch(url+'alive',{redirect:'error',signal:AbortSignal.timeout(2500)})
  if(r.headers.get('X-CloudHold')==='1')launch()
 })
 server.listen(port,host,launch)
 setInterval(()=>{if(Date.now()-last>180000)server.close()},30000).unref()
}
