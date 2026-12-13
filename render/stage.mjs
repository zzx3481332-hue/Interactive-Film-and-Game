import * as T from '../dist/three.min.js'
import {act,actor,flight} from './actor.mjs'
import {steed,flap,rider} from './creatures.mjs'
import {surfaceDetail,atmosphere,finish} from './light.mjs'
import {air,city} from './city.mjs'
import {PI,mix,sin,cos,ease} from './forms.mjs'

const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
renderer.setSize(1920,1080)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.09
const gl=renderer.getContext()
const ext=gl.getExtension('WEBGL_debug_renderer_info')
export const device=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,16/9,.036,260)
const key=new T.DirectionalLight(0xffdaad,3.05)
const rim=new T.DirectionalLight(0xffbc60,4.6)
key.castShadow=true
Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:38})
key.shadow.mapSize.set(2048,2048)
key.shadow.normalBias=.008
key.shadow.bias=-.00022
rim.position.set(4,3,-6)
const fill=new T.HemisphereLight(0xb0dfff,0xf0a06e,1.62)
scene.add(key,key.target,rim,fill)
scene.fog=new T.FogExp2(0x779ec2,.022)
const adventurer=actor(),wing=steed('wing'),bird=steed('eagle'),bull=steed('bull')
rider(bull.root)
scene.add(adventurer.root,wing.root,bird.root,bull.root)
const stones=city(scene),mist=air(scene)

surfaceDetail(scene)
const expose=finish(renderer,scene,cam)
const glow=atmosphere()
adventurer.lamp.add(glow)
glow.position.y=.2
function director(state,time,side){
 const {t,z,y,detour}=state
 const at=(x,h,d,tx,ty,fov,roll=0,tz=0)=>{
  cam.position.set(x,h+y,d+z)
  cam.lookAt(tx,y+ty,z+tz)
  cam.rotateZ(roll)
  cam.fov=fov
 }
 if(t<3.5){
  const a=ease(0,2.66,t),b=ease(2.31,3.5,t)
  at(-.77+.99*a+.38*b,.38+.21*a-.49*b,1.83+.36*a+.73*b,-.095,.289+.105*a-.24*b,45-8*a+9*b,.032-.071*a,.328)
 }else if(t<6.25){
  const a=ease(3.5,6.25,t)
  at(1.47-2.56*a,.19+.28*sin(t*3.1),2.89+.96*a,-.314,.19,46,.047*sin(t*3))
 }else if(t<8.5){
  const a=ease(6.25,8.5,t)
  at(-1.24+1.74*a,-.15+.82*a,3.72-.17*a,.67,.86,56-a*6,.068*cos(t*5))
 }else if(t<12){
  const a=ease(8.5,11.42,t), b=ease(9.33,10.5,t)
  const h=side?sin(time*PI/2)*detour:0
  at(2.88-3.95*a+detour*3+h*2,.2+.44*b+.91*detour,2.64-.36*b+3.24*detour,-.032,.163-.55*detour,49-6*b+.9*detour,.045+.105*a-.32*h,.05)
 }else if(t<14){
  const a=ease(12,14,t),b=ease(12,12.56,t)
  at(mix(-1.07,-2.12*cos(a*3.36),b),.64+.83*b+4.43*a,2.28-.17*b,-.032+.102*b,.163-.243*b,43+4*b,.15-.91*a,.05*(1-b))
 }else{
  const a=ease(14,16.57,t),b=ease(16.3,19.5,t)
  at(-2.63+6.72*a-5.27*b,.31+.84*a-1.81*b,3.27+1.15*a+4.22*b,0,-.24-.26*b,41+5*a,.13-.21*a+.166*b)
 }
 cam.updateProjectionMatrix()
 cam.updateMatrixWorld()
}
function position(state,time,side){
 const {t,detour,z,y,ride}=state
 const turn=side?sin(time*PI*.5)*detour:0
 const move=ease(5.33,10.13,t)
 wing.root.visible=t>=3.5&&t<12
 wing.root.position.set(mix(-1.71+7.24*move,-.22,detour)+turn*.8,mix(2.37+.36*sin(t*3)+move*.05,y-.713,detour),z+mix(-4.18-2.29*move,-.26,detour))
 wing.root.rotation.z=.09*sin(t*4)+turn*.24
 flap(wing,t+turn,4.36)
 bull.root.visible=t>=6.25&&t<8.5
 bull.root.scale.setScalar(2.2)
 bull.root.position.set(4.16,4.63-1.69*ease(6.3,8.16,t),z-8.93+1.92*ease(6,8.5,t))
 flap(bull,t,5)
 bird.root.visible=t>=12
 bird.root.position.set((4.72+5*(1-ease(12,13.37,t)))*(1-ride),y-.714-(1-ride)*3.47,z+.22-(1-ride)*2.26)
 bird.root.rotation.z=-.31*sin(t*5.2)*ride
 flap(bird,t,5.2)
}

function projected(m){
 const p=m.getWorldPosition(new T.Vector3()).project(cam)
 if(p.z>1||p.z< -1)return null
 return [Math.round((1+p.x)*500),Math.round((1-p.y)*500)]
}
export function draw(index,side){
 const time=side?index*4/95:index/24
 const state=flight(time,side)
 const {t,z,y}=state
 act(adventurer,time,side)
 stones(state)
 director(state,time,side)
 position(state,time,side)
 mist(state,cam)
 const storm=ease(5.75,6.8,t)-ease(8.5,10,t)
 const bolt=[6.22,6.37,8.37,9.6,13.95].reduce((a,x)=>a+Math.exp(-((t-x)**2)/.002),0)
 key.position.set(-6,y+8,z+4)
 key.target.position.set(0,y,z)
 key.intensity=3.37-1.64*storm+10*bolt
 fill.intensity=1.34+.89*storm+4*bolt
 renderer.toneMappingExposure=1.04-.27*storm+bolt
 expose()
 if(gl.isContextLost())throw Error('Lost WebGL context at frame '+index)
 const points=[adventurer.head,adventurer.fire,wing.head,bull.head,bird.head].map(m=>m.parent.visible?projected(m):null)
 return {points,jpeg:renderer.domElement.toDataURL('image/jpeg',.965)}
}
