import * as T from './three.min.js'
const canvas=document.querySelector('#depth'), game=document.querySelector('#game')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let renderer,scene,camera,mesh,embers,source,active=false,px=0,py=0,frame,then=0
function setup(){
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(1.4,devicePixelRatio))
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(45,1,.1,50)
 const dots=new T.BufferGeometry(),positions=[]
 for(let i=0;i<350;i++)positions.push((Math.random()-.5)*15,(Math.random()-.5)*9,Math.random()*6)
 dots.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 embers=new T.Points(dots,new T.PointsMaterial({size:.023,color:0xffe2a0,transparent:true,opacity:.74,blending:T.AdditiveBlending}))
 scene.add(embers)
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
  const actor=Math.exp(-(((u-.49)/.16)**2+((v-.55)/.23)**2))
  const chain=source.currentSrc.includes('forge')?Math.exp(-(((u-.19)/.045)**2)):0
  const depth=1.25*actor+1.5*chain+1.15*(1-v)**3
  const k=1-depth/8
  pos.setXYZ(i,pos.getX(i)*k,pos.getY(i)*k,depth)
 }
 mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:image}))
 scene.add(mesh)
}
function render(t){
 if(!active)return
 frame=requestAnimationFrame(render)
 if(t-then<30)return
 then=t
 const x=reduce.matches?0:px*.55+Math.sin(t*.00057)*.09,y=reduce.matches?0:py*.3+Math.sin(t*.00082)*.045
 camera.position.x+=(x-camera.position.x)*.09;camera.position.y+=(y-camera.position.y)*.09
 camera.position.z=reduce.matches?7.84:7.63+Math.cos(t*.00077)*.085
 camera.lookAt(0,0,0)
 if(!reduce.matches)embers.rotation.z=t*.000054
 renderer.render(scene,camera)
}
addEventListener('pointermove',e=>{px=e.clientX/innerWidth-.5;py=.5-e.clientY/innerHeight})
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
 canvas.classList.remove('on')
 if(mesh)mesh.material.map.dispose()
}
