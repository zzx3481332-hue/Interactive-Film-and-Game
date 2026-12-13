import * as T from './three.min.js'

// High relief for a fixed observer. Broad masses define the silhouette;
// fine stone and fabric details come from the albedo and bump texture.
function relief(u,v){
 const form=(x,y,w,h)=>Math.exp(-(((u-x)/w)**2+((v-y)/h)**2))
 return .26*form(.51,.6,.24,.52)+.36*form(.51,.83,.10,.145)
  +.076*form(.51,.806,.018,.036)+.46*form(.31,.59,.09,.15)
  +.34*form(.82,.31,.082,.08)+.49*form(.5,.215,.46,.145)
  +.24*form(.5,.075,.64,.087)
}
export function guardian(scene,{brass,trim,halo}){
 const root=new T.Group()
 root.position.set(0,.04,-7.38);scene.add(root)
 const size=5.38
 const geo=new T.PlaneGeometry(size,size,224,224)
 const {position,uv}=geo.attributes
 for(let i=0;i<uv.count;i++)position.setZ(i,relief(uv.getX(i),uv.getY(i)))
 geo.computeVertexNormals()
 const surface=new T.MeshStandardMaterial({alphaTest:.56,roughness:.83,metalness:.09,bumpScale:.14})
 const idol=new T.Mesh(geo,surface)
 idol.position.y=size*.5;idol.visible=false;root.add(idol)
 const ready=new T.TextureLoader().loadAsync('media/shiva.png').then(map=>{
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  surface.map=surface.bumpMap=map;surface.needsUpdate=true
  idol.visible=true
 })
 const base=new T.Mesh(new T.CylinderGeometry(2.66,2.74,.22,64),brass)
 base.scale.z=.55;base.position.y=.055;root.add(base)
 const wheel=new T.Group()
 wheel.position.set(.071,3.78,-.55);root.add(wheel)
 const lightMetal=new T.MeshBasicMaterial({color:0xf1b565})
 for(const r of [1.11,1.17,1.37,1.41,1.59]){
  wheel.add(new T.Mesh(new T.TorusGeometry(r,.016,8,112),r===1.41?lightMetal:trim))
 }
 const rays=new T.InstancedMesh(new T.OctahedronGeometry(1),trim,72)
 for(let i=0;i<72;i++){
  const a=i*Math.PI/36
  const m=new T.Matrix4().makeRotationZ(-a)
  m.scale(new T.Vector3(.048,i%4?.12:.24,.062))
  m.setPosition(Math.sin(a)*1.42,Math.cos(a)*1.42,0);rays.setMatrixAt(i,m)
 }
 wheel.add(rays)
 const spark=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 spark.position.set(.013*size,.863*size,relief(.513,.863)+.03);root.add(spark)
 function light(color,x,y,z){
  const l=new T.PointLight(color,0,10);l.position.set(x,y,z);root.add(l);return l
 }
 const key=light(0xffdcb2,-2,4.45,3.2),fill=light(0x98bce6,2,4.25,2.8)
 const rim=light(0xff9c38,.1,3.68,-.18),fire=light(0xff9332,-.3,1.17,2.57)
 let start=-100
 return {
  ready,
  hit(ray){
   const uv=ray.intersectObject(idol)[0]?.uv
   return idol.visible&&uv&&Math.abs(uv.x-.5)<(uv.y>.7?.16:uv.y>.32?.31:.44)
  },
  awaken(){start=performance.now()*.001},
  draw(t){
   const u=T.MathUtils.clamp((t-start)/4,0,1),pulse=Math.sin(u*Math.PI)
   wheel.rotation.z=t*.025+u*Math.PI/6
   spark.scale.setScalar(.13+pulse*1.7)
   rim.intensity=35+Math.sin(t*2.5)*6+pulse*77
   key.intensity=19+2*Math.sin(3.8*t)+pulse*9
   fill.intensity=14+Math.cos(3*t)
   fire.intensity=6+1.8*Math.sin(t*8)+pulse*11
  }
 }
}
