// Isolated animation test, no scenery or source plates. The lens stays fixed.
// Cancel forward travel with a treadmill, then rotate the entire stage.
import * as T from '../dist/three.min.js'
import {actor,act,flight} from './actor.mjs'
import {ease,PI,group,ring,cylinder} from './forms.mjs'
import {surfaceDetail,finish} from './light.mjs'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,16/9,.05,60)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
renderer.setSize(1920,1080)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
cam.position.set(0,1.27,3.54)
cam.lookAt(0,1,0)
scene.background=new T.Color(0x233348)
const light=new T.DirectionalLight(0xffedd3,3),rim=new T.DirectionalLight(0x8ddfff,4)
light.position.set(-3,6,4)
light.castShadow=true
light.shadow.mapSize.set(2048,2048)
light.shadow.normalBias=.004
rim.position.set(4,4,-2)
scene.add(light,rim,new T.HemisphereLight(0xfff5ff,0x90b5e9,1.32))
const base=group(scene),walk=group(base),model=actor()
walk.add(model.root)
cylinder(base,0x2a3749,0,-.08,0,1.36,.16,1.36)
ring(base,0xe1af5a,0,.005,0,1.22,.008)
surfaceDetail(scene)
const expose=finish(renderer,scene,cam)
export const device='Isolated character · 6 s'
export function draw(index){
 const t=5.5+index/24
 act(model,t)
 const {z,y}=flight(t)
 walk.position.z=-z
 base.position.y=-Math.max(0,y-1.05)
 base.rotation.y=PI*(.5+1.5*ease(7.46,11.47,t))
 expose()
 return {jpeg:renderer.domElement.toDataURL('image/jpeg',.965)}
}
