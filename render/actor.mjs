import * as T from '../dist/three.min.js'
import {group,put,oval,ring,box,form,tube,metal,glint,both,seed,sin,cos,PI,ease,mix,mesh,batch} from './forms.mjs'
import {holdAt} from '../dist/cloud-story.mjs'
const skin=0xab5630,hair=0x201418,shirt=0xffdfa4,cloth=0x534836,pants=0x353044,red=0xb01619,leather=0x48242a

function portrait(h){
 form(h,skin,[[-.123,0,0,.051],[-.114,.045,.048,.057],[-.091,.076,.076,.036],[-.065,.095,.092,.018],[-.024,.108,.109,.008],[.002,.111,.113,.006],[.03,.11,.112,.002],[.055,.113,.118],[.112,.108,.11],[.155,.074,.088],[.18,0]],48)
 oval(h,hair,0,.078,-.03,.132,.128,.135)
 oval(h,hair,0,.012,-.083,.108,.116,.076)
 for(const s of both){
  oval(h,skin,s*.11,-.01,0,.022,.039,.018)
  oval(h,0x7c352a,s*.118,-.009,.013,.012,.023,.006)
  ring(h,metal,s*.118,-.05,.003,.014,.003).rotation.x=.16
  const eye=group(h,s*.046,.01,.106)
  eye.rotation.y=s*.37
  eye.rotation.z=s*.1
  oval(eye,0x391821,0,0,0,.032,.016,.008)
  oval(eye,0xffeee0,0,0,.003,.029,.013,.009)
  oval(eye,0x552615,-s*.004,0,.01,.012,.013,.004)
  oval(eye,0x130f15,-s*.004,0,.013,.008,.01,.002)
  oval(eye,glint,-.005,.006,.015,.003,.003,.002)
  tube(eye,hair,.006,[-s*.031,.017,.003],[s*.012,.029,.002],[s*.034,.022,-.006])
  tube(eye,0x672e26,.002,[-.023,-.013,.001],[0,-.017,.002],[.023,-.013,.001])
  oval(h,skin,s*.012,-.033,.12,.011,.007,.009)
 }
 form(h,skin,[[-.041,0,0,.124],[-.033,.016,.02,.12],[-.019,.013,.017,.12],[.038,.01,.008,.107]])
 oval(h,0x713126,0,-.064,.11,.033,.005,.004)
 oval(h,0xb35544,0,-.07,.109,.024,.006,.005)
 oval(h,red,0,.057,.118,.005,.016,.002)
 for(let j=0;j<90;j++){
  const a=2.4*j, b=seed(j)*2.14
  const y=.093+.09*cos(b)-.084*Math.max(0,-cos(a))-.022*sin(3*a)
  const x=.116*sin(a)*sin(b),z=.119*cos(a)*sin(b)-.012
  const m=oval(h,[hair,0x291719,0x160f15][j%3],x,y,z,.026+seed(j+4)*.015,.03,.036)
  m.rotation.set(a,b,a*.4)
  if(j%3===0)tube(h,hair,.006,[x,y,z],[x-.025,y+.032,z+.016],[x+.007,y+.01,z+.041],[x+.018,y-.013,z+.03])
 }
 batch(h)
}

function lotus(l){
 form(l,metal,[[-.114,0],[-.114,.067],[-.098,.064],[-.08,.032],[-.057,.018],[.067,.019],[.086,.047],[.11,.083],[.13,.078],[.124,0]])
 for(let i=0;i<16;i++){
  const petal=group(l)
  petal.rotation.y=i*PI/8
  const p=oval(petal,i%2?metal:0xe27029,0,i%2?.117:.099,.076,.025,.064,.012)
  p.rotation.x=i%2?.38:1.22
  oval(petal,0xdb1430,0,.124,.096,.008,.01,.007)
 }
 ring(l,metal,0,.14,0,.068,.006)
 const flame=oval(l,glint,0,.188,0,.026,.069,.026)
 put(l,new T.PointLight(0xff9d42,.54,1.7),0,.18,.01)
 return flame
}
export function actor(){
 const root=new T.Group(), hips=group(root), body=group(hips), head=group(body,0,.692,.027)
 const arms=[],elbows=[],hands=[],thighs=[],knees=[],feet=[],grip=[]
 const lamp=group(root),fire=lotus(lamp)
 portrait(head)
 oval(body,skin,0,.53,0,.086,.134,.081)
 oval(hips,pants,0,0,0,.195,.148,.143)
 form(body,shirt,[[0,.166,.112],[.1,.172,.127],[.13,.161,.114],[.203,.163,.11],[.34,.21,.138],[.425,.228,.122],[.48,.18,.1],[.504,.08,.07]])
 for(let i=0;i<6;i++)oval(body,metal,0,.145+i*.051,.117+sin(i*.65)*.02,.007,.007,.006)
 ring(body,leather,0,.078,0,.17,.036,.7)
 box(body,metal,0,.08,.151,.08,.057,.013)
 box(body,leather,0,.08,.16,.057,.036,.005)
 for(const s of both){
  const vest=group(body,s*.127,.01,0)
  form(vest,cloth,[[-.025,.077,.147],[.028,.093,.152],[.22,.07,.134],[.38,.1,.15],[.47,.096,.111],[.505,.049,.068],[.508,0]])
  tube(vest,leather,.008,[-s*.064,0,.132],[-s*.052,.26,.117],[-s*.065,.41,.121],[-s*.043,.5,.047])
  box(vest,0x67523a,0,.327,.145,.112,.084,.018)
  box(vest,cloth,0,.35,.158,.124,.041,.012)
  oval(vest,metal,0,.34,.17,.008,.008,.004)
  const arm=group(body,s*.211,.423,0), elbow=group(arm,0,-.303,0), hand=group(elbow,0,-.298,0)
  arms.push(arm);elbows.push(elbow);hands.push(hand)
  oval(arm,shirt,0,0,0,.09,.087,.094)
  form(arm,shirt,[[-.26,.066],[-.244,.087],[-.212,.084],[-.19,.072],[-.174,.083],[-.139,.076],[-.12,.087],[-.09,.08],[-.04,.093],[.01,.088]])
  oval(arm,skin,0,-.235,0,.067,.128,.068)
  form(elbow,skin,[[-.299,.041],[-.24,.039],[-.1,.066],[-.043,.068],[0,.057],[.036,.042],[.054,0]])
  for(let k=0;k<6;k++)ring(elbow,k===1?metal:leather,0,-.26+.013*k,0,.044+.0018*k,.009)

  oval(hand,skin,0,0,0,.051,.064,.05)
  for(let j=0;j<4;j++){
   const digit=group(hand,-s*.018,.037-j*.024,.033)
   oval(digit,skin,-s*.018,0,0,.04,.013,.017)
   grip.push(digit)
  }
  oval(hand,skin,-s*.044,.039,-.016,.034,.02,.017)
  const thigh=group(hips,s*.102,-.02,0), knee=group(thigh,0,-.425,0),foot=group(knee,0,-.418,0)
  thighs.push(thigh);knees.push(knee);feet.push(foot)
  form(thigh,pants,[[-.45,.074],[-.405,.085],[-.36,.081],[-.316,.096],[-.293,.087],[-.175,.107,.118],[-.077,.11,.127],[0,.097,.115],[.065,.076],[.09,0]])
  oval(knee,pants,0,0,0,.084,.094,.088)
  form(knee,pants,[[-.25,.069],[-.24,.085],[-.198,.087],[-.18,.076],[-.153,.089],[-.14,.087],[-.105,.096],[0,.08]])
  form(knee,skin,[[-.42,.041],[-.36,.041],[-.241,.068,.067,-.008],[-.2,.064]])
  ring(knee,leather,0,-.39,0,.043,.007)
  oval(foot,skin,0,-.022,.046,.063,.055,.123)
  for(let k=0;k<5;k++)oval(foot,skin,(k-2)*s*.023,-.053,.156-k*.004,.014,.021,.036-.002*k)
 }
 for(let j=0;j<4;j++){
  const m=ring(body,j===1?0x87121a:red,0,.487+j*.012,.015,.15-j*.012,.032,.92)
  m.rotation.x-=.39-j*.096;m.rotation.z=.1
 }
 const ribbon=mesh(body,new T.PlaneGeometry(1,1,36,6),new T.MeshStandardMaterial({color:red,side:T.DoubleSide}),0,0,0)
 ribbon.frustumCulled=false
 return {root,hips,body,head,arms,elbows,hands,thighs,knees,feet,lamp,fire,grip,ribbon}
}

// One trajectory in world units; the side film leaves and rejoins the same instant.
export function flight(time,side=false){
 const t=side?holdAt:time
 const detour=side?sin(PI*time/4)**2:0
 const run=ease(2.25,3.35,t), leap=ease(9.33,10.25,t)
 const stride=2*PI*(t-3.7)*1.85+.72
 const fall=ease(11.35,14.85,t), ride=ease(14.24,15.08,t)
 const speed=4.45, d=Math.max(0,t-2.25), brake=Math.max(0,t-9.6)
 const z=speed*(d<1?d*d/2:d-.5)-3.7*(brake-.58*(1-Math.exp(-brake/.58)))+6*Math.max(0,t-15)**1.42+detour*2
 const y=.943-.174*(1-run)+.073*Math.sin(stride)**2*run*(1-leap)+1.1*ease(9.47,10.83,t)-.21*Math.sin(PI*ease(9.14,9.65,t))-14*fall+ride*(.21*sin(t*5)+.41*(t-15)**2)-detour*.85
 return {t,detour,run,leap,stride,fall,ride,z,y}
}
export function act(r,time,side=false){
 const {t,detour,run,leap,stride,fall,ride,z,y}=flight(time,side)
 const reach=ease(.32,1.16,t),grab=ease(1.16,1.39,t), raise=ease(1.36,2.32,t)
 const look=ease(1.61,2.23,t)-ease(2.72,3.37,t)+.62*(ease(5.37,6.28,t)-ease(7.58,8.21,t))
 const s=sin(stride), dash=run*(1-leap), dive=fall*(1-ride)
 const flutter=sin(t*5.2), suspend=leap*(1-ride)
 const {hips,head,body}=r
 hips.position.set(.66*(ease(1.99,2.76,t)-ease(3.09,3.82,t))+.07*dash*s+.15*dive*sin(t*4),y,z)
 hips.rotation.set(.18*dash+.33*suspend+.85*dive-.4*detour,-.14*s*dash+-.06*suspend-1.13*dive-.32*detour,.047*s*dash-.34*suspend+1.04*dive-.29*ride*flutter)
 body.rotation.set(.21*(1-run)+.24*reach*(1-raise)+.093*dash+.16*ride,.27*s*dash+.24*reach*(1-run)+.28*look,.065*flutter)
 head.rotation.set(.16-.23*run-.36*leap+.17*ride+.12*flutter,-.29*(1-run)+1.1*look-.36*suspend+.34*ride*sin(t*3)-.55*detour,.067*s+.21*dive)

 for(const [i,k] of both.entries()){
  const phase=-k*s
  const knee=.19+.95*Math.max(0,cos(stride)*k)+.35*Math.max(0,-phase)
  r.thighs[i].rotation.set((-.42+i*.04)*(1-run)+(-.26-.92*phase)*dash+(i?.45:-1.28)*suspend+.38*sin(t*5+k)*dive-1.26*ride,.05*k,k*(.095+.31*suspend+.74*ride+.34*detour))
  r.knees[i].rotation.x=.88*(1-run)+knee*dash+(i?1.42:.84)*suspend+.33*dive*flutter+1.55*ride
  r.feet[i].rotation.x=.22+.49*dash*Math.max(-phase,0)+.36*suspend+.2*ride
  let swing=(.14+1.03*phase)*dash
  if(!i)swing=(-.24+.33*phase)*dash
  const wind=.12*sin(6*t+k)
  const arm0=i?-.54:-.23-.8*reach+.94*raise
  const bend0=i?-.28:-.37+.13*reach-1.34*raise
  r.arms[i].rotation.set(arm0*(1-run)+swing+(i?.72:-1.19)*suspend+wind*leap+(i?-.82:-.1)*ride,0,k*(.19+(i?.98:.73)*suspend+ride*.34+detour*.25))
  r.elbows[i].rotation.x=bend0*(1-run)-(i?1.13:1.47)*dash-(i?.32:.54)*suspend-(i?.21:1.48)*ride+wind*dive
 }

 const localPoint=m=>r.root.worldToLocal(m.getWorldPosition(new T.Vector3()))
 if(dash>0){
  const lowest=Math.min(...r.feet.map(m=>localPoint(m).y))
  hips.position.y+=dash*(.079+.072*Math.pow(s,4)-lowest)
 }
 const hand=localPoint(r.hands[0])
 if(t<1.16){
  if(!r.altar){
   act(r,1.16)
   r.altar=r.lamp.position.clone()
   return act(r,time,side)
  }
  r.lamp.position.copy(r.altar)
 }else r.lamp.position.copy(hand)
 r.grip.forEach((m,j)=>m.rotation.y=(j<4?1-grab:.35)*1.2)
 r.lamp.rotation.z=-.17*s*dash+.33*dive
 r.fire.scale.y=.076+.018*sin(t*31)
 r.fire.rotation.x=-run*.42+.22*sin(t*24)
 const a=r.ribbon.geometry.attributes.position
 for(let i=0;i<a.count;i++){
  const u=(i%37)/36,v=Math.floor(i/37)/6-.5
  a.setXYZ(i,-.073+u*(.46+.29*sin(4*u-5*t)+.74*leap-.98*ride),.52+.14*v+.176*u*sin(8*u-8*t+v)-u*.79*(1-run)+u*dive+.015*cos(v*16+4*u),-.091-u*(.21+1.24*run)+u*.08*v)
 }
 a.needsUpdate=true
 r.ribbon.geometry.computeVertexNormals()
}
