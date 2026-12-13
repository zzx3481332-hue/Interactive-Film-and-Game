import {setLens,setHat,hasHat,snapshot} from './depth.mjs'

export function viewfinder({read,save,notice,back,proceed,captured}){
 const $=id=>document.getElementById(id)
 const lenses=[...document.querySelectorAll('[data-lens]')]
 let lens=read('lens','wide')
 if(!lenses.some(b=>b.dataset.lens===lens))lens='wide'
 $('hatSize').value=read('brim',12)
 function select(value){
  lens=value
  for(const b of lenses)b.setAttribute('aria-pressed',String(b.dataset.lens===lens))
  setLens(lens)
 }
 for(const b of lenses)b.onclick=()=>{select(b.dataset.lens);save('lens',lens)}
 function fit(on){
  setHat(on,Number($('hatSize').value))
  $('hatTools').hidden=!on
  $('hat').setAttribute('aria-pressed',String(on))
  $('hat').title=on?'摘下帽子':'戴帽子'
  $('hat').setAttribute('aria-label',$('hat').title)
 }
 $('hat').onclick=()=>fit(!hasHat())
 $('hatSize').oninput=()=>fit(true)
 $('hatSize').onchange=()=>save('brim',Number($('hatSize').value))
 $('poseBack').onclick=back
 $('poseResume').onclick=proceed
 $('shutter').onclick=()=>{
  try{
   snapshot().toBlob(blob=>{
    if(!blob){notice('照片没有保存，请再试一次。');return}
    const link=document.createElement('a')
    link.download=document.title+'-'+$('game').dataset.shot+'-'+Date.now()+'.png'
    link.href=URL.createObjectURL(blob);link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    notice('照片已导出 · PNG');captured?.()
   })
  }catch{notice('当前画面无法拍照，请换一个镜头。')}
 }
 return (open,label)=>{
  $('viewfinder').hidden=!open
  if(!open){setLens('');return}
  select(lens);fit(hasHat())
  $('poseResume').querySelector('span').textContent=label
 }
}
