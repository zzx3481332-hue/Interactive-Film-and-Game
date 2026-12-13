import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {acts} from './dist/six-story.mjs'

export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const catalog=JSON.parse(readFileSync(new URL('./assets/lotus.json',import.meta.url),'utf8'))
export const revision=catalog.version+'-'+sha(JSON.stringify(catalog)).slice(0,16)
export function bindAssets(key,action=''){
 const {assets,common,scenes}=catalog
 if(!Object.hasOwn(scenes,key)||!acts.some(a=>a.key===key))throw Error('unknown scene')
 const ids=new Set([...common,...scenes[key]])
 for(const [id,a] of Object.entries(assets)){
  if(a.aliases?.some(alias=>action.includes(alias)))ids.add(id)
 }
 return {revision,scene:key,ids:[...ids]}
}
export function direction(key,action=''){
 const {ids}=bindAssets(key,action)
 const describe=id=>catalog.assets[id].lock
 return ['《云海圣城》固定造型，所有镜头包括遮挡后重现都遵守：',
  ...catalog.common.map(describe),'以下仅在剧情需要时出现，不因列名而出场：',
  ...ids.filter(id=>!catalog.common.includes(id)).map(describe),
  '玩家只决定动作或救援者，不能替换主角、改变胡须、服装或灯。'].join('')
}
