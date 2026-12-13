import * as T from '../dist/three.min.js'
export const {sin,cos,PI,abs}=Math
export const mix=(a,b,t)=>a+(b-a)*t
export function ease(a,b,t){
 const x=T.MathUtils.clamp((t-a)/(b-a),0,1)
 return x*x*(3-2*x)
}
export const both=[-1,1]
export const seed=n=>{let x=sin(971.767*n+34.25)*49537.53;return x-Math.floor(x)}
export function put(parent,obj,x=0,y=0,z=0){
 obj.position.set(x,y,z)
 parent.add(obj)
 return obj
}
export const group=(p,...pos)=>put(p,new T.Group(),...pos)
const ball=new T.SphereGeometry(1,24,16),block=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,16)
const colors=new Map()
export const metal=new T.MeshStandardMaterial({color:0xf9ae46,metalness:.6,roughness:.28,emissive:0x391700})
export const glint=new T.MeshBasicMaterial({color:0xfff4af})
export function mesh(p,g,c,x,y,z,w=1,h=1,d=1){
 if(!c.isMaterial&&!colors.has(c))colors.set(c,new T.MeshStandardMaterial({color:c,roughness:.76}))
 const m=put(p,new T.Mesh(g,c.isMaterial?c:colors.get(c)),x,y,z)
 m.scale.set(w,h,d)
 m.castShadow=m.receiveShadow=true
 return m
}
export const oval=(p,...a)=>mesh(p,ball,...a)
export const box=(p,...a)=>mesh(p,block,...a)
export const cylinder=(p,...a)=>mesh(p,drum,...a)
export function ring(p,c,x,y,z,r,t,s=1){
 const m=mesh(p,new T.TorusGeometry(r,t,8,40),c,x,y,z,1,s,1)
 m.rotation.x=PI/2
 return m
}
// Irregular elliptical sections [height,radiusX,radiusZ,forwardOffset].
export function form(p,c,sections,sides=28){
 const vs=[],idx=[]
 sections.forEach(([y,x,z=x,off=0],j)=>{
  for(let i=0;i<sides;i++){
   const a=2*PI*i/sides,k=j*sides+i,l=j*sides+(i+1)%sides
   vs.push(sin(a)*x,y,cos(a)*z+off)
   if(j)idx.push(k-sides,l-sides,k,l-sides,l,k)
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vs,3))
 g.setIndex(idx);g.computeVertexNormals()
 return mesh(p,g,c,0,0,0)
}
export function tube(p,c,r,...pts){
 const curve=new T.CatmullRomCurve3(pts.map(x=>new T.Vector3(...x)))
 return mesh(p,new T.TubeGeometry(curve,pts.length*4,r,8,false),c,0,0,0)
}
// Batch repeated solids on one rigid parent, without baking the moving joints.
export function batch(root){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(), sets=new Map()
 root.traverse(m=>{
  if(!m.isMesh||m.isInstancedMesh)return
  const key=m.geometry.id+'-'+m.material.id
  if(!sets.has(key))sets.set(key,[])
  sets.get(key).push(m)
 })
 for(const set of sets.values()){
  if(set.length<3)continue
  const m=new T.InstancedMesh(set[0].geometry,set[0].material,set.length)
  m.castShadow=m.receiveShadow=true
  set.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld.clone().premultiply(inv));o.removeFromParent()})
  root.add(m)
 }
}
