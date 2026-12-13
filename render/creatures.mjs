import * as T from '../dist/three.min.js'
import {group,oval,ring,form,tube,metal,glint,both,seed,sin,cos,PI,ease,mix,batch} from './forms.mjs'

const ivory=0xffefce,pearl=0xe5dbd1,jade=0x058784,umber=0x481d14
function diadem(head,r){
 for(let i=0;i<22;i++){
  const spoke=group(head)
  spoke.rotation.z=PI*i/11
  oval(spoke,metal,0,.76*r,0,.087*r,.27*r,.077*r)
 }
 ring(head,metal,0,0,0,r*.6,r*.093).rotation.x=0
 oval(head,jade,0,0,.019,.45*r,.46*r,.19*r)
 oval(head,glint,0,0,.048,.19*r,.2*r,.08*r)
}
function wings(p,gold){
 return both.map(s=>{
  const shoulder=group(p,.48*s,.22,-.24),w=group(shoulder)
  const colors=gold?[0x932710,0xf98318,metal,0xffc14a,ivory]:[0xc6aa90,pearl,ivory,0xfff7dc,metal]
  for(let layer=0;layer<5;layer++){
   const feathers=20+layer*4
   for(let j=0;j<feathers;j++){
    const f=j/feathers
    const shoulderLine=1.13*f+.29*sin(PI*f)
    const m=group(w,s*(.04+f*3.96),shoulderLine+.036*layer,-.18+.086*layer)
    m.rotation.y=s*mix(1.47,.39,f*f)
    m.rotation.z=s*(-.39+.53*f)
    const len=(1.04-.115*layer)*(.87+.29*f)
    oval(m,colors[layer],s*len*.82,0,0,len,.089,.21-.016*layer)
    if(!layer||layer===3)oval(m,gold?glint:ivory,s*len*.84,.056,0,len*.9,.02,.019)
   }
  }
  batch(w)
  return shoulder
 })
}
function eyes(h,x,y,z,r){
 for(const s of both){
  const eye=group(h,s*x,y,z)
  eye.rotation.y=.6*s
  oval(eye,0x361e15,0,0,0,r,r*.83,r*.49)
  oval(eye,0xd6760c,0,0,.28*r,r*.59,r*.67,r*.44)
  oval(eye,0x201418,0,0,.53*r,r*.36,r*.47,r*.3)
  oval(eye,glint,-.24*r,.24*r,.77*r,r*.133,r*.135,.1*r)
 }
}
export function steed(kind){
 const bird=kind==='eagle',bull=kind==='bull',hide=bird?0xb55016:bull?ivory:0xb9ada2
 const root=new T.Group(),torso=group(root),head=group(root,0,bird?.24:.17,.92)
 const legs=[],feathers=bull?[]:wings(root,bird)
 oval(torso,hide,0,0,0,.64,.69,1.18)
 oval(torso,0xb42115,0,.57,-.23,.56,.14,.72)
 ring(torso,metal,0,.54,-.24,.563,.041,1.39)

 for(const s of both){
  for(let j=0;j<(bird?1:2);j++){
   const leg=group(root,s*.35,-.29,j?-.67:.51)
   legs.push(leg)
   oval(leg,hide,0,-.21,0,.21,.46,.24)
   oval(leg,bird?metal:hide,0,-.65,0,.145,.32,.165)
   oval(leg,bird?metal:bull?umber:hide,0,-.9,.04,.172,.143,.205)
   ring(leg,metal,0,-.791,0,.162,.048)
   for(let k=-1;k<2;k++)oval(leg,ivory,k*.09,-.935,.208,.053,.069,.07)
  }
 }
 if(bird){
  oval(head,ivory,0,0,0,.445,.47,.58)
  for(let i=0;i<130;i++){
   const a=i*2.4,y=seed(i)-.5,r=.45*Math.sqrt(1-y*y*3.6)
   const m=oval(head,[ivory,metal,0xffbc45][i%3],sin(a)*r,y,cos(a)*r*.92-.22,.079,.072,.43)
   m.rotation.y=-.65*sin(a);m.rotation.x=y
  }
  for(let i=-5;i<=5;i++){
   const m=oval(torso,i%2?metal:0xf46c13,i*.105,0,-1.46,.168,.088,1.26)
   m.rotation.y=-.14*i
  }
  form(head,metal,[[-.341,0,0,.758],[-.186,.056,.107,.72],[-.107,.154,.208,.56],[0,.161,.178,.513],[.113,.116,.127,.46],[.143,0,0,.41]])
  oval(head,umber,0,-.128,.536,.135,.062,.145)
  eyes(head,.228,.073,.459,.075)
  for(const s of both)oval(head,metal,s*.236,.145,.436,.173,.041,.124).rotation.z=s*.34
  diadem(group(head,0,.265,.49),.12)
 }else if(!bull){
  oval(head,hide,0,0,0,.593,.67,.6)
  eyes(head,.333,.015,.47,.07)
  diadem(group(head,0,.332,.544),.253)
  for(const s of both){
   oval(head,hide,s*.593,0,-.132,.397,.566,.163).rotation.z=-s*.4
   oval(head,0xae7d66,s*.64,0,-.048,.24,.406,.107).rotation.z=-s*.4
   tube(head,ivory,.082,[s*.278,-.26,.345],[s*.402,-.516,.638],[s*.51,-.53,.923],[s*.48,-.423,1.2])
   ring(head,metal,s*.36,-.403,.52,.095,.03).rotation.x=.64
  }
  for(let i=0;i<38;i++){
   const f=i/37,r=.208-.106*f
   oval(head,hide,0,-.093-1.17*sin(f*2.25),.464+.58*f*f,r,r,r*.94)
  }
 }else{
  oval(head,hide,0,0,0,.462,.576,.521)
  eyes(head,.317,.082,.37,.053)
  oval(head,0x71473b,0,-.299,.435,.34,.216,.266)
  for(const s of both){
   oval(head,umber,.155*s,-.28,.648,.064,.05,.043)
   tube(head,metal,.062,[s*.32,.26,0],[s*.65,.413,0],[s*.715,.856,-.02])
   oval(head,hide,s*.54,.117,.05,.29,.117,.154)
  }
  diadem(group(head,0,.239,.495),.183)
 }

 batch(torso);batch(head)
 return {root,head,legs,feathers}
}
export function flap(m,t,speed){
 const a=t*speed
 m.head.rotation.set(.12*sin(a),.14*sin(a*.56),.06*sin(a*1.7))
 m.feathers.forEach((w,i)=>{
  w.rotation.z=both[i]*(.45*sin(a)-.11)
  w.rotation.x=.15*cos(a)
 })
 m.legs.forEach((l,i)=>l.rotation.x=.52+.61*sin(a+i*2.4))
}
export function rider(parent){
 const p=group(parent,0,.73,0),blue=0x48759e
 oval(p,blue,0,.7,0,.392,.693,.243)
 oval(p,0x281921,0,1.341,-.094,.319,.459,.294)
 oval(p,blue,0,1.35,.09,.244,.308,.247)
 oval(p,0x201721,0,1.72,-.031,.174,.2,.17)
 eyes(group(p),.103,1.359,.304,.042)
 for(let i=0;i<5;i++)ring(p,metal,0,.65+i*.071,0,.415,.027,.72)
 for(const s of both){
  tube(p,blue,.105,[s*.29,1,0],[s*.72,.67,0],[s*1.04,1.31,.16])
  oval(p,blue,s*.56,.036,.25,.193,.223,.56)
 }
 for(let i=0;i<48;i++){
  const ray=group(p,0,1.3,-.61)
  ray.rotation.z=i*PI/24
  oval(ray,i%2?glint:metal,0,.929,0,.039,i%2?.23:.39,.034)
 }
 ring(p,metal,0,1.3,-.63,.836,.071).rotation.x=0
 batch(p)
}
