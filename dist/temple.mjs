import * as T from './three.min.js'
import {chime} from './fx.mjs'
import {guardian} from './guardian.mjs'
import {materials,incense,fireMaterial} from './hall-effects.mjs'

// A side chamber built in world space; the movie is not used as a panorama.
function haloMap(){
 const c=document.createElement('canvas')
 c.width=c.height=128
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#fff');g.addColorStop(.1,'#ffdc84aa');g.addColorStop(.4,'#ff941e32');g.addColorStop(1,'#ff880000')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
export function temple(stage,say){
 const canvas=document.createElement('canvas')
 canvas.id='temple'
 canvas.setAttribute('aria-label','湿婆神殿，拖动环顾')
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(1.35,devicePixelRatio))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.06,48)
 camera.rotation.order='YXZ'
 scene.background=new T.Color(0x302122)
 scene.fog=new T.FogExp2(0x493023,.042)
 const halo=haloMap(),{stone,relief,gold,brass}=materials(document.getElementById('movie'))
 const flame=fireMaterial(),sunMaterial=new T.MeshBasicMaterial({color:0xffe8ab})
 const glow=new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const box=new T.BoxGeometry(),bulb=new T.SphereGeometry(1,16,12)
 const lamps=[]
 function put(parent,geometry,material,x,y,z){
  const m=new T.Mesh(geometry,material)
  m.position.set(x,y,z);parent.add(m);return m
 }
 function block(parent,mat,x,y,z,w,h,d){
  const m=put(parent,box,mat,x,y,z)
  m.scale.set(w,h,d);return m
 }
 function lathe(profile){
  const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48)
  // Space the engraving along the profile, not one UV row per bevel.
  const length=[0]
  for(let i=1;i<profile.length;i++){
   const [x,y]=profile[i],prev=profile[i-1]
   length.push(length[i-1]+Math.hypot(x-prev[0],y-prev[1]))
  }
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,length[i%profile.length]/length.at(-1))
  return geometry
 }
 const column=lathe([[.9,0],[.9,.26],[.78,.29],[.76,.54],[.58,.7],[.57,.87],[.48,.96],[.44,4.8],[.58,4.94],[.64,5.25],[.92,5.45],[.95,5.83]])
 const band=lathe([[.52,0],[.54,.07],[.48,.1],[.49,.22],[.55,.24],[.53,.29],[.46,.32]])
 const bowl=lathe([[.5,0],[.5,.055],[.43,.08],[.41,.15],[.27,.2],[.26,.24],[.18,.27],[.12,.4],[.14,.44],[.16,.49],[.16,.52],[.105,.61],[.078,.99],[.12,1.04],[.18,1.07],[.18,1.11],[.14,1.15],[.23,1.23],[.34,1.3],[.34,1.34],[.31,1.4],[.36,1.43],[0,1.43]])
 const flameGeo=lathe([[0,-.5],[.16,-.46],[.23,-.27],[.18,-.08],[.08,.15],[0,.5]])
 const trim=new T.MeshStandardMaterial({color:0xffc66d,roughness:.37,metalness:.53})
 const pearl=new T.MeshStandardMaterial({color:0x761221,roughness:.24})
 const petal=lathe([[0,0],[.038,.02],[.09,.17],[.068,.23],[0,.34]])
 const shadow=new T.MeshBasicMaterial({map:halo,color:0x000000,opacity:.88,transparent:true,depthWrite:false})
 const pool=new T.PlaneGeometry(3.3,3.3)
 const ring=new T.TorusGeometry(1,.038,6,36)
 const arch=new T.TorusGeometry(2.43,.13,8,48,Math.PI)
 block(scene,stone,0,6.25,0,32,.6,32)
 const floor=new T.InstancedMesh(new T.BoxGeometry(1.99,.22,1.99),stone,256)
 const transform=new T.Matrix4()
 for(let i=0;i<256;i++){
  floor.setMatrixAt(i,transform.makeTranslation((i%16)*2-15,-.114,Math.floor(i/16)*2-15))
  floor.setColorAt(i,new T.Color().setScalar(.44+Math.random()*.37))
 }
 scene.add(floor)
 function lamp(parent,x,z,index){
  const base=put(parent,bowl,gold,x,0,z)
  put(parent,pool,shadow,x,.014,z).rotation.x=-Math.PI/2
  for(const [y,r] of [[.07,.48],[.21,.28],[.53,.16],[1.1,.19],[1.34,.36]]){
   const edge=put(parent,ring,trim,x,y,z)
   edge.rotation.x=Math.PI/2;edge.scale.setScalar(r)
  }
  for(let j=0;j<14;j++){
   const a=j*Math.PI/7,u=Math.sin(a),v=Math.cos(a)
   const leaf=put(parent,petal,gold,x+.24*u,1.22,z+.24*v)
   leaf.rotation.set(.8,a,0,'YXZ');leaf.scale.z=.31
   const gem=put(parent,bulb,pearl,x+.41*u,1.32,z+.41*v)
   gem.scale.setScalar(.026)
  }
  const fire=put(parent,flameGeo,flame,x,1.65,z)
  const sprite=new T.Sprite(glow)
  sprite.position.copy(fire.position);parent.add(sprite)
  const light=new T.PointLight(0xffa047,21,8)
  light.position.set(x,1.86,z);parent.add(light)
  lamps.push({base,fire,light,sprite,index})
 }
 const dirs=['东廊 · 倾听莲花灯，钟声便会越过石桥。','南廊 · 红巾上落了飞象的白羽。','西殿 · 迦楼罗的金翼刻在门上。','北廊 · 南迪守着通向圣城的石桥。']
 for(let i=0;i<4;i++){
  const side=new T.Group()
  side.rotation.y=-i*Math.PI/2;scene.add(side)
  block(side,stone,0,3,-14,28,6,.7)
  for(const sign of [-1,1]){
   for(const z of [-4,-8,-12]){
    const x=sign*2.55
    put(side,column,relief,x,0,z)
    put(side,pool,shadow,x,.015,z).rotation.x=-Math.PI/2
    for(const y of [.96,4.48])put(side,band,gold,x,y,z)
    block(side,stone,x,5.74,z,2,.45,2)
    block(side,brass,x,5.46,z,1.82,.09,1.82)
   }
   block(side,gold,sign*1.84,.01,-8,.045,.016,10)
   block(side,stone,sign*3.55,5.5,-8,.48,.88,12)
   block(side,brass,sign*1.25,2.68,-13.52,2.45,5.34,.32)
   for(let k=0;k<4;k++)block(side,gold,sign*(2.58+k*.14),2.7,-13.22,.07,5.4,.16)
   lamp(side,sign*2.04,-3.04,i)
  }
  put(side,arch,gold,0,3.19,-7.97)
  for(let k=0;k<6;k++)block(side,stone,0,.07+k*.145,-9.55-k*.55,5,.14,.58)
  const seal=new T.Group();seal.position.set(0,2.91,-13.18);side.add(seal)
  for(const r of [1.07,1.16,1.62])put(seal,new T.TorusGeometry(r,.037,6,58),gold,0,0,0)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   block(seal,gold,Math.sin(a)*.76,Math.cos(a)*.76,.04,.21,.66,.18).rotation.z=-a
  }
  put(seal,bulb,sunMaterial,0,0,.18).scale.setScalar(.27)
  const sun=new T.Sprite(glow);sun.scale.setScalar(6);sun.position.z=.3;seal.add(sun)
  const back=new T.PointLight(i===2?0x66dfff:0xffc778,65,9)
  back.position.set(0,3.2,-11);side.add(back)
 }
 scene.add(new T.HemisphereLight(0xffe5bb,0x9e6c4d,1.1))
 const idol=guardian(scene,{stone,brass,gold,trim,halo})
 idol.ready.then(()=>{
  stage.dataset.idol='ready'
  stage.dataset.statue='shiva'
 }).catch(()=>say('神像纹理未载入，请刷新再试。'))
 const torches=[]
 for(const s of [-1,1]){
  for(const [x,y,z] of [[1.85,1.64,-5.25]]){
   if(y<2){
    put(scene,bowl,brass,s*x,0,z)
    for(const [h,r] of [[.17,.4],[.47,.17],[1.1,.19],[1.32,.35]]){
     const band=put(scene,ring,trim,s*x,h,z)
     band.scale.setScalar(r);band.rotation.x=Math.PI/2
    }
   }
   const fire=put(scene,flameGeo,flame,s*x,y,z)
   const light=new T.PointLight(0xff9d3a,6,4)
   light.position.copy(fire.position);scene.add(light)
   const mist=new T.Sprite(glow);mist.position.copy(fire.position);scene.add(mist)
   torches.push({fire,light,mist,y})
  }
 }
 const dust=incense(scene,[...lamps,...torches],canvas)
 const pedestal=put(scene,pool,shadow,0,.012,-7.4)
 pedestal.rotation.x=-Math.PI/2;pedestal.scale.setScalar(4)
 camera.position.set(0,1.64,-.42)
 stage.dataset.camera=camera.position.toArray().join(',')
 let yaw=0,pitch=0,grab,frame,active,last=0
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight,false)
 }
 function draw(t){
  frame=requestAnimationFrame(draw)
  if(t-last<32)return
  last=t
  const when=reduce.matches?0:t*.001
  camera.rotation.set(pitch,yaw,0)
  idol.draw(when)
  for(const [i,l] of torches.entries()){
   const s=1+.16*Math.sin(when*12+i)+.08*Math.cos(when*21+i)
   l.fire.scale.set(.22,s*.46,.22);l.light.intensity=6*s
   l.fire.position.y=l.y+(s-1)*.23;l.mist.scale.setScalar(1.6*s)
  }
  for(const [i,l] of lamps.entries()){
   const s=reduce.matches?1:1+.09*Math.sin(.018*t+i)+.055*Math.sin(.037*t)
   l.light.intensity=s*(active===l?24:9)
   const height=(active===l?.76:.44)*s
   l.fire.scale.set(.28,height,.28);l.fire.position.y=1.43+height/2
   l.sprite.scale.setScalar(s*(active===l?2.7:1.4))
  }
  flame.uniforms.time.value=reduce.matches?0:t*.001
  if(!reduce.matches)dust.tick(t*.001)
  stage.dataset.yaw=String(Math.round(yaw*180/Math.PI))
  renderer.render(scene,camera)
 }
 function start(e){
  if(!e.isPrimary||!(e.buttons&1))return
  grab={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId}
  canvas.setPointerCapture(e.pointerId)
 }
 // The depth-view handler on the parent stage also captures pointerdown.
 canvas.onpointerdown=e=>{e.stopPropagation();start(e)}
 canvas.onpointermove=e=>{
  if(!grab||e.pointerId!==grab.id)return
  yaw=grab.yaw+(e.clientX-grab.x)*Math.PI*1.28/innerWidth
  pitch=T.MathUtils.clamp(grab.pitch+(e.clientY-grab.y)*2/innerHeight,-1.16,1.16)
 }
 canvas.onpointercancel=()=>{grab=null}
 canvas.onpointerup=e=>{
  const tap=grab&&Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<6
  grab=null
  if(!tap)return
  const ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight),camera)
  const hit=ray.intersectObjects(lamps.flatMap(l=>[l.base,l.fire]))[0]?.object
  const lamp=lamps.find(l=>l.base===hit||l.fire===hit)||
   lamps.find(l=>ray.ray.distanceToPoint(l.fire.getWorldPosition(new T.Vector3()))<.29)
  if(lamp){active=lamp;dust.ignite(lamp);chime('city');say(dirs[lamp.index])}
  else if(idol.hit(ray)){
   stage.dataset.blessing='on'
   idol.awaken();dust.ignite(torches[0]);chime('forest')
   say('湿婆眉心亮起，莲花灯里传来第二声钟。')
  }
 }
 return {
  open(e){
   yaw=0;pitch=.14;grab=null;last=0
   delete stage.dataset.blessing
   if(reduce.matches)dust.tick(0)
   stage.append(canvas);resize()
   addEventListener('resize',resize)
   if(e)start(e)
   draw(performance.now())
  },
  close(){
   cancelAnimationFrame(frame);canvas.remove();grab=null
   removeEventListener('resize',resize)
  }
 }
}
