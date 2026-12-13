import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {acts} from './dist/six-story.mjs'
import {catalog,revision,bindAssets,direction,sha} from './lotus-assets.mjs'
import {frameJPEG} from './continuity.mjs'

const master='dist/media/lotus.mp4'
const json=value=>JSON.stringify(value,null,2)+'\n'
const digest=file=>sha(fs.readFileSync(file))
const rootDefault=path.join('artifacts','Lotus-Assets-'+catalog.version)

export async function exportKit(root,source){
 if(digest(master)!==catalog.masterSHA256)throw Error('母片已更改，请重新核对帧号与版本')
 if(source&&!fs.statSync(source).isDirectory())throw Error('原图目录无效')
 fs.mkdirSync(path.dirname(root),{recursive:true})
 fs.mkdirSync(root,{mode:0o700})
 const hashes={},assets={},shots=[],missingOriginals=[],originals=[]
 function put(file,value){
  const dest=path.join(root,file)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.writeFileSync(dest,value,{flag:'wx',mode:0o600})
  hashes[file]=digest(dest)
  return file
 }
 async function frame(file,index){
  if(!Number.isInteger(index)||index<0||index>=1152)throw Error('invalid source frame')
  return put(file,Buffer.from((await frameJPEG(master,index)).split(',')[1],'base64'))
 }
 put('catalog.json',json(catalog))
 const index=['# 云海圣城 · 拍摄资产包 '+catalog.version,'','主角以开场第 12 帧（0.5 秒）为当前造型参考。其余图片只说明所标的物件、服装或空间，不能替代人脸。','',
  '编号 | 名称 | 来源 | 连续性规则','---|---|---|---']
 for(const [id,a] of Object.entries(catalog.assets)){
  const file=a.still?put('references/'+id+'.png',fs.readFileSync(a.still)):await frame('references/'+id+'.jpg',a.frame)
  if(a.still&&hashes[file]!==a.sha256)throw Error('雕像参考已变动')
  assets[id]={file,name:a.name,source:a.still||'lotus.mp4#frame='+a.frame}
  index.push('['+id+']('+file+') | '+a.name+' | '+(a.still?'项目纹理':'主片 '+a.frame+' 帧')+' | '+a.lock)
 }
 index.push('','## 六幕拍摄单','')
 for(const a of acts){
  const binding=bindAssets(a.key)
  const card=['# '+a.title,'',direction(a.key),'','凝时：'+a.stop+' 秒。收束：'+a.cue,'','## 检查项','']
  for(const id of binding.ids){
   const asset=catalog.assets[id]
   card.push('- ['+asset.name+'](../'+assets[id].file+')：'+(asset.checks||[asset.lock]).join('；'))
  }
  const file=put('shots/'+a.key+'.md',card.join('\n')+'\n')
  shots.push({...binding,file,stop:a.stop})
  index.push('- ['+a.title+']('+file+') · '+a.stop+' 秒')
 }
 index.push('','## 禁作角色参考','')
 for(const item of catalog.rejects){
  const file=await frame('rejected/frame-'+item.frame+'.jpg',item.frame)
  index.push('- ['+item.reason+']('+file+')')
 }
 index.push('','## 私有概念原件（仅供比对，不自动上传）','')
 for(const [id,names] of Object.entries(catalog.originals)){
  for(const name of names){
   const local=source&&path.join(source,name)
   if(!local||!fs.existsSync(local)){
    missingOriginals.push(name)
    index.push('- '+id+' · 未找到 '+name)
    continue
   }
   const stat=fs.lstatSync(local)
   if(!stat.isFile()||stat.size>32000000)throw Error('invalid concept file')
   const b=fs.readFileSync(local)
   if(!b.length||!(name.endsWith('.png')?b.readUInt32BE(0)===0x89504e47:b.readUInt16BE(0)===0xffd8))throw Error('unexpected image')
   const file=put('originals/'+name,b)
   originals.push({id,file})
   index.push('- ['+id+' · '+name+']('+file+')')
  }
 }
 put('README.md',index.join('\n')+'\n')
 fs.writeFileSync(path.join(root,'manifest.json'),json({revision,assets,shots,originals,missingOriginals,hashes}),{flag:'wx'})
 return verifyKit(root)
}
export function verifyKit(root){
 const m=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'))
 if(m.revision!==revision||m.shots.length!==acts.length||JSON.stringify(m.shots.map(s=>s.scene))!==JSON.stringify(acts.map(a=>a.key)))throw Error('wrong revision or scenes')
 for(const [id,a] of Object.entries(catalog.assets)){
  const x=m.assets[id]
  if(x?.file!=='references/'+id+(a.still?'.png':'.jpg')||!m.hashes[x.file])throw Error('missing asset '+id)
 }
 for(const a of m.shots){
  if(!m.hashes[a.file]||JSON.stringify(a.ids)!==JSON.stringify(bindAssets(a.scene).ids))throw Error('missing shot: '+a.scene)
 }
 if(m.hashes['catalog.json']!==sha(json(catalog)))throw Error('catalog drift')
 for(const [file,hash] of Object.entries(m.hashes)){
  if(!/^[a-z0-9_-]+(\/[a-z0-9_-]+)?\.[a-z]+$/i.test(file)||digest(path.join(root,file))!==hash)throw Error('file mismatch: '+file)
 }
 return {revision,assets:Object.keys(m.assets).length,shots:m.shots.length,files:Object.keys(m.hashes).length,missing:m.missingOriginals.length}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [cmd,root=rootDefault,source]=process.argv.slice(2)
 if(cmd==='export')console.log(await exportKit(root,source))
 else if(cmd==='verify')console.log(verifyKit(root))
 else throw Error('node asset-kit.mjs export|verify [output] [originals]')
}
