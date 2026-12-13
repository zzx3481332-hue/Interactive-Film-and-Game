import * as T from './three.min.js'

// The petals are bent parametric surfaces, not flat sprites.
function petal(){
 const geometry=new T.PlaneGeometry(1,1,14,20)
 const pos=geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  const s=pos.getX(i)*2,t=pos.getY(i)+.5
  const w=Math.pow(Math.sin(t*Math.PI),.68)
  pos.setXYZ(i,s*w*.265,.05+.61*t*t+.12*s*s*w,.14+.77*t-.05*s*s)
 }
 geometry.computeVertexNormals()
 return geometry
}
export function artifact(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(36,1,.1,20)
 lens.position.set(0,1.5,3.9);lens.lookAt(0,.18,0)
 const model=new T.Group()
 scene.add(model)
 const gold=new T.MeshStandardMaterial({color:0xe5953b,metalness:.64,roughness:.32,side:T.DoubleSide})
 const ivory=new T.MeshStandardMaterial({color:0xffd998,metalness:.52,roughness:.27,side:T.DoubleSide})
 const jewel=new T.MeshStandardMaterial({color:0xbd2434,roughness:.17})
 function shape(geometry,material,parent=model){
  const obj=new T.Mesh(geometry,material)
  parent.add(obj);return obj
 }
 const spin=points=>new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),64)
 shape(spin([[0,-.87],[.52,-.87],[.52,-.8],[.27,-.7],[.14,-.6],[.075,-.48],[.075,-.2],[.21,-.07],[.24,.1],[.38,.3],[.36,.35],[.32,.3],[0,.14]]),gold)
 for(const [y,r] of [[-.79,.50],[-.7,.28],[-.52,.11],[-.17,.14],[.34,.37]]){
  const ring=shape(new T.TorusGeometry(r,.026,10,48),ivory)
  ring.rotation.x=Math.PI/2;ring.position.y=y
 }
 const leaf=petal(),ruby=new T.OctahedronGeometry(.05)
 for(let i=0;i<20;i++){
  const row=new T.Group()
  row.rotation.y=i*Math.PI/10;model.add(row)
  const part=shape(leaf,i%2?gold:ivory,row)
  part.rotation.x=i%2?.28:-.18
  if(i%2===0)part.scale.set(.85,1,.78)
  shape(ruby,jewel,row).position.set(0,-.745,.416)
 }
 const flame=shape(spin([[0,.34],[.068,.39],[.065,.46],[0,.7]]),new T.MeshBasicMaterial({color:0xfff2bb}))
 const fire=new T.PointLight(0xff9c37,2,4)
 fire.position.y=.54;model.add(fire)
 const sun=new T.DirectionalLight(0xffffed,3.4)
 sun.position.set(2,4,2)
 scene.add(sun,new T.HemisphereLight(0xfff2d5,0xce7459,1.8))
 let drag,frame
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 canvas.onpointermove=e=>{
  if(!drag)return
  model.rotation.y+=(e.clientX-drag[0])*.014
  model.rotation.x=Math.min(.96,Math.max(-.9,model.rotation.x+(e.clientY-drag[1])*.009))
  drag=[e.clientX,e.clientY]
 }
 canvas.onlostpointercapture=()=>{drag=null}
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 function draw(t){
  if(!canvas.closest('dialog').open)return
  if(!reduce.matches){
   if(!drag)model.rotation.y+=.003
   flame.scale.y=1+Math.sin(t*.012)*.048
   fire.intensity=1.7+Math.sin(t*.009)*.3
  }
  renderer.render(scene,lens)
  frame=requestAnimationFrame(draw)
 }
 return ()=>{
  cancelAnimationFrame(frame)
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  lens.aspect=canvas.clientWidth/canvas.clientHeight;lens.updateProjectionMatrix()
  draw(performance.now())
 }
}
