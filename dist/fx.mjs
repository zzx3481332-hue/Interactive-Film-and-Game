const canvas=document.querySelector('#air'),ctx=canvas.getContext('2d')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let particles=[],sparks=[],last=0,tone,enabled=false
const rnd=Math.random
function resize(){
 canvas.width=innerWidth;canvas.height=innerHeight
 particles=Array.from({length:140},()=>[rnd()*innerWidth,rnd()*innerHeight,.3+rnd()*.8,rnd()*4])
}
resize();addEventListener('resize',resize)
// Vue Bits ClickSpark: radiating segments, decelerating distance and diminishing length.
document.addEventListener('pointerdown',e=>{
 if(reduce.matches)return
 sparks.push({x:e.clientX,y:e.clientY,at:performance.now()})
})
addEventListener('pointermove',e=>{
 if(reduce.matches||e.pointerType!=='mouse')return
 document.body.style.setProperty('--mx',(e.clientX/innerWidth-.5)*-10+'px')
 document.body.style.setProperty('--my',(e.clientY/innerHeight-.5)*-7+'px')
})
function tick(t){
 requestAnimationFrame(tick)
 if(t-last<30)return
 const dt=Math.min(2,(t-last)/33);last=t
 const w=canvas.width,h=canvas.height
 ctx.clearRect(0,0,w,h)
 if(reduce.matches||document.hidden)return
 const weather=document.querySelector('#game').dataset.weather,rain=weather==='rain',snow=weather==='snow'
 ctx.strokeStyle='#bbd8ee83'
 const flow=document.querySelector('#game').dataset.flow
 const inAir=document.querySelector('#depth').classList.contains('on')
 for(const [i,p] of particles.entries()){
  if(!rain&&!snow&&!inAir&&i>44)break
  let [x,y,r,f]=p
  p[0]=(w+x+(rain?-4:Math.sin(t/1400+f)*.45)*dt)%w
  p[1]=(h+y+dt*r*(rain?23:snow?2:-.57))%h
  if(inAir&&!rain&&!snow){
   const speed=.28+r*r*1.55, vx=Math.sin(f+t*.0011)*speed*1.8
   p[0]+=vx*dt;p[1]-=speed*dt*(flow==='reverse'?-3:flow==='storm'?4:1)
   const heat=(Math.sin(f*70+t*.003)+1)*.24+.34
   ctx.save();ctx.globalAlpha=heat
   ctx.globalCompositeOperation='lighter'
   if(i%4===0){
    const rad=r*10,glow=ctx.createRadialGradient(x,y,0,x,y,rad)
    glow.addColorStop(0,'#ffb34198');glow.addColorStop(1,'#ff6d0800')
    ctx.fillStyle=glow;ctx.fillRect(x-rad,y-rad,rad*2,rad*2)
   }
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-vx*2.5,y+speed*2.8)
   ctx.lineWidth=Math.max(.65,r*1.7);ctx.strokeStyle='#ffd87d';ctx.stroke();ctx.restore();continue
  }
  ctx.beginPath()
  if(rain){ctx.moveTo(x,y);ctx.lineTo(x-2,y+14*r);ctx.stroke()}
  else{ctx.fillStyle=snow?'#ffffffca':weather==='night'?'#b9d9fa9e':'#ffdc8899';ctx.arc(x,y,r*(snow?2:1.4),0,Math.PI*2);ctx.fill()}
 }
 const reaction=document.querySelector('#game').dataset.reaction
 if(reaction)paintReaction(reaction,t/1000,w,h)
 sparks=sparks.filter(s=>t-s.at<480)
 for(const s of sparks){
  const a=(t-s.at)/480,m=1-(1-a)**3
  ctx.strokeStyle='#ffe2a6';ctx.lineWidth=1.5
  for(let i=0;i<9;i++){
   const rad=i*2*Math.PI/9,dx=Math.cos(rad),dy=Math.sin(rad)
   ctx.beginPath();ctx.moveTo(s.x+dx*m*38,s.y+dy*m*38);ctx.lineTo(s.x+dx*(m*38+10*(1-m)),s.y+dy*(m*38+10*(1-m)));ctx.stroke()
  }
 }
}
// These layers belong to the moving clip, not to the HUD or the camera transform.
function paintReaction(effect,time,w,h){
 ctx.save()
 for(let i=0;i<16;i++){
  const phase=(time*.47+i*.618)%1
  const x=((i*.37+.055*Math.sin(time+i)+1)%1)*w
  ctx.save()
  ctx.globalAlpha=Math.sin(phase*Math.PI)*.64
  if(effect==='stone'){
   ctx.translate(x,h*(1-phase));ctx.rotate(time+i)
   const r=5+i%5*3
   ctx.fillStyle='#382c23';ctx.strokeStyle='#fcca75'
   ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(.22*r,-.64*r);ctx.lineTo(r,0);ctx.lineTo(.44*r,.76*r);ctx.closePath();ctx.fill();ctx.stroke()
  }else if(effect==='wing'){
   ctx.translate(x,h*phase);ctx.rotate(i+Math.sin(3*time+i))
   ctx.fillStyle='#fff8e4';ctx.beginPath()
   ctx.moveTo(-16,0);ctx.quadraticCurveTo(-2,-10,17,0);ctx.quadraticCurveTo(4,8,-16,0);ctx.fill()
   ctx.strokeStyle='#dab986';ctx.beginPath();ctx.moveTo(-19,1);ctx.lineTo(14,0);ctx.stroke()
  }else if(effect==='wind'){
   ctx.translate((1-phase)*w,(i*.41%1)*h)
   ctx.strokeStyle=i%2?'#ffdaa0':'#f3ffff';ctx.lineWidth=1.35
   ctx.beginPath();ctx.moveTo(-w*.08,0);ctx.quadraticCurveTo(42,14*Math.sin(time+i),w*.08,-20);ctx.stroke()
  }else{
   ctx.globalCompositeOperation='lighter'
   ctx.fillStyle='#ffe180';ctx.shadowBlur=15;ctx.shadowColor='#ff9828'
   ctx.beginPath();ctx.arc(x,h*(1-phase),2+i%4,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
 }
 ctx.restore()
}
requestAnimationFrame(tick)
export function chime(place){
 if(!enabled)return
 const now=tone.currentTime
 const root={forest:293.66,city:392,forge:220}[place]
 for(const [i,f] of [1,1.5,2.01].entries()){
  const o=tone.createOscillator(),g=tone.createGain()
  o.frequency.value=root*f
  g.gain.setValueAtTime(.0001,now+i*.08)
  g.gain.exponentialRampToValueAtTime(.047/(i+1),now+.05+i*.08)
  g.gain.exponentialRampToValueAtTime(.0001,now+2.2)
  o.connect(g).connect(tone.destination);o.start(now+i*.08);o.stop(now+2.3)
 }
}
export function toggle(place){
 tone??=new AudioContext()
 enabled=!enabled
 if(enabled){tone.resume();chime(place)}else tone.suspend()
 return enabled
}
