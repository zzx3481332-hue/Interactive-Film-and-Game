import * as T from './three.min.js'

// Local prop. The brim is one unit wide; +Y is up and the front faces the lens.
export function makeHat(){
 const group=new T.Group()
 const felt=new T.MeshStandardMaterial({color:0x383130,roughness:.95})
 const trim=new T.MeshStandardMaterial({color:0x982921,roughness:.58})
 const brass=new T.MeshStandardMaterial({color:0xffc76a,metalness:.42,roughness:.34})
 function lathe(profile,material){
  const shape=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64)
  const part=new T.Mesh(shape,material)
  group.add(part)
  return part
 }
 const brim=lathe([[0,-.025],[.28,-.024],[.48,0],[.50,.012],[.49,.022],[.44,.018],[.27,.012],[0,.01]],felt)
 brim.scale.z=.82
 lathe([[.29,0],[.283,.08],[.246,.265],[.21,.289],[.17,.282],[.11,.25],[0,.244]],felt)
 lathe([[.298,.023],[.295,.045],[.284,.098],[.277,.105]],trim)
 lathe([[.288,.085],[.286,.095]],brass)
 const clasp=new T.Mesh(new T.BoxGeometry(.048,.048,.014),brass)
 clasp.position.set(.14,.06,.255);clasp.rotation.set(0,.5,Math.PI/4)
 group.add(clasp)
 group.rotation.set(.19,-.15,-.12)
 group.visible=false
 return group
}
