import * as T from '../dist/three.min.js'
import {group,oval,box,ring,cylinder,metal,glint,both,seed,sin,cos,PI,ease,mix,batch} from './forms.mjs'

const stone=0xba8965,light=0xe2c6a3,dark=0x713d34,roof=0x267677
export function city(scene){
 const horizon=group(scene)
 // Repeating stepped shrines, minarets and the hanging city.
 function spire(p,x,y,z){
  const m=group(p,x,y,z)
  for(let j=0;j<6;j++){
   const w=1.26-.151*j
   box(m,j%2?light:stone,0,j*.47,0,w*1.85,.46,w*1.85)
   box(m,j%2?metal:dark,0,j*.47+.19,0,w*2,.12,w*2)
   for(const s of both)box(m,metal,s*w*.68,j*.47,0,.142,.45,w*1.98)
  }
  oval(m,metal,0,2.77,0,.479,.497,.479)
  cylinder(m,metal,0,3.35,0,.061,.83,.061)
  oval(m,metal,0,3.59,0,.143,.18,.143)
 }
 for(let i=0;i<25;i++){
  const m=group(horizon,(i%2?1:-1)*(11+seed(i)*33),-18+seed(i+9)*22,i*6-41)
  m.rotation.y=i*3.55
  m.scale.setScalar(.78+seed(7*i)*1.67)
  cylinder(m,dark,0,-10,0,3,18,3)
  for(let j=0;j<4;j++)cylinder(m,j%2?stone:light,0,-2+j*.46,0,3+.2*j,.36,3+.2*j)
  cylinder(m,roof,0,-.18,0,3.73,.33,3.73)
  box(m,stone,0,1.49,0,4,3,4)
  for(let j=0;j<10;j++){
   let a=.2*PI*j
   cylinder(m,light,2.81*sin(a),1.44,2.81*cos(a),.155,3,.155)
   oval(m,metal,2.81*sin(a),3.24,2.81*cos(a),.34,.52,.34)
  }
  cylinder(m,metal,0,3,0,3.1,.19,3.1)
  spire(m,0,3.29,0)
  for(const s of both)spire(m,2.13*s,0,2.13)
 }
 batch(horizon)
 horizon.traverse(m=>m.castShadow=false)
 const stage=group(scene),bridge=group(stage)
 for(let j=-8;j<31;j++){
  for(let i=-1;i<=1;i++){
   box(bridge,[light,0xefcb9e,0xca9967][(j+12+i)%3],i*1.43,-.207,j,1.425,.41,.995)
  }
  for(const s of both){
   box(bridge,metal,1.66*s,-.012,j,.049,.031,.992)
   if(j%2===0){
    box(bridge,stone,2.09*s,.29,j,.261,.68,.271)
    box(bridge,metal,2.09*s,.64,j,.33,.085,.339)
    oval(bridge,metal,2.09*s,.777,j,.125,.157,.125)
   }
   box(bridge,stone,2.09*s,.42,j,.16,.132,1)
  }
 }

 for(let j=-6;j<1;j+=3){
  for(const s of both){
   const col=group(stage,s*1.62,0,j)
   cylinder(col,stone,0,2.5,0,.293,5,.293)
   for(let k=0;k<14;k++){
    const a=k*PI/7
    cylinder(col,light,.28*cos(a),2.5,.28*sin(a),.043,4.7,.043)
    oval(col,metal,.358*cos(a),1.33,.358*sin(a),.047,.139,.047)
   }
   for(let k=0;k<13;k++)cylinder(col,k%3?metal:dark,0,[.1,.22,.35,.4,.87,1.12,1.21,1.45,2.1,2.8,3,3.1,4.6][k],0,k<3?.44:.374,.084,.44)
   box(col,dark,0,4.79,0,1,.23,1)
  }
  box(stage,stone,0,5.17,j,5,.58,1.2)
 }
 box(stage,dark,0,5.55,-3.5,7,.56,8)
 const altar=group(stage,-.18,0,.62)
 cylinder(altar,dark,0,.24,0,.14,.5,.14)
 for(let j=0;j<7;j++)cylinder(altar,j%2?metal:stone,0,.358+j*.03,0,.18+.028*j,.029,.18+.028*j)
 for(let j=0;j<32;j++)oval(altar,metal,.283*sin(j*PI/16),.492,.283*cos(j*PI/16),.046,.058,.046)
 batch(stage)
 const debris=[]
 for(let i=0;i<126;i++){
  const j=i%7,f=Math.floor(i/7),x=(j-3)*.595,z=30.789+f*.585
  const m=box(scene,[light,stone,dark][j%3],x,-.24,z,.59,.47,.58)
  debris.push({m,x,z,k:seed(i),a:seed(i+23)})
 }
 return ({t,detour})=>{
  for(const {m,x,z,k,a} of debris){
   const dt=Math.max(0,t-9.35-(z-31)*.034-a*.45)+detour*.36
   const d=dt<.7?dt:.7+(dt-.7)*.15+Math.max(0,t-11.5)*.95
   m.rotation.set(d*k*6,d*a*4,d*(k-.5)*7)
   m.scale.y=.47*(1-.66*k*ease(0,.45,d))
   m.position.set(x*(1+d*1.88),-.24+d*(k*5.26-1.6)-3*d*d,z+1.85*d*(a-.35))
   m.visible=t<13.6
  }
 }
}

// Procedural vapor impostors have no embedded scene or character imagery.
function plume(){
 const c=document.createElement('canvas')
 c.width=c.height=512
 const g=c.getContext('2d')
 for(let i=0;i<2700;i++){
  const a=seed(i)*PI*2, r=seed(i*3)**.62,x=256+cos(a)*r*196,y=290+sin(a)*r*116+34*cos(a*4)
  const radius=(23+seed(i+73)*55)*(1-i/3300)
  const f=g.createRadialGradient(x,y,0,x,y,radius),v=228+18*cos(i)-.34*(y-220)
  f.addColorStop(0,'rgba('+(v+9)+','+(v+18)+',255,.26)')
  f.addColorStop(.68,'rgba('+v+','+(v+12)+',255,.154)')
  f.addColorStop(1,'rgba('+v+','+(v+12)+',255,0)')
  g.fillStyle=f;g.fillRect(x-radius,y-radius,radius*2,radius*2)
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}
export function air(scene){
 const sky=new T.Mesh(new T.SphereGeometry(200,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;
  void main(){
   vec3 d=normalize(ray);
   float sun=max(0.,dot(d,normalize(vec3(.49,.37,-1.))));
   vec3 color=mix(vec3(1.42,1.21,.958),vec3(.014,.23,.526),smoothstep(-.19,.48,d.y));
   color+=vec3(1.,.72,.35)*(2.*pow(sun,20.)+5.*pow(sun,250.));
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 scene.add(sky)
 const vapor=new T.SpriteMaterial({map:plume(),depthWrite:false,transparent:true,fog:true})
 for(let i=0;i<194;i++){
  const m=new T.Sprite(vapor),w=10+seed(i)*18
  const x=(seed(16+i)-.5)*113
  m.position.set(x,Math.abs(x)<10?-22:seed(29+i)*26-19,seed(i+8)*175-64)
  m.scale.set(w,w*.65,1)
  scene.add(m)
 }

 const particles=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(1350*3),3)
 particles.setAttribute('position',pos)
 const motes=new T.Points(particles,new T.PointsMaterial({size:.018,color:0xffd39b,transparent:true,opacity:.89,blending:T.AdditiveBlending,depthWrite:false}))
 motes.frustumCulled=false
 scene.add(motes)
 return ({t,z,y,detour},cam)=>{
  sky.position.copy(cam.position)
  for(let i=0;i<pos.count;i++){
   pos.setXYZ(i,14*(seed(i)-.5)+.4*sin(2*t+i)+detour,y+7*((seed(i+35)+t*.077)%1-.5),z+16*((seed(i+100)-.82-t*.159%1+2)%1-.74))
  }
  pos.needsUpdate=true
 }
}
