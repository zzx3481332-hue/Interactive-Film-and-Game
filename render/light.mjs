import * as T from '../dist/three.min.js'
import {seed} from './forms.mjs'

// A tileable procedural patina, used on objects in local coordinates.
// It moves with each limb and instance, never with the camera.
export function surfaceDetail(scene){
 const n=512, data=new Uint8Array(n*n)
 for(let octave=4;octave<=n;octave*=2){
  const noise=Array.from({length:octave*octave},(_,i)=>seed(i+octave))
  const at=(i,j)=>noise[i%octave+j%octave*octave]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x*octave/n,v=y*octave/n,a=Math.floor(u),b=Math.floor(v),f=u-a,h=v-b
   data[x+n*y]+=((1-f)*((1-h)*at(a,b)+h*at(a,b+1))+f*((1-h)*at(a+1,b)+h*at(a+1,b+1)))*31
  }
 }
 const tex=new T.DataTexture(data,n,n,T.RedFormat)
 tex.generateMipmaps=true
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 scene.traverse(m=>{
  if(!m.material?.isMeshStandardMaterial)return
  m.material.onBeforeCompile=shader=>{
   shader.uniforms.patina={value:tex}
   shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localP=position;')
   shader.fragmentShader='uniform sampler2D patina; varying vec3 localP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 q=localP.xy+vec2(.73,.33)*localP.z;
    float grain=texture2D(patina,q*1.7).r+texture2D(patina,q*6.7).r;
    float joint=min(.5-abs(localP.x),.5-abs(localP.z));
    diffuseColor.rgb*=clamp(.30+grain*.69,.47,1.32);
    #ifdef USE_INSTANCING
     if(abs(localP.y)==.5 && joint>=0.0) {
      diffuseColor.rgb*=.61+.39*smoothstep(.0,.064,joint);
      if(abs(joint-.081)<.005)diffuseColor.rgb*=vec3(.62,.43,.28);
     }
    #endif
   `)
  }
 })
}
export function atmosphere(){
 const c=document.createElement('canvas')
 c.width=c.height=256
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128)
 for(const [f,a] of [[0,1],[.09,.86],[.26,.48],[.61,.13],[1,0]])g.addColorStop(f,'rgba(255,180,66,'+a+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,256,256)
 const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
 sprite.scale.set(.48,.48,1)
 return sprite
}

// Small highlight bloom and a warm/cool grade, without blurring the source frame.
export function finish(renderer,scene,cam){
 const target=new T.WebGLRenderTarget(1920,1080,{samples:4,type:T.HalfFloatType})
 const post=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const program=new T.ShaderMaterial({
  uniforms:{film:{value:target.texture}},
  vertexShader:'varying vec2 p; void main(){p=uv; gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D film;varying vec2 p;
  void main(){
   vec3 c=texture2D(film,p).rgb;
   vec3 glow=vec3(0.);
   for(int i=0;i<24;i++){
    float k=float(i);
    vec2 dx=vec2(sin(k*2.4),cos(k*2.4))*vec2(.00088,.00155)*k;
    glow+=clamp(texture2D(film,p+dx).rgb-1.3,0.,4.);
   }
   c+=glow/122.;
   c=c*vec3(.93,.95,1.02)+vec3(.003,.009,.018);
   vec2 q=p-.5;
   c*=1.-.83*dot(q,q);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 })
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),program))
 return ()=>{
  renderer.setRenderTarget(target)
  renderer.render(scene,cam)
  renderer.setRenderTarget(null)
  renderer.render(post,lens)
 }
}
