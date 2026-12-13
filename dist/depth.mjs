import * as T from './three.min.js'
import {makeHat} from './hat.mjs'
const canvas=document.querySelector('#depth'), game=document.querySelector('#game')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let renderer,scene,camera,mesh,embers,source,active=false,px=0,py=0,frame,then=0
let hat,anchor,lens='',size=12,panX=0,panY=0
const zoom={wide:1,pov:1.42,close:2.1}
function surface(u,v){
 const actor=Math.exp(-(((u-.49)/.16)**2+((v-.55)/.23)**2))
 const chain=source.currentSrc.includes('forge')?Math.exp(-(((u-.19)/.045)**2)):0
 return 1.25*actor+1.5*chain+1.15*(1-v)**3
}
function alignHat(){
 if(!hat)return
 hat.visible=!!(active&&anchor&&lens)
 if(!hat.visible)return
 const {x:u,y:v}=anchor,{width,height}=mesh.geometry.parameters
 const z=surface(u,v),k=1-z/8
 // A foreground prop follows the same UV and depth as the paused picture.
 hat.position.set((u-.5)*width*k,(v-.5)*height*k,z)
 hat.scale.setScalar(height*k*size/100)
}
export function placeHat(x,y){
 if(!active||!lens)return
 const ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera)
 const hit=ray.intersectObject(mesh)[0]
 if(hit){anchor=hit.uv;alignHat()}
}
export function setHat(on,width){
 size=width
 if(!on)anchor=null
 if(on&&!anchor)placeHat(innerWidth/2,innerHeight*.39)
 alignHat()
}
export function setLens(value){
 if(lens!==value)resetPan()
 lens=value
 alignHat()
}
export const hasHat=()=>!!anchor
export const canPose=()=>active
export function snapshot(){
 if(!active)throw Error('没有可拍摄的画面')
 // Copy the WebGL buffer synchronously, before the browser clears it.
 renderer.render(scene,camera)
 const out=document.createElement('canvas')
 out.width=canvas.width;out.height=canvas.height
 const ctx=out.getContext('2d')
 ctx.drawImage(canvas,0,0)
 const light=getComputedStyle(document.getElementById('light'))
 ctx.globalCompositeOperation=light.mixBlendMode==='normal'?'source-over':light.mixBlendMode
 ctx.fillStyle=light.backgroundColor;ctx.fillRect(0,0,out.width,out.height)
 ctx.globalCompositeOperation='source-over'
 ctx.drawImage(document.getElementById('air'),0,0,out.width,out.height)
 return out
}
function setup(){
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(1.4,devicePixelRatio))
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(45,1,.1,50)
 const dots=new T.BufferGeometry(),positions=[]
 for(let i=0;i<350;i++)positions.push((Math.random()-.5)*15,(Math.random()-.5)*9,Math.random()*6)
 dots.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 embers=new T.Points(dots,new T.PointsMaterial({size:.023,color:0xffe2a0,transparent:true,opacity:.74,blending:T.AdditiveBlending}))
 hat=makeHat()
 const sun=new T.DirectionalLight(0xffe0ac,3.2)
 sun.position.set(-4,6,4)
 scene.add(embers,hat,sun,new T.HemisphereLight(0xfff5dd,0x8a969f,1.5))
}
function rebuild(){
 if(!active)return
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 if(mesh){mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();scene.remove(mesh)}
 const still=document.createElement('canvas')
 still.width=source.videoWidth;still.height=source.videoHeight
 still.getContext('2d').drawImage(source,0,0)
 const image=new T.CanvasTexture(still)
 image.colorSpace=T.SRGBColorSpace
 const ratio=source.videoWidth/source.videoHeight
 const h=16*Math.tan(Math.PI/8)*Math.max(1,camera.aspect/ratio)
 const geo=new T.PlaneGeometry(h*ratio,h,100,64),pos=geo.attributes.position,uv=geo.attributes.uv
 // Approximate foreground, middle and background projections, pinned to the lens at neutral view.
 for(let i=0;i<pos.count;i++){
  const u=uv.getX(i),v=uv.getY(i)
  const depth=surface(u,v)
  const k=1-depth/8
  pos.setXYZ(i,pos.getX(i)*k,pos.getY(i)*k,depth)
 }
 mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:image,depthWrite:false}))
 mesh.renderOrder=-1
 scene.add(mesh);alignHat()
}
function render(t){
 if(!active)return
 frame=requestAnimationFrame(render)
 if(game.dataset.mode==='temple')return
 if(t-then<30)return
 then=t
 const x=reduce.matches?0:px*.55+Math.sin(t*.00057)*.09,y=reduce.matches?0:py*.3+Math.sin(t*.00082)*.045
 camera.position.x+=(x-camera.position.x)*.09;camera.position.y+=(y-camera.position.y)*.09
 camera.position.z=reduce.matches?7.84:7.63+Math.cos(t*.00077)*.085
 const ease=reduce.matches?1:.16
 camera.zoom+=((panned&&(!lens||lens==='wide')?1.24:zoom[lens]||1)-camera.zoom)*ease
 const margin=.82*(1-1/camera.zoom)
 panX+=((panned?px:0)*margin-panX)*ease
 panY+=((panned?-py:0)*margin-panY)*ease
 camera.setViewOffset(innerWidth,innerHeight,panX*innerWidth,panY*innerHeight,innerWidth,innerHeight)
 camera.lookAt(0,0,0)
 if(!reduce.matches)embers.rotation.z=t*.000054
 renderer.render(scene,camera)
}
const stage=document.querySelector('#stage')
let drag,panned=false
function resetPan(){
 drag=null;panned=false;panX=panY=px=py=0
 stage.dataset.pan='0,0'
}
function hitHat(e){
 if(!hat.visible)return false
 const ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
 return ray.intersectObject(hat,true).length>0
}
stage.addEventListener('pointerdown',e=>{
 if(!active||!e.isPrimary||e.button!==0)return
 stage.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,px,py,prop:hitHat(e)}
})
stage.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 if(!drag.moved&&Math.hypot(x,y)<6)return
 if(game.dataset.mode==='temple'){drag=null;return}
 drag.moved=true
 if(drag.prop){placeHat(e.clientX,e.clientY);return}
 const clamp=v=>Math.min(.5,Math.max(-.5,v))
 panned=true
 px=clamp(drag.px-x/innerWidth*1.7)
 py=clamp(drag.py+y/innerHeight*1.7)
 stage.dataset.pan=[Math.round(px*100),Math.round(py*100)].join(',')
})
stage.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return
 if(!drag.moved&&lens&&anchor)placeHat(e.clientX,e.clientY)
 drag=null
})
stage.addEventListener('pointercancel',()=>{drag=null})
addEventListener('resize',rebuild)
export function freeze(video){
 if(active||video.readyState<2||video.hidden)return
 try{
  if(!renderer)setup()
  source=video;active=true;rebuild();render(performance.now())
  game.dataset.depth='3d';canvas.classList.add('on')
 }catch{active=false;game.dataset.depth='flat'}
}
export function release(){
 active=false;cancelAnimationFrame(frame)
 anchor=null;setLens('');resetPan()
 if(camera){camera.zoom=1;camera.clearViewOffset()}
 canvas.classList.remove('on')
 if(mesh)mesh.material.map.dispose()
}
export function project(u,v){
 const {width,height}=mesh.geometry.parameters,z=surface(u,v),k=1-z/8
 const p=new T.Vector3((u-.5)*width*k,(v-.5)*height*k,z).project(camera)
 return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]
}
export function focusUV(){
 const ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2(0,0),camera)
 const uv=ray.intersectObject(mesh)[0]?.uv
 return uv?[uv.x,1-uv.y]:[.5,.5]
}
