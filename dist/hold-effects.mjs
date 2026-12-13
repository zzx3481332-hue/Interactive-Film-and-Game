import {hold} from './hold-story.mjs'
const tau=Math.PI*2
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function glow(ctx,x,y,r,color){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'#ed942400')
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
function light(ctx,p){
 ctx.translate(727,454)
 glow(ctx,0,0,315,'#ffb128aa')
 glow(ctx,0,-14,90,'#fff9d2')
 for(let i=0;i<3;i++){
  const f=clamp((p*1.5-i*.22),0,1)
  ctx.save()
  ctx.globalAlpha*=1-f
  ctx.rotate(-.26+i*.13)
  ctx.strokeStyle='#ffe793'
  ctx.lineWidth=2+3*(1-f)
  ctx.beginPath();ctx.ellipse(0,0,45+400*f,22+150*f,0,0,tau);ctx.stroke()
  ctx.restore()
 }
 for(let i=0;i<94;i++){
  const a=i*2.4+p,r=(i*87%350)*Math.sin(p*Math.PI*.6)
  glow(ctx,Math.cos(a)*r,Math.sin(a)*r*.7-p*180,3+i%8,'#fff3b5')
 }
}
function touch(ctx,p){
 const fingers=[[1291,817],[1386,801],[1479,838],[1557,822],[1633,789]]
 ctx.lineWidth=2.3;ctx.lineCap='round'
 ctx.shadowColor='#ffa638';ctx.shadowBlur=14
 for(const [i,[x,y]] of fingers.entries()){
  const u=clamp((p*2.7-i*.085),0,1)
  const path=new Path2D()
  path.moveTo(1700+i*54,1140)
  path.bezierCurveTo(1480+i*96,1015,1140+i*105,904+40*Math.sin(p*tau+i),x,y)
  ctx.setLineDash([950*u,1100]);ctx.strokeStyle='#ffe8b4';ctx.stroke(path)
  glow(ctx,x,y,59*u,'#ffd87cdd')
  if(u===1)for(let j=0;j<10;j++){
   const r=(p-.5)*200+j*3
   glow(ctx,x+Math.cos(j*4)*r,y+Math.sin(j*4)*r,5,'#ffeaad')
  }
 }
 glow(ctx,...hold.points.hand,260*p,'#ffd595a8')
}
// The video element never seeks during an interaction: composite in its native coordinates.
export function animate(canvas,kind,done){
 const ctx=canvas.getContext('2d')
 const start=performance.now()
 let id
 function clear(){
  cancelAnimationFrame(id)
  ctx.clearRect(0,0,canvas.width,canvas.height)
 }
 function tick(t){
  const p=clamp((t-start)/(reduced.matches?720:2350),0,1)
  clear()
  if(p>=1){done();return}
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=Math.sin(Math.PI*p)**.66
  if(reduced.matches)glow(ctx,...hold.points[kind],160,'#ffd07099')
  else (kind==='lamp'?light:touch)(ctx,p)
  ctx.restore()
  id=requestAnimationFrame(tick)
 }
 id=requestAnimationFrame(tick)
 return clear
}

export function viewfinder(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 const panorama=new Image()
 panorama.src='media/cloudview.jpg'
 let yaw=0,pitch=0,zoom=1,source,id,active=false,start,epoch=0
 function render(t){
  if(!active)return
  const still=reduced.matches,video=source instanceof HTMLVideoElement
  const aspect=innerWidth/innerHeight
  const w=canvas.width,h=canvas.height
  const sw=video?source.videoWidth:source.width,sh=video?source.videoHeight:source.height
  const k=still||video?0:(t-start)*.001
  const length=video?1:1.11+.07*Math.min(1,k)
  const gain=zoom*length
  const vw=Math.min(sw,sh*aspect)/gain,vh=vw/aspect
  const cx=sw/2+(sw-vw)*yaw/2
  const cy=sh/2+(sh-vh)*clamp(pitch+.043*Math.sin(k*1.5),-1,1)/2
  if(video)ctx.drawImage(source,cx-vw/2,cy-vh/2,vw,vh,0,0,w,h)
  else{
   // Perspective projection onto a partial cylinder. Project in strips so
   // touch devices without WebGL can still turn and capture the same view.
   const a=.68/zoom,s=Math.tan(a),step=4
   const sample=x=>cx+vw*.5*Math.atan((2*x/w-1)*s)/a
   for(let x=0;x<w;x+=step){
    const left=sample(x),v=vh/Math.sqrt(1+.32*((2*x/w-1)*s)**2)
    ctx.drawImage(source,left,cy-v/2,sample(x+step)-left,v,x,0,step,h)
   }
   ctx.save()
   ctx.globalCompositeOperation='screen'
   const project=X=>(1+Math.tan((X-cx)*2*a/vw)/s)*w*.5
   if(sw*.895>cx-vw/2&&sw*.895<cx+vw/2){
    const fire=project(sw*.895)
    glow(ctx,fire,h*(.5+(sh*.49-cy)/vh),w*.105,'#ffb04488')
   }
   for(let i=0;i<35;i++){
    const depth=(i*97%47+13)/60
    const x=((i*.618-yaw*depth*.42+.012*k)%1+1)%1*w
    const y=((i*.417-pitch*.12-depth*.089*k)%1+1)%1*h
    glow(ctx,x,y,depth*8,'#ffedc1b5')
   }
   ctx.restore()
  }
  canvas.dataset.yaw=yaw.toFixed(3)
  canvas.dataset.ready='true'
  id=requestAnimationFrame(render)
 }
 function resize(){
  const scale=Math.min(1920/Math.max(innerWidth,innerHeight),Math.max(1.5,devicePixelRatio))
  canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale)
 }
 addEventListener('resize',()=>{if(active)resize()})
 function center(){yaw=pitch=0;zoom=1}
 return {
  async open(video){
   const request=++epoch
   center();source=video||panorama
   if(!video)await panorama.decode()
   if(request!==epoch)return false
   resize();active=true;canvas.hidden=false
   start=performance.now()
   render(start)
   return true
  },
  close(){epoch++;active=false;cancelAnimationFrame(id);canvas.hidden=true;delete canvas.dataset.ready},
  move(x,y){yaw=clamp(yaw-3*x/innerWidth,-1,1);pitch=clamp(pitch-4*y/innerHeight,-1,1)},
  scale(n){zoom=clamp(zoom*n,1,2.5)},
  center,
  photo(){
   canvas.toBlob(blob=>{
    if(!blob)return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='云海圣城-'+Date.now()+'.jpg'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
   },'image/jpeg',.96)
  }
 }
}
