import * as T from './three.min.js'

// Tileable, seeded multiscale stone. Shared once across the entire hall.
function grain(){
 const size=512,c=document.createElement('canvas')
 c.width=c.height=size
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(size,size)
 let seed=4865
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const field=new Float32Array(size*size)
 for(let n=4;n<=size;n*=2){
  const grid=Float32Array.from({length:n*n},()=>rand()-.5)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=x*n/size,v=y*n/size,ix=Math.floor(u),iy=Math.floor(v)
   const a=iy*n,b=(iy+1)%n*n,j=(ix+1)%n
   const row=k=>grid[k+ix]+(grid[k+j]-grid[k+ix])*(u-ix)
   field[x+y*size]+=(row(a)*(1-v+iy)+row(b)*(v-iy))*54
  }
 }
 for(const [i,h] of field.entries()){
  const x=i%size,y=i>>9
  const vein=Math.abs(Math.sin((x+y*1.7+h*.38)*.039))
  const light=125+h*.78+rand()*50-(vein<.085?39:0)
  pixels.data.set([light,light*.96,light*.9,255],4*i)
 }
 ctx.putImageData(pixels,0,0)
 return c
}
function rosette(ctx,x,y,r,n){
 ctx.save();ctx.translate(x,y)
 for(let i=0;i<n;i++){
  ctx.rotate(Math.PI*2/n)
  ctx.beginPath();ctx.moveTo(0,.17*r)
  ctx.quadraticCurveTo(.95*r/n,.64*r,0,r)
  ctx.quadraticCurveTo(-.95*r/n,.64*r,0,.17*r)
  ctx.stroke()
 }
 for(const f of [.12,.28,.94,1.08]){
  ctx.beginPath();ctx.arc(0,0,r*f,0,Math.PI*2);ctx.stroke()
 }
 ctx.restore()
}
export function materials(video){
 const noise=grain()
 function engraved(kind){
  const c=document.createElement('canvas')
  c.width=1024;c.height=kind==='pillar'?2048:1024
  const ctx=c.getContext('2d')
  ctx.drawImage(noise,0,0,c.width,c.height)
  ctx.save()
  // Reuse the carved border beside the opening doorway as an in-world relief texture.
  if(video.videoWidth&&kind!=='slab'){
   ctx.globalCompositeOperation='overlay'
   ctx.globalAlpha=.72
   for(let y=0;y<c.height;y+=512)for(let x=0;x<c.width;x+=128){
    ctx.drawImage(video,Math.floor(.695*video.videoWidth),40,105,520,x,y,128,512)
   }
  }
  ctx.restore()
  ctx.strokeStyle=kind==='pillar'?'#ce9d60b5':'#f7c975c9'
  ctx.lineWidth=kind==='slab'?2:5
  ctx.shadowColor='#130b08';ctx.shadowOffsetY=4;ctx.shadowBlur=4
  if(kind==='slab'){
   ctx.strokeStyle='#34251998';ctx.strokeRect(18,18,988,988)
   ctx.strokeStyle='#ceb9969a';ctx.strokeRect(25,25,974,974)
   for(const x of [82,942])for(const y of [82,942])rosette(ctx,x,y,48,8)
  }else{
   const step=kind==='pillar'?512:256
   for(let y=0;y<c.height;y+=step){
    for(const d of [8,22,62,72,step-8,step-22])ctx.strokeRect(0,y+d,1024,2)
    for(let x=0;x<1024;x+=64)rosette(ctx,x+32,y+42,16,6)
    for(let x=0;x<1024;x+=step/2){
     const r=step/4
     ctx.strokeRect(x+8,y+85,step/2-16,step-120)
     rosette(ctx,x+r,y+step/2+22,r*.8,12)
    }
   }
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 function finish(kind,color,metalness,roughness,bumpScale){
  const map=engraved(kind)
  return new T.MeshStandardMaterial({color,metalness,roughness,map,bumpMap:map,bumpScale})
 }
 return {
  stone:finish('slab',0x907e6c,.14,.68,.62),
  relief:finish('pillar',0x917863,.24,.65,.77),
  gold:finish('bronze',0xe6ae68,.56,.43,.48),
  brass:finish('door',0xaa7643,.46,.53,.65)
 }
}

// One particle draw call for suspended dust, continuous embers and the touch burst.
export function incense(scene,lamps,canvas){
 const world=lamps.map(l=>l.fire.getWorldPosition(new T.Vector3()))
 const count=3200,attr=new T.BufferAttribute(new Float32Array(count*3),3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',attr)
 const radii=new T.BufferAttribute(new Float32Array(count),1)
 geo.setAttribute('radius',radii)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute float radius;
   varying float heat;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    heat=clamp(radius*.08,0.,1.);
    gl_PointSize=clamp(radius/max(.25,-p.z),.8,17.);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying float heat;
   void main(){
    vec2 r=gl_PointCoord-.5;
    float d=length(r);
    float ember=exp(-dot(r*vec2(9.,4.5),r*vec2(9.,4.5)));
    gl_FragColor=vec4(mix(vec3(.95,.29,.055),vec3(1.,.85,.43),ember),
     heat*(.38*(1.-smoothstep(.0,.5,d))+1.2*ember));
   }`
 })
 const dots=new T.Points(geo,mat)
 dots.frustumCulled=false;scene.add(dots)
 canvas.dataset.particles=attr.count
 const seed=Float32Array.from({length:count*3},()=>Math.random())
 let start=-1e6,origin
 return {
  ignite(lamp){origin=world[lamps.indexOf(lamp)];start=performance.now()/1000},
  tick(t){
   for(let i=0;i<count;i++){
    const a=seed[3*i],b=seed[3*i+1],c=seed[3*i+2]
    if(i<1950){
     attr.setXYZ(i,18*a-9+.38*Math.sin(t+c*24),(5.8*b+.092*t)%5.8,18*c-9+.52*Math.cos(.64*t+a*11))
     radii.setX(i,(4+13*c)*(.66+.34*Math.sin(2.4*t+i)))
    }else if(i<2870){
     const lamp=world[i%world.length],u=(a+t*(.3+b*.57))%1
     const r=.055+u*.54*b
     attr.setXYZ(i,lamp.x+Math.sin(t*2.8+c*7)*r,lamp.y+u*(.8+2*c),lamp.z+Math.cos(t*2+c*7)*r)
     radii.setX(i,(1-u)*(10+b*26))
    }else if(origin&&t-start<2.4){
     const u=(t-start)/2.4,r=(1-Math.exp(-u*6))*(.27+b*.9)
     attr.setXYZ(i,origin.x+r*Math.cos(c*6.28+3*u),origin.y+u*(2.8+a*3)-2*u*u,origin.z+r*Math.sin(c*6.28+3*u))
     radii.setX(i,28*(1-u))
    }else attr.setXYZ(i,0,-40,0)
   }
   radii.needsUpdate=attr.needsUpdate=true
  }
 }
}
export function fireMaterial(){
 return new T.ShaderMaterial({
  uniforms:{time:{value:0}},
  vertexShader:`
   uniform float time; varying float height;
   void main(){
    vec3 p=position;
    height=p.y+.5;
    p.x+=height*height*(.21*sin(8.*height-time*9.)+.29*sin(time*5.));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying float height;
   void main(){
    gl_FragColor=vec4(1.,.99-.53*height,.77-.72*height,1.);
   }`
 })
}
